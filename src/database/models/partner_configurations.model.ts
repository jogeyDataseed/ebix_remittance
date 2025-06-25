import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
} from 'sequelize-typescript';

@Table({
  tableName: 'partner_configurations',
  timestamps: false,
})
export class PartnerConfiguration extends Model<PartnerConfiguration> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @AllowNull(false)
  @Column({ type: DataType.UUID })
  partner_id: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  pem_s3_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING })
  webhook_url: string;

  @Column({ type: DataType.STRING })
  api_key: string;

  @Column({ type: DataType.STRING })
  partner_name: string;

  @Default(true)
  @Column({ type: DataType.BOOLEAN })
  is_active: boolean;
}
