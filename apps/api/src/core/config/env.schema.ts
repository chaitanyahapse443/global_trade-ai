import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().min(1).default('nbk-globaltrade-api'),
  APP_VERSION: z.string().min(1).default('0.1.0'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  API_GLOBAL_PREFIX: z.string().min(1).default('api/v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  SWAGGER_ENABLED: z
    .string()
    .optional()
    .transform((v) => v),
  SWAGGER_PATH: z.string().min(1).default('api/docs'),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:3001,http://localhost:5173'),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),

  // Database (required)
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (val) => val.startsWith('postgresql://') || val.startsWith('postgres://'),
      'DATABASE_URL must be a valid PostgreSQL connection string',
    ),
  DIRECT_URL: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.startsWith('postgresql://') || val.startsWith('postgres://'),
      'DIRECT_URL must be a valid PostgreSQL connection string when set',
    ),

  // Optional S3 / SMTP / AI placeholders (validated when populated)
  S3_ENDPOINT: z.string().url().optional().or(z.literal('')),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  AI_SERVICE_BASE_URL: z.string().url().optional().or(z.literal('')),
});

export type EnvConfig = Omit<z.infer<typeof envSchema>, 'SWAGGER_ENABLED' | 'CORS_ALLOWED_ORIGINS'> & {
  SWAGGER_ENABLED: boolean;
  CORS_ALLOWED_ORIGINS: string[];
};

export function validateEnv(raw: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const data = parsed.data;
  const swaggerEnabled =
    data.SWAGGER_ENABLED !== undefined
      ? data.SWAGGER_ENABLED.toLowerCase() === 'true'
      : data.NODE_ENV !== 'production';

  const corsAllowedOrigins = data.CORS_ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return {
    ...data,
    SWAGGER_ENABLED: swaggerEnabled,
    CORS_ALLOWED_ORIGINS: corsAllowedOrigins,
  };
}
