// fx.controller.ts
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { FxPurposeService } from '../../services/fx-purpose/fx-purpose.service';
import { FxDocumentService } from '../../services/fx-document/fx-document.service';
import { JwtGuard } from 'src/auth/jwt.guard';

@Controller('fx')
export class FxController {
  constructor(
    private readonly purposeService: FxPurposeService,
    private readonly documentService: FxDocumentService,
  ) {}

  // Purposes
  @UseGuards(JwtGuard)
  @Post('purpose')
  createPurpose(@Req() req: Request, @Body() body) {
    const userId = (req as any).user?.sub;
    body.created_by = userId;
    body.updated_by = userId;

    return this.purposeService.createPurpose(body);
  }

  @Get('purposes')
  getAllPurposes() {
    return this.purposeService.getAllPurposes();
  }

  // Documents
  @UseGuards(JwtGuard)
  @Post('document')
  createDocument(@Req() req: Request, @Body() body) {
    const userId = (req as any).user?.sub;
    body.created_by = userId;
    body.updated_by = userId;
    return this.documentService.createDocument(body);
  }

  @Get('documents')
  getAllDocuments() {
    return this.documentService.getAllDocuments();
  }
}
