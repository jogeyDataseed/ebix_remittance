import {
  Table,
  Column,
  Model,
  DataType,
  CreatedAt,
  DefaultScope,
} from 'sequelize-typescript';

@Table({
  tableName: 'third_party_api_logs',
  timestamps: true,
  underscored: true,
})
export class ApiLog extends Model {
  @Column({
    type: DataType.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  })
  id: number;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
    field: 'document_id',
  })
  document_id: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
    field: 'order_id',
  })
  order_id: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
    field: 'profile_id',
  })
  profile_id: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: false,
  })
  api_name: string;

  @Column(DataType.TEXT)
  request_url: string;

  @Column(DataType.STRING(10))
  request_method: string;

  @Column(DataType.TEXT)
  request_body: string;

  @Column(DataType.TEXT)
  request_headers: string;

  @Column(DataType.INTEGER)
  response_status: number;

  @Column(DataType.TEXT)
  response_body: string;

  @Column(DataType.TEXT)
  response_headers: string;

  @Column(DataType.TEXT)
  error_message: string;

  @Column(DataType.INTEGER)
  duration_ms: number;

  @CreatedAt
  @Column(DataType.DATE)
  created_at: Date;

  @Column(DataType.JSONB)
  metadata: Record<string, any>;
}
