import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';

import { AudioStorageService } from '../tts/audio-storage.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, AudioStorageService],
  exports: [UsersService],
})
export class UsersModule {}
