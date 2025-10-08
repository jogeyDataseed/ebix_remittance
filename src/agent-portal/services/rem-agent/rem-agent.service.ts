import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { Agent } from 'src/database/models/rem-agents.model';
import { CreateAgentDto, UpdateAgentDto } from '../../dto/rem-agent.dto';

@Injectable()
export class AgentService {
  constructor(
    @Inject('REM_AGENT_REPOSITORY')
    private readonly agentRepository: typeof Agent,
  ) {}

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
      });
    } finally {
      childSpan.finish();
    }
  }

  async findOne(span: opentracing.Span, id: string): Promise<Agent> {
    const childSpan = span.tracer().startSpan('find-agent', { childOf: span });

    try {
      const agent = await this.agentRepository.findOne({
        where: { id: id },
      });
      if (!agent) {
        throw new NotFoundException('Agent not found');
      }
      return agent;
    } finally {
      childSpan.finish();
    }
  }

  async createAgent(span: opentracing.Span, dto: CreateAgentDto): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('create-agent', { childOf: span });
    try {
      const basic = dto.basicInformation;
      const existing = await this.agentRepository.findOne({
        where: { agent_code: basic.agent_code },
      });

      if (existing) throw new ConflictException('Agent already exists');

      const agent = await this.agentRepository.create({
        agent_code: basic.agent_code,
        agent_name: basic.agent_name,
        email: basic.emailId,
        phone_number: basic.phoneNo,
        agent_type: basic.agentType,
        agent_branch_city: basic.agentBranchCity,
        agent_ho_branch_state: basic.agentHOBranchState,
        rm_name: basic.ebixRMName, // Changed from ebix_rm_name
        rm_branch_name: basic.ebixRMBranchName, // Changed from ebix_rm_branch_name
        system_code: basic.systemCode,
        status: basic.status,
        monthly_credit_limit: basic.monthlyCreditLimit,
        total_credit_days: basic.totalCreditDays,

        company_details: dto.companyDetails,
        finance_details: dto.financeDetails,
        documents: dto.documents,
        product_purpose: dto.productPurpose,
        rate_margin: dto.rateMargin,
        commission: dto.commission,
      });

      return { message: 'Agent created successfully', id: agent.id };
    } finally {
      childSpan.finish();
    }
  }

  async updateAgent(
    span: opentracing.Span,
    id,
    dto: UpdateAgentDto,
  ): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('update-agent', { childOf: span });

    try {
      const existing = await this.agentRepository.findOne({
        where: { id: id },
      });

      if (!existing) throw new NotFoundException('Agent not found');
      const updatedAgent = await this.agentRepository.update(
        {
          ...dto.basicInformation,
          company_details: dto.companyDetails,
          finance_details: dto.financeDetails,
          documents: dto.documents,
          product_purpose: dto.productPurpose,
          rate_margin: dto.rateMargin,
          commission: dto.commission,
        },
        {
          where: { id: id },
        },
      );

      return { message: 'Agent updated successfully', id: id };
    } finally {
      childSpan.finish();
    }
  }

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
