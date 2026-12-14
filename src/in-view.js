// Phones have no hover, so the hover effects play from scrolling instead.
// On mouse devices these helpers do nothing: CSS :hover drives the same states.
const touch = matchMedia('(hover: none)');

// Cards turn .active while they cross the middle band of the screen, and back when they leave it.
const bandObserver = new IntersectionObserver(entries => {
  entries.forEach(e => e.target.classList.toggle('active', e.isIntersecting));
}, { rootMargin: '-30% 0px -30% 0px' });

// Titles play their roll once, the first time they are well inside the screen.
const onceObserver = new IntersectionObserver(entries => {
  entries.filter(e => e.isIntersecting).forEach(e => {
    e.target.classList.add('seen');
    onceObserver.unobserve(e.target);
  });
}, { rootMargin: '0px 0px -15% 0px' });

export function activateOnView(elements) {
  if (!touch.matches) return;
  bandObserver.disconnect();
  [...elements].forEach(el => bandObserver.observe(el));
}

export function playOnView(elements) {
  if (!touch.matches) return;
  [...elements].forEach(el => onceObserver.observe(el));
}

// Replays the roll on an element whose letters were just replaced (sheet opened, hero swapped).
export function playOnce(element) {
  if (!touch.matches || !element) return;
  element.classList.remove('seen');
  requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('seen')));
}
