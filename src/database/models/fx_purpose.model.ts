import {
  Table,
  Column,
  Model,
  DataType,
  Default,
  PrimaryKey,
  ForeignKey,
  HasMany,
  NotNull,
  AllowNull,
} from 'sequelize-typescript';
import { User } from './user.model';
import { FxOrder } from './fx-order.model';

@Table({
  tableName: 'fx_purposes',
  timestamps: false,
})
export class FxPurpose extends Model<FxPurpose> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  hashed_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  purpose_name: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  purpose_code: string;

  @Default(true)
  @Column({ type: DataType.BOOLEAN })
  is_active: boolean;

  @ForeignKey(() => User)
  @Column(DataType.UUID)
  created_by: string;

  @Default(DataType.NOW)
  @Column({ type: DataType.DATE })
  created_at: Date;

  @ForeignKey(() => User)
  @Column(DataType.UUID)
  updated_by: string;

  @Default(DataType.NOW)
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
