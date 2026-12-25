import { Module } from '@nestjs/common';

import { QueueModule } from '../infrastructure/queue/queue.module.js';
import { TtsQueueProcessor } from '../infrastructure/queue/queues/tts.queue.js';

import { TtsController } from './tts.controller.js';
import { TtsService } from './tts.service.js';
import { Maya3Service } from './maya3.service.js';
import { AudioStorageService } from './audio-storage.service.js';
import { ModelsModule } from '../models/models.module.js';
import { VoicesModule } from '../voices/voices.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { FishAudioService } from './providers/fish-audio.service.js';

@Module({
  imports: [
    QueueModule,
    ModelsModule,
    VoicesModule,
    UsageModule,
  ],
  controllers: [TtsController],
  providers: [
    TtsService,
    TtsQueueProcessor,
    Maya3Service,
    FishAudioService,
    AudioStorageService,
  ],
  exports: [AudioStorageService, TtsService],
})
export class TtsModule {}
