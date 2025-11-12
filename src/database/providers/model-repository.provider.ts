import { bank_account } from '../models/bank_account.model';
import { Branch } from '../models/branch.model';
import { Documents } from '../models/documents.model';
import { DocumentMaster } from '../models/document_master.model';
import { DocumentRequirements } from '../models/document_requirements.model';
import { Partner } from '../models/partner.model';
import { Products } from '../models/products.model';
import { Purpose } from '../models/purpose.model';
import { Role } from '../models/role.model';
import { User } from '../models/user.model';
import { Order } from '../models/order.model';
import { DocumentType } from '../models/documentType.model';
import { transaction_type } from '../models/transaction_type.model';
import { ESign } from '../models/esign.model';
import { Vkyc } from '../models/vkyc.model';
import { PartnerConfiguration } from '../models/partner_configurations.model';
import { ApiLog } from '../models/api_logs.model';
import { FxDocuments } from '../models/fx_document.model';
import { FxPurpose } from '../models/fx_purpose.model';
import { FxOrder } from '../models/fx-order.model';
import { FxTransactionPurposeMap } from '../models/fx_trans-purpose.model';
import { FxTransPurposeDocuments } from '../models/fx_trans_purpose_documents.model';
import { RemUser } from '../models/rem-users.model';
import { RemRole } from '../models/rem-roles.model';
import { Agent } from '../models/rem-agents.model';
import { AgentUser } from '../models/rem-agent-users.model';
import { UserRole } from '../models/rem-user-roles.model';
import { SuperCheckerMapping } from '../models/rem-superchecker-agents.model';
import { AgentCorporate } from '../models/rem-agent-corporate.model';
import { CurrencyRate } from '../models/currency_rates.model';
import { Holiday } from '../models/holiday.model';
import { DealBooking } from '../models/deal-bookings';
import { DealDocument } from '../models/deal-document.model';
import { DealAuditTrail } from '../models/deal-audit-trail.model';
import { RemCustomerKycDetail } from '../models/rem-customer-kyc-detail.model';
import { RemDealBooking } from '../models/rem-deal-booking.model';
import { RemTransactionDocument } from '../models/rem-transaction-document.model';
import { RemTransaction } from '../models/rem-transaction.model';
import { RemPaymentRecord } from '../models/rem-payment-record.model';
export const repositoryProviders = [
  {
    provide: 'USER_REPOSITORY',
    useValue: User,
  },
  {
    provide: 'ROLE_REPOSITORY',
    useValue: Role,
  },
  {
    provide: 'BANK_ACCOUNT_REPOSITORY',
    useValue: bank_account,
  },
  {
    provide: 'BRANCH_REPOSITORY',
    useValue: Branch,
  },
  {
    provide: 'DOCUMENTS_REPOSITORY',
    useValue: Documents,
  },
  {
    provide: 'DOCUMENT_MASTER_REPOSITORY',
    useValue: DocumentMaster,
  },
  {
    provide: 'DOCUMENT_REQUIREMENTS_REPOSITORY',
    useValue: DocumentRequirements,
  },
  {
    provide: 'PARTNER_REPOSITORY',
    useValue: Partner,
  },
  {
    provide: 'PRODUCTS_REPOSITORY',
    useValue: Products,
  },
  {
    provide: 'PURPOSE_REPOSITORY',
    useValue: Purpose,
  },
  {
    provide: 'DOCUMENT_TYPE_REPOSITORY',
    useValue: DocumentType,
  },
  {
    provide: 'TRANSACTION_TYPE_REPOSITORY',
    useValue: transaction_type,
  },
  {
    provide: 'ORDER_REPOSITORY',
    useValue: Order,
  },
  {
    provide: 'E_SIGN_REPOSITORY',
    useValue: ESign,
  },
  {
    provide: 'V_KYC_REPOSITORY',
    useValue: Vkyc,
  },
  {
    provide: 'PARTNER_CONF_REPOSITORY',
    useValue: PartnerConfiguration,
  },
  {
    provide: 'API_LOG_REPOSITORY',
    useValue: ApiLog,
  },
  {
    provide: 'FX_TRANS_PURPOSE_DOCUMENT_REPOSITORY',
    useValue: FxTransPurposeDocuments,
  },

  {
    provide: 'FX_DOCUMENT_REPOSITORY',
    useValue: FxDocuments,
  },
  {
    provide: 'FX_PURPOSE_REPOSITORY',
    useValue: FxPurpose,
  },

  {
    provide: 'FX_ORDER_REPOSITORY',
    useValue: FxOrder,
  },
  {
    provide: 'FX_TRANS_PURPOSE_MAP_REPOSITORY',
    useValue: FxTransactionPurposeMap,
  },

  {
    provide: 'REM_USER_REPOSITORY',
    useValue: RemUser,
  },

  {
    provide: 'REM_ROLE_REPOSITORY',
    useValue: RemRole,
  },

  {
    provide: 'REM_AGENT_REPOSITORY',
    useValue: Agent,
  },

  {
    provide: 'REM_AGENT_USER_REPOSITORY',
    useValue: AgentUser,
  },
  {
    provide: 'REM_USER_ROLE_REPOSITORY',
    useValue: UserRole,
  },
  {
    provide: 'REM_SUPER_CHECKER_MAPPING_REPOSITORY',
    useValue: SuperCheckerMapping,
  },
  {
    provide: 'REM_AGENT_CORPORATE_REPOSITORY',
    useValue: AgentCorporate,
  },
  {
    provide: 'CURRENCY_RATE_REPOSITORY',
    useValue: CurrencyRate,
  },
  {
    provide: 'HOLIDAY_REPOSITORY',
    useValue: Holiday,
  },
  // {
  //   provide: 'DEAL_BOOKING_REPOSITORY',
  //   useValue: DealBooking,
  // },

  // {
  //   provide: 'DEAL_DOCUMENT_REPOSITORY',
  //   useValue: DealDocument,
  // },
  {
    provide: 'REM_PAYMENT_REPOSITORY',
    useValue: RemPaymentRecord,
  },
  {
    provide: 'REM_TRANSACTION_REPOSITORY',
    useValue: RemTransaction,
  },
  {
    provide: 'REM_TRANSACTION_DOCUMENT_REPOSITORY',
    useValue: RemTransactionDocument,
  },
  {
    provide: 'REM_DEAL_REPOSITORY',
    useValue: RemDealBooking,
  },
  {
    provide: 'REM_CUSTOMER_KYC_REPOSITORY',
    useValue: RemCustomerKycDetail,
  },
];
