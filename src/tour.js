// Guided tour: a spotlight moves over each part of the menu with a short tip.
// Runs once on the first visit; the "?" button in the header replays it.
import { stepAfter, shouldAutoTour, tooltipSide } from './menu-logic.js';
import { moveSpot, fadeIn } from './motion.js';

const STORAGE_KEY = 'lp-tour-done';
const PAD = 8;

export const TOUR_STEPS = [
  { target: '#stage', title: 'Bebidas de la casa', text: 'Desliza o usa las flechas para conocer nuestras favoritas.' },
  { target: '#cta', title: 'Ver en el menú', text: 'Toca aquí para ver esa bebida con todos sus tamaños y precios.' },
  { target: '#groups', title: 'Tres secciones', text: 'Toca Bebidas, Cocina o Postres para saltar a su fila.' },
  { target: '.search', title: 'Busca lo que quieras', text: 'Escribe “frappé” o “chilaquiles” y lo encuentras al instante.' },
  { target: '#grid .card', title: 'Abre una categoría', text: 'Desliza cada fila de lado y toca una tarjeta para ver sus productos.' },
];

function spotBox(element) {
  const r = element.getBoundingClientRect();
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
}

function placeCard(card, rect) {
  const below = tooltipSide(rect, innerHeight) === 'below';
  card.style.top = below ? `${Math.min(rect.bottom + PAD * 2, innerHeight - card.offsetHeight - 12)}px` : '';
  card.style.bottom = below ? '' : `${innerHeight - rect.top + PAD * 2}px`;
}

function fillCard(ui, step, index) {
  ui.count.textContent = `${index + 1} de ${TOUR_STEPS.length}`;
  ui.title.textContent = step.title;
  ui.text.textContent = step.text;
  ui.back.hidden = index === 0;
  ui.next.textContent = index === TOUR_STEPS.length - 1 ? '¡Listo!' : 'Siguiente';
}

async function show(ui, index) {
  const target = document.querySelector(TOUR_STEPS[index].target);
  target.scrollIntoView({ block: 'center', behavior: 'instant' });
  fillCard(ui, TOUR_STEPS[index], index);
  await moveSpot(ui.spot, spotBox(target));
  placeCard(ui.card, target.getBoundingClientRect());
  fadeIn(ui.card);
  ui.next.focus({ preventScroll: true });
}

export function createTour(ui, storage = localStorage) {
  let index = 0;
  const finish = () => { ui.root.hidden = true; document.body.classList.remove('touring'); storage.setItem(STORAGE_KEY, '1'); };
  const go = direction => {
    index = stepAfter(index, direction, TOUR_STEPS.length);
    return index < 0 ? finish() : show(ui, index);
  };
  ui.next.addEventListener('click', () => go(1));
  ui.back.addEventListener('click', () => go(-1));
  ui.skip.addEventListener('click', finish);
  ui.root.addEventListener('keydown', e => { if (e.key === 'Escape') finish(); });
  const start = () => { index = 0; ui.root.hidden = false; document.body.classList.add('touring'); return show(ui, 0); };
  return { start, startIfFirstVisit: () => shouldAutoTour(storage.getItem(STORAGE_KEY)) && start() };
}
