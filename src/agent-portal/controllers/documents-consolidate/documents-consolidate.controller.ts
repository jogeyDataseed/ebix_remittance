import {
  Controller,
  Param,
  Headers,
  Res,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  ValidationPipe,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { FxOrdersService } from '../../services/fx-order/fx-order.service';
import * as opentracing from 'opentracing';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { PdfService } from '../../services/document-consolidate/document-consolidate.service';
import { Express } from 'express';
import { IsString, IsBoolean, IsNotEmpty } from 'class-validator';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { GetObjectCommandOutput } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
const s3 = new S3Client({ region: process.env.AWS_REGION });
export class UploadPdfDto {
  @IsString()
  @IsNotEmpty()
  partner_order_id: string;

  @IsString()
  @IsNotEmpty()
  document_type_id: string;

  @IsString()
  @IsNotEmpty()
  base64_file: string;

  @IsBoolean()
  merge_doc: boolean;
}

export class MergePdfDto {
  @IsString()
  @IsNotEmpty()
  partner_order_id: string;
}

@ApiTags('Document Management')
@Controller('documents')
export class PdfController {
  constructor(
    private readonly ordersService: FxOrdersService,
    private readonly pdfService: PdfService,
  ) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a PDF document by Order ID' })
  @ApiConsumes('application/json')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partner_order_id: {
          type: 'string',
          example: 'BMFORDERID786',
        },
        document_type_id: {
          type: 'string',
          example: '9aae975b52a0803109e4538a0bafd3e9m84deewb',
        },
        base64_file: {
          type: 'string',
          example: 'JVBERi0xLjQKJ...', // Pure Base64 string (no prefix)
          description: 'Base64 encoded document',
        },
        merge_doc: { type: 'boolean', example: true },
      },
      required: ['orderId', 'document_type_id', 'base64_file', 'merge_doc'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'PDF document uploaded successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid base64 format or order not found',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async uploadDocument(
    @Headers('api_key') api_key: string,
    @Headers('partner_id') partner_id: string,

    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    uploadPdfDto: UploadPdfDto,
  ) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('upload-document-controller');
    try {
      await this.ordersService.validatePartnerHeaders(partner_id, api_key);

      const { partner_order_id, document_type_id, base64_file, merge_doc } =
        uploadPdfDto;

      if (!partner_order_id || !document_type_id || !base64_file) {
        throw new BadRequestException('Missing required fields.');
      }

      // Ensure base64 string does not contain "data:application/pdf;base64,"
      const pureBase64 = base64_file.replace(
        /^data:application\/pdf;base64,/,
        '',
      );

      // Call service to upload document
      const uploadedDocument = await this.pdfService.uploadDocumentByOrderId(
        partner_id,
        partner_order_id,
        document_type_id,
        pureBase64,
        merge_doc,
      );

      return uploadedDocument;
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @Get('list-by-order')
  @ApiOperation({
    summary:
      'List all files in an partner_order_id folder from AWS S3 with signed URLs',
  })
  @ApiQuery({
    name: 'partner_order_id',
    required: true,
    description: 'Order ID to list files from its folder',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved list of files with signed URLs',
    schema: {
      type: 'object',
      properties: {
        partner_order_id: { type: 'string', description: 'Order ID folder' },
        files: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'File name' },
              signed_url: {
                type: 'string',
                description: 'Signed URL to access the file',
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async listFilesByOrderId(@Query('partner_order_id') orderId: string) {
    if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
      throw new BadRequestException(
        'Order ID is required and must be a non-empty string',
      );
    }
    const folderName = orderId.trim();
    return await this.pdfService.listFilesByFolder(folderName);
  }

  @Put('update')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary:
      'Update an existing file in an partner_order_id folder in AWS S3 with a new file',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'New file to replace the existing one',
        },
        partner_order_id: {
          type: 'string',
          description: 'Order ID folder containing the file',
        },
        file_name: {
          type: 'string',
          description:
            'Name of the existing file to update (e.g., "1741154856501_bmf_flow_api.pdf")',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'File updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async updateFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('partner_order_id') orderId: string,
    @Body('file_name') fileName: string,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
      throw new BadRequestException(
        'Order ID is required and must be a non-empty string',
      );
    }
    if (!fileName || typeof fileName !== 'string' || !fileName.trim()) {
      throw new BadRequestException(
        'File name is required and must be a non-empty string',
      );
    }
    const folderName = orderId.trim();
    const oldFileKey = `${folderName}/${fileName.trim()}`;
    const newFileKey = `${folderName}/${file.originalname}`; // Use uploaded file's original name
    return await this.pdfService.updateFile(
      file.buffer,
      oldFileKey,
      newFileKey,
      file.mimetype,
    );
  }

  @Delete('delete')
  @ApiOperation({
    summary: 'Delete a file from an partner_order_id folder in AWS S3',
  })
  @ApiQuery({
    name: 'partner_order_id',
    required: true,
    description: 'Order ID folder containing the file',
  })
  @ApiQuery({
    name: 'file_name',
    required: true,
    description: 'Name of the file to delete (e.g., "123.html")',
  })
  @ApiResponse({ status: 200, description: 'File deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 404, description: 'File not found' })
  async deleteFile(
    @Query('partner_order_id') orderId: string,
    @Query('file_name') fileName: string,
  ) {
    if (!orderId || typeof orderId !== 'string' || !orderId.trim()) {
      throw new BadRequestException(
        'Order ID is required and must be a non-empty string',
      );
    }
    if (!fileName || typeof fileName !== 'string' || !fileName.trim()) {
      throw new BadRequestException(
        'File name is required and must be a non-empty string',
      );
    }
    const folderName = orderId.trim();
    const fileKey = `${folderName}/${fileName.trim()}`;
    return await this.pdfService.deleteFile(fileKey);
  }

  @Get('esign/:folder/:filename')
  async getMergedPdf(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const bucket = process.env.AWS_S3_BUCKET_NAME;
    const key = `${folder}/${filename}`;

    try {
      const command = new GetObjectCommand({ Bucket: bucket, Key: key });
      const s3Response: GetObjectCommandOutput = await s3.send(command);

      if (!s3Response.Body) {
        throw new HttpException('File not found', HttpStatus.NOT_FOUND);
      }

      res.status(HttpStatus.OK);
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
      });
      (s3Response.Body as Readable).pipe(res);
    } catch (error) {
      throw new HttpException(
        'File not found or access denied',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  @Post('merge-pdf')
  @ApiOperation({ summary: 'Upload a PDF document by Order ID' })
  @ApiConsumes('application/json')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        partner_order_id: {
          type: 'string',
          example: 'BMFORDERID786',
        },
      },
      required: ['orderId'],
    },
  })
  @ApiResponse({
    status: 201,
    description: 'PDF document uploaded successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid base64 format or order not found',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async merge_pdf(
    @Headers('api_key') api_key: string,
    @Headers('partner_id') partner_id: string,

    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    mergePdfDto: MergePdfDto,
  ) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('merge-document-controller');
    try {
      await this.ordersService.validatePartnerHeaders(partner_id, api_key);

      const { partner_order_id } = mergePdfDto;

      if (!partner_order_id) {
        throw new BadRequestException('Missing required fields.');
      }

      // Call service to upload document
      const mergedDocument = await this.pdfService.mergeDocumentByOrderId(
        partner_id,
        partner_order_id,
      );

      return mergedDocument;
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }
  @Post('uploadRemittanceImage')
  @ApiOperation({ summary: 'Upload image to remittance folder' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @Headers('partner_id') partner_id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided.');
    }

    const { s3Key, url } = await this.pdfService.uploadFileToS3(file);

    return {
      message: 'Image uploaded successfully',
      s3_key: s3Key,
      url: url,
    };
  }

  @Post('presigned-urls')
  @ApiOperation({ summary: 'Generate multiple presigned URLs' })
  async generateMultiplePresignedUrls(
    @Headers('partner_id') partner_id: string,
    @Body() body: { s3Keys: string[]; expiresIn?: number },
  ) {
    const { s3Keys, expiresIn = 3600 } = body;

    if (!s3Keys || !Array.isArray(s3Keys) || s3Keys.length === 0) {
      throw new BadRequestException('S3 keys array is required');
    }

    try {
      const bucketName = process.env.AWS_S3_BUCKET_NAME;
      const presignedUrls = await Promise.all(
        s3Keys.map((s3Key) =>
          this.pdfService.generatePresignedUrl(bucketName, s3Key, expiresIn),
        ),
      );

      const result = s3Keys.map((s3Key, index) => ({
        s3_key: s3Key,
        presigned_url: presignedUrls[index],
      }));

      return {
        message: 'Presigned URLs generated successfully',
        urls: result,
        expires_in: expiresIn,
      };
    } catch (error) {
      throw new BadRequestException('Failed to generate presigned URLs');
    }
  }
}
