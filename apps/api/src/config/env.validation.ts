import * as Joi from 'joi';

/**
 * Joi schema for every environment variable the API requires at boot.
 *
 * Used by `ConfigModule.forRoot({ validationSchema, validationOptions })`.
 * With `abortEarly: false`, a boot with missing or invalid variables fails and the
 * error message names every offending variable at once, rather than one at a time.
 *
 * Client-only variables (NEXT_PUBLIC_*, EXPO_PUBLIC_*) and the later-phase integrations
 * (SMS_*, SMTP_*, PAYMENT_PROVIDER_*, PUSH_*) are intentionally not required here;
 * `allowUnknown: true` lets them pass through untouched.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(3000),

  DATABASE_URL: Joi.string()
    .uri({ scheme: ['mysql'] })
    .required(),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_TTL: Joi.string().required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_TTL: Joi.string().required(),

  CORS_ORIGINS: Joi.string().required(),

  ADMIN_PHONE: Joi.string().required(),
  ADMIN_PASSWORD: Joi.string().min(8).required(),

  FILE_STORE_PATH: Joi.string().required(),

  // --- Authentication mechanics (FM-01). Defaults keep them optional in .env. ---
  // One-time code (FR-005, FR-008).
  OTP_TTL_MINUTES: Joi.number().integer().min(1).default(10),
  OTP_LENGTH: Joi.number().integer().min(4).max(10).default(6),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
  // Sign-in lockout (FR-011).
  LOGIN_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
  LOGIN_LOCK_MINUTES: Joi.number().integer().min(1).default(15),
  // Delivery driver for the one-time code. `console` prints it to the server log in
  // development; a real gateway is wired in a later phase.
  SMS_PROVIDER: Joi.string().valid('console', 'afromessage', 'twilio').default('console'),
});

/** Options paired with the schema above. */
export const envValidationOptions = {
  abortEarly: false,
  allowUnknown: true,
};
