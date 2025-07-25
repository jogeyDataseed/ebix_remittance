import { Inject, Injectable } from '@nestjs/common';
import { FxTransPurposeDocuments } from '../../../database/models/fx_trans_purpose_documents.model';
import { FxDocuments } from '../../../database/models/fx_document.model';

@Injectable()
export class FxTransPurposeDocumentsService {
  constructor(
    @Inject('FX_TRANS_PURPOSE_DOCUMENT_REPOSITORY')
    private readonly purposeDocRepo: typeof FxTransPurposeDocuments,

    @Inject('FX_DOCUMENT_REPOSITORY')
    private readonly fxDocumentsRepository: typeof FxDocuments,
  ) {}

  async getDocumentsByTransPurposeId(
    transaction_purpose_map_id: string,
  ): Promise<{ id: string; name: string; is_back_required: boolean }[]> {
    const records = await this.purposeDocRepo.findAll({
      where: { transaction_purpose_map_id: transaction_purpose_map_id },
      include: [
        { model: this.fxDocumentsRepository, attributes: ['id', 'name'] },
      ],
    });

    return records.map((pd) => ({
      id: pd['fx_document']?.id,
      name: pd['fx_document']?.name,
      display_name: pd['fx_document']?.display_name,
      code: pd['fx_document']?.code ? pd['fx_document']?.code : 'N/A',
      is_back_required: pd?.is_back_required,
      is_mandatory: pd?.is_mandatory,
    }));
  }
  async mapDocumentToPurpose(
    transaction_purpose_map_id: string,
    documentId: string,
    isBackRequired = false,
    is_mandatory = true,
  ): Promise<any> {
    return this.purposeDocRepo.upsert({
      transaction_purpose_map_id: transaction_purpose_map_id,
      document_id: documentId,
      is_back_required: isBackRequired,
      is_mandatory: is_mandatory,
    });
  }
}
