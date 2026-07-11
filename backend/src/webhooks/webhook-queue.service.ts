import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, WebhookEventType } from '@prisma/client';
import { ConnectionOptions, Queue, Worker } from 'bullmq';

export type WebhookJobData = {
  userId: string;
  eventType: WebhookEventType;
  payload: Prisma.InputJsonObject;
};

const QUEUE_NAME = 'webhooks';

/**
 * Optional BullMQ-backed delivery queue. Disabled by default so the app
 * boots without Redis; enable it by setting WEBHOOK_QUEUE_ENABLED=true (and
 * a reachable REDIS_URL). When enabled, WebhooksService enqueues fan-out
 * jobs here and the in-process worker delivers them with retry/backoff;
 * when disabled, enqueue() returns false and delivery happens inline.
 */
@Injectable()
export class WebhookQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WebhookQueueService.name);
  private queue?: Queue<WebhookJobData>;
  private worker?: Worker<WebhookJobData>;
  private processor?: (data: WebhookJobData) => Promise<void>;

  get enabled() {
    return process.env.WEBHOOK_QUEUE_ENABLED === 'true';
  }

  /** WebhooksService registers the fan-out handler to avoid a DI cycle. */
  registerProcessor(processor: (data: WebhookJobData) => Promise<void>) {
    this.processor = processor;
  }

  onModuleInit() {
    if (!this.enabled) return;

    const url = process.env.REDIS_URL;
    if (!url) {
      this.logger.warn(
        'WEBHOOK_QUEUE_ENABLED is set but REDIS_URL is missing; delivering webhooks inline.',
      );
      return;
    }

    const connection = this.connectionFromUrl(url);
    this.queue = new Queue<WebhookJobData>(QUEUE_NAME, { connection });
    this.worker = new Worker<WebhookJobData>(
      QUEUE_NAME,
      async (job) => {
        if (this.processor) await this.processor(job.data);
      },
      { connection },
    );
    this.worker.on('failed', (job, err) => {
      this.logger.error(`Webhook job ${job?.id ?? '?'} failed: ${err.message}`);
    });

    this.logger.log('Webhook delivery queue enabled');
  }

  /** Returns true if the job was queued, false if the queue is disabled. */
  async enqueue(data: WebhookJobData): Promise<boolean> {
    if (!this.queue) return false;

    await this.queue.add('deliver', data, {
      attempts: 5,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: 1_000,
      removeOnFail: 5_000,
    });
    return true;
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }

  private connectionFromUrl(url: string): ConnectionOptions {
    const parsed = new URL(url);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      ...(parsed.username ? { username: parsed.username } : {}),
      ...(parsed.password ? { password: parsed.password } : {}),
    };
  }
}
