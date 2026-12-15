import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';


@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST,
        port: 6379,
      },
    }),
  ],
})
export class QueueModule {}
