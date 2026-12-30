function loopback(host: string) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(host);
}

export function publicOrigin(request: Request) {
  const internal = new URL(request.url);
  const host = request.headers.get('host');
  // A reverse proxy may normalize Request.url. Reconstruct only from trusted, known hosts.
  const configured = process.env.APP_ORIGIN;
  if (configured && URL.canParse(configured)) {
    const origin = new URL(configured);
    if ((origin.protocol === 'https:' || (origin.protocol === 'http:' && loopback(origin.hostname))) && origin.host === host) return origin.origin;
  }
  const browserUrl = `${internal.protocol}//${host}`;
  if (host && loopback(internal.hostname) && /^[a-z0-9.:[\]-]+$/i.test(host) && URL.canParse(browserUrl)) {
    const browser = new URL(browserUrl);
    if (loopback(browser.hostname) && browser.port === internal.port) return browser.origin;
  }
  if (host && process.env.VERCEL === '1') {
    const aliases = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, 'garageremade.ca', 'www.garageremade.ca'];
    if (aliases.includes(host)) return `https://${host}`;
  }
  return internal.origin;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (origin) return origin === publicOrigin(request);
  // Some same-origin browsers omit Origin on form POST. Never accept a cross-site request.
  return request.headers.get('sec-fetch-site') === 'same-origin';
}

export async function smallBody(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  if (Number(request.headers.get('content-length')) > maxBytes) {
    await reader.cancel();
    return null;
  }
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return body + decoder.decode();
      bytes += value.length;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export function privateJson(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
}
