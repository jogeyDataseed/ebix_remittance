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

    // Skip decryption for GET or DELETE requests
    const method = req.method.toUpperCase();
    const isReadableMethod = ['POST', 'PUT', 'PATCH'].includes(method);
    let aesKeyBuffer: Buffer | null = null;
    let ivBuffer: Buffer | null = null;
    let encryptedKey: string | null = null;

    if (isReadableMethod) {
      const encryptedBody: EncryptedPayloadDto = req.body;

      if (
        !encryptedBody ||
        !encryptedBody.encryptedKey ||
        !encryptedBody.encryptedValue ||
        !encryptedBody.iv
      ) {
        throw new BadRequestException('Missing encrypted payload fields');
      }

      encryptedKey = encryptedBody.encryptedKey;
      ivBuffer = Buffer.from(encryptedBody.iv, 'hex');

      try {
        aesKeyBuffer =
          this.cryptoService.decryptAESKeyWithPrivateKey(encryptedKey);
      } catch (error) {
        throw new BadRequestException('Failed to decrypt AES key');
      }

      try {
        const decryptedPayload = this.cryptoService.decryptAESPayload(
          encryptedBody.encryptedValue,
          aesKeyBuffer,
          ivBuffer,
        );
        req.body = decryptedPayload;
      } catch (error) {
        throw new BadRequestException('Failed to decrypt payload');
      }
    }

    return next.handle().pipe(
      map((responseData) => {
        // For non-encrypted methods (e.g. GET), return plain JSON
        if (!aesKeyBuffer || !ivBuffer || !encryptedKey) {
          return responseData;
        }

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
        } catch (error) {
          throw new BadRequestException('Failed to encrypt response payload');
        }
      }),
    );
  }
}
