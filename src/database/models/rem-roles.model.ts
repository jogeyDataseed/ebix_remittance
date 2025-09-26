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
import { UserRole } from './rem-user-roles.model';

@Table({
  tableName: 'rem_roles',
  timestamps: false,
})
export class RemRole extends Model<RemRole> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'role_name' })
  role_name: string;

  @HasMany(() => UserRole)
  user_roles: UserRole[];
}
