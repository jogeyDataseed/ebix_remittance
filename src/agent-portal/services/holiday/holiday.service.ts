// src/modules/holiday/services/holiday.service.ts
import {
  Injectable,
  Inject,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import { Holiday } from '../../../database/models/holiday.model';
import { CreateHolidayDto } from '../../dto/holiday.dto';
import { UpdateHolidayDto } from '../../dto/holiday.dto';

@Injectable()
export class HolidayService {
  constructor(
    @Inject('HOLIDAY_REPOSITORY')
    private readonly holidayModel: typeof Holiday,
  ) {}

  async createHoliday(
    span: opentracing.Span,
    createHolidayDto: CreateHolidayDto,
  ): Promise<Holiday> {
    const childSpan = span.tracer().startSpan('create-holiday', {
      childOf: span,
    });

    try {
      const dateObj = new Date(createHolidayDto.date);

      const year = dateObj.getFullYear();

      const existing = await this.holidayModel.findOne({
        where: { holiday_name: createHolidayDto.holidayName, date: dateObj },
      });

      if (existing) {
        throw new ConflictException('Holiday already exists for this date');
      }

      return await this.holidayModel.create({
        ...createHolidayDto,
        holiday_name: createHolidayDto.holidayName,
        date: dateObj,
        year,
      });
    } catch (err) {
      throw new InternalServerErrorException(
        'Failed to create holiday. Please try again.',
      );
    } finally {
      childSpan.finish();
    }
  }

  async findAll(span: opentracing.Span, year?: number): Promise<Holiday[]> {
    const childSpan = span.tracer().startSpan('find-all-holidays', {
      childOf: span,
    });

    try {
      const where: WhereOptions<Holiday> = {};
      if (year) {
        where['year'] = year;
      }

      return await this.holidayModel.findAll({ where });
    } finally {
      childSpan.finish();
    }
  }

  async findOne(span: opentracing.Span, id: string): Promise<Holiday> {
    const childSpan = span.tracer().startSpan('find-one-holiday', {
      childOf: span,
    });

    try {
      const holiday = await this.holidayModel.findByPk(id);
      if (!holiday) {
        throw new NotFoundException('Holiday not found');
      }
      return holiday;
    } finally {
      childSpan.finish();
    }
  }

  async updateHoliday(
    span: opentracing.Span,
    id: string,
    dto: UpdateHolidayDto,
  ): Promise<Holiday> {
    const childSpan = span.tracer().startSpan('update-holiday', {
      childOf: span,
    });

    try {
      const updateData: Partial<Holiday> = {};

      if (dto.holidayName !== undefined) {
        updateData.holiday_name = dto.holidayName; // maps to holiday_name in DB automatically
      }

      if (dto.date !== undefined) {
        const dateObj = new Date(dto.date);
        updateData.date = dateObj;
        updateData.year = dateObj.getFullYear();
      }

      if (dto.isActive !== undefined) {
        updateData.is_active = dto.isActive;
      }

      const [updatedCount] = await this.holidayModel.update(updateData, {
        where: { id },
      });

      if (!updatedCount) {
        throw new NotFoundException('Holiday not found');
      }

      return this.findOne(span, id);
    } finally {
      childSpan.finish();
    }
  }

  async removeHoliday(span: opentracing.Span, id: number): Promise<void> {
    const childSpan = span.tracer().startSpan('remove-holiday', {
      childOf: span,
    });

    try {
      const deletedCount = await this.holidayModel.destroy({ where: { id } });
      if (!deletedCount) {
        throw new NotFoundException('Holiday not found');
      }
    } finally {
      childSpan.finish();
    }
  }
}
