// orders.service.ts
import {
  Injectable,
  Inject,
  ConflictException,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Sequelize, QueryTypes } from 'sequelize';
// import { Sequelize } from 'sequelize-typescript';
// import { QueryTypes } from 'sequelize';
import { FxOrder } from '../../../database/models/fx-order.model';
import {
  CreateOrderDto,
  UpdateOrderDto,
  UpdateCheckerDto,
  UnassignCheckerDto,
  GetCheckerOrdersDto,
  UpdateOrderDetailsDto,
  GetOrderDetailsDto,
  GetOrderByPartnerOrderIdDto,
} from '../../dto/order.dto';
import { LoggerService } from '../../../shared/services/logger/logger.service'; // Adjust path as needed
import * as opentracing from 'opentracing';
import { User } from '../../../database/models/user.model';
import { ESign } from '../../../database/models/esign.model';
import { Vkyc } from '../../../database/models/vkyc.model';
import { Partner } from '../../../database/models/partner.model';
import { transaction_type } from '../../../database/models/transaction_type.model';
import { Op } from 'sequelize';
import { PartnerConfiguration } from '../../../database/models/partner_configurations.model';
import { DateService } from '../../../shared/services/datetime/date.service';
import { FxPurpose } from '../../../database/models/fx_purpose.model';
import { IS_ALPHA } from 'class-validator';

// Define a new interface for the filtered order data
export interface FilteredOrder {
  partner_order_id: string;
  nium_order_id: string;
  order_status: string;
  is_esign_required: boolean;
  is_v_kyc_required: boolean;
  e_sign_status: string;
  e_sign_link: string;
  e_sign_link_status: string;
  e_sign_link_expires: Date; // Use Date type for consistency
  e_sign_completed_by_customer: boolean;
  e_sign_customer_completion_date: Date;
  e_sign_doc_comments: string;
  is_e_sign_regenerated: boolean;
  e_sign_regenerated_count: number;
  v_kyc_link_status: string;
  v_kyc_link: string;
  v_kyc_link_expires: Date;
  v_kyc_completed_by_customer: boolean;
  v_kyc_customer_completion_date: Date;
  v_kyc_comments: string;
  v_kyc_status: string;
  is_v_kyc_link_regenerated: boolean;
  v_kyc_regenerated_count: number;
}

@Injectable()
export class FxOrdersService {
  constructor(
    @Inject('SEQUELIZE') private readonly sequelize: Sequelize,
    // @Inject('ORDER_REPOSITORY')
    // private readonly fxOrderRepository: typeof Order,

    @Inject('FX_ORDER_REPOSITORY')
    private readonly fxOrderRepository: typeof FxOrder,

    @Inject('PARTNER_REPOSITORY') // Change to Partner repository
    private readonly partnerRepository: typeof Partner,
    @Inject('USER_REPOSITORY')
    private readonly userRepository: typeof User,

    @Inject('TRANSACTION_TYPE_REPOSITORY')
    private readonly transactionTypeRepository: typeof transaction_type,
    @Inject('E_SIGN_REPOSITORY')
    private readonly esignRepository: typeof ESign,
    @Inject('V_KYC_REPOSITORY')
    private readonly vkycRepository: typeof Vkyc,
    private readonly logger: LoggerService, // ✅ Add this
    @Inject('PARTNER_CONF_REPOSITORY')
    private readonly partnerConf: typeof PartnerConfiguration,

    private readonly dateService: DateService,
    @Inject('FX_PURPOSE_REPOSITORY') // Change to Partner repository
    private readonly fxPurposeRepository: typeof FxPurpose,
  ) {}

  // CREATE: Create a new order
  async createOrder(
    span: opentracing.Span,
    createOrderDto: CreateOrderDto,
    partnerId: string,
  ): Promise<{
    message: string;
    partner_order_id: string;
    nium_forex_order_id: string;
  }> {
    const childSpan = span
      .tracer()
      .startSpan('create-order', { childOf: span });

    try {
      // Check for existing order with the same partner_order_id
      const existingOrder = await this.fxOrderRepository.findOne({
        where: { partner_order_id: createOrderDto.partner_order_id },
      });
      if (existingOrder) {
        throw new ConflictException('Order ID already exists');
      }

      const partner = await this.partnerConf.findOne({
        where: { id: partnerId },
        attributes: ['id', 'api_key'], // Fetch only necessary fields
      });

      if (!partner) {
        throw new BadRequestException('Invalid partner ID');
      }
      // Validate purpose_type_id exists and is active
      const purposeType = await this.fxPurposeRepository.findOne({
        where: { hashed_key: createOrderDto.purpose_type_id, is_active: true },
      });
      if (!purposeType) {
        throw new BadRequestException('Invalid or inactive purpose_type_id');
      }

      // Validate transaction_type_id exists and is active
      const transactionType = await this.transactionTypeRepository.findOne({
        where: {
          hashed_key: createOrderDto.transaction_type_id,
          isActive: true,
        },
      });
      if (!transactionType) {
        throw new BadRequestException(
          'Invalid or inactive transaction_type_id',
        );
      }

      // Generate a unique nium_order_id
      const niumOrderId = await this.generateOrderId();

      const orderData = {
        partner_id: partner?.id,
        partner_order_id: createOrderDto.partner_order_id,
        transaction_type: createOrderDto.transaction_type_id,
        is_esign_required: createOrderDto.is_e_sign_required,
        is_v_kyc_required: createOrderDto.is_v_kyc_required,
        purpose_type: createOrderDto.purpose_type_id,
        customer_name: createOrderDto.customer_name,
        customer_email: createOrderDto.customer_email,
        customer_phone: createOrderDto.customer_phone,
        customer_pan: createOrderDto.customer_pan,
        nium_order_id: niumOrderId, // Assigning the generated nium_order_id
        order_status: 'pending', // Default value
        e_sign_status: createOrderDto.is_e_sign_required ? 'pending' : 'N/A',
        v_kyc_status: createOrderDto.is_v_kyc_required ? 'pending' : 'N/A',
        created_by: partner?.id,
        updated_by: partner?.id,
        paid_by: createOrderDto.paid_by,
      };

      const order = await this.fxOrderRepository.create(orderData);
      // Return structured response
      return {
        message: 'Order created successfully',
        partner_order_id: order.partner_order_id,
        nium_forex_order_id: order.nium_order_id, // Return generated nium_order_id
      };
      // return order;
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  async createOrderMaker(
    span: opentracing.Span,
    createOrderDto: CreateOrderDto,
    partnerId: string,
    agentId: string,
  ): Promise<{
    message: string;
    partner_order_id: string;
    nium_forex_order_id: string;
  }> {
    const childSpan = span
      .tracer()
      .startSpan('create-order', { childOf: span });

    try {
      // Check for existing order with the same partner_order_id
      const existingOrder = await this.fxOrderRepository.findOne({
        where: { partner_order_id: createOrderDto.partner_order_id },
      });
      if (existingOrder) {
        throw new ConflictException('Order ID already exists');
      }

      const partner = await this.partnerConf.findOne({
        where: { id: partnerId },
        attributes: ['id', 'api_key'], // Fetch only necessary fields
      });

      if (!partner) {
        throw new BadRequestException('Invalid partner ID');
      }
      // Validate purpose_type_id exists and is active
      const purposeType = await this.fxPurposeRepository.findOne({
        where: { hashed_key: createOrderDto.purpose_type_id, is_active: true },
      });
      if (!purposeType) {
        throw new BadRequestException('Invalid or inactive purpose_type_id');
      }

      // Validate transaction_type_id exists and is active
      const transactionType = await this.transactionTypeRepository.findOne({
        where: {
          hashed_key: createOrderDto.transaction_type_id,
          isActive: true,
        },
      });
      if (!transactionType) {
        throw new BadRequestException(
          'Invalid or inactive transaction_type_id',
        );
      }

      // Generate a unique nium_order_id
      const niumOrderId = await this.generateOrderId();

      const orderData = {
        partner_id: partner?.id,
        partner_order_id: createOrderDto.partner_order_id,
        transaction_type: createOrderDto.transaction_type_id,
        is_esign_required: createOrderDto.is_e_sign_required,
        is_v_kyc_required: createOrderDto.is_v_kyc_required,
        purpose_type: createOrderDto.purpose_type_id,
        customer_name: createOrderDto.customer_name,
        customer_email: createOrderDto.customer_email,
        customer_phone: createOrderDto.customer_phone,
        customer_pan: createOrderDto.customer_pan,
        nium_order_id: niumOrderId, // Assigning the generated nium_order_id
        order_status: 'pending', // Default value
        e_sign_status: createOrderDto.is_e_sign_required ? 'pending' : 'N/A',
        v_kyc_status: createOrderDto.is_v_kyc_required ? 'pending' : 'N/A',
        created_by: partner?.id,
        agent_id: agentId,
        updated_by: partner?.id,
        paid_by: createOrderDto.paid_by,
      };

      const order = await this.fxOrderRepository.create(orderData);
      // Return structured response
      return {
        message: 'Order created successfully',
        partner_order_id: order.partner_order_id,
        nium_forex_order_id: order.nium_order_id, // Return generated nium_order_id
      };
      // return order;
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  normalizeStatus = (status: any) => {
    if (typeof status === 'string') return status.toLowerCase();
    if (typeof status === 'boolean')
      return status ? 'completed' : 'not_completed';
    return 'not_completed';
  };
  async findAll(
    span: opentracing.Span,
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    message: string;
  }> {
    const childSpan = span
      .tracer()
      .startSpan('get-orders-by-checker', { childOf: span });

    try {
      const validPage = isNaN(Number(page)) ? 1 : Number(page);
      const validLimit = isNaN(Number(limit)) ? 10 : Number(limit);
      const offset = (validPage - 1) * validLimit;

      const { rows: orders, count } =
        await this.fxOrderRepository.findAndCountAll({
          offset,
          limit: validLimit,
          order: [['created_at', 'DESC']],
          attributes: {
            include: [
              'incident_completion_date',
              'e_sign_customer_completion_date',
              'v_kyc_customer_completion_date',
              'incident_status',
              'e_sign_status',
              'v_kyc_status',
              'transaction_type',
              'e_sign_link_doc_id',
            ],
          },
          where: {
            is_deleted: false,
          },
          include: [
            {
              model: this.transactionTypeRepository,
              as: 'transaction_type_name',
              required: false,
              attributes: ['id', 'name', 'hashed_key'],
            },
            {
              model: this.fxPurposeRepository,
              as: 'purpose_type_name', // Must match the 'as' in BelongsTo
              required: false,
              attributes: ['id', 'purpose_name', 'hashed_key'],
            },
            {
              model: this.esignRepository,
              as: 'esigns',
              required: false,
              attributes: ['esign_doc_id', 'status'],
            },
          ],
        });

      // Normalize and map orders
      const transformedOrders = orders.map((order) => {
        const jsonOrder = order.toJSON() as any;

        const incidentStatus = this.normalizeStatus(jsonOrder.incident_status);
        const vkycStatus = this.normalizeStatus(jsonOrder.v_kyc_status);
        const esignStatus = this.normalizeStatus(jsonOrder.e_sign_status);

        return {
          ...jsonOrder,
          incident_completion_date:
            incidentStatus === 'completed'
              ? jsonOrder.incident_completion_date
              : 'N/A',
          v_kyc_customer_completion_date:
            vkycStatus === 'completed'
              ? jsonOrder.v_kyc_customer_completion_date
              : 'N/A',
          e_sign_customer_completion_date:
            esignStatus === 'completed'
              ? jsonOrder.e_sign_customer_completion_date
              : 'N/A',
          esign_doc_id: jsonOrder.esign_doc_id,
        };
      });

      return {
        message: `Orders fetched successfully`,
        data: transformedOrders,
        total: count,
        page,
        limit,
      };
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw new Error(`Failed to fetch orders: ${error.message}`);
    } finally {
      childSpan.finish();
    }
  }

  async findAllMaker(
    span: opentracing.Span,
    page: number = 1,
    limit: number = 10,
    agentId: string,
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    message: string;
  }> {
    const childSpan = span
      .tracer()
      .startSpan('get-orders-by-checker', { childOf: span });

    try {
      const validPage = isNaN(Number(page)) ? 1 : Number(page);
      const validLimit = isNaN(Number(limit)) ? 10 : Number(limit);
      const offset = (validPage - 1) * validLimit;

      const { rows: orders, count } =
        await this.fxOrderRepository.findAndCountAll({
          offset,
          limit: validLimit,
          where: {
            agent_id: agentId,
          },
          order: [['created_at', 'DESC']],
          attributes: {
            include: [
              'incident_completion_date',
              'e_sign_customer_completion_date',
              'v_kyc_customer_completion_date',
              'incident_status',
              'e_sign_status',
              'v_kyc_status',
              'transaction_type',
              'e_sign_link_doc_id',
            ],
          },

          include: [
            {
              model: this.transactionTypeRepository,
              as: 'transaction_type_name',
              required: false,
              attributes: ['id', 'name', 'hashed_key'],
            },
            {
              model: this.fxPurposeRepository,
              as: 'purpose_type_name', // Must match the 'as' in BelongsTo
              required: false,
              attributes: ['id', 'purpose_name', 'hashed_key'],
            },
            {
              model: this.esignRepository,
              as: 'esigns',
              required: false,
              attributes: ['esign_doc_id', 'status'],
            },
          ],
        });

      // Normalize and map orders
      const transformedOrders = orders.map((order) => {
        const jsonOrder = order.toJSON() as any;

        const incidentStatus = this.normalizeStatus(jsonOrder.incident_status);
        const vkycStatus = this.normalizeStatus(jsonOrder.v_kyc_status);
        const esignStatus = this.normalizeStatus(jsonOrder.e_sign_status);

        return {
          ...jsonOrder,
          incident_completion_date:
            incidentStatus === 'completed'
              ? jsonOrder.incident_completion_date
              : 'N/A',
          v_kyc_customer_completion_date:
            vkycStatus === 'completed'
              ? jsonOrder.v_kyc_customer_completion_date
              : 'N/A',
          e_sign_customer_completion_date:
            esignStatus === 'completed'
              ? jsonOrder.e_sign_customer_completion_date
              : 'N/A',
          esign_doc_id: jsonOrder.esign_doc_id,
        };
      });

      return {
        message: `Orders fetched successfully`,
        data: transformedOrders,
        total: count,
        page,
        limit,
      };
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw new Error(`Failed to fetch orders: ${error.message}`);
    } finally {
      childSpan.finish();
    }
  }
  async validatePartnerHeaders(
    partnerId: string,
    apiKey: string,
  ): Promise<any> {
    const partner = await this.partnerConf.findOne({
      where: { partner_id: partnerId },
      attributes: ['id', 'api_key'],
    });

    if (!partner) {
      throw new BadRequestException('Invalid partner ID');
    }

    if (!partner.api_key || partner.api_key !== apiKey) {
      throw new UnauthorizedException('Invalid API key for this partner');
    }
    return partner.id;
  }

  async findOne(span: opentracing.Span, orderId: string): Promise<FxOrder> {
    const childSpan = span
      .tracer()
      .startSpan('find-one-order', { childOf: span });

    try {
      const order = await this.fxOrderRepository.findOne({
        where: { partner_order_id: orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }
      // Add the count of regenerated video KYC links and e-sign links
      const regeneratedVkycCount = order.is_video_kyc_link_regenerated_details
        ? order.is_video_kyc_link_regenerated_details.length
        : 0;
      const regeneratedEsignCount = order.is_esign_regenerated ? 1 : 0;

      // Create a new object excluding the 'is_video_kyc_link_regenerated_details' field
      const { is_video_kyc_link_regenerated_details, ...orderWithoutVideoKyc } =
        order;

      // Return the order with the regenerated counts
      return {
        ...(orderWithoutVideoKyc as any), // Type assertion to 'any' to avoid TypeScript errors
        regenerated_v_kyc_count: regeneratedVkycCount,
        regenerated_e_sign_count: regeneratedEsignCount,
      };
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  async findOneByOrderId(
    span: opentracing.Span,
    orderId: string,
  ): Promise<FilteredOrder> {
    const childSpan = span
      .tracer()
      .startSpan('find-one-order', { childOf: span });

    try {
      const order = await this.fxOrderRepository.findOne({
        where: { partner_order_id: orderId },
        include: [{ association: 'esigns' }, { association: 'vkycs' }],
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }

      // Determine the latest eSign attempt (highest attempt_number)
      const latestEsign =
        order.esigns?.sort(
          (a, b) => b.attempt_number - a.attempt_number,
        )?.[0] || null;

      // Determine the latest vKYC attempt (highest attempt_number)
      const latestVkyc =
        order.vkycs?.sort((a, b) => b.attempt_number - a.attempt_number)?.[0] ||
        null;

      const regeneratedVkycCount = order.is_video_kyc_link_regenerated_details
        ? order.is_video_kyc_link_regenerated_details.length
        : 0;
      // const regeneratedEsignCount = order.esigns?.length || 0;
      const regeneratedEsignCount =
        order.esigns?.length > 1 ? order.esigns.length - 1 : 0;
      const result: FilteredOrder = {
        partner_order_id: order.partner_order_id,
        nium_order_id: order.nium_order_id,
        order_status: order.order_status,
        is_esign_required: order.is_esign_required,
        is_v_kyc_required: order.is_v_kyc_required,
        // eSign details
        e_sign_status: order.e_sign_customer_completion_date
          ? 'completed'
          : order?.e_sign_status,
        e_sign_link:
          latestEsign?.esign_details?.[0]?.esign_url || order.e_sign_link,
        e_sign_link_status: latestEsign?.esign_details?.[0]?.url_status,
        // e_sign_link_expires:latestEsign?.esign_details?.[0]?.esign_expiry ||
        e_sign_link_expires: this.dateService.convertToDate(
          order.e_sign_link_expires,
        ),
        // order.e_sign_link_expires,
        e_sign_completed_by_customer: order.e_sign_customer_completion_date
          ? true
          : false,
        e_sign_customer_completion_date: this.dateService.convertToDate(
          order.e_sign_customer_completion_date,
        ),
        e_sign_doc_comments: order.e_sign_doc_comments,
        is_e_sign_regenerated: regeneratedEsignCount > 0,
        e_sign_regenerated_count: regeneratedEsignCount,
        // vKYC details
        v_kyc_status: order.v_kyc_status,
        v_kyc_link: order.v_kyc_link,
        v_kyc_link_status: order.v_kyc_link_status,
        v_kyc_link_expires: this.dateService.convertToDate(
          order.v_kyc_link_expires,
        ),
        v_kyc_completed_by_customer: order.v_kyc_customer_completion_date
          ? true
          : false,
        v_kyc_customer_completion_date: this.dateService.convertToDate(
          order.v_kyc_customer_completion_date,
        ),
        v_kyc_comments: order.v_kyc_comments,
        is_v_kyc_link_regenerated: order.is_video_kyc_link_regenerated,
        v_kyc_regenerated_count:
          regeneratedVkycCount > 1
            ? regeneratedVkycCount - 1
            : regeneratedVkycCount,
      };

      return result;
    } catch (error) {
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  async updateOrder(
    span: opentracing.Span,
    orderId: string,
    updateOrderDto: Partial<UpdateOrderDto>,
  ): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('update-order', { childOf: span });
    try {
      const order = await this.fxOrderRepository.findOne({
        where: { partner_order_id: orderId },
      });
      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }

      // Update all provided fields
      Object.assign(order, {
        ...updateOrderDto,

        e_sign_link_expires: updateOrderDto.e_sign_link_expires
          ? this.dateService.convertToDate(updateOrderDto.e_sign_link_expires)
          : order.e_sign_link_expires,
        e_sign_customer_completion_date:
          updateOrderDto.e_sign_customer_completion_date
            ? this.dateService.convertToDate(
                updateOrderDto.e_sign_customer_completion_date,
              )
            : order.e_sign_customer_completion_date,
        v_kyc_link_expires: updateOrderDto.v_kyc_link_expires
          ? this.dateService.convertToDate(updateOrderDto.v_kyc_link_expires)
          : order.v_kyc_link_expires,
        v_kyc_customer_completion_date:
          updateOrderDto.v_kyc_customer_completion_date
            ? this.dateService.convertToDate(
                updateOrderDto.v_kyc_customer_completion_date,
              )
            : order.v_kyc_customer_completion_date,

        // Update v-KYC related fields if they exist in updateOrderDto
        profile_id: updateOrderDto.v_kyc_profile_id || order.v_kyc_profile_id, // Ensure we only update if profile_id is provided
        reference_id:
          updateOrderDto.v_kyc_reference_id || order.v_kyc_reference_id, // Ensure we only update if reference_id is provided
        incident_status: false,
        order_status: 'pending',
      });

      await order.save();
      return order;
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  async deleteOrder(span: opentracing.Span, orderId: string): Promise<void> {
    const childSpan = span
      .tracer()
      .startSpan('delete-order', { childOf: span });

    try {
      const order = await this.fxOrderRepository.findOne({
        where: { partner_order_id: orderId },
      });

      if (!order) {
        throw new NotFoundException(`Order with ID ${orderId} not found`);
      }

      // ✅ Soft delete: update is_deleted instead of destroying
      await order.update({ order_status: 'deleted', is_deleted: true });
    } catch (error) {
      childSpan.log({ event: 'error', message: error.message });
      throw error;
    } finally {
      childSpan.finish();
    }
  }

  async updateChecker(dto: UpdateCheckerDto) {
    const { orderIds, checkerId } = dto;

    const checker = await this.userRepository.findOne({
      where: { hashed_key: checkerId },
      attributes: ['id'],
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checkerId} not found.`);
    }

    const orders = await this.fxOrderRepository.findAll({
      where: { partner_order_id: orderIds },
      attributes: ['id', 'partner_order_id'],
    });

    const foundOrderIds = orders.map((order) => order.partner_order_id);
    const missingOrderIds = orderIds.filter(
      (id) => !foundOrderIds.includes(id),
    );

    if (missingOrderIds.length) {
      throw new NotFoundException(
        `Orders not found: ${missingOrderIds.join(', ')}`,
      );
    }

    await this.fxOrderRepository.update(
      { checker_id: checker.id },
      { where: { partner_order_id: orderIds } },
    );

    return {
      message: 'Checker ID updated successfully',
      updatedOrders: orderIds,
    };
  }

  async unassignChecker(dto: UnassignCheckerDto) {
    const { orderId, checkerId } = dto;

    const checker = await this.userRepository.findOne({
      where: { hashed_key: checkerId },
      attributes: ['id'], // ✅ Get actual UUID
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checkerId} not found.`);
    }

    const order = await this.fxOrderRepository.findOne({
      where: { partner_order_id: orderId },
      attributes: ['id', 'partner_order_id', 'checker_id'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found.`);
    }

    if (order.checker_id !== checker.id) {
      throw new BadRequestException(
        `Checker is not assigned to the given order.`,
      );
    }

    await this.fxOrderRepository.update(
      { checker_id: null },
      { where: { partner_order_id: orderId } },
    );

    return {
      message: 'Checker unassigned successfully',
      unassignedOrder: orderId,
    };
  }

  // Service method with proper logic flow
  async getOrdersByChecker(dto: GetCheckerOrdersDto) {
    const { checkerId, transaction_type = 'all' } = dto;

    // Find checker by hashed key
    const checker = await this.userRepository.findOne({
      where: { id: checkerId },
      attributes: ['id'],
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checkerId} not found.`);
    }

    const whereCondition = this.buildWhereCondition(
      checker.id,
      transaction_type,
    );

    try {
      const orders = await this.fxOrderRepository.findAll({
        where: whereCondition,
        order: [['created_at', 'DESC']],
        attributes: {
          include: [
            'incident_completion_date',
            'e_sign_customer_completion_date',
            'v_kyc_customer_completion_date',
            'incident_status',
            'order_status',
            'e_sign_status',
            'v_kyc_status',
            'transaction_type',
            'e_sign_link_doc_id',
          ],
        },
        include: [
          {
            model: this.transactionTypeRepository,
            as: 'transaction_type_name',
            required: false,
            attributes: ['id', 'name', 'hashed_key'],
          },
          {
            model: this.fxPurposeRepository,
            as: 'purpose_type_name',
            required: false,
            attributes: ['id', 'purpose_name'],
          },
          {
            model: this.esignRepository,
            as: 'esigns', // Make sure your association alias is correct
            required: false,
            attributes: ['esign_doc_id', 'status'], // You can include more if needed
          },
        ],
      });

      // Fill missing completion dates if not present
      // for (const order of orders) {
      //   if (
      //     !order.incident_completion_date ||
      //     !order.e_sign_customer_completion_date ||
      //     !order.v_kyc_customer_completion_date
      //   ) {
      //     const now = new Date();
      //     order.incident_completion_date ??= now;
      //     order.e_sign_customer_completion_date ??= now;
      //     order.v_kyc_customer_completion_date ??= now;
      //     await order.save();
      //   }
      // }

      // Normalize and map orders
      const transformedOrders = orders.map((order) => {
        const jsonOrder = order.toJSON() as any;

        const incidentStatus = this.normalizeStatus(jsonOrder.incident_status);
        const vkycStatus = this.normalizeStatus(jsonOrder.v_kyc_status);
        const esignStatus = this.normalizeStatus(jsonOrder.e_sign_status);

        return {
          ...jsonOrder,
          incident_completion_date:
            incidentStatus === 'completed'
              ? jsonOrder.incident_completion_date
              : 'N/A',
          v_kyc_customer_completion_date:
            vkycStatus === 'completed'
              ? jsonOrder.v_kyc_customer_completion_date
              : 'N/A',
          e_sign_customer_completion_date:
            esignStatus === 'completed'
              ? jsonOrder.e_sign_customer_completion_date
              : 'N/A',
          esign_doc_id: jsonOrder.esign_doc_id,
        };
      });

      return {
        message: `Orders assigned to checker ${checkerId}`,
        totalOrders: transformedOrders.length,
        filterApplied: transaction_type,
        orders: transformedOrders,
      };
    } catch (error) {
      throw new Error(`Failed to fetch orders: ${error.message}`);
    }
  }

  async getOrderByPartnerOrderId(dto: GetOrderByPartnerOrderIdDto) {
    const { checkerId, partner_order_id } = dto;

    // Find checker by hashed key
    const checker = await this.userRepository.findOne({
      where: { hashed_key: checkerId },
      attributes: ['id'],
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checkerId} not found.`);
    }

    // Fetch order by partner_order_id and checker_id
    const order = await this.fxOrderRepository.findOne({
      where: {
        partner_order_id,
        checker_id: checker.id,
      },
      attributes: {
        include: [
          'incident_completion_date',
          'e_sign_customer_completion_date',
          'v_kyc_customer_completion_date',
          'incident_status',
          'e_sign_status',
          'v_kyc_status',
        ],
      },

      include: [
        {
          model: this.transactionTypeRepository,
          as: 'transaction_type_name',
          required: false,
          attributes: ['id', 'name'],
        },
        {
          model: this.fxPurposeRepository,
          as: 'purpose_type_name',
          required: false,
          attributes: ['id', 'purpose_name'],
        },
        {
          model: this.esignRepository,
          as: 'esigns',
          required: false,
        },
        {
          model: this.vkycRepository,
          as: 'vkycs',
          required: false,
          attributes: [
            'resources_documents_files',
            'resources_images_files',
            'resources_videos_files',
          ], // Fetch only resources_videos_files
        },
      ],
    });

    if (!order) {
      throw new NotFoundException(
        `Order with partner_order_id ${partner_order_id} not found for checker ${checkerId}.`,
      );
    }

    // Determine the latest vKYC attempt (highest attempt_number)
    const latestVkyc =
      order.vkycs?.sort((a, b) => b.attempt_number - a.attempt_number)?.[0] ||
      null;

    // Set default dates if null
    const now = new Date();
    if (
      !order.incident_completion_date ||
      !order.e_sign_customer_completion_date ||
      !order.v_kyc_customer_completion_date
    ) {
      order.incident_completion_date ??= now;
      order.e_sign_customer_completion_date ??= now;
      order.v_kyc_customer_completion_date ??= now;
      await order.save();
    }

    function flattenResources(
      resourcesArray: string[] | undefined,
      type: 'documents' | 'images' | 'videos',
    ) {
      if (!Array.isArray(resourcesArray)) return {};

      if (type === 'videos') {
        // For videos, specific keys agent/customer
        return {
          agent: resourcesArray.find((url) => url.includes('agent.mp4')),
          customer: resourcesArray.find((url) => url.includes('customer.mp4')),
        };
      }

      // For documents or images, create numbered keys
      return resourcesArray.reduce(
        (acc, url, i) => {
          const key = type === 'documents' ? `doc_${i + 1}` : `image_${i + 1}`;
          acc[key] = url;
          return acc;
        },
        {} as Record<string, string>,
      );
    }

    const jsonOrder = order.toJSON();

    const transformedOrder = {
      ...jsonOrder,

      v_kyc_customer_completion_date:
        jsonOrder.v_kyc_status === 'completed'
          ? jsonOrder.v_kyc_customer_completion_date
          : 'N/A',

      e_sign_customer_completion_date:
        jsonOrder.e_sign_status === 'completed'
          ? jsonOrder.e_sign_customer_completion_date
          : 'N/A',

      // Flatten all resource files accordingly
      resources_documents_files: flattenResources(
        latestVkyc?.resources_documents_files,
        'documents',
      ),
      resources_images_files: flattenResources(
        latestVkyc?.resources_images_files,
        'images',
      ),
      resources_videos_files: flattenResources(
        latestVkyc?.resources_videos_files,
        'videos',
      ),

      vkycs: [],
    };

    return {
      message: `Order ${partner_order_id} retrieved for checker ${checkerId}`,
      order: transformedOrder,
    };
  }

  // Helper method to build where conditions
  private buildWhereCondition(
    checkerId: string | number,
    transaction_type: string,
  ) {
    const baseCondition = { checker_id: checkerId, is_deleted: false };

    switch (transaction_type) {
      case 'completed':
        return {
          ...baseCondition,
          order_status: 'completed',
          v_kyc_status: {
            [Op.or]: ['completed', 'N/A'],
          },
          e_sign_status: 'completed',
        };

      case 'pending':
        return {
          ...baseCondition,
          [Op.and]: [{ order_status: 'pending' }],
          e_sign_status: 'completed',
        };

      case 'rejected':
        return {
          ...baseCondition,
          [Op.or]: [
            { order_status: 'rejected' },
            // { incident_status: false },
            { v_kyc_status: 'rejected' },
            { e_sign_status: 'rejected' },
          ],
        };

      case 'approved':
        return {
          ...baseCondition,
          [Op.and]: [
            { order_status: { [Op.ne]: 'completed' } }, // not completed
            {
              [Op.or]: [
                { incident_status: true },
                { v_kyc_status: 'completed' },
                { e_sign_status: 'completed' },
              ],
            },
          ],
        };

      case 'all':
      default:
        return; // just return all for the checker
    }
  }

  async updateOrderDetails(dto: UpdateOrderDetailsDto) {
    const {
      partner_order_id,
      checker_id,
      nium_invoice_number,
      incident_checker_comments,
      incident_status,
    } = dto;

    const checker = await this.userRepository.findOne({
      where: { hashed_key: checker_id },
      attributes: ['id'],
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checker_id} not found.`);
    }

    const order = await this.fxOrderRepository.findOne({
      where: { partner_order_id, checker_id: checker.id },
    });

    if (!order) {
      throw new NotFoundException(
        `Order ${partner_order_id} not found or not assigned to this checker.`,
      );
    }

    order.nium_invoice_number = nium_invoice_number;
    order.incident_status = incident_status;
    order.incident_checker_comments = incident_checker_comments;

    // Set incident completion date when incident_status becomes true (completed/approved)
    if (incident_status === true) {
      order.order_status = 'completed';
      order.incident_completion_date = new Date();
    } else {
      order.order_status = 'rejected';
      order.incident_completion_date = new Date();
    }

    await order.save();

    return {
      message: 'Order details has updated successfully',
      updatedOrder: order,
    };
  }

  async getOrderDetails(dto: GetOrderDetailsDto) {
    const { orderId, checkerId } = dto;

    const checker = await this.userRepository.findOne({
      where: { hashed_key: checkerId },
      attributes: ['id'],
    });

    if (!checker) {
      throw new NotFoundException(`Checker with ID ${checkerId} not found.`);
    }

    // 🔹 Validate if order exists
    const order = await this.fxOrderRepository.findOne({
      where: { hashed_key: orderId, checker_id: checker.id },
    });

    if (!order) {
      throw new NotFoundException(
        `Order with hash key "${checkerId}" not found.`,
      );
    }

    if (order.checker_id !== checker.id) {
      throw new BadRequestException(
        `Checker ID "${checkerId}" is not assigned to this order.`,
      );
    }

    return order;
  }

  async getUnassignedOrders(): Promise<any[]> {
    try {
      const orders = await this.fxOrderRepository.findAll({
        where: {
          checker_id: null,

          is_deleted: false,

          v_kyc_status: {
            [Op.or]: ['N/A', 'completed'],
          },
          e_sign_status: 'completed',
        },
        order: [['created_at', 'DESC']],
        include: [
          {
            model: this.transactionTypeRepository,
            as: 'transaction_type_name',
            required: false,
            attributes: ['id', 'name', 'hashed_key'],
          },
          {
            model: this.fxPurposeRepository,
            as: 'purpose_type_name',
            required: false,
            attributes: ['id', 'purpose_name', 'hashed_key'],
          },
        ],
      });

      return orders.length > 0 ? orders : [];
    } catch (error) {
      this.logger.error('Error fetching unassigned orders:', error);
      throw new Error('Failed to fetch unassigned orders.');
    }
  }

  async getOrderStatusCounts(checkerId: string) {
    try {
      const orderCounts = await this.fxOrderRepository.findAll({
        attributes: [
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.col('id'),
            ),
            'transactionReceived',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                'CASE WHEN incident_status = true THEN 1 END',
              ),
            ),
            'transactionApproved',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                'CASE WHEN incident_status = false THEN 1 END',
              ),
            ),
            'transactionRejected',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                'CASE WHEN incident_status IS NULL THEN 1 END',
              ),
            ),
            'transactionPending',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN v_kyc_status = 'completed' THEN 1 END",
              ),
            ),
            'vkycCompleted',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN v_kyc_status = 'pending' THEN 1 END",
              ),
            ),
            'vkycPending',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN v_kyc_status = 'rejected' THEN 1 END",
              ),
            ),
            'vkycRejected',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN e_sign_status = 'completed' THEN 1 END",
              ),
            ),
            'esignCompleted',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN e_sign_status = 'pending' THEN 1 END",
              ),
            ),
            'esignPending',
          ],
          [
            this.fxOrderRepository.sequelize.fn(
              'COUNT',
              this.fxOrderRepository.sequelize.literal(
                "CASE WHEN e_sign_status = 'rejected' THEN 1 END",
              ),
            ),
            'esignRejected',
          ],
        ],
        where: {
          checker_id: checkerId, // 👈 Filter by checker_id
        },
        raw: true,
      });

      return orderCounts[0] || {};
    } catch (error) {
      this.logger.error('Error fetching dashboard details:', error);
      throw new Error('Failed to fetch dashboard data.');
    }
  }
  async generateOrderId_dep(): Promise<string> {
    // Step 1: Get current date and determine financial year
    const today = new Date();
    const year =
      today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
    const financialYearCode = (year % 100).toString().padStart(2, '0'); // e.g., "25" for 2025

    // Step 2: Create dynamic sequence name per year
    const sequenceName = `nium_order_seq_${financialYearCode}`;

    // Step 3: Ensure the sequence exists (optional: create if not exists)
    await this.fxOrderRepository.sequelize.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT * FROM pg_class WHERE relname = '${sequenceName}'
      ) THEN
        CREATE SEQUENCE ${sequenceName} START 1;
      END IF;
    END
    $$;
  `);

    // Step 4: Get next sequence value
    const [result] = await this.fxOrderRepository.sequelize.query(
      `SELECT nextval('${sequenceName}') as seq`,
      { type: QueryTypes.SELECT },
    );

    const seq = (result as { seq: number }).seq;
    const orderId = `NIUM${financialYearCode}${seq.toString().padStart(2, '0')}`; // e.g., NIUM2501

    return orderId;
  }

  private async generateOrderId(): Promise<string> {
    // Fetch the latest orderId
    const latestOrder = await this.fxOrderRepository.findOne({
      order: [['createdAt', 'DESC']], // assuming createdAt exists
      attributes: ['nium_order_id'],
    });

    let nextNumber = 1;
    if (latestOrder && latestOrder.nium_order_id) {
      // Extract number part from "IN0001"
      const lastNumber = parseInt(
        latestOrder.nium_order_id.replace('IN', ''),
        10,
      );
      nextNumber = lastNumber + 1;
    }

    // Pad to 4 digits -> IN0001
    return `IN${nextNumber.toString().padStart(4, '0')}`;
  }

  // async generateOrderId() {
  //   const [result] = await this.fxOrderRepository.sequelize.query(
  //     `SELECT nextval('nium_order_seq') as seq`,
  //     { type: QueryTypes.SELECT },
  //   );

  //   const seq = (result as { seq: number }).seq;
  //   const orderId = `NIUMF${seq.toString().padStart(6, '0')}`;
  //   return orderId;
  // }

  async getOrder(profileId?: string, partnerOrderId?: string): Promise<any> {
    let order;

    if (partnerOrderId) {
      order = await this.fxOrderRepository.findOne({
        where: { partner_order_id: partnerOrderId },
      });

      if (!order) {
        throw new HttpException(
          `Order not found for partner_order_id: ${partnerOrderId}`,
          HttpStatus.NOT_FOUND,
        );
      }
    } else if (profileId) {
      // fallback to search by profile_id
      order = await this.fxOrderRepository.findOne({
        where: { v_kyc_profile_id: profileId },
      });

      if (!order) {
        throw new HttpException(
          `Order not found for profile_id: ${profileId}`,
          HttpStatus.NOT_FOUND,
        );
      }
    } else {
      throw new HttpException(
        'Either profile_id or partner_order_id must be provided',
        HttpStatus.BAD_REQUEST,
      );
    }

    return order;
  }
}
