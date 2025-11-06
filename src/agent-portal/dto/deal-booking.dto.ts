// src/dto/create-deal-booking.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsUUID,
  IsDateString,
} from 'class-validator';
import {
  TransactionType,
  PaymentStatus,
  KycStatus,
  DealStatus,
} from '../../database/models/deal-bookings';

export class CreateDealBookingDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  customer_name: string;

  @ApiProperty({ example: 'USD' })
  @IsString()
  @IsNotEmpty()
  currency_code: string;

  @ApiProperty({ example: 10000 })
  @IsNumber()
  @IsNotEmpty()
  deal_amount: number;

  @ApiProperty({ example: 500, required: false })
  @IsNumber()
  @IsOptional()
  margin_amount?: number;

  @ApiProperty({ example: 'DEAL-001' })
  @IsString()
  @IsOptional()
  deal_code?: string;

  @ApiProperty({ example: 'user-123', required: false })
  @IsString()
  @IsOptional()
  created_by?: string;

  @ApiProperty({ enum: TransactionType, example: TransactionType.REMITTANCE })
  @IsEnum(TransactionType)
  @IsNotEmpty()
  transaction_type: TransactionType;

  @ApiProperty({
    enum: PaymentStatus,
    example: PaymentStatus.PENDING,
    required: false,
  })
  @IsEnum(PaymentStatus)
  @IsOptional()
  payment_status?: PaymentStatus;

  @ApiProperty({ enum: KycStatus, example: KycStatus.PENDING, required: false })
  @IsEnum(KycStatus)
  @IsOptional()
  kyc_status?: KycStatus;

  @ApiProperty({ enum: DealStatus, example: DealStatus.DRAFT, required: false })
  @IsEnum(DealStatus)
  @IsOptional()
  status?: DealStatus;

  // Additional fields with proper types
  @ApiProperty({ example: 'INR', required: false })
  @IsString()
  @IsOptional()
  fx_currency?: string;

  @ApiProperty({ example: 75.5, required: false })
  @IsNumber()
  @IsOptional()
  settlement_rate?: number;

  @ApiProperty({ example: 76.0, required: false })
  @IsNumber()
  @IsOptional()
  customer_rate?: number;

  @ApiProperty({ example: 'john.doe@email.com', required: false })
  @IsString()
  @IsOptional()
  applicant_email?: string;

  @ApiProperty({ example: '1234567890', required: false })
  @IsString()
  @IsOptional()
  applicant_mobile?: string;

  @ApiProperty({ example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  applicant_pan?: string;

  @ApiProperty({ example: '1990-01-01', required: false })
  @IsDateString()
  @IsOptional()
  applicant_dob?: string; // Keep as string for DTO, convert to Date in service

  @ApiProperty({ example: 'Education', required: false })
  @IsString()
  @IsOptional()
  purpose?: string;

  @ApiProperty({ example: 'Jane Doe', required: false })
  @IsString()
  @IsOptional()
  payee_name?: string;

  @ApiProperty({ example: 'FGHIJ5678K', required: false })
  @IsString()
  @IsOptional()
  payee_pan?: string;

  @ApiProperty({ example: '1985-05-15', required: false })
  @IsDateString()
  @IsOptional()
  payee_dob?: string;
}

export class UpdateDealBookingDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @ApiProperty({
    enum: DealStatus,
    example: DealStatus.APPROVED,
    required: false,
  })
  @IsEnum(DealStatus)
  @IsOptional()
  status?: DealStatus;

  @ApiProperty({ example: 'approved', required: false })
  @IsString()
  @IsOptional()
  booking_status?: string;

  @ApiProperty({
    enum: PaymentStatus,
    example: PaymentStatus.SUCCESS,
    required: false,
  })
  @IsEnum(PaymentStatus)
  @IsOptional()
  payment_status?: PaymentStatus;

  @ApiProperty({ example: 'approver-123', required: false })
  @IsString()
  @IsOptional()
  approved_by?: string;

  @ApiProperty({
    enum: KycStatus,
    example: KycStatus.VERIFIED,
    required: false,
  })
  @IsEnum(KycStatus)
  @IsOptional()
  kyc_status?: KycStatus;

  @ApiProperty({ example: 'Payment processed successfully', required: false })
  @IsString()
  @IsOptional()
  remarks?: string;
}

export class ApproveDealDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'approver-123' })
  @IsString()
  @IsNotEmpty()
  approved_by: string;

  @ApiProperty({ example: 'Deal approved after verification', required: false })
  @IsString()
  @IsOptional()
  remarks?: string;
}
