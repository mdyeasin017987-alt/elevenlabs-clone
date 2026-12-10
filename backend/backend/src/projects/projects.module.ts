import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { VoicesModule } from '../voices/voices.module.js';
import { HistoryModule } from '../history/history.module.js';

@Module({
  imports: [VoicesModule, HistoryModule],
  controllers: [ProjectsController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
