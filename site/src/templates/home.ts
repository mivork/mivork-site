import type { RenderContext } from './types.ts';
import { logoPicture, renderDocument } from './layout.ts';
import { h, join, pagePath } from './util.ts';

const MESSAGE_MAX_LENGTH = 5000;

const sectionHeading = (id: string, eyebrow: string, heading: string): string => `<p class="section__eyebrow" data-reveal aria-hidden="true">${h(eyebrow)}</p>
      <h2 class="section__heading" id="${id}-title" data-reveal>${h(heading)}</h2>`;

const hero = (ctx: RenderContext): string => {
  const c = ctx.content;
  return `<section class="section hero" id="top" data-section aria-labelledby="top-title" data-section-label="${h(c.hero.label)}">
    <div class="section__inner hero__inner">
      <h1 class="hero__catch" id="top-title" data-reveal>${h(c.hero.catch)}</h1>
      <p class="hero__sub" data-reveal>${h(c.hero.sub)}</p>
      <div class="hero__actions cluster" data-reveal>
        <a class="button button--primary" href="#contact">${lucide('<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2"/><polyline points="22,6 12,13 2,6"/>')} ${h(c.hero.cta)}</a>
        <a class="button button--secondary" href="#services">${lucide('<line x1="5" x2="19" y1="12" y2="12"/><polyline points="12 5 19 12 12 19"/>')} ${h(c.hero.ctaSub)}</a>
      </div>
      <a class="hero__scroll" href="#about" data-scroll-hint><span class="visually-hidden">${h(c.hero.scroll)}</span><span class="hero__scroll-line" aria-hidden="true"></span></a>
    </div>
  </section>`;
};

const about = (ctx: RenderContext): string => {
  const c = ctx.content.about;
  const body = c.body.map((p) => `<p data-reveal>${h(p)}</p>`);
  const points = c.points.map(
    (point, i) => `<li class="feature" data-reveal>
          <h3 class="feature__title">${ABOUT_ICONS[i] ? `<span class="feature__icon">${ABOUT_ICONS[i]}</span>` : ''}${h(point.title)}</h3>
          <p class="feature__text">${h(point.text)}</p>
        </li>`,
  );
  return `<section class="section about" id="about" data-section aria-labelledby="about-title" data-section-label="${h(ctx.content.nav.about)}">
    <div class="section__inner stack">
      ${sectionHeading('about', c.eyebrow, c.heading)}
      <p class="section__lead" data-reveal>${h(c.lead)}</p>
      <div class="about__body stack">
        ${join(body, '\n        ')}
      </div>
      <figure class="about__diagram" data-reveal>
        <svg viewBox="0 0 720 110" role="img" aria-label="${h(c.points.map((point) => point.title).join(' / '))}">
          <line x1="120" y1="36" x2="600" y2="36" stroke="currentColor" stroke-width="1" opacity="0.35"/>
          ${c.points.map((point, i) => `<circle cx="${120 + i * 240}" cy="36" r="7" fill="currentColor"/><text x="${120 + i * 240}" y="78" text-anchor="middle" fill="currentColor" font-size="15">${h(point.title)}</text>`).join('')}
        </svg>
      </figure>
      <ul class="about__features grid" role="list">
        ${join(points, '\n        ')}
      </ul>
    </div>
  </section>`;
};

const SERVICES_SPLIT = 6;

/* Lucide Icons (MIT License) — inline SVG, 24x24 viewBox, stroke-based */
const lucide = (paths: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

/* About feature icons (index-based) */
const ABOUT_ICONS: string[] = [
  lucide('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'), /* users */
  lucide('<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'), /* compass */
  lucide('<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'), /* globe */
];

/* Process step icons (index-based) */
const PROCESS_ICONS: string[] = [
  lucide('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'), /* message-square */
  lucide('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>'), /* user-plus */
  lucide('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'), /* wrench */
  lucide('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'), /* check-circle */
];

/* Operator section label icons */
const OPERATOR_ICONS: Record<string, string> = {
  name: lucide('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'), /* user */
  fields: lucide('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'), /* layout-grid */
  education: lucide('<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 6 3 6 3s3 0 6-3v-5"/>'), /* graduation-cap */
  activities: lucide('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'), /* heart */
  art: lucide('<circle cx="13.5" cy="6.5" r="2.5"/><path d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2"/><path d="M17.4 17.4 22 22"/><circle cx="8.5" cy="8.5" r="1.5"/><circle cx="6.5" cy="13.5" r="1.5"/><circle cx="10.5" cy="17.5" r="1.5"/>'), /* palette */
  thoughts: lucide('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'), /* message-square */
  form: lucide('<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>'), /* briefcase */
  community: lucide('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'), /* users */
  craft: lucide('<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>'), /* hammer */
};

const SERVICE_ICONS: Record<string, string> = {
  infrastructure: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>',
  iac: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  web: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  documents: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><line x1="8" x2="16" y1="13" y2="13"/><line x1="8" x2="16" y1="17" y2="17"/></svg>',
  ai: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>',
  translation: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>',
  data: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>',
  content: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>',
  education: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 6 3 6 3s3 0 6-3v-5"/></svg>',
  automation: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
  support: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"/></svg>',
  products: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
};

const serviceCard = (item: { id: string; title: string; text: string; details?: string[] }, index: number): string => {
  const icon = SERVICE_ICONS[item.id] ?? '';
  const detailsList = item.details && item.details.length > 0
    ? `\n          <ul class="service-card__details" role="list">${item.details.map((d) => `<li>${h(d)}</li>`).join('')}</ul>`
    : '';
  return `<li class="service-card" data-reveal data-service="${h(item.id)}">
          <span class="service-card__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
          <h3 class="service-card__title">${icon ? `<span class="service-card__icon">${icon}</span>` : ''}${h(item.title)}</h3>
          <p class="service-card__text">${h(item.text)}</p>${detailsList}
        </li>`;
};

const services1 = (ctx: RenderContext): string => {
  const c = ctx.content.services;
  const items = c.items.slice(0, SERVICES_SPLIT).map((item, i) => serviceCard(item, i));
  return `<section class="section services" id="services" data-section aria-labelledby="services-title" data-section-label="${h(ctx.content.nav.services)}">
    <div class="section__inner stack">
      ${sectionHeading('services', c.eyebrow, c.heading)}
      <p class="section__lead section__lead--small" data-reveal>${h(c.lead)}</p>
      <ul class="services__list" role="list">
        ${join(items, '\n        ')}
      </ul>
    </div>
  </section>`;
};

const services2 = (ctx: RenderContext): string => {
  const c = ctx.content.services;
  const items = c.items.slice(SERVICES_SPLIT).map((item, i) => serviceCard(item, SERVICES_SPLIT + i));
  return `<section class="section services" id="services-2" data-section aria-labelledby="services-2-title" data-section-label="${h(ctx.content.nav.services2)}">
    <div class="section__inner stack">
      ${sectionHeading('services-2', c.eyebrow, c.heading2)}
      <p class="section__lead section__lead--small" data-reveal>${h(c.lead2)}</p>
      <ul class="services__list" role="list">
        ${join(items, '\n        ')}
      </ul>
    </div>
  </section>`;
};

const processSection = (ctx: RenderContext): string => {
  const c = ctx.content.process;
  const steps = c.steps.map(
    (step, i) => `<li class="process-step" data-reveal>
          <span class="process-step__number" aria-hidden="true">0${i + 1}</span>
          <div class="process-step__body">
            <h3 class="process-step__title">${PROCESS_ICONS[i] ? `<span class="process-step__icon">${PROCESS_ICONS[i]}</span>` : ''}${h(step.title)}</h3>
            <p class="process-step__text">${h(step.text)}</p>
            ${step.details?.length ? `<ul class="process-step__details" role="list">${join(step.details.map((detail) => `<li>${h(detail)}</li>`), '')}</ul>` : ''}
          </div>
        </li>`,
  );
  return `<section class="section process" id="process" data-section aria-labelledby="process-title" data-section-label="${h(ctx.content.nav.process)}">
    <div class="section__inner stack">
      ${sectionHeading('process', c.eyebrow, c.heading)}
      <ol class="process__steps" role="list">
        ${join(steps, '\n        ')}
      </ol>
      <div class="process__info grid">
        <div class="notice" data-reveal>
          <h3 class="notice__title">${lucide('<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>')} ${h(c.aiHeading)}</h3>
          <p>${h(c.aiText)}</p>
        </div>
        <div class="notice notice--accent" data-reveal>
          <dl class="notice__reply">
            <dt>${h(c.replyLabel)}</dt>
            <dd>${h(c.replyValue)}</dd>
          </dl>
          <p>${h(c.note)}</p>
        </div>
      </div>
    </div>
  </section>`;
};

const operator = (ctx: RenderContext): string => {
  const c = ctx.content.operator;
  const fields = c.fields.map((field) => `<li class="tag">${h(field)}</li>`);
  const education = c.education.map((item) => `<li>${h(item)}</li>`);
  const activities = c.activities.slice(0, 1).map((item) => `<li>${h(item)}</li>`);
  const community = c.activities.slice(1).map((item) => `<li>${h(item)}</li>`);
  const art = c.art.slice(0, 2).map((item) => `<li>${h(item)}</li>`);
  const craft = c.art.slice(2).map((item) => `<li>${h(item)}</li>`);
  const socialLinks = c.socialLinks.map((social) => `<li class="operator__social-item"><a class="operator__social-link" href="${h(social.url)}" target="_blank" rel="noopener noreferrer"><span class="operator__social-name">${h(social.label)}</span><span class="operator__social-username">${h(social.username)}</span><span class="operator__social-arrow" aria-hidden="true"></span></a></li>`);
  return `<section class="section operator" id="operator" data-section aria-labelledby="operator-title" data-section-label="${h(ctx.content.nav.operator)}">
    <div class="section__inner stack">
      ${sectionHeading('operator', c.eyebrow, c.heading)}
      <div class="operator__grid">
        <div class="operator__card" data-reveal>
          <dl class="operator__list">
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.name ?? ''}${h(c.nameLabel)}</dt>
              <dd class="operator__name">${h(c.name)}</dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.fields ?? ''}${h(c.fieldsLabel)}</dt>
              <dd><ul class="cluster" role="list">${join(fields, '')}</ul></dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.education ?? ''}${h(c.educationLabel)}</dt>
              <dd><ul class="operator__plain-list" role="list">${join(education, '')}</ul></dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.form ?? ''}${h(c.formLabel)}</dt>
              <dd>${h(c.form)}</dd>
            </div>
          </dl>
        </div>
        <div class="operator__card" data-reveal>
          <dl class="operator__list">
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.activities ?? ''}${h(c.activitiesLabel)}</dt>
              <dd><ul class="operator__plain-list" role="list">${join(activities, '')}</ul></dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.community ?? ''}${h(c.communityLabel)}</dt>
              <dd><ul class="operator__plain-list" role="list">${join(community, '')}</ul></dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.art ?? ''}${h(c.artLabel)}</dt>
              <dd><ul class="operator__plain-list" role="list">${join(art, '')}</ul></dd>
            </div>
            <div class="operator__row">
              <dt>${OPERATOR_ICONS.craft ?? ''}${h(c.craftLabel)}</dt>
              <dd><ul class="operator__plain-list" role="list">${join(craft, '')}</ul></dd>
            </div>
          </dl>
        </div>
        <div class="operator__card" data-reveal>
          <dl class="operator__list">
            <div class="operator__row">
              <dd><ul class="operator__social-list" role="list">${join(socialLinks, '')}</ul></dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>`;
};

const field = (label: string, badge: string, control: string, extra = ''): string => `<div class="form-field">
          ${label.replace('{badge}', badge)}
          ${extra}
          ${control}
        </div>`;

const contact = (ctx: RenderContext): string => {
  const { content } = ctx;
  const c = content.contact;
  const required = `<span class="form-field__badge form-field__badge--required">${h(c.required)}</span>`;
  const optional = `<span class="form-field__badge">${h(c.optional)}</span>`;
  const options = [
    `<option value="">${h(c.fields.categoryPlaceholder)}</option>`,
    ...content.services.items.map((item) => `<option value="${h(item.id)}">${h(item.title)}</option>`),
    `<option value="other">${h(c.fields.categoryOther)}</option>`,
  ];
  const errorAttrs = Object.entries(c.errors)
    .map(([key, value]) => `data-error-${key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}="${h(value)}"`)
    .join(' ');

  return `<section class="section contact" id="contact" data-section aria-labelledby="contact-title" data-section-label="${h(content.nav.contact)}">
    <div class="section__inner stack">
      ${sectionHeading('contact', c.eyebrow, c.heading)}
      <p class="section__lead section__lead--small" data-reveal>${h(c.lead)}</p>
      <noscript><p class="notice notice--error">${h(content.ui.noscript)}</p></noscript>
      <div class="contact__panel" data-reveal>
        <div class="error-summary" id="contact-error-summary" tabindex="-1" role="alert" aria-labelledby="contact-error-summary-title" hidden data-error-summary>
          <h3 class="error-summary__title" id="contact-error-summary-title">${h(c.errorSummary)}</h3>
          <ul class="error-summary__list" role="list" data-error-list></ul>
        </div>
        <form class="contact-form" id="contact-form" name="contact" action="/api/contact" method="post" novalidate data-contact-form data-lang="${content.lang}" data-sending="${h(c.sending)}" ${errorAttrs}>
        ${field(`<label class="form-field__label" for="contact-name">${h(c.fields.name)} {badge}</label>`, required, `<p class="form-field__error" id="contact-name-error" hidden></p>
          <input class="form-field__input" id="contact-name" name="name" type="text" autocomplete="name" maxlength="100" required aria-describedby="contact-name-error">`)}
        ${field(`<label class="form-field__label" for="contact-email">${h(c.fields.email)} {badge}</label>`, required, `<p class="form-field__error" id="contact-email-error" hidden></p>
          <input class="form-field__input" id="contact-email" name="email" type="email" autocomplete="email" inputmode="email" spellcheck="false" maxlength="254" required aria-describedby="contact-email-error">`)}
        ${field(`<label class="form-field__label" for="contact-company">${h(c.fields.company)} {badge}</label>`, optional, `<input class="form-field__input" id="contact-company" name="company" type="text" autocomplete="organization" maxlength="100">`)}
        ${field(`<label class="form-field__label" for="contact-category">${h(c.fields.category)} {badge}</label>`, required, `<p class="form-field__error" id="contact-category-error" hidden></p>
          <select class="form-field__select" id="contact-category" name="category" required aria-describedby="contact-category-error">
            ${join(options, '\n            ')}
          </select>`)}
        ${field(`<label class="form-field__label" for="contact-message">${h(c.fields.message)} {badge}</label>`, required, `<p class="form-field__hint" id="contact-message-hint">${h(c.fields.messageHint)} <span class="form-field__counter" data-counter aria-hidden="true">0 / ${MESSAGE_MAX_LENGTH.toLocaleString('en-US')}</span></p>
          <p class="form-field__error" id="contact-message-error" hidden></p>
          <textarea class="form-field__textarea" id="contact-message" name="message" rows="7" maxlength="${MESSAGE_MAX_LENGTH}" required aria-describedby="contact-message-hint contact-message-error" data-max="${MESSAGE_MAX_LENGTH}"></textarea>`)}
        <div class="form-field form-field--checkbox">
          <p class="form-field__error" id="contact-consent-error" hidden></p>
          <div class="checkbox">
            <input class="checkbox__input" id="contact-consent" name="consent" type="checkbox" value="yes" required aria-describedby="contact-consent-error">
            <label class="checkbox__label" for="contact-consent">${h(c.fields.consent)} ${required}</label>
          </div>
          <a class="form-field__link" href="${pagePath(content.lang, 'privacy')}" target="_blank" rel="noopener">${h(c.fields.consentLink)}</a>
        </div>
        <div class="contact-form__trap" aria-hidden="true">
          <label for="contact-website">${h(c.fields.honeypot)}</label>
          <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>
        <div class="contact-form__turnstile" data-turnstile data-sitekey="${h(ctx.config.turnstileSiteKey)}"></div>
        <p class="form-field__error" id="contact-turnstile-error" hidden></p>
        <div class="contact-form__actions">
          <button class="button button--primary contact-form__submit" type="submit" data-submit>${h(c.submit)}</button>
          <p class="contact-form__status" role="status" aria-live="polite" data-status></p>
        </div>
        </form>
        <div class="contact-success" tabindex="-1" hidden data-success>
          <h3 class="contact-success__title">${h(c.successHeading)}</h3>
          <p>${h(c.successText)}</p>
          <p class="contact-success__id" hidden data-success-id-wrap>${h(c.successId)}: <strong data-success-id></strong></p>
          <p>${h(c.replyNote)}</p>
        </div>
      </div>
    </div>
  </section>`;
};

export const renderHome = (ctx: RenderContext): string =>
  renderDocument(ctx, {
    title: ctx.content.meta.title,
    description: ctx.content.meta.description,
    bodyClass: 'page page--home',
    script: '/scripts/main.ts',
    main: `<canvas class="bg-canvas" aria-hidden="true" data-bg-canvas></canvas>
<main class="main main--home" id="main" tabindex="-1">
  ${hero(ctx)}
  ${about(ctx)}
  ${services1(ctx)}
  ${services2(ctx)}
  ${processSection(ctx)}
  ${operator(ctx)}
  ${contact(ctx)}
</main>`,
  });
