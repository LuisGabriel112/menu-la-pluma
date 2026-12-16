import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { storeConfig, readMenu, writeMenu, StoreError } from '../src/github-store.js';
import handler, { passwordMatches } from '../api/menu.js';

const menu = { featured: [], groups: [{ title: 'Bebidas', sections: [{ id: 'taro', title: 'Taro', items: [{ name: 'Iced Taro', price: 75 }] }] }] };
const encoded = Buffer.from(JSON.stringify(menu)).toString('base64');
const config = { token: 't0k', repo: 'owner/repo', branch: 'main', path: 'menu.json' };

// A stand-in for GitHub's contents API that records what it was asked.
function fakeGitHub({ putStatus = 200, getStatus = 200 } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, ...options, body: options.body && JSON.parse(options.body) });
    const status = options.method === 'PUT' ? putStatus : getStatus;
    const data = options.method === 'PUT' ? { content: { sha: 'new-sha' } } : { content: encoded, sha: 'old-sha' };
    return { ok: status < 300, status, json: async () => data };
  };
  return { calls, fetchImpl };
}

test('storeConfig needs a token and a repo, and defaults branch and path', () => {
  assert.throws(() => storeConfig({ GITHUB_REPO: 'a/b' }), StoreError);
  assert.deepEqual(storeConfig({ GITHUB_TOKEN: 'x', GITHUB_REPO: 'a/b' }), { token: 'x', repo: 'a/b', branch: 'main', path: 'menu.json' });
});

test('readMenu decodes the file and returns its sha', async () => {
  const gh = fakeGitHub();
  assert.deepEqual(await readMenu(config, gh.fetchImpl), { menu, sha: 'old-sha' });
  assert.equal(gh.calls[0].url, 'https://api.github.com/repos/owner/repo/contents/menu.json?ref=main');
  assert.equal(gh.calls[0].headers.Authorization, 'Bearer t0k');
});

test('writeMenu commits pretty JSON on top of the given sha', async () => {
  const gh = fakeGitHub();
  assert.equal(await writeMenu(config, { menu, sha: 'old-sha', message: 'Taro agregado' }, gh.fetchImpl), 'new-sha');
  const { body } = gh.calls[0];
  assert.equal(body.sha, 'old-sha');
  assert.equal(body.branch, 'main');
  assert.equal(body.message, 'Menú: Taro agregado');
  assert.equal(Buffer.from(body.content, 'base64').toString('utf8'), JSON.stringify(menu, null, 2) + '\n');
});

test('writeMenu turns a stale sha into a 409 the admin can explain', async () => {
  await assert.rejects(writeMenu(config, { menu, sha: 'x' }, fakeGitHub({ putStatus: 409 }).fetchImpl), e => e.status === 409);
  await assert.rejects(readMenu(config, fakeGitHub({ getStatus: 401 }).fetchImpl), e => e.status === 502);
});

test('passwordMatches needs the exact password and a configured one', () => {
  assert.equal(passwordMatches('Bearer secreto', 'secreto'), true);
  assert.equal(passwordMatches('Bearer secret', 'secreto'), false);
  assert.equal(passwordMatches(undefined, 'secreto'), false);
  assert.equal(passwordMatches('Bearer ', ''), false);
});

// Minimal Vercel-style req/res.
function call(method, { body, auth } = {}) {
  const res = { headers: {}, statusCode: 0, data: null,
    setHeader(k, v) { this.headers[k] = v; }, status(s) { this.statusCode = s; return this; }, json(d) { this.data = d; } };
  return handler({ method, body, headers: { authorization: auth } }, res).then(() => res);
}

let realFetch;
let gh;
beforeEach(() => {
  realFetch = globalThis.fetch;
  gh = fakeGitHub();
  globalThis.fetch = gh.fetchImpl;
  Object.assign(process.env, { ADMIN_PASSWORD: 'secreto', GITHUB_TOKEN: 't0k', GITHUB_REPO: 'owner/repo' });
});
afterEach(() => { globalThis.fetch = realFetch; });

test('GET returns the menu from GitHub without a password', async () => {
  const res = await call('GET');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.data, { menu, sha: 'old-sha' });
});

test('PUT with the wrong password is refused and nothing is committed', async () => {
  const res = await call('PUT', { body: { menu, sha: 'old-sha' }, auth: 'Bearer nope' });
  assert.equal(res.statusCode, 401);
  assert.equal(gh.calls.length, 0);
});

test('PUT with an invalid menu is refused before reaching GitHub', async () => {
  const res = await call('PUT', { body: { menu: { groups: [] }, sha: 'old-sha' }, auth: 'Bearer secreto' });
  assert.equal(res.statusCode, 422);
  assert.equal(gh.calls.length, 0);
});

test('PUT with the password commits and returns the new sha', async () => {
  const res = await call('PUT', { body: JSON.stringify({ menu, sha: 'old-sha', message: 'hola' }), auth: 'Bearer secreto' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.data, { ok: true, sha: 'new-sha' });
  assert.equal(gh.calls[0].method, 'PUT');
});

test('PUT without a configured ADMIN_PASSWORD is refused', async () => {
  delete process.env.ADMIN_PASSWORD;
  const res = await call('PUT', { body: { menu, sha: 'old-sha' }, auth: 'Bearer ' });
  assert.equal(res.statusCode, 500);
});

test('login accepts only the admin password', async () => {
  const { default: login } = await import('../api/login.js');
  const run = auth => {
    const res = { statusCode: 0, setHeader() {}, status(s) { this.statusCode = s; return this; }, json() {} };
    return login({ method: 'POST', headers: { authorization: auth } }, res).then(() => res.statusCode);
  };
  assert.equal(await run('Bearer secreto'), 200);
  assert.equal(await run('Bearer otra'), 401);
});
