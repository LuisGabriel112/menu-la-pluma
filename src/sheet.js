import { itemMarkup, escapeHTML } from './item-markup.js';
import { sheetIn, sheetOut, revealList } from './motion.js';

function headerMarkup(section, tone) {
  const photo = section.img ? `<img src="${section.img}" alt="">` : '';
  const note = section.note ? `<p class="note">${escapeHTML(section.note)}</p>` : '';
  return `<div class="sheet-hero" style="--tone:${tone}">${photo}<h3>${escapeHTML(section.title)}</h3></div>${note}`;
}

export function createSheet(ui) {
  let closing = false;
  const close = async () => {
    if (!ui.dialog.open || closing) return;
    closing = true;
    await sheetOut(ui.panel, ui.backdrop);
    ui.dialog.close();
    closing = false;
  };
  ui.close.addEventListener('click', close);
  ui.backdrop.addEventListener('click', close);
  ui.dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });

  const open = (section, tone) => {
    ui.body.innerHTML = headerMarkup(section, tone) + `<ul>${section.items.map(itemMarkup).join('')}</ul>`;
    ui.dialog.showModal();
    ui.panel.scrollTop = 0;
    sheetIn(ui.panel, ui.backdrop);
    revealList(ui.body.querySelectorAll('.item'));
  };
  return { open, close };
}
