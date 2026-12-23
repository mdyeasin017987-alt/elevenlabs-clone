import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE} from './constants/queue.constants.ts


@Module({
  imports: [
    BullModule.registerQueue({ name:QUEUE.AUDIO }),
  ],
})
export class QueueModule {}
