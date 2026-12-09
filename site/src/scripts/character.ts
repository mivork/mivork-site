const EXPRESSIONS = [
  'normal',
  'happy',
  'peace',
  'surprise',
  'sad',
  'angry',
] as const;

function initCharacter(): void {
  const container = document.querySelector<HTMLElement>('[data-character]');
  if (!container) return;

  const img = container.querySelector<HTMLImageElement>('img');
  if (!img) return;

  const expression = EXPRESSIONS[Math.floor(Math.random() * EXPRESSIONS.length)];
  img.src = `/images/character/zorinix_${expression}.jpg`;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCharacter);
} else {
  initCharacter();
}
