import {
  Table,
  Column,
  Model,
  ForeignKey,
  PrimaryKey,
  Default,
  DataType,
  BelongsTo,
} from 'sequelize-typescript';
import { RemUser } from './rem-users.model';
import { RemRole } from './rem-roles.model';

@Table({
  tableName: 'user_roles',
  timestamps: false,
})
export class UserRole extends Model<UserRole> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @ForeignKey(() => RemUser)
  @Column({ type: DataType.UUID })
  user_id: string;

  @ForeignKey(() => RemRole)
  @Column({ type: DataType.UUID })
  role_id: string;

  @BelongsTo(() => RemUser)
  user: RemUser;

  @BelongsTo(() => RemRole)
  role: RemRole;
}
