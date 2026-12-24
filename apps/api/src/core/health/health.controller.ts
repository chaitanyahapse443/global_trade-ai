import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { Public } from '../../common/decorators/auth.decorators';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { HealthLiveResponse, HealthReadyResponse } from '@nbk/contracts';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Liveness probe (does not query external dependencies)' })
  @ApiResponse({ status: 200, description: 'API process is responsive.' })
  getLive(): HealthLiveResponse {
    return {
      status: 'ok',
      service: this.config.get<string>('APP_NAME', 'nbk-globaltrade-api'),
      version: this.config.get<string>('APP_VERSION', '0.1.0'),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe (checks PostgreSQL connectivity and pgvector)' })
  @ApiResponse({ status: 200, description: 'API is ready to accept traffic.' })
  @ApiResponse({ status: 503, description: 'One or more critical dependencies are unavailable.' })
  async getReady(@Res({ passthrough: true }) res: Response): Promise<HealthReadyResponse> {
    const dbCheck = await this.prisma.checkDatabaseConnectivity();
    const vectorCheck = dbCheck.ok
      ? await this.prisma.checkPgVectorExtension()
      : { ok: false, error: 'Skipped because database is unreachable' };

    const ready = dbCheck.ok && vectorCheck.ok;
    res.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);

    return {
      status: ready ? 'ready' : 'not_ready',
      service: this.config.get<string>('APP_NAME', 'nbk-globaltrade-api'),
      version: this.config.get<string>('APP_VERSION', '0.1.0'),
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbCheck.ok ? 'up' : 'down',
          latencyMs: dbCheck.latencyMs,
          ...(dbCheck.error ? { details: dbCheck.error } : {}),
        },
        pgvector: {
          status: vectorCheck.ok ? 'up' : 'down',
          details: vectorCheck.ok
            ? `extension version ${vectorCheck.version}`
            : vectorCheck.error,
        },
      },
    };
  }
}
