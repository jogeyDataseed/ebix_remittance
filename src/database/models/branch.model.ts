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
  BeforeValidate,
} from 'sequelize-typescript';
import * as crypto from 'crypto';
import { User } from './user.model';
@Table({
  tableName: 'branches',
  timestamps: false,
})
export class Branch extends Model<Branch> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUIDV4, field: 'hashed_key' })
  hashed_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'name' })
  name: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'location' })
  location: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'city' })
  city: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'state' })
  state: string;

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
}
