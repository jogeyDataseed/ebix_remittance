import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { Agent } from 'src/database/models/rem-agents.model';
import { CreateAgentDto } from '../../dto/rem-agent.dto';
import { UpdateAgentDto } from '../../dto/rem-agent.dto';

@Injectable()
export class AgentService {
  constructor(
    @Inject('REM_AGENT_REPOSITORY')
    private readonly agentRepository: typeof Agent,
  ) {}

  // Fetch all agents with optional filters
  async findAll(
    span: opentracing.Span,
    params: WhereOptions<Agent>,
  ): Promise<Agent[]> {
    const childSpan = span.tracer().startSpan('db-query-agents', {
      childOf: span,
    });

    try {
      return await this.agentRepository.findAll({
        where: params,
        // include: { all: true },
      });
    } finally {
      childSpan.finish();
    }
  }

  // Fetch a single agent by ID
  async findOne(span: opentracing.Span, id: string): Promise<Agent> {
    const childSpan = span.tracer().startSpan('find-agent', { childOf: span });

    try {
      const agent = await this.agentRepository.findOne({
        where: { id: id },
        // include: { all: true },
      });
      if (!agent) {
        throw new NotFoundException('Agent not found');
      }
      return agent;
    } finally {
      childSpan.finish();
    }
  }

  // Create a new agent
  async createAgent(
    span: opentracing.Span,
    createAgentDto: CreateAgentDto,
  ): Promise<Agent> {
    const childSpan = span
      .tracer()
      .startSpan('create-agent', { childOf: span });

    try {
      // Check if agent code already exists
      const existingAgent = await this.agentRepository.findOne({
        where: { agent_code: createAgentDto.agent_code },
      });
      if (existingAgent) {
        throw new ConflictException('Agent with this code already exists');
      }

      // Create new agent instance
      const agent = this.agentRepository.build({
        agent_code: createAgentDto.agent_code,
        agent_name: createAgentDto.agent_name,
      });

      await agent.save();
      return agent;
    } finally {
      childSpan.finish();
    }
  }

  // Update an agent
  async updateAgent(
    span: opentracing.Span,
    id: string,
    updateAgentDto: UpdateAgentDto,
  ): Promise<Agent> {
    const childSpan = span
      .tracer()
      .startSpan('update-agent', { childOf: span });

    try {
      const agent = await this.agentRepository.findOne({ where: { id } });
      if (!agent) {
        throw new NotFoundException('Agent not found');
      }

      await agent.update({
        agent_code: updateAgentDto.agent_code ?? agent.agent_code,
        agent_name: updateAgentDto.agent_name ?? agent.agent_name,
      });

      return agent;
    } finally {
      childSpan.finish();
    }
  }

  // Delete an agent
  async deleteAgent(span: opentracing.Span, id: string): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-agent', { childOf: span });

    try {
      const agent = await this.agentRepository.findOne({ where: { id } });
      if (!agent) {
        throw new NotFoundException('Agent not found');
      }

      await agent.destroy();
    } finally {
      childSpan.finish();
    }
  }
}
