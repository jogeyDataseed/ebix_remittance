import { Inject, Injectable } from '@nestjs/common';
import { FxTransactionPurposeMap } from '../../../database/models/fx_trans-purpose.model';
import {
  CreateTransactionPurposeMapDto,
  UpdateTransactionPurposeMapDto,
} from '../../dto/fx_create-transaction-purpose-map.dto';
import { FxPurpose } from 'src/database/models/fx_purpose.model';

@Injectable()
export class FxTransactionPurposeMapService {
  constructor(
    @Inject('FX_TRANS_PURPOSE_MAP_REPOSITORY') // Change to Partner repository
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
    console.log(`Updating transaction purpose map with ID: ${id}`, dto);
    return this.FxTranPurposeRepository.update(dto, { where: { id } });
  }

  async remove(id: string): Promise<any> {
    console.log(`Removing transaction purpose map with ID: ${id}`);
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
      transaction_purpose_map_id: item.id, // This is the ID of fx_transaction_purpose_map
    }));
  }
}
