import {
  IsString,
  IsNotEmpty,
  IsOptional,
  ValidateNested,
  IsNumber,
  IsArray,
  IsBoolean,
  IsEnum,
  IsObject,
  IsUUID,
  ArrayNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

class BasicInformationDto {
  @IsString()
  @IsNotEmpty()
  agent_name: string;

  @IsString()
  @IsNotEmpty()
  emailId: string;

  @IsString()
  @IsOptional()
  phoneNo: string;

  @IsString()
  @IsNotEmpty()
  agentType: string;

  @IsString()
  @IsOptional()
  agentBranchCity: string;

  @IsString()
  @IsOptional()
  agentHOBranchState: string;

  @IsString()
  @IsOptional()
  rm_name: string;

  @IsString()
  @IsOptional()
  rm_branch_name: string;

  @IsString()
  @IsOptional()
  systemCode: string;

  @IsString()
  @IsNotEmpty()
  status: string;

  @IsOptional()
  @IsNumber()
  monthlyCreditLimit: number;

  @IsOptional()
  @IsNumber()
  totalCreditDays: number;

  @IsOptional()
  @IsString()
  agent_eon_code: string;

  @IsArray()
  @ArrayNotEmpty({ message: 'agent_category are required' })
  agent_category: string[];

  @IsNotEmpty()
  @IsString()
  password: string;

  @IsNotEmpty()
  @IsString()
  entity_name: string;

  @IsNotEmpty()
  @IsString()
  pan_no: string;

  @IsNotEmpty()
  @IsString()
  date_of_incorporation: string;
}

class CompanyDetailsDto {
  @IsString()
  @IsNotEmpty()
  gstClassification: string;

  @IsString()
  @IsNotEmpty()
  gstNumber: string;

  @IsOptional()
  @IsString()
  gstPhoneNo: string;

  @IsOptional()
  @IsString()
  flatDoorNumber: string;

  @IsOptional()
  @IsString()
  roadStreet: string;

  @IsOptional()
  @IsString()
  areaLocality: string;

  @IsOptional()
  @IsString()
  gstCity: string;

  @IsOptional()
  @IsString()
  gstState: string;

  @IsOptional()
  @IsString()
  pinCode: string;

  @IsOptional()
  @IsString()
  gstBranch: string;
}

class FinanceDetailsDto {
  @IsString()
  @IsNotEmpty()
  financeSpocName: string;

  @IsString()
  @IsNotEmpty()
  financeSpocEmail: string;

  @IsString()
  @IsNotEmpty()
  financeSpocPhoneNo: string;
}

class DocumentsDto {
  @IsString()
  @IsNotEmpty()
  agreementValid: string;

  @IsString()
  @IsNotEmpty()
  rbiLicenseCategory: string;

  @IsString()
  @IsNotEmpty()
  rbiLicenseValidity: string;

  @IsNumber()
  noOfBranches: number;

  @IsOptional()
  @IsString()
  extensionMonth: string;

  @IsOptional()
  @IsString()
  agreementCopy: string;

  @IsOptional()
  @IsString()
  rbiLicenseCopy: string;
}

export class ProductPurposeDto {
  @IsBoolean()
  addOnForexMargin: boolean;

  @IsBoolean()
  addOnNostroMargin: boolean;

  @IsBoolean()
  addOnTTMargin: boolean;

  @IsBoolean()
  addOnOtherChargersMargin: boolean;

  @IsBoolean()
  esignDocumentDownload: boolean;

  @IsBoolean()
  vkycDocumentDownload: boolean;

  @IsArray()
  @IsString({ each: true })
  chooseProductType: string[];

  @IsArray()
  @IsString({ each: true })
  purposeTypesForCard: string[];
}

class CurrencyRateDto {
  @IsNumber()
  buy: number;

  @IsNumber()
  sell: number;
}

class RemittanceSlabDto {
  @IsNumber()
  min: number;

  @IsNumber()
  max: number;

  @IsNumber()
  margin: number;
}

class RateMarginDto {
  @IsObject()
  currency: Record<string, CurrencyRateDto>;

  @IsObject()
  card: {
    markupFlat: number;
    markupPercent: number;
  };

  @IsObject()
  remittance: {
    slabs: RemittanceSlabDto[];
  };
}

class CurrencyMarginDto {
  @IsString()
  @IsNotEmpty()
  currency_code: string;

  @IsNumber()
  margin: number;
}

class ProductMarginDto {
  @IsString()
  @IsNotEmpty()
  agent_fixed_margin: string;

  @IsString()
  @IsNotEmpty()
  all_currency: string;

  @IsNumber()
  all_currency_margin: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CurrencyMarginDto)
  currency_list: CurrencyMarginDto[];
}

class NostroChargesDto {
  @IsString()
  @IsNotEmpty()
  type: string;

  @IsString()
  @IsNotEmpty()
  all_currency: string;

  @IsNumber()
  all_currency_margin: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CurrencyMarginDto)
  currency_list: CurrencyMarginDto[];
}

class CommissionDto {
  @IsString()
  @IsNotEmpty()
  commission_product_type: string;

  @IsString()
  @IsNotEmpty()
  commission_type: string;

  @ValidateNested()
  @Type(() => ProductMarginDto)
  product_margin: ProductMarginDto;

  @ValidateNested()
  @Type(() => NostroChargesDto)
  nostro_charges: NostroChargesDto;

  @IsObject()
  tt_charges: {
    rate: number;
  };

  @IsObject()
  other_charges: {
    rate: number;
  };
}

export class CreateAgentDto {
  @ValidateNested()
  @Type(() => BasicInformationDto)
  basicInformation: BasicInformationDto;

  @ValidateNested()
  @Type(() => CompanyDetailsDto)
  @IsOptional()
  companyDetails?: CompanyDetailsDto;

  @ValidateNested()
  @Type(() => FinanceDetailsDto)
  financeDetails: FinanceDetailsDto;

  @ValidateNested()
  @Type(() => DocumentsDto)
  documents: DocumentsDto;

  @ValidateNested()
  @Type(() => ProductPurposeDto)
  productPurpose: ProductPurposeDto;

  @ValidateNested()
  @Type(() => RateMarginDto)
  rateMargin: RateMarginDto;

  @ValidateNested()
  @Type(() => CommissionDto)
  commission: CommissionDto;
}
import { PartialType } from '@nestjs/mapped-types';
// export class UpdateAgentDto extends PartialType(CreateAgentDto) {
//   @IsUUID()
//   id: string;
// }
export class UpdateAgentDto extends CreateAgentDto {}
