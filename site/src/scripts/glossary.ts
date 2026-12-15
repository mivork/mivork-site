// 専門用語にカーソルを合わせると説明を表示する
const TERMS: Record<string, Record<string, string>> = {
  ja: {
    'インフラ': 'サーバーやネットワークなど、システムを動かすための土台のこと',
    'IaC': 'Infrastructure as Code。サーバーの設定をコードで管理する方法',
    'クラウド': 'インターネット経由でサーバーやサービスを利用する仕組み',
    'サーバー': 'データやサービスを提供するコンピューター',
    'ネットワーク': 'コンピューター同士をつなぐ通信の仕組み',
    'データベース': 'データを整理して保存・検索できる仕組み',
    '自動化': '手作業をプログラムに任せて自動で行うこと',
    'AI': '人工知能。文章作成や分類などをコンピューターに行わせる技術',
    'SEO': '検索エンジンで見つけてもらいやすくする工夫',
    'ドメイン': 'インターネット上の住所にあたる名前（例：example.com）',
    'ホスティング': 'Webサイトを公開するためのサーバーを借りるサービス',
    'API': 'システム同士が情報をやり取りするための窓口',
    'バックアップ': 'データの複製を保存しておくこと',
    'セキュリティ': '不正アクセスや情報漏えいから守る対策',
  },
  en: {
    'infrastructure': 'The foundation of servers and networks that systems run on',
    'IaC': 'Infrastructure as Code: managing server setup with code',
    'cloud': 'Using servers and services over the internet',
    'server': 'A computer that provides data and services',
    'network': 'The system that connects computers together',
    'database': 'A system for storing and searching data in an organized way',
    'automation': 'Letting programs handle manual work automatically',
    'AI': 'Artificial intelligence: technology that lets computers write, classify, and more',
    'SEO': 'Making a site easier to find in search engines',
    'domain': 'A name that acts as an address on the internet, such as example.com',
    'hosting': 'Renting a server to publish a website',
    'API': 'A window through which systems exchange information',
    'backup': 'Keeping a copy of your data',
    'security': 'Measures that protect against unauthorized access and data leaks',
  },
  ko: {
    '인프라': '서버와 네트워크 등 시스템을 움직이는 기반',
    'IaC': 'Infrastructure as Code. 서버 설정을 코드로 관리하는 방법',
    '클라우드': '인터넷을 통해 서버와 서비스를 이용하는 방식',
    '서버': '데이터와 서비스를 제공하는 컴퓨터',
    '네트워크': '컴퓨터끼리 연결하는 통신 구조',
    '데이터베이스': '데이터를 정리해 저장하고 검색할 수 있는 구조',
    '자동화': '수작업을 프로그램이 자동으로 처리하게 하는 것',
    'AI': '인공지능. 글쓰기나 분류 등을 컴퓨터가 수행하는 기술',
    'SEO': '검색엔진에서 찾기 쉽게 만드는 방법',
    '도메인': '인터넷상의 주소에 해당하는 이름 (예: example.com)',
    '호스팅': '웹사이트를 공개하기 위해 서버를 빌리는 서비스',
    'API': '시스템끼리 정보를 주고받는 창구',
    '백업': '데이터의 복사본을 저장해 두는 것',
    '보안': '무단 접근과 정보 유출로부터 지키는 대책',
  },
};

export const initGlossary = (): void => {
  const lang = document.documentElement.lang.slice(0, 2);
  const terms = TERMS[lang] ?? TERMS.ja ?? {};
  const names = Object.keys(terms).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      if (!parent || parent.closest('a, button, script, style, .term, header, footer, label, select, textarea')) return NodeFilter.FILTER_REJECT;
      pattern.lastIndex = 0;
      return pattern.test(node.textContent ?? '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const part of (node.textContent ?? '').split(pattern)) {
      if (terms[part]) {
        const span = document.createElement('span');
        span.className = 'term';
        span.tabIndex = 0;
        span.dataset.def = terms[part];
        span.textContent = part;
        fragment.append(span);
      } else {
        fragment.append(document.createTextNode(part));
      }
    }
    node.replaceWith(fragment);
  }

  // 画面端で説明がはみ出さないよう、表示位置をずらす
  const adjust = (term: HTMLElement): void => {
    const rect = term.getBoundingClientRect();
    const tipWidth = Math.min(256, window.innerWidth - 32);
    const center = rect.left + rect.width / 2;
    let shift = 0;
    if (center - tipWidth / 2 < 16) shift = 16 - (center - tipWidth / 2);
    if (center + tipWidth / 2 > window.innerWidth - 16) shift = window.innerWidth - 16 - (center + tipWidth / 2);
    term.style.setProperty('--tip-shift', `${shift}px`);
  };
  for (const term of document.querySelectorAll<HTMLElement>('.term')) {
    term.addEventListener('mouseenter', () => adjust(term));
    term.addEventListener('focus', () => adjust(term));
    term.addEventListener('click', () => adjust(term));
  }
};
