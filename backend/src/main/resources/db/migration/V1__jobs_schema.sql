CREATE TABLE job_user (
    id uuid PRIMARY KEY,
    phone varchar(64) NOT NULL UNIQUE,
    name varchar(120),
    mode varchar(10) CHECK (mode IN ('HIRING', 'SEEKING')),
    language varchar(2) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'mr', 'hi')),
    adult_confirmed_at timestamptz,
    notice_version varchar(20),
    blocked boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL
);

CREATE TABLE consent_record (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES job_user (id),
    notice_version varchar(20) NOT NULL,
    language varchar(2) NOT NULL,
    given_at timestamptz NOT NULL,
    withdrawn_at timestamptz
);

CREATE TABLE job (
    id uuid PRIMARY KEY,
    employer_id uuid NOT NULL REFERENCES job_user (id),
    client_ref varchar(64),
    kind varchar(10) NOT NULL CHECK (kind IN ('REGULAR', 'ONE_TIME', 'SKILLED')),
    category varchar(60) NOT NULL,
    title varchar(80) NOT NULL,
    photo_key varchar(120),
    indoor boolean NOT NULL,
    urgency varchar(10) NOT NULL CHECK (urgency IN ('URGENT', 'THIS_WEEK', 'NO_HURRY')),
    urgent_until timestamptz,
    join_by date,
    people_needed int NOT NULL CHECK (people_needed BETWEEN 1 AND 50),
    pay_min int NOT NULL CHECK (pay_min > 0),
    pay_max int NOT NULL CHECK (pay_max >= pay_min),
    pay_unit varchar(10) NOT NULL CHECK (pay_unit IN ('MONTH', 'DAY', 'PIECE', 'JOB')),
    payday varchar(40),
    shift varchar(10) CHECK (shift IN ('DAY', 'NIGHT', 'CHANGES')),
    work_from time,
    work_to time,
    weekly_off varchar(40),
    starts_at timestamptz,
    details jsonb NOT NULL DEFAULT '[]',
    note varchar(500),
    business_name varchar(120) NOT NULL,
    second_phone varchar(12),
    address varchar(300) NOT NULL,
    area varchar(60) NOT NULL,
    lat double precision NOT NULL,
    lng double precision NOT NULL,
    status varchar(10) NOT NULL CHECK (status IN ('LIVE', 'HIDDEN', 'HELD', 'CLOSED', 'REMOVED')),
    posted_at timestamptz NOT NULL,
    next_check_at timestamptz NOT NULL,
    check_expires_at timestamptz,
    closed_at timestamptz,
    CHECK (kind <> 'ONE_TIME' OR starts_at IS NOT NULL),
    UNIQUE (employer_id, client_ref)
);
CREATE INDEX job_browse ON job (kind) WHERE status = 'LIVE';
CREATE INDEX job_employer ON job (employer_id, posted_at DESC);

CREATE TABLE interview_slot (
    id uuid PRIMARY KEY,
    job_id uuid NOT NULL REFERENCES job (id) ON DELETE CASCADE,
    starts_at timestamptz NOT NULL,
    capacity int NOT NULL,
    booked_count int NOT NULL DEFAULT 0,
    CHECK (booked_count >= 0 AND booked_count <= capacity),
    UNIQUE (job_id, starts_at)
);

CREATE SEQUENCE booking_reference START 1001;
CREATE TABLE booking (
    id uuid PRIMARY KEY,
    reference varchar(20) NOT NULL UNIQUE,
    job_id uuid NOT NULL REFERENCES job (id) ON DELETE CASCADE,
    worker_id uuid NOT NULL REFERENCES job_user (id),
    slot_id uuid NOT NULL REFERENCES interview_slot (id) ON DELETE CASCADE,
    starts_at timestamptz NOT NULL,
    status varchar(24) NOT NULL CHECK (status IN
        ('BOOKED', 'CANCELLED', 'CANCELLED_BY_EMPLOYER', 'ATTENDED', 'NO_SHOW', 'HIRED', 'NOT_HIRED')),
    cancel_reason varchar(20),
    late_cancel boolean NOT NULL DEFAULT false,
    no_show_at timestamptz,
    disputed boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL
);
CREATE UNIQUE INDEX booking_one_active ON booking (job_id, worker_id) WHERE status = 'BOOKED';
CREATE INDEX booking_worker ON booking (worker_id, starts_at);
CREATE INDEX booking_slot ON booking (slot_id);

CREATE TABLE report (
    id uuid PRIMARY KEY,
    reporter_id uuid NOT NULL REFERENCES job_user (id),
    job_id uuid REFERENCES job (id) ON DELETE SET NULL,
    reported_user_id uuid NOT NULL REFERENCES job_user (id),
    about varchar(10) NOT NULL CHECK (about IN ('JOB', 'PERSON')),
    reason varchar(20) NOT NULL,
    text varchar(500),
    status varchar(12) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'RESOLVED')),
    created_at timestamptz NOT NULL,
    resolve_due timestamptz NOT NULL,
    resolved_at timestamptz,
    UNIQUE (reporter_id, about, job_id, reported_user_id)
);
CREATE INDEX report_job ON report (job_id);

-- Security logs. No foreign keys, so they outlive the rows they describe.
CREATE TABLE contact_reveal (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id uuid NOT NULL,
    viewer_id uuid NOT NULL,
    seen_at timestamptz NOT NULL
);
CREATE TABLE moderation_action (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_id uuid NOT NULL,
    action varchar(20) NOT NULL,
    target_id uuid NOT NULL,
    reason varchar(300),
    created_at timestamptz NOT NULL
);

CREATE TABLE push_target (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES job_user (id) ON DELETE CASCADE,
    app_id varchar(80) NOT NULL,
    device_id varchar(120) NOT NULL,
    token varchar(512) NOT NULL UNIQUE,
    last_seen timestamptz NOT NULL,
    UNIQUE (app_id, device_id)
);

CREATE TABLE notification_outbox (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES job_user (id) ON DELETE CASCADE,
    type varchar(30) NOT NULL,
    job_id uuid,
    booking_id uuid,
    send_after timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    status varchar(10) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'SENDING', 'SENT', 'FAILED', 'SKIPPED')),
    attempts int NOT NULL DEFAULT 0,
    claimed_at timestamptz
);
CREATE INDEX outbox_due ON notification_outbox (send_after) WHERE status IN ('PENDING', 'SENDING');
CREATE INDEX outbox_booking ON notification_outbox (booking_id);

-- Starts empty on purpose: load a rate only after the labour office confirms the zone and dates.
CREATE TABLE minimum_wage_rate (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    daily int NOT NULL,
    monthly int NOT NULL,
    valid_from date NOT NULL,
    valid_to date NOT NULL,
    source varchar(300) NOT NULL
);
