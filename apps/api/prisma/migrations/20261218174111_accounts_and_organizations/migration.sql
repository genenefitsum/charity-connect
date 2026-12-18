-- CreateTable
CREATE TABLE `donor_profiles` (
    `user_id` CHAR(36) NOT NULL,
    `city` VARCHAR(80) NULL,
    `anonymous_by_default` BOOLEAN NOT NULL DEFAULT false,
    `preferred_categories` JSON NULL,
    `total_confirmed_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `total_confirmed_hours` DECIMAL(8, 2) NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organizations` (
    `id` CHAR(36) NOT NULL,
    `legal_name` VARCHAR(200) NOT NULL,
    `trade_name` VARCHAR(200) NULL,
    `registration_number` VARCHAR(60) NOT NULL,
    `tin` VARCHAR(20) NULL,
    `region` VARCHAR(80) NOT NULL,
    `city` VARCHAR(80) NOT NULL,
    `about` TEXT NULL,
    `logo_path` VARCHAR(255) NULL,
    `contact_phone` VARCHAR(20) NOT NULL,
    `verification_state` ENUM('PENDING', 'VERIFIED', 'SUSPENDED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `verified_until` DATE NULL,
    `suspension_reason` VARCHAR(255) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `organizations_registration_number_key`(`registration_number`),
    INDEX `organizations_verification_state_region_idx`(`verification_state`, `region`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `organization_staff` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `staff_role` ENUM('OWNER', 'OFFICER') NOT NULL,
    `invited_at` DATETIME(0) NOT NULL,
    `accepted_at` DATETIME(0) NULL,

    UNIQUE INDEX `organization_staff_user_id_key`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification_documents` (
    `id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `document_type` ENUM('LICENCE', 'TIN_CERTIFICATE', 'BYLAW', 'RENEWAL') NOT NULL,
    `file_path` VARCHAR(255) NOT NULL,
    `issued_on` DATE NULL,
    `expires_on` DATE NULL,
    `review_state` ENUM('AWAITING_REVIEW', 'ACCEPTED', 'REJECTED') NOT NULL,
    `review_note` VARCHAR(255) NULL,
    `reviewed_by` CHAR(36) NULL,
    `reviewed_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `settlement_profiles` (
    `id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `mode` ENUM('DIRECT', 'RECORDED', 'NON_MONETARY') NOT NULL,
    `provider_account_reference` VARCHAR(120) NULL,
    `follow_up_window_days` SMALLINT NOT NULL,
    `updated_at` DATETIME(0) NOT NULL,

    UNIQUE INDEX `settlement_profiles_organization_id_key`(`organization_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `settlement_channels` (
    `id` CHAR(36) NOT NULL,
    `settlement_profile_id` CHAR(36) NOT NULL,
    `channel_type` ENUM('BANK', 'MOBILE_WALLET', 'IN_PERSON') NOT NULL,
    `account_name` VARCHAR(160) NOT NULL,
    `account_number_masked` VARCHAR(60) NOT NULL,
    `instructions` VARCHAR(255) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `donor_profiles` ADD CONSTRAINT `donor_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organization_staff` ADD CONSTRAINT `organization_staff_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `organization_staff` ADD CONSTRAINT `organization_staff_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_documents` ADD CONSTRAINT `verification_documents_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_documents` ADD CONSTRAINT `verification_documents_reviewed_by_fkey` FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `settlement_profiles` ADD CONSTRAINT `settlement_profiles_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `settlement_channels` ADD CONSTRAINT `settlement_channels_settlement_profile_id_fkey` FOREIGN KEY (`settlement_profile_id`) REFERENCES `settlement_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
