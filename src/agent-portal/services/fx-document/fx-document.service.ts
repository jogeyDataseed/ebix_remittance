// fx-document.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { FxDocuments } from '../../../database/models/fx_document.model';

@Injectable()
export class FxDocumentService {
  constructor(
    @Inject('FX_DOCUMENT_REPOSITORY')
    private readonly docModel: typeof FxDocuments,
  ) {}

  async createDocument(dto: {
    name: string;
    type: string;
    code: string;
    fields_required: object;
    description: string;
    created_by: string;
    updated_by: string;
  }) {
    return this.docModel.create(dto);
  }

  async getAllDocuments() {
    return this.docModel.findAll();
  }
  async updateDocument(id: string, body: any) {
    const [affectedRows] = await this.docModel.update(body, {
      where: { id },
    });

    if (affectedRows === 0) {
      throw new Error('Document not found or nothing to update');
    }

    return this.docModel.findByPk(id); // Return updated record
  }

  async deleteDocument(id: string) {
    const deletedRows = await this.docModel.destroy({
      where: { id },
    });

    if (deletedRows === 0) {
      throw new Error('Document not found or already deleted');
    }

    return { message: 'Document deleted successfully' };
  }
}
