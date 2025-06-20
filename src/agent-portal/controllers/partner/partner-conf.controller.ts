// src/modules/partner/controllers/partner-env.controller.ts
import { Controller, Post, Body, UseInterceptors } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import * as opentracing from 'opentracing';
import { CreatePartnerConfigurationDto } from '../../dto/partner-conf.dto';
import { PartnerConfiguration } from '../../../database/models/partner_configurations.model';
import { PartnerConfService } from '../../../agent-portal/services/partner/partner-conf-service';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';

@ApiTags('Partner Configurations')
@Controller('partner_configurations')
export class PartnerConfController {
  constructor(private readonly PartnerConfService: PartnerConfService) {}

  @Post()
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Create a new Partner Environment' })
  @ApiResponse({
    status: 201,
    description: 'Partner environment created successfully',
    type: PartnerConfiguration,
  })
  async create(
    @Body() createDto: CreatePartnerConfigurationDto,
  ): Promise<PartnerConfiguration> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-partner-env-request');

    try {
      return await this.PartnerConfService.createPartnerConf(span, createDto);
    } finally {
      span.finish();
    }
  }
}
