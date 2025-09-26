import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { UserRoleService } from '../../services/rem-user-role/rem-user-role.service';
import { UserRole } from '../../../database/models/rem-user-roles.model';
import {
  CreateUserRoleDto,
  UpdateUserRoleDto,
} from '../../dto/rem-user-role.dto';
import { JwtGuard } from '../../../auth/jwt.guard';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

@ApiTags('UserRoles')
@Controller('user-roles')
@ApiBearerAuth('access_token')
export class UserRoleController {
  constructor(private readonly userRoleService: UserRoleService) {}

  @UseGuards(JwtGuard)
  @Get()
  @UseInterceptors(AESEncryptionInterceptor)
  async findAll(
    @Query() params: Record<string, any> = {},
  ): Promise<UserRole[]> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-all-user-roles');
    try {
      return await this.userRoleService.findAll(span, params);
    } finally {
      span.finish();
    }
  }

  // @UseGuards(JwtGuard)
  @Get(':id')
  // @UseInterceptors(AESEncryptionInterceptor)
  async findOne(@Param('id') id: string): Promise<UserRole> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-user-role');
    try {
      return await this.userRoleService.findOne(span, id);
    } finally {
      span.finish();
    }
  }

  // @UseGuards(JwtGuard)
  @Post()
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Assign role to user' })
  async create(@Body() dto: CreateUserRoleDto): Promise<UserRole> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-user-role');
    try {
      return await this.userRoleService.create(span, dto);
    } catch (e) {
      throw new BadRequestException(e.message);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Put(':id')
  @UseInterceptors(AESEncryptionInterceptor)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
  ): Promise<UserRole> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-user-role');
    try {
      return await this.userRoleService.update(span, id, dto);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Delete(':id')
  @ApiOperation({ summary: 'Remove role from user' })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('delete-user-role');
    try {
      await this.userRoleService.delete(span, id);
      return { message: 'UserRole deleted successfully' };
    } finally {
      span.finish();
    }
  }
}
