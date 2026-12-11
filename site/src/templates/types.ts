/** 対応する言語コード */
export type Lang = 'ja' | 'en' | 'ko';

/** ページの種類（URLの末尾と対応する） */
export type PageKind = 'home' | 'privacy' | 'terms' | 'tokushoho';

export interface LegalSection {
  heading: string;
  body?: string[];
  list?: string[];
  after?: string[];
}

export interface LegalDocument {
  title: string;
  intro: string;
  sections: LegalSection[];
}

export interface TitledText {
  title: string;
  text: string;
}

export interface ServiceItem extends TitledText {
  id: string;
  details?: string[];
}

/** 進め方の1ステップ。details は詳細の箇条書き（任意） */
export interface ProcessStep extends TitledText {
  details?: string[];
}

/** src/content/*.json の形。3言語で同じ形を保つ */
export interface Content {
  lang: Lang;
  langName: string;
  ogLocale: string;
  meta: { title: string; description: string };
  ui: Record<'skip' | 'menuOpen' | 'menuClose' | 'mainNav' | 'langNav' | 'sectionNav' | 'home' | 'backHome' | 'noscript', string>;
  nav: Record<'about' | 'services' | 'services2' | 'services3' | 'process' | 'operator' | 'contact', string>;
  hero: Record<'label' | 'catch' | 'sub' | 'cta' | 'ctaSub' | 'scroll', string>;
  about: { eyebrow: string; heading: string; lead: string; body: string[]; points: TitledText[] };
  services: { eyebrow: string; heading: string; heading2: string; heading3: string; lead: string; lead2: string; lead3: string; items: ServiceItem[] };
  process: {
    eyebrow: string;
    heading: string;
    steps: ProcessStep[];
    aiHeading: string;
    aiText: string;
    replyLabel: string;
    replyValue: string;
    note: string;
  };
  operator: {
    eyebrow: string;
    heading: string;
    nameLabel: string;
    name: string;
    fieldsLabel: string;
    fields: string[];
    educationLabel: string;
    education: string[];
    formLabel: string;
    form: string;
    activitiesLabel: string;
    activities: string[];
    communityLabel: string;
    artLabel: string;
    art: string[];
    craftLabel: string;
    socialLabel: string;
    socialLinks: { label: string; username: string; url: string }[];
  };
  contact: {
    eyebrow: string;
    heading: string;
    lead: string;
    required: string;
    optional: string;
    fields: Record<
      'name' | 'email' | 'company' | 'category' | 'categoryPlaceholder' | 'categoryOther' | 'message' | 'messageHint' | 'consent' | 'consentLink' | 'honeypot',
      string
    >;
    submit: string;
    sending: string;
    errorSummary: string;
    errors: Record<'name' | 'email' | 'category' | 'message' | 'messageLong' | 'consent' | 'turnstile' | 'network' | 'server', string>;
    successHeading: string;
    successText: string;
    successId: string;
    replyNote: string;
  };
  footer: Record<'privacy' | 'terms' | 'tokushoho' | 'copyright', string>;
  legal: {
    updatedLabel: string;
    privacy: LegalDocument;
    terms: LegalDocument;
    tokushoho: { title: string; intro: string; rows: [string, string][] };
  };
  notFound: { title: string; text: string };
}

/** site.config.json の形 */
export interface SiteConfig {
  siteUrl: string;
  turnstileSiteKey: string;
  lastUpdated: string;
}

export interface RenderContext {
  content: Content;
  all: Record<Lang, Content>;
  config: SiteConfig;
  kind: PageKind;
}
