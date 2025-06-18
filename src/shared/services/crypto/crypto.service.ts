import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { S3Service } from '../s3service/s3.service';

@Injectable()
export class CryptoService {
  constructor(private readonly s3Service: S3Service) {}

  async decryptAESKeyWithS3Pem(
    encryptedKeyHex: string,
    pemS3Key: string,
  ): Promise<Buffer> {
    return crypto.privateDecrypt(
      {
        key: pemS3Key,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      },
      Buffer.from(encryptedKeyHex, 'hex'),
    );
  }

  decryptAESPayload(
    encryptedValueHex: string,
    aesKey: Buffer,
    iv: Buffer,
  ): any {
    const decipher = crypto.createDecipheriv('aes-256-cbc', aesKey, iv);
    let decrypted = decipher.update(encryptedValueHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted);
  }

  encryptAESPayload(data: string, aesKey: Buffer, iv: Buffer): string {
    const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, iv);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }
}
