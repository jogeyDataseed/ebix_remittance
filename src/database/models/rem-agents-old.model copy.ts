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
} from 'sequelize-typescript';
import { AgentUser } from './rem-agent-users.model';

@Table({
  tableName: 'agents',
  timestamps: false,
})
export class Agent extends Model<Agent> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'agent_code' })
  agent_code: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'agent_name' })
  agent_name: string;

  @HasMany(() => AgentUser)
  agent_users: AgentUser[];
}
