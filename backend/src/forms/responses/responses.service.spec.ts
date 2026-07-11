import { ResponsesService } from './responses.service';

describe('ResponsesService.exportCsv', () => {
  let service: ResponsesService;
  let prisma: {
    form: { findUnique: jest.Mock };
    formField: { findMany: jest.Mock };
    formResponse: { findMany: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      form: { findUnique: jest.fn() },
      formField: { findMany: jest.fn() },
      formResponse: { findMany: jest.fn() },
    };
    service = new ResponsesService(prisma as never);
  });

  it('builds a CSV with escaping and formula-injection guarding', async () => {
    prisma.form.findUnique.mockResolvedValue({
      id: 'form-1',
      ownerId: 'user-1',
    });
    prisma.formField.findMany.mockResolvedValue([
      { id: 'f1', label: 'Name' },
      { id: 'f2', label: 'Comment' },
    ]);
    prisma.formResponse.findMany.mockResolvedValue([
      {
        id: 'r1',
        createdAt: new Date('2026-04-05T10:00:00.000Z'),
        durationMs: 4200,
        answers: [
          { fieldId: 'f1', value: 'Alice' },
          { fieldId: 'f2', value: 'Hello, world' },
        ],
      },
      {
        id: 'r2',
        createdAt: new Date('2026-04-06T10:00:00.000Z'),
        durationMs: null,
        answers: [{ fieldId: 'f1', value: '=SUM(A1)' }],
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
});
