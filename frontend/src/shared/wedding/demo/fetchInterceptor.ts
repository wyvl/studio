// Replaces window.fetch so every Cloud Function / Google Photos call is answered in the
// browser. Everything else (same-origin public/ assets, Vite HMR) passes through.
import { DemoRequest } from './http';
import { isDemoHost, routeDemoRequest } from './router';

let realFetch: typeof window.fetch | null = null;

// The original fetch, for bootstrap's same-origin asset downloads.
export function getRealFetch(): typeof window.fetch {
  return realFetch ?? window.fetch.bind(window);
}

function parseBody(body: unknown): unknown {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
  return body ?? undefined;
}

async function normalize(input: RequestInfo | URL, init?: RequestInit): Promise<DemoRequest> {
  const isRequest = typeof Request !== 'undefined' && input instanceof Request;
  const url = new URL(isRequest ? input.url : input.toString(), window.location.href);
  const method = (init?.method ?? (isRequest ? input.method : 'GET')).toUpperCase();
  const headers = new Headers(init?.headers ?? (isRequest ? input.headers : undefined));

  let body: unknown = init?.body;
  if (body === undefined && isRequest && method !== 'GET' && method !== 'HEAD') {
    body = await input.blob();
  }

  return { method, url, query: url.searchParams, headers, body: parseBody(body) };
}

export function installDemoFetch(): void {
  if (realFetch) return;
  realFetch = window.fetch.bind(window);
  const passThrough = realFetch;

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    let url: URL;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return passThrough(input, init);
    }
    if (!isDemoHost(url)) {
      return passThrough(input, init);
    }
    const response = routeDemoRequest(await normalize(input, init));
    return response ?? passThrough(input, init);
  };
}
