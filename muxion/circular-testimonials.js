// Accessible testimonials with one active card and a scrollable quote.
let userPaused = false;
const positions = new Map();

export function mountCircularTestimonials(root, gsap, {reduced = false} = {}) {
  const stage = root.querySelector('.circular-stage');
  const cards = [...root.querySelectorAll('.circular-quote')];
  const toggle = root.querySelector('[data-circle="toggle"]');
  const status = root.querySelector('.circular-status');
  if (!stage || !cards.length) return () => {};

  const dots = [...root.querySelectorAll('[data-circle-index]')];
  const quotes = cards.map(card => card.querySelector('blockquote'));
  const key = cards.map(card => card.dataset.name).join('|');
  const expand = document.createElement('button');
  expand.type = 'button';
  expand.dataset.circle = 'expand';
  expand.textContent = 'Expand';
  expand.setAttribute('aria-expanded', 'false');
  root.querySelector('.circular-buttons').append(expand);

  let active = positions.get(key) || 0;
  let timer, tween, pointer;
  let visible = false, hover = false, focused = false;
  const stop = () => clearTimeout(timer);
  function schedule() {
    stop();
    if (visible && !reduced && !userPaused && !hover && !focused && !document.hidden) {
      timer = setTimeout(() => show(active + 1), 6800);
    }
  }

  function paint() {
    cards.forEach((card, index) => {
      const selected = index === active;
      card.hidden = !selected;
      card.classList.toggle('is-active', selected);
      quotes[index].tabIndex = selected ? 0 : -1;
      dots[index]?.setAttribute('aria-current', String(selected));
    });
    status.textContent = `${active + 1} of ${cards.length} · ${cards[active].dataset.name}`;
  }

  function updateToggle() {
    toggle.textContent = userPaused || reduced ? 'Play' : 'Pause';
    toggle.disabled = reduced;
    toggle.setAttribute('aria-label', reduced ? 'Autoplay off for reduced motion' : `${userPaused ? 'Play' : 'Pause'} testimonials`);
    toggle.setAttribute('aria-pressed', String(!userPaused && !reduced));
  }

  function show(index, manual = false) {
    if (manual) {
      userPaused = true;
      updateToggle();
    }
    active = (index % cards.length + cards.length) % cards.length;
    positions.set(key, active);
    tween?.revert();
    paint();
    if (!reduced) tween = gsap.fromTo(cards[active], {opacity: 0}, {opacity: 1, duration: .22, clearProps: 'opacity'});
    schedule();
  }

  const events = new AbortController();
  const {signal} = events;
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    switch (button?.dataset.circle) {
      case 'previous': show(active - 1, true); break;
      case 'next': show(active + 1, true); break;
      case 'toggle': userPaused = !userPaused; updateToggle(); schedule(); break;
      case 'expand': {
        const expanded = root.classList.toggle('is-expanded');
        expand.textContent = expanded ? 'Collapse' : 'Expand';
        expand.setAttribute('aria-expanded', String(expanded));
        break;
      }
    }
    if (button?.hasAttribute('data-circle-index')) show(Number(button.dataset.circleIndex), true);
  }, {signal});

  root.addEventListener('keydown', event => {
    const steps = {ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: cards.length - 1};
    if (!Object.hasOwn(steps, event.key) || event.target.closest('blockquote')) return;
    event.preventDefault();
    show(steps[event.key], true);
  }, {signal});
  stage.addEventListener('pointerdown', event => {
    if (event.button === 0) pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
  }, {signal});
  stage.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && !getSelection()?.toString()) {
      show(active + (dx < 0 ? 1 : -1), true);
    }
  }, {signal});
  stage.addEventListener('pointercancel', () => { pointer = null; }, {signal});
  root.addEventListener('pointerenter', () => { hover = true; stop(); }, {signal});
  root.addEventListener('pointerleave', () => { hover = false; schedule(); }, {signal});
  root.addEventListener('focusin', () => { focused = true; stop(); }, {signal});
  root.addEventListener('focusout', event => { focused = root.contains(event.relatedTarget); schedule(); }, {signal});
  document.addEventListener('visibilitychange', schedule, {signal});
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, {threshold: .2});
  observer.observe(root);
  root.classList.add('is-circular-ready');
  paint();
  updateToggle();

  return () => {
    stop();
    tween?.revert();
    events.abort();
    observer.disconnect();
    root.classList.remove('is-circular-ready', 'is-expanded');
    expand.remove();
    cards.forEach((card, index) => {
      card.hidden = false;
      card.classList.remove('is-active');
      quotes[index].removeAttribute('tabindex');
    });
  };
}
