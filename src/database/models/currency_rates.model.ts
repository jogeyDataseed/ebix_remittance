import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  DataType,
  AllowNull,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

@Table({
  tableName: 'currency_rates',
  timestamps: false,
})
export class CurrencyRate extends Model<CurrencyRate> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Column({ type: DataType.STRING, allowNull: false })
  currency_code: string;

  @Column({ type: DataType.FLOAT, allowNull: false })
  card_buy_rate: number;

  @Column({ type: DataType.FLOAT, allowNull: false })
  card_sell_rate: number;

  @AllowNull(true)
  @Column({ type: DataType.FLOAT, defaultValue: 0 })
  holiday_margin?: number;

  @AllowNull(true)
  @Column({ type: DataType.JSONB, defaultValue: {} })
  time_wise_margin?: Record<string, number>;

  @Column({ field: 'created_at' })
  created_at: Date;

  @Column({ field: 'updated_at' })
  updated_at: Date;
}
