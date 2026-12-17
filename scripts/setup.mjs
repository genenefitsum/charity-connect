#!/usr/bin/env node
/**
 * One-command local setup. Pure Node so it runs unchanged on Windows (PowerShell
 * and cmd), macOS and Linux. No shell-specific syntax, no cp/rm/mkdir.
 *
 * Steps:
 *   1. Copy .env.example -> .env if .env is absent.
 *   2. Load the resulting .env into this process's environment.
 *   3. prisma generate   (generate the client)
 *   4. prisma migrate dev (create/upgrade the local database)
 *   5. prisma db seed     (upsert the administrator)
 *
 * Prerequisite: MySQL must be running locally (installed natively - no Docker) and
 * reachable with the credentials in DATABASE_URL.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function step(message) {
  console.log(`\n→ ${message}`);
}

/** Minimal .env parser: enough to load values into process.env for child processes. */
function loadEnv(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, 'utf8');
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

/** Run a command, inheriting stdio, and abort setup on failure. */
function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) {
    console.error(`\nSetup failed while running: ${command} ${args.join(' ')}`);
    process.exit(result.status ?? 1);
  }
}

// 1. .env
const envPath = join(repoRoot, '.env');
const envExamplePath = join(repoRoot, '.env.example');
step('Checking .env');
if (existsSync(envPath)) {
  console.log('  .env already exists - leaving it untouched.');
} else {
  if (!existsSync(envExamplePath)) {
    console.error('  .env.example is missing - cannot create .env.');
    process.exit(1);
  }
  copyFileSync(envExamplePath, envPath);
  console.log('  Created .env from .env.example. Review its values before continuing.');
}

// 2. Load env so Prisma (and its seed child process) can see DATABASE_URL etc.
loadEnv(envPath);

// 3-5. Prisma lifecycle, run inside the api workspace.
step('Generating the Prisma client');
run(npm, ['run', 'prisma:generate', '-w', 'apps/api']);

step('Applying database migrations (prisma migrate dev)');
run(npm, ['run', 'prisma:migrate', '-w', 'apps/api']);

step('Seeding the administrator account');
run(npm, ['run', 'prisma:seed', '-w', 'apps/api']);

console.log('\n✓ Setup complete. Start the API with:  npm run dev:api');
