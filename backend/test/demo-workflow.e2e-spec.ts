import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { WebhooksService } from '../src/webhooks/webhooks.service';

describe('Interview-critical workflow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let server: Server;

  const email = `demo-workflow-${Date.now()}@example.com`;
  const secondEmail = `demo-workflow-second-${Date.now()}@example.com`;
  const password = 'synthetic-demo-password';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(WebhooksService)
      .useValue({
        emitForOwner: jest.fn().mockResolvedValue(undefined),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);
    server = app.getHttpServer() as Server;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [email, secondEmail] } },
    });
    await app.close();
  });

  it('registers, builds, publishes, submits, reviews, exports, and analyzes a synthetic form', async () => {
    const registration = await request(server)
      .post('/v1/auth/register')
      .send({ email, password })
      .expect(201);

    expect(registration.body.accessToken).toEqual(expect.any(String));
    expect(registration.body.refreshToken).toEqual(expect.any(String));

    const login = await request(server)
      .post('/v1/auth/login')
      .send({ email, password })
      .expect(201);
    const accessToken = login.body.accessToken as string;
    const authorize = { Authorization: `Bearer ${accessToken}` };

    const createdForm = await request(server)
      .post('/v1/forms')
      .set(authorize)
      .send({
        title: 'Community Resource Follow-Up — Synthetic Test',
        description:
          'Synthetic workflow data only; no real participant or health information.',
      })
      .expect(201);
    const formId = createdForm.body.id as string;
    const slug = createdForm.body.slug as string;

    const participantField = await request(server)
      .post(`/v1/forms/${formId}/fields`)
      .set(authorize)
      .send({
        type: 'TEXT',
        label: 'Participant code',
        required: true,
      })
      .expect(201);

    const dateField = await request(server)
      .post(`/v1/forms/${formId}/fields`)
      .set(authorize)
      .send({
        type: 'DATE',
        label: 'Best follow-up date',
        required: false,
      })
      .expect(201);

    const checkboxField = await request(server)
      .post(`/v1/forms/${formId}/fields`)
      .set(authorize)
      .send({
        type: 'CHECKBOX',
        label: 'Requested support',
        required: true,
        options: ['Food', 'Transportation', 'Other'],
      })
      .expect(201);

    await request(server)
      .post(`/v1/forms/${formId}/publish`)
      .set(authorize)
      .expect(201);

    const publicForm = await request(server)
      .get(`/public/forms/${slug}`)
      .expect(200);
    expect(publicForm.body.fields).toHaveLength(3);

    const participantFieldId = participantField.body.id as string;
    const dateFieldId = dateField.body.id as string;
    const checkboxFieldId = checkboxField.body.id as string;

    const missingRequired = await request(server)
      .post(`/public/forms/${slug}/submit`)
      .send({
        answers: {
          [dateFieldId]: '2026-08-15',
        },
      })
      .expect(400);
    expect(String(missingRequired.body.message)).toContain('Participant code');

    const submission = await request(server)
      .post(`/public/forms/${slug}/submit`)
      .send({
        answers: {
          [participantFieldId]: 'SYN-001',
          [dateFieldId]: '2026-08-15',
          [checkboxFieldId]: ['Food', 'Transportation'],
        },
        meta: {
          startedAt: new Date(Date.now() - 2_000).toISOString(),
        },
      })
      .expect(201);
    const responseId = submission.body.responseId as string;

    const responseList = await request(server)
      .get(`/v1/forms/${formId}/responses?query=SYN-001`)
      .set(authorize)
      .expect(200);
    expect(responseList.body.total).toBe(1);
    expect(responseList.body.items[0].id).toBe(responseId);

    const responseDetail = await request(server)
      .get(`/v1/forms/${formId}/responses/${responseId}`)
      .set(authorize)
      .expect(200);
    expect(responseDetail.body.answers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          value: 'SYN-001',
          field: expect.objectContaining({
            label: 'Participant code',
            type: 'TEXT',
          }),
        }),
        expect.objectContaining({
          value: JSON.stringify(['Food', 'Transportation']),
          field: expect.objectContaining({
            label: 'Requested support',
            type: 'CHECKBOX',
          }),
        }),
      ]),
    );

    const csv = await request(server)
      .get(`/v1/forms/${formId}/responses/export`)
      .set(authorize)
      .expect('Content-Type', /text\/csv/)
      .expect(200);
    expect(csv.text).toContain('Participant code');
    expect(csv.text).toContain('SYN-001');

    const analytics = await request(server)
      .get(`/v1/forms/${formId}/analytics?days=14`)
      .set(authorize)
      .expect(200);
    expect(analytics.body.summary).toEqual(
      expect.objectContaining({
        totalResponses: 1,
        responsesInRange: 1,
        completionRatePercent: 100,
        totalFields: 3,
        requiredFields: 2,
      }),
    );

    await request(server)
      .delete(`/v1/forms/${formId}/fields/${participantFieldId}`)
      .set(authorize)
      .expect(200);

    const historicalDetail = await request(server)
      .get(`/v1/forms/${formId}/responses/${responseId}`)
      .set(authorize)
      .expect(200);
    expect(historicalDetail.body.answers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          value: 'SYN-001',
          field: expect.objectContaining({
            label: 'Participant code',
            type: 'TEXT',
          }),
        }),
      ]),
    );

    const historicalCsv = await request(server)
      .get(`/v1/forms/${formId}/responses/export`)
      .set(authorize)
      .expect(200);
    expect(historicalCsv.text).toContain('Participant code');
    expect(historicalCsv.text).toContain('SYN-001');

    const sharedSlug = `cross-owner-shared-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const ownerOneUpdate = await request(server)
      .patch(`/v1/forms/${formId}`)
      .set(authorize)
      .send({ slug: sharedSlug })
      .expect(200);
    expect(ownerOneUpdate.body.slug).toBe(sharedSlug);

    const secondRegistration = await request(server)
      .post('/v1/auth/register')
      .send({ email: secondEmail, password })
      .expect(201);
    const secondAuthorize = {
      Authorization: `Bearer ${secondRegistration.body.accessToken as string}`,
    };

    const secondForm = await request(server)
      .post('/v1/forms')
      .set(secondAuthorize)
      .send({ title: 'Second owner synthetic form' })
      .expect(201);

    const slugConflict = await request(server)
      .patch(`/v1/forms/${secondForm.body.id as string}`)
      .set(secondAuthorize)
      .send({ slug: sharedSlug })
      .expect(409);
    expect(String(slugConflict.body.message)).toContain(
      'slug is already in use',
    );
  });
});
