export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (origin) return origin === new URL(request.url).origin;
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
