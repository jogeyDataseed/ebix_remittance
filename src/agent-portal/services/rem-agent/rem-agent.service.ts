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
import { RemUser } from 'src/database/models/rem-users.model';
import * as bcrypt from 'bcryptjs';
import { RemRole } from 'src/database/models/rem-roles.model';
import { AgentUser } from 'src/database/models/rem-agent-users.model';
import { UserRole } from 'src/database/models/rem-user-roles.model';

@Injectable()
export class AgentService {
  constructor(
    @Inject('REM_USER_REPOSITORY')
    private readonly userModel: typeof RemUser,

    @Inject('REM_ROLE_REPOSITORY')
    private readonly roleRepository: typeof RemRole,

    @Inject('REM_AGENT_REPOSITORY')
    private readonly agentRepository: typeof Agent,

    @Inject('REM_AGENT_USER_REPOSITORY')
    private readonly agentUserRepository: typeof AgentUser,

    @Inject('REM_USER_ROLE_REPOSITORY')
    private readonly userRoleRepository: typeof UserRole,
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

  private async generateAgentCode(): Promise<string> {
    const latestAgent = await this.agentRepository.findOne({
      order: [['created_at', 'DESC']],
      attributes: ['agent_code'],
    });

    let nextNumber = 1;

    if (latestAgent && latestAgent.agent_code) {
      const numberPart = latestAgent.agent_code.replace('AGNT', '');
      const lastNumber = parseInt(numberPart, 10);

      if (!isNaN(lastNumber)) {
        nextNumber = lastNumber + 1;
      }
    }

    return `AGNT${nextNumber.toString().padStart(4, '0')}`;
  }

  async createAgent(span: opentracing.Span, dto: CreateAgentDto): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('create-agent', { childOf: span });

    try {
      const agent_code = await this.generateAgentCode();

      const basic = dto.basicInformation;

      const agent = await this.agentRepository.create({
        agent_code,
        agent_name: basic.agent_name,
        email: basic.emailId,
        phone_number: basic.phoneNo,
        agent_type: basic.agentType,
        agent_branch_city: basic.agentBranchCity,
        agent_ho_branch_state: basic.agentHOBranchState,
        rm_name: basic.rm_name,
        rm_branch_name: basic.rm_branch_name,
        system_code: basic.systemCode,

        status: basic.status,
        monthly_credit_limit: basic.monthlyCreditLimit,
        total_credit_days: basic.totalCreditDays,
        agent_eon_code: basic.agent_eon_code,
        agent_category: basic.agent_category,
        entity_name: basic.entity_name,
        pan_no: basic.pan_no,
        date_of_incorporation: basic.date_of_incorporation,

        company_details: dto.companyDetails,
        finance_details: dto.financeDetails,
        documents: dto.documents,
        product_purpose: dto.productPurpose,
        rate_margin: dto.rateMargin,
        commission: dto.commission,
      });

      const user = await this.userModel.create({
        email: basic.emailId,
        full_name: basic.agent_name,
        phone_number: basic.phoneNo,
        address_city: basic.agentBranchCity,
        address_state: basic.agentHOBranchState,
        address_branch: basic.agentBranchCity,
        password: await bcrypt.hash(basic.password, 10),
        is_active: basic?.status == 'ACTIVE' ? true : false,
        created_at: new Date(),
        user_type: 'AGENT_ADMIN',
      });

      const role = await this.roleRepository.findOne({
        where: { role_name: 'agent_admin' },
      });
      if (!role) throw new NotFoundException(`AGENT_ADMIN role not found`);

      await this.userRoleRepository.create({
        user_id: user.id,
        role_id: role.id,
      });

      if (agent) {
        await this.agentUserRepository.create({
          agent_id: agent.id,
          user_id: user.id,
          role_id: role.id,
        });
      }

      return {
        message: 'Agent created successfully',
        id: agent.id,
        agent_code,
      };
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
