/* Strava-Vermittler für die Inselrunde (Cloudflare Worker).
   Er kennt das Client Secret, damit es nicht in der öffentlichen Seite steht. Er speichert nichts:
   Die Zugangstoken liegen nur im Browser des Fahrers.

   Einstellungen im Worker (Settings > Variables and Secrets):
     STRAVA_CLIENT_ID      Text
     STRAVA_CLIENT_SECRET  Secret
     APP_ORIGIN            Text, z. B. https://tschowtschow.github.io
     STRAVA_API            optional, Standard https://www.strava.com/api/v3
     STRAVA_TOKEN_URL      optional, Standard https://www.strava.com/oauth/token */
const MAX_BYTES = 20 * 1024 * 1024;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const cors = {
      'Access-Control-Allow-Origin': env.APP_ORIGIN || '',
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    };
    const reply = (data, status = 200) => Response.json(data, { status, headers: cors });
    if (!env.STRAVA_CLIENT_ID || !env.STRAVA_CLIENT_SECRET || !env.APP_ORIGIN)
      return reply({ message: 'Im Worker fehlen Einstellungen: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, APP_ORIGIN' }, 500);
    const { pathname } = new URL(request.url);
    if (pathname === '/' && request.method === 'GET' && !origin)
      return new Response('Der Strava-Vermittler läuft. Trage diese Adresse in der Inselrunde ein.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (origin !== env.APP_ORIGIN) return reply({ message: 'Diese Seite darf den Vermittler nicht nutzen.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const api = env.STRAVA_API || 'https://www.strava.com/api/v3';
    const pass = async (url, init) => {
      let r;
      try { r = await fetch(url, init); } catch { return reply({ message: 'Strava ist gerade nicht erreichbar.' }, 502); }
      return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/json' } });
    };
    const auth = request.headers.get('Authorization') || '';

    if (pathname === '/config' && request.method === 'GET') return reply({ client_id: String(env.STRAVA_CLIENT_ID) });

    if (pathname === '/token' && request.method === 'POST') {
      const { code, refresh_token } = await request.json().catch(() => ({}));
      if (!code && !refresh_token) return reply({ message: 'Es fehlt der Code von Strava.' }, 400);
      return pass(env.STRAVA_TOKEN_URL || 'https://www.strava.com/oauth/token', {
        method: 'POST',
        body: new URLSearchParams({
          client_id: env.STRAVA_CLIENT_ID,
          client_secret: env.STRAVA_CLIENT_SECRET,
          ...(code ? { code, grant_type: 'authorization_code' } : { refresh_token, grant_type: 'refresh_token' }),
        }),
      });
    }

    if (pathname === '/uploads' && request.method === 'POST') {
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_BYTES) return reply({ message: 'Die Fahrt ist zu groß.' }, 413);
      return pass(`${api}/uploads`, { method: 'POST', body, headers: { Authorization: auth, 'Content-Type': request.headers.get('Content-Type') || '' } });
    }

    const id = pathname.match(/^\/uploads\/(\d+)$/)?.[1];
    if (id && request.method === 'GET') return pass(`${api}/uploads/${id}`, { headers: { Authorization: auth } });

    return reply({ message: 'Unbekannte Anfrage.' }, 404);
  },
};
