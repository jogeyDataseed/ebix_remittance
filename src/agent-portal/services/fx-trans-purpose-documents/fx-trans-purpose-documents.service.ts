import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FxTransPurposeDocuments } from '../../../database/models/fx_trans_purpose_documents.model';
import { FxPurpose } from '../../../database/models/fx_purpose.model';
import { FxDocuments } from '../../../database/models/fx_document.model';
import { Op } from 'sequelize';
import { FxTransactionPurposeMap } from 'src/database/models/fx_trans-purpose.model';

@Injectable()
export class FxTransPurposeDocumentsService {
  constructor(
    @Inject('FX_TRANS_PURPOSE_DOCUMENT_REPOSITORY')
    private readonly purposeDocRepo: typeof FxTransPurposeDocuments,

    @Inject('FX_DOCUMENT_REPOSITORY')
    private readonly fxDocumentsRepository: typeof FxDocuments,

    @Inject('FX_TRANS_PURPOSE_MAP_REPOSITORY')
    private readonly purposeMapRepo: typeof FxTransactionPurposeMap,
  ) {}

  async getDocumentsByTransPurposeId(
    transaction_purpose_map_id: string,
  ): Promise<{ id: string; name: string; is_back_required: boolean }[]> {
    const records = await this.purposeDocRepo.findAll({
      where: { transaction_purpose_map_id: transaction_purpose_map_id },
      include: [
        {
          model: this.fxDocumentsRepository,
          attributes: ['id', 'name', 'display_name', 'code'],
        },
      ],
    });

    return records.map((pd) => ({
      id: pd?.id,
      document_id: pd['fx_document']?.id,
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

  async mapDocumentsToTransPurpose(
    mappings: Array<{
      transaction_purpose_map_id: string;
      document_id: string;
      isBackRequired?: boolean;
      is_mandatory?: boolean;
    }>,
  ): Promise<any[]> {
    const results = await Promise.all(
      mappings.map(async (item) => {
        const [record, _] = await this.purposeDocRepo.upsert({
          transaction_purpose_map_id: item.transaction_purpose_map_id,
          document_id: item.document_id,
          is_back_required: item.isBackRequired ?? false,
          is_mandatory: item.is_mandatory ?? true,
        });
        return record;
      }),
    );

    return results.filter(Boolean);
  }

  async updateMappedDocument(
    id: string,
    updateData: {
      isBackRequired?: boolean;
      is_mandatory?: boolean;
      updated_by: string;
    },
  ): Promise<[number, FxTransPurposeDocuments[]]> {
    return this.purposeDocRepo.update(
      {
        is_back_required: updateData.isBackRequired,
        is_mandatory: updateData.is_mandatory,
        updated_by: updateData.updated_by,
        updated_at: new Date(),
      },
      {
        where: { id },
        returning: true,
      },
    );
  }

  async deleteMappedDocument(id: string): Promise<number> {
    return this.purposeDocRepo.destroy({
      where: { id },
    });
  }

  async findExistingMapping(
    transaction_purpose_map_id: string,
    document_id: string,
  ): Promise<FxTransPurposeDocuments | null> {
    return this.purposeDocRepo.findOne({
      where: {
        [Op.and]: [{ transaction_purpose_map_id }, { document_id }],
      },
    });
  }
  async getPurposeListWithDocumentsByTransactionType(
    transaction_type_id: string,
  ) {
    const results = await this.purposeMapRepo.findAll({
      where: { transaction_type_id },
      include: [
        {
          model: FxPurpose,
          attributes: ['id', 'purpose_name', 'purpose_code'],
        },
        {
          model: FxTransPurposeDocuments,
          include: [
            {
              model: FxDocuments,
              attributes: [
                'id',
                'name',
                'display_name',
                'code',
                'is_back_required',
              ],
            },
          ],
        },
      ],
    });

    // Transform Sequelize result to clean JSON

    const formatted = results.map((r) => ({
      id: r.id,
      purpose_id: r.purpose?.id,
      purpose_name: r.purpose?.purpose_name,
      purpose_code: r.purpose?.purpose_code,
      documents: r.fx_transaction_purpose_documents.map((doc) => ({
        document_id: doc.fx_document?.id,
        name: doc.fx_document?.name,
        display_name: doc.fx_document?.display_name,
        code: doc.fx_document?.code,
        is_back_required: doc.fx_document?.is_back_required,
        is_mandatory: doc.is_mandatory,
      })),
    }));

    return formatted;
  }
}
