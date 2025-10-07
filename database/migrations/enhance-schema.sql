-- Enhance Schema Migration for Cooperative Society Database
-- This script applies schema enhancements safely to an existing database
-- Run this after the base schema is applied

SET foreign_key_checks = 0;

-- Update members table
ALTER TABLE members 
ADD COLUMN verification_status ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending' AFTER status,
ADD COLUMN verification_docs JSON AFTER verification_status,
ADD COLUMN kyc_date DATE AFTER verification_docs,
ADD INDEX idx_verification_status (verification_status);

-- Update file_uploads table
ALTER TABLE file_uploads 
ADD COLUMN metadata_tags JSON AFTER entity_id,
ADD COLUMN virus_scan_status ENUM('Clean', 'Infected', 'Pending') DEFAULT 'Pending' AFTER metadata_tags,
ADD COLUMN proof_type ENUM('Payment', 'Collateral', 'Verification') AFTER virus_scan_status,
ADD COLUMN file_category VARCHAR(50) AFTER proof_type,
ADD INDEX idx_proof_type (proof_type),
ADD INDEX idx_virus_scan_status (virus_scan_status);

-- Update emi_schedules table
ALTER TABLE emi_schedules 
ADD COLUMN schedule_type VARCHAR(50) DEFAULT 'Monthly' AFTER transaction_id,
ADD COLUMN reminders JSON AFTER schedule_type,
ADD INDEX idx_schedule_type (schedule_type);

-- Create new loan_collateral table
CREATE TABLE IF NOT EXISTS loan_collateral (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    loan_id VARCHAR(36) NOT NULL,
    type ENUM('property', 'gold', 'shares', 'fd') NOT NULL,
    description TEXT NOT NULL,
    value DECIMAL(12,2) NOT NULL,
    documents JSON,
    status ENUM('Verified', 'Pending', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (loan_id) REFERENCES loan_applications(id) ON DELETE CASCADE,
    INDEX idx_loan_id (loan_id),
    INDEX idx_status (status),
    INDEX idx_type (type)
);

-- Additional indexes
CREATE INDEX IF NOT EXISTS idx_loan_collateral_loan_status ON loan_collateral(loan_id, status);

SET foreign_key_checks = 1;

-- End of migration