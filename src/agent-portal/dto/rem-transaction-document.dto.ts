// src/dto/rem-transaction-document.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { DocumentType } from '../../database/models/rem-transaction-document.model';

export class UploadTransactionDocumentDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  transaction_id: string;

  @ApiProperty({ enum: DocumentType, example: DocumentType.PAN_CARD })
  @IsEnum(DocumentType)
  @IsNotEmpty()
  document_type: DocumentType;

  @ApiProperty({ example: 'PAN Card Front Side' })
  @IsString()
  @IsNotEmpty()
  document_name: string;

  @ApiProperty({
    example: 'Additional remarks about the document',
    required: false,
  })
  @IsString()
  @IsOptional()
  remarks?: string;
}

export class UploadTransactionDocumentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  transaction_id: string;

  @ApiProperty()
  document_type: string;

  @ApiProperty()
  document_name: string;

  @ApiProperty()
  file_path: string;

  @ApiProperty()
  file_name: string;

  @ApiProperty()
  mime_type: string;

  @ApiProperty()
  file_size: number;

  @ApiProperty()
  verification_status: string;

  @ApiProperty()
  url: string;

  @ApiProperty()
  message: string;
}

export class UpdateDocumentVerificationDto {
  @ApiProperty({ example: 'VERIFIED' })
  @IsString()
  @IsNotEmpty()
  verification_status: string;

  @ApiProperty({ example: 'checker-001' })
  @IsString()
  @IsNotEmpty()
  verified_by: string;

  @ApiProperty({ example: 'Document meets all requirements', required: false })
  @IsString()
  @IsOptional()
  remarks?: string;

  @ApiProperty({
    example: 'Image blurry, please upload clear copy',
    required: false,
  })
  @IsString()
  @IsOptional()
  rejection_reason?: string;
}
