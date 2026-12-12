// PDFのページサムネイルのような右側ナビゲーション。スマホではトグルで開閉する
export const initThumbNav = (): void => {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
  if (sections.length === 0) return;

  const nav = document.createElement('nav');
  nav.className = 'thumb-nav';
  nav.setAttribute('aria-label', 'Sections');

  const list = document.createElement('ol');
  list.className = 'thumb-nav__list';

  const links: HTMLAnchorElement[] = [];
  sections.forEach((section, i) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'thumb-nav__link';
    link.href = `#${section.id}`;
    link.innerHTML = `<span class="thumb-nav__page" aria-hidden="true"><span class="thumb-nav__preview"></span></span><span class="thumb-nav__number">${i + 1}</span>`;
    const preview = link.querySelector('.thumb-nav__preview');
    if (preview) {
      const img = document.createElement('img');
      img.alt = '';
      img.className = 'thumb-nav__image';
      preview.append(img);
      captureSection(section, img);
    }
    link.addEventListener('click', () => nav.classList.remove('is-open'));
    item.append(link);
    list.append(item);
    links.push(link);
  });
  nav.append(list);

  const toggle = document.createElement('button');
  toggle.className = 'thumb-nav__toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'Sections');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>';
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  document.body.append(nav, toggle);

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = sections.indexOf(entry.target as HTMLElement);
        links.forEach((link, i) => link.toggleAttribute('aria-current', i === index));
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  sections.forEach((section) => observer.observe(section));
};

type Html2Canvas = (el: HTMLElement, opts: Record<string, unknown>) => Promise<HTMLCanvasElement>;

let html2canvasPromise: Promise<Html2Canvas> | null = null;
const loadHtml2Canvas = (): Promise<Html2Canvas> => {
  html2canvasPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
    script.onload = () => resolve((window as unknown as { html2canvas: Html2Canvas }).html2canvas);
    script.onerror = reject;
    document.head.append(script);
  });
  return html2canvasPromise;
};

const captureSection = async (section: HTMLElement, img: HTMLImageElement): Promise<void> => {
  try {
    const html2canvas = await loadHtml2Canvas();
    const canvas = await html2canvas(section, { scale: 0.15, logging: false, useCORS: true });
    img.src = canvas.toDataURL('image/png');
  } catch {
    img.remove();
  }
};
