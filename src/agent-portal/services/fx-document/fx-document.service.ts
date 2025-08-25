// fx-document.service.ts
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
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
    display_name: string;
    fields_required: object;
    description: string;
    created_by: string;
    updated_by: string;
  }) {
    const existing = await this.docModel.findOne({
      where: {
        display_name: dto.display_name,
        code: dto.code,
      },
    });

    if (existing) {
      throw new HttpException(
        `Document with display_name "${dto.display_name}" and code "${dto.code}" already exists`,
        HttpStatus.CONFLICT,
      );
    }

    return this.docModel.create(dto);
  }

  async getAllDocuments() {
    return this.docModel.findAll({
      where: { is_active: true, is_deleted: false }, // Only fetch active documents
    });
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
    const [affectedRows] = await this.docModel.update(
      { is_deleted: true },
      {
        where: { id },
      },
    );

    if (affectedRows === 0) {
      throw new Error('Document not found or already deleted');
    }

    return { message: 'Document deleted successfully' };
  }
}
