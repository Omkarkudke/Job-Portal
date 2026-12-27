ALTER TABLE job DROP CONSTRAINT job_pay_unit_check;
ALTER TABLE job ADD CONSTRAINT job_pay_unit_check CHECK (pay_unit IN ('MONTH', 'WEEK', 'DAY', 'PIECE', 'JOB'));
