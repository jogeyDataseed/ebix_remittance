import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { UserRole } from 'src/database/models/rem-user-roles.model';
import { RemUser } from 'src/database/models/rem-users.model';
import { RemRole } from 'src/database/models/rem-roles.model';
import {
  CreateUserRoleDto,
  UpdateUserRoleDto,
} from '../../dto/rem-user-role.dto';

@Injectable()
export class UserRoleService {
  constructor(
    @Inject('REM_USER_ROLE_REPOSITORY')
    private readonly userRoleRepository: typeof UserRole,

    @Inject('REM_USER_REPOSITORY')
    private readonly userRepository: typeof RemUser,

    @Inject('REM_ROLE_REPOSITORY')
    private readonly roleRepository: typeof RemRole,
  ) {}

  async findAll(
    span: opentracing.Span,
    params: WhereOptions<UserRole>,
  ): Promise<UserRole[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-all-user-roles', { childOf: span });
    try {
      return await this.userRoleRepository.findAll({ where: params });
    } finally {
      childSpan.finish();
    }
  }

  async findOne(span: opentracing.Span, id: string): Promise<UserRole> {
    const childSpan = span
      .tracer()
      .startSpan('find-user-role', { childOf: span });
    try {
      const userRole = await this.userRoleRepository.findOne({ where: { id } });
      if (!userRole) throw new NotFoundException('UserRole not found');
      return userRole;
    } finally {
      childSpan.finish();
    }
  }

  async create(
    span: opentracing.Span,
    dto: CreateUserRoleDto,
  ): Promise<UserRole> {
    const childSpan = span
      .tracer()
      .startSpan('create-user-role', { childOf: span });
    try {
      // Ensure user exists
      const user = await this.userRepository.findByPk(dto.user_id);
      if (!user) throw new NotFoundException('User not found');

      // Ensure role exists
      const role = await this.roleRepository.findByPk(dto.role_id);
      if (!role) throw new NotFoundException('Role not found');

      // Prevent duplicate assignment
      const existing = await this.userRoleRepository.findOne({
        where: { user_id: dto.user_id, role_id: dto.role_id },
      });
      if (existing)
        throw new ConflictException('Role already assigned to user');

      const userRole = this.userRoleRepository.build(dto);
      await userRole.save();
      return userRole;
    } finally {
      childSpan.finish();
    }
  }

  async update(
    span: opentracing.Span,
    id: string,
    dto: UpdateUserRoleDto,
  ): Promise<UserRole> {
    const childSpan = span
      .tracer()
      .startSpan('update-user-role', { childOf: span });
    try {
      const userRole = await this.userRoleRepository.findByPk(id);
      if (!userRole) throw new NotFoundException('UserRole not found');

      await userRole.update(dto);
      return userRole;
    } finally {
      childSpan.finish();
    }
  }

  async delete(span: opentracing.Span, id: string): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-user-role', { childOf: span });
    try {
      const userRole = await this.userRoleRepository.findByPk(id);
      if (!userRole) throw new NotFoundException('UserRole not found');
      await userRole.destroy();
    } finally {
      childSpan.finish();
    }
  }
}
