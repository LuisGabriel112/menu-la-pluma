import { itemMarkup, escapeHTML } from './item-markup.js';
import { sheetIn, sheetOut, revealList } from './motion.js';
import { rollMarkup } from './text-roll.js';
import { playOnce } from './in-view.js';
import { fly } from './flight.js';

function headerMarkup(section, tone) {
  const photo = section.img ? `<img src="${section.img}" alt="">` : '';
  const note = section.note ? `<p class="note">${escapeHTML(section.note)}</p>` : '';
  return `<div class="sheet-hero" style="--tone:${tone}">${photo}<h3 class="roll-host">${rollMarkup(section.title)}</h3></div>${note}`;
}

export function createSheet(ui) {
  let closing = false;
  let origin = null; // the photo the sheet opened from; the photo flies back to it on close
  const sheetPhoto = () => ui.body.querySelector('.sheet-hero img');

  const close = async () => {
    if (!ui.dialog.open || closing) return;
    closing = true;
    await Promise.all([
      sheetOut(ui.panel, ui.backdrop),
      fly(sheetPhoto(), origin, { host: ui.dialog, duration: 380, ease: 'cubic-bezier(0.4, 0, 0.2, 1)' }),
    ]);
    ui.dialog.close();
    origin = null;
    closing = false;
  };
  ui.close.addEventListener('click', close);
  ui.backdrop.addEventListener('click', close);
  ui.dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });

  // fromImg: the card (or hero) photo that was tapped, if any.
  const open = (section, tone, fromImg = null) => {
    ui.body.innerHTML = headerMarkup(section, tone)
      + `<ul>${section.items.map(item => itemMarkup(item, { section: section.id })).join('')}</ul>`;
    ui.dialog.showModal();
    ui.panel.scrollTop = 0;
    origin = fromImg;
    fly(fromImg, sheetPhoto(), { host: ui.dialog }); // measured now, while the panel sits at its final spot
    sheetIn(ui.panel, ui.backdrop);
    revealList(ui.body.querySelectorAll('.item'));
    playOnce(ui.body.querySelector('.roll-host'));
  };
  return { open, close };
}
