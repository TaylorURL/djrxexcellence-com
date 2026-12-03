/* global process -- runs on the server; the linter assumes a browser */
// Never cached: a cached answer would name a build that is no longer live.
export default function handler(request, response) {
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response
    .status(200)
    .json({ build: process.env.VERCEL_GIT_COMMIT_SHA || "dev" });
}
