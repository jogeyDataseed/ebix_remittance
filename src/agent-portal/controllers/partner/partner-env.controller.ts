// src/modules/partner/controllers/partner-env.controller.ts
import { Controller, Post, Body, UseInterceptors } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import * as opentracing from 'opentracing';
import { CreatePartnerEnvironmentDto } from '../../dto/partner-env.dto';
import { PartnerEnvironment } from '../../../database/models/partner_environments.model';
import { PartnerEnvService } from 'src/agent-portal/services/partner/partner-env';
import { AESEncryptionInterceptor } from 'src/middleware/encryption/encryption.service';

@ApiTags('Partner Environments')
@Controller('partner-environments')
export class PartnerEnvController {
  constructor(private readonly partnerEnvService: PartnerEnvService) {}

  @Post()
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Create a new Partner Environment' })
  @ApiResponse({
    status: 201,
    description: 'Partner environment created successfully',
    type: PartnerEnvironment,
  })
  async create(
    @Body() createDto: CreatePartnerEnvironmentDto,
  ): Promise<PartnerEnvironment> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-partner-env-request');

    try {
      return await this.partnerEnvService.createPartnerEnv(span, createDto);
    } finally {
      span.finish();
    }
  }
}
