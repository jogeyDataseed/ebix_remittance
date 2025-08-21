// src/agent-portal/controllers/crypto/crypto.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseInterceptors,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';
import { PlainToEncryptedInterceptor } from '../../../middleware/encryption/test-encryption.service';
import * as crypto from 'crypto';
import * as opentracing from 'opentracing';
import { PartnerConfService } from '../../services/partner/partner-conf-service';

@Controller('crypto-test')
export class CryptoTestController {
  constructor(private readonly partnerContext: PartnerConfService) {}

  // Endpoint that expects encrypted input (uses AESEncryptionInterceptor)
  @UseInterceptors(AESEncryptionInterceptor)
  @Post('encrypted-endpoint')
  async encryptedEndpoint(@Body() body: any) {
    return {
      message: 'Received encrypted data successfully',
      decryptedData: body,
      processedAt: new Date().toISOString(),
    };
  }

  // Endpoint that converts plain text to encrypted format (uses PlainToEncryptedInterceptor)
  @UseInterceptors(PlainToEncryptedInterceptor)
  @Post('plain-to-encrypted')
  async plainToEncrypted(
    @Body() body: any,
    @Headers('partner_id') partnerId: string,
  ) {
    return {
      body,
    };
  }

  // Endpoint to decrypt encrypted payload back to plain text
  @Post('decrypt-to-plain')
  async decryptToPlain(
    @Body()
    encryptedPayload: {
      encryptedKey: string;
      encryptedValue: string;
      iv: string;
    },
    @Headers('partner_id') partnerId: string,
  ) {
    try {
      if (
        !encryptedPayload?.encryptedKey ||
        !encryptedPayload?.encryptedValue ||
        !encryptedPayload?.iv
      ) {
        throw new BadRequestException(
          'Missing encryptedKey, encryptedValue, or iv in request body',
        );
      }

      if (!partnerId) {
        throw new BadRequestException('Missing partner_id in headers');
      }

      // Load partner context and PEM content
      const span = opentracing.globalTracer().startSpan('decrypt-to-plain');
      const contextData = await this.partnerContext.loadContext(span, {
        partner_id: partnerId,
      });
      span.finish();

      if (!contextData?.pemContent) {
        throw new BadRequestException('Failed to load PEM content for partner');
      }

      const pemContent = contextData.pemContent;

      // Decrypt the AES key with RSA using partner's private key
      const aesKeyBuffer = crypto.privateDecrypt(
        {
          key: pemContent,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        },
        Buffer.from(encryptedPayload.encryptedKey, 'hex'),
      );

      // Decrypt the data with AES
      const decipher = crypto.createDecipheriv(
        'aes-256-cbc',
        aesKeyBuffer,
        Buffer.from(encryptedPayload.iv, 'hex'),
      );

      let decrypted = decipher.update(
        encryptedPayload.encryptedValue,
        'hex',
        'utf8',
      );
      decrypted += decipher.final('utf8');

      const plainData = JSON.parse(decrypted);

      return {
        success: true,
        message: 'Decrypted encrypted payload successfully',
        decryptedData: plainData,
      };
    } catch (error) {
      throw new BadRequestException(`Decryption failed: ${error.message}`);
    }
  }

  // Test endpoint that shows the complete flow
  @UseInterceptors(PlainToEncryptedInterceptor, AESEncryptionInterceptor)
  @Post('complete-flow')
  async completeFlow(@Body() body: any) {
    return {
      message: 'Complete encryption/decryption flow successful',
      receivedData: body,
      processedAt: new Date().toISOString(),
    };
  }

  // GET endpoint example
  @UseInterceptors(PlainToEncryptedInterceptor, AESEncryptionInterceptor)
  @Get('test-get')
  async testGetEndpoint(@Query() query: any) {
    return {
      message: 'GET endpoint with encryption',
      queryParams: query,
      processedAt: new Date().toISOString(),
    };
  }
}
