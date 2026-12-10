import { Module } from '@nestjs/common';
import { TtsController } from './tts.controller';
import { TtsService } from './tts.service';
import { Maya3Service } from './maya3.service';
import { AudioStorageService } from './audio-storage.service';
import { ModelsModule } from 'src/models/models.module';
import { VoicesModule } from 'src/voices/voices.module';
import { UsageModule } from 'src/usage/usage.module';

@Module({
  imports: [ModelsModule, VoicesModule, UsageModule],
  controllers: [TtsController],
  providers: [TtsService, Maya3Service, AudioStorageService],
  exports: [AudioStorageService, TtsService],
})
export class TtsModule {}
