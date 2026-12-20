import { LightningElement, api } from 'lwc';

const PROFILE_PHOTO = './assets/profile.jpg';

const ROLES = [
    'Salesforce Success Guide',
    'Ex-Salesforce Developer',
    'Integration Specialist',
    'Apex & LWC Enthusiast',
    'Trusted Customer Advisor'
];

const TYPE_SPEED = 70;
const DELETE_SPEED = 35;
const HOLD_DELAY = 1600;
const NEXT_WORD_DELAY = 400;
const COUNTER_DURATION = 1800;

const NAV_ITEMS = [
    { id: 'about', label: 'About' },
    { id: 'success', label: 'What I Do' },
    { id: 'skills', label: 'Skills' },
    { id: 'journey', label: 'Journey' },
    { id: 'contact', label: 'Contact' }
];

const STATS = [
    { id: 'years', target: 3.5, decimals: 1, suffix: '+', label: 'Years in the Salesforce ecosystem' },
    { id: 'dev', target: 3, decimals: 0, suffix: '', label: 'Years as a Salesforce Developer' },
    { id: 'areas', target: 4, decimals: 0, suffix: '', label: 'Core areas: Apex, LWC, Integrations, Admin' },
    { id: 'customer', target: 100, decimals: 0, suffix: '%', label: 'Customer-first mindset' }
];

const RESPONSIBILITIES = [
    {
        id: 'adoption',
        icon: 'utility:people',
        title: 'Onboarding & Adoption',
        text: 'Guide customers from go-live to real usage with tailored adoption plans, user engagement strategies and change-management best practices.'
    },
    {
        id: 'coaching',
        icon: 'utility:knowledge_base',
        title: 'Expert Coaching',
        text: 'Deliver focused 1:1 and 1:many coaching sessions on features, configuration and best practices so teams can move faster with confidence.'
    },
    {
        id: 'health',
        icon: 'utility:success',
        title: 'Org Health & Optimization',
        text: 'Review org health using Salesforce Optimizer and Health Check, and recommend fixes for technical debt, limits, performance and security.'
    },
    {
        id: 'value',
        icon: 'utility:chart',
        title: 'Success Planning & Value',
        text: 'Co-create success plans tied to business outcomes, define KPIs and track the value customers get from their Salesforce investment.'
    },
    {
        id: 'roadmap',
        icon: 'utility:strategy',
        title: 'Roadmap Guidance',
        text: 'Map customer goals to product capabilities and the Salesforce roadmap, helping prioritize what to configure, build or adopt next.'
    },
    {
        id: 'release',
        icon: 'utility:light_bulb',
        title: 'Release Readiness',
        text: 'Prepare customers for the three seasonal releases by highlighting impactful features, retirements and required actions.'
    },
    {
        id: 'advisor',
        icon: 'utility:groups',
        title: 'Trusted Advisor',
        text: 'Partner with Account Executives, Customer Success Managers, Support and Partners to unblock challenges and drive the right resolution.'
    },
    {
        id: 'enablement',
        icon: 'utility:education',
        title: 'Enablement & Learning',
        text: 'Curate learning paths with Trailhead, Help articles and Success content so admins and developers keep growing their skills.'
    }
];

const SKILLS = [
    {
        id: 'apex',
        icon: 'utility:apex',
        title: 'Apex & Backend',
        tags: ['Apex Classes', 'Trigger Frameworks', 'Batch / Queueable', 'Schedulable', 'SOQL & SOSL', 'Test Classes', 'Governor Limits']
    },
    {
        id: 'lwc',
        icon: 'utility:component_customization',
        title: 'LWC & UI',
        tags: ['Lightning Web Components', 'Lightning Data Service', 'Wire Adapters', 'Aura', 'Lightning App Builder', 'SLDS']
    },
    {
        id: 'integration',
        icon: 'utility:integration',
        title: 'Integrations',
        tags: ['REST APIs', 'SOAP APIs', 'Apex Callouts', 'Named Credentials', 'Connected Apps & OAuth', 'Platform Events']
    },
    {
        id: 'admin',
        icon: 'utility:settings',
        title: 'Admin & Configuration',
        tags: ['Flows', 'Security & Sharing', 'Profiles & Permission Sets', 'Data Modeling', 'Reports & Dashboards', 'Validation Rules', 'Data Loader']
    },
    {
        id: 'success',
        icon: 'utility:trending',
        title: 'Success & Advisory',
        tags: ['Success Plans', 'Org Health Reviews', 'Adoption Strategy', 'Release Readiness', 'Stakeholder Management', 'Coaching']
    }
];

const JOURNEY = [
    {
        id: 'sg',
        icon: 'utility:people',
        role: 'Success Guide',
        org: 'Salesforce',
        period: 'Present',
        current: true,
        points: [
            'Guide customers on adoption, best practices and org health across the Salesforce platform.',
            'Deliver coaching sessions and success plans tied to measurable business outcomes.',
            'Partner with account teams, Support and Partners as a technical advisor.',
            'Bring hands-on developer depth to every customer conversation.'
        ]
    },
    {
        id: 'dev',
        icon: 'utility:apex',
        role: 'Salesforce Developer',
        org: '3 years',
        period: 'Previously',
        current: false,
        points: [
            'Built and maintained Apex triggers, batch and queueable jobs with strong test coverage.',
            'Developed Lightning Web Components for custom, user-friendly experiences.',
            'Designed REST & SOAP integrations using callouts, Named Credentials and Platform Events.',
            'Owned admin work end to end: Flows, security model, data model, reports and deployments.'
        ]
    }
];

const TOOLKIT = [
    'Apex',
    'LWC',
    'SOQL',
    'Flows',
    'REST API',
    'SOAP API',
    'Platform Events',
    'Named Credentials',
    'Salesforce DX',
    'VS Code',
    'Git',
    'Data Loader',
    'Optimizer',
    'Health Check',
    'Trailhead'
];

const BRIDGE_POINTS = [
    'I speak both business and code, so I translate goals into solutions that actually ship.',
    'I can read the Apex, Flows and integrations behind an issue, not just the symptoms.',
    'My guidance is grounded in real implementation experience and governor-limit reality.',
    'I focus on adoption and outcomes, not just features.'
];

// Contact API (api/ folder). Local preview talks to `npm run dev` there instead of production,
// with Cloudflare's always-pass Turnstile test key since the real one only works on the live site.
const IS_LOCAL = window.location.hostname === 'localhost';
const CONTACT_ENDPOINT = IS_LOCAL
    ? 'http://localhost:8787/api/contact'
    : 'https://sougato-portfolio-api.sougato-portfolio-api.workers.dev/api/contact';
const TURNSTILE_SITE_KEY = IS_LOCAL ? '1x00000000000000000000AA' : '0x4AAAAAAG5XAQlotNaguNJG';

const STAR_COUNT = 220;

// top/width/duration in %, px and seconds; negative delays start clouds mid-flight.
const CLOUDS = [
    { top: 7, width: 220, duration: 70, delay: -10, opacity: 0.1 },
    { top: 21, width: 160, duration: 90, delay: -55, opacity: 0.07 },
    { top: 40, width: 260, duration: 110, delay: -30, opacity: 0.06 },
    { top: 62, width: 180, duration: 85, delay: -70, opacity: 0.07 },
    { top: 83, width: 240, duration: 100, delay: -20, opacity: 0.08 }
];

// Seeded so the starfield looks the same on every load.
function seededRandom(seed) {
    let value = seed;
    return () => {
        value = (value * 16807) % 2147483647;
        return (value - 1) / 2147483646;
    };
}

function buildStars() {
    const random = seededRandom(42);
    return Array.from({ length: STAR_COUNT }, (_, index) => {
        const size = (1 + random() * 2).toFixed(1);
        const top = (random() * 100).toFixed(2);
        const left = (random() * 100).toFixed(2);
        const duration = (2 + random() * 4).toFixed(1);
        const delay = (random() * -6).toFixed(1);
        return {
            id: `star-${index}`,
            style: `top: ${top}%; left: ${left}%; width: ${size}px; height: ${size}px; animation-duration: ${duration}s; animation-delay: ${delay}s`
        };
    });
}

function buildClouds() {
    return CLOUDS.map((cloud, index) => ({
        id: `cloud-${index}`,
        style: `top: ${cloud.top}%; width: ${cloud.width}px; opacity: ${cloud.opacity}; animation-duration: ${cloud.duration}s; animation-delay: ${cloud.delay}s`
    }));
}

function formatNumber(value, decimals) {
    return value.toFixed(decimals);
}

function withDelay(items, step) {
    return items.map((item, index) => ({ ...item, revealStyle: `--sgp-delay: ${index * step}ms` }));
}

export default class Portfolio extends LightningElement {
    @api fullName = 'Sougato Ghosh';
    @api headline = 'Developer turned Success Guide — helping customers get real value out of Salesforce.';
    @api email = 'sougato.ghosh99@gmail.com';
    @api linkedinUrl = 'https://www.linkedin.com/in/sougato-ghosh-835638187/';

    profilePhoto = PROFILE_PHOTO;
    contactEndpoint = CONTACT_ENDPOINT;
    turnstileSiteKey = TURNSTILE_SITE_KEY;
    stars = buildStars();
    clouds = buildClouds();
    navItems = NAV_ITEMS;
    responsibilities = withDelay(RESPONSIBILITIES, 70);
    skills = withDelay(SKILLS, 90);
    journey = withDelay(JOURNEY, 150);
    bridgePoints = BRIDGE_POINTS.map((text, index) => ({ id: `bridge-${index}`, text }));
    stats = withDelay(
        STATS.map((stat) => ({ ...stat, display: formatNumber(0, stat.decimals) })),
        90
    );
    typedText = '';

    roleIndex = 0;
    deleting = false;
    typingTimer;
    counterFrame;
    countersStarted = false;
    observer;
    observerReady = false;
    reducedMotion = false;

    get firstName() {
        return (this.fullName || '').trim().split(/\s+/)[0];
    }

    get marqueeItems() {
        // Rendered twice so the CSS loop scrolls seamlessly.
        return [...TOOLKIT, ...TOOLKIT].map((label, index) => ({ id: `tool-${index}`, label }));
    }

    get hasEmail() {
        return Boolean(this.email);
    }

    get emailHref() {
        return `mailto:${this.email}`;
    }

    get hasLinkedin() {
        return Boolean(this.linkedinUrl);
    }

    get currentYear() {
        return new Date().getFullYear();
    }

    connectedCallback() {
        this.reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (this.reducedMotion) {
            this.typedText = ROLES[0];
        } else {
            this.typeTick();
        }
    }

    renderedCallback() {
        if (this.observerReady) {
            return;
        }
        this.observerReady = true;

        const targets = this.template.querySelectorAll('.reveal');
        if (this.reducedMotion || typeof IntersectionObserver === 'undefined') {
            targets.forEach((el) => el.classList.add('is-visible'));
            this.startCounters();
            return;
        }

        this.observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) {
                        return;
                    }
                    entry.target.classList.add('is-visible');
                    if (entry.target.dataset.counter !== undefined) {
                        this.startCounters();
                    }
                    this.observer.unobserve(entry.target);
                });
            },
            { threshold: 0.15 }
        );
        targets.forEach((el) => this.observer.observe(el));
    }

    disconnectedCallback() {
        clearTimeout(this.typingTimer);
        cancelAnimationFrame(this.counterFrame);
        if (this.observer) {
            this.observer.disconnect();
        }
    }

    typeTick() {
        const word = ROLES[this.roleIndex];
        let delay;

        if (!this.deleting) {
            this.typedText = word.slice(0, this.typedText.length + 1);
            if (this.typedText === word) {
                this.deleting = true;
                delay = HOLD_DELAY;
            } else {
                delay = TYPE_SPEED;
            }
        } else {
            this.typedText = word.slice(0, this.typedText.length - 1);
            if (!this.typedText) {
                this.deleting = false;
                this.roleIndex = (this.roleIndex + 1) % ROLES.length;
                delay = NEXT_WORD_DELAY;
            } else {
                delay = DELETE_SPEED;
            }
        }

        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this.typingTimer = setTimeout(() => this.typeTick(), delay);
    }

    startCounters() {
        if (this.countersStarted) {
            return;
        }
        this.countersStarted = true;

        if (this.reducedMotion) {
            this.stats = this.stats.map((stat) => ({ ...stat, display: formatNumber(stat.target, stat.decimals) }));
            return;
        }

        const start = performance.now();
        const step = (now) => {
            const progress = Math.min((now - start) / COUNTER_DURATION, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            this.stats = this.stats.map((stat) => ({
                ...stat,
                display: formatNumber(stat.target * eased, stat.decimals)
            }));
            if (progress < 1) {
                // eslint-disable-next-line @lwc/lwc/no-async-operation
                this.counterFrame = requestAnimationFrame(step);
            }
        };
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this.counterFrame = requestAnimationFrame(step);
    }

    handleNavClick(event) {
        const section = this.template.querySelector(`[data-section="${event.currentTarget.dataset.target}"]`);
        if (section) {
            section.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
    }

    handleCardMove(event) {
        const card = event.currentTarget;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--sgp-mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--sgp-my', `${event.clientY - rect.top}px`);
    }
}
