// Native scrolling keeps the same testimonial cards usable on touch and desktop.
const positions = new Map();

export function mountCircularTestimonials(root, _gsap, {reduced = false} = {}) {
  const stage = root.querySelector('.circular-stage');
  const cards = [...root.querySelectorAll('.circular-quote')];
  if (!stage || !cards.length) return () => {};

  const dots = [...root.querySelectorAll('[data-circle-index]')];
  const previous = root.querySelector('[data-circle="previous"]');
  const next = root.querySelector('[data-circle="next"]');
  const toggle = root.querySelector('[data-circle="toggle"]');
  const status = root.querySelector('.circular-status');
  const quotes = cards.map(card => card.querySelector('blockquote'));
  const key = cards.map(card => card.dataset.name).join('|');
  const events = new AbortController();
  const {signal} = events;
  let active = 0;
  let last = 0;

  toggle.hidden = true;
  quotes.forEach(quote => { quote.tabIndex = 0; });

  function offset(index) {
    return cards[index].offsetLeft - cards[0].offsetLeft;
  }

  function sync() {
    const limit = stage.scrollWidth - stage.clientWidth;
    const index = cards.findIndex((_, i) => offset(i) >= limit - 2);
    last = index < 0 ? cards.length - 1 : index;
    active = 0;
    for (let i = 1; i <= last; i++) {
      if (stage.scrollLeft >= (offset(i - 1) + Math.min(offset(i), limit)) / 2) active = i;
    }
    if (stage.clientWidth) positions.set(key, active);
    previous.disabled = active === 0;
    next.disabled = active === last;
    dots.forEach((dot, i) => {
      dot.hidden = i > last;
      dot.setAttribute('aria-current', String(i === active));
    });
    const end = cards.findLastIndex((_, i) => offset(i) < stage.scrollLeft + stage.clientWidth - 2);
    const label = end > active ? `${active + 1}–${end + 1} of ${cards.length}` : `${active + 1} of ${cards.length}`;
    if (status.textContent !== label) status.textContent = label;
  }

  function go(index, animate = true) {
    const target = Math.max(0, Math.min(index, last));
    stage.scrollTo({left: offset(target), behavior: animate && !reduced ? 'smooth' : 'instant'});
  }

  const saved = positions.get(key) || 0;
  sync();
  go(saved, false);
  sync();
  root.classList.add('is-circular-ready');
  stage.addEventListener('scroll', sync, {signal, passive: true});
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button === previous) go(active - 1);
    else if (button === next) go(active + 1);
    else if (button?.hasAttribute('data-circle-index')) go(Number(button.dataset.circleIndex));
  }, {signal});
  root.addEventListener('keydown', event => {
    const steps = {ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: last};
    if (!Object.hasOwn(steps, event.key) || event.target.closest('blockquote')) return;
    event.preventDefault();
    go(steps[event.key]);
  }, {signal});
  const resize = new ResizeObserver(sync);
  resize.observe(stage);

  return () => {
    events.abort();
    resize.disconnect();
    root.classList.remove('is-circular-ready');
    toggle.hidden = false;
    previous.disabled = next.disabled = false;
    dots.forEach(dot => { dot.hidden = false; });
    quotes.forEach(quote => quote.removeAttribute('tabindex'));
  };
}
