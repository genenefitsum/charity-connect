import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/** The single success envelope every endpoint returns: `{ data: <payload> }`. */
export interface ResponseEnvelope<T> {
  data: T;
}

/**
 * Wraps every successful handler result in a `{ data }` envelope so the clients read one
 * consistent shape across all 22 modules. A handler that already returns `{ data }` is
 * left untouched, which lets a module compose a richer payload (for example `{ data, meta }`)
 * when it needs to. Registered globally by CommonModule.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ResponseEnvelope<T> | T> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ResponseEnvelope<T> | T> {
    return next.handle().pipe(
      map((payload) => {
        if (payload !== null && typeof payload === 'object' && 'data' in payload) {
          return payload;
        }
        return { data: payload };
      }),
    );
  }
}
