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

interface EncryptedPayloadDto {
  encryptedKey: string;
  encryptedValue: string;
  iv: string;
}

@Injectable()
export class AESEncryptionInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AESEncryptionInterceptor.name);

  constructor(
    private readonly cryptoService: CryptoService,
    private readonly configService: ConfigService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method = req.method.toUpperCase();

    let encryptedKey: string;
    let encryptedValue: string;
    let ivHex: string;
    const allowDebugMode =
      this.configService.get<string>('ALLOW_DEBUG_MODE') === 'true';

    const debugModeHeader = req.headers['x-debug-mode'] === 'plaintext';
    const debugModeQuery = req.query['plaintext'] === 'true';

    const debugMode = allowDebugMode && (debugModeHeader || debugModeQuery);

    if (debugMode) {
      return next.handle();
    }

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      // Get data from body
      const body = req.body as EncryptedPayloadDto;
      if (!body?.encryptedKey || !body?.encryptedValue || !body?.iv) {
        throw new BadRequestException(
          'Missing encrypted payload fields in body',
        );
      }
      encryptedKey = body.encryptedKey;
      encryptedValue = body.encryptedValue;
      ivHex = body.iv;
    } else if (['GET', 'DELETE'].includes(method)) {
      encryptedKey = req.headers['x-encrypted-key'] as string;
      ivHex = req.headers['x-iv'] as string;

      if (!encryptedKey || !ivHex) {
        throw new BadRequestException(
          'Missing encryption headers for GET/DELETE',
        );
      }
    } else {
      return next.handle();
    }

    // Decrypt AES key using private key
    let aesKeyBuffer: Buffer;
    try {
      aesKeyBuffer =
        this.cryptoService.decryptAESKeyWithPrivateKey(encryptedKey);
    } catch {
      throw new BadRequestException('Failed to decrypt AES key');
    }

    // Decrypt request payload
    let decryptedPayload: any;
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      try {
        decryptedPayload = this.cryptoService.decryptAESPayload(
          encryptedValue,
          aesKeyBuffer,
          Buffer.from(ivHex, 'hex'),
        );
      } catch {
        throw new BadRequestException('Failed to decrypt payload');
      }
    }

    // Replace body or query
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      req.body = decryptedPayload;
    } else {
      req.query = decryptedPayload;
    }

    // Encrypt response
    return next.handle().pipe(
      map((responseData) => {
        try {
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
        } catch {
          throw new BadRequestException('Failed to encrypt response payload');
        }
      }),
    );
  }
}
