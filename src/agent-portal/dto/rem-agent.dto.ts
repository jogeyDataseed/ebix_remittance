// dto/create-agent.dto.ts
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAgentDto {
  @IsNotEmpty()
  @IsString()
  agent_code: string;

  @IsNotEmpty()
  @IsString()
  agent_name: string;
}

export class UpdateAgentDto {
  @IsOptional()
  @IsString()
  agent_code?: string;

  @IsOptional()
  @IsString()
  agent_name?: string;
}
