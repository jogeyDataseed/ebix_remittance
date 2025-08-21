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
import { PartnerConfiguration } from '../../../database/models/partner_configurations.model';
import { CreatePartnerConfigurationDto } from '../../dto/partner-conf.dto';
import { S3Service } from '../../../shared/services/s3service/s3.service';

@Injectable()
export class PartnerConfService {
  constructor(
    @Inject('PARTNER_CONF_REPOSITORY')
    private readonly partnerConf: typeof PartnerConfiguration,
    private readonly s3Service: S3Service,
  ) {}

  /**
   * Create a new partner environment entry.
   */
  async createPartnerConf(
    span: opentracing.Span,
    dto: CreatePartnerConfigurationDto,
  ): Promise<PartnerConfiguration> {
    const childSpan = span.tracer().startSpan('create-partner-conf', {
      childOf: span,
    });

    try {
      const existing = await this.partnerConf.findOne({
        where: { partner_id: dto.partner_id },
      });

      if (existing) {
        throw new ConflictException(
          'Environment already exists for this partner',
        );
      }

      return await this.partnerConf.create(dto);
    } catch (err) {
      throw new ConflictException('Partner configuration already exists');
    } finally {
      childSpan.finish();
    }
  }

  /**
   * Load partner context with webhook URL and PEM content from S3.
   */
  async loadContext(
    span: opentracing.Span,
    where: WhereOptions<PartnerConfiguration>,
  ): Promise<{ webhookUrl: string; pemContent: string }> {
    const childSpan = span.tracer().startSpan('load-partner-context', {
      childOf: span,
    });

    try {
      const context = await this.partnerConf.findOne({ where });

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
