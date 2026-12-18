import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

/**
 * Cross-cutting HTTP concerns, registered once and applied to the whole application:
 * the success envelope (ResponseInterceptor) and the error envelope (AllExceptionsFilter).
 * Nest collects APP_FILTER and APP_INTERCEPTOR providers from any module into the global
 * pipeline, so importing this module in AppModule is enough.
 */
@Module({
  providers: [
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class CommonModule {}
