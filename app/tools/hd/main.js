import { dat } from './gio.js';
import app from './index.js';
export default {
  fetch(req, env, ctx) { const u = new URL(req.url); if (u.pathname === '/__gio') return Response.json({ now: dat(u.searchParams.get('t')) }); return app.fetch(req, env, ctx); },
  scheduled(ev, env, ctx) { return app.scheduled(ev, env, ctx); }
};
