import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  HttpException,
  HttpStatus,
  Query,
} from '@nestjs/common';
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
      throw new HttpException(
        'Transaction purpose map ID is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    const documents =
      await this.purposeDocumentsService.getDocumentsByTransPurposeId(
        transaction_purpose_map_id,
      );
    return {
      statusCode: HttpStatus.OK,
      message: 'Mapped documents fetched successfully',
      data: documents,
    };
  }

  @Post('map')
  async mapDocumentsToPurpose(
    @Body()
    body: Array<{
      transaction_purpose_map_id: string;
      document_id: string;
      isBackRequired?: boolean;
      is_mandatory?: boolean;
    }>,
  ) {
    const result =
      await this.purposeDocumentsService.mapDocumentsToTransPurpose(body);
    return {
      statusCode: HttpStatus.CREATED,
      message: 'Documents mapped successfully',
      data: result,
    };
  }

  @Put(':id')
  async updateMappedDocument(
    @Param('id') id: string,
    @Body()
    body: {
      isBackRequired?: boolean;
      is_mandatory?: boolean;
      updated_by: string;
    },
  ) {
    const result = await this.purposeDocumentsService.updateMappedDocument(
      id,
      body,
    );
    return {
      statusCode: HttpStatus.OK,
      message: 'Mapped document updated successfully',
      data: result,
    };
  }

  @Delete(':id')
  async deleteMappedDocument(@Param('id') id: string) {
    await this.purposeDocumentsService.deleteMappedDocument(id);
    return {
      statusCode: HttpStatus.OK,
      message: 'Mapped document deleted successfully',
    };
  }
  @Get('with-documents')
  async getPurposesWithDocs(
    @Query('transaction_type_id') transaction_type_id?: string,
    @Query('transaction_purpose_map_id') transaction_purpose_map_id?: string,
  ) {
    return this.purposeDocumentsService.getPurposeListWithDocumentsByTransactionType(
      transaction_type_id,
    );
  }
}
