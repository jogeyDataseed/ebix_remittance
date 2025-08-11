import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class EncryptedPayloadDto {
  @ApiProperty()
  @IsString()
  encryptedKey: string;

  @ApiProperty()
  @IsString()
  encryptedValue: string;

  @ApiProperty()
  @IsString()
  iv: string;
}
