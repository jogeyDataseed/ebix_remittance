import { Inject, Injectable } from '@nestjs/common';
import { FxPurposeDocuments } from '../../database/models/fx_purpose_documents.model';
import { FxDocuments } from '../../database/models/fx_document.model';

@Injectable()
export class FXPurposeDocumentsService {
  constructor(
    @Inject('FX_PURPOSE_DOCUMENT_REPOSITORY')
    private readonly purposeDocRepo: typeof FxPurposeDocuments,

    @Inject('FX_DOCUMENT_REPOSITORY')
    private readonly fxDocumentsRepository: typeof FxDocuments,
  ) {}

  async getDocumentsByPurposeId(
    purposeId: string,
  ): Promise<{ id: string; name: string; is_back_required: boolean }[]> {
    const records = await this.purposeDocRepo.findAll({
      where: { purpose_id: purposeId },
      include: [
        { model: this.fxDocumentsRepository, attributes: ['id', 'name'] },
      ],
    });

    return records.map((pd) => ({
      id: pd['fx_document']?.id,
      name: pd['fx_document']?.name,
      is_back_required: pd?.is_back_required,
    }));
  }
  async mapDocumentToPurpose(
    purposeId: string,
    documentId: string,
    isBackRequired = false,
  ): Promise<any> {
    return this.purposeDocRepo.upsert({
      purpose_id: purposeId,
      document_id: documentId,
      is_back_required: isBackRequired,
    });
  }
}
