import { Module } from '@nestjs/common';

import { AudioStorageService } from '../tts/audio-storage.service.js';

import { VoicesController } from './voices.controller.js';
import { VoiceClonesController } from './voice-clones.controller.js';

import { VoicesService } from './voices.service.js';
import { VoiceClonesService } from './voice-clones.service.js';
import { Maya3VoiceService } from './maya3-voice.service.js';

@Module({
  controllers: [
    // Must stay first, otherwise GET /voices/:id captures /voices/clones.
    VoiceClonesController,
    VoicesController,
  ],
  providers: [
    VoicesService,
    VoiceClonesService,
    Maya3VoiceService,
    AudioStorageService,
  ],
  exports: [
    VoicesService,
    VoiceClonesService,
    Maya3VoiceService,
  ],
})
export class VoicesModule {}
