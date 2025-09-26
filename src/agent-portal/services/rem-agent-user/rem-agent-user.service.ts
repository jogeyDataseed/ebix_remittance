import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { AgentUser } from 'src/database/models/rem-agent-users.model';
import { RemUser } from 'src/database/models/rem-users.model';
import { Agent } from 'src/database/models/rem-agents.model';
import { RemRole } from 'src/database/models/rem-roles.model';
import {
  CreateAgentUserDto,
  UpdateAgentUserDto,
} from '../../dto/rem-agent-user.dto';

@Injectable()
export class AgentUserService {
  constructor(
    @Inject('REM_AGENT_USER_REPOSITORY')
    private readonly agentUserRepository: typeof AgentUser,

    @Inject('REM_USER_REPOSITORY')
    private readonly userRepository: typeof RemUser,

    @Inject('REM_AGENT_REPOSITORY')
    private readonly agentRepository: typeof Agent,

    @Inject('REM_ROLE_REPOSITORY')
    private readonly roleRepository: typeof RemRole,
  ) {}

  async findAll(
    span: opentracing.Span,
    params: WhereOptions<AgentUser>,
  ): Promise<AgentUser[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-all-agent-users', { childOf: span });
    try {
      return await this.agentUserRepository.findAll({
        where: params,
        include: [RemUser, Agent, RemRole],
      });
    } finally {
      childSpan.finish();
    }
  }

  async findOne(span: opentracing.Span, id: string): Promise<AgentUser> {
    const childSpan = span
      .tracer()
      .startSpan('find-agent-user', { childOf: span });
    try {
      const agentUser = await this.agentUserRepository.findOne({
        where: { id },
        include: [RemUser, Agent, RemRole],
      });
      if (!agentUser) throw new NotFoundException('AgentUser not found');
      return agentUser;
    } finally {
      childSpan.finish();
    }
  }

  async create(
    span: opentracing.Span,
    dto: CreateAgentUserDto,
  ): Promise<AgentUser> {
    const childSpan = span
      .tracer()
      .startSpan('create-agent-user', { childOf: span });
    try {
      // Ensure user exists
      const user = await this.userRepository.findByPk(dto.user_id);
      if (!user) throw new NotFoundException('User not found');

      // Ensure agent exists
      const agent = await this.agentRepository.findByPk(dto.agent_id);
      if (!agent) throw new NotFoundException('Agent not found');

      // Ensure role exists
      const role = await this.roleRepository.findByPk(dto.role_id);
      if (!role) throw new NotFoundException('Role not found');

      // Prevent duplicate assignment
      const existing = await this.agentUserRepository.findOne({
        where: {
          user_id: dto.user_id,
          agent_id: dto.agent_id,
          role_id: dto.role_id,
        },
      });
      if (existing)
        throw new ConflictException(
          'User already assigned to this agent with the same role',
        );

      const agentUser = this.agentUserRepository.build(dto);
      await agentUser.save();
      return agentUser;
    } finally {
      childSpan.finish();
    }
  }

  async update(
    span: opentracing.Span,
    id: string,
    dto: UpdateAgentUserDto,
  ): Promise<AgentUser> {
    const childSpan = span
      .tracer()
      .startSpan('update-agent-user', { childOf: span });
    try {
      const agentUser = await this.agentUserRepository.findByPk(id);
      if (!agentUser) throw new NotFoundException('AgentUser not found');

      await agentUser.update(dto);
      return agentUser;
    } finally {
      childSpan.finish();
    }
  }

  async delete(span: opentracing.Span, id: string): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-agent-user', { childOf: span });
    try {
      const agentUser = await this.agentUserRepository.findByPk(id);
      if (!agentUser) throw new NotFoundException('AgentUser not found');
      await agentUser.destroy();
    } finally {
      childSpan.finish();
    }
  }
}
