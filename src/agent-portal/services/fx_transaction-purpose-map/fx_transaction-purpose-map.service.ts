import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { FxTransactionPurposeMap } from '../../../database/models/fx_trans-purpose.model';
import {
  CreateTransactionPurposeMapDto,
  UpdateTransactionPurposeMapDto,
} from '../../dto/fx_create-transaction-purpose-map.dto';
import { FxPurpose } from '../../../database/models/fx_purpose.model';

@Injectable()
export class FxTransactionPurposeMapService {
  constructor(
    @Inject('FX_PURPOSE_REPOSITORY')
    private readonly purposeModel: typeof FxPurpose,

    @Inject('FX_TRANS_PURPOSE_MAP_REPOSITORY')
    private readonly FxTranPurposeRepository: typeof FxTransactionPurposeMap,
  ) {}

  async create(
    dto: CreateTransactionPurposeMapDto,
  ): Promise<FxTransactionPurposeMap> {
    return await this.FxTranPurposeRepository.create(dto);
  }

  async findAll(): Promise<FxTransactionPurposeMap[]> {
    return await this.FxTranPurposeRepository.findAll({
      include: { all: true },
    });
  }

  async findOne(id: number): Promise<FxTransactionPurposeMap> {
    return await this.FxTranPurposeRepository.findByPk(id, {
      include: { all: true },
    });
  }

  async update(
    id: string,
    dto: UpdateTransactionPurposeMapDto,
  ): Promise<[number]> {
    return this.FxTranPurposeRepository.update(dto, { where: { id } });
  }

  async remove(id: string): Promise<any> {
    return await this.FxTranPurposeRepository.destroy({ where: { id } });
  }

  async getPurposesByTransactionType(
    transactionTypeId: string,
  ): Promise<{ purpose: FxPurpose; transaction_purpose_map_id: string }[]> {
    const results = await this.FxTranPurposeRepository.findAll({
      where: { transaction_type_id: transactionTypeId },
      include: [{ model: FxPurpose }],
    });

    return results.map((item) => ({
      purpose: item.purpose,
      transaction_purpose_map_id: item.id,
    }));
  }

  async createPurposeAndMapping(dto: {
    purpose_name: string;
    purpose_code: string;
    transaction_type_id: string;
    created_by: string;
    updated_by: string;
  }) {
    let purpose = await this.purposeModel.findOne({
      where: {
        purpose_name: dto.purpose_name,
        purpose_code: dto.purpose_code,
      },
    });

    if (!purpose) {
      purpose = await this.purposeModel.create({
        purpose_name: dto.purpose_name,
        purpose_code: dto.purpose_code,
        created_by: dto.created_by,
        updated_by: dto.updated_by,
      });
    }

    const existingMapping = await this.FxTranPurposeRepository.findOne({
      where: {
        transaction_type_id: dto.transaction_type_id,
        purpose_id: purpose.id,
      },
    });

    if (existingMapping) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message:
            'Mapping already exists for this transaction type and purpose',
          error: 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }

    const mapping = await this.FxTranPurposeRepository.create({
      transaction_type_id: dto.transaction_type_id,
      purpose_id: purpose.id,
      created_by: dto.created_by,
    });

    return {
      purpose,
      mapping,
    };
  }
  async updatePurposeAndMapping(
    id: string,
    dto: {
      purpose_name?: string;
      purpose_code?: string;
      transaction_type_id?: string;
      updated_by: string;
    },
  ) {
    const mapping = await this.FxTranPurposeRepository.findOne({
      where: { id },
      include: [{ model: this.purposeModel, as: 'purpose' }],
    });

    if (!mapping) {
      throw new HttpException(
        {
          statusCode: HttpStatus.NOT_FOUND,
          message: 'Mapping not found',
          error: 'Not Found',
        },
        HttpStatus.NOT_FOUND,
      );
    }

    if (dto.purpose_name || dto.purpose_code) {
      await mapping.purpose.update({
        purpose_name: dto.purpose_name ?? mapping.purpose.purpose_name,
        purpose_code: dto.purpose_code ?? mapping.purpose.purpose_code,
        updated_by: dto.updated_by,
      });
    }

    if (dto.transaction_type_id) {
      mapping.transaction_type_id = dto.transaction_type_id;
    }

    mapping.updated_by = dto.updated_by;
    await mapping.save();

    return {
      message: 'Purpose and transaction mapping updated successfully',
      mapping,
    };
  }
}
