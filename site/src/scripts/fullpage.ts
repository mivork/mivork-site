import { gsap } from 'gsap';

/**
 * PC だけで使う、1画面ずつ切り替わる全画面スクロール（fullpage.js の代わりに自作）。
 * fullpage.js は商用利用に有料ライセンスが必要なため使わない。
 *
 * - マウスホイール、キーボード（↑↓ PageUp PageDown Space Home End）、右端の点、ページ内リンクで移動する
 * - セクションの中身が画面より長いときは、中身を最後までスクロールしてから次へ進む
 * - Tab キーでフォーカスが別のセクションへ移ったら、そのセクションを表示する
 * - 「視差効果を減らす」設定の人、スマートフォン、画面の低いPCでは使わず、普通のスクロールにする
 */

const ENABLE_QUERY = '(min-width: 64rem) and (min-height: 37.5rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const ANIMATION_SECONDS = 0.85;
// トラックパッドの慣性で2画面進まないよう、移動後しばらく次の入力を受け付けない
const COOLDOWN_MS = 450;
const WHEEL_THRESHOLD = 4;

type ChangeListener = (index: number, section: HTMLElement) => void;

const isEditable = (el: Element | null): boolean =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement ||
  (el instanceof HTMLElement && el.isContentEditable);

/** 要素がその向きにまだスクロールできるか */
const canScroll = (el: Element, direction: 1 | -1): boolean => {
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  return direction > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
};

export class FullPage {
  readonly #sections: HTMLElement[];
  readonly #targets: HTMLElement[];
  readonly #dotsNav: HTMLElement | null;
  readonly #dots: HTMLAnchorElement[];
  readonly #navLinks: HTMLAnchorElement[];
  readonly #query = window.matchMedia(ENABLE_QUERY);
  readonly #listeners: ChangeListener[] = [];
  #index = 0;
  #busy = false;
  #enabled = false;
  #tween: gsap.core.Tween | null = null;

  constructor(footer: HTMLElement | null) {
    this.#sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
    // フッターは最後の移動先にする（点には出さない）
    this.#targets = footer ? [...this.#sections, footer] : [...this.#sections];
    this.#dotsNav = document.querySelector('[data-section-dots]');
    this.#dots = [...document.querySelectorAll<HTMLAnchorElement>('[data-dot]')];
    this.#navLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]')];

    document.addEventListener('click', this.#onClick);
    this.#query.addEventListener('change', () => this.#sync());
    this.#observeForNormalMode();
    this.#sync();
  }

  get enabled(): boolean {
    return this.#enabled;
  }

  onChange(listener: ChangeListener): void {
    this.#listeners.push(listener);
  }

  #sync(): void {
    if (this.#query.matches && !this.#enabled) this.#enable();
    else if (!this.#query.matches && this.#enabled) this.#disable();
  }

  #enable(): void {
    this.#enabled = true;
    document.documentElement.classList.add('is-fullpage');
    if (this.#dotsNav) this.#dotsNav.hidden = false;
    window.addEventListener('wheel', this.#onWheel, { passive: false });
    window.addEventListener('keydown', this.#onKeydown);
    window.addEventListener('resize', this.#onResize);
    document.addEventListener('focusin', this.#onFocusIn);
    const fromHash = this.#indexOfId(decodeURIComponent(location.hash.slice(1)));
    this.goTo(fromHash >= 0 ? fromHash : this.#nearestIndex(), { instant: true });
  }

  #disable(): void {
    this.#enabled = false;
    this.#tween?.kill();
    this.#busy = false;
    document.documentElement.classList.remove('is-fullpage');
    if (this.#dotsNav) this.#dotsNav.hidden = true;
    window.removeEventListener('wheel', this.#onWheel);
    window.removeEventListener('keydown', this.#onKeydown);
    window.removeEventListener('resize', this.#onResize);
    document.removeEventListener('focusin', this.#onFocusIn);
  }

  /** 指定したセクションへ移動する */
  goTo(index: number, { instant = false } = {}): void {
    const clamped = Math.min(Math.max(index, 0), this.#targets.length - 1);
    const target = this.#targets[clamped];
    if (!target) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.min(target.offsetTop, maxScroll);
    this.#index = clamped;
    this.#tween?.kill();

    if (instant) {
      window.scrollTo(0, y);
      this.#busy = false;
    } else {
      this.#busy = true;
      const proxy = { y: window.scrollY };
      this.#tween = gsap.to(proxy, {
        y,
        duration: ANIMATION_SECONDS,
        ease: 'power3.inOut',
        onUpdate: () => window.scrollTo(0, proxy.y),
        onComplete: () => {
          window.setTimeout(() => {
            this.#busy = false;
          }, COOLDOWN_MS);
        },
      });
    }
    this.#markCurrent(clamped);
  }

  #markCurrent(index: number): void {
    const section = this.#sections[Math.min(index, this.#sections.length - 1)];
    if (!section) return;
    const id = section.id;
    for (const dot of this.#dots) {
      if (dot.dataset.dot === id) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    }
    this.#markNav(id);
    if (this.#enabled) {
      const hash = id === 'top' ? '' : `#${id}`;
      history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    }
    for (const listener of this.#listeners) listener(index, section);
  }

  #markNav(id: string): void {
    for (const link of this.#navLinks) {
      if (link.dataset.navLink === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  #indexOfId(id: string): number {
    return id ? this.#targets.findIndex((el) => el.id === id) : -1;
  }

  #nearestIndex(): number {
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    this.#targets.forEach((el, i) => {
      const distance = Math.abs(el.offsetTop - window.scrollY);
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  }

  #scrollableInner(): Element | null {
    return this.#targets[this.#index]?.querySelector('.section__inner') ?? null;
  }

  #step(direction: 1 | -1): void {
    if (this.#busy) return;
    const next = this.#index + direction;
    if (next < 0 || next >= this.#targets.length) return;
    this.goTo(next);
  }

  readonly #onWheel = (event: WheelEvent): void => {
    if (event.ctrlKey) return; // ピンチ操作による拡大は邪魔しない
    if (Math.abs(event.deltaY) < WHEEL_THRESHOLD) return;
    const direction = event.deltaY > 0 ? 1 : -1;
    const target = event.target instanceof Element ? event.target : null;
    // 入力欄やセクションの中身がまだスクロールできるなら、普通にスクロールさせる
    const scrollable = target?.closest('textarea, select, .section__inner');
    if (scrollable && canScroll(scrollable, direction)) return;
    event.preventDefault();
    this.#step(direction);
  };

  readonly #onKeydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const active = document.activeElement;
    if (isEditable(active)) return;
    const inner = this.#scrollableInner();
    let direction: 1 | -1 | 0 = 0;
    switch (event.key) {
      case 'ArrowDown':
      case 'PageDown':
        direction = 1;
        break;
      case 'ArrowUp':
      case 'PageUp':
        direction = -1;
        break;
      case ' ':
        // ボタンやリンクの上では Space は押す操作なので使わない
        if (active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement) return;
        direction = event.shiftKey ? -1 : 1;
        break;
      case 'Home':
        event.preventDefault();
        if (!this.#busy) this.goTo(0);
        return;
      case 'End':
        event.preventDefault();
        if (!this.#busy) this.goTo(this.#targets.length - 1);
        return;
      default:
        return;
    }
    if (inner && canScroll(inner, direction)) return;
    event.preventDefault();
    this.#step(direction);
  };

  readonly #onResize = (): void => {
    this.goTo(this.#index, { instant: true });
  };

  readonly #onFocusIn = (event: FocusEvent): void => {
    if (!(event.target instanceof Element)) return;
    const index = this.#targets.findIndex((el) => el.contains(event.target as Node));
    if (index >= 0 && index !== this.#index) this.goTo(index, { instant: true });
  };

  /** ページ内リンクを押したとき、全画面スクロールならアニメーションで移動し、見出しにフォーカスを移す */
  readonly #onClick = (event: MouseEvent): void => {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (!link || !this.#enabled) return;
    const id = decodeURIComponent(link.hash.slice(1));
    const index = this.#indexOfId(id);
    if (index < 0) return;
    event.preventDefault();
    this.goTo(index);
    const heading = this.#targets[index]?.querySelector<HTMLElement>('h1, h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  };

  /** スマートフォンなど普通のスクロールのときも、今いるセクションをメニューに示す */
  #observeForNormalMode(): void {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (this.#enabled) return;
        for (const entry of entries) {
          if (entry.isIntersecting) this.#markNav((entry.target as HTMLElement).id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const section of this.#sections) observer.observe(section);
  }
}
