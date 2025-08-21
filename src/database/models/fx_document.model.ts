import {
  Table,
  Column,
  Model,
  DataType,
  Default,
  PrimaryKey,
  ForeignKey,
  Unique,
  AllowNull,
} from 'sequelize-typescript';

import { User } from './user.model';

@Table({
  tableName: 'fx_documents',
  timestamps: false,
})
export class FxDocuments extends Model<FxDocuments> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @Unique
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUIDV4 })
  hashed_key: string;

  @AllowNull(false)
  @Unique
  @Column({ type: DataType.STRING })
  name: string;

  @AllowNull(false)
  @Unique
  @Column({ type: DataType.STRING })
  display_name: string;

  @Column({ type: DataType.STRING })
  type: string;

  @AllowNull(false)
  @Unique
  @Column({ type: DataType.STRING })
  code: string;

  @Default(true)
  @Column(DataType.BOOLEAN)
  is_active: boolean;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_deleted: boolean;

  @Column(DataType.JSON)
  fields_required: Record<string, any>;

  @Column(DataType.TEXT)
  description: string;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_back_required: boolean;

  @ForeignKey(() => User)
  @Column(DataType.UUID)
  created_by: string;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  created_at: Date;

  @ForeignKey(() => User)
  @Column(DataType.UUID)
  updated_by: string;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  updated_at: Date;
}
