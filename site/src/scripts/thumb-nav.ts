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
      img.src = `/images/thumbs/${document.documentElement.lang.slice(0, 2)}/${section.id}.png?v=4`;
      preview.append(img);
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

  nav.addEventListener('wheel', (e) => { e.stopPropagation(); e.stopImmediatePropagation(); }, { passive: true, capture: true });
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
