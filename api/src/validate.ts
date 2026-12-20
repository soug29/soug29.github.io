// Server-side copy of the contact form rules. Keep in sync with
// src/modules/my/contactForm/contactForm.js and migrations/0001_create_contact_messages.sql.

export const REASONS = ['job', 'salesforce-help', 'collaboration', 'hello'] as const;

export type Reason = (typeof REASONS)[number];

export interface ContactMessage {
    name: string;
    email: string;
    reason: Reason;
    message: string;
}

export type FieldErrors = Partial<Record<keyof ContactMessage, string>>;

export type ValidationResult = { ok: true; data: ContactMessage } | { ok: false; fieldErrors: FieldErrors };

const NAME_MIN = 2;
const NAME_MAX = 80;
const EMAIL_MAX = 254;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isReason(value: string): value is Reason {
    return (REASONS as readonly string[]).includes(value);
}

export function validateContact(input: unknown): ValidationResult {
    const body = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
    const text = (key: string): string => {
        const value = body[key];
        return typeof value === 'string' ? value.trim() : '';
    };

    const name = text('name');
    const email = text('email');
    const reason = text('reason');
    const message = text('message');
    const fieldErrors: FieldErrors = {};

    if (!name) {
        fieldErrors.name = 'Please tell me your name.';
    } else if (name.length < NAME_MIN) {
        fieldErrors.name = 'That name looks a little short.';
    } else if (name.length > NAME_MAX) {
        fieldErrors.name = `Please keep it under ${NAME_MAX} characters.`;
    }

    if (!email) {
        fieldErrors.email = 'I need your email to reply.';
    } else if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
        fieldErrors.email = "That email doesn't look right.";
    }

    if (!isReason(reason)) {
        fieldErrors.reason = "Pick what it's about.";
    }

    if (!message) {
        fieldErrors.message = 'Write me a short message.';
    } else if (message.length < MESSAGE_MIN) {
        fieldErrors.message = `A little more detail, please (at least ${MESSAGE_MIN} characters).`;
    } else if (message.length > MESSAGE_MAX) {
        fieldErrors.message = `Please keep it under ${MESSAGE_MAX} characters.`;
    }

    if (Object.keys(fieldErrors).length > 0 || !isReason(reason)) {
        return { ok: false, fieldErrors };
    }
    return { ok: true, data: { name, email, reason, message } };
}
