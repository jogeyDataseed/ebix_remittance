// src/shared/services/context/partner-env-context.service.ts
import {
  Injectable,
  Inject,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { PartnerEnvironment } from '../../../database/models/partner_environments.model';
import { CreatePartnerEnvironmentDto } from '../../../agent-portal/dto/partner-env.dto';
import { S3Service } from '../../../shared/services/s3service/s3.service';

@Injectable()
export class PartnerEnvService {
  constructor(
    @Inject('PARTNER_ENV_REPOSITORY')
    private readonly partnerEnvRepo: typeof PartnerEnvironment,
    private readonly s3Service: S3Service,
  ) {}

  /**
   * Create a new partner environment entry.
   */
  async createPartnerEnv(
    span: opentracing.Span,
    dto: CreatePartnerEnvironmentDto,
  ): Promise<PartnerEnvironment> {
    const childSpan = span.tracer().startSpan('create-partner-env', {
      childOf: span,
    });

    try {
      const existing = await this.partnerEnvRepo.findOne({
        where: { partner_id: dto.partner_id, env: dto.env },
      });

      if (existing) {
        throw new ConflictException(
          'Environment already exists for this partner',
        );
      }

      return await this.partnerEnvRepo.create(dto);
    } catch (err) {
      console.log('Error creating partner environment:', err);
      throw new InternalServerErrorException(
        'Failed to create partner environment',
      );
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Load partner context with webhook URL and PEM content from S3.
   */
  async loadContext(
    span: opentracing.Span,
    where: WhereOptions<PartnerEnvironment>,
  ): Promise<{ webhookUrl: string; pemContent: string }> {
    const childSpan = span.tracer().startSpan('load-partner-context', {
      childOf: span,
    });
    try {
      const context = await this.partnerEnvRepo.findOne({ where });

      if (!context) {
        throw new NotFoundException('Partner context not found for given env');
      }
      const pemContent = await this.s3Service.getPemFile(context.pem_s3_key);

      return {
        webhookUrl: context.webhook_url,
        pemContent,
      };
    } finally {
      childSpan.finish();
    }
  }
}
