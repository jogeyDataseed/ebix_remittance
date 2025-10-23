import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  Unique,
  DataType,
  HasMany,
  BelongsTo,
} from 'sequelize-typescript';
import { AgentUser } from './rem-agent-users.model';
import { bank_account } from './bank_account.model';

@Table({
  tableName: 'agents',
  timestamps: false,
})
export class Agent extends Model<Agent> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @Unique
  @AllowNull(false)
  @Column(DataType.STRING)
  agent_code: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  agent_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  email?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  phone_number?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  agent_type?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  agent_branch_city?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  agent_ho_branch_state?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  rm_name?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  rm_branch_name?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  system_code?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  agent_eon_code?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  status?: string;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  monthly_credit_limit?: number;

  @AllowNull(true)
  @Column(DataType.INTEGER)
  total_credit_days?: number;

  @AllowNull(true)
  @Column(DataType.JSONB)
  company_details?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  finance_details?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  documents?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  product_purpose?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  rate_margin?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  commission?: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  corporate_onboarding?: object;

  @AllowNull(true)
  @Column({ type: DataType.ARRAY(DataType.STRING), field: 'agent_category' })
  agent_category: string[];

  @HasMany(() => AgentUser)
  agent_users: AgentUser[];

  @HasMany(() => bank_account, {
    foreignKey: 'owner_id',
    scope: { owner_type: 'agent' },
    as: 'agent_bank_accounts',
  })
  agent_bank_accounts: bank_account[];

  // @BelongsTo(() => Agent, {
  //   foreignKey: 'owner_id',
  //   targetKey: 'id',
  //   constraints: false,
  // })
  // agent: Agent;

  @AllowNull(true)
  @Column(DataType.STRING)
  entity_name?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  pan_no?: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  date_of_incorporation?: string;
}
