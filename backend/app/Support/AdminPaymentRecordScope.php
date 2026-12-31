<?php

namespace App\Support;

final class AdminPaymentRecordScope
{
    // Identify records produced by the existing sandbox workflows, not verified bank transfers.
    // A non-matching record is unverified, never automatically treated as live or settled.
    public const SQL = "CASE WHEN payments.provider = 'manual' AND (
        (payments.booking_id IS NOT NULL AND payments.idempotency_key = CONCAT('sandbox-booking-', payments.booking_id))
        OR (payments.advertisement_id IS NOT NULL AND payments.idempotency_key = CONCAT('sandbox-ad-', payments.advertisement_id))
        OR (payments.subscription_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM subscriptions
            WHERE subscriptions.id = payments.subscription_id
              AND payments.idempotency_key LIKE CONCAT('subscription-', subscriptions.business_id, '-%')
              AND CHAR_LENGTH(payments.idempotency_key) = CHAR_LENGTH(CONCAT('subscription-', subscriptions.business_id, '-')) + 36
        ))
    ) THEN 'sandbox' ELSE 'unverified' END";
}
