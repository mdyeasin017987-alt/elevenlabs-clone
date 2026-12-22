import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller.js';
import { UsersModule } from '../users/users.module.js';

import { AudioStorageService } from '../tts/audio-storage.service.js';

@Module({
  imports: [UsersModule],
  controllers: [AdminController],
  providers: [AudioStorageService],
})
export class AdminModule {}
