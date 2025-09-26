import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import * as opentracing from 'opentracing';
import * as crypto from 'crypto';

import { CreateRoleDto, UpdateRoleDto } from '../../dto/rem-role.dto.';
import { WhereOptions } from 'sequelize';
import { RemRole } from 'src/database/models/rem-roles.model';
import { RemUser } from 'src/database/models/rem-users.model';

@Injectable()
export class RemRoleService {
  constructor(
    @Inject('REM_ROLE_REPOSITORY')
    private readonly roleRepository: typeof RemRole,

    @Inject('REM_USER_REPOSITORY')
    private readonly userRepository: typeof RemUser,
  ) {}

  // Fetch all roles with optional filters
  async findAll(
    span: opentracing.Span,
    params: WhereOptions<RemRole>,
  ): Promise<RemRole[]> {
    const childSpan = span.tracer().startSpan('db-query', { childOf: span });

    try {
      return await this.roleRepository.findAll({ where: params });
    } finally {
      childSpan.finish();
    }
  }

  // Fetch a single role by ID
  async findOne(span: opentracing.Span, id: string): Promise<RemRole> {
    const childSpan = span.tracer().startSpan('find-role', { childOf: span });

    try {
      const role = await this.roleRepository.findOne({
        where: { id: id },
      });
      if (!role) {
        throw new NotFoundException('Role not found');
      }
      return role;
    } finally {
      childSpan.finish();
    }
  }

  async createRole(
    span: opentracing.Span,
    createRoleDto: CreateRoleDto,
  ): Promise<RemRole> {
    const childSpan = span.tracer().startSpan('create-role', { childOf: span });

    try {
      // Check if role already exists
      const existingRole = await this.roleRepository.findOne({
        where: { role_name: createRoleDto.role_name },
      });
      if (existingRole) {
        throw new ConflictException('Role already exists');
      }

      // Fetch User ID using `created_by`
      let createdById: string | null = null;
      if (createRoleDto.created_by) {
        const creatorUser = await this.userRepository.findOne({
          where: { id: createRoleDto.created_by }, // ✅ Querying `users` instead of `roles`
        });
        if (!creatorUser) {
          throw new NotFoundException('Creator user not found');
        }
        createdById = creatorUser.id;
      }

      // Create new role instance
      const role = this.roleRepository.build({
        role_name: createRoleDto.role_name,
      });

      await role.save();
      return role;
    } finally {
      childSpan.finish();
    }
  }

  // update a new role
  async updateRole(
    span: opentracing.Span,
    hashedKey: string,
    updateRoleDto: UpdateRoleDto,
  ): Promise<RemRole> {
    const childSpan = span.tracer().startSpan('update-role', { childOf: span });

    try {
      const role = await this.roleRepository.findOne({
        where: { id: hashedKey },
      });
      if (!role) {
        throw new NotFoundException('Role not found');
      }

      // Resolve hashed_key to ID for updated_by

      // Update the role
      await role.update({
        role_name: updateRoleDto.role_name ?? role.role_name,
      });

      return role;
    } finally {
      childSpan.finish();
    }
  }
}
