// Reads and writes menu.json in the GitHub repo through the contents API. Used by the Vercel function
// (api/menu.js): a commit to the deployed branch makes Vercel republish the site with the new menu.
// `fetch` is passed in so the tests can stand in for GitHub.

const API = 'https://api.github.com';

export class StoreError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function storeConfig(env) {
  const config = {
    token: env.GITHUB_TOKEN,
    repo: env.GITHUB_REPO,
    branch: env.GITHUB_BRANCH || 'main',
    path: env.MENU_PATH || 'menu.json',
  };
  if (!config.token || !config.repo) throw new StoreError(500, 'Falta configurar GITHUB_TOKEN o GITHUB_REPO en Vercel.');
  return config;
}

function headers(config) {
  return {
    Authorization: `Bearer ${config.token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'la-pluma-menu-admin',
  };
}

const contentsURL = config => `${API}/repos/${config.repo}/contents/${config.path}`;

async function failure(response) {
  if (response.status === 409 || response.status === 422) {
    return new StoreError(409, 'Alguien más cambió el menú mientras editabas. Recarga la página e intenta de nuevo.');
  }
  if (response.status === 401 || response.status === 403) return new StoreError(502, 'GitHub rechazó el token. Revisa GITHUB_TOKEN en Vercel.');
  if (response.status === 404) return new StoreError(502, 'No se encontró el repositorio o menu.json en GitHub. Revisa GITHUB_REPO.');
  return new StoreError(502, `GitHub respondió ${response.status}.`);
}

// { menu, sha }: sha identifies this version; saving with it fails if someone saved in between.
export async function readMenu(config, fetchImpl = fetch) {
  const response = await fetchImpl(`${contentsURL(config)}?ref=${encodeURIComponent(config.branch)}`, { headers: headers(config) });
  if (!response.ok) throw await failure(response);
  const file = await response.json();
  return { menu: JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')), sha: file.sha };
}

// Commits the new menu on top of version `sha`; returns the new sha.
export async function writeMenu(config, { menu, sha, message }, fetchImpl = fetch) {
  const content = Buffer.from(JSON.stringify(menu, null, 2) + '\n', 'utf8').toString('base64');
  const response = await fetchImpl(contentsURL(config), {
    method: 'PUT',
    headers: { ...headers(config), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: `Menú: ${message || 'actualización desde el admin'}`, content, sha, branch: config.branch }),
  });
  if (!response.ok) throw await failure(response);
  return (await response.json()).content.sha;
}
