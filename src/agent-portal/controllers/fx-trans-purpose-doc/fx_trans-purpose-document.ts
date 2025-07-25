import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { FxTransPurposeDocumentsService } from '../../services/fx-trans-purpose-documents/fx-trans-purpose-documents.service';

@Controller('trans-purpose-document')
export class FxTransPurposeDocumentsController {
  constructor(
    private readonly purposeDocumentsService: FxTransPurposeDocumentsService,
  ) {}

  @Get(':transaction_purpose_map_id/documents')
  async getMappedDocuments(
    @Param('transaction_purpose_map_id') transaction_purpose_map_id: string,
  ) {
    if (!transaction_purpose_map_id) {
      throw new Error('Transaction purpose map ID is required');
    }
    return await this.purposeDocumentsService.getDocumentsByTransPurposeId(
      transaction_purpose_map_id,
    );
  }

  @Post('map')
  async mapDocumentToPurpose(
    @Body()
    body: {
      transaction_purpose_map_id: string;
      document_id: string;
      isBackRequired?: boolean;
    },
  ) {
    return this.purposeDocumentsService.mapDocumentToPurpose(
      body.transaction_purpose_map_id,
      body.document_id,
      body.isBackRequired ?? false,
    );
  }
}
