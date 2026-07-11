import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../../auth/authenticated-request';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('v1/forms/:formId/analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  getAnalytics(
    @Param('formId') formId: string,
    @Query('days') days = '14',
    @Req() req: AuthenticatedRequest,
  ) {
    return this.analytics.getFormAnalytics(formId, req.user.sub, Number(days));
  }
}
