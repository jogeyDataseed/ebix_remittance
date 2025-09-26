import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { RemUser } from './rem-users.model';
import { Agent } from './rem-agents.model';

@Table({
  tableName: 'super_checker_mapping',
  timestamps: false,
})
export class SuperCheckerMapping extends Model<SuperCheckerMapping> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @ForeignKey(() => RemUser)
  @Column({ type: DataType.UUID })
  super_checker_id: string;

  @ForeignKey(() => Agent)
  @Column({ type: DataType.UUID })
  agent_id: string;

  // Associations
  @BelongsTo(() => RemUser, 'super_checker_id')
  super_checker: RemUser;

  @BelongsTo(() => Agent, 'agent_id')
  agent: Agent;
}
