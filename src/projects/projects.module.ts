import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { VoicesModule } from 'src/voices/voices.module';
import { HistoryModule } from 'src/history/history.module';

@Module({
  imports: [VoicesModule, HistoryModule],
  controllers: [ProjectsController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
