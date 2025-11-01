import {
  Injectable,
  Inject,
  NotFoundException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
  ConflictException,
  BadRequestException,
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
  UpdateBranchAgentDto,
  UpdateSuperCheckerDto,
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
import { identity } from 'rxjs';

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

    const role = await this.roleRepository.findOne({
      where: { role_name: dto.role_name },
    });
    if (!role) throw new NotFoundException('SuperChecker role not found');

    await this.userRoleRepository.create({
      user_id: user.id,
      role_id: role.id,
    });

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

  async deleteUser(span: Span, id: string): Promise<any> {
    span?.log({ event: 'soft-delete-user', userId: id });

    const user = await this.userModel.findByPk(id);
    if (!user) {
      span?.log({ event: 'not-found', userId: id });
      throw new NotFoundException('User not found');
    }
    const updatedUser = await user.update({
      is_active: user.is_active ? false : true,
    });

    span?.log({ event: 'soft-deleted', userId: id });
    return updatedUser;
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const user = await this.userModel.findOne({
      where: { email },
      include: [
        {
          model: RemRole,
          as: 'roles',
          through: { attributes: [] },
          attributes: ['id', 'role_name'],
        },
      ],
    });
    console.log('first', user);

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

      const isActive = dto.is_active ?? true;
      const isBlocked = dto.is_blocked ?? false;

      if (isActive && isBlocked) {
        throw new BadRequestException(
          'A user cannot be both active and blocked.',
        );
      }
      const user = await this.userModel.create({
        full_name: dto.full_name,
        phone_number: dto.phone_number,
        product_types: dto.product_types,
        email: dto.email,
        password: await bcrypt.hash(dto.password, 10),
        is_active: isBlocked ? false : isActive,
        is_blocked: isActive ? false : isBlocked,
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

  // async getAllSuperCheckers(): Promise<any> {
  //   const role = await this.roleRepository.findOne({
  //     where: { role_name: 'super_checker' },
  //   });
  //   if (!role) throw new NotFoundException('SuperChecker role not found');

  //   const superCheckers = await this.userModel.findAll({
  //     include: [
  //       {
  //         model: UserRole,
  //         where: { role_id: role.id },
  //         attributes: [],
  //       },
  //       {
  //         model: SuperCheckerMapping,
  //         as: 'super_checker_mappings',
  //         include: [
  //           {
  //             model: RemUser,
  //           },
  //         ],
  //         attributes: [],
  //       },
  //     ],
  //     attributes: [
  //       'id',
  //       'full_name',
  //       'email',
  //       'phone_number',
  //       'product_types',
  //       'is_active',
  //       'created_at',
  //     ],
  //   });

  //   return superCheckers;
  // }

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
          attributes: ['agent_id'],
          include: [
            {
              model: RemUser,
              attributes: ['id', 'full_name', 'email'],
            },
          ],
        },
      ],
      attributes: [
        'id',
        'full_name',
        'email',
        'phone_number',
        'product_types',
        'is_active',
        'is_blocked',
        'created_at',
      ],
    });

    const formatted = superCheckers.map((sc: any) => ({
      id: sc.id,
      full_name: sc.full_name,
      email: sc.email,
      phone_number: sc.phone_number,
      product_types: sc.product_types,
      is_active: sc.is_active,
      is_blocked: sc.is_blocked,
      created_at: sc.created_at,
      agent_ids: sc.super_checker_mappings.map((m: any) => m.agent_id),
    }));

    return formatted;
  }

  async createBranchAgent(span: Span, dto: CreateBranchAgentDto): Promise<any> {
    try {
      const existing = await this.userModel.findOne({
        where: { email: dto.email },
      });
      if (existing) throw new ConflictException('Email already exists');

      const isActive = dto.is_active ?? true;
      const isBlocked = dto.is_blocked ?? false;

      // Enforce mutual exclusivity
      if (isActive && isBlocked) {
        throw new BadRequestException(
          'A user cannot be both active and blocked.',
        );
      }

      const user = await this.userModel.create(
        {
          email: dto.email,
          full_name: dto.full_name,
          phone_number: dto.phone_number,
          address_city: dto.address_city,
          address_state: dto.address_state,
          address_branch: dto.address_branch,
          password: await bcrypt.hash(dto.password, 10),
          is_active: isBlocked ? false : isActive,
          is_blocked: isActive ? false : isBlocked,
          created_at: new Date(),
        },
        { returning: true },
      );

      const role = await this.roleRepository.findOne({
        where: { role_name: dto.role },
      });
      if (!role) throw new NotFoundException(`${dto.role} role not found`);

      await this.userRoleRepository.create({
        user_id: user.id,
        role_id: role.id,
      });

      if (dto.agent_ids?.length) {
        await this.agentUserRepository.create({
          agent_id: dto.agent_ids ? dto.agent_ids[0] : null,
          user_id: user.id,
          role_id: role.id,
          checker_list: dto.checker_list ?? [],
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
      'branch_agent_co_admin',
    ];

    const agents = await this.agentUserRepository.findAll({
      attributes: ['checker_list'],
      include: [
        {
          model: this.userModel,
          as: 'user',
          attributes: [
            'id',
            'full_name',
            'email',
            'phone_number',
            'address_state',
            'address_city',
            'address_branch',
            'product_types',
            'is_active',
            'is_blocked',
            'created_at',
          ],
        },
        {
          model: Agent,
          as: 'agent',
          attributes: [
            'agent_code',
            'agent_name',
            'email',
            'agent_type',
            'rm_name',
            'rm_branch_name',
          ],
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
      id: a.user?.id || '-',
      agent_vendor_code: a.agent?.agent_code || '-',
      agent_entity_name: a.agent?.agent_name || '-',
      agent_entity_email: a.agent?.email || '-',
      agent_type: a.agent?.agent_type || '-',
      rm_name: a.agent?.rm_name || '-',
      rm_branch_name: a.agent?.rm_branch_name || '-',

      full_name: a.user?.full_name || '-',
      phone_number: a.user?.phone_number || '-',
      is_active: a.user?.is_active,
      is_blocked: a.user?.is_blocked,
      email: a.user?.email || '-',
      address_state: a.user?.address_state || '-',
      address_city: a.user?.address_city || '-',
      address_branch: a.user?.address_branch || '-',

      checker_list: a.checker_list,
      role: a.role?.role_name || '-',
      type: a.user?.product_types ? a.user.product_types.join(', ') : '-',
    }));
  }

  async updateBranchAgent(
    span: Span,
    userId: string,
    dto: UpdateBranchAgentDto,
  ): Promise<any> {
    try {
      span?.log({ event: 'update-branch-agent', userId });
      const user = await this.userModel.findByPk(userId);
      if (!user) {
        span?.log({ event: 'user-not-found', userId });
        throw new NotFoundException('User not found');
      }

      const updateData: any = {};

      if (dto.full_name) updateData.full_name = dto.full_name;
      if (dto.address_city) updateData.address_city = dto.address_city;
      if (dto.address_state) updateData.address_state = dto.address_state;
      if (dto.address_branch) updateData.address_branch = dto.address_branch;
      if (dto.phone_number) updateData.phone_number = dto.phone_number;
      if (dto.password)
        updateData.password = await bcrypt.hash(dto.password, 10); // ensure hashing

      // Handle mutually exclusive flags
      if (dto.is_active !== undefined || dto.is_blocked !== undefined) {
        const isActive = dto.is_active ?? user.is_active;
        const isBlocked = dto.is_blocked ?? user.is_blocked;

        if (isActive && isBlocked) {
          throw new BadRequestException(
            'A user cannot be both active and blocked.',
          );
        }

        updateData.is_active = isBlocked ? false : isActive;
        updateData.is_blocked = isActive ? false : isBlocked;
      }

      await user.update(updateData);

      let role;
      if (dto.role) {
        role = await this.roleRepository.findOne({
          where: { role_name: dto.role },
        });
        if (!role) {
          span?.log({ event: 'role-not-found', role: dto.role });
          throw new NotFoundException(`${dto.role} role not found`);
        }
      }

      if (dto.agent_ids && dto.agent_ids.length > 0) {
        await this.agentUserRepository.destroy({
          where: { user_id: userId },
        });

        for (const agentId of dto.agent_ids) {
          await this.agentUserRepository.create({
            user_id: userId,
            agent_id: agentId,
            role_id: role?.id || null,
          });
        }
        span?.log({
          event: 'agent-mappings-updated',
          agentCount: dto.agent_ids.length,
        });
      }

      span?.log({ event: 'branch-agent-updated', userId });
      return {
        message: 'Branch Agent updated successfully',
        user_id: userId,
        updated_fields: Object.keys(updateData),
      };
    } catch (error) {
      span?.setTag('error', true);
      span?.log({ error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  async updateSuperChecker(
    span: Span,
    userId: string,
    dto: UpdateSuperCheckerDto,
  ): Promise<any> {
    try {
      span?.log({ event: 'update-super-checker', userId });

      const user = await this.userModel.findByPk(userId);
      if (!user) {
        span?.log({ event: 'super-checker-not-found', userId });
        throw new NotFoundException('Super checker not found');
      }

      const updateData: any = {};

      // Basic field updates
      if (dto.full_name) updateData.full_name = dto.full_name;
      if (dto.phone_number) updateData.phone_number = dto.phone_number;
      if (dto.product_types) updateData.product_types = dto.product_types;

      // Handle mutually exclusive is_active / is_blocked logic
      if (dto.is_active !== undefined || dto.is_blocked !== undefined) {
        const isActive = dto.is_active ?? user.is_active;
        const isBlocked = dto.is_blocked ?? user.is_blocked;

        // Validation: cannot be both true
        if (isActive && isBlocked) {
          throw new BadRequestException(
            'A user cannot be both active and blocked.',
          );
        }

        updateData.is_active = isBlocked ? false : isActive;
        updateData.is_blocked = isActive ? false : isBlocked;
      }

      if (dto.password) {
        updateData.password = await bcrypt.hash(dto.password, 10);
      }

      await user.update(updateData);

      if (dto.agent_ids && dto.agent_ids.length > 0) {
        await this.superCheckerMappingRepository.destroy({
          where: { super_checker_id: userId },
        });

        const mappings = dto.agent_ids.map((agentId) => ({
          super_checker_id: userId,
          agent_id: agentId,
        }));

        await this.superCheckerMappingRepository.bulkCreate(mappings);
        span?.log({
          event: 'agent-mappings-updated',
          agentCount: dto.agent_ids.length,
        });
      }

      span?.log({ event: 'super-checker-updated', userId });
      return {
        message: `${dto.full_name} Super checker updated successfully`,
        user_id: userId,
        updated_fields: Object.keys(updateData),
      };
    } catch (error) {
      span?.setTag('error', true);
      span?.log({ error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }
}
