
import { Module } from '@nestjs/common';

import { VoicesController } from './voices.controller.js';
import { VoicesService } from './voices.service.js';
import { Maya3VoiceService } from './maya3-voice.service.js';

@Module({
  controllers: [VoicesController],
  providers: [
    VoicesService,
    Maya3VoiceService,
  ],
  exports: [
    VoicesService,
    Maya3VoiceService,
  ],
})
export class VoicesModule {}
