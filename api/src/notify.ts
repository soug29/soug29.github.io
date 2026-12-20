import type { ContactMessage, Reason } from './validate';

const RESEND_URL = 'https://api.resend.com/emails';
// Resend's shared sender works without a verified domain, but only delivers to the account owner's address.
const FROM = 'Portfolio Contact <onboarding@resend.dev>';

const REASON_LABELS: Record<Reason, string> = {
    job: 'Job opportunity',
    'salesforce-help': 'Salesforce help',
    collaboration: 'Collaboration',
    hello: 'Just saying hi'
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildHtml(contact: ContactMessage, id: number | undefined): string {
    const rows = [
        ['Name', escapeHtml(contact.name)],
        ['Email', `<a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`],
        ['Reason', REASON_LABELS[contact.reason]]
    ]
        .map(([label, value]) => `<tr><td style="padding:4px 16px 4px 0;color:#64748b">${label}</td><td style="padding:4px 0">${value}</td></tr>`)
        .join('');

    return `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;color:#0f172a;max-width:560px">
<h2 style="margin:0 0 12px;font-size:18px">New message from your portfolio</h2>
<table style="border-collapse:collapse;margin-bottom:16px">${rows}</table>
<div style="white-space:pre-wrap;padding:14px 16px;background:#f1f5f9;border-radius:8px;line-height:1.5">${escapeHtml(contact.message)}</div>
<p style="margin-top:16px;color:#64748b;font-size:13px">Hit reply to answer ${escapeHtml(contact.name)} directly.${id ? ` Message #${id}.` : ''}</p>
</div>`;
}

function buildText(contact: ContactMessage): string {
    return `New message from your portfolio

Name: ${contact.name}
Email: ${contact.email}
Reason: ${REASON_LABELS[contact.reason]}

${contact.message}`;
}

export async function sendNotification(env: Env, contact: ContactMessage, id: number | undefined): Promise<void> {
    if (!env.RESEND_API_KEY) {
        console.warn('RESEND_API_KEY is not set; skipping email notification');
        return;
    }

    const response = await fetch(RESEND_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            from: FROM,
            to: [env.NOTIFY_EMAIL],
            reply_to: contact.email,
            // Newlines in a subject break the email headers, so flatten the name.
            subject: `Portfolio: ${REASON_LABELS[contact.reason]} from ${contact.name.replace(/\s+/g, ' ')}`,
            html: buildHtml(contact, id),
            text: buildText(contact)
        })
    });

    if (!response.ok) {
        console.error('Email notification failed', response.status, await response.text());
    }
}
