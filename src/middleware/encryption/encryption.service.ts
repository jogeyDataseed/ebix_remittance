import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { CryptoService } from '../../shared/services/crypto/crypto.service';

interface EncryptedPayloadDto {
  encryptedKey: string;
  encryptedValue: string;
  iv: string;
}

@Injectable()
export class AESEncryptionInterceptor implements NestInterceptor {
  constructor(private readonly cryptoService: CryptoService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const method = req.method.toUpperCase();

    let aesKeyBuffer: Buffer | null = null;
    let ivBuffer: Buffer | null = null;
    let encryptedKey: string | null = null;

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const body = req.body;
      if (!body?.encryptedKey || !body?.encryptedValue || !body?.iv) {
        throw new BadRequestException('Missing encrypted payload fields');
      }
      encryptedKey = body.encryptedKey;
      ivBuffer = Buffer.from(body.iv, 'hex');
    } else if (['GET', 'DELETE'].includes(method)) {
      encryptedKey = req.headers['x-encrypted-key'];
      const ivHex = req.headers['x-iv'];
      if (!encryptedKey || !ivHex) {
        throw new BadRequestException('Missing encryption headers for GET');
      }
      ivBuffer = Buffer.from(ivHex, 'hex');
    }

    try {
      aesKeyBuffer =
        this.cryptoService.decryptAESKeyWithPrivateKey(encryptedKey);
    } catch {
      throw new BadRequestException('Failed to decrypt AES key');
    }

    return next.handle().pipe(
      map((responseData) => {
        try {
          const encryptedValue = this.cryptoService.encryptAESPayload(
            JSON.stringify(responseData),
            aesKeyBuffer,
            ivBuffer,
          );

          return {
            encryptedKey,
            iv: ivBuffer.toString('hex'),
            encryptedValue,
          };
        } catch {
          throw new BadRequestException('Failed to encrypt response payload');
        }
      }),
    );
  }
}
