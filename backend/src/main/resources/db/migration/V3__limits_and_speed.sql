-- All locks first, in one order, so this can't get stuck with people who are using the old version meanwhile
LOCK TABLE push_target IN ACCESS EXCLUSIVE MODE;
LOCK TABLE notification_outbox, contact_reveal, booking, job, job_user IN SHARE ROW EXCLUSIVE MODE;

-- Speed: these were read row by row
CREATE INDEX booking_job ON booking (job_id, starts_at);
CREATE INDEX contact_reveal_booking ON contact_reveal (booking_id, viewer_id);
CREATE INDEX push_target_user ON push_target (user_id);
CREATE INDEX outbox_user ON notification_outbox (user_id);

-- Someone who deletes the Jobs profile and comes back within 7 days gets the same number back, so limits, reports
-- and blocks still count. The phone itself is not kept, only a code made from it.
CREATE TABLE deleted_profile (
    user_id uuid PRIMARY KEY REFERENCES job_user (id) ON DELETE CASCADE,
    phone_hash bytea NOT NULL,
    deleted_at timestamptz NOT NULL
);

-- Every photo sent, so there can be a daily limit and photos that no job uses can be deleted
CREATE TABLE photo (
    photo_key varchar(120) PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES job_user (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL
);
CREATE INDEX photo_user ON photo (user_id, created_at);
CREATE INDEX job_photo ON job (photo_key) WHERE photo_key IS NOT NULL;
INSERT INTO photo (photo_key, user_id, created_at)
    SELECT photo_key, min(employer_id::text)::uuid, min(posted_at) FROM job WHERE photo_key IS NOT NULL GROUP BY photo_key;

-- Knowing someone's device ID is not enough to stop their notifications
ALTER TABLE push_target DROP CONSTRAINT push_target_app_id_device_id_key;
ALTER TABLE push_target ADD UNIQUE (user_id, app_id, device_id);
