// src/modules/holiday/controllers/holiday.controller.ts
import {
  Controller,
  Post,
  Body,
  Get,
  Put,
  Delete,
  Param,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import * as opentracing from 'opentracing';
import { HolidayService } from '../../services/holiday/holiday.service';
import { CreateHolidayDto, UpdateHolidayDto } from '../../dto/holiday.dto';
import { Holiday } from '../../../database/models/holiday.model';

@ApiTags('Holidays')
@Controller('holidays')
export class HolidayController {
  constructor(private readonly holidayService: HolidayService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new holiday' })
  @ApiResponse({
    status: 201,
    description: 'Holiday created successfully',
    type: Holiday,
  })
  async create(@Body() createHolidayDto: CreateHolidayDto): Promise<Holiday> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-holiday-request');

    try {
      return await this.holidayService.createHoliday(span, createHolidayDto);
    } finally {
      span.finish();
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all holidays, optionally filter by year' })
  @ApiResponse({
    status: 200,
    description: 'List of holidays',
    type: [Holiday],
  })
  async findAll(@Query('year') year?: number): Promise<Holiday[]> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('get-holidays-request');

    try {
      return await this.holidayService.findAll(
        span,
        year ? Number(year) : undefined,
      );
    } finally {
      span.finish();
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a holiday by ID' })
  @ApiResponse({
    status: 200,
    description: 'Holiday details',
    type: Holiday,
  })
  async findOne(@Param('id') id: number): Promise<Holiday> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('get-holiday-by-id-request');

    try {
      return await this.holidayService.findOne(span, Number(id));
    } finally {
      span.finish();
    }
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a holiday by ID' })
  @ApiResponse({
    status: 200,
    description: 'Holiday updated successfully',
    type: Holiday,
  })
  async update(
    @Param('id') id: number,
    @Body() updateHolidayDto: UpdateHolidayDto,
  ): Promise<Holiday> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-holiday-request');

    try {
      return await this.holidayService.updateHoliday(
        span,
        Number(id),
        updateHolidayDto,
      );
    } finally {
      span.finish();
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a holiday by ID' })
  @ApiResponse({
    status: 200,
    description: 'Holiday deleted successfully',
  })
  async remove(@Param('id') id: number): Promise<void> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('delete-holiday-request');

    try {
      await this.holidayService.removeHoliday(span, Number(id));
    } finally {
      span.finish();
    }
  }
}
