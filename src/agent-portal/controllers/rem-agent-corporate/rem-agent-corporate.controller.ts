import {
  UseGuards,
  Controller,
  Get,
  Query,
  Post,
  Body,
  Param,
  Put,
  Delete,
  NotFoundException,
} from '@nestjs/common';
import { AgentCorporateService } from '../../services/rem-agent-corporate/rem-agent-corporate.service';
import { AgentCorporate } from '../../../database/models/rem-agent-corporate.model';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import {
  CreateAgentCorporateDto,
  UpdateAgentCorporateDto,
} from '../../dto/agent-corporate.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtGuard } from '../../../auth/jwt.guard';
import { Agent } from 'src/database/models/rem-agents.model';

@ApiTags('Agent Corporate')
@Controller('agent-corporates')
// @ApiBearerAuth('access_token')
export class AgentCorporateController {
  constructor(private readonly agentCorporateService: AgentCorporateService) {}

  /**
   * Get all corporate agents with optional filters
   */
  // @UseGuards(JwtGuard)
  @Get()
  @ApiOperation({ summary: 'Get all corporate agents with optional filtering' })
  @ApiResponse({
    status: 200,
    description: 'List of corporate agents',
    type: [AgentCorporate],
  })
  async findAll(
    @Query() params: Record<string, any>,
  ): Promise<AgentCorporate[]> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-all-agent-corporates-request');

    try {
      span.log({ event: 'query-start', filters: params });

      const whereCondition: WhereOptions<AgentCorporate> =
        params as WhereOptions<AgentCorporate>;
      const agents = await this.agentCorporateService.findAll(
        span,
        whereCondition,
      );

      span.log({ event: 'query-success', count: agents.length });

      return agents;
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'query-failed', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  /**
   * Get a single corporate agent by ID
   */
  // @UseGuards(JwtGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get a corporate agent by ID' })
  @ApiParam({ name: 'id', description: 'Agent Corporate ID', type: 'string' })
  @ApiResponse({
    status: 200,
    description: 'Agent corporate found',
    type: AgentCorporate,
  })
  @ApiResponse({ status: 404, description: 'Agent corporate not found' })
  async findOne(@Param('id') id: string): Promise<AgentCorporate> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-agent-corporate-by-id-request');

    try {
      span.log({ event: 'searching-agent-corporate', agentId: id });

      const agent = await this.agentCorporateService.findOne(span, id);

      span.log({ event: 'agent-corporate-found', agentId: id });

      return agent;
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'agent-corporate-not-found', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  /**
   * Create a new corporate agent
   */
  // @UseGuards(JwtGuard)
  @Post()
  @ApiOperation({ summary: 'Create a new corporate agent' })
  @ApiResponse({
    status: 201,
    description: 'Agent corporate successfully created',
    type: AgentCorporate,
  })
  @ApiResponse({ status: 400, description: 'Invalid data provided' })
  async createAgentCorporate(
    @Body() createDto: CreateAgentCorporateDto,
  ): Promise<AgentCorporate> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-agent-corporate-request');

    try {
      span.log({
        event: 'creating-agent-corporate',
        entity_name: createDto.entity_name,
      });

      const agent = await this.agentCorporateService.createAgentCorporate(
        span,
        createDto,
      );

      span.log({ event: 'agent-corporate-created', agentId: agent.id });

      return agent;
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'creation-failed', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  /**
   * Update a corporate agent
   */
  // @UseGuards(JwtGuard)
  @Put(':id')
  @ApiOperation({ summary: 'Update a corporate agent' })
  @ApiParam({ name: 'id', description: 'Agent Corporate ID', type: 'string' })
  @ApiResponse({
    status: 200,
    description: 'Agent corporate successfully updated',
    type: AgentCorporate,
  })
  @ApiResponse({ status: 404, description: 'Agent corporate not found' })
  async updateAgentCorporate(
    @Param('id') id: string,
    @Body() updateDto: UpdateAgentCorporateDto,
  ): Promise<AgentCorporate> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-agent-corporate-request');

    try {
      span.log({ event: 'updating-agent-corporate', agentId: id });

      const agent = await this.agentCorporateService.updateAgentCorporate(
        span,
        id,
        updateDto,
      );

      span.log({ event: 'agent-corporate-updated', agentId: agent.id });

      return agent;
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'update-failed', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  /**
   * Delete a corporate agent
   */
  @UseGuards(JwtGuard)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a corporate agent' })
  @ApiParam({ name: 'id', description: 'Agent Corporate ID', type: 'string' })
  @ApiResponse({
    status: 200,
    description: 'Agent corporate successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Agent corporate not found' })
  async deleteAgentCorporate(
    @Param('id') id: string,
  ): Promise<{ message: string }> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('delete-agent-corporate-request');

    try {
      span.log({ event: 'deleting-agent-corporate', agentId: id });

      await this.agentCorporateService.deleteAgentCorporate(span, id);

      span.log({ event: 'agent-corporate-deleted', agentId: id });

      return { message: 'Agent corporate successfully deleted' };
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'delete-failed', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }

  @Get('getAllAgentCorporates/:id')
  async getAllAgentCorporates(@Param('id') id: string): Promise<any> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-bank-account-by-id-request');

    try {
      span.log({ event: 'searching-bank-account', accountId: id });

      const account = await this.agentCorporateService.getAllAgentCorporates(
        span,
        id,
      );

      span.log({ event: 'bank-account-found', accountId: id });

      return account;
    } catch (error) {
      span.setTag('error', true);
      span.log({ event: 'bank-account-not-found', error: error.message });
      throw error;
    } finally {
      span.finish();
    }
  }
}
