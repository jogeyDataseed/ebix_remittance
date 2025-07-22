import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { FXPurposeDocumentsService } from '../../services/fx-purpose-documents.service';

@Controller('purpose')
export class FXPurposeDocumentsController {
  constructor(
    private readonly purposeDocumentsService: FXPurposeDocumentsService,
  ) {}

  @Get(':purposeId/documents')
  async getMappedDocuments(@Param('purposeId') purposeId: string) {
    console.log('id', purposeId);
    return await this.purposeDocumentsService.getDocumentsByPurposeId(
      purposeId,
    );
  }

  @Post('map')
  async mapDocumentToPurpose(
    @Body()
    body: {
      purposeId: string;
      documentId: string;
      isBackRequired?: boolean;
    },
  ) {
    return this.purposeDocumentsService.mapDocumentToPurpose(
      body.purposeId,
      body.documentId,
      body.isBackRequired ?? false,
    );
  }
}
