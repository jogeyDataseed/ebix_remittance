import { Inject, Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '../../../shared/services/logger/logger.service'; // Adjust path as needed

import * as opentracing from 'opentracing';
import axios, { AxiosError } from 'axios';
import { PdfService } from '../document-consolidate/document-consolidate.service';
import { OrdersService } from '../order/order.service';
import { Order } from '../../../database/models/order.model';
import { ESign } from '../../../database/models/esign.model';
import { Op, Sequelize } from 'sequelize';

import { v4 as uuidv4 } from 'uuid';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  ObjectCannedACL,
} from '@aws-sdk/client-s3';
// Define interfaces for the API response structure

interface EkycApiResponse {
  action: string;
  completed_at: string;
  // created_at: string;
  group_id: string;
  request_id: string;
  status: 'completed' | 'failed';
  task_id: string;
  type: string;
  result?: {
    source_output: {
      esign_details: Array<{
        esign_expiry: string | null;
        esign_url: string | null;
        esigner_email: string | null;
        esigner_name: string | null;
        esigner_phone: string | null;
        url_status: boolean;
      }>;
      esign_doc_id: string;
      esigner_details: any | null;
      status: 'Success' | string;
    };
  };
  error?: string; // Present in error responses
  message?: string; // Present in error responses
}

@Injectable()
export class EkycService {
  private readonly REQUEST_API_URL = process.env.REQUEST_API_URL;
  private readonly REQUEST_TASK_API_URL = process.env.REQUEST_TASK_API_URL;
  private readonly RETRIEVE_API_URL = process.env.RETRIEVE_API_URL;
  private readonly API_KEY = process.env.API_KEY;
  private readonly ACCOUNT_ID = process.env.ACCOUNT_ID;
  private readonly PROFILE_ID = process.env.E_ESIGN_PROFILE_ID; // Add this
  private readonly s3: S3Client;

  constructor(
    @Inject('ORDER_REPOSITORY')
    private readonly orderRepository: typeof Order,
    @Inject('E_SIGN_REPOSITORY')
    private readonly esignRepository: typeof ESign,
    private readonly pdfService: PdfService,
    private readonly orderService: OrdersService,
    private readonly logger: LoggerService,
  ) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  async getMergedPdfBase64(
    orderId: string,
  ): Promise<{ base64: string; signedUrl: string }> {
    this.logger.info(`Processing e-KYC request for order: ${orderId}`);

    try {
      const fileList = await this.pdfService.listFilesByFolder(orderId);
      const files =
        fileList.files?.filter((file) => file.name.endsWith('.pdf')) || [];

      if (files.length === 0) {
        throw new HttpException(
          `No valid PDFs found in folder: ${orderId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Fetch only the merged document
      const mergedFile = files.find((file) =>
        file.name.startsWith('merge_document_'),
      );

      if (!mergedFile) {
        throw new HttpException(
          `No merged document found for order: ${orderId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.info(`Found merged document: ${mergedFile.name}`);
      this.logger.info(`Signed URL: ${mergedFile.signed_url}`);

      const response = await axios.get(mergedFile.signed_url, {
        responseType: 'arraybuffer',
      });

      const pdfBuffer = Buffer.from(response.data);

      return {
        base64: pdfBuffer.toString('base64'), // Base64 encoding
        signedUrl: mergedFile.signed_url, // Include signed URL
      };
    } catch (error) {
      this.logger.error(
        `Failed to process PDFs: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        {
          success: false,
          message: error.message,
          details: `Failed to process PDFs for order: ${orderId}`,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getMergedPdfBase64W(orderId: string): Promise<string> {
    this.logger.info(`Processing e-KYC request for order: ${orderId}`);

    try {
      const fileList = await this.pdfService.listFilesByFolder(orderId);
      const files =
        fileList.files?.filter((file) => file.name.endsWith('.pdf')) || [];

      if (files.length === 0) {
        throw new HttpException(
          `No valid PDFs found in folder: ${orderId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      // Fetch only the merged document
      const mergedFile = files.find((file) => file.name.startsWith('merge_'));

      if (!mergedFile) {
        throw new HttpException(
          `No merged document found for order: ${orderId}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.info(`Found merged document: ${mergedFile.name}`);
      this.logger.info(`Found merged document: ${mergedFile.signed_url}`);

      const response = await axios.get(mergedFile.signed_url, {
        responseType: 'arraybuffer',
      });

      const pdfBuffer = Buffer.from(response.data);
      return pdfBuffer.toString('base64'); // Ensure this is the only encoding step
    } catch (error) {
      this.logger.error(
        `Failed to process PDFs: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        {
          success: false,
          message: error.message,
          details: `Failed to process PDFs for order: ${orderId}`,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async sendEkycRequest(partner_id: string, orderId: string): Promise<any> {
    this.logger.info(`Processing e-KYC request for order: ${orderId}`);

    let orderDetails: any;

    try {
      const span = opentracing.globalTracer().startSpan('fetch-order-details');

      orderDetails = await this.orderService.findOne(span, orderId);

      span.finish();

      if (!orderDetails) {
        throw new HttpException(
          `Order not found: ${orderId}`,
          HttpStatus.NOT_FOUND,
        );
      }
      // ✅ **Check if e-Sign is required** ✅
      if (!orderDetails.dataValues.is_esign_required) {
        this.logger.info('Event: e-Sign not required, skipping request', {
          orderId,
        });
        return {
          success: false,
          message: 'e-Sign is not required for this order.',
        };
      }

      this.logger.info(`Fetched order details successfully for ${orderId}`);
    } catch (error) {
      this.logger.error(
        `Error fetching order details: ${error.message}`,
        error.stack,
      );

      throw new HttpException(
        {
          success: false,
          message: error.message,
          details: 'Failed to fetch order details',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const { base64: mergedPdfBase64, signedUrl } =
      await this.getMergedPdfBase64(orderId);
    // **Prepare Request Payload**
    const requestData = {
      task_id: orderDetails.dataValues.partner_order_id,
      group_id: orderDetails.dataValues.partner_id,
      order_id: orderId,
      data: {
        flow_type: 'PDF',
        user_key: process.env.E_ESIGN_USER_KEY,
        verify_aadhaar_details: false,
        esign_file_details: {
          esign_profile_id: this.PROFILE_ID,
          file_name: `${orderDetails.dataValues.partner_order_id}`,
          esign_file: mergedPdfBase64,
          esign_fields: {
            esign_fields: orderDetails.dataValues.esign_fields || {},
          },
          esign_additional_files:
            orderDetails.dataValues.esign_additional_files || [],
          esign_allow_fill: orderDetails.dataValues.esign_allow_fill || false,
        },
        esign_stamp_details: {
          esign_stamp_series: '',
          esign_series_group: '',
          esign_stamp_value: '',
        },
        esign_invitees: [
          {
            esigner_name: orderDetails.dataValues.customer_name,
            esigner_email: orderDetails.dataValues.customer_email,
            esigner_phone: orderDetails.dataValues.customer_phone,
            aadhaar_esign_verification: {
              aadhaar_pincode: '',
              aadhaar_yob: '',
              aadhaar_gender: '',
            },
          },
        ],
      },
    };

    const logData = {
      ...requestData,
    };

    // **Step 1: Make e-KYC request first**
    let responseData: any;
    try {
      const response = await axios.post(this.REQUEST_API_URL, requestData, {
        headers: {
          'api-key': this.API_KEY,
          'account-id': this.ACCOUNT_ID,
          'Content-Type': 'application/json',
        },
      });
      responseData = response.data;
      this.logger.info(`e-KYC API request completed for order: ${orderId}`);
    } catch (error) {
      this.logger.error(
        `e-KYC API Error: ${
          error.response ? JSON.stringify(error.response.data) : error.message
        }`,
      );

      let errorMessage = error.message;
      let errorDetails = null;
      let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;

      if (error.response) {
        const { status, data } = error.response;
        errorMessage = data.message || 'e-KYC request failed';
        errorDetails = data;
        httpStatus = status || HttpStatus.INTERNAL_SERVER_ERROR;
      } else {
        errorMessage = 'Network error: Unable to reach e-KYC service';
        errorDetails = error.message;
        httpStatus = HttpStatus.SERVICE_UNAVAILABLE;
      }

      this.logger.error('Failure Response:', error);

      const previousAttempts = await ESign.count({
        where: { partner_order_id: orderId },
      });
      const attemptNumber = previousAttempts + 1;

      // In sendEkycRequest method, inside the ESign.create call
      await ESign.create({
        partner_order_id: orderId,
        attempt_number: attemptNumber,
        task_id: requestData.task_id,
        group_id: requestData.group_id,
        esign_file_details: requestData.data.esign_file_details,
        esign_stamp_details: requestData.data.esign_stamp_details,
        esign_invitees: requestData.data.esign_invitees,
        status:
          responseData.status === 'completed' &&
          responseData.result?.source_output?.status === 'Success'
            ? 'completed'
            : 'failed',
        esign_details: responseData.result?.source_output || responseData,
        esign_doc_id: responseData.result?.source_output?.esign_doc_id || null, // ✅ Corrected line
        request_id: responseData.request_id || null,
        completed_at: responseData.status === 'completed' ? new Date() : null,
        esign_expiry: responseData.result?.source_output?.expiry || null,
        active:
          responseData.status === 'completed' &&
          responseData.result?.source_output?.status === 'Success',
        expired: false,
        rejected: false,
        created_by: partner_id, //partner_id primary key
        updated_by: partner_id, //partner_id primary key
      });

      throw new HttpException(
        { success: false, message: errorMessage, details: errorDetails },
        httpStatus,
      );
    }

    // **Step 2: Calculate the attempt number**
    const previousAttempts = await ESign.count({
      where: { partner_order_id: orderId },
    });
    const attemptNumber = previousAttempts + 1;

    // **Step 3: Store both request and response data in ESign**

    let esignRecord: ESign;
    try {
      esignRecord = await ESign.create({
        order_id: orderDetails.dataValues.id, // Use Order table's primary key (UUID)
        partner_order_id: orderId, // This is BMFORDERID001
        attempt_number: attemptNumber,
        task_id: requestData.task_id,
        group_id: requestData.group_id,
        esign_file_details: {
          ...requestData.data.esign_file_details,
          esign_file: signedUrl,
        },
        esign_stamp_details: requestData.data.esign_stamp_details,
        esign_invitees: requestData.data.esign_invitees,
        status:
          responseData.status === 'completed' &&
          responseData.result?.source_output?.status === 'Success'
            ? 'completed'
            : 'failed',
        esign_details: responseData.result?.source_output || responseData,
        esign_doc_id:
          responseData.result?.source_output?.esign_doc_id ||
          responseData.esign_doc_id ||
          null,
        request_id: responseData.request_id || null,
        completed_at: responseData.status === 'completed' ? new Date() : null,
        esign_expiry: responseData.result?.source_output?.expiry || null,
        active:
          responseData.status === 'completed' &&
          responseData.result?.source_output?.status === 'Success',
        expired: false,
        rejected: false,
        created_by: partner_id, //partner_id primary key
        updated_by: partner_id, //partner_id primary key
      });
    } catch (error) {
      this.logger.error(
        `Failed to save e-KYC request and response data: ${error.message}`,
        error.stack,
      );

      throw new HttpException(
        {
          success: false,
          message: error.message,
          details: 'Failed to save e-KYC request and response data',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    // **Step 4: Extract and update e-sign details in order**
    const esignDetails =
      responseData.result?.source_output?.esign_details || [];
    const validEsign = esignDetails.find(
      (esign: { url_status: boolean }) => esign.url_status === true,
    );

    if (validEsign) {
      const span = opentracing
        .globalTracer()
        .startSpan('update-order-controller');
      const childSpan = span
        .tracer()
        .startSpan('update-e-sign', { childOf: span });

      try {
        await this.orderService.updateOrder(childSpan, orderId, {
          e_sign_status: 'pending',
          e_sign_link: validEsign.esign_url,
          e_sign_link_status: 'active',
          e_sign_link_expires: validEsign.esign_expiry
            ? new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString()
            : null,
          e_sign_link_doc_id: responseData.result?.source_output?.esign_doc_id,
          e_sign_link_request_id: responseData?.request_id,
        });

        this.logger.info(`updated order ${orderId} with e-sign details`);
      } catch (error) {
        childSpan.log({ event: 'error', message: error.message });
        this.logger.error(
          `Failed to update order ${orderId} with e-sign details: ${error.message}`,
          error.stack,
        );
        throw new HttpException(
          {
            success: false,
            message: error.message,
            details: 'Failed to update order with e-sign details',
          },
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      } finally {
        childSpan.finish();
      }
    }

    // **Step 5: Return response based on API result**
    if (
      responseData.status === 'completed' &&
      responseData.result?.source_output?.status === 'Success'
    ) {
      return {
        success: true,
        data: responseData,
        message: 'e-KYC document generation completed successfully',
      };
    } else {
      this.logger.info(
        `e-KYC request completed with unexpected status for order: ${orderId}`,
        responseData,
      );
      throw new HttpException(
        {
          success: false,
          message: responseData,
          details: 'Unexpected e-KYC response',
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async getTaskDetails(token: string, requestId: string) {
    try {
      if (!requestId) {
        throw new HttpException(
          'request_id is required',
          HttpStatus.BAD_REQUEST,
        );
      }

      const response = await axios.get(
        `${this.REQUEST_TASK_API_URL}?request_id=${requestId}`,
        {
          headers: {
            'api-key': this.API_KEY,
            'account-id': this.ACCOUNT_ID,
            'Content-Type': 'application/json',
            'X-API-Key': token,
          },
        },
      );

      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data || 'Failed to retrieve task details',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async handleEkycRetrieveWebhook(document_id: string): Promise<any> {
    const token = process.env.API_KEY; // Fetch from .env
    if (!token || typeof token !== 'string') {
      throw new HttpException(
        'Invalid or missing API key in configuration',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!document_id) {
      throw new HttpException(
        'Missing required field: document_id',
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.info(
      `Processing e-KYC retrieve webhook for partner_order_id: ${document_id}`,
    );

    // Find Order with ESign records included by partner_order_id
    const orderData = await this.orderRepository.findOne({
      where: { e_sign_link_doc_id: document_id },
      include: [
        {
          model: this.esignRepository, // Assuming this is ESign model
          as: 'esigns',
        },
      ],
    });

    if (!orderData) {
      this.logger.error(`No order found for partner_order_id: ${document_id}`);
      throw new HttpException('Order not found', HttpStatus.NOT_FOUND);
    }

    const group_id = orderData?.dataValues?.partner_id;

    if (!group_id) {
      this.logger.error(
        `No partner_id (group_id) found for partner_order_id: ${group_id}`,
      );
      throw new HttpException(
        'group_id not available in order',
        HttpStatus.BAD_REQUEST,
      );
    }

    const task_id = orderData.dataValues?.partner_order_id;

    // Get all ESign records related to this order
    const esignRecords = orderData.dataValues?.esigns || [];
    if (!esignRecords.length) {
      throw new HttpException('No ESign records found', HttpStatus.NOT_FOUND);
    }

    // Use esign_doc_id from the order only to prepare the request
    const esign_doc_id_from_order = orderData.dataValues?.e_sign_link_doc_id;
    if (!esign_doc_id_from_order) {
      this.logger.error(
        `No esign_doc_id found in order for partner_order_id: ${task_id}`,
      );
      throw new HttpException(
        'esign_doc_id not available in order',
        HttpStatus.BAD_REQUEST,
      );
    }

    const requestData = {
      task_id,
      group_id,
      data: {
        user_key: process.env.E_ESIGN_USER_KEY,
        esign_doc_id: esign_doc_id_from_order,
      },
    };

    // Call external eKYC retrieval
    const responseData = await this.retrieveEkycData(requestData);

    // Extract esign_doc_id from the response (authoritative source)
    const esign_doc_id =
      responseData.result?.source_output?.esign_doc_id ||
      responseData.esign_doc_id ||
      null;

    if (!esign_doc_id) {
      this.logger.error(
        `esign_doc_id missing in response data for task_id: ${task_id}`,
      );
      throw new HttpException(
        'esign_doc_id missing in response',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Find the matching ESign record by partner_order_id and esign_doc_id from response
    const esignRecord = await this.esignRepository.findOne({
      where: {
        esign_doc_id: document_id,
        [Op.or]: [
          { esign_doc_id },
          Sequelize.where(
            Sequelize.literal("esign_details->>'esign_doc_id'"),
            Op.eq,
            esign_doc_id,
          ),
        ],
      },
    });

    if (!esignRecord) {
      this.logger.error(
        `No ESign record found for task_id: ${task_id} and esign_doc_id: ${esign_doc_id}`,
      );
      throw new HttpException('ESign record not found', HttpStatus.NOT_FOUND);
    }

    // Process file_details and upload to S3
    const fileDetails = responseData.result?.source_output?.file_details || {};
    const { audit_file, esign_file } = fileDetails;
    const folder = `${task_id}/ekyc`; // S3 folder structure

    const uploadedFiles = {
      audit_file: null,
      esign_files: [],
    };

    // Helper function to download, decode base64, and upload to S3
    const downloadAndUpload = async (
      url: string,
      fileName: string,
    ): Promise<string | null> => {
      if (!url || typeof url !== 'string') return null;
      try {
        const urlObj = new URL(url);
        const expires = urlObj.searchParams.get('Expires');
        const expirationTimestamp = expires
          ? parseInt(expires, 10) * 1000
          : null;
        if (expirationTimestamp && expirationTimestamp < Date.now()) {
          this.logger.error(`URL expired for ${url}`);
          return null;
        }

        // Download the .txt file containing base64 data
        const response = await axios.get(url, { responseType: 'text' });
        const base64Data = response.data; // Base64 string from .txt file
        return await this.uploadToS3(
          base64Data,
          'application/pdf',
          folder,
          fileName,
        );
      } catch (error) {
        this.logger.error(`Failed to process URL ${url}: ${error.message}`);
        return null;
      }
    };

    // Upload audit_file
    if (audit_file) {
      uploadedFiles.audit_file = await downloadAndUpload(
        audit_file,
        `audit_${task_id}.pdf`,
      );
    }

    // Upload esign_file(s)
    if (esign_file && Array.isArray(esign_file)) {
      uploadedFiles.esign_files = await Promise.all(
        esign_file.map(
          async (url, index) =>
            await downloadAndUpload(url, `esign_file_${task_id}_${index}.pdf`),
        ),
      );
    }

    // Log file_details before update
    console.log(
      JSON.stringify(
        {
          file_details: {
            audit_file: uploadedFiles.audit_file || audit_file,
            esign_file: uploadedFiles.esign_files.length
              ? uploadedFiles.esign_files
              : esign_file,
          },
        },
        null,
        2,
      ),
    );

    const { source_output } = responseData.result;
    const requestDetail = source_output.request_details[0];

    const completedAt = responseData.completed_at
      ? new Date(responseData.completed_at)
      : null;

    // Parse expiry date if present
    let esignExpiry = esignRecord.esign_expiry;
    if (requestDetail.expiry_date) {
      const rawExpiry = requestDetail.expiry_date; // e.g. "24-03-2025 23:59:59"
      const [day, month, year, hours, minutes, seconds] =
        rawExpiry.split(/[-\s:]/);
      const formattedExpiry = `${year}-${month}-${day}T${hours || '00'}:${
        minutes || '00'
      }:${seconds || '00'}Z`;
      esignExpiry = new Date(formattedExpiry);
    }

    if (completedAt && isNaN(completedAt.getTime())) {
      this.logger.error(
        `Invalid completed_at value: ${responseData.completed_at}`,
      );
      throw new HttpException(
        'Invalid completed_at timestamp',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (esignExpiry && isNaN(esignExpiry.getTime())) {
      this.logger.error(
        `Invalid esign_expiry value: ${requestDetail.expiry_date}`,
      );
      throw new HttpException(
        'Invalid esign_expiry timestamp',
        HttpStatus.BAD_REQUEST,
      );
    }

    const { is_active, is_signed, is_expired, is_rejected } = requestDetail;
    const remoteStatus = responseData.status?.toLowerCase();

    this.logger.info(
      `Webhook flags — is_active: ${is_active}, is_signed: ${is_signed}, is_expired: ${is_expired}, is_rejected: ${is_rejected}, status: ${remoteStatus}`,
    );

    let eSignStatus: string;

    if (
      remoteStatus === 'completed' &&
      // is_active &&
      is_signed &&
      // !is_expired &&
      !is_rejected
    ) {
      eSignStatus = 'completed';
    } else if (is_rejected || (is_active && is_expired)) {
      eSignStatus = 'rejected';
    } else if (is_expired) {
      eSignStatus = 'expired';
    } else if (is_active && !is_signed && !is_expired && !is_rejected) {
      eSignStatus = 'pending';
    } else {
      eSignStatus = 'pending';
    }

    // Log file_details before update
    console.log(
      JSON.stringify(
        {
          file_details: {
            ...source_output.file_details,
            audit_file: uploadedFiles.audit_file || audit_file,
            esign_file: uploadedFiles.esign_files.length
              ? uploadedFiles.esign_files
              : esign_file,
          },
        },
        null,
        2,
      ),
    );
    await esignRecord.update({
      status: responseData.status,
      request_id: responseData.request_id,
      active: is_active,
      expired: is_expired,
      rejected: is_rejected,
      is_signed,
      esign_url: requestDetail.esign_url,
      esigner_email: requestDetail.esigner_email,
      esigner_phone: requestDetail.esigner_phone,
      esign_type: requestDetail.esign_type,
      esign_folder: source_output.esign_folder,
      esign_irn: source_output.esign_irn,
      esigners: source_output.esigners,
      file_details: source_output.file_details,
      request_details: source_output.request_details,
      esign_details: {
        ...esignRecord.esign_details,
        status: source_output.status,
      },
      esign_expiry: esignExpiry,
    });

    const orderUpdateData: any = {
      e_sign_status: eSignStatus,
    };
    console.log('orderUpdateData', orderUpdateData);
    if (eSignStatus === 'completed') {
      orderUpdateData.e_sign_customer_completion_date = new Date();
    }

    await orderData.update(orderUpdateData);

    this.logger.info(
      `Updated Order record for task_id: ${task_id}, e_sign_status: ${eSignStatus}`,
    );
    this.logger.info(
      `Updated ESign record for task_id: ${task_id}, esign_doc_id: ${esign_doc_id}`,
    );

    return {
      success: true,
      message: 'Webhook processed successfully',
      data: responseData,
    };
  }

  async retrieveEkycData(requestData: any) {
    try {
      const response = await axios.post(this.RETRIEVE_API_URL, requestData, {
        headers: {
          'api-key': this.API_KEY,
          'account-id': this.ACCOUNT_ID,
          'Content-Type': 'application/json',
        },
      });

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to retrieve e-KYC data: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        error.response?.data || 'Failed to retrieve e-KYC data',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async convertUrlsToBase64(urls: string[]): Promise<any> {
    const results: { url: string; base64: string; mimeType: any }[] = [];
    const errors: { url: string; error: string }[] = [];

    await Promise.all(
      urls.map(async (url) => {
        try {
          const response = await axios.get(url, {
            responseType: 'arraybuffer',
          });
          const buffer = Buffer.from(response.data);
          const base64 = buffer.toString('base64');

          results.push({
            url,
            base64,
            mimeType:
              response.headers['content-type'] || 'application/octet-stream',
          });
          this.logger.info(`Converted ${url} to Base64 successfully`);
        } catch (error) {
          const errorMessage = error.message || 'Unknown error';
          errors.push({ url, error: `Failed to process URL: ${errorMessage}` });
          this.logger.error(
            `Error converting ${url}: ${errorMessage}`,
            error.stack,
          );
        }
      }),
    );

    if (errors.length === urls.length) {
      throw new HttpException(
        {
          success: false,
          message: errors,
          details: 'All URL conversions failed',
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      success: true,
      message: 'URLs processed successfully',
      data: results,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  async sendEkycRequestBase64(token: string, requestData: any): Promise<any> {
    if (!token || typeof token !== 'string') {
      throw new HttpException(
        'Invalid or missing X-API-Key token',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!requestData || typeof requestData !== 'object') {
      throw new HttpException(
        'Request data must be a valid JSON object',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!requestData.data?.esign_file_details?.esign_file) {
      throw new HttpException(
        'Missing required esign_file in request data',
        HttpStatus.BAD_REQUEST,
      );
    }

    let esignFile = requestData.data.esign_file_details.esign_file;

    // Handle esign_file based on its type
    if (typeof esignFile === 'string') {
      if (esignFile.startsWith('http')) {
        const conversionResult = await this.convertUrlsToBase64([esignFile]);

        if (!conversionResult.success || conversionResult.data.length === 0) {
          throw new HttpException(
            {
              success: false,
              message: conversionResult.errors,
              details: 'Failed to convert URL to Base64',
            },
            HttpStatus.BAD_REQUEST,
          );
        }

        esignFile = conversionResult.data[0].base64;
        this.logger.info('URL converted to Base64 successfully');
      } else {
        const trimmedEsignFile = esignFile.trim();

        // Check if it looks like a valid Base64-encoded PDF (starts with PDF magic number "JVBERi0x")
        if (!trimmedEsignFile.startsWith('JVBERi0x')) {
          try {
            // Attempt to decode and re-encode to verify Base64 validity
            const decoded = Buffer.from(trimmedEsignFile, 'base64');
            const reEncoded = decoded.toString('base64');
            if (reEncoded !== trimmedEsignFile) {
              throw new Error('Invalid Base64 format');
            }
          } catch (error) {
            throw new HttpException(
              {
                success: false,
                message: error.message,
                details: 'Invalid Base64 string provided for esign_file',
              },
              HttpStatus.BAD_REQUEST,
            );
          }
        }
        esignFile = trimmedEsignFile; // Use as-is if valid
        this.logger.info('Base64 string validated successfully');
      }
    } else {
      throw new HttpException(
        'esign_file must be a string (URL or Base64)',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Update requestData with the processed esignFile
    requestData.data.esign_file_details.esign_file = esignFile;

    try {
      const response = await axios.post(this.REQUEST_API_URL, requestData, {
        headers: {
          'api-key': this.API_KEY,
          'account-id': this.ACCOUNT_ID,
          'Content-Type': 'application/json',
          'X-API-Key': token,
        },
      });

      const responseData = response.data as EkycApiResponse;
      if (
        responseData.status === 'completed' &&
        responseData.result?.source_output?.status === 'Success'
      ) {
        this.logger.info(`e-KYC request succeeded: ${responseData.request_id}`);
        return {
          success: true,
          data: responseData,
          message: 'e-KYC document generation completed successfully',
        };
      } else {
        throw new Error('Unexpected response status');
      }
    } catch (error) {
      const axiosError = error as AxiosError;
      this.logger.error(`Error in sendEkycRequest: ${axiosError.message}`);

      if (axiosError.response) {
        const { status, data } = axiosError.response;
        const apiResponse = data as EkycApiResponse;
        const apiMessage = apiResponse.message || 'Unknown error';
        let errorMessage = 'Failed to generate e-KYC document';

        if (status === HttpStatus.BAD_REQUEST) {
          if (apiMessage.includes('Base64')) {
            errorMessage = 'Invalid Base64 PDF data provided';
          } else if (apiMessage.includes('Malformed Request')) {
            errorMessage =
              'Malformed request: Check JSON structure or required fields';
          } else {
            errorMessage = apiMessage;
          }
        } else if (status === HttpStatus.UNAUTHORIZED) {
          errorMessage = 'Invalid or expired X-API-Key token';
        } else if (status === HttpStatus.FORBIDDEN) {
          errorMessage = 'Access denied: Check API key or account permissions';
        } else if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
          errorMessage = 'e-KYC service encountered an internal error';
        }

        throw new HttpException(
          {
            success: false,
            message: apiResponse,
            details: errorMessage,
            request_id: apiResponse.request_id,
          },
          status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      throw new HttpException(
        {
          success: false,
          message: axiosError.message,
          details: axiosError.request
            ? 'Network error: Unable to reach e-KYC service'
            : 'An unexpected error occurred',
        },
        axiosError.request
          ? HttpStatus.SERVICE_UNAVAILABLE
          : HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async uploadToS3(
    base64Data: string,
    fileType: string,
    folder: string,
    fileName?: string, // Make filename optional
  ): Promise<string | null> {
    if (!base64Data) return null; // Skip if no data

    const buffer = Buffer.from(base64Data, 'base64');
    const fileExtension = fileType.split('/')[1];

    // Use provided filename or generate a UUID-based name
    const finalFileName = fileName
      ? `${folder}/${fileName}`
      : `${folder}/${uuidv4()}.${fileExtension}`;

    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME!,
      Key: finalFileName,
      Body: buffer,
      ContentType: fileType,
    };

    const maxRetries = 3;
    let attempt = 0;
    while (attempt < maxRetries) {
      try {
        // await this.s3.send(new PutObjectCommand(uploadParams));
        // return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${finalFileName}`;
        await this.s3.send(new PutObjectCommand(uploadParams));
        const signedUrl = await getSignedUrl(
          this.s3,
          new GetObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME!,
            Key: finalFileName,
          }),
          { expiresIn: 432000 }, // 5 days expiration
          // { expiresIn: 3600 },
        ); // 1-hour expiration
        return signedUrl;
      } catch (error) {
        attempt++;
        console.error(`S3 Upload Attempt ${attempt} Failed:`, error);
        if (attempt === maxRetries) {
          console.error('S3 Upload Failed after retries:', error);
          return null;
        }
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000)); // Exponential backoff
      }
    }
  }

  async processAndUploadVKYCFiles(resources: any, pathString: string) {
    // Helper function to download and upload a file from a URL
    const downloadAndUpload = async (
      url: string,
      fileType: string,
      folder: string,
      fileName: string,
    ): Promise<string | null> => {
      if (!url || typeof url !== 'string') return null;

      try {
        // Check expiration
        const urlObj = new URL(url);
        const expires = urlObj.searchParams.get('Expires');
        const expirationTimestamp = expires
          ? parseInt(expires, 10) * 1000
          : null;
        const currentTimestamp = Date.now();

        // Download the file
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
        });
        const fileBuffer = Buffer.from(response.data);
        const base64Data = fileBuffer.toString('base64');

        // Upload to S3 with specified filename
        return await this.uploadToS3(base64Data, fileType, folder, fileName);
      } catch (error) {
        this.logger.error(`Failed to process URL ${url}: ${error.message}`);
        return null;
      }
    };

    // Extract and process documents
    const vkycDocuments =
      typeof resources.documents === 'string' ? resources.documents : null;

    // Upload files to S3 with specific filenames
    const uploadedFiles = {
      documents: vkycDocuments
        ? await downloadAndUpload(
            vkycDocuments,
            'application/pdf',
            `${pathString}/documents`,
            'e_signed_merged_document.pdf',
          )
        : null,
    };

    return uploadedFiles;
  }
}
