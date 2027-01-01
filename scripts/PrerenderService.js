// After the build, writes one HTML file per published route with its own head
// and first screen, for crawlers that never run the bundle.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const origin = "https://djrxexcellence.com";

const escape = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const viewFor = {
  "/listings": "src/views/listings/ListingsView.jsx",
  "/areas": "src/views/areas/AreasView.jsx",
  "/about": "src/views/companies/AboutView.jsx",
  "/contact": "src/views/companies/ContactView.jsx",
  "/faq": "src/views/companies/FAQView.jsx",
  "/privacy": "src/views/legal/PrivacyView.jsx",
  "/terms": "src/views/legal/TermsView.jsx",
  "/accessibility": "src/views/legal/AccessibilityView.jsx",
  "/fair-housing": "src/views/legal/FairHousingView.jsx",
};
const areaView = "src/views/areas/AreaDetailView.jsx";
const listingView = "src/views/listings/ListingDetailView.jsx";

// Builds the app for Node, so each page's HTML comes from the page itself.
async function loadPages() {
  const outDir = path.join(root, "node_modules/.cache/prerender");
  await build({
    root,
    logLevel: "warn",
    build: {
      ssr: "src/services/pages/PageRenderService.jsx",
      outDir,
      emptyOutDir: true,
      copyPublicDir: false,
      rollupOptions: { output: { entryFileNames: "pages.mjs" } },
    },
    ssr: { noExternal: ["@taylorurl/split-rail"] },
  });
  // Modules of the app read these as they load or first render.
  globalThis.window = {
    addEventListener() {},
    location: { hash: "" },
  };
  return import(pathToFileURL(path.join(outDir, "pages.mjs")).href);
}

// Preloads for the files a page's own code needs, which the browser would
// otherwise find only after the main bundle has run.
async function readPreloads() {
  const folder = path.join(dist, ".vite");
  const manifest = JSON.parse(
    await fs.readFile(path.join(folder, "manifest.json"), "utf8"),
  );
  await fs.rm(folder, { recursive: true });
  const shared = new Set();
  collect("index.html", shared);

  function collect(key, found) {
    if (found.has(key)) return;
    found.add(key);
    for (const next of manifest[key].imports ?? []) collect(next, found);
  }

  return (view) => {
    if (!manifest[view])
      throw new Error(`prerender: no built file for ${view}`);
    const needed = new Set();
    collect(view, needed);
    return [...needed]
      .filter((key) => !shared.has(key))
      .map(
        (key) =>
          `    <link rel="modulepreload" crossorigin href="/${manifest[key].file}" />\n`,
      )
      .join("");
  };
}

// Without Supabase credentials no listings are written.
async function publishedListings() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("prerender: no Supabase credentials, listings omitted");
    return [];
  }
  const { data, error } = await createClient(url, key)
    .from("listings")
    .select(
      "slug, street_address, city, description, price, beds, baths, square_feet",
    )
    .not("published_at", "is", null);
  if (error) {
    console.warn(`prerender: listings unreadable (${error.message})`);
    return [];
  }
  return data ?? [];
}

const NAV = [
  ["/listings", "Listings"],
  ["/areas", "Areas"],
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/faq", "FAQ"],
];

const LEGAL = [
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Use"],
  ["/accessibility", "Accessibility"],
  ["/fair-housing", "Fair Housing"],
];

// A listing's first screen. Its page reads the database once it runs, so there
// is nothing to render from at build time.
function listingShell(route, meta) {
  const links = (rows) =>
    rows
      .filter(([href]) => href !== route)
      .map(([href, label]) => `<a href="${href}">${escape(label)}</a>`)
      .join("\n          ");

  return `<nav aria-label="Primary">
          ${links(NAV)}
        </nav>
        <main>
          <h1>${escape(meta.title)}</h1>
          <p>${escape(meta.description)}</p>
        </main>
        <footer>
          ${links(LEGAL)}
        </footer>`;
}

// Starts the bundle one frame after first paint so a slow phone shows the page
// first. If the import fails it retries, reloads once, then shows the shell.
function paintFirst(html) {
  const entry = html.match(
    /^[ \t]*<script type="module" crossorigin src="([^"]+)"><\/script>\n/m,
  );
  if (!entry) throw new Error("prerender: the shell carries no module entry");
  const [tag, src] = entry;
  const preload = `    <link rel="modulepreload" crossorigin href="${src}" />\n`;
  const boot = `    <script>${bootScript(src)}</script>\n`;
  return html.replace(tag, `${preload}${boot}`);
}

function bootScript(src) {
  return `(function () {
      var src = ${JSON.stringify(src)};
      var marker = "dj-boot-recovery";
      var recovering = false;
      var typed = [];

      addEventListener(
        "input",
        function (event) {
          if (typed.indexOf(event.target) < 0) typed.push(event.target);
        },
        true,
      );

      // A reload would lose what is in these fields.
      function typing() {
        return typed.some(function (field) {
          return field.isConnected && field.value;
        });
      }

      function held(value) {
        try {
          if (value === null) return sessionStorage.removeItem(marker);
          return sessionStorage.getItem(marker);
        } catch (ignored) {
          return "1";
        }
      }

      // Without a stored mark every load would reload again, so it is read back.
      function marked() {
        try {
          sessionStorage.setItem(marker, "1");
          return sessionStorage.getItem(marker) === "1";
        } catch (ignored) {
          return false;
        }
      }

      function recover() {
        recovering = true;
        if (held() || typing() || !marked()) {
          var shell = document.getElementById("prerender");
          if (shell) shell.removeAttribute("id");
          return;
        }
        location.reload();
      }

      function load(attempt) {
        return import(src).catch(function (error) {
          if (attempt >= 2) throw error;
          return new Promise(function (resolve) {
            setTimeout(resolve, 300 * (attempt + 1));
          }).then(function () {
            return load(attempt + 1);
          });
        });
      }

      addEventListener(
        "error",
        function (event) {
          var node = event.target;
          if (node && node.tagName === "LINK" && node.rel === "stylesheet") {
            recover();
          }
        },
        true,
      );

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          load(0).then(function () {
            if (!recovering) held(null);
          }, recover);
        });
      });
    })();`;
}

// Both image preloads serve only the home hero; on any other page they
// download files nothing uses.
function withoutHeroPreloads(html) {
  return html
    .replace(
      /(?:[ \t]*<!--(?:(?!-->)[\s\S])*?-->\n)?[ \t]*<link\s[^>]*?\/agent\/dylan-jordan[^>]*?>\n\n?/,
      "",
    )
    .replace(
      /(?:[ \t]*<!--(?:(?!-->)[\s\S])*?-->\n)?[ \t]*<link\s[^>]*?\/art\/terrain\.svg[^>]*?>\n\n?/,
      "",
    );
}

// A shell that stands in for many addresses. It has no canonical or card URL;
// the bundle sets both.
function addressless(template) {
  return withoutHeroPreloads(template)
    .replace(/[ \t]*<link rel="canonical"[^>]*>\n/, "")
    .replace(/[ \t]*<meta property="og:url"[^>]*>\n/, "");
}

function unindexed(html) {
  return html.replace(
    /([ \t]*)<meta name="viewport"/,
    '$1<meta name="robots" content="noindex" />\n$1<meta name="viewport"',
  );
}

function withBody(html, body) {
  return html.replace(
    '<div id="root"></div>',
    () => `<div id="root"><div id="prerender">${body}</div></div>`,
  );
}

function head(route, meta) {
  const url = `${origin}${route === "/" ? "/" : route}`;
  const title = `${meta.title} | Dylan Jordan, RE/MAX Excellence`;
  return { url, title };
}

async function main() {
  const { renderPage, routeMeta, areas, areaMetaFor, listingMetaFor } =
    await loadPages();
  const preloadsFor = await readPreloads();
  const pages = [
    ...Object.entries(routeMeta).map(([route, meta]) => ({
      route,
      meta,
      view: viewFor[route],
    })),
    ...areas.map((area) => ({
      route: `/areas/${area.slug}`,
      meta: areaMetaFor(area),
      view: areaView,
    })),
    ...(await publishedListings()).map((row) => ({
      route: `/listings/${row.slug}`,
      meta: listingMetaFor(row),
      view: listingView,
    })),
  ];
  const template = paintFirst(
    await fs.readFile(path.join(dist, "index.html"), "utf8"),
  );
  let written = 0;

  for (const { route, meta: entry, view } of pages) {
    const { url, title } = head(route, entry);
    let html = template
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
      .replace(
        /<meta\s+name="description"[\s\S]*?\/>/,
        `<meta name="description" content="${escape(entry.description)}" />`,
      )
      .replace(
        /<link rel="canonical"[^>]*>/,
        `<link rel="canonical" href="${url}" />`,
      )
      .replace(
        /<meta property="og:url"[^>]*>/,
        `<meta property="og:url" content="${url}" />`,
      )
      .replace(
        /<meta\s+property="og:title"[\s\S]*?\/>/,
        `<meta property="og:title" content="${escape(title)}" />`,
      )
      .replace(
        /<meta\s+property="og:description"[\s\S]*?\/>/,
        `<meta property="og:description" content="${escape(entry.description)}" />`,
      );
    html = withBody(
      html,
      view === listingView
        ? listingShell(route, entry)
        : await renderPage(route),
    );

    if (!html.includes('name="twitter:title"')) {
      html = html.replace(
        '<meta name="twitter:card" content="summary_large_image" />',
        `<meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:title" content="${escape(title)}" />\n    <meta name="twitter:description" content="${escape(entry.description)}" />`,
      );
    }

    if (route !== "/") {
      html = withoutHeroPreloads(html).replace(
        "  </head>",
        () => `${preloadsFor(view)}  </head>`,
      );
    }

    const target =
      route === "/"
        ? path.join(dist, "index.html")
        : path.join(dist, route.slice(1), "index.html");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, html);
    written += 1;
  }

  const shell = addressless(template);
  // Account, admin and compare pages.
  await fs.writeFile(path.join(dist, "app.html"), unindexed(shell));
  // A listing published since this build. It may be indexed; middleware.js has
  // already turned away addresses with no published listing behind them.
  await fs.writeFile(path.join(dist, "listing.html"), shell);
  // The host sends this with a 404 status for any address nothing else answers.
  await fs.writeFile(
    path.join(dist, "404.html"),
    withBody(
      unindexed(shell).replace(
        /<title>[\s\S]*?<\/title>/,
        "<title>Page Not Found | Dylan Jordan, RE/MAX Excellence</title>",
      ),
      await renderPage("/404"),
    ),
  );

  console.log(`prerendered ${written} route(s) and three shells`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
