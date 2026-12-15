import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((value: unknown) => {
        if (value instanceof StreamableFile) return value;
        const meta = {
          timestamp: new Date().toISOString(),
        };

        // Convert the backend pagination shape to the frontend's documented envelope.
        if (
          value &&
          typeof value === 'object' &&
          'items' in value &&
          'pagination' in value
        ) {
          const paginated = value as {
            items: unknown[];
            pagination: Record<string, unknown>;
          };
          return {
            success: true,
            data: paginated.items,
            meta: { ...paginated.pagination, ...meta },
          };
        }

        return { success: true, data: value, meta };
      }),
    );
  }
}
