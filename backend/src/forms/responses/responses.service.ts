import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ResponsesService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwner(formId: string, userId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId },
      select: { id: true, ownerId: true },
    });

    if (!form) throw new NotFoundException('Form not found');
    if (form.ownerId !== userId)
      throw new ForbiddenException('You do not own this form');

    return form;
  }

  async listResponses(params: {
    formId: string;
    userId: string;
    page: number;
    limit: number;
    query?: string;
  }) {
    const { formId, userId, page, limit, query } = params;

    await this.assertOwner(formId, userId);

    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const safePage = Math.max(page, 1);
    const skip = (safePage - 1) * safeLimit;

    const trimmedQuery = query?.trim();
    const where = {
      formId,
      ...(trimmedQuery
        ? {
            answers: {
              some: {
                value: {
                  contains: trimmedQuery,
                  mode: 'insensitive' as const,
                },
              },
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.formResponse.count({ where }),
      this.prisma.formResponse.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: safeLimit,
        select: {
          id: true,
          formId: true,
          createdAt: true,
          durationMs: true,
          _count: { select: { answers: true } }, // answersCount
        },
      }),
    ]);

    return {
      page: safePage,
      limit: safeLimit,
      total,
      items: items.map((r) => ({
        id: r.id,
        formId: r.formId,
        createdAt: r.createdAt,
        durationMs: r.durationMs,
        answersCount: r._count.answers,
      })),
    };
  }

  async exportCsv(params: { formId: string; userId: string }) {
    const { formId, userId } = params;

    await this.assertOwner(formId, userId);

    const fields = await this.prisma.formField.findMany({
      where: { formId },
      orderBy: { order: 'asc' },
      select: { id: true, label: true },
    });

    const responses = await this.prisma.formResponse.findMany({
      where: { formId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        createdAt: true,
        durationMs: true,
        answers: { select: { fieldId: true, value: true } },
      },
    });

    const header = [
      'Response ID',
      'Submitted At',
      'Duration (ms)',
      ...fields.map((field) => field.label),
    ];

    const rows = responses.map((response) => {
      const valueByField = new Map(
        response.answers.map((answer) => [answer.fieldId, answer.value ?? '']),
      );

      return [
        response.id,
        response.createdAt.toISOString(),
        response.durationMs?.toString() ?? '',
        ...fields.map((field) => valueByField.get(field.id) ?? ''),
      ];
    });

    return this.toCsv([header, ...rows]);
  }

  private toCsv(rows: string[][]) {
    return (
      rows
        .map((row) => row.map((cell) => this.escapeCsvCell(cell)).join(','))
        .join('\r\n') + '\r\n'
    );
  }

  private escapeCsvCell(value: string) {
    // Neutralize spreadsheet formula injection (=, +, -, @, tab/CR leads).
    const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    if (/["\r\n,]/.test(guarded)) {
      return `"${guarded.replace(/"/g, '""')}"`;
    }
    return guarded;
  }

  async getResponseDetail(params: {
    formId: string;
    responseId: string;
    userId: string;
  }) {
    const { formId, responseId, userId } = params;

    await this.assertOwner(formId, userId);

    const response = await this.prisma.formResponse.findFirst({
      where: { id: responseId, formId },
      select: {
        id: true,
        formId: true,
        createdAt: true,
        durationMs: true,
        answers: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            fieldId: true,
            value: true,
            // ✅ include field info for label/type/order, but it can be null
            field: {
              select: {
                id: true,
                label: true,
                type: true,
                required: true,
                order: true,
              },
            },
          },
        },
      },
    });

    if (!response) throw new NotFoundException('Response not found');

    // ✅ sort answers by field.order when field exists; otherwise push to bottom
    const answers = [...response.answers].sort((a, b) => {
      const ao = a.field?.order ?? 999999;
      const bo = b.field?.order ?? 999999;
      return ao - bo;
    });

    return {
      id: response.id,
      formId: response.formId,
      createdAt: response.createdAt,
      durationMs: response.durationMs,
      answers: answers.map((a) => ({
        id: a.id,
        fieldId: a.fieldId,
        value: a.value,
        field: a.field ?? null,
      })),
    };
  }
}
