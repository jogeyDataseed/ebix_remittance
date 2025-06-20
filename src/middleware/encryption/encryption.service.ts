import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  BadRequestException,
} from '@nestjs/common';
import { Observable, from, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { CryptoService } from '../../shared/services/crypto/crypto.service';
import * as opentracing from 'opentracing';
import { PartnerConfService } from 'src/agent-portal/services/partner/partner-conf-service';

@Injectable()
export class AESEncryptionInterceptor implements NestInterceptor {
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

    const partnerId = req.headers['x-partner-id'] as string;

    if (!partnerId) {
      throw new BadRequestException('Missing x-partner-id in headers');
    }

    const span: opentracing.Span =
      req.span || opentracing.globalTracer().startSpan('aes-interceptor');

    const contextData = await this.partnerContext.loadContext(span, {
      partner_id: partnerId,
    });

    if (!contextData?.pemContent) {
      throw new BadRequestException('Failed to load PEM content for partner');
    }

    const pemContent = contextData.pemContent;

    let encryptedKey: string;
    let encryptedValue: string;
    let ivHex: string;

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      if (
        !req.body?.encryptedKey ||
        !req.body?.iv ||
        !req.body?.encryptedValue
      ) {
        throw new BadRequestException(
          'Missing encryptedKey, encryptedValue or iv in request body',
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

      encryptedValue = req.query?.encryptedValue || req.params?.encryptedValue;

      if (!encryptedValue) {
        // For GET requests without encrypted value, just process the response
        return next.handle().pipe(
          switchMap(async (responseData) => {
            const aesKeyBuffer =
              await this.cryptoService.decryptAESKeyWithS3Pem(
                encryptedKey,
                pemContent,
              );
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
      switchMap(async (responseData) => {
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
