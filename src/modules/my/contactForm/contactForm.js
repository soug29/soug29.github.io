import { LightningElement, api } from 'lwc';

const NAME_MAX = 80;
const EMAIL_MAX = 254;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;
const COUNTER_WARN_RATIO = 0.9;
const MOCK_DELAY = 1200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GENERIC_ERROR = "Your message wasn't sent. Please try again, or email me directly.";
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TURNSTILE_TIMEOUT = 20000;
const TURNSTILE_ERROR = "We couldn't confirm you're human. Please refresh the page and try again, or email me directly.";

const REASONS = [
    { value: 'job', label: 'Job opportunity' },
    { value: 'salesforce-help', label: 'Salesforce help' },
    { value: 'collaboration', label: 'Collaboration' },
    { value: 'hello', label: 'Just saying hi' }
];

const FIELDS = ['name', 'email', 'reason', 'message'];

// "website" is a honeypot: hidden from people, so only bots fill it in.
const EMPTY_VALUES = { name: '', email: '', reason: '', message: '', website: '' };

// Burst directions for the sparkles around the success check.
const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

// One script tag for the whole page, loaded only once a form actually needs it.
let turnstileLoader;
function loadTurnstile() {
    if (!turnstileLoader) {
        turnstileLoader = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = TURNSTILE_SRC;
            script.async = true;
            script.onload = () => resolve(window.turnstile);
            script.onerror = () => {
                turnstileLoader = undefined;
                reject(new Error(TURNSTILE_ERROR));
            };
            document.head.appendChild(script);
        });
    }
    return turnstileLoader;
}

function validate(field, raw) {
    const value = raw.trim();
    switch (field) {
        case 'name':
            if (!value) {
                return 'Please tell me your name.';
            }
            if (value.length < 2) {
                return 'That name looks a little short.';
            }
            return value.length > NAME_MAX ? `Please keep it under ${NAME_MAX} characters.` : '';
        case 'email':
            if (!value) {
                return 'I need your email to reply.';
            }
            return value.length > EMAIL_MAX || !EMAIL_PATTERN.test(value) ? "That email doesn't look right." : '';
        case 'reason':
            return value ? '' : "Pick what it's about.";
        case 'message':
            if (!value) {
                return 'Write me a short message.';
            }
            if (value.length < MESSAGE_MIN) {
                return `A little more detail, please (at least ${MESSAGE_MIN} characters).`;
            }
            return value.length > MESSAGE_MAX ? `Please keep it under ${MESSAGE_MAX} characters.` : '';
        default:
            return '';
    }
}

export default class ContactForm extends LightningElement {
    // Empty until the API exists; the form then simulates a successful send.
    @api endpoint;
    // Cloudflare Turnstile bot check; skipped when empty.
    @api turnstileSiteKey;

    values = { ...EMPTY_VALUES };
    errors = {};
    touched = {};
    status = 'idle'; // idle | submitting | success | error
    submitError = '';
    sentTo = { name: '', email: '' };
    sparks = SPARK_ANGLES.map((angle, index) => ({ id: `spark-${index}`, style: `--cf-angle: ${angle}deg` }));

    nameMax = NAME_MAX;
    emailMax = EMAIL_MAX;
    messageMax = MESSAGE_MAX;

    widgetContainer;
    widgetId;
    widgetVisible = false;
    awaitingToken = false;
    turnstileToken = '';
    tokenWaiters = [];

    renderedCallback() {
        const container = this.refs?.turnstile;
        if (this.turnstileSiteKey && container && container !== this.widgetContainer) {
            this.widgetContainer = container;
            this.mountWidget(container);
        }
    }

    disconnectedCallback() {
        this.removeWidget();
    }

    async mountWidget(container) {
        let turnstile;
        try {
            turnstile = await loadTurnstile();
        } catch {
            // Submitting will time out waiting for a token and show the error then.
            return;
        }
        // The form may have been swapped for the success view while the script loaded.
        if (container !== this.widgetContainer) {
            return;
        }
        this.widgetId = turnstile.render(container, {
            sitekey: this.turnstileSiteKey,
            theme: 'dark',
            size: 'flexible',
            // Invisible unless Cloudflare wants the visitor to click.
            appearance: 'interaction-only',
            'before-interactive-callback': () => {
                this.widgetVisible = true;
            },
            'after-interactive-callback': () => {
                this.widgetVisible = false;
            },
            callback: (token) => this.setToken(token),
            'expired-callback': () => this.setToken(''),
            'error-callback': () => this.setToken('')
        });
    }

    removeWidget() {
        if (this.widgetId !== undefined) {
            window.turnstile.remove(this.widgetId);
        }
        this.widgetId = undefined;
        this.widgetContainer = undefined;
        this.widgetVisible = false;
        this.setToken('');
    }

    setToken(token) {
        this.turnstileToken = token;
        if (token) {
            this.tokenWaiters.forEach((resolve) => resolve(token));
            this.tokenWaiters = [];
        }
    }

    waitForToken() {
        if (!this.turnstileSiteKey || this.turnstileToken) {
            return Promise.resolve(this.turnstileToken);
        }
        return new Promise((resolve, reject) => {
            this.tokenWaiters.push(resolve);
            // eslint-disable-next-line @lwc/lwc/no-async-operation
            setTimeout(() => reject(new Error(TURNSTILE_ERROR)), TURNSTILE_TIMEOUT);
        });
    }

    get isSubmitting() {
        return this.status === 'submitting';
    }

    get isSuccess() {
        return this.status === 'success';
    }

    get hasSubmitError() {
        return this.status === 'error';
    }

    get submitLabel() {
        if (!this.isSubmitting) {
            return 'Send message';
        }
        if (this.awaitingToken) {
            return this.widgetVisible ? 'Tick the box above to send' : 'Verifying…';
        }
        return 'Sending…';
    }

    get turnstileClass() {
        return this.widgetVisible ? 'turnstile turnstile-visible' : 'turnstile';
    }

    get submitClass() {
        return this.isSubmitting ? 'submit submit-loading' : 'submit';
    }

    get fieldState() {
        return Object.fromEntries(
            FIELDS.map((field) => {
                const error = this.errors[field] || '';
                return [field, { error, invalid: String(Boolean(error)), cls: error ? 'field field-invalid' : 'field' }];
            })
        );
    }

    get reasonOptions() {
        return REASONS.map((option) => {
            const checked = this.values.reason === option.value;
            return { ...option, checked, cls: checked ? 'chip chip-selected' : 'chip' };
        });
    }

    get messageLength() {
        return this.values.message.length;
    }

    get counterClass() {
        return this.messageLength >= MESSAGE_MAX * COUNTER_WARN_RATIO ? 'counter counter-warn' : 'counter';
    }

    get senderFirstName() {
        return this.sentTo.name.split(/\s+/)[0];
    }

    handleInput(event) {
        const { field } = event.target.dataset;
        this.values = { ...this.values, [field]: event.target.value };
        if (field === 'reason') {
            this.touched = { ...this.touched, reason: true };
        }
        if (this.touched[field]) {
            this.setError(field);
        }
    }

    handleBlur(event) {
        // Only judge a field once something is typed; empty fields are flagged on submit.
        const { field } = event.target.dataset;
        if (!this.touched[field] && !this.values[field].trim()) {
            return;
        }
        this.touched = { ...this.touched, [field]: true };
        this.setError(field);
    }

    setError(field) {
        this.errors = { ...this.errors, [field]: validate(field, this.values[field]) };
    }

    async handleSubmit(event) {
        event.preventDefault();
        if (this.isSubmitting) {
            return;
        }

        this.errors = Object.fromEntries(FIELDS.map((field) => [field, validate(field, this.values[field])]));
        this.touched = Object.fromEntries(FIELDS.map((field) => [field, true]));
        const firstInvalid = FIELDS.find((field) => this.errors[field]);
        if (firstInvalid) {
            this.template.querySelector(`[data-field="${firstInvalid}"]`).focus();
            return;
        }

        const payload = {
            name: this.values.name.trim(),
            email: this.values.email.trim(),
            reason: this.values.reason,
            message: this.values.message.trim(),
            website: this.values.website
        };

        this.status = 'submitting';
        this.submitError = '';
        try {
            this.awaitingToken = true;
            payload.turnstileToken = await this.waitForToken();
            this.awaitingToken = false;
            await this.send(payload);
            // The success view replaces the form; a fresh widget mounts when the form comes back.
            this.removeWidget();
            this.sentTo = { name: payload.name, email: payload.email };
            this.values = { ...EMPTY_VALUES };
            this.errors = {};
            this.touched = {};
            this.status = 'success';
        } catch (error) {
            this.awaitingToken = false;
            // Tokens are single-use, so fetch a new one for the retry.
            if (this.widgetId !== undefined) {
                this.setToken('');
                window.turnstile.reset(this.widgetId);
            }
            if (error.fieldErrors) {
                this.errors = { ...this.errors, ...error.fieldErrors };
            }
            this.submitError = error.message || GENERIC_ERROR;
            this.status = 'error';
        }
    }

    async send(payload) {
        if (!this.endpoint) {
            // eslint-disable-next-line @lwc/lwc/no-async-operation
            await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY));
            return;
        }

        let response;
        try {
            response = await fetch(this.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch {
            // Network failures surface as cryptic TypeErrors ("Failed to fetch").
            throw new Error(GENERIC_ERROR);
        }
        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            const error = new Error(body.error || GENERIC_ERROR);
            error.fieldErrors = body.fieldErrors;
            throw error;
        }
    }

    handleReset() {
        this.status = 'idle';
        this.sentTo = { name: '', email: '' };
    }
}
