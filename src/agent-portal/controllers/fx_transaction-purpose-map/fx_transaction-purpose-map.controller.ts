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
} from '@nestjs/common';
import { FxTransactionPurposeMapService } from '../../services/fx_transaction-purpose-map/fx_transaction-purpose-map.service';
import {
  CreateTransactionPurposeMapDto,
  UpdateTransactionPurposeMapDto,
} from '../../dto/fx_create-transaction-purpose-map.dto';
import { JwtGuard } from 'src/auth/jwt.guard';

@Controller('transaction-purpose-map')
export class FxTransactionPurposeMapController {
  constructor(private readonly service: FxTransactionPurposeMapService) {}

  @UseGuards(JwtGuard)
  @Post()
  create(@Req() req: Request, @Body() dto: CreateTransactionPurposeMapDto) {
    const userId = (req as any).user?.sub;
    dto.created_by = userId;
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('purposes/:transactionTypeId')
  async getPurposesByTransactionType(
    @Param('transactionTypeId') transactionTypeId: string,
  ) {
    return this.service.getPurposesByTransactionType(transactionTypeId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTransactionPurposeMapDto) {
    return this.service.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }
}
