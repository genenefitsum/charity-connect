/**
 * Idempotent seed: ensure exactly one administrator account exists.
 *
 * Reads ADMIN_PHONE and ADMIN_PASSWORD from the environment (loaded from the
 * repo-root .env by the `prisma:seed` / `setup` wrappers). The password is hashed
 * with Argon2id. Re-running is safe: the row is upserted on the unique phone number.
 */
import { randomUUID } from 'node:crypto';
import { AccountStatus, PrismaClient, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const phone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;

  if (!phone || !password) {
    throw new Error('ADMIN_PHONE and ADMIN_PASSWORD must be set to seed the administrator.');
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });

  const admin = await prisma.user.upsert({
    where: { phoneNumber: phone },
    update: {
      passwordHash,
      role: UserRole.ADMINISTRATOR,
      status: AccountStatus.ACTIVE,
    },
    create: {
      id: randomUUID(),
      phoneNumber: phone,
      displayName: 'Administrator',
      passwordHash,
      role: UserRole.ADMINISTRATOR,
      status: AccountStatus.ACTIVE,
    },
  });

  console.log(`Seeded administrator: ${admin.phoneNumber} (${admin.id})`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
