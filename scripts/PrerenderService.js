// After the build, writes one HTML file per published route with its own head
// and first screen, for crawlers that never run the bundle.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { areas } from "../src/constants/areas/AreaConstants.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const origin = "https://djrxexcellence.com";

const escape = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Read as text and evaluated, because the config imports through the `@`
// alias that only the bundler resolves.
async function loadConfig() {
  const source = await fs.readFile(
    path.join(root, "src/constants/routes/RouteMetaConstants.js"),
    "utf8",
  );
  const helpers = await fs.readFile(
    path.join(root, "src/utils/routes/RouteMetaUtility.js"),
    "utf8",
  );
  const site = await fs.readFile(
    path.join(root, "src/constants/site/SiteConfig.js"),
    "utf8",
  );
  const importLine = /^import[^;]+;/m;
  const stripped =
    source.replace(importLine, site.replace(/export /g, "")) +
    helpers.replace(importLine, "");
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(stripped).toString("base64")}`
  );
  return { routeMeta: module.routeMeta, areaMetaFor: module.areaMetaFor };
}

// Head text comes from `areaMetaFor`, the same source the page uses, so the
// built file and the live page agree.
function areaMeta(areaMetaFor) {
  return Object.fromEntries(
    areas.map((area) => [`/areas/${area.slug}`, areaMetaFor(area)]),
  );
}

// Title and description must match what `ListingDetailView` passes to `SEO`.
// Without Supabase credentials no listings are written.
async function listingMeta() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("prerender: no Supabase credentials, listings omitted");
    return {};
  }
  const { data, error } = await createClient(url, key)
    .from("listings")
    .select(
      "slug, street_address, city, description, price, beds, baths, square_feet",
    )
    .not("published_at", "is", null);
  if (error) {
    console.warn(`prerender: listings unreadable (${error.message})`);
    return {};
  }
  const money = (value) =>
    value == null
      ? "Price on request"
      : `$${Number(value).toLocaleString("en-US")}`;
  return Object.fromEntries(
    (data ?? []).map((row) => [
      `/listings/${row.slug}`,
      {
        title: `${row.street_address}, ${row.city} TX`,
        heading: `${row.street_address}, ${row.city}, Texas`,
        description:
          row.description?.slice(0, 180) ??
          `${money(row.price)} in ${row.city}, Texas. ${row.beds ?? "—"} bed, ${row.baths ?? "—"} bath, ${row.square_feet ?? "—"} square feet.`,
      },
    ]),
  );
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

function shell(route, meta) {
  const links = (rows) =>
    rows
      .filter(([href]) => href !== route)
      .map(([href, label]) => `<a href="${href}">${escape(label)}</a>`)
      .join("\n          ");

  return `<div id="prerender">
        <nav aria-label="Primary">
          ${links(NAV)}
        </nav>
        <main>
          <h1>${escape(meta.heading)}</h1>
          <p>${escape(meta.description)}</p>
        </main>
        <footer>
          ${links(LEGAL)}
        </footer>
      </div>`;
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

// The shell served to every path without its own file. It has no canonical or
// card URL, since it stands in for many addresses; the bundle sets both.
function fallback(template) {
  return withoutHeroPreloads(template)
    .replace(/[ \t]*<link rel="canonical"[^>]*>\n/, "")
    .replace(/[ \t]*<meta property="og:url"[^>]*>\n/, "")
    .replace(
      /([ \t]*)<meta name="viewport"/,
      '$1<meta name="robots" content="noindex" />\n$1<meta name="viewport"',
    );
}

function head(route, meta) {
  const url = `${origin}${route === "/" ? "/" : route}`;
  const title = `${meta.title} | Dylan Jordan, RE/MAX Excellence`;
  return { url, title };
}

async function main() {
  const { routeMeta, areaMetaFor } = await loadConfig();
  const meta = {
    ...routeMeta,
    ...areaMeta(areaMetaFor),
    ...(await listingMeta()),
  };
  const template = paintFirst(
    await fs.readFile(path.join(dist, "index.html"), "utf8"),
  );
  let written = 0;

  for (const [route, entry] of Object.entries(meta)) {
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
      )
      .replace(
        '<div id="root"></div>',
        `<div id="root">${shell(route, entry)}</div>`,
      );

    if (!html.includes('name="twitter:title"')) {
      html = html.replace(
        '<meta name="twitter:card" content="summary_large_image" />',
        `<meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:title" content="${escape(title)}" />\n    <meta name="twitter:description" content="${escape(entry.description)}" />`,
      );
    }

    if (route !== "/") html = withoutHeroPreloads(html);

    const target =
      route === "/"
        ? path.join(dist, "index.html")
        : path.join(dist, route.slice(1), "index.html");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, html);
    written += 1;
  }

  await fs.writeFile(path.join(dist, "app.html"), fallback(template));

  console.log(`prerendered ${written} route(s), and the fallback shell`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
