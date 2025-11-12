import { bank_account } from './bank_account.model';
import { Branch } from './branch.model';
import { Documents } from './documents.model';
import { DocumentMaster } from './document_master.model';
import { DocumentRequirements } from './document_requirements.model';
import { Partner } from './partner.model';
import { Products } from './products.model';
import { Purpose } from './purpose.model';
import { Role } from './role.model';
import { User } from './user.model';
import { PartnerProducts } from './partner_products.model';
import { Order } from './order.model';
import { DocumentType } from './documentType.model';
import { transaction_type } from './transaction_type.model';
import { ESign } from './esign.model';
import { Vkyc } from './vkyc.model';
import { PartnerConfiguration } from './partner_configurations.model';
import { ApiLog } from './api_logs.model';
import { FxDocuments } from './fx_document.model';
import { FxPurpose } from './fx_purpose.model';
import { FxTransPurposeDocuments } from './fx_trans_purpose_documents.model';
import { FxOrder } from './fx-order.model';
import { FxTransactionPurposeMap } from './fx_trans-purpose.model';
import { RemUser } from './rem-users.model';
import { RemRole } from './rem-roles.model';
import { SuperCheckerMapping } from './rem-superchecker-agents.model';
import { Agent } from './rem-agents.model';
import { AgentUser } from './rem-agent-users.model';
import { UserRole } from './rem-user-roles.model';
import { AgentCorporate } from './rem-agent-corporate.model';
import { CurrencyRate } from './currency_rates.model';
import { Holiday } from './holiday.model';
import { DealBooking } from './deal-bookings';
import { DealDocument } from './deal-document.model';
import { DealAuditTrail } from './deal-audit-trail.model';
import { RemCustomerKycDetail } from './rem-customer-kyc-detail.model';
import { RemDealBooking } from './rem-deal-booking.model';
import { RemPaymentRecord } from './rem-payment-record.model';
import { RemTransaction } from './rem-transaction.model';
import { RemTransactionDocument } from './rem-transaction-document.model';

export const models = [
  Role,
  User,
  Partner,
  Branch,
  bank_account,
  Documents,
  DocumentMaster,
  DocumentRequirements,
  Products,
  Purpose,
  PartnerProducts,
  DocumentType,
  transaction_type,
  Order,
  ESign,
  Vkyc,
  PartnerConfiguration,
  ApiLog,
  FxDocuments,
  FxPurpose,
  FxTransPurposeDocuments,
  FxOrder,
  FxTransactionPurposeMap,
  RemUser,
  RemRole,
  Agent,
  AgentUser,
  UserRole,
  SuperCheckerMapping,
  AgentCorporate,
  CurrencyRate,
  Holiday,
  DealBooking,
  DealDocument,
  DealAuditTrail,
  RemCustomerKycDetail,
  RemDealBooking,
  RemPaymentRecord,
  RemTransaction,
  RemTransactionDocument,
];
