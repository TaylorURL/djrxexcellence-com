/* global process -- runs on the server; the linter assumes a browser */
// Shows a holding page while TaylorURL has the site paused, and answers 404 for
// a listing that is not published. Anything but a clear answer (error, slow
// reply, no reply) keeps the page up.

const SITE = "djrxexcellence.com";
const STATUS_URL = `https://www.taylorurl.com/api/site-status?site=${SITE}`;

/** How long a page waits on the answer before it loads anyway. */
const WAIT_MS = 1500;

/** How long an answer is trusted before the question is asked again. */
const REMEMBER_MS = 60 * 1000;

export const config = {
  // Pages only: paths with a file extension skip the check.
  matcher: ["/((?!.*\\.[^/]*$).*)"],
};

let answer = { paused: false, until: 0 };

async function isPaused() {
  const now = Date.now();
  if (now < answer.until) return answer.paused;
  let paused = false;
  try {
    const response = await fetch(STATUS_URL, {
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (response.ok) paused = (await response.json()).paused === true;
  } catch {
    // Unreachable or too slow to wait for: the site stays up.
  }
  answer = { paused, until: now + REMEMBER_MS };
  return paused;
}

// Asked each time rather than remembered, so a listing shows as soon as it is
// published and stops as soon as it is taken down.
async function isMissingListing(pathname) {
  const slug = pathname.match(/^\/listings\/([^/]+)$/)?.[1];
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!slug || !url || !key) return false;
  try {
    const response = await fetch(
      `${url}/rest/v1/listings?select=slug&published_at=not.is.null&limit=1&slug=eq.${slug}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(WAIT_MS),
      },
    );
    return response.ok && (await response.json()).length === 0;
  } catch {
    return false;
  }
}

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Temporarily unavailable</title>
    <style>
      :root { color-scheme: light dark; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #fafafa; color: #1a1a1a; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
      main { max-width: 32rem; padding: 2rem 1.5rem; text-align: center; }
      h1 { margin: 0 0 0.75rem; font-size: 1.5rem; line-height: 1.3; }
      p { margin: 0 0 1rem; color: #4a4a4a; line-height: 1.6; }
      .owner { font-size: 0.875rem; color: #6a6a6a; }
      a { color: inherit; }
      @media (prefers-color-scheme: dark) {
        body { background: #141414; color: #f0f0f0; }
        p { color: #c4c4c4; }
        .owner { color: #9a9a9a; }
      }
    </style>
  </head>
  <body>
    <main>
      <h1>This site is temporarily unavailable</h1>
      <p>Please check back soon.</p>
      <p class="owner">If this is your website, call TaylorURL at <a href="tel:+19363911956">(936) 391-1956</a>.</p>
    </main>
  </body>
</html>
`;

export default async function middleware(request) {
  const [paused, missing] = await Promise.all([
    isPaused(),
    isMissingListing(new URL(request.url).pathname),
  ]);
  if (!paused && !missing) return;
  if (!paused) {
    // No file has this name, so the host sends 404.html with its status. The
    // visitor keeps the address they asked for.
    return new Response(null, {
      headers: {
        "x-middleware-rewrite": new URL("/not-found", request.url).href,
      },
    });
  }
  return new Response(PAGE, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "3600",
      // How TaylorURL's own monitoring tells a pause from an outage.
      "X-Site-Paused": "1",
    },
  });
}
