import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class CryptoService {
  private privateKey: string;

  constructor() {
    try {
      const privateKeyPath = path.join(process.cwd(), 'private.pem');
      this.privateKey = fs.readFileSync(privateKeyPath, 'utf8');
    } catch (err) {
      throw new InternalServerErrorException('Failed to load private key');
    }
  }

  decryptAESKey(encryptedKeyHex: string): Buffer {
    return crypto.privateDecrypt(
      {
        key: this.privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      },
      Buffer.from(encryptedKeyHex, 'hex'),
    );
  }

  decryptPayload(encryptedKey: string, encryptedData: string, iv: string): any {
    try {
      console.log('iv', iv);

      const aesKey = crypto.privateDecrypt(
        {
          key: this.privateKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        },
        Buffer.from(encryptedKey, 'hex'),
      );

      console.log('aes', aesKey.toString('hex'));

      const decipher = crypto.createDecipheriv(
        'aes-256-cbc',
        aesKey,
        Buffer.from(iv, 'hex'),
      );

      let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return JSON.parse(decrypted);
    } catch (err) {
      console.error('Decryption error:', err);
      throw new BadRequestException('Invalid encrypted payload');
    }
  }

  encryptResponse(data: any, aesKey: Buffer, ivHex: string): string {
    const iv = Buffer.from(ivHex, 'hex');
    const cipher = crypto.createCipheriv('aes-256-cbc', aesKey, iv);
    let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  generateRandomAESKey(): Buffer {
    return crypto.randomBytes(32);
  }

  generateRandomIV(): string {
    let iv = crypto.randomBytes(16);
    return iv.toString('hex');
  }
  decryptAESKeyWithPrivateKey(encryptedKeyHex: string): Buffer {
    return crypto.privateDecrypt(
      {
        key: this.privateKey,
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
