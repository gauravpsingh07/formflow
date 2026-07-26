import { BadRequestException } from '@nestjs/common';
import { PublicService } from './public.service';

describe('PublicService submissions', () => {
  let service: PublicService;
  let prisma: {
    form: { findFirst: jest.Mock };
    $transaction: jest.Mock;
  };
  let tx: {
    formResponse: { create: jest.Mock };
    formAnswer: { createMany: jest.Mock };
  };
  let webhooks: { emitForOwner: jest.Mock };

  beforeEach(() => {
    tx = {
      formResponse: {
        create: jest.fn().mockResolvedValue({
          id: 'response-1',
          createdAt: new Date('2026-07-26T12:00:00.000Z'),
        }),
      },
      formAnswer: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    prisma = {
      form: { findFirst: jest.fn() },
      $transaction: jest.fn(
        (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
      ),
    };
    webhooks = { emitForOwner: jest.fn().mockResolvedValue(undefined) };
    service = new PublicService(prisma as never, webhooks as never);
  });

  it('rejects an invalid calendar date with a readable error', async () => {
    prisma.form.findFirst.mockResolvedValue(
      publishedForm([
        {
          id: 'date-1',
          label: 'Best follow-up date',
          type: 'DATE',
          required: true,
          order: 0,
          options: null,
        },
      ]),
    );

    await expect(
      service.submitBySlug('demo-form', {
        answers: { 'date-1': '2026-02-30' },
      }),
    ).rejects.toThrow(
      'Best follow-up date must be a valid date in YYYY-MM-DD format',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects checkbox values that are not configured options', async () => {
    prisma.form.findFirst.mockResolvedValue(
      publishedForm([
        {
          id: 'support-1',
          label: 'Requested support',
          type: 'CHECKBOX',
          required: true,
          order: 0,
          options: ['Food', 'Transportation'],
        },
      ]),
    );

    await expect(
      service.submitBySlug('demo-form', {
        answers: { 'support-1': ['Food', 'Unknown'] },
      }),
    ).rejects.toThrow(
      'Requested support contains an invalid checkbox option: Unknown',
    );
  });

  it('rejects an empty required checkbox using the field label', async () => {
    prisma.form.findFirst.mockResolvedValue(
      publishedForm([
        {
          id: 'support-1',
          label: 'Requested support',
          type: 'CHECKBOX',
          required: true,
          order: 0,
          options: ['Food'],
        },
      ]),
    );

    await expect(
      service.submitBySlug('demo-form', {
        answers: { 'support-1': [] },
      }),
    ).rejects.toThrow('Missing required field: Requested support');
  });

  it('stores valid checkbox values as canonical JSON with field snapshots', async () => {
    prisma.form.findFirst.mockResolvedValue(
      publishedForm([
        {
          id: 'support-1',
          label: 'Requested support',
          type: 'CHECKBOX',
          required: true,
          order: 3,
          options: ['Food', 'Transportation', 'Other'],
        },
      ]),
    );

    const result = await service.submitBySlug('demo-form', {
      answers: {
        'support-1': ['Transportation', 'Food', 'Transportation'],
      },
    });

    expect(tx.formAnswer.createMany).toHaveBeenCalledWith({
      data: [
        {
          responseId: 'response-1',
          fieldId: 'support-1',
          fieldIdSnapshot: 'support-1',
          fieldLabelSnapshot: 'Requested support',
          fieldTypeSnapshot: 'CHECKBOX',
          fieldOptionsSnapshot: ['Food', 'Transportation', 'Other'],
          fieldOrderSnapshot: 3,
          fieldRequiredSnapshot: true,
          value: JSON.stringify(['Food', 'Transportation']),
        },
      ],
    });
    expect(result).toEqual({ ok: true, responseId: 'response-1' });
    expect(webhooks.emitForOwner).toHaveBeenCalledWith(
      'owner-1',
      'RESPONSE_CREATED',
      expect.objectContaining({
        formId: 'form-1',
        responseId: 'response-1',
      }),
    );
  });

  it('rejects a scalar checkbox answer rather than storing it ambiguously', async () => {
    prisma.form.findFirst.mockResolvedValue(
      publishedForm([
        {
          id: 'support-1',
          label: 'Requested support',
          type: 'CHECKBOX',
          required: true,
          order: 0,
          options: ['Food'],
        },
      ]),
    );

    await expect(
      service.submitBySlug('demo-form', {
        answers: { 'support-1': 'Food' },
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.submitBySlug('demo-form', {
        answers: { 'support-1': 'Food' },
      }),
    ).rejects.toThrow('Requested support must be an array of checkbox options');
  });
});

function publishedForm(fields: Array<Record<string, unknown>>) {
  return {
    id: 'form-1',
    ownerId: 'owner-1',
    title: 'Synthetic demo',
    fields,
  };
}
