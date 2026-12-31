import { Global, Module } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';

// Global: the app-wide JWT guard needs it as well as AuthService.
@Global()
@Module({
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
