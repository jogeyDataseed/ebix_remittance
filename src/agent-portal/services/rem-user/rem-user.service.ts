import {
  Injectable,
  Inject,
  NotFoundException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WhereOptions } from 'sequelize';
import { RemUser } from '../../../database/models/rem-users.model';
import { RemRole } from '../../../database/models/rem-roles.model';
import { AgentUser } from '../../../database/models/rem-agent-users.model';
import {
  CreateBranchAgentDto,
  CreateSuperCheckerDto,
  CreateUserDto,
  UpdateUserDto,
} from '../../../agent-portal/dto/rem-user.dto';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from '../../../agent-portal/dto/login.dto';
import { MailerService } from '../../../shared/services/mailer/mailer.service';
import { ConfigService } from '@nestjs/config';
import { Span } from 'opentracing';
import { UserRole } from 'src/database/models/rem-user-roles.model';
import { SuperCheckerMapping } from 'src/database/models/rem-superchecker-agents.model';
import { Agent } from 'src/database/models/rem-agents.model';

export interface UserCreationResponse {
  message: string;
  user: RemUser;
}

@Injectable()
export class RemUserService {
  constructor(
    @Inject('REM_USER_REPOSITORY')
    private readonly userModel: typeof RemUser,

    @Inject('REM_ROLE_REPOSITORY')
    private readonly roleRepository: typeof RemRole,

    @Inject('REM_USER_ROLE_REPOSITORY')
    private readonly userRoleRepository: typeof UserRole,

    @Inject('REM_AGENT_REPOSITORY')
    private readonly agentRepository: typeof Agent,

    @Inject('REM_AGENT_USER_REPOSITORY')
    private readonly agentUserRepository: typeof AgentUser,

    @Inject('REM_SUPER_CHECKER_MAPPING_REPOSITORY')
    private readonly superCheckerMappingRepository: typeof SuperCheckerMapping,

    private readonly jwtService: JwtService,
    private readonly mailService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  async findAll(
    span?: Span,
    where: WhereOptions<RemUser> = {},
    order: any[] = [['createdAt', 'DESC']],
  ): Promise<RemUser[]> {
    span?.log({ event: 'query-users', where, order });
    const result = await this.userModel.findAll({
      where,
      order,
      attributes: { exclude: ['password'] },
      include: [RemRole, AgentUser],
    });
    span?.log({ event: 'query-complete', count: result.length });
    return result;
  }

  async createUser(
    span: Span,
    dto: CreateUserDto,
    token?: string,
  ): Promise<UserCreationResponse> {
    span?.log({ event: 'create-user', email: dto.email });
    console.log('dto', dto);

    const existing = await this.userModel.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      span?.log({ event: 'conflict', message: 'Email already exists' });
      throw new HttpException('Email already exists', HttpStatus.CONFLICT);
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = await this.userModel.create({
      email: dto.email,
      password: hashedPassword,
      is_active: dto.is_active ?? true,
    });

    if (dto.roleIds?.length) {
      await user.$set('roles', dto.roleIds);
    }
    if (dto.agentUserIds?.length) {
      await user.$set('agent_users', dto.agentUserIds);
    }

    span?.log({ event: 'user-created', userId: user.id });
    return { user, message: 'User created successfully' };
  }

  async updateUser(
    span: Span,
    id: string,
    dto: UpdateUserDto,
  ): Promise<RemUser> {
    span?.log({ event: 'update-user', userId: id });

    const user = await this.userModel.findByPk(id);
    if (!user) {
      span?.log({ event: 'not-found', userId: id });
      throw new NotFoundException('User not found');
    }

    if (dto.password) dto.password = await bcrypt.hash(dto.password, 10);

    await user.update(dto);

    if (dto.roleIds) {
      await user.$set('roles', dto.roleIds);
    }
    if (dto.agentUserIds) {
      await user.$set('agent_users', dto.agentUserIds);
    }

    span?.log({ event: 'user-updated', userId: user.id });
    return user;
  }

  async deleteUser(span: Span, id: string): Promise<void> {
    span?.log({ event: 'delete-user', userId: id });
    const user = await this.userModel.findByPk(id);
    if (!user) {
      span?.log({ event: 'not-found', userId: id });
      throw new NotFoundException('User not found');
    }
    await user.destroy();
    span?.log({ event: 'deleted', userId: id });
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const user = await this.userModel.findOne({
      where: { email },
      include: [
        {
          model: RemRole,
          through: { attributes: [] }, // hide UserRole join table fields
          attributes: ['id', 'role_name'], // only select necessary fields
        },
      ],
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const payload = {
      sub: user.id,
      // roles: user.roles.map(r => r.role_name)
    };

    const access_token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('ACCESS_TOKEN_EXPIRY') || '1h',
    });

    const refresh_token = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('REFRESH_TOKEN_EXPIRY') || '7d',
    });

    const safeUser = user.get({ plain: true });
    delete safeUser.password;

    return { access_token, refresh_token, user: safeUser };
  }

  async findByEmail(email: string): Promise<RemUser> {
    const user = await this.userModel.findOne({
      where: { email },
      attributes: { exclude: ['password'] },
      include: [RemRole, AgentUser],
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async refreshToken(refreshToken: string): Promise<{ access_token: string }> {
    try {
      const decoded = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      const payload = { sub: decoded.sub, roles: decoded.roles };
      const access_token = this.jwtService.sign(payload, {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: '1h',
      });
      return { access_token };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.findByEmail(email);
    await this.mailService.sendMail(
      user.email,
      'Password Reset',
      'Click link to reset password',
      '<p>Password reset link</p>',
    );
    return { message: `Reset link sent to ${user.email}` };
  }

  async resetPassword(
    token: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<{ message: string }> {
    if (newPassword !== confirmPassword) {
      throw new UnauthorizedException('Passwords do not match');
    }

    const payload = this.jwtService.verify(token, {
      secret: this.configService.get<string>('JWT_SECRET'),
    });
    if (!payload || payload.type !== 'reset') {
      throw new UnauthorizedException('Invalid token');
    }

    const user = await this.userModel.findByPk(payload.sub);
    if (!user) throw new NotFoundException('User not found');

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return { message: 'Password reset successfully' };
  }

  async createSuperChecker(
    span: Span,
    dto: CreateSuperCheckerDto,
  ): Promise<any> {
    try {
      const existing = await this.userModel.findOne({
        where: { email: dto.email },
      });
      if (existing) throw new ConflictException('Email already exists');

      //  console.log("first",dto);return
      const user = await this.userModel.create({
        full_name: dto.full_name,
        phone_number: dto.phone_number,
        product_types: dto.product_types,
        email: dto.email,
        password: await bcrypt.hash(dto.password, 10),
        is_active: dto.status ?? true,
        created_at: new Date(),
      });

      const role = await this.roleRepository.findOne({
        where: { role_name: 'super_checker' },
      });
      if (!role) throw new NotFoundException('SuperChecker role not found');

      await this.userRoleRepository.create({
        user_id: user.id,
        role_id: role.id,
      });

      if (dto.agent_ids?.length) {
        const mappings = dto.agent_ids.map((agentId) => ({
          super_checker_id: user.id,
          agent_id: agentId,
        }));

        await this.superCheckerMappingRepository.bulkCreate(mappings);
      }

      return { message: `${dto.email} SuperChecker created successfully` };
    } finally {
      span.finish();
    }
  }

  async getAllSuperCheckers(): Promise<any> {
    const role = await this.roleRepository.findOne({
      where: { role_name: 'super_checker' },
    });
    if (!role) throw new NotFoundException('SuperChecker role not found');

    const superCheckers = await this.userModel.findAll({
      include: [
        {
          model: UserRole,
          where: { role_id: role.id },
          attributes: [],
        },
        {
          model: SuperCheckerMapping,
          as: 'super_checker_mappings',
          include: [
            {
              model: RemUser,
            },
          ],
          attributes: [],
        },
      ],
      attributes: [
        'id',
        'full_name',
        'email',
        'phone_number',
        'product_types',
        'is_active',
        'created_at',
      ],
    });

    return superCheckers;
  }

  async createBranchAgent(span: Span, dto: CreateBranchAgentDto): Promise<any> {
    try {
      // 1. Check if user already exists
      const existing = await this.userModel.findOne({
        where: { email: dto.email },
      });
      if (existing) throw new ConflictException('Email already exists');

      // 2. Create the user
      const user = await this.userModel.create({
        email: dto.email,
        password: await bcrypt.hash(dto.password, 10),
        is_active: dto.status ?? true,
        created_at: new Date(),
      });

      // 3. Get the role dynamically from DTO
      const role = await this.roleRepository.findOne({
        where: { role_name: dto.role },
      });
      if (!role) throw new NotFoundException(`${dto.role} role not found`);

      // 4. Map agents if applicable
      if (dto.agent_ids?.length) {
        // Prepare AgentUser entries
        await this.agentUserRepository.create({
          agent_id: dto.agent_ids ? dto.agent_ids[0] : null, // take first agent if exists
          user_id: user.id,
          role_id: role.id,
        });
      }

      return { message: `${dto.email} created successfully` };
    } finally {
      span.finish();
    }
  }

  async getAllBranchAgents(): Promise<any> {
    const branchRoles = [
      'branch_agent_checker',
      'branch_agent_both',
      'branch_agent_maker',
      'branch_agent_admin',
    ];

    const agents = await this.agentUserRepository.findAll({
      include: [
        {
          model: this.userModel,
          as: 'user',
          attributes: [
            'id',
            'full_name',
            'email',
            'phone_number',
            'product_types',
            'is_active',
            'created_at',
          ],
        },
        {
          model: Agent,
          as: 'agent',
          attributes: ['agent_code', 'agent_name'],
        },
        {
          model: this.roleRepository,
          as: 'role',
          where: { role_name: branchRoles },
          attributes: ['id', 'role_name'],
        },
      ],
    });

    return agents.map((a) => ({
      agent_vendor_code: a.agent?.agent_code || '-',
      agent_entity_name: a.agent?.agent_name || '-',
      full_name: a.user?.full_name || '-',
      email: a.user?.email || '-',
      role: a.role?.role_name || '-',
      type: a.user?.product_types ? a.user.product_types.join(', ') : '-',
    }));
  }
}
