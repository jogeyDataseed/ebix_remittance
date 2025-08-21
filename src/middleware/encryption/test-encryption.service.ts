// src/interceptors/plain-to-encrypted.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { CryptoService } from '../../shared/services/crypto/crypto.service';
import * as opentracing from 'opentracing';
import { PartnerConfService } from '../../agent-portal/services/partner/partner-conf-service';
import * as crypto from 'crypto';

@Injectable()
export class PlainToEncryptedInterceptor implements NestInterceptor {
  constructor(
    private readonly cryptoService: CryptoService,
    private readonly partnerContext: PartnerConfService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const method = req.method.toUpperCase();

    const partnerId = req.headers['partner_id'] as string;

    if (!partnerId) {
      throw new BadRequestException('Missing partner_id in headers');
    }

    const span: opentracing.Span =
      req.span ||
      opentracing.globalTracer().startSpan('plain-to-encrypted-interceptor');

    try {
      // Load partner context and PEM content
      const contextData = await this.partnerContext.loadContext(span, {
        partner_id: partnerId,
      });

      if (!contextData?.pemContent) {
        throw new BadRequestException('Failed to load PEM content for partner');
      }

      const pemContent = contextData.pemContent;

      // Generate random AES key and IV
      const aesKey = crypto.randomBytes(32); // 256 bits
      const iv = crypto.randomBytes(16); // 128 bits

      // Encrypt the AES key with RSA using partner's public key
      const encryptedAesKey = crypto.publicEncrypt(
        {
          key: pemContent,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        },
        aesKey,
      );

      // Convert original request data to encrypted format
      if (['POST', 'PUT', 'PATCH'].includes(method) && req.body) {
        const requestData = req.body;
        const encryptedValue = this.cryptoService.encryptAESPayload(
          JSON.stringify(requestData),
          aesKey,
          iv,
        );

        // Replace the request body with encrypted format
        req.body = {
          encryptedKey: encryptedAesKey.toString('hex'),
          encryptedValue: encryptedValue,
          iv: iv.toString('hex'),
        };
      } else if (['GET', 'DELETE'].includes(method) && req.query) {
        const queryData = req.query;
        const encryptedValue = this.cryptoService.encryptAESPayload(
          JSON.stringify(queryData),
          aesKey,
          iv,
        );

        // Add encrypted headers
        req.headers['x-encrypted-key'] = encryptedAesKey.toString('hex');
        req.headers['x-iv'] = iv.toString('hex');
        req.headers['x-encrypted-value'] = encryptedValue;
      }

      return next.handle().pipe(
        switchMap(async (responseData) => {
          // For testing purposes, you might want to return both original and encrypted response
          return {
            encryptedKey: encryptedAesKey.toString('hex'),
            iv: iv.toString('hex'),
            encryptedValue:
              req.body?.encryptedValue || req.headers['x-encrypted-value'],
          };
        }),
      );
    } catch (error) {
      span.log({ error: error.message });
      throw new BadRequestException(`Encryption failed: ${error.message}`);
    } finally {
      span.finish();
    }
  }
}
