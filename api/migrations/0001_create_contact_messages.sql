-- Messages submitted through the portfolio contact form.
-- Limits mirror api/src/validate.ts so bad data can't get in even if validation is bypassed.
CREATE TABLE contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
    email TEXT NOT NULL CHECK (length(email) <= 254),
    reason TEXT NOT NULL CHECK (reason IN ('job', 'salesforce-help', 'collaboration', 'hello')),
    message TEXT NOT NULL CHECK (length(message) BETWEEN 10 AND 2000),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'replied')),
    -- Salted SHA-256 of the sender's IP, used only for rate limiting. The raw IP is never stored.
    ip_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_contact_messages_ip_hash_created_at ON contact_messages (ip_hash, created_at);
