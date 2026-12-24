import { randomUUID } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { REQUEST_ID_HEADER } from '@nbk/contracts';

export interface RequestWithId extends Request {
  requestId?: string;
}

const VALID_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;

export function resolveRequestId(incomingHeader: unknown): string {
  if (typeof incomingHeader === 'string') {
    const trimmed = incomingHeader.trim();
    if (VALID_REQUEST_ID_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return randomUUID();
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: RequestWithId, res: Response, next: NextFunction): void {
    const requestId = resolveRequestId(req.headers[REQUEST_ID_HEADER]);
    req.requestId = requestId;
    res.setHeader(REQUEST_ID_HEADER, requestId);
    next();
  }
}
