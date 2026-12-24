import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { ApiErrorDetail, ApiErrorResponse } from '@nbk/contracts';
import { StructuredLoggerService } from '../logging/structured-logger.service';
import { RequestWithId } from '../middleware/request-id.middleware';

function statusToCode(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHORIZED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'VALIDATION_ERROR';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'RATE_LIMITED';
    case HttpStatus.SERVICE_UNAVAILABLE:
      return 'SERVICE_UNAVAILABLE';
    default:
      return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR';
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: StructuredLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<RequestWithId>();

    const requestId = req.requestId ?? 'unknown';
    const path = req.originalUrl ?? req.url;
    const timestamp = new Date().toISOString();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred.';
    let details: ApiErrorDetail[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = statusToCode(status);
      const response = exception.getResponse();

      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const body = response as Record<string, unknown>;
        if (typeof body.code === 'string') {
          code = body.code;
        }
        if (Array.isArray(body.message)) {
          message = 'Request validation failed.';
          code = 'VALIDATION_ERROR';
          details = body.message.map((item) => ({ issue: String(item) }));
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      // Never leak raw Prisma error messages, table names, or SQL details to clients.
      switch (exception.code) {
        case 'P2002':
          status = HttpStatus.CONFLICT;
          code = 'CONFLICT';
          message = 'A record with the provided unique value already exists.';
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          code = 'NOT_FOUND';
          message = 'The requested resource was not found.';
          break;
        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          code = 'INVALID_REFERENCE';
          message = 'A referenced resource does not exist or cannot be removed.';
          break;
        case 'P2023':
          status = HttpStatus.BAD_REQUEST;
          code = 'INVALID_IDENTIFIER';
          message = 'Invalid identifier format.';
          break;
        default:
          status = HttpStatus.INTERNAL_SERVER_ERROR;
          code = 'DATABASE_ERROR';
          message = 'A database error occurred.';
          this.logger.raw.error({ requestId, path, prismaCode: exception.code }, 'prisma_error');
      }
    } else if (exception instanceof Prisma.PrismaClientValidationError) {
      status = HttpStatus.BAD_REQUEST;
      code = 'VALIDATION_ERROR';
      message = 'Invalid request data.';
    } else if (exception instanceof Error) {
      this.logger.error(exception, exception.stack, 'AllExceptionsFilter');
    } else {
      this.logger.error(
        `Non-Error exception thrown: ${String(exception)}`,
        undefined,
        'AllExceptionsFilter',
      );
    }

    if (status >= 500) {
      this.logger.raw.error({ requestId, path, status, code }, message);
    }

    const payload: ApiErrorResponse = {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
        requestId,
        timestamp,
        path,
      },
    };

    res.status(status).json(payload);
  }
}
