import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  const baseEnv = {
    DATABASE_URL: 'postgresql://user:pass@127.0.0.1:5432/nbk_test?schema=public',
  };

  it('applies safe defaults for development', () => {
    const config = validateEnv(baseEnv);
    expect(config.NODE_ENV).toBe('development');
    expect(config.API_PORT).toBe(3000);
    expect(config.API_GLOBAL_PREFIX).toBe('api/v1');
    expect(config.SWAGGER_ENABLED).toBe(true);
    expect(config.CORS_ALLOWED_ORIGINS.length).toBeGreaterThan(0);
  });

  it('disables Swagger by default in production and requires strong JWT secret', () => {
    expect(() => validateEnv({ ...baseEnv, NODE_ENV: 'production' })).toThrow(/JWT_ACCESS_SECRET/);
    const config = validateEnv({
      ...baseEnv,
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: 'a_very_strong_random_production_secret_with_at_least_32_chars',
    });
    expect(config.SWAGGER_ENABLED).toBe(false);
    expect(config.AUTH_COOKIE_SECURE).toBe(true);
  });

  it('throws when DATABASE_URL is missing or invalid', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ DATABASE_URL: 'mysql://localhost/db' })).toThrow(/PostgreSQL/);
  });

  it('parses CORS_ALLOWED_ORIGINS into a trimmed array', () => {
    const config = validateEnv({
      ...baseEnv,
      CORS_ALLOWED_ORIGINS: ' https://app.example.com , http://localhost:3001 ',
    });
    expect(config.CORS_ALLOWED_ORIGINS).toEqual(['https://app.example.com', 'http://localhost:3001']);
  });
});
