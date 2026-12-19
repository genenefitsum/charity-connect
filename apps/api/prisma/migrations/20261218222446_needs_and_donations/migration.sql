-- CreateTable
CREATE TABLE `categories` (
    `id` SMALLINT NOT NULL AUTO_INCREMENT,
    `name_en` VARCHAR(80) NOT NULL,
    `name_am` VARCHAR(80) NOT NULL,
    `icon_key` VARCHAR(40) NOT NULL,
    `sort_order` SMALLINT NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `needs` (
    `id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `category_id` SMALLINT NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NOT NULL,
    `need_type` ENUM('MONEY', 'GOODS', 'BOTH') NOT NULL,
    `target_amount` DECIMAL(12, 2) NULL,
    `confirmed_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `currency` CHAR(3) NOT NULL DEFAULT 'ETB',
    `deadline` DATE NULL,
    `state` ENUM('OPEN', 'FULFILLED', 'EXPIRED', 'CLOSED', 'ARCHIVED') NOT NULL DEFAULT 'OPEN',
    `closed_reason` VARCHAR(255) NULL,
    `published_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `needs_state_category_id_published_at_idx`(`state`, `category_id`, `published_at`),
    INDEX `needs_organization_id_state_idx`(`organization_id`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `need_items` (
    `id` CHAR(36) NOT NULL,
    `need_id` CHAR(36) NOT NULL,
    `item_name` VARCHAR(120) NOT NULL,
    `unit` VARCHAR(40) NOT NULL,
    `quantity_requested` INTEGER NOT NULL,
    `quantity_confirmed` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `donations` (
    `id` CHAR(36) NOT NULL,
    `donor_id` CHAR(36) NOT NULL,
    `need_id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `circle_id` CHAR(36) NULL,
    `donation_type` ENUM('MONEY', 'GOODS') NOT NULL,
    `state` ENUM('INITIATED', 'PENDING_CONFIRMATION', 'CONFIRMED', 'UNCONFIRMED', 'DISPUTED', 'CANCELLED', 'FAILED') NOT NULL DEFAULT 'INITIATED',
    `is_anonymous` BOOLEAN NOT NULL DEFAULT false,
    `confirmed_by` CHAR(36) NULL,
    `confirmed_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `donations_organization_id_state_created_at_idx`(`organization_id`, `state`, `created_at`),
    INDEX `donations_donor_id_created_at_idx`(`donor_id`, `created_at`),
    INDEX `donations_need_id_state_idx`(`need_id`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `monetary_details` (
    `donation_id` CHAR(36) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` CHAR(3) NOT NULL,
    `settlement_mode` ENUM('DIRECT', 'RECORDED', 'NON_MONETARY') NOT NULL,
    `channel_type` ENUM('BANK', 'MOBILE_WALLET', 'IN_PERSON') NULL,
    `donor_reference` VARCHAR(80) NULL,

    PRIMARY KEY (`donation_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pledge_lines` (
    `id` CHAR(36) NOT NULL,
    `donation_id` CHAR(36) NOT NULL,
    `need_item_id` CHAR(36) NULL,
    `item_name` VARCHAR(120) NOT NULL,
    `unit` VARCHAR(40) NOT NULL,
    `quantity_pledged` INTEGER NOT NULL,
    `quantity_received` INTEGER NOT NULL DEFAULT 0,
    `handover_method` ENUM('DROP_OFF', 'COLLECTION') NOT NULL,
    `scheduled_on` DATE NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_transactions` (
    `id` CHAR(36) NOT NULL,
    `donation_id` CHAR(36) NOT NULL,
    `provider` VARCHAR(60) NOT NULL,
    `provider_reference` VARCHAR(120) NOT NULL,
    `gross_amount` DECIMAL(12, 2) NOT NULL,
    `provider_fee` DECIMAL(12, 2) NOT NULL,
    `net_amount` DECIMAL(12, 2) NOT NULL,
    `state` ENUM('PENDING', 'SUCCEEDED', 'FAILED', 'REVERSED') NOT NULL,
    `callback_signature` VARCHAR(255) NULL,
    `callback_payload` JSON NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `settled_at` DATETIME(0) NULL,

    UNIQUE INDEX `payment_transactions_provider_reference_key`(`provider_reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `recurring_donations` (
    `id` CHAR(36) NOT NULL,
    `donor_id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `need_id` CHAR(36) NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `interval_unit` ENUM('WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL') NOT NULL,
    `next_run_on` DATE NOT NULL,
    `state` ENUM('ACTIVE', 'PAUSED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipts` (
    `id` CHAR(36) NOT NULL,
    `donation_id` CHAR(36) NOT NULL,
    `serial_number` VARCHAR(40) NOT NULL,
    `issued_at` DATETIME(0) NOT NULL,
    `document_path` VARCHAR(255) NOT NULL,

    UNIQUE INDEX `receipts_donation_id_key`(`donation_id`),
    UNIQUE INDEX `receipts_serial_number_key`(`serial_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `needs` ADD CONSTRAINT `needs_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `needs` ADD CONSTRAINT `needs_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `need_items` ADD CONSTRAINT `need_items_need_id_fkey` FOREIGN KEY (`need_id`) REFERENCES `needs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_donor_id_fkey` FOREIGN KEY (`donor_id`) REFERENCES `donor_profiles`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_need_id_fkey` FOREIGN KEY (`need_id`) REFERENCES `needs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_confirmed_by_fkey` FOREIGN KEY (`confirmed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monetary_details` ADD CONSTRAINT `monetary_details_donation_id_fkey` FOREIGN KEY (`donation_id`) REFERENCES `donations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pledge_lines` ADD CONSTRAINT `pledge_lines_donation_id_fkey` FOREIGN KEY (`donation_id`) REFERENCES `donations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pledge_lines` ADD CONSTRAINT `pledge_lines_need_item_id_fkey` FOREIGN KEY (`need_item_id`) REFERENCES `need_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_transactions` ADD CONSTRAINT `payment_transactions_donation_id_fkey` FOREIGN KEY (`donation_id`) REFERENCES `donations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_donations` ADD CONSTRAINT `recurring_donations_donor_id_fkey` FOREIGN KEY (`donor_id`) REFERENCES `donor_profiles`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_donations` ADD CONSTRAINT `recurring_donations_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recurring_donations` ADD CONSTRAINT `recurring_donations_need_id_fkey` FOREIGN KEY (`need_id`) REFERENCES `needs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_donation_id_fkey` FOREIGN KEY (`donation_id`) REFERENCES `donations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
