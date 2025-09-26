import {
  UseGuards,
  Controller,
  Headers,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UnauthorizedException,
  UseInterceptors,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { AgentUser } from 'src/database/models/rem-agent-users.model';
import { AgentUserService } from '../../services/rem-agent-user/rem-agent-user.service';
import {
  CreateAgentUserDto,
  UpdateAgentUserDto,
} from '../../dto/rem-agent-user.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtGuard } from '../../../auth/jwt.guard';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';

@ApiTags('Agent Users')
@Controller('agent-users')
@ApiBearerAuth('access_token')
export class AgentUserController {
  constructor(private readonly agentUserService: AgentUserService) {}

  @UseGuards(JwtGuard)
  @Get()
  @UseInterceptors(AESEncryptionInterceptor)
  async findAll(
    @Query() params: Record<string, any> = {},
  ): Promise<AgentUser[]> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-all-agent-users');

    const whereCondition: WhereOptions<AgentUser> =
      params as WhereOptions<AgentUser>;

    try {
      return await this.agentUserService.findAll(span, whereCondition);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  @UseInterceptors(AESEncryptionInterceptor)
  async findOne(@Param('id') id: string): Promise<AgentUser> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-agent-user');

    try {
      return await this.agentUserService.findOne(span, id);
    } finally {
      span.finish();
    }
  }

  // @UseGuards(JwtGuard)
  @Post()
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Assign user to agent with role' })
  @ApiResponse({
    status: 201,
    description: 'The AgentUser relation has been successfully created.',
    type: AgentUser,
  })
  async create(
    @Body() dto: CreateAgentUserDto,
    @Headers('Authorization') authHeader: string,
  ): Promise<AgentUser> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-agent-user');
    const token = authHeader?.replace('Bearer ', '');
    if (!token) {
      throw new UnauthorizedException('Authorization token missing or invalid');
    }

    try {
      return await this.agentUserService.create(span, dto);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Put(':id')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Update agent-user relation' })
  @ApiResponse({
    status: 200,
    description: 'Relation updated',
    type: AgentUser,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAgentUserDto,
  ): Promise<AgentUser> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-agent-user');

    try {
      return await this.agentUserService.update(span, id, dto);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete agent-user relation' })
  @ApiResponse({ status: 200, description: 'Relation deleted successfully' })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('delete-agent-user');

    try {
      await this.agentUserService.delete(span, id);
      return { message: 'AgentUser relation deleted successfully' };
    } finally {
      span.finish();
    }
  }
}
