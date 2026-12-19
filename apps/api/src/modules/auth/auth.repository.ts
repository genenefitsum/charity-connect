import { Injectable } from '@nestjs/common';
import { AccountStatus, Prisma, User, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** The fields a donor may amend on their own profile (FR-009). */
export interface ProfileUpdate {
  displayName?: string;
  email?: string | null;
  city?: string | null;
  preferredCategories?: number[];
  anonymousByDefault?: boolean;
}

/**
 * FM-01 data access. Owns the account tables it creates: users and the donor extension in
 * donor_profiles (Chapter 4 Table 4.2). Reaches no other subsystem's tables directly.
 */
@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByPhoneNumber(phoneNumber: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { phoneNumber } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  /** Create a donor account and its donor profile in one transaction, unverified until the code. */
  createDonorAccount(data: {
    displayName: string;
    phoneNumber: string;
    email: string | null;
    passwordHash: string;
    locale: string;
    anonymousByDefault: boolean;
  }): Promise<User> {
    return this.prisma.user.create({
      data: {
        displayName: data.displayName,
        phoneNumber: data.phoneNumber,
        email: data.email,
        passwordHash: data.passwordHash,
        locale: data.locale,
        role: UserRole.DONOR,
        donorProfile: {
          create: { anonymousByDefault: data.anonymousByDefault },
        },
      },
    });
  }

  markPhoneVerified(userId: string): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { phoneVerifiedAt: new Date() },
    });
  }

  recordLogin(userId: string): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  updatePassword(userId: string, passwordHash: string): Promise<User> {
    return this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }

  setStatus(userId: string, status: AccountStatus): Promise<User> {
    return this.prisma.user.update({ where: { id: userId }, data: { status } });
  }

  /** Amend the account profile across users and donor_profiles (FR-009). */
  updateProfile(userId: string, update: ProfileUpdate): Promise<User> {
    const userData: Prisma.UserUpdateInput = {};
    if (update.displayName !== undefined) userData.displayName = update.displayName;
    if (update.email !== undefined) userData.email = update.email;

    const donorData: Prisma.DonorProfileUpdateInput = {};
    if (update.city !== undefined) donorData.city = update.city;
    if (update.preferredCategories !== undefined) {
      donorData.preferredCategories = update.preferredCategories;
    }
    if (update.anonymousByDefault !== undefined) {
      donorData.anonymousByDefault = update.anonymousByDefault;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...userData,
        ...(Object.keys(donorData).length > 0 ? { donorProfile: { update: donorData } } : {}),
      },
    });
  }
}
