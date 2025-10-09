import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';

@Table({
  tableName: 'agent_corporate',
  timestamps: true,
})
export class AgentCorporate extends Model<AgentCorporate> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  entity_name: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  pan_number: string;

  @AllowNull(false)
  @Column(DataType.DATEONLY)
  date_of_incorporation: Date;

  @AllowNull(false)
  @Column(DataType.STRING)
  entity_type: string; // e.g., Corporate / Proprietor

  @AllowNull(false)
  @Column(DataType.STRING)
  cin: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  address: string;

  @AllowNull(true)
  @Column(DataType.UUID)
  created_by: string;

  @AllowNull(true)
  @Column(DataType.UUID)
  updated_by: string;

  @CreatedAt
  @Column(DataType.DATE)
  created_at: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at: Date;

  @AllowNull(true)
  @Column(DataType.UUID)
  owner_id: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  owner_type: string;
}
