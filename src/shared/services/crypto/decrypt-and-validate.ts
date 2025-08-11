import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { EncryptedPayloadDto } from './encrypted-payload.dto';
import { CryptoService } from './crypto.service';

export async function decryptAndValidate<T>(
  encryptedPayload: EncryptedPayloadDto,
  dtoClass: new () => T,
  cryptoService: CryptoService,
): Promise<T> {
  const decrypted = cryptoService.decryptAESPayload(
    encryptedPayload.encryptedValue,
    Buffer.from(encryptedPayload.encryptedKey, 'hex'), // only if that's your key format
    Buffer.from(encryptedPayload.iv, 'hex'),
  );

  const dto: any = plainToInstance(dtoClass, decrypted);

  try {
    await validateOrReject(dto);
    return dto;
  } catch (errors) {
    throw new BadRequestException(errors);
  }
}
