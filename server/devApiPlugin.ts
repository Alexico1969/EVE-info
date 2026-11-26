// Vite dev-server plugin exposing the Store over a small JSON API at /api.
// In the desktop build, the Electron main process provides the same operations.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { Store } from './store';
import { getLinkInfo } from './linkInfo';
import { GameData } from './gameData';
import { Prices } from './prices';
import { join } from 'node:path';

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : null);
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(body === undefined ? '' : JSON.stringify(body));
}

export function devApiPlugin(dataDir: string): Plugin {
  const store = new Store(dataDir);
  const game = new GameData(join(dataDir, 'sde'));
  const prices = new Prices(join(dataDir, 'cache', 'prices.json'));
  return {
    name: 'eve-info-dev-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const path = url.pathname;
        try {
          if (req.method === 'GET' && path === '/data') return send(res, 200, store.load());

          const entryMatch = path.match(/^\/entries\/([^/]+)$/);
          if (entryMatch) {
            const id = decodeURIComponent(entryMatch[1]);
            if (req.method === 'PUT') {
              const entry = (await readBody(req)) as { id?: string };
              if (entry?.id !== id) return send(res, 400, { error: 'Entry id does not match URL' });
              return send(res, 200, store.saveEntry(entry as never));
            }
            if (req.method === 'DELETE') {
              store.deleteEntry(id);
              return send(res, 204);
            }
          }

          if (req.method === 'PUT' && path === '/categories') {
            return send(res, 200, store.saveCategories((await readBody(req)) as never));
          }

          if (req.method === 'POST' && path === '/categories/delete') {
            const { id, moveTo } = ((await readBody(req)) ?? {}) as { id?: string; moveTo?: string };
            return send(res, 200, store.deleteCategory(String(id), String(moveTo)));
          }

          if (req.method === 'POST' && path === '/import') {
            const { data, mode } = ((await readBody(req)) ?? {}) as { data?: unknown; mode?: string };
            return send(res, 200, store.importAll(data as never, mode === 'replace' ? 'replace' : 'merge'));
          }

          const qlMatch = path.match(/^\/quicklinks\/([^/]+)$/);
          if (req.method === 'PUT' && qlMatch) {
            return send(res, 200, store.saveQuickLinks(decodeURIComponent(qlMatch[1]), (await readBody(req)) as never));
          }

          if (req.method === 'GET' && path === '/game') {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            return res.end(game.bundle());
          }

          const typeMatch = path.match(/^\/game\/type\/(\d+)$/);
          if (req.method === 'GET' && typeMatch) {
            const detail = game.type(Number(typeMatch[1]));
            return detail ? send(res, 200, detail) : send(res, 404, { error: 'Unknown item' });
          }

          if (req.method === 'GET' && path === '/prices') {
            const ids = (url.searchParams.get('ids') ?? '').split(',').map(Number).filter((n) => n > 0).slice(0, 100);
            return send(res, 200, await prices.get(ids, url.searchParams.get('fresh') === '1'));
          }

          if (req.method === 'POST' && path === '/link-info') {
            const { url } = ((await readBody(req)) ?? {}) as { url?: string };
            if (!url) return send(res, 400, { error: 'Missing url' });
            return send(res, 200, await getLinkInfo(url));
          }

          send(res, 404, { error: `No route for ${req.method} ${path}` });
        } catch (e) {
          send(res, 400, { error: e instanceof Error ? e.message : String(e) });
        }
      });

      // Editing data/*.json directly would otherwise trigger a full page reload.
      server.watcher.unwatch(`${dataDir}/**`);
    },
  };
}
