import './instrument.js';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observability/observe.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';

async function bootstrap() {  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  instrument: ObserveInstrument,
rawBody: true,
});
  const config = app.get(ConfigService);

  const trustProxy = config.get<string>('TRUST_PROXY');
  if (trustProxy === 'true') app.set('trust proxy', true);
  else if (trustProxy && /^\d+$/.test(trustProxy)) app.set('trust proxy', Number(trustProxy));
  else if (trustProxy) app.set('trust proxy', trustProxy);
  else if (config.get<string>('NODE_ENV') === 'production') app.set('trust proxy', 1);

  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  app.enableCors({
    origin: config.get<string>('CORS_ORIGIN'),
    credentials: true,
    exposedHeaders: ['x-request-id'],
  });
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('TalkingBirds API')
    .setDescription('Authentication and text-to-speech API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/v1/docs', app, document);

  const port = config.get<number>('PORT', 3000);

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
