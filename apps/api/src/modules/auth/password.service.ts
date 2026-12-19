import { BadRequestException, Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/** Minimum pass-phrase length enforced at registration and change (FR-004). */
const MIN_LENGTH = 8;

/**
 * FM-01 pass-phrase handling (FR-004). Digests with Argon2id, a memory-hard function chosen to
 * resist custom-hardware attacks (Chapter 4 §4.2.1.1). The pass phrase itself is never stored,
 * logged or returned; only the digest leaves this service.
 */
@Injectable()
export class PasswordService {
  /** Rejects a weak pass phrase before it is ever hashed. */
  assertStrong(password: string): void {
    const longEnough = password.length >= MIN_LENGTH;
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (!longEnough || !hasLetter || !hasNumber) {
      throw new BadRequestException(
        `The pass phrase must be at least ${MIN_LENGTH} characters and contain a letter and a number.`,
      );
    }
  }

  hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  verify(hash: string, password: string): Promise<boolean> {
    return argon2.verify(hash, password);
  }
}
