import {
  UseGuards,
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtGuard } from '../../../auth/jwt.guard';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';

import { Agent } from '../../../database/models/rem-agents.model';
import { AgentService } from '../../services/rem-agent/rem-agent.service';
import { CreateAgentDto } from '../../dto/rem-agent.dto';
// import { UpdateAgentDto } from '../../dto/rem-agent.dto';

@ApiTags('Agents')
@Controller('agents')
@ApiBearerAuth('access_token')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  // 🔹 Get all agents
  // @UseGuards(JwtGuard)
  @Get()
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Get all agents' })
  @ApiResponse({ status: 200, description: 'List of agents', type: [Agent] })
  async findAll(@Query() params: Record<string, any> = {}): Promise<Agent[]> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-all-agents-request');

    try {
      const whereCondition: WhereOptions<Agent> = params as WhereOptions<Agent>;
      return await this.agentService.findAll(span, whereCondition);
    } finally {
      span.finish();
    }
  }

  // 🔹 Get one agent
  // @UseGuards(JwtGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get agent by ID' })
  @ApiResponse({ status: 200, description: 'Agent found', type: Agent })
  @ApiResponse({ status: 404, description: 'Agent not found' })
  async findOne(@Param('id') id: string): Promise<Agent> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-agent-request');

    try {
      return await this.agentService.findOne(span, id);
    } finally {
      span.finish();
    }
  }

  // 🔹 Create agent
  // @UseGuards(JwtGuard)
  @Post()
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Create a new agent' })
  @ApiBody({ type: CreateAgentDto })
  @ApiResponse({
    status: 201,
    description: 'Agent created successfully',
    type: Agent,
  })
  async create(@Body() createAgentDto: CreateAgentDto): Promise<Agent> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-agent-request');

    try {
      return await this.agentService.createAgent(span, createAgentDto);
    } finally {
      span.finish();
    }
  }

  // 🔹 Update agent
  // @UseGuards(JwtGuard)
  @Put(':id')
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Update an agent' })
  // @ApiBody({ type: UpdateAgentDto })
  @ApiResponse({ status: 200, description: 'Agent updated successfully' })
  @ApiResponse({ status: 404, description: 'Agent not found' })
  async update(
    @Param('id') id: string,
    // @Body() updateAgentDto: UpdateAgentDto,
  ): Promise<Agent> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-agent-request');

    try {
      return;
      // return await this.agentService.updateAgent(span, id, updateAgentDto);
    } finally {
      span.finish();
    }
  }

  // 🔹 Delete agent
  @UseGuards(JwtGuard)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an agent' })
  @ApiResponse({ status: 200, description: 'Agent deleted successfully' })
  @ApiResponse({ status: 404, description: 'Agent not found' })
  async delete(@Param('id') id: string): Promise<{ message: string }> {
    return;
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('delete-agent-request');
    try {
      await this.agentService.deleteAgent(span, id);
      return { message: 'Agent deleted successfully' };
    } finally {
      span.finish();
    }
  }
}
