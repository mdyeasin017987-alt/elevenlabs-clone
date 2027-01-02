
import { Module } from '@nestjs/common';

import { VoicesController } from './voices.controller.js';
import { VoicesService } from './voices.service.js';
import { VoiceClonesController } from './voice-clones.controller.js';
import { VoiceClonesService } from './voice-clones.service.js';
import { Maya3VoiceService } from './maya3-voice.service.js';

@Module({
  controllers: [
  VoicesController,
  VoiceClonesController,
],

providers: [
  VoicesService,
  Maya3VoiceService,
  VoiceClonesService,
],

exports: [
  VoicesService,
  Maya3VoiceService,
  VoiceClonesService,
],
})
export class VoicesModule {}
