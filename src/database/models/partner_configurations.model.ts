import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  ForeignKey,
  BelongsTo,
  DataType,
  AutoIncrement,
} from 'sequelize-typescript';
import { Partner } from './partner.model';

@Table({
  tableName: 'partner_configurations',
  timestamps: false,
})
export class PartnerConfiguration extends Model<PartnerConfiguration> {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  id: number;

  @ForeignKey(() => Partner)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  partner_id: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  pem_s3_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  webhook_url: string;

  @BelongsTo(() => Partner)
  partner: Partner;
}
