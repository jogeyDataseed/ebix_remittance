// fx-purpose.service.ts
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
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
    const existing = await this.purposeModel.findOne({
      where: {
        purpose_name: dto.purpose_name,
        purpose_code: dto.purpose_code,
      },
    });

    if (existing) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message: 'Purpose with the same name and code already exists',
          error: 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
    return this.purposeModel.create(dto);
  }

  async updatePurpose(id: string, body: any) {
    const [affectedRows] = await this.purposeModel.update(body, {
      where: { id },
    });

    if (affectedRows === 0) {
      throw new Error('Document not found or nothing to update');
    }

    return this.purposeModel.findByPk(id); // Return updated record
  }

  async getAllPurposes() {
    return this.purposeModel.findAll();
  }

  async deletePurpose(id: string) {
    const deletedRows = await this.purposeModel.destroy({
      where: { id },
    });

    if (deletedRows === 0) {
      throw new Error('Document not found or already deleted');
    }

    return { message: 'Document deleted successfully' };
  }
}
