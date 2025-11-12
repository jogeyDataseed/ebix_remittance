import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SharedModule } from '../shared/shared.module';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { UserController } from './controllers/user/user.controller';
import { UserService } from '../agent-portal/services/user/user.service';
import { RoleService } from '../agent-portal/services/role/role.service';
import { RoleController } from './controllers/role/role.controller';
import { MailerService } from '../shared/services/mailer/mailer.service';
import { BranchService } from '../agent-portal/services/branch/branch.service';
import { BranchController } from './controllers/branch/branch.controller';
import { ProductService } from '../agent-portal/services/product/product.service';
import { ProductController } from './controllers/product/product.controller';
import { PartnerController } from './controllers/partner/partner.controller';
import { PartnerService } from '../agent-portal/services/partner/partner.service';
import { EkycController } from '../agent-portal/controllers/ekyc/ekyc.controller';
import { EkycService } from '../agent-portal/services/ekyc/ekyc.service';
import { PdfService } from '../agent-portal/services/document-consolidate/document-consolidate.service';
import { PdfController } from './controllers/documents-consolidate/documents-consolidate.controller';
import { OrdersService } from '../agent-portal/services/order/order.service';
import { OrdersController } from './controllers/order/order.controller';
import { VideokycService } from '../agent-portal/services/videokyc/videokyc.service';
import { VideokycController } from '../agent-portal/controllers/videokyc/videokyc.controller';
import { BankAccountController } from './controllers/bank-account/bank-account.controller';
import { BankAccountService } from '../agent-portal/services/bank_account/bank_account.service';
import { PurposeController } from './controllers/purpose/purpose.controller';
import { PurposeService } from '../agent-portal/services/purpose/purpose.service';
import { DocumentTypeController } from './controllers/document-type/document-type.controller';
import { DocumentTypeService } from '../agent-portal/services/document/document-type.service';
import { TransactionTypeController } from './controllers/transaction-type/transaction-type.controller';
import { TransactionTypeService } from '../agent-portal/services/transaction/transaction-type.service';
import { ConfigController } from './controllers/config/config.controller';
import { PartnerConfController } from './controllers/partner/partner-conf.controller';
import { PartnerConfService } from './services/partner/partner-conf-service';
import { ApiLoggerService } from './services/api_logs/api_logs.service';
import { FxTransPurposeDocumentsController } from './controllers/fx-trans-purpose-doc/fx_trans-purpose-document-controller';
import { FxTransPurposeDocumentsService } from './services/fx-trans-purpose-documents/fx-trans-purpose-documents.service';
import { FxController } from './controllers/fx/fx.controller';
import { FxDocumentService } from './services/fx-document/fx-document.service';
import { FxPurposeService } from './services/fx-purpose/fx-purpose.service';
import { FxOrdersController } from './controllers/fx-order/fx-order.controller';
import { FxOrdersService } from './services/fx-order/fx-order.service';
import { FxTransactionPurposeMapController } from './controllers/fx_transaction-purpose-map/fx_transaction-purpose-map.controller';
import { FxTransactionPurposeMapService } from './services/fx_transaction-purpose-map/fx_transaction-purpose-map.service';
import { CryptoTestController } from './controllers/crypto/crypto.controller';
import { RemUserController } from './controllers/rem-user/rem-user.controller';
import { RemUserService } from './services/rem-user/rem-user.service';
import { RemRole } from 'src/database/models/rem-roles.model';
import { RemRoleController } from './controllers/rem-role/rem-role.controller';
import { RemRoleService } from './services/rem-role/rem-role.service';
import { AgentController } from './controllers/rem-agent/rem-agent.controller';
import { AgentService } from './services/rem-agent/rem-agent.service';
import { UserRoleService } from './services/rem-user-role/rem-user-role.service';
import { UserRoleController } from './controllers/rem-user-role/rem-user-role.controller';
import { AgentUserController } from './controllers/rem-agent-user/rem-agent-user.controller';
import { AgentUserService } from './services/rem-agent-user/rem-agent-user.service';
import { AgentCorporateController } from './controllers/rem-agent-corporate/rem-agent-corporate.controller';
import { AgentCorporateService } from './services/rem-agent-corporate/rem-agent-corporate.service';
import { CurrencyRateController } from './controllers/currency-rate/currency-rate.controller';
import { CurrencyRateService } from './services/currency_rates/currency_rates.service';
import { HolidayService } from './services/holiday/holiday.service';
import { HolidayController } from './controllers/holiday/holiday.controller';
import {
  // DealBookingController,
  RemDealBookingController,
} from './controllers/rem-deal-booking/rem-deal-booking.controller';
import { DealBookingService } from './services/rem-deal-booking1/rem-deal-booking.service';
import { RemDealBookingService } from './services/rem-deal-booking/rem-deal-booking.service';
import { RemTransactionDocumentController } from './controllers/rem-transaction-document/rem-transaction-document.controller';
import { RemTransactionDocumentService } from './services/rem-transaction-document/rem-transaction-document.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SharedModule,
    DatabaseModule,
    AuthModule,
  ],
  controllers: [
    ConfigController,
    RoleController,
    ProductController,
    UserController,
    RemUserController,
    PartnerController,
    PartnerConfController,
    OrdersController,
    PdfController,
    EkycController,
    VideokycController,
    BranchController,
    BankAccountController,
    PurposeController,
    DocumentTypeController,
    TransactionTypeController,
    FxTransPurposeDocumentsController,
    FxController,
    FxOrdersController,
    FxTransactionPurposeMapController,
    CryptoTestController,
    RemRoleController,
    AgentController,
    UserRoleController,
    AgentUserController,
    AgentCorporateController,
    CurrencyRateController,
    HolidayController,
    // DealBookingController,
    RemDealBookingController,
    RemTransactionDocumentController,
  ],
  providers: [
    PartnerService,
    PartnerConfService,
    UserService,
    RemUserService,
    RoleService,
    BankAccountService,
    MailerService,
    BranchService,
    ProductService,
    PdfService,
    EkycService,
    VideokycService,
    OrdersService,
    PurposeService,
    DocumentTypeService,
    TransactionTypeService,
    ApiLoggerService,
    FxTransPurposeDocumentsService,
    FxDocumentService,
    FxPurposeService,
    FxOrdersService,
    FxTransactionPurposeMapService,
    RemRoleService,
    AgentService,
    UserRoleService,
    AgentUserService,
    AgentCorporateService,
    CurrencyRateService,
    HolidayService,
    // DealBookingService,
    RemDealBookingService,
    RemTransactionDocumentService,
  ],
  exports: [
    PartnerService,
    PartnerConfService,
    UserService,
    RemUserService,
    RoleService,
    BankAccountService,
    MailerService,
    BranchService,
    ProductService,
    PdfService,
    EkycService,
    VideokycService,
    OrdersService,
    PurposeService,
    DocumentTypeService,
    TransactionTypeService,
    ApiLoggerService,
    FxTransPurposeDocumentsService,
    FxDocumentService,
    FxPurposeService,
    FxOrdersService,
    FxTransactionPurposeMapService,

    RemRoleService,
    AgentService,
    UserRoleService,
    AgentUserService,
    AgentCorporateService,
    CurrencyRateService,
    HolidayService,
    // DealBookingService,
    RemDealBookingService,
    RemTransactionDocumentService,
  ],
})
export class AgentPortalModule {}
