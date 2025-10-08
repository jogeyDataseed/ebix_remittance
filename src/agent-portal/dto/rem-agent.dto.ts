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
} from 'class-validator';
import { Type } from 'class-transformer';

class BasicInformationDto {
  @IsString()
  @IsNotEmpty()
  agent_code: string;

  @IsString()
  @IsNotEmpty()
  agent_name: string;

  @IsString()
  @IsNotEmpty()
  emailId: string;

  @IsString()
  @IsNotEmpty()
  phoneNo: string;

  @IsString()
  @IsNotEmpty()
  agentType: string;

  @IsString()
  @IsNotEmpty()
  agentBranchCity: string;

  @IsString()
  @IsNotEmpty()
  agentHOBranchState: string;

  @IsString()
  @IsNotEmpty()
  ebixRMName: string;

  @IsString()
  @IsNotEmpty()
  ebixRMBranchName: string;

  @IsString()
  @IsNotEmpty()
  systemCode: string;

  @IsString()
  @IsNotEmpty()
  status: string;

  @IsNumber()
  monthlyCreditLimit: number;

  @IsNumber()
  totalCreditDays: number;
}

class CompanyDetailsDto {
  @IsString()
  @IsNotEmpty()
  gstClassification: string;

  @IsString()
  @IsNotEmpty()
  gstNumber: string;

  @IsString()
  @IsNotEmpty()
  gstPhoneNo: string;

  @IsString()
  @IsNotEmpty()
  flatDoorNumber: string;

  @IsString()
  @IsNotEmpty()
  roadStreet: string;

  @IsString()
  @IsNotEmpty()
  areaLocality: string;

  @IsString()
  @IsNotEmpty()
  gstCity: string;

  @IsString()
  @IsNotEmpty()
  gstState: string;

  @IsString()
  @IsNotEmpty()
  pinCode: string;

  @IsString()
  @IsNotEmpty()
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

  @IsString()
  @IsNotEmpty()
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
  creditType: string[];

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
  companyDetails: CompanyDetailsDto;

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
