// src/services/rem-transaction-document.service.ts
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import {
  RemTransactionDocument,
  DocumentType,
  VerificationStatus,
} from '../../../database/models/rem-transaction-document.model';
import { RemTransaction } from '../../../database/models/rem-transaction.model';
import {
  UploadTransactionDocumentDto,
  UpdateDocumentVerificationDto,
} from '../../dto/rem-transaction-document.dto';
import { PdfService } from '../../services/document-consolidate/document-consolidate.service';
import { KycStatus } from 'src/database/models/deal-bookings';

@Injectable()
export class RemTransactionDocumentService {
  constructor(
    @Inject('REM_TRANSACTION_DOCUMENT_REPOSITORY')
    private readonly transactionDocumentModel: typeof RemTransactionDocument,
    @Inject('REM_TRANSACTION_REPOSITORY')
    private readonly transactionModel: typeof RemTransaction,
    private readonly pdfService: PdfService,
  ) {}

  async uploadTransactionDocument(
    dto: UploadTransactionDocumentDto,
    file: Express.Multer.File,
  ): Promise<any> {
    // Validate transaction exists
    const transaction = await this.transactionModel.findOne({
      where: { transaction_id: dto.transaction_id },
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    // Upload file to S3
    const { s3Key, url } = await this.pdfService.uploadFileToS3(file);

    // Create document record
    const document = await this.transactionDocumentModel.create({
      transaction_id: dto.transaction_id,
      document_type: dto.document_type,
      document_name: dto.document_name,
      file_path: s3Key,
      file_name: file.originalname,
      mime_type: file.mimetype,
      file_size: file.size,
      verification_status: VerificationStatus.PENDING,
      remarks: dto.remarks || null,
    });

    // Update transaction KYC status to indicate documents are uploaded
    await this.transactionModel.update(
      { kyc_status: KycStatus.UPLOADED as any },
      { where: { id: dto.transaction_id } },
    );

    return {
      id: document.id,
      transaction_id: document.transaction_id,
      document_type: document.document_type,
      document_name: document.document_name,
      file_path: document.file_path,
      file_name: document.file_name,
      mime_type: document.mime_type,
      file_size: document.file_size,
      verification_status: document.verification_status,
      url: url,
      message: 'Document uploaded successfully and marked for verification',
    };
  }

  async getTransactionDocuments(
    transactionId: string,
  ): Promise<RemTransactionDocument[]> {
    const transaction = await this.transactionModel.findByPk(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return await this.transactionDocumentModel.findAll({
      where: { transaction_id: transactionId },
      order: [['created_at', 'DESC']],
    });
  }

  async getDocumentById(documentId: string): Promise<RemTransactionDocument> {
    const document = await this.transactionDocumentModel.findByPk(documentId, {
      include: [
        {
          model: RemTransaction,
          attributes: ['id', 'transaction_id', 'deal_booking_id'],
        },
      ],
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  async updateDocumentVerification(
    documentId: string,
    dto: UpdateDocumentVerificationDto,
  ): Promise<RemTransactionDocument> {
    const document = await this.transactionDocumentModel.findByPk(documentId);
    if (!document) {
      throw new NotFoundException('Document not found');
    }

    const updateData: any = {
      verification_status: dto.verification_status,
      verified_by: dto.verified_by,
      verified_at: new Date(),
    };

    if (dto.remarks) {
      updateData.remarks = dto.remarks;
    }

    if (
      dto.verification_status === VerificationStatus.REJECTED &&
      dto.rejection_reason
    ) {
      updateData.rejection_reason = dto.rejection_reason;
    }

    await document.update(updateData);

    // Update transaction KYC status based on all documents
    await this.updateTransactionKycStatus(document.transaction_id);

    return document;
  }

  async updateTransactionKycStatus(transactionId: string): Promise<void> {
    const documents = await this.transactionDocumentModel.findAll({
      where: { transaction_id: transactionId },
    });

    if (documents.length === 0) {
      return;
    }

    const allVerified = documents.every(
      (doc) => doc.verification_status === VerificationStatus.VERIFIED,
    );
    const anyRejected = documents.some(
      (doc) => doc.verification_status === VerificationStatus.REJECTED,
    );
    const anyPending = documents.some(
      (doc) => doc.verification_status === VerificationStatus.PENDING,
    );

    let newKycStatus = 'PENDING';

    if (allVerified) {
      newKycStatus = 'VERIFIED';
    } else if (anyRejected) {
      newKycStatus = 'REJECTED';
    } else if (anyPending) {
      newKycStatus = 'UNDER_REVIEW';
    }

    await this.transactionModel.update(
      { kyc_status: newKycStatus as any },
      { where: { id: transactionId } },
    );
  }

  async deleteDocument(documentId: string): Promise<void> {
    const document = await this.transactionDocumentModel.findByPk(documentId);
    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // Delete from S3 (optional - based on your requirements)
    // await this.pdfService.deleteFileFromS3(document.file_path);

    await document.destroy();

    // Update transaction KYC status
    await this.updateTransactionKycStatus(document.transaction_id);
  }

  async getDocumentsByVerificationStatus(
    status: VerificationStatus,
  ): Promise<RemTransactionDocument[]> {
    return await this.transactionDocumentModel.findAll({
      where: { verification_status: status },
      include: [
        {
          model: RemTransaction,
          attributes: ['id', 'transaction_id', 'deal_booking_id'],
        },
      ],
      order: [['created_at', 'DESC']],
    });
  }
}
