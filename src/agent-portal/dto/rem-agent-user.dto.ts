import { IsUUID, IsNotEmpty } from 'class-validator';

export class CreateAgentUserDto {
  @IsUUID()
  @IsNotEmpty()
  agent_id: string;

  @IsUUID()
  @IsNotEmpty()
  user_id: string;

  @IsUUID()
  @IsNotEmpty()
  role_id: string;
}

export class UpdateAgentUserDto {
  @IsUUID()
  agent_id?: string;

  @IsUUID()
  user_id?: string;

  @IsUUID()
  role_id?: string;
}
