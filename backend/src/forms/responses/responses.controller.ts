import {
  Controller,
  Get,
  Header,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../../auth/authenticated-request';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { ResponsesService } from './responses.service';

@ApiTags('responses')
@ApiBearerAuth()
@Controller('v1/forms/:formId/responses')
@UseGuards(JwtAuthGuard)
export class ResponsesController {
  constructor(private readonly responses: ResponsesService) {}

  @Get()
  async list(
    @Param('formId') formId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('query') query = '',
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;

    return this.responses.listResponses({
      formId,
      userId,
      page: Number(page),
      limit: Number(limit),
      query,
    });
  }

  @Get('export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCsv(
    @Param('formId') formId: string,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userId = req.user.sub;
    const csv = await this.responses.exportCsv({ formId, userId });

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="form-${formId}-responses.csv"`,
    );

    return csv;
  }

  @Get(':responseId')
  async detail(
    @Param('formId') formId: string,
    @Param('responseId') responseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user.sub;

    return this.responses.getResponseDetail({ formId, responseId, userId });
  }
}
