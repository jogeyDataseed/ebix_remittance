// src/controllers/rem-transaction-document.controller.ts
import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { RemTransactionDocumentService } from '../../services/rem-transaction-document/rem-transaction-document.service';
import {
  UploadTransactionDocumentDto,
  UploadTransactionDocumentResponseDto,
  UpdateDocumentVerificationDto,
} from '../../dto/rem-transaction-document.dto';
import { RemTransactionDocument } from '../../../database/models/rem-transaction-document.model';

@ApiTags('Transaction Documents')
@Controller('remittance/transactions/documents')
export class RemTransactionDocumentController {
  constructor(
    private readonly documentService: RemTransactionDocumentService,
  ) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload KYC document for a transaction' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Document uploaded successfully',
    type: UploadTransactionDocumentResponseDto,
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Body() dto: UploadTransactionDocumentDto,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UploadTransactionDocumentResponseDto> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    return await this.documentService.uploadTransactionDocument(dto, file);
  }

  @Get('transaction/:transactionId')
  @ApiOperation({ summary: 'Get all documents for a transaction' })
  @ApiResponse({
    status: 200,
    description: 'List of transaction documents',
    type: [RemTransactionDocument],
  })
  async getTransactionDocuments(
    @Param('transactionId', ParseUUIDPipe) transactionId: string,
  ): Promise<RemTransactionDocument[]> {
    return await this.documentService.getTransactionDocuments(transactionId);
  }

  @Get(':documentId')
  @ApiOperation({ summary: 'Get document by ID' })
  @ApiResponse({
    status: 200,
    description: 'Document details',
    type: RemTransactionDocument,
  })
  async getDocument(
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ): Promise<RemTransactionDocument> {
    return await this.documentService.getDocumentById(documentId);
  }

  @Put(':documentId/verification')
  @ApiOperation({
    summary: 'Update document verification status (Super Checker)',
  })
  @ApiResponse({
    status: 200,
    description: 'Document verification status updated',
    type: RemTransactionDocument,
  })
  async updateVerification(
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: UpdateDocumentVerificationDto,
  ): Promise<RemTransactionDocument> {
    return await this.documentService.updateDocumentVerification(
      documentId,
      dto,
    );
  }

  @Delete(':documentId')
  @ApiOperation({ summary: 'Delete a document' })
  @ApiResponse({
    status: 200,
    description: 'Document deleted successfully',
  })
  async deleteDocument(
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ): Promise<{ message: string }> {
    await this.documentService.deleteDocument(documentId);
    return { message: 'Document deleted successfully' };
  }

  @Get('verification-status/:status')
  @ApiOperation({ summary: 'Get documents by verification status' })
  @ApiResponse({
    status: 200,
    description: 'List of documents by verification status',
    type: [RemTransactionDocument],
  })
  async getDocumentsByStatus(
    @Param('status') status: string,
  ): Promise<RemTransactionDocument[]> {
    return await this.documentService.getDocumentsByVerificationStatus(
      status as any,
    );
  }
}
