// Shared-element flight: a copy of a photo travels from where it is on the page to where it lands
// in the sheet (and back on close), so the sheet reads as the card opening rather than a new screen.
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The visible picture inside an object-fit: contain box, not the box itself.
function pictureRect(img, ratio = img.naturalWidth / img.naturalHeight) {
  const box = img.getBoundingClientRect();
  if (!ratio || !box.width || !box.height) return box;
  const width = Math.min(box.width, box.height * ratio);
  const height = width / ratio;
  return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
}

function onScreen(rect) {
  return rect.width > 0 && rect.top < innerHeight && rect.top + rect.height > 0;
}

export function fly(fromImg, toImg, { host, duration = 550, ease = EASE_OUT } = {}) {
  if (!fromImg?.isConnected || !toImg?.isConnected || reduced()) return Promise.resolve();
  const ratio = fromImg.naturalWidth / fromImg.naturalHeight;
  const from = pictureRect(fromImg, ratio);
  const to = pictureRect(toImg, ratio);
  if (!onScreen(from) || !to.width) return Promise.resolve();

  const ghost = new Image();
  ghost.src = fromImg.currentSrc || fromImg.src;
  ghost.alt = '';
  ghost.className = 'flying';
  Object.assign(ghost.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
  host.append(ghost);
  fromImg.style.visibility = toImg.style.visibility = 'hidden';

  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const scale = to.width / from.width;
  const flight = ghost.animate(
    [{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }],
    { duration, easing: ease, fill: 'forwards' });
  return flight.finished.catch(() => {}).then(() => {
    fromImg.style.visibility = toImg.style.visibility = '';
    ghost.remove();
  });
}
