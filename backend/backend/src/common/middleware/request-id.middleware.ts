
import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import { TracerService } from '@nestjs/observe';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

/** Makes the response header, error body and Observe trace share one ID. */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  constructor(private readonly tracer: TracerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const incoming = req.headers['x-request-id'];
    const requestId =
      this.tracer.currentTraceId() ??
      (typeof incoming === 'string' && REQUEST_ID.test(incoming)
        ? incoming
        : randomUUID());

    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  }
}
