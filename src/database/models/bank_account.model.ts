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
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { RemUser as User } from './rem-users.model';

@Table({
  tableName: 'bank_accounts',
  timestamps: true,
})
export class bank_account extends Model<bank_account> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  hashed_key: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  account_holder_name: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  account_number: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  bank_name: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  bank_branch: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  ifsc_code: string;

  @AllowNull(true)
  @Default(false)
  @Column(DataType.BOOLEAN)
  is_beneficiary: boolean;

  @AllowNull(false)
  @Column(DataType.UUID)
  created_by: string;

  @AllowNull(true)
  @Column(DataType.UUID)
  updated_by: string;

  @AllowNull(true)
  @Column(DataType.UUID)
  owner_id: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  owner_type: string;

  @CreatedAt
  @Column(DataType.DATE)
  created_at: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at: Date;
}
