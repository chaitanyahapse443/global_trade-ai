import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const config = {
    get: jest.fn((key: string, fallback?: string) => {
      if (key === 'APP_NAME') return 'nbk-globaltrade-api';
      if (key === 'APP_VERSION') return '0.1.0';
      return fallback;
    }),
  } as unknown as ConfigService;

  const mockResponse = () => {
    const res = { status: jest.fn().mockReturnThis() };
    return res as unknown as Response;
  };

  it('returns liveness ok', () => {
    const prisma = {} as PrismaService;
    const controller = new HealthController(prisma, config);
    const result = controller.getLive();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('nbk-globaltrade-api');
  });

  it('returns 200 ready when database and pgvector are up', async () => {
    const prisma = {
      checkDatabaseConnectivity: jest.fn().mockResolvedValue({ ok: true, latencyMs: 3 }),
      checkPgVectorExtension: jest.fn().mockResolvedValue({ ok: true, version: '0.8.0' }),
    } as unknown as PrismaService;

    const controller = new HealthController(prisma, config);
    const res = mockResponse();
    const result = await controller.getReady(res);

    expect(res.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(result.status).toBe('ready');
    expect(result.checks.database.status).toBe('up');
    expect(result.checks.pgvector.status).toBe('up');
  });

  it('returns 503 not_ready when database is down', async () => {
    const prisma = {
      checkDatabaseConnectivity: jest
        .fn()
        .mockResolvedValue({ ok: false, latencyMs: 5, error: 'Connection refused' }),
      checkPgVectorExtension: jest.fn(),
    } as unknown as PrismaService;

    const controller = new HealthController(prisma, config);
    const res = mockResponse();
    const result = await controller.getReady(res);

    expect(res.status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result.status).toBe('not_ready');
    expect(prisma.checkPgVectorExtension).not.toHaveBeenCalled();
  });
});
