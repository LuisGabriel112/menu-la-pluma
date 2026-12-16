// Pure CRUD over the menu's products (items). No DOM, no I/O: every change returns a new menu.
// Used by the admin page (admin.html) and by serve.mjs to validate a menu before writing menu.json.

export function allSections(menu) {
  return menu.groups.flatMap(group => group.sections.map(section => ({ group: group.title, section })));
}

function hasSection(menu, sectionId) {
  return allSections(menu).some(({ section }) => section.id === sectionId);
}

function mapSection(menu, sectionId, change) {
  if (!hasSection(menu, sectionId)) throw new Error(`No existe la sección "${sectionId}"`);
  return {
    ...menu,
    groups: menu.groups.map(group => ({
      ...group,
      sections: group.sections.map(section => section.id === sectionId ? { ...section, items: change(section.items) } : section),
    })),
  };
}

function checkIndex(items, index) {
  if (!Number.isInteger(index) || index < 0 || index >= items.length) throw new Error(`No existe el producto ${index}`);
}

export function addItem(menu, sectionId, item) {
  return mapSection(menu, sectionId, items => [...items, item]);
}

// Replaces the item in place; with a different toSectionId it moves to the end of that section.
export function updateItem(menu, sectionId, index, item, toSectionId = sectionId) {
  if (toSectionId === sectionId) {
    return mapSection(menu, sectionId, items => { checkIndex(items, index); return items.map((it, i) => i === index ? item : it); });
  }
  if (!hasSection(menu, toSectionId)) throw new Error(`No existe la sección "${toSectionId}"`);
  return addItem(deleteItem(menu, sectionId, index), toSectionId, item);
}

export function deleteItem(menu, sectionId, index) {
  return mapSection(menu, sectionId, items => { checkIndex(items, index); return items.filter((_, i) => i !== index); });
}

// Moves an item up (-1) or down (+1) within its section; at either end it stays put.
export function moveItem(menu, sectionId, index, delta) {
  return mapSection(menu, sectionId, items => {
    checkIndex(items, index);
    const to = index + delta;
    if (to < 0 || to >= items.length) return items;
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    return next;
  });
}

// Form fields to a menu item. prices: [{ label, amount }] as typed (strings).
// One price without a label is stored as `price`; anything else as `prices: [[label, amount]]`.
export function itemFromForm({ name = '', size = '', desc = '', prices = [] }) {
  const errors = [];
  const cleanName = name.trim();
  if (!cleanName) errors.push('El nombre es obligatorio.');
  const rows = prices
    .map(p => ({ label: String(p.label ?? '').trim(), amount: String(p.amount ?? '').trim() }))
    .filter(p => p.label || p.amount);
  const options = rows.map(p => ({ label: p.label, amount: Number(p.amount) }));
  if (options.some(o => !Number.isFinite(o.amount) || o.amount < 0)) errors.push('Cada precio debe ser un número de 0 o más.');
  if (options.length > 1 && options.some(o => !o.label)) errors.push('Con varios precios, cada uno necesita su etiqueta (p. ej. "Caliente 10oz").');
  if (errors.length) return { errors };

  const item = { name: cleanName };
  if (size.trim()) item.size = size.trim();
  if (options.length === 1 && !options[0].label) item.price = options[0].amount;
  else if (options.length) item.prices = options.map(o => [o.label, o.amount]);
  if (desc.trim()) item.desc = desc.trim();
  return { item };
}

// Menu item back to form fields, for editing.
export function formFromItem(item) {
  const prices = Array.isArray(item.prices)
    ? item.prices.map(([label, amount]) => ({ label, amount: String(amount) }))
    : typeof item.price === 'number' ? [{ label: '', amount: String(item.price) }] : [];
  return { name: item.name ?? '', size: item.size ?? '', desc: item.desc ?? '', prices };
}

// Shape check before menu.json is overwritten: a broken file would take the public menu down.
export function validateMenu(menu) {
  const errors = [];
  if (!menu || typeof menu !== 'object' || !Array.isArray(menu.groups)) return ['El menú debe tener "groups".'];
  if (!Array.isArray(menu.featured)) errors.push('El menú debe tener "featured".');
  const ids = new Set();
  for (const group of menu.groups) {
    if (!Array.isArray(group?.sections)) { errors.push(`El grupo "${group?.title}" no tiene secciones.`); continue; }
    for (const section of group.sections) {
      if (typeof section?.id !== 'string' || ids.has(section.id)) errors.push(`Sección con id inválido o repetido: "${section?.id}".`);
      ids.add(section?.id);
      if (!Array.isArray(section?.items)) { errors.push(`La sección "${section?.id}" no tiene productos.`); continue; }
      section.items.forEach((item, i) => {
        const where = `${section.id} #${i + 1}`;
        if (typeof item?.name !== 'string' || !item.name.trim()) errors.push(`${where}: falta el nombre.`);
        if ('price' in item && (typeof item.price !== 'number' || item.price < 0)) errors.push(`${where}: precio inválido.`);
        if ('prices' in item && !(Array.isArray(item.prices)
          && item.prices.every(p => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'number' && p[1] >= 0))) {
          errors.push(`${where}: lista de precios inválida.`);
        }
      });
    }
  }
  return errors;
}
