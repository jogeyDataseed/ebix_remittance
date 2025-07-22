// fx-purpose.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { FxPurpose } from '../../../database/models/fx_purpose.model';

@Injectable()
export class FxPurposeService {
  constructor(
    @Inject('FX_PURPOSE_REPOSITORY')
    private readonly purposeModel: typeof FxPurpose,
  ) {}

  async createPurpose(dto: {
    purpose_name: string;
    purpose_code: string;
    created_by: string;
    updated_by: string;
  }) {
    return this.purposeModel.create(dto);
  }

  async getAllPurposes() {
    return this.purposeModel.findAll();
  }
}
