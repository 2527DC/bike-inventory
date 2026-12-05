-- Add INVOICED status to POStatus so Purchase Orders can be marked invoiced cleanly
-- without coupling PO line items to AI Vendor Invoice partial billing.

ALTER TYPE "POStatus" ADD VALUE IF NOT EXISTS 'INVOICED';
