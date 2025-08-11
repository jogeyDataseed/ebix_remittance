import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  Unique,
  DataType,
  ForeignKey,
  BelongsTo,
  BeforeCreate,
} from 'sequelize-typescript';
import { Role } from './role.model';
import { Branch } from './branch.model';
import { bank_account } from './bank_account.model';
import { Products } from './products.model';
import * as crypto from 'crypto';

@Table({
  tableName: 'users',
  timestamps: false,
})
export class User extends Model<User> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'email' })
  email: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'password' })
  password: string;

  @Unique
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUIDV4, field: 'hashed_key' })
  hashed_key: string;

  @ForeignKey(() => Role)
  @Column({ type: DataType.UUID, field: 'role_id' })
  role_id: string;

  @ForeignKey(() => Branch)
  @Column({ type: DataType.UUID, field: 'branch_id' })
  branch_id: string;

  @ForeignKey(() => bank_account)
  @Column({ type: DataType.UUID, field: 'bank_account_id' })
  bank_account_id: string;

  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  is_active: boolean;

  @AllowNull(false)
  @Column({
    type: DataType.ENUM('cash&carry', 'large_enterprise'),
    field: 'business_type',
  })
  business_type: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, field: 'created_by' })
  created_by: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, field: 'updated_by' })
  updated_by: string;

  // Associations
  @BelongsTo(() => Role)
  role: Role;

  @BelongsTo(() => Branch)
  branch: Branch;

  @BelongsTo(() => bank_account)
  bank_account: bank_account;

  // @BelongsTo(() => Products)
  // product: Products;

  @BelongsTo(() => User, { foreignKey: 'created_by', as: 'creator' })
  creator: User;

  @BelongsTo(() => User, { foreignKey: 'updated_by', as: 'updater' })
  updater: User;
}
