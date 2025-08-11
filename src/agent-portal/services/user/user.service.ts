import {
  Injectable,
  Inject,
  NotFoundException,
  UnauthorizedException,
  InternalServerErrorException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { LoggerService } from '../../../shared/services/logger/logger.service'; // Adjust path as needed

import { JwtService } from '@nestjs/jwt';
import { WhereOptions } from 'sequelize';
import { User } from '../../../database/models/user.model';
import { Role } from '../../../database/models/role.model';
import { Branch } from '../../../database/models/branch.model';
import { bank_account } from '../../../database/models/bank_account.model';
import * as opentracing from 'opentracing';
import {
  CreateUserDto,
  UpdateUserDto,
} from '../../../agent-portal/dto/user.dto';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from '../../../agent-portal/dto/login.dto';
import { MailerService } from '../../../shared/services/mailer/mailer.service';
import { verify } from 'jsonwebtoken';
import { ConfigService } from '@nestjs/config';

export interface UserCreationResponse {
  message: string;
  user: User;
}

@Injectable()
export class UserService {
  constructor(
    @Inject('USER_REPOSITORY')
    private readonly userRepository: typeof User,
    private readonly jwtService: JwtService,
    private readonly mailService: MailerService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService, // ✅ Add this
  ) {}

  async createUser(
    span: opentracing.Span,
    createUserDto: CreateUserDto,
    jwt: string,
  ): Promise<any> {
    const childSpan = span.tracer().startSpan('db-query', { childOf: span });
    let decodedToken;
    try {
      decodedToken = this.jwtService.verify(jwt, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch (error) {
      this.logger.error('JWT verification failed:', error.message); // For debugging only
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Check if the user has the role of "admin" or "co-admin"
    const userRole = decodedToken.role;
    if (!(userRole == 'admin' || userRole == 'co-admin')) {
      throw new HttpException(
        'Unauthorized to create user',
        HttpStatus.FORBIDDEN,
      );
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });

    // If the email already exists, throw a conflict error
    if (existingUser) {
      throw new HttpException('Email already exists', HttpStatus.CONFLICT);
    }

    try {
      // Hash the password
      createUserDto.password = await bcrypt.hash(createUserDto.password, 10);

      // Create the user in the database
      const user = await this.userRepository.create({
        ...createUserDto,
        role_id: createUserDto.role_id,
        branch_id: createUserDto.branch_id,
        bank_account_id: createUserDto.bank_account_id,
      });

      // Return the success message along with the user details
      return {
        message: 'User added successfully',
        user,
      };
    } catch (error) {
      this.logger.error(`Error creating user: ${error.message}`);
      throw new HttpException(
        'Internal Server Error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Helper method to check if a string is a valid UUID
   */
  private isValidUUID(uuid: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      uuid,
    );
  }
  async updateUser(
    span: opentracing.Span,
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<User> {
    const childSpan = span.tracer().startSpan('db-query', { childOf: span });

    try {
      const user = await this.userRepository.findByPk(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (updateUserDto.email && updateUserDto.email !== user.email) {
        const existingUser = await this.userRepository.findOne({
          where: { email: updateUserDto.email },
        });
        if (existingUser) {
          throw new UnauthorizedException('Email is already in use');
        }
      }

      // Hash password if it's being updated
      if (updateUserDto.password) {
        updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      await user.update(updateUserDto);
      return user;
    } finally {
      childSpan.finish();
    }
  }

  async deleteUser(span: opentracing.Span, id: string): Promise<void> {
    const childSpan = span.tracer().startSpan('db-query', { childOf: span });

    try {
      const user = await this.userRepository.findByPk(id);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      await user.destroy();
      childSpan.log({ event: 'user_deleted', userId: id });
    } finally {
      childSpan.finish();
    }
  }

  async login(loginDto: LoginDto): Promise<{
    user: Partial<User>;
    access_token: string;
    refresh_token: string;
  }> {
    const { email, password } = loginDto;

    // Fetch the user and include role in the query
    const user = await this.userRepository.findOne({
      where: { email },
      attributes: { exclude: ['role_id', 'branch_id', 'bank_account_id'] }, // Do NOT exclude password
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] }, // Make sure role is included
        { model: Branch, as: 'branch', attributes: ['id', 'name'] },
        {
          model: bank_account,
          as: 'bank_account',
          attributes: [
            'id',
            'account_number',
            'ifsc_code',
            'bank_name',
            'bank_branch',
          ],
        },
      ],
    });

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Include role in the JWT payload (either admin or co-admin)
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role.name, // Add the role here
    };

    // 🔹 Convert Sequelize instance to plain object and remove password
    const safeUser = user.get({ plain: true });
    delete safeUser.password;
    return {
      user: safeUser, // Return user object without password
      access_token: this.jwtService.sign(payload, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '1h',
      }),
      refresh_token: this.jwtService.sign(payload, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '1d',
      }),
    };
  }
  async findAll(
    span: opentracing.Span,
    params: WhereOptions<User>,
    order: any[] = [['created_at', 'DESC']], // Default order by created_at DESC
  ): Promise<User[]> {
    const childSpan = span.tracer().startSpan('db-query', { childOf: span });

    try {
      return await this.userRepository.findAll({
        where: params,
        order: order,
        attributes: { exclude: ['password'] },
        include: [
          { model: Role, as: 'role', attributes: ['id', 'name'] },
          { model: Branch, as: 'branch', attributes: ['id', 'name'] },
          {
            model: bank_account,
            as: 'bank_account',
            attributes: [
              'id',
              'account_number',
              'ifsc_code',
              'bank_name',
              'bank_branch',
            ],
          },
        ],
      });
    } finally {
      childSpan.finish();
    }
  }

  async findByEmail(email: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async refreshToken(refreshToken: string): Promise<{ access_token: string }> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      return {
        access_token: this.jwtService.sign(
          {
            email: payload.email,
            sub: payload.sub,
          },
          {
            secret: this.configService.get<string>('JWT_SECRET'),
            expiresIn: '1h',
          },
        ),
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    // Check if user exists
    const user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Generate a reset token valid for 1 hour
    const resetToken = this.jwtService.sign(
      { email, type: 'reset' },
      {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: '15m',
      },
    );
    const resetUrl = `https://nium-forex-agent-portal.vercel.app/reset-password?token=${resetToken}`;

    try {
      // Send password reset email
      await this.mailService.sendMail(
        email,
        'Password Reset Request',
        `Click the link to reset your password: ${resetUrl}`,
        `<p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`,
      );

      return { message: 'Password reset link sent to your email.' };
    } catch (error) {
      this.logger.error(`Error sending reset email: ${error.message}`);

      throw new InternalServerErrorException(
        'Failed to send password reset email',
      );
    }
  }
  async resetPassword(
    token: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<{ message: string }> {
    if (newPassword !== confirmPassword) {
      throw new UnauthorizedException('Passwords do not match');
    }

    let payload;
    try {
      payload = verify(token, this.configService.get<string>('JWT_SECRET'));
      if (payload.type !== 'reset') {
        throw new UnauthorizedException('Invalid token type');
      }
    } catch (error) {
      this.logger.error(error);
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.userRepository.findOne({
      where: { email: payload.email },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Hash the new password and update the user
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.update({ password: hashedPassword });

    return { message: 'Password reset successfully.' };
  }

  async validateUser(payload: any) {
    const { email } = payload;
    return this.findByEmail(email);
  }
}
