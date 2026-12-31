import { Logger } from '@nestjs/common';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

import { QUEUE, TTS_JOB } from '../queue.constants.js';
import { TtsService } from '../../../tts/tts.service.js';

interface GenerateTtsJobData {
  generationId: string;
}

@Processor(QUEUE.AUDIO, {
  concurrency: 2,
})
export class TtsQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(TtsQueueProcessor.name);

  constructor(
    private readonly ttsService: TtsService,
  ) {
    super();
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<GenerateTtsJobData> | undefined) {
    if (!job) return;
    try {
      await this.ttsService.failInterrupted(job.data.generationId);
    } catch (error) {
      this.logger.error(`Could not mark ${job.data.generationId} as failed`, error);
    }
  }

  async process(job: Job<GenerateTtsJobData>): Promise<void> {
    if (job.name !== TTS_JOB.GENERATE) {
      throw new Error(`Unsupported TTS job: ${job.name}`);
    }

    const { generationId } = job.data;

    this.logger.log(`Starting TTS generation: ${generationId}`);

    await this.ttsService.processGeneration(generationId);

    this.logger.log(`Finished TTS job: ${generationId}`);
  }
}
