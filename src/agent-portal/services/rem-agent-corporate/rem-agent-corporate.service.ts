import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { AgentCorporate } from '../../../database/models/rem-agent-corporate.model';
import { CreateAgentCorporateDto } from '../../dto/agent-corporate.dto';

@Injectable()
export class AgentCorporateService {
  constructor(
    @Inject('REM_AGENT_CORPORATE_REPOSITORY')
    private readonly agentCorporateRepository: typeof AgentCorporate,
  ) {}

  /**
   * Get all corporate agents with optional filters
   */
  async findAll(
    span: opentracing.Span,
    params: WhereOptions<AgentCorporate> = {},
  ): Promise<AgentCorporate[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-all-agent-corporates', { childOf: span });

    try {
      return await this.agentCorporateRepository.findAll({ where: params });
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Get a single corporate agent by ID
   */
  async findOne(span: opentracing.Span, id: string): Promise<AgentCorporate> {
    const childSpan = span
      .tracer()
      .startSpan('find-agent-corporate', { childOf: span });

    try {
      const agent = await this.agentCorporateRepository.findByPk(id);

      if (!agent) {
        throw new NotFoundException('Agent corporate not found');
      }

      return agent;
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Create a new corporate agent
   */
  async createAgentCorporate(
    span: opentracing.Span,
    createDto: CreateAgentCorporateDto,
  ): Promise<AgentCorporate> {
    const childSpan = span
      .tracer()
      .startSpan('create-agent-corporate', { childOf: span });

    try {
      const agent = this.agentCorporateRepository.build({
        ...createDto,
      });

      await agent.save();

      return await this.agentCorporateRepository.findByPk(agent.id);
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Update a corporate agent
   */
  async updateAgentCorporate(
    span: opentracing.Span,
    id: string,
    updateDto: Partial<CreateAgentCorporateDto>,
  ): Promise<AgentCorporate> {
    const childSpan = span
      .tracer()
      .startSpan('update-agent-corporate', { childOf: span });

    try {
      const agent = await this.agentCorporateRepository.findByPk(id);

      if (!agent) {
        throw new NotFoundException('Agent corporate not found');
      }

      await agent.update(updateDto);

      return agent;
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Delete a corporate agent
   */
  async deleteAgentCorporate(
    span: opentracing.Span,
    id: string,
  ): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-agent-corporate', { childOf: span });

    try {
      const agent = await this.agentCorporateRepository.findByPk(id);

      if (!agent) {
        throw new NotFoundException('Agent corporate not found');
      }

      await agent.destroy();
    } finally {
      childSpan.finish();
    }
  }
  async getAllAgentCorporates(
    span: opentracing.Span,
    id: string,
  ): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('find-bank-account', { childOf: span });

    try {
      const account = await this.agentCorporateRepository.findAll({
        where: { owner_id: id },
      });
      if (!account) {
        throw new NotFoundException('Bank account not found');
      }
      return account;
    } finally {
      childSpan.finish();
    }
  }
}
