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
    const encryptedBody: EncryptedPayloadDto = req.body;

    if (
      !encryptedBody ||
      !encryptedBody.encryptedKey ||
      !encryptedBody.encryptedValue ||
      !encryptedBody.iv
    ) {
      throw new BadRequestException('Missing encrypted payload fields');
    }

    let aesKeyBuffer: Buffer;
    try {
      aesKeyBuffer = this.cryptoService.decryptAESKeyWithPrivateKey(
        encryptedBody.encryptedKey,
      );
    } catch (error) {
      throw new BadRequestException('Failed to decrypt AES key');
    }

    let decryptedPayload: any;
    try {
      decryptedPayload = this.cryptoService.decryptAESPayload(
        encryptedBody.encryptedValue,
        aesKeyBuffer,
        Buffer.from(encryptedBody.iv, 'hex'),
      );
    } catch (error) {
      throw new BadRequestException('Failed to decrypt payload');
    }

    req.body = decryptedPayload;

    return next.handle().pipe(
      map((responseData) => {
        try {
          const encryptedValue = this.cryptoService.encryptAESPayload(
            JSON.stringify(responseData),
            aesKeyBuffer,
            Buffer.from(encryptedBody.iv, 'hex'),
          );

          return {
            encryptedKey: encryptedBody.encryptedKey,
            iv: encryptedBody.iv,
            encryptedValue,
          };
        } catch (error) {
          throw new BadRequestException('Failed to encrypt response payload');
        }
      }),
    );
  }
}
