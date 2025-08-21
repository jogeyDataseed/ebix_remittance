import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FxPurposeService } from '../../services/fx-purpose/fx-purpose.service';
import { FxDocumentService } from '../../services/fx-document/fx-document.service';
import { JwtGuard } from '../../../auth/jwt.guard';
import { Request } from 'express';

@Controller('fx')
export class FxController {
  constructor(
    private readonly purposeService: FxPurposeService,
    private readonly documentService: FxDocumentService,
  ) {}

  // -------------------- PURPOSE --------------------

  // @UseGuards(JwtGuard)
  @Post('purpose')
  async createPurpose(@Req() req: Request, @Body() body) {
    try {
      const userId = (req as any).user?.sub;
      body.created_by = userId;
      body.updated_by = userId;

      const purpose = await this.purposeService.createPurpose(body);

      return {
        statusCode: HttpStatus.CREATED,
        message: 'Purpose created successfully',
        data: purpose,
      };
    } catch (error) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message: 'Purpose cannot be created',
          error: error.message || 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
  }

  @UseGuards(JwtGuard)
  @Put('purpose/:id')
  async updatePurpose(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body,
  ) {
    try {
      const userId = (req as any).user?.sub;
      body.updated_by = userId;

      const updated = await this.purposeService.updatePurpose(id, body);
      return {
        statusCode: HttpStatus.OK,
        message: 'Purpose updated successfully',
        data: updated,
      };
    } catch (error) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message: 'Purpose cannot be updated',
          error: error.message || 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
  }

  @Get('purposes')
  async getAllPurposes() {
    try {
      const purposes = await this.purposeService.getAllPurposes();
      return {
        statusCode: HttpStatus.OK,
        message: 'Purposes fetched successfully',
        data: purposes,
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @UseGuards(JwtGuard)
  @Delete('purpose/:id')
  async deletePurpose(@Param('id') id: string) {
    try {
      await this.purposeService.deletePurpose(id);
      return {
        statusCode: HttpStatus.OK,
        message: 'Purpose deleted successfully',
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  // -------------------- DOCUMENT --------------------

  @UseGuards(JwtGuard)
  @Post('document')
  async createDocument(@Req() req: Request, @Body() body) {
    try {
      const userId = (req as any).user?.sub;
      body.created_by = userId;
      body.updated_by = userId;

      const doc = await this.documentService.createDocument(body);
      return {
        statusCode: HttpStatus.CREATED,
        message: 'Document created successfully',
        data: doc,
      };
    } catch (error) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message: 'Document cannot be created',
          error: error.message || 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
  }

  @UseGuards(JwtGuard)
  @Put('document/:id')
  async updateDocument(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body,
  ) {
    try {
      const userId = (req as any).user?.sub;
      body.updated_by = userId;

      const updatedDoc = await this.documentService.updateDocument(id, body);
      return {
        statusCode: HttpStatus.OK,
        message: 'Document updated successfully',
        data: updatedDoc,
      };
    } catch (error) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          message: 'Document cannot be updated',
          error: error.message || 'Conflict',
        },
        HttpStatus.CONFLICT,
      );
    }
  }

  @UseGuards(JwtGuard)
  @Delete('document/:id')
  async deleteDocument(@Param('id') id: string) {
    try {
      await this.documentService.deleteDocument(id);
      return {
        statusCode: HttpStatus.OK,
        message: 'Document deleted successfully',
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Get('documents')
  async getAllDocuments() {
    try {
      const documents = await this.documentService.getAllDocuments();
      return {
        statusCode: HttpStatus.OK,
        message: 'Documents fetched successfully',
        data: documents,
      };
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
