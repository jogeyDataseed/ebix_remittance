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
  tableName: 'partner_environments',
  timestamps: false,
})
export class PartnerEnvironment extends Model<PartnerEnvironment> {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  id: number;

  @ForeignKey(() => Partner)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  partner_id: string;

  @AllowNull(false)
  @Column({
    type: DataType.ENUM('dev', 'uat', 'prod'),
  })
  env: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  pem_s3_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  webhook_url: string;

  @BelongsTo(() => Partner)
  partner: Partner;
}
