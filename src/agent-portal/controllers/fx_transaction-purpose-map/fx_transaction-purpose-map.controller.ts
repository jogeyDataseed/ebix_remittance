import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  HttpStatus,
  Res,
  HttpException,
  Put,
} from '@nestjs/common';
import { Response } from 'express';
import { FxTransactionPurposeMapService } from '../../services/fx_transaction-purpose-map/fx_transaction-purpose-map.service';
import {
  CreateTransactionPurposeMapDto,
  UpdateTransactionPurposeMapDto,
} from '../../dto/fx_create-transaction-purpose-map.dto';
import { JwtGuard } from '../../../auth/jwt.guard';
import { Request } from 'express';

@Controller('transaction-purpose-map')
export class FxTransactionPurposeMapController {
  constructor(
    private readonly fxTransactionPurposeMapservice: FxTransactionPurposeMapService,
  ) {}

  @UseGuards(JwtGuard)
  @Post()
  async create(
    @Req() req: Request,
    @Body() dto: CreateTransactionPurposeMapDto,
    @Res() res: Response,
  ) {
    const userId = (req as any).user?.sub;
    dto.created_by = userId;

    const result = await this.fxTransactionPurposeMapservice.create(dto);
    return res.status(HttpStatus.CREATED).json({
      statusCode: HttpStatus.CREATED,
      message: 'Transaction purpose mapping created successfully',
      data: result,
    });
  }

  @Get()
  async findAll(@Res() res: Response) {
    const result = await this.fxTransactionPurposeMapservice.findAll();
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: 'Transaction purpose mappings retrieved successfully',
      data: result,
    });
  }

  @Get('purposes/:transactionTypeId')
  async getPurposesByTransactionType(
    @Param('transactionTypeId') transactionTypeId: string,
    @Res() res: Response,
  ) {
    const result =
      await this.fxTransactionPurposeMapservice.getPurposesByTransactionType(
        transactionTypeId,
      );
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: 'Purposes retrieved successfully by transaction type',
      data: result,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Res() res: Response) {
    const result = await this.fxTransactionPurposeMapservice.findOne(+id);
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: 'Transaction purpose mapping retrieved successfully',
      data: result,
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTransactionPurposeMapDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const userId = (req as any).user?.sub;
    dto.updated_by = userId;
    dto.updated_at = new Date();

    const result = await this.fxTransactionPurposeMapservice.update(id, dto);
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: 'Transaction purpose mapping updated successfully',
      data: result,
    });
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Res() res: Response) {
    await this.fxTransactionPurposeMapservice.remove(id);
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: 'Transaction purpose mapping deleted successfully',
    });
  }

  // fx-transaction-purpose-map.controller.ts

  // @UseGuards(JwtGuard)
  @Post('purpose-mapping')
  async createPurposeAndMapping(
    @Req() req: Request,
    @Body() body,
    @Res() res: Response,
  ) {
    const userId = (req as any).user?.sub;
    body.created_by = userId;
    body.updated_by = userId;

    try {
      const result =
        await this.fxTransactionPurposeMapservice.createPurposeAndMapping(body);

      return res.status(HttpStatus.CREATED).json({
        statusCode: HttpStatus.CREATED,
        message: 'Purpose and transaction mapping created successfully',
        data: result,
      });
    } catch (error) {
      throw new HttpException(
        {
          statusCode: error.status || HttpStatus.BAD_REQUEST,
          message:
            error.response?.message || 'Error creating purpose or mapping',
          error: error.message,
        },
        error.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Put('purpose-mapping/:id')
  async updatePurposeAndMapping(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body,
    @Res() res: Response,
  ) {
    const userId = (req as any).user?.sub;
    body.updated_by = userId;

    try {
      const result =
        await this.fxTransactionPurposeMapservice.updatePurposeAndMapping(
          id,
          body,
        );

      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: result.message,
        data: result.mapping,
      });
    } catch (error) {
      throw new HttpException(
        {
          statusCode: error.status || HttpStatus.BAD_REQUEST,
          message:
            error.response?.message || 'Error updating purpose or mapping',
          error: error.message,
        },
        error.status || HttpStatus.BAD_REQUEST,
      );
    }
  }
}
