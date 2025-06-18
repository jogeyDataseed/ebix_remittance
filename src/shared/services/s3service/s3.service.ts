import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;

  constructor() {
    this.s3Client = new S3Client({ region: process.env.AWS_REGION });
  }

  private async streamToString(stream: Readable): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: any[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    });
  }

  async getPemFile(s3Key: string): Promise<string> {
    const bucket = process.env.AWS_S3_BUCKET_NAME;

    const command = new GetObjectCommand({ Bucket: bucket, Key: s3Key });
    try {
      const response = await this.s3Client.send(command);
      return await this.streamToString(response.Body as Readable);
    } catch (error) {
      console.error('Error fetching PEM from S3:', error);
      throw new InternalServerErrorException('Unable to fetch PEM file');
    }
  }
}
