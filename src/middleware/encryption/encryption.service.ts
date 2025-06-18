import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CryptoService } from '../../shared/services/crypto/crypto.service';
import { ConfigService } from '@nestjs/config';
import * as opentracing from 'opentracing';
import { PartnerEnvService } from 'src/agent-portal/services/partner/partner-env';

interface EncryptedPayloadDto {
  encryptedKey: string;
  encryptedValue: string;
  iv: string;
}

@Injectable()
export class AESEncryptionInterceptor implements NestInterceptor {
  constructor(
    private readonly cryptoService: CryptoService,
    private readonly partnerContext: PartnerEnvService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const method = req.method.toUpperCase();

    const partnerId = req.headers['x-partner-id'] as string;
    const env = req.headers['x-env'] as string;

    if (!partnerId || !env) {
      throw new BadRequestException('Missing x-partner-id or x-env headers');
    }

    const span: opentracing.Span =
      req.span || opentracing.globalTracer().startSpan('aes-interceptor');

    const contextData = await this.partnerContext.loadContext(span, {
      partner_id: partnerId,
      env: env,
    });

    if (!contextData?.pemContent) {
      throw new BadRequestException('Failed to load PEM content for partner');
    }

    const pemContent = contextData.pemContent;

    let encryptedKey: string;
    let encryptedValue: string;
    let ivHex: string;

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (!req.body?.encryptedKey || !req.body?.iv) {
        throw new BadRequestException(
          'Missing encryptedKey or iv in request body',
        );
      }
      encryptedKey = req.body.encryptedKey;
      encryptedValue = req.body.encryptedValue;
      ivHex = req.body.iv;
    } else {
      encryptedKey = req.headers['x-encrypted-key'] as string;
      ivHex = req.headers['x-iv'] as string;

      if (!encryptedKey || !ivHex) {
        throw new BadRequestException(
          'Missing x-encrypted-key or x-iv headers',
        );
      }

      // For GET requests, the encrypted value might be in query params
      encryptedValue = req.query?.encryptedValue || req.params?.encryptedValue;
      if (!encryptedValue) {
        throw new BadRequestException('Missing encrypted value in request');
      }
    }

    if (!encryptedKey) {
      throw new BadRequestException('Encryption key is required');
    }

    const aesKeyBuffer = await this.cryptoService.decryptAESKeyWithS3Pem(
      encryptedKey,
      pemContent,
    );

    const decryptedData = this.cryptoService.decryptAESPayload(
      encryptedValue,
      aesKeyBuffer,
      Buffer.from(ivHex, 'hex'),
    );

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      req.body = decryptedData;
    } else {
      req.query = decryptedData;
    }

    return next.handle().pipe(
      map((responseData) => {
        const encryptedResponse = this.cryptoService.encryptAESPayload(
          JSON.stringify(responseData),
          aesKeyBuffer,
          Buffer.from(ivHex, 'hex'),
        );
        return {
          encryptedKey,
          iv: ivHex,
          encryptedValue: encryptedResponse,
        };
      }),
    );
  }
}
