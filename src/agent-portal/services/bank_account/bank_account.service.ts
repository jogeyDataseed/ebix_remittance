import {
  Injectable,
  Inject,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { bank_account } from '../../../database/models/bank_account.model';
import * as opentracing from 'opentracing';
import { CreateBankAccountDto } from '../../dto/bank-account.dto';
import { WhereOptions } from 'sequelize';
import { Agent } from 'src/database/models/rem-agents.model';

@Injectable()
export class BankAccountService {
  constructor(
    @Inject('BANK_ACCOUNT_REPOSITORY')
    private readonly bankAccountRepository: typeof bank_account,
  ) {}

  /**
   * Get all bank accounts with optional filters.
   */
  async findAll(
    span: opentracing.Span,
    params: WhereOptions<bank_account>,
  ): Promise<bank_account[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-all-bank-accounts', { childOf: span });

    try {
      return await this.bankAccountRepository.findAll({ where: params });
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Get a single bank account by ID.
   */
  async findOne(span: opentracing.Span, id: string): Promise<bank_account[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-bank-account', { childOf: span });

    try {
      const account = await this.bankAccountRepository.findAll({
        where: { owner_id: id },
      });
      if (!account) {
        throw new NotFoundException('Bank account not found');
      }
      return account;
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Create a new bank account.
   */

  async createBankAccount(
    span: opentracing.Span,
    createBankAccountDto: CreateBankAccountDto,
  ): Promise<bank_account> {
    const childSpan = span
      .tracer()
      .startSpan('create-bank-account', { childOf: span });

    try {
      const { owner_id, owner_type, account_number } = createBankAccountDto;

      const existingAccount = await this.bankAccountRepository.findOne({
        where: { account_number },
      });

      if (existingAccount) {
        throw new ConflictException('Bank account already exists');
      }

      const count = await this.bankAccountRepository.count({
        where: { owner_id, owner_type },
      });

      if (count >= 3) {
        throw new ConflictException(
          `${owner_type} cannot have more than 3 bank accounts`,
        );
      }

      const account = this.bankAccountRepository.build({
        ...createBankAccountDto,
      });

      await account.save();

      return await this.bankAccountRepository.findOne({
        where: { id: account.id },
        include: [],
      });
    } finally {
      childSpan.finish();
    }
  }

  async updateBankAccount(
    span: opentracing.Span,
    id: string,
    updateBankAccountDto: Partial<CreateBankAccountDto>,
  ): Promise<bank_account> {
    const childSpan = span
      .tracer()
      .startSpan('update-bank-account', { childOf: span });

    try {
      console.log('Updating Bank Account:', id, updateBankAccountDto);

      // Fetch existing account by ID
      const account = await this.bankAccountRepository.findByPk(id);
      if (!account) {
        throw new NotFoundException('Bank account not found');
      }

      // Check for duplicate account number
      if (updateBankAccountDto.account_number) {
        const existing = await this.bankAccountRepository.findOne({
          where: { account_number: updateBankAccountDto.account_number },
        });

        // Compare IDs safely
        if (existing && existing.id.toString() !== id) {
          throw new ConflictException('Account number already exists');
        }
      }

      // Update account
      await account.update(updateBankAccountDto);

      return account;
    } catch (error) {
      console.log('Error in updateBankAccount:', error);
      throw error; // Re-throw to propagate to controller
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Delete a bank account.
   */
  async deleteBankAccount(span: opentracing.Span, id: string): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-bank-account', { childOf: span });

    try {
      const account = await this.bankAccountRepository.findByPk(id);
      if (!account) {
        throw new NotFoundException('Bank account not found');
      }

      await account.destroy();
    } finally {
      childSpan.finish();
    }
  }

  private generateHashedKey(accountNumber: string): string {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(accountNumber).digest('hex');
  }

  async findAllBankAccount(
    span: opentracing.Span,
    id: string,
  ): Promise<bank_account[]> {
    const childSpan = span
      .tracer()
      .startSpan('find-bank-account', { childOf: span });

    try {
      const account = await this.bankAccountRepository.findAll({
        where: { owner_id: id },
      });
      if (!account) {
        throw new NotFoundException('Bank account not found');
      }
      return account;
    } finally {
      childSpan.finish();
    }
  }
}
