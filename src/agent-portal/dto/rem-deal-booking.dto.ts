// src/dto/create-rem-deal.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsDateString,
  IsBoolean,
} from 'class-validator';
import {
  TransactionType,
  PaymentMethod,
} from '../../database/models/rem-deal-booking.model';

export class CreateRemDealDto {
  @IsBoolean()
  @IsOptional()
  create_transaction?: boolean;

  @IsBoolean()
  @IsOptional()
  create_kyc?: boolean;

  @IsBoolean()
  @IsOptional()
  create_payment?: boolean;

  @ApiProperty({ example: 'DEAL-001' })
  @IsString()
  @IsOptional()
  deal_code?: string;

  @ApiProperty({ enum: TransactionType, example: TransactionType.REMITTANCE })
  @IsEnum(TransactionType)
  @IsNotEmpty()
  transaction_type: TransactionType;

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

  @ApiProperty({ example: 75.5, required: false })
  @IsNumber()
  @IsOptional()
  settlement_rate?: number;

  @ApiProperty({ example: 76.0, required: false })
  @IsNumber()
  @IsOptional()
  customer_rate?: number;

  @ApiProperty({ example: 'user-123' })
  @IsString()
  @IsNotEmpty()
  created_by: string;

  // Transaction Fields
  @ApiProperty({ example: 'TXN-001', required: false })
  @IsString()
  @IsOptional()
  transaction_id?: string;

  @ApiProperty({ example: 'INR', required: false })
  @IsString()
  @IsOptional()
  fx_currency?: string;

  @ApiProperty({ example: 10000, required: false })
  @IsNumber()
  @IsOptional()
  fx_amount?: number;

  @ApiProperty({ example: 'Education', required: false })
  @IsString()
  @IsOptional()
  purpose?: string;

  @ApiProperty({ example: 'Business', required: false })
  @IsString()
  @IsOptional()
  source_of_funds?: string;

  @ApiProperty({ example: '2024-12-31', required: false })
  @IsDateString()
  @IsOptional()
  valuation_date?: string;

  // KYC Fields
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  @IsNotEmpty()
  customer_name: string;

  @ApiProperty({ example: 'john.doe@email.com' })
  @IsString()
  @IsNotEmpty()
  applicant_email: string;

  @ApiProperty({ example: '1234567890' })
  @IsString()
  @IsNotEmpty()
  applicant_mobile: string;

  @ApiProperty({ example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  applicant_pan?: string;

  @ApiProperty({ example: '1990-01-01', required: false })
  @IsDateString()
  @IsOptional()
  applicant_dob?: string;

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

  @ApiProperty({ example: 500000, required: false })
  @IsNumber()
  @IsOptional()
  declared_education_loan_amount?: number;

  @ApiProperty({ example: 100000, required: false })
  @IsNumber()
  @IsOptional()
  previous_transaction_amount?: number;

  @ApiProperty({ example: 50000, required: false })
  @IsNumber()
  @IsOptional()
  declared_previous_amount?: number;

  @ApiProperty({ example: 'Self', required: false })
  @IsString()
  @IsOptional()
  paid_by?: string;

  // Payment Fields
  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.UPI,
    required: false,
  })
  @IsEnum(PaymentMethod)
  @IsOptional()
  payment_method?: PaymentMethod;

  @ApiProperty({ example: 'PAY-REF-001', required: false })
  @IsString()
  @IsOptional()
  payment_reference?: string;

  @ApiProperty({ example: 'user@upi', required: false })
  @IsString()
  @IsOptional()
  upi_id?: string;

  @ApiProperty({ example: 'SBI', required: false })
  @IsString()
  @IsOptional()
  bank_name?: string;
}

export class CreateRemDealResponseDto {
  @ApiProperty()
  deal: any;

  @ApiProperty()
  transaction: any;

  @ApiProperty()
  kyc_details: any;

  @ApiProperty()
  payment_record: any;

  @ApiProperty()
  message: string;
}

export class NewTcsDto {
  @ApiProperty({
    example: 'Personal Visit / Leisure Travel',
    description: 'Purpose of the remittance transaction',
  })
  @IsString()
  purpose: string;

  @ApiProperty({
    example: 'BYBPC7719J',
    description: 'PAN number of the user',
  })
  @IsString()
  panNumber: string;

  @ApiProperty({
    example: 'Education Loan',
    description: 'Source of funds',
  })
  @IsString()
  sourceofFund: string; // must match your JSON request key

  @ApiProperty({
    example: '1000',
    description: 'Declaration amount',
  })
  @IsString()
  declarationAmt: string; // must match your JSON request key

  @ApiProperty({
    example: '1320000',
    description: 'Transaction amount',
  })
  @IsString()
  txnAmount: string;
}

export class GstTcsDto {
  @ApiProperty({ example: '100000', description: 'Transaction Amount' })
  @IsString()
  txnAmount: string;
}
