import {
  Table,
  Column,
  Model,
  ForeignKey,
  PrimaryKey,
  Default,
  DataType,
  BelongsTo,
  AllowNull,
} from 'sequelize-typescript';
import { RemUser } from './rem-users.model';
import { Agent } from './rem-agents.model';
import { RemRole } from './rem-roles.model';

@Table({
  tableName: 'agent_users',
  timestamps: false,
})
export class AgentUser extends Model<AgentUser> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @ForeignKey(() => Agent)
  @Column({ type: DataType.UUID })
  agent_id: string;

  @ForeignKey(() => RemUser)
  @Column({ type: DataType.UUID })
  user_id: string;

  @ForeignKey(() => RemRole)
  @Column({ type: DataType.UUID })
  role_id: string;

  @AllowNull(true)
  @Column({
    type: DataType.ARRAY(DataType.UUID),
  })
  checker_list?: string[];

  @BelongsTo(() => Agent)
  agent: Agent;

  @BelongsTo(() => RemUser)
  user: RemUser;

  @BelongsTo(() => RemRole)
  role: RemRole;
}
