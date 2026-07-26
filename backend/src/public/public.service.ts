import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FieldType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { WebhooksService } from '../webhooks/webhooks.service';

export type SubmitFormPayload = {
  answers?: Record<string, unknown>;
  meta?: {
    startedAt?: unknown;
  };
};

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly webhooks: WebhooksService,
  ) {}

  async getPublicFormBySlug(slug: string) {
    const form = await this.prisma.form.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        title: true,
        description: true,
        slug: true,
        status: true,
        publishedAt: true,
        fields: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            type: true,
            label: true,
            required: true,
            order: true,
            placeholder: true,
            options: true,
          },
        },
      },
    });

    if (!form) throw new NotFoundException('Form not found');
    return form;
  }

  async submitBySlug(slug: string, body: SubmitFormPayload) {
    const answersObj = body?.answers;
    if (
      !answersObj ||
      typeof answersObj !== 'object' ||
      Array.isArray(answersObj)
    ) {
      throw new BadRequestException(
        'Invalid payload: expected { answers: { [fieldId]: value } }',
      );
    }

    const form = await this.prisma.form.findFirst({
      where: { slug, status: 'PUBLISHED' },
      select: {
        id: true,
        ownerId: true,
        title: true,
        fields: {
          select: {
            id: true,
            label: true,
            required: true,
            type: true,
            options: true,
            order: true,
          },
        },
      },
    });

    if (!form) throw new NotFoundException('Form not found');

    for (const f of form.fields) {
      const v = answersObj[f.id];
      const empty = this.isEmpty(v);
      if (!f.required && empty) continue;
      if (empty) {
        throw new BadRequestException(`Missing required field: ${f.label}`);
      }

      this.validateFieldValue(f, v);
    }

    const durationMs = this.getDurationMs(body.meta?.startedAt);

    const result = await this.prisma.$transaction(async (tx) => {
      const response = await tx.formResponse.create({
        data: {
          formId: form.id,
          durationMs,
        },
        select: { id: true, createdAt: true },
      });

      const fieldsById = new Map(form.fields.map((field) => [field.id, field]));

      const answers = Object.entries(answersObj)
        .filter(([fieldId]) => fieldsById.has(fieldId))
        .map(([fieldId, value]) => {
          const field = fieldsById.get(fieldId)!;

          return {
            responseId: response.id,
            fieldId,
            fieldIdSnapshot: field.id,
            fieldLabelSnapshot: field.label,
            fieldTypeSnapshot: field.type,
            fieldOrderSnapshot: field.order,
            fieldRequiredSnapshot: field.required,
            ...(field.options === null
              ? {}
              : {
                  fieldOptionsSnapshot: field.options as Prisma.InputJsonValue,
                }),
            value: this.serializeFieldValue(field, value),
          };
        });

      if (answers.length) {
        await tx.formAnswer.createMany({ data: answers });
      }

      return { ok: true, responseId: response.id };
    });

    void this.webhooks.emitForOwner(form.ownerId, 'RESPONSE_CREATED', {
      formId: form.id,
      formTitle: form.title,
      responseId: result.responseId,
      submittedAt: new Date().toISOString(),
    });

    return result;
  }

  private isEmpty(value: unknown) {
    return (
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0)
    );
  }

  private getDurationMs(startedAt: unknown) {
    if (typeof startedAt !== 'string') return null;

    const started = new Date(startedAt);
    if (Number.isNaN(started.getTime())) return null;

    const duration = Date.now() - started.getTime();
    if (duration <= 0) return null;

    return duration;
  }

  private validateFieldValue(
    field: { type: FieldType; label: string; options?: unknown },
    value: unknown,
  ) {
    if (this.isEmpty(value)) return;

    if (field.type === 'NUMBER' && Number.isNaN(Number(value))) {
      throw new BadRequestException(`Field "${field.label}" must be a number`);
    }

    if (field.type === 'EMAIL') {
      const email = String(value);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new BadRequestException(
          `Field "${field.label}" must be an email`,
        );
      }
    }

    if (field.type === 'SELECT' || field.type === 'RADIO') {
      const options = this.getStringOptions(field.options);
      if (options.length && !options.includes(String(value))) {
        throw new BadRequestException(
          `Field "${field.label}" has an invalid option`,
        );
      }
    }

    if (field.type === 'DATE') {
      const dateValue = typeof value === 'string' ? value : '';
      const parsed = new Date(`${dateValue}T00:00:00.000Z`);
      const isValidDate =
        /^\d{4}-\d{2}-\d{2}$/.test(dateValue) &&
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === dateValue;

      if (!isValidDate) {
        throw new BadRequestException(
          `Field ${field.label} must be a valid date in YYYY-MM-DD format`,
        );
      }
    }

    if (field.type === 'CHECKBOX') {
      if (
        !Array.isArray(value) ||
        value.some((option) => typeof option !== 'string')
      ) {
        throw new BadRequestException(
          `Field ${field.label} must be an array of checkbox options`,
        );
      }

      const configuredOptions = this.getStringOptions(field.options);
      const selectedOptions = value as string[];
      const invalidOption = selectedOptions.find(
        (option) => !configuredOptions.includes(option),
      );
      if (invalidOption !== undefined) {
        throw new BadRequestException(
          `Field ${field.label} contains an invalid checkbox option: ${invalidOption}`,
        );
      }
    }
  }

  private serializeFieldValue(
    field: { type: FieldType; options?: unknown },
    value: unknown,
  ) {
    if (value === undefined || value === null) return null;

    if (field.type === 'CHECKBOX') {
      const selectedOptions = new Set(value as string[]);
      const canonicalOptions = [
        ...new Set(
          this.getStringOptions(field.options).filter((option) =>
            selectedOptions.has(option),
          ),
        ),
      ];
      return JSON.stringify(canonicalOptions);
    }

    return String(value);
  }

  private getStringOptions(options: unknown) {
    return Array.isArray(options)
      ? options.filter((option): option is string => typeof option === 'string')
      : [];
  }
}
