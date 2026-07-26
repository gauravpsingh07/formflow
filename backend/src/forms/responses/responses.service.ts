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
      select: { id: true, label: true, order: true },
    });

    const responses = await this.prisma.formResponse.findMany({
      where: { formId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        createdAt: true,
        durationMs: true,
        answers: {
          select: {
            fieldIdSnapshot: true,
            fieldLabelSnapshot: true,
            fieldOrderSnapshot: true,
            value: true,
          },
        },
      },
    });

    const currentFieldIds = new Set(fields.map((field) => field.id));
    const historicalFields = new Map<
      string,
      { id: string; label: string; order: number }
    >();

    for (const response of responses) {
      for (const answer of response.answers) {
        if (currentFieldIds.has(answer.fieldIdSnapshot)) continue;

        const existing = historicalFields.get(answer.fieldIdSnapshot);
        if (!existing || answer.fieldOrderSnapshot < existing.order) {
          historicalFields.set(answer.fieldIdSnapshot, {
            id: answer.fieldIdSnapshot,
            label: answer.fieldLabelSnapshot,
            order: answer.fieldOrderSnapshot,
          });
        }
      }
    }

    const exportFields = [...fields, ...historicalFields.values()].sort(
      (left, right) =>
        left.order - right.order || left.id.localeCompare(right.id),
    );

    const header = [
      'Response ID',
      'Submitted At',
      'Duration (ms)',
      ...exportFields.map((field) => field.label),
    ];

    const rows = responses.map((response) => {
      const valueByField = new Map(
        response.answers.map((answer) => [
          answer.fieldIdSnapshot,
          answer.value ?? '',
        ]),
      );

      return [
        response.id,
        response.createdAt.toISOString(),
        response.durationMs?.toString() ?? '',
        ...exportFields.map((field) => valueByField.get(field.id) ?? ''),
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
            fieldIdSnapshot: true,
            fieldLabelSnapshot: true,
            fieldTypeSnapshot: true,
            fieldOptionsSnapshot: true,
            fieldOrderSnapshot: true,
            fieldRequiredSnapshot: true,
            value: true,
          },
        },
      },
    });

    if (!response) throw new NotFoundException('Response not found');

    // Preserve the field ordering as it was when this response was submitted.
    const answers = [...response.answers].sort((a, b) => {
      return a.fieldOrderSnapshot - b.fieldOrderSnapshot;
    });

    return {
      id: response.id,
      formId: response.formId,
      createdAt: response.createdAt,
      durationMs: response.durationMs,
      answers: answers.map((a) => ({
        id: a.id,
        fieldId: a.fieldIdSnapshot,
        value: a.value,
        field: {
          id: a.fieldIdSnapshot,
          label: a.fieldLabelSnapshot,
          type: a.fieldTypeSnapshot,
          options: a.fieldOptionsSnapshot,
          required: a.fieldRequiredSnapshot,
          order: a.fieldOrderSnapshot,
        },
      })),
    };
  }
}
