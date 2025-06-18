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
    console.log('Partner ID:', partnerId, 'Environment', env);

    if (!partnerId || !env) {
      throw new BadRequestException('Missing x-partner-id or x-env headers');
    }

    const span: opentracing.Span =
      req.span || opentracing.globalTracer().startSpan('aes-interceptor');

    // ✅ Correct usage: Pass span and condition object
    const contextData = await this.partnerContext.loadContext(span, {
      partner_id: partnerId,
      env: env,
    });
    console.log('contextData', contextData);
    const pemContent = contextData.pemContent;

    let encryptedKey: string;
    let encryptedValue: string;
    let ivHex: string;

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const body = req.body;
      encryptedKey = body.encryptedKey;
      encryptedValue = body.encryptedValue;
      ivHex = body.iv;
    } else {
      encryptedKey = req.headers['x-encrypted-key'];
      ivHex = req.headers['x-iv'];
    }

    const aesKeyBuffer = await this.cryptoService.decryptAESKeyWithS3Pem(
      encryptedKey,
      pemContent,
    );

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      req.body = this.cryptoService.decryptAESPayload(
        encryptedValue,
        aesKeyBuffer,
        Buffer.from(ivHex, 'hex'),
      );
    } else {
      req.query = this.cryptoService.decryptAESPayload(
        encryptedValue,
        aesKeyBuffer,
        Buffer.from(ivHex, 'hex'),
      );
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
