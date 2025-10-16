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
  BelongsToMany,
} from 'sequelize-typescript';
import { UserRole } from './rem-user-roles.model';
import { RemRole } from './rem-roles.model';
import { AgentUser } from './rem-agent-users.model';
import { Agent } from './rem-agents.model';
import { SuperCheckerMapping } from './rem-superchecker-agents.model';

@Table({
  tableName: 'rem_users',
  timestamps: false,
})
export class RemUser extends Model<RemUser> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'email' })
  email: string;

  @AllowNull(true)
  @Column({ type: DataType.STRING, field: 'full_name' })
  full_name: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'password' })
  password: string;

  @Column({ type: DataType.STRING, allowNull: true })
  address_city: string;

  @Column({ type: DataType.STRING, allowNull: true })
  address_state: string;

  @Column({ type: DataType.STRING, allowNull: true })
  address_branch: string;

  @AllowNull(true)
  @Column({ type: DataType.STRING, field: 'phone_number' })
  phone_number: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_active: boolean;

  @AllowNull(true)
  @Column({ type: DataType.ARRAY(DataType.STRING), field: 'product_types' })
  product_types: string[];

  @HasMany(() => UserRole)
  user_roles: UserRole[];

  @BelongsToMany(() => RemRole, () => UserRole)
  roles: RemRole[];

  @HasMany(() => AgentUser)
  agent_users: AgentUser[];

  @HasMany(() => SuperCheckerMapping, 'super_checker_id') // <- Added this
  super_checker_mappings: SuperCheckerMapping[];

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  created_at: Date;

  @AllowNull(true)
  @Column({ type: DataType.STRING, field: 'user_type' })
  user_type: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_blocked: boolean;
}
