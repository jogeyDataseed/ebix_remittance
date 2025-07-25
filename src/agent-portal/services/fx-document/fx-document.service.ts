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
}
