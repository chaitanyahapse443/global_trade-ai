import { z } from 'zod';

const DEV_JWT_FALLBACK_PLACEHOLDER = 'dev_only_ephemeral_change_before_production_use_32b';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().min(1).default('nbk-globaltrade-api'),
  APP_VERSION: z.string().min(1).default('0.2.0'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  TRUST_PROXY: z.string().optional(),
  API_GLOBAL_PREFIX: z.string().min(1).default('api/v1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  SWAGGER_ENABLED: z
    .string()
    .optional()
    .transform((v) => v),
  SWAGGER_PATH: z.string().min(1).default('api/docs'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:3001,http://localhost:5173'),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
  HTTP_BODY_LIMIT: z.string().min(1).default('1mb'),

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

  // JWT & session security (Phase 2)
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_ISSUER: z.string().min(1).default('nbk-globaltrade-api'),
  JWT_AUDIENCE: z.string().min(1).default('nbk-globaltrade-clients'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().min(300).max(2592000).default(604800),

  // Cookie transport for web clients
  AUTH_REFRESH_COOKIE_ENABLED: z.string().optional(),
  AUTH_REFRESH_COOKIE_NAME: z.string().min(1).default('nbk_refresh_token'),
  AUTH_COOKIE_SECURE: z.string().optional(),
  AUTH_COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),

  // Argon2id password hashing parameters
  ARGON2_MEMORY_COST_KIB: z.coerce.number().int().min(4096).max(262144).default(65536),
  ARGON2_TIME_COST: z.coerce.number().int().min(1).max(10).default(3),
  ARGON2_PARALLELISM: z.coerce.number().int().min(1).max(8).default(1),

  // Verification / reset / invitation TTLs & lockout
  EMAIL_VERIFICATION_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(86400),
  PASSWORD_RESET_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(3600),
  ORG_INVITATION_TTL_SECONDS: z.coerce.number().int().min(3600).max(2592000).default(604800),
  AUTH_MAX_FAILED_LOGIN_ATTEMPTS: z.coerce.number().int().min(3).max(20).default(5),
  AUTH_LOCKOUT_SECONDS: z.coerce.number().int().min(60).max(86400).default(900),

  // Rate limiting
  THROTTLE_DEFAULT_TTL_MS: z.coerce.number().int().min(1000).max(3600000).default(60000),
  THROTTLE_DEFAULT_LIMIT: z.coerce.number().int().min(1).max(10000).default(120),

  // Public web URL for email links
  APP_PUBLIC_WEB_URL: z.string().url().default('http://localhost:3001'),

  // Email provider: smtp (local Mailpit / paid SMTP) or brevo (HTTPS port 443 for Render Free)
  EMAIL_PROVIDER: z.enum(['smtp', 'brevo']).default('smtp'),
  BREVO_API_KEY: z.string().optional().default(''),
  BREVO_SENDER_NAME: z.string().min(1).default('NBK GlobalTrade.ai'),

  // Registration access policy (use 'allowlist' or 'disabled' on shared dev!)
  AUTH_REGISTRATION_MODE: z.enum(['open', 'allowlist', 'disabled']).default('open'),
  AUTH_REGISTRATION_ALLOWED_EMAILS: z.string().optional().default(''),

  // SMTP / Mailpit
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
  SMTP_SECURE: z.string().optional(),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  SMTP_FROM_ADDRESS: z.string().min(3).default('no-reply@nbk-globaltrade.local'),

  // Optional S3 / AI placeholders
  S3_ENDPOINT: z.string().url().optional().or(z.literal('')),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  AI_SERVICE_BASE_URL: z.string().url().optional().or(z.literal('')),
});

export type EnvConfig = Omit<
  z.infer<typeof envSchema>,
  | 'SWAGGER_ENABLED'
  | 'CORS_ALLOWED_ORIGINS'
  | 'JWT_ACCESS_SECRET'
  | 'AUTH_REFRESH_COOKIE_ENABLED'
  | 'AUTH_COOKIE_SECURE'
  | 'SMTP_SECURE'
  | 'TRUST_PROXY'
  | 'AUTH_REGISTRATION_ALLOWED_EMAILS'
> & {
  SWAGGER_ENABLED: boolean;
  CORS_ALLOWED_ORIGINS: string[];
  JWT_ACCESS_SECRET: string;
  AUTH_REFRESH_COOKIE_ENABLED: boolean;
  AUTH_COOKIE_SECURE: boolean;
  SMTP_SECURE: boolean;
  API_PORT: number;
  TRUST_PROXY: boolean | number;
  AUTH_REGISTRATION_ALLOWED_EMAILS: string[];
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
  const isProdOrStaging = data.NODE_ENV === 'production' || data.NODE_ENV === 'staging';

  const rawJwtSecret = data.JWT_ACCESS_SECRET?.trim() ?? '';
  if (isProdOrStaging) {
    if (rawJwtSecret.length < 32 || rawJwtSecret.includes('placeholder')) {
      throw new Error(
        'Invalid environment configuration:\n  - JWT_ACCESS_SECRET: must be a strong secret (>= 32 chars, non-placeholder) in staging/production',
      );
    }
  }
  const jwtAccessSecret =
    rawJwtSecret.length >= 32 ? rawJwtSecret : DEV_JWT_FALLBACK_PLACEHOLDER;

  const swaggerEnabled =
    data.SWAGGER_ENABLED !== undefined
      ? data.SWAGGER_ENABLED.toLowerCase() === 'true'
      : data.NODE_ENV !== 'production';

  const corsAllowedOrigins = data.CORS_ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const refreshCookieEnabled =
    data.AUTH_REFRESH_COOKIE_ENABLED !== undefined
      ? data.AUTH_REFRESH_COOKIE_ENABLED.toLowerCase() === 'true'
      : true;

  const cookieSecure =
    data.AUTH_COOKIE_SECURE !== undefined
      ? data.AUTH_COOKIE_SECURE.toLowerCase() === 'true'
      : isProdOrStaging;

  const smtpSecure =
    data.SMTP_SECURE !== undefined ? data.SMTP_SECURE.toLowerCase() === 'true' : false;

  const resolvedPort = data.PORT ?? data.API_PORT;
  const trustProxyRaw = (data.TRUST_PROXY ?? '').trim().toLowerCase();
  const trustProxy: boolean | number =
    trustProxyRaw === 'true'
      ? true
      : /^\d+$/.test(trustProxyRaw)
        ? Number.parseInt(trustProxyRaw, 10)
        : false;

  const allowedEmails = (data.AUTH_REGISTRATION_ALLOWED_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0);

  if (data.EMAIL_PROVIDER === 'brevo' && isProdOrStaging && !data.BREVO_API_KEY.trim()) {
    throw new Error(
      'Invalid environment configuration:\n  - BREVO_API_KEY: required when EMAIL_PROVIDER=brevo in staging/production',
    );
  }

  return {
    ...data,
    API_PORT: resolvedPort,
    TRUST_PROXY: trustProxy,
    AUTH_REGISTRATION_ALLOWED_EMAILS: allowedEmails,
    JWT_ACCESS_SECRET: jwtAccessSecret,
    SWAGGER_ENABLED: swaggerEnabled,
    CORS_ALLOWED_ORIGINS: corsAllowedOrigins,
    AUTH_REFRESH_COOKIE_ENABLED: refreshCookieEnabled,
    AUTH_COOKIE_SECURE: cookieSecure,
    SMTP_SECURE: smtpSecure,
  };
}
