-- CreateTable
CREATE TABLE `follows` (
    `id` CHAR(36) NOT NULL,
    `follower_id` CHAR(36) NOT NULL,
    `subject_type` ENUM('ORGANIZATION', 'DONOR', 'CATEGORY') NOT NULL,
    `subject_id` VARCHAR(36) NOT NULL,
    `alert_level` ENUM('ALL', 'IMPORTANT', 'NONE') NOT NULL DEFAULT 'ALL',
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `follows_follower_id_subject_type_subject_id_key`(`follower_id`, `subject_type`, `subject_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `donation_circles` (
    `id` CHAR(36) NOT NULL,
    `owner_id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `purpose` VARCHAR(255) NULL,
    `goal_amount` DECIMAL(12, 2) NULL,
    `raised_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `invitation_code` VARCHAR(12) NOT NULL,
    `state` ENUM('OPEN', 'CLOSED', 'ARCHIVED') NOT NULL DEFAULT 'OPEN',
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `donation_circles_invitation_code_key`(`invitation_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `circle_memberships` (
    `id` CHAR(36) NOT NULL,
    `circle_id` CHAR(36) NOT NULL,
    `donor_id` CHAR(36) NOT NULL,
    `circle_role` ENUM('ORGANISER', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
    `joined_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `dedications` (
    `id` CHAR(36) NOT NULL,
    `donation_id` CHAR(36) NOT NULL,
    `honouree_name` VARCHAR(120) NOT NULL,
    `relationship` VARCHAR(80) NULL,
    `message` TEXT NULL,
    `occasion_date` DATE NULL,
    `notify_email` VARCHAR(120) NULL,
    `notified_at` DATETIME(0) NULL,

    UNIQUE INDEX `dedications_donation_id_key`(`donation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `share_cards` (
    `id` CHAR(36) NOT NULL,
    `subject_type` ENUM('POST', 'DONATION', 'CERTIFICATE', 'CIRCLE') NOT NULL,
    `subject_id` VARCHAR(36) NOT NULL,
    `image_path` VARCHAR(255) NOT NULL,
    `deep_link` VARCHAR(255) NOT NULL,
    `generated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_preferences` (
    `user_id` CHAR(36) NOT NULL,
    `channel_settings` JSON NOT NULL,
    `quiet_hours_from` TIME(0) NULL,
    `quiet_hours_to` TIME(0) NULL,
    `digest_frequency` ENUM('OFF', 'DAILY', 'WEEKLY') NOT NULL DEFAULT 'OFF',
    `updated_at` DATETIME(0) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` CHAR(36) NOT NULL,
    `recipient_id` CHAR(36) NOT NULL,
    `kind` ENUM('DONATION_CONFIRMED', 'NEED_PUBLISHED', 'HOURS_CONFIRMED', 'FOLLOW_UP_REMINDER', 'DEDICATION_ANNIVERSARY', 'DIGEST') NOT NULL,
    `payload` JSON NOT NULL,
    `channel` ENUM('PUSH', 'SMS', 'EMAIL', 'IN_APP') NOT NULL,
    `delivered_at` DATETIME(0) NULL,
    `read_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `notifications_recipient_id_read_at_idx`(`recipient_id`, `read_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `moderation_reports` (
    `id` CHAR(36) NOT NULL,
    `reporter_id` CHAR(36) NOT NULL,
    `target_type` ENUM('ORGANIZATION', 'NEED', 'POST', 'COMMENT') NOT NULL,
    `target_id` VARCHAR(36) NOT NULL,
    `reason` ENUM('MISLEADING', 'OFFENSIVE', 'DUPLICATE', 'FRAUD_SUSPECTED', 'OTHER') NOT NULL,
    `detail` TEXT NULL,
    `state` ENUM('OPEN', 'UPHELD', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
    `resolved_by` CHAR(36) NULL,
    `resolved_at` DATETIME(0) NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_log` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `actor_id` CHAR(36) NULL,
    `action` VARCHAR(80) NOT NULL,
    `target_type` VARCHAR(40) NOT NULL,
    `target_id` VARCHAR(36) NOT NULL,
    `before_value` JSON NULL,
    `after_value` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `occurred_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `audit_log_target_type_target_id_occurred_at_idx`(`target_type`, `target_id`, `occurred_at`),
    INDEX `audit_log_actor_id_occurred_at_idx`(`actor_id`, `occurred_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `donations` ADD CONSTRAINT `donations_circle_id_fkey` FOREIGN KEY (`circle_id`) REFERENCES `donation_circles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `follows` ADD CONSTRAINT `follows_follower_id_fkey` FOREIGN KEY (`follower_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donation_circles` ADD CONSTRAINT `donation_circles_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `donor_profiles`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `circle_memberships` ADD CONSTRAINT `circle_memberships_circle_id_fkey` FOREIGN KEY (`circle_id`) REFERENCES `donation_circles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `circle_memberships` ADD CONSTRAINT `circle_memberships_donor_id_fkey` FOREIGN KEY (`donor_id`) REFERENCES `donor_profiles`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `dedications` ADD CONSTRAINT `dedications_donation_id_fkey` FOREIGN KEY (`donation_id`) REFERENCES `donations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification_preferences` ADD CONSTRAINT `notification_preferences_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_recipient_id_fkey` FOREIGN KEY (`recipient_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_reports` ADD CONSTRAINT `moderation_reports_reporter_id_fkey` FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `moderation_reports` ADD CONSTRAINT `moderation_reports_resolved_by_fkey` FOREIGN KEY (`resolved_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
