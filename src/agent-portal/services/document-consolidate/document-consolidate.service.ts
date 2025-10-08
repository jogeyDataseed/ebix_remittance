import {
  Injectable,
  Inject,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
  HttpException,
} from '@nestjs/common';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Buffer } from 'buffer';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import * as sharp from 'sharp';

import {
  PDFDocument,
  PDFName,
  PDFObject,
  PDFDict,
  PDFRawStream,
} from 'pdf-lib';
import axios from 'axios';
import { Order } from '../../../database/models/order.model';
import { Documents } from '../../../database/models/documents.model';
import { DocumentType } from '../../../database/models/documentType.model'; // Assuming document_type table exists
import { FxOrder } from '../../../database/models/fx-order.model';
import { FxDocuments } from '../../../database/models/fx_document.model';

// Place this ABOVE your class
async function getS3ObjectBuffer(bucket: string, key: string): Promise<Buffer> {
  const client = new S3Client({
    region: process.env.AWS_REGION || 'ap-south-1',
  });
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  const response = await client.send(command);

  if (!response.Body || typeof response.Body === 'string') {
    throw new Error('Invalid S3 object Body');
  }

  const chunks: Buffer[] = [];

  for await (const chunk of response.Body as any) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  return Buffer.concat(chunks);
}

@Injectable()
export class PdfService {
  private readonly s3: S3Client;
  private readonly logger = new Logger(PdfService.name);

  constructor(
    @Inject('DOCUMENTS_REPOSITORY')
    private readonly documentRepository: typeof Documents,
    // @Inject('ORDER_REPOSITORY')
    // private readonly orderRepository: typeof Order,

    @Inject('FX_ORDER_REPOSITORY')
    private readonly orderRepository: typeof FxOrder,
    @Inject('FX_DOCUMENT_REPOSITORY')
    private readonly documentTypeRepository: typeof FxDocuments,
    private readonly configService: ConfigService,
  ) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async listFilesByFolder(folderName: string) {
    const prefix = `${folderName}/`;

    const listParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Prefix: prefix,
    };

    try {
      const response = await this.s3.send(new ListObjectsV2Command(listParams));
      const files = response.Contents || [];

      const fileList = await Promise.all(
        files.map(async (file) => {
          const signedUrl = await getSignedUrl(
            this.s3,
            new GetObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: file.Key,
            }),
            { expiresIn: 432000 }, // 5 days in seconds
          );
          return {
            name: file.Key.replace(prefix, ''),
            signed_url: signedUrl,
          };
        }),
      );

      return {
        order_id: folderName,
        files: fileList,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        `Error listing files: ${error.message}`,
      );
    }
  }

  async optimizePdf(
    pdfDoc: PDFDocument,
    aggressive: boolean = false,
  ): Promise<Uint8Array> {
    const pages = pdfDoc.getPages();
    for (const page of pages) {
      const pageNode = page.node;
      pageNode.delete(PDFName.of('UserUnit'));
      pageNode.delete(PDFName.of('Annots'));

      const contentStream = pageNode.get(PDFName.of('Contents'));
      if (contentStream) {
        if (Array.isArray(contentStream)) {
          for (const stream of contentStream) {
            if (stream instanceof PDFRawStream) {
              stream.dict.set(PDFName.of('Filter'), PDFName.of('FlateDecode'));
            }
          }
        } else if (contentStream instanceof PDFRawStream) {
          contentStream.dict.set(
            PDFName.of('Filter'),
            PDFName.of('FlateDecode'),
          );
        }
      }
    }

    const fontCache = new Map<string, PDFObject>();
    for (const page of pages) {
      const resources = page.node.Resources();
      if (resources?.has(PDFName.of('Font'))) {
        const fonts = resources.lookup(PDFName.of('Font')) as PDFDict;
        for (const [fontKey, fontRef] of fonts.entries()) {
          const fontKeyStr = fontRef.toString();
          if (fontCache.has(fontKeyStr)) {
            fonts.set(fontKey, fontCache.get(fontKeyStr)!);
          } else {
            fontCache.set(fontKeyStr, fontRef);
          }
        }
      }
    }

    const saveOptions: any = {
      useObjectStreams: true,
      updateFieldAppearances: false,
      compress: true,
    };

    if (aggressive) {
      saveOptions.addToCatalog = false;
    }

    return await pdfDoc.save(saveOptions);
  }

  async serveDocument(folderName: string, fileName: string) {
    const s3Key = `${folderName}/${fileName}`;
    const signedUrl = await getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: s3Key,
      }),
      { expiresIn: 432000 }, // 5 days in seconds
    );

    const response = await axios.get(signedUrl, {
      responseType: 'stream',
    });

    return response.data; // Stream to be piped in your HTTP response
  }

  async updateFile(
    buffer: Buffer,
    oldFileKey: string,
    newFileKey: string,
    contentType: string = 'application/pdf',
  ) {
    // Step 1: Check if the old file exists
    const headParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: oldFileKey,
    };

    try {
      await this.s3.send(new HeadObjectCommand(headParams)); // Throws 404 if file doesn't exist
    } catch (error) {
      if (error.name === 'NotFound') {
        throw new NotFoundException(`File not found: ${oldFileKey}`);
      }
      throw new InternalServerErrorException(
        `Error checking file existence: ${error.message}`,
      );
    }

    // Step 2: Update the file with the new filename and content type
    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: newFileKey, // Use the uploaded file's original name
      Body: buffer,
      ContentType: contentType, // Use the uploaded file's MIME type
    };

    try {
      await this.s3.send(new PutObjectCommand(uploadParams));

      // Step 3: Delete the old file if the filename changed
      if (newFileKey !== oldFileKey) {
        const deleteParams = {
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: oldFileKey,
        };
        await this.s3.send(new DeleteObjectCommand(deleteParams));
      }

      const signedUrl = await getSignedUrl(
        this.s3,
        new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: newFileKey,
        }),
        { expiresIn: 432000 }, // 5 days in seconds
      );
      return {
        message: 'File updated successfully.',
        file_url: signedUrl,
      };
    } catch (error) {
      throw new InternalServerErrorException(`Update error: ${error.message}`);
    }
  }

  async deleteFile(fileKey: string) {
    // Step 1: Check if the file exists
    const headParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: fileKey,
    };

    try {
      await this.s3.send(new HeadObjectCommand(headParams)); // Throws 404 if file doesn't exist
    } catch (error) {
      if (error.name === 'NotFound') {
        throw new NotFoundException(`File not found: ${fileKey}`);
      }
      throw new InternalServerErrorException(
        `Error checking file existence: ${error.message}`,
      );
    }

    // Step 2: Delete the file
    const deleteParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: fileKey,
    };

    try {
      await this.s3.send(new DeleteObjectCommand(deleteParams));
      return {
        message: 'File deleted successfully.',
      };
    } catch (error) {
      throw new InternalServerErrorException(`Delete error: ${error.message}`);
    }
  }

  async uploadDocumentByOrderId(
    partner_id: string,
    partner_order_id: string,
    document_type_id: string,
    base64File: string,
    merge_doc: boolean,
  ) {
    const order = await this.orderRepository.findOne({
      where: { partner_order_id },
    });
    if (!order) {
      throw new BadRequestException(`Order ID ${partner_order_id} not found`);
    }

    const documentType = await this.documentTypeRepository.findOne({
      where: { id: document_type_id },
    });

    this.logger.log('Document type:', documentType?.toJSON());
    if (!documentType) {
      throw new BadRequestException(
        `Invalid document_type_id: ${document_type_id}`,
      );
    }
    // commented out base64 validation
    // function isValidBase64(str: string): boolean {
    //   const base64Regex =
    //     /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
    //   return base64Regex.test(str);
    // }

    if (!this.isValidBase64(base64File)) {
      throw new BadRequestException('Invalid Base64 encoding.');
    }

    let mimeType: string, base64Data: string;
    const fileMatch = base64File.match(
      /^data:(image\/jpeg|image\/jpg|image\/png|application\/pdf);base64,(.+)$/,
    );
    if (fileMatch) {
      mimeType = fileMatch[1];
      base64Data = fileMatch[2];
    } else {
      base64Data = base64File;
      const magicNumbers: Record<string, string> = {
        JVBERi0: 'application/pdf',
        '/9j/': 'image/jpeg',
        iVBORw: 'image/png',
      };
      mimeType = Object.entries(magicNumbers).find(([magic]) =>
        base64Data.startsWith(magic),
      )?.[1];
      if (!mimeType) {
        throw new BadRequestException(
          'Invalid base64 format. Only JPEG, JPG, PNG, and PDF allowed.',
        );
      }
    }

    const buffer = Buffer.from(base64Data, 'base64');
    // default max size = 1MB
    let MAX_SIZE_BYTES = 1 * 1024 * 1024;

    // if documentType.code === "ALL", increase to 5MB
    if (documentType?.code?.toLowerCase() === 'all') {
      const envMaxSize = Number(process.env.ALL_DOC_MAX_SIZE_BYTES) || 1;
      MAX_SIZE_BYTES = envMaxSize * 1024 * 1024;
    }

    if (buffer.length > MAX_SIZE_BYTES) {
      this.logger.log(
        `Uploaded file size exceeds limit for ${documentType?.code}. ` +
          `Allowed: ${MAX_SIZE_BYTES / (1024 * 1024)}MB, Got: ${(buffer.length / (1024 * 1024)).toFixed(2)}MB`,
      );
      throw new BadRequestException(
        `File size must be ≤ ${MAX_SIZE_BYTES / (1024 * 1024)}MB`,
      );
    }

    const existingDocument = await this.documentRepository.findOne({
      where: { entity_id: order.id, document_type_id: documentType.id },
    });

    if (existingDocument) {
      this.logger.log('Existing docs found');

      const url = new URL(existingDocument.document_url.url);
      const existingFileKey = url.pathname.substring(1);
      this.logger.log(existingFileKey);

      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: existingFileKey,
        }),
      );

      await this.documentRepository.destroy({
        where: { documentId: existingDocument.documentId },
      });
    }

    // Upload the new individual file
    const folderName = partner_order_id;
    const fileExtension = mimeType.split('/')[1];
    const individualFileName = `${partner_order_id}_${document_type_id}.${fileExtension}`;
    const individualKey = `${folderName}/${individualFileName}`;

    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: individualKey,
      Body: buffer,
      ContentType: mimeType,
    };

    await this.s3.send(new PutObjectCommand(uploadParams));
    const individualSignedUrl = await getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: individualKey,
      }),
      { expiresIn: 432000 }, // 5 days in seconds
    );
    const individualMaskedUrl = individualSignedUrl;

    const document = await this.documentRepository.create({
      entity_id: order.id,
      entity_type: 'customer',
      purpose_id: null,
      document_type_id: documentType.id,
      document_name: individualFileName,
      document_url: {
        url: individualMaskedUrl,
        mimeType,
        size: buffer.length,
        uploadedAt: new Date().toISOString(),
      },
      is_uploaded: true,
      created_by: partner_id,
      updated_by: partner_id,
    });

    // Merge if merge_doc=true
    let mergedDocument: any = null;

    let mergedUrl: string | null = null;
    if (merge_doc) {
      this.logger.log('Merging documents...');

      const mergeResult = await this.mergeFilesByFolder(partner_order_id);
      if (mergeResult.files && mergeResult.files.length > 0) {
        const mergedFile = mergeResult.files[0];
        mergedUrl = mergedFile.url;

        // Get file size from buffer
        const fileSize = mergedFile.buffer.length;
        // Check if an existing merged document exists
        const existingMergedDocument = await this.documentRepository.findOne({
          where: {
            entity_id: order.id,
            document_name: `merged_${partner_order_id}.pdf`,
          },
        });

        // If exists, update it; otherwise, create a new one
        if (existingMergedDocument) {
          await this.documentRepository.update(
            {
              document_url: {
                url: mergedUrl,
                mimeType: 'application/pdf',
                size: fileSize,
                uploadedAt: new Date().toISOString(),
              },
              is_uploaded: true,
              created_by: partner_id,
              updated_by: partner_id,
            },
            { where: { id: existingMergedDocument.id } },
          );

          mergedDocument = existingMergedDocument; // Use the existing document reference
          this.logger.log('Existing merged document updated:', mergedDocument);
        } else {
          // Create new merged document
          mergedDocument = await this.documentRepository.create({
            entity_id: order.id,
            entity_type: 'customer',
            purpose_id: null,
            document_type_id: documentType.id,
            document_name: `merged_${partner_order_id}.pdf`,
            document_url: {
              url: mergedUrl,
              mimeType: 'application/pdf',
              size: fileSize,
              uploadedAt: new Date().toISOString(),
            },
            is_uploaded: true,
            created_by: partner_id,
            updated_by: partner_id,
          });
        }
        // Correctly update order with merged document object
        await this.orderRepository.update(
          {
            merged_document: {
              url: mergedUrl,
              mimeType: 'application/pdf',
              size: fileSize,
              created_at: new Date().toISOString(),
              documentIds: [mergedDocument.id], // Assuming document has an `id`
            },
          },
          { where: { partner_order_id } },
        );
      } else {
        throw new InternalServerErrorException(
          'Merged file could not be processed.',
        );
      }
    }

    return {
      message: merge_doc
        ? 'Document uploaded and merged successfully'
        : 'Document uploaded successfully',
      document_id: document.entity_id,
      ...(merge_doc && {
        merged_document_id: mergedDocument.id, // Include merged document ID
      }),
    };
  }

  private async compressFile(
    fileBuffer: Buffer,
    type: string,
    targetSize: number = 512000, // 500KB in bytes
  ): Promise<Buffer> {
    try {
      let quality = 90; // Start with high quality
      let processedBuffer: Buffer = fileBuffer;
      let currentSize = fileBuffer.length;

      // If input is already under 500KB, return it
      if (currentSize <= targetSize) {
        return fileBuffer;
      }

      while (currentSize > targetSize && quality >= 10) {
        if (type === 'jpeg') {
          processedBuffer = await sharp(fileBuffer)
            .jpeg({ quality, mozjpeg: true }) // Use mozjpeg for better quality
            .toBuffer();
        } else if (type === 'png') {
          processedBuffer = await sharp(fileBuffer)
            .png({ compressionLevel: Math.floor(quality / 10), quality })
            .toBuffer();
        } else {
          this.logger.warn(`Unsupported image type for compression: ${type}`);
        }

        currentSize = processedBuffer.length;
        quality -= 5; // Decrease quality incrementally
      }

      // If still over 500KB, throw an error
      if (currentSize > targetSize) {
        this.logger.warn(
          `Unable to compress ${type} to 500KB without significant quality loss`,
        );
        throw new BadRequestException('File size must be ≤ 500KB');
      }

      return processedBuffer;
    } catch (error) {
      this.logger.error('Image compression failed:', error);
    }
  }

  private async addImageToDocument(
    pdfDoc: PDFDocument,
    imageBytes: Buffer,
    pageCountObj: { pageCount: number },
    compressionFileDetails: any,
  ): Promise<void> {
    try {
      // Check if input image is under 1MB
      const maxSize = 1048576; // 1MB in bytes
      if (imageBytes.length > maxSize) {
        this.logger.warn('Image file size exceeds 1MB limit');
        throw new BadRequestException('File size must be ≤ 1MB');
      }

      let pdfImage;
      let compressBuffer;
      const { featureEnabled } = compressionFileDetails;
      const data = new Uint8Array(imageBytes);
      const imageFormat = await this.checkImageFormat(data);

      // Compress to 500KB if feature is enabled
      compressBuffer = featureEnabled
        ? await this.compressFile(imageBytes, imageFormat)
        : imageBytes;

      if (imageFormat === 'jpeg') {
        pdfImage = await pdfDoc.embedJpg(compressBuffer);
      } else if (imageFormat === 'png') {
        pdfImage = await pdfDoc.embedPng(compressBuffer);
      } else {
        this.logger.log('Unsupported image format', imageFormat);
      }

      const newPage = pdfDoc.addPage([pdfImage.width, pdfImage.height]);
      newPage.drawImage(pdfImage, {
        x: 0,
        y: 0,
        width: pdfImage.width,
        height: pdfImage.height,
      });
      pageCountObj.pageCount += 1;
    } catch (error) {
      this.logger.log(`Error in addImageToDocument: ${error.message}`, error);
    }
  }

  private async checkImageFormat(data: Uint8Array): Promise<string> {
    if (data[0] === 0xff && data[1] === 0xd8) return 'jpeg';
    if (data[0] === 0x89 && data[1] === 0x50) return 'png';
    return 'unknown';
  }

  private async addPdfToDocument(
    pdfDoc: PDFDocument,
    fileBuffer: Buffer,
    pageCountObj: { pageCount: number },
  ): Promise<void> {
    try {
      // Check if input PDF is under 1MB
      const maxSize = 1048576; // 1MB in bytes
      if (fileBuffer.length > maxSize) {
        this.logger.log('PDF file size exceeds 1MB limit', maxSize);
      }

      const loadedPdf = await PDFDocument.load(fileBuffer);
      const copiedPages = await pdfDoc.copyPages(
        loadedPdf,
        loadedPdf.getPageIndices(),
      );
      copiedPages.forEach((page) => pdfDoc.addPage(page));
      pageCountObj.pageCount += copiedPages.length;
    } catch (error) {
      this.logger.log(`Error in addPdfToDocument: ${error.message}`, error);
    }
  }

  private async compressToSize(
    pdfBytes: Buffer,
    targetSize: number = 1048576,
  ): Promise<Buffer> {
    try {
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const optimizedBytes = await pdfDoc.save({ useObjectStreams: true });
      if (optimizedBytes.length > targetSize) {
        this.logger.log(
          `PDF compression to ${targetSize} bytes not achieved: ${optimizedBytes.length} bytes`,
        );
      }
      return Buffer.from(optimizedBytes);
    } catch (error) {
      this.logger.log(`PDF compression failed: ${error.message}`, error);
    }
  }

  public async generateCombinedDocument(
    a2formBufferData: Buffer,
    cafFormBufferData: Buffer,
    txnDocumentList: any[],
    compressionFileDetails: any,
  ): Promise<{ pageCount: number; pdfBase64: string }> {
    try {
      const maxSize = 1048576; // 1MB in bytes
      // Validate input PDFs
      if (a2formBufferData.length > maxSize) {
        this.logger.log('A2 form PDF exceeds 1MB limit', maxSize);
      }
      if (cafFormBufferData.length > maxSize) {
        this.logger.log('CAF form PDF exceeds 1MB limit', maxSize);
      }

      const pdfDoc = await PDFDocument.create();
      const pageCountObj = { pageCount: 0 };

      await this.addPdfToDocument(pdfDoc, a2formBufferData, pageCountObj);
      await this.addPdfToDocument(pdfDoc, cafFormBufferData, pageCountObj);

      const filePaths = txnDocumentList.map(
        (obj) => obj?.documentDetail?.generatedFileName,
      );
      this.logger.log(
        `Fetched documents from DB: ${JSON.stringify(filePaths)}`,
      );

      for (const filePath of filePaths) {
        this.logger.log('Processing filePath:', filePath);
        if (!filePath) continue;

        const fileBytes = await getS3ObjectBuffer(
          process.env.AWS_BUCKET || '',
          filePath,
        );

        // Validate file size
        if (fileBytes.length > maxSize) {
          this.logger.log(
            `File ${filePath} exceeds 1MB limit and will be skipped`,
          );
          continue;
        }

        if (filePath.endsWith('.pdf')) {
          this.logger.log(`Processing filePath: ${filePath}`);
          await this.addPdfToDocument(pdfDoc, fileBytes, pageCountObj);
        } else if (
          filePath.endsWith('.jpg') ||
          filePath.endsWith('.jpeg') ||
          filePath.endsWith('.png')
        ) {
          this.logger.log('Adding image to document:', filePath);
          await this.addImageToDocument(
            pdfDoc,
            fileBytes,
            pageCountObj,
            compressionFileDetails,
          );
        } else {
          this.logger.log(`Unsupported file type skipped: ${filePath}`);
          continue;
        }
      }

      // Optimize and compress PDF
      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      const mergedBytes = await this.compressToSize(
        Buffer.from(pdfBytes),
        maxSize,
      );
      // const mergedBytes = await this.compressToSize(pdfBytes, maxSize);
      if (mergedBytes.length > maxSize) {
        this.logger.log(
          `Generated PDF exceeds 1MB: ${mergedBytes.length} bytes`,
        );
      }

      const pdfBase64 = Buffer.from(mergedBytes).toString('base64');
      return {
        pageCount: pageCountObj.pageCount,
        pdfBase64,
      };
    } catch (error) {
      this.logger.log(
        `generateCombinedDocument error: ${error.message}`,
        error,
      );
      throw error;
    }
  }

  async mergeFilesByFolder(
    folderName: string,
    newFileBuffer?: Buffer,
    newFileMimeType?: string,
  ) {
    const prefix = `${folderName}/`;
    const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
    const operationContext = { folderName, prefix };

    try {
      // ----------------------------
      // 1. List Files in S3 Folder
      // ----------------------------
      const listParams = {
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Prefix: prefix,
      };

      this.logger.log('Listing files in S3 folder', operationContext);
      const response = await this.s3.send(new ListObjectsV2Command(listParams));
      const files = response.Contents || [];

      if (!files.length && !newFileBuffer) {
        this.logger.warn('No files found in folder', operationContext);
        throw new BadRequestException(
          `No files found in folder: ${folderName}`,
        );
      }

      // ----------------------------
      // 2. Filter and Validate Files
      // ----------------------------
      const filteredFiles = files.filter(
        (f) =>
          f?.Key &&
          !f.Key.includes('merge_document_') &&
          !f.Key.startsWith(`${prefix}vkyc_documents/`),
      );

      this.logger.log('Filtered files for merging', {
        ...operationContext,
        fileCount: filteredFiles.length,
        fileNames: filteredFiles.map((f) => f.Key),
      });

      // ----------------------------
      // 3. Create Merged PDF Document
      // ----------------------------
      const mergedPdf = await PDFDocument.create();
      let totalPages = 0;

      // ----------------------------
      // 4. Process Existing Files
      // ----------------------------
      for (const file of filteredFiles) {
        try {
          if (!file?.Key) continue;

          this.logger.debug(`Processing file: ${file.Key}`, operationContext);

          // Get signed URL for the file
          const signedUrl = await getSignedUrl(
            this.s3,
            new GetObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: file.Key,
            }),
            { expiresIn: 7 * 24 * 60 * 60 }, // 7 days
          );

          // Download file content
          const response = await axios.get(signedUrl, {
            responseType: 'arraybuffer',
            headers: { 'User-Agent': 'Mozilla/5.0' },
            maxContentLength: MAX_SIZE_BYTES,
            timeout: 30000, // 30 seconds timeout
          });

          const fileData = Buffer.from(response.data);

          // Validate file size
          if (fileData.length > MAX_SIZE_BYTES) {
            this.logger.warn('File exceeds size limit', {
              ...operationContext,
              fileKey: file.Key,
              size: fileData.length,
            });
            continue;
          }

          // Process PDF files
          if (file.Key.endsWith('.pdf')) {
            try {
              const subPdf = await PDFDocument.load(fileData);
              const pageIndices = subPdf.getPageIndices();
              const copiedPages = await mergedPdf.copyPages(
                subPdf,
                pageIndices,
              );
              copiedPages.forEach((page) => mergedPdf.addPage(page));
              totalPages += pageIndices.length;
            } catch (pdfError) {
              this.logger.error('Failed to process PDF file', {
                ...operationContext,
                fileKey: file.Key,
                error: pdfError.message,
              });
              continue;
            }
          }
          // Process image files
          else if (file.Key.match(/\.(jpeg|jpg|png)$/i)) {
            try {
              const imagePdf = await PDFDocument.create();
              let image;

              if (file.Key.endsWith('.png')) {
                image = await imagePdf.embedPng(fileData);
              } else {
                image = await imagePdf.embedJpg(fileData);
              }

              const page = imagePdf.addPage([image.width, image.height]);
              page.drawImage(image);

              const copiedPages = await mergedPdf.copyPages(
                imagePdf,
                imagePdf.getPageIndices(),
              );
              copiedPages.forEach((p) => mergedPdf.addPage(p));
              totalPages++;
            } catch (imageError) {
              this.logger.error('Failed to process image file', {
                ...operationContext,
                fileKey: file.Key,
                error: imageError.message,
              });
              continue;
            }
          }
        } catch (fileError) {
          this.logger.error('Error processing file', {
            ...operationContext,
            fileKey: file?.Key,
            error: fileError.message,
          });
          continue;
        }
      }

      // ----------------------------
      // 5. Process New File (if provided)
      // ----------------------------
      if (newFileBuffer && newFileMimeType) {
        try {
          if (newFileMimeType === 'application/pdf') {
            const subPdf = await PDFDocument.load(newFileBuffer);
            const pageIndices = subPdf.getPageIndices();
            const copiedPages = await mergedPdf.copyPages(subPdf, pageIndices);
            copiedPages.forEach((page) => mergedPdf.addPage(page));
            totalPages += pageIndices.length;
          } else if (newFileMimeType.match(/^image\/(png|jpeg|jpg)$/)) {
            const imagePdf = await PDFDocument.create();
            let image;

            if (newFileMimeType === 'image/png') {
              image = await imagePdf.embedPng(newFileBuffer);
            } else {
              image = await imagePdf.embedJpg(newFileBuffer);
            }

            const page = imagePdf.addPage([image.width, image.height]);
            page.drawImage(image);

            const copiedPages = await mergedPdf.copyPages(
              imagePdf,
              imagePdf.getPageIndices(),
            );
            copiedPages.forEach((p) => mergedPdf.addPage(p));
            totalPages++;
          }
        } catch (newFileError) {
          this.logger.error('Failed to process new file', {
            ...operationContext,
            mimeType: newFileMimeType,
            error: newFileError.message,
          });
          throw new BadRequestException('Invalid file format provided');
        }
      }

      // ----------------------------
      // 6. Validate Merged Document
      // ----------------------------
      if (totalPages === 0) {
        this.logger.error(
          'No valid pages in merged document',
          operationContext,
        );
        throw new BadRequestException(
          `No valid files to merge in folder: ${folderName}`,
        );
      }

      // ----------------------------
      // 7. Save and Upload Merged PDF
      // ----------------------------
      let mergedBytes;
      try {
        mergedBytes = await mergedPdf.save();
        mergedBytes = Buffer.from(mergedBytes);
      } catch (saveError) {
        this.logger.error('Failed to save merged PDF', {
          ...operationContext,
          error: saveError.message,
        });
        throw new InternalServerErrorException(
          'Failed to generate merged document',
        );
      }

      const mergedKey = `${prefix}merge_document_${folderName}.pdf`;

      try {
        await this.s3.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: mergedKey,
            Body: mergedBytes,
            ContentType: 'application/pdf',
          }),
        );
      } catch (uploadError) {
        this.logger.error('Failed to upload merged PDF to S3', {
          ...operationContext,
          error: uploadError.message,
        });
        throw new InternalServerErrorException(
          'Failed to upload merged document',
        );
      }

      // ----------------------------
      // 8. Return Result
      // ----------------------------
      const mergedPublicUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${mergedKey}`;
      const maskedUrl = `${process.env.API_BASE_URL}/api/v1/documents/esign/${mergedKey}`;

      return {
        files: [
          {
            buffer: mergedBytes,
            url: maskedUrl,
            s3Key: mergedKey,
            pageCount: totalPages,
          },
        ],
      };
    } catch (error) {
      this.logger.error('Failed to merge files', {
        ...operationContext,
        error: error.message,
        stack: error.stack,
      });

      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to merge documents');
    }
  }

  async mergeDocumentByOrderId(partner_id: string, partner_order_id: string) {
    this.logger.log(`Merging documents for order ID: ${partner_order_id}`);
    const order = await this.orderRepository.findOne({
      where: { partner_order_id },
    });
    if (!order) {
      throw new BadRequestException(`Order ID ${partner_order_id} not found`);
    }

    let mergedDocument: any = null;

    let mergedUrl: string | null = null;

    this.logger.log('Merging documents...');

    const mergeResult = await this.mergeFilesByFolder(partner_order_id);
    if (mergeResult.files && mergeResult.files.length > 0) {
      const mergedFile = mergeResult.files[0];
      mergedUrl = mergedFile.url;

      // Get file size from buffer
      const fileSize = mergedFile.buffer.length;
      // Check if an existing merged document exists
      const existingMergedDocument = await this.documentRepository.findOne({
        where: {
          entity_id: order.id,
          document_name: `merged_${partner_order_id}.pdf`,
        },
      });

      // If exists, update it; otherwise, create a new one
      if (existingMergedDocument) {
        await this.documentRepository.update(
          {
            document_url: {
              url: mergedUrl,
              mimeType: 'application/pdf',
              size: fileSize,
              uploadedAt: new Date().toISOString(),
            },
            is_uploaded: true,
            created_by: partner_id,
            updated_by: partner_id,
          },
          { where: { id: existingMergedDocument.id } },
        );

        mergedDocument = existingMergedDocument; // Use the existing document reference
        this.logger.log('Existing merged document updated:', mergedDocument);
      } else {
        // Create new merged document
        mergedDocument = await this.documentRepository.create({
          entity_id: order.id,
          entity_type: 'customer',
          purpose_id: null,
          document_type_id: null, // Assuming no specific type for merged documents
          document_name: `merged_${partner_order_id}.pdf`,
          document_url: {
            url: mergedUrl,
            mimeType: 'application/pdf',
            size: fileSize,
            uploadedAt: new Date().toISOString(),
          },
          is_uploaded: true,
          created_by: partner_id,
          updated_by: partner_id,
        });
      }
      // Correctly update order with merged document object
      await this.orderRepository.update(
        {
          merged_document: {
            url: mergedUrl,
            mimeType: 'application/pdf',
            size: fileSize,
            created_at: new Date().toISOString(),
            documentIds: [mergedDocument.id], // Assuming document has an `id`
          },
        },
        { where: { partner_order_id } },
      );
    } else {
      throw new InternalServerErrorException(
        'Merged file could not be processed.',
      );
    }

    return {
      message: 'Document  merged successfully',
    };
  }

  async isValidBase64(str: string): Promise<boolean> {
    if (!str || str.length % 4 !== 0) {
      return false;
    }

    // quick character check
    const notBase64 = /[^A-Za-z0-9+/=]/;
    if (notBase64.test(str)) {
      return false;
    }

    try {
      // try decoding
      Buffer.from(str, 'base64').toString('utf-8');
      return true;
    } catch {
      return false;
    }
  }

  async uploadFileToS3(file: Express.Multer.File): Promise<any> {
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/pdf',
    ];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, JPG, PNG ,pdf  are allowed.');
    }

    // Optional: Max size check (10MB)
    const MAX_SIZE_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      throw new BadRequestException(
        `File size must be ≤ ${MAX_SIZE_BYTES / (1024 * 1024)}MB`,
      );
    }

    const timestamp = Date.now();
    const fileExtension = file.originalname.split('.').pop();

    const fileNameWithoutExt = file.originalname.replace(/\.[^/.]+$/, '');
    const sanitizedFileName = fileNameWithoutExt.replace(/\s+/g, '_');

    const s3Key = `remittance/${sanitizedFileName}_${timestamp}.${fileExtension}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: s3Key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    let url = await this.generatePresignedUrl(
      process.env.AWS_S3_BUCKET_NAME,
      s3Key,
      3600,
    );

    return { s3Key, url };
  }

  async generatePresignedUrl(bucketName, s3Key, expiresIn = 3600) {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
    });

    const url = await getSignedUrl(this.s3, command, { expiresIn });
    return url;
  }
}
