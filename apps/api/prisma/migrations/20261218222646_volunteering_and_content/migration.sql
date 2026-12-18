-- CreateTable
CREATE TABLE `volunteer_opportunities` (
    `id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `category_id` SMALLINT NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NOT NULL,
    `skills_requested` JSON NULL,
    `location` VARCHAR(160) NOT NULL,
    `places_available` SMALLINT NOT NULL,
    `places_filled` SMALLINT NOT NULL DEFAULT 0,
    `starts_on` DATETIME(0) NOT NULL,
    `ends_on` DATETIME(0) NULL,
    `state` ENUM('OPEN', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'OPEN',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `volunteer_applications` (
    `id` CHAR(36) NOT NULL,
    `opportunity_id` CHAR(36) NOT NULL,
    `volunteer_id` CHAR(36) NOT NULL,
    `message` TEXT NULL,
    `state` ENUM('APPLIED', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'COMPLETED') NOT NULL DEFAULT 'APPLIED',
    `decision_note` VARCHAR(255) NULL,
    `decided_by` CHAR(36) NULL,
    `decided_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `volunteer_applications_opportunity_id_state_idx`(`opportunity_id`, `state`),
    INDEX `volunteer_applications_volunteer_id_state_idx`(`volunteer_id`, `state`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `volunteer_hour_logs` (
    `id` CHAR(36) NOT NULL,
    `application_id` CHAR(36) NOT NULL,
    `session_date` DATE NOT NULL,
    `hours` DECIMAL(5, 2) NOT NULL,
    `activity_note` TEXT NULL,
    `state` ENUM('LOGGED', 'RETURNED', 'CONFIRMED') NOT NULL DEFAULT 'LOGGED',
    `return_note` VARCHAR(255) NULL,
    `confirmed_by` CHAR(36) NULL,
    `confirmed_at` DATETIME(0) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `certificates` (
    `id` CHAR(36) NOT NULL,
    `application_id` CHAR(36) NOT NULL,
    `serial_number` VARCHAR(40) NOT NULL,
    `total_hours` DECIMAL(8, 2) NOT NULL,
    `verification_code` VARCHAR(24) NOT NULL,
    `issued_at` DATETIME(0) NOT NULL,
    `document_path` VARCHAR(255) NOT NULL,

    UNIQUE INDEX `certificates_application_id_key`(`application_id`),
    UNIQUE INDEX `certificates_serial_number_key`(`serial_number`),
    UNIQUE INDEX `certificates_verification_code_key`(`verification_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `posts` (
    `id` CHAR(36) NOT NULL,
    `organization_id` CHAR(36) NOT NULL,
    `need_id` CHAR(36) NULL,
    `post_type` ENUM('PROGRESS_UPDATE', 'IMPACT_REPORT') NOT NULL,
    `body` TEXT NOT NULL,
    `amount_applied` DECIMAL(12, 2) NULL,
    `beneficiaries_reached` INTEGER NULL,
    `visibility` ENUM('PUBLIC', 'DONORS_ONLY') NOT NULL,
    `state` ENUM('PUBLISHED', 'HIDDEN', 'REMOVED') NOT NULL DEFAULT 'PUBLISHED',
    `published_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `posts_organization_id_published_at_idx`(`organization_id`, `published_at`),
    INDEX `posts_need_id_idx`(`need_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_media` (
    `id` CHAR(36) NOT NULL,
    `post_id` CHAR(36) NOT NULL,
    `file_path` VARCHAR(255) NOT NULL,
    `media_type` ENUM('IMAGE', 'DOCUMENT') NOT NULL,
    `caption` VARCHAR(255) NULL,
    `sort_order` SMALLINT NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `comments` (
    `id` CHAR(36) NOT NULL,
    `post_id` CHAR(36) NOT NULL,
    `author_id` CHAR(36) NOT NULL,
    `body` TEXT NOT NULL,
    `moderation_state` ENUM('VISIBLE', 'FLAGGED', 'HIDDEN') NOT NULL DEFAULT 'VISIBLE',
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `volunteer_opportunities` ADD CONSTRAINT `volunteer_opportunities_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_opportunities` ADD CONSTRAINT `volunteer_opportunities_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_applications` ADD CONSTRAINT `volunteer_applications_opportunity_id_fkey` FOREIGN KEY (`opportunity_id`) REFERENCES `volunteer_opportunities`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_applications` ADD CONSTRAINT `volunteer_applications_volunteer_id_fkey` FOREIGN KEY (`volunteer_id`) REFERENCES `donor_profiles`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_applications` ADD CONSTRAINT `volunteer_applications_decided_by_fkey` FOREIGN KEY (`decided_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_hour_logs` ADD CONSTRAINT `volunteer_hour_logs_application_id_fkey` FOREIGN KEY (`application_id`) REFERENCES `volunteer_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_hour_logs` ADD CONSTRAINT `volunteer_hour_logs_confirmed_by_fkey` FOREIGN KEY (`confirmed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `certificates` ADD CONSTRAINT `certificates_application_id_fkey` FOREIGN KEY (`application_id`) REFERENCES `volunteer_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `posts` ADD CONSTRAINT `posts_organization_id_fkey` FOREIGN KEY (`organization_id`) REFERENCES `organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `posts` ADD CONSTRAINT `posts_need_id_fkey` FOREIGN KEY (`need_id`) REFERENCES `needs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_media` ADD CONSTRAINT `post_media_post_id_fkey` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_post_id_fkey` FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `comments` ADD CONSTRAINT `comments_author_id_fkey` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
