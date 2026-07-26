import { ResponsesService } from './responses.service';

describe('ResponsesService', () => {
  let service: ResponsesService;
  let prisma: {
    form: { findUnique: jest.Mock };
    formField: { findMany: jest.Mock };
    formResponse: { findMany: jest.Mock; findFirst: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      form: { findUnique: jest.fn() },
      formField: { findMany: jest.fn() },
      formResponse: { findMany: jest.fn(), findFirst: jest.fn() },
    };
    service = new ResponsesService(prisma as never);
  });

  it('builds a CSV with escaping and formula-injection guarding', async () => {
    prisma.form.findUnique.mockResolvedValue({
      id: 'form-1',
      ownerId: 'user-1',
    });
    prisma.formField.findMany.mockResolvedValue([
      { id: 'f1', label: 'Name', order: 0 },
      { id: 'f2', label: 'Comment', order: 1 },
    ]);
    prisma.formResponse.findMany.mockResolvedValue([
      {
        id: 'r1',
        createdAt: new Date('2026-04-05T10:00:00.000Z'),
        durationMs: 4200,
        answers: [
          {
            fieldIdSnapshot: 'f1',
            fieldLabelSnapshot: 'Name',
            fieldOrderSnapshot: 0,
            value: 'Alice',
          },
          {
            fieldIdSnapshot: 'f2',
            fieldLabelSnapshot: 'Comment',
            fieldOrderSnapshot: 1,
            value: 'Hello, world',
          },
        ],
      },
      {
        id: 'r2',
        createdAt: new Date('2026-04-06T10:00:00.000Z'),
        durationMs: null,
        answers: [
          {
            fieldIdSnapshot: 'f1',
            fieldLabelSnapshot: 'Name',
            fieldOrderSnapshot: 0,
            value: '=SUM(A1)',
          },
        ],
      },
    ]);

    const csv = await service.exportCsv({ formId: 'form-1', userId: 'user-1' });
    const lines = csv.trimEnd().split('\r\n');

    expect(lines[0]).toBe(
      'Response ID,Submitted At,Duration (ms),Name,Comment',
    );
    expect(lines[1]).toBe(
      'r1,2026-04-05T10:00:00.000Z,4200,Alice,"Hello, world"',
    );
    // Empty duration, formula guarded with a leading quote, missing f2 cell.
    expect(lines[2]).toBe("r2,2026-04-06T10:00:00.000Z,,'=SUM(A1),");
  });

  it('keeps deleted-field snapshots and values in CSV exports', async () => {
    prisma.form.findUnique.mockResolvedValue({
      id: 'form-1',
      ownerId: 'user-1',
    });
    prisma.formField.findMany.mockResolvedValue([
      { id: 'current-field', label: 'Current question', order: 1 },
    ]);
    prisma.formResponse.findMany.mockResolvedValue([
      {
        id: 'r1',
        createdAt: new Date('2026-04-05T10:00:00.000Z'),
        durationMs: null,
        answers: [
          {
            fieldIdSnapshot: 'deleted-field',
            fieldLabelSnapshot: 'Participant code',
            fieldOrderSnapshot: 0,
            value: 'SYN-001',
          },
          {
            fieldIdSnapshot: 'current-field',
            fieldLabelSnapshot: 'Current question',
            fieldOrderSnapshot: 1,
            value: 'Current value',
          },
        ],
      },
    ]);

    const csv = await service.exportCsv({ formId: 'form-1', userId: 'user-1' });

    expect(csv).toContain('Duration (ms),Participant code,Current question');
    expect(csv).toContain('SYN-001');
  });

  it('returns snapshot context when the original field was deleted', async () => {
    prisma.form.findUnique.mockResolvedValue({
      id: 'form-1',
      ownerId: 'user-1',
    });
    prisma.formResponse.findFirst.mockResolvedValue({
      id: 'r1',
      formId: 'form-1',
      createdAt: new Date('2026-04-05T10:00:00.000Z'),
      durationMs: null,
      answers: [
        {
          id: 'answer-1',
          fieldId: null,
          fieldIdSnapshot: 'deleted-field',
          fieldLabelSnapshot: 'Participant code',
          fieldTypeSnapshot: 'TEXT',
          fieldOptionsSnapshot: null,
          fieldOrderSnapshot: 0,
          fieldRequiredSnapshot: true,
          value: 'SYN-001',
        },
      ],
    });

    const detail = await service.getResponseDetail({
      formId: 'form-1',
      responseId: 'r1',
      userId: 'user-1',
    });

    expect(detail.answers).toEqual([
      {
        id: 'answer-1',
        fieldId: 'deleted-field',
        value: 'SYN-001',
        field: {
          id: 'deleted-field',
          label: 'Participant code',
          type: 'TEXT',
          options: null,
          required: true,
          order: 0,
        },
      },
    ]);
  });

  it('returns submitted snapshots after the live field is changed', async () => {
    prisma.form.findUnique.mockResolvedValue({
      id: 'form-1',
      ownerId: 'user-1',
    });
    prisma.formResponse.findFirst.mockResolvedValue({
      id: 'r1',
      formId: 'form-1',
      createdAt: new Date('2026-04-05T10:00:00.000Z'),
      durationMs: null,
      answers: [
        {
          id: 'answer-1',
          fieldId: 'field-1',
          fieldIdSnapshot: 'field-1',
          fieldLabelSnapshot: 'Original resource need',
          fieldTypeSnapshot: 'SELECT',
          fieldOptionsSnapshot: ['Food', 'Housing'],
          fieldOrderSnapshot: 1,
          fieldRequiredSnapshot: true,
          value: 'Food',
          field: {
            id: 'field-1',
            label: 'Renamed resource question',
            type: 'SELECT',
            options: ['Transportation', 'Other'],
            required: false,
            order: 8,
          },
        },
      ],
    });

    const detail = await service.getResponseDetail({
      formId: 'form-1',
      responseId: 'r1',
      userId: 'user-1',
    });

    expect(detail.answers[0]).toEqual({
      id: 'answer-1',
      fieldId: 'field-1',
      value: 'Food',
      field: {
        id: 'field-1',
        label: 'Original resource need',
        type: 'SELECT',
        options: ['Food', 'Housing'],
        required: true,
        order: 1,
      },
    });
  });
});
