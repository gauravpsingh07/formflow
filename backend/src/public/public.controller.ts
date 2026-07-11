import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicService, type SubmitFormPayload } from './public.service';

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('forms/:slug')
  getPublicForm(@Param('slug') slug: string) {
    return this.publicService.getPublicFormBySlug(slug);
  }

  @Post('forms/:slug/submit')
  submit(@Param('slug') slug: string, @Body() body: SubmitFormPayload) {
    return this.publicService.submitBySlug(slug, body);
  }
}
