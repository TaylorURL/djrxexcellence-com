import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import Art from "@/components/art/Art";

// Runs the real error reporter from index.html. `location` and `sessionStorage`
// are passed in as parameters because jsdom won't let a test replace them.
const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map((match) => match[1])
  .find((body) => body.includes("window.__reporter"));

function start({ answers = true, drops = 0 } = {}) {
  const reloaded = vi.fn();
  const sent = [];
  const store = new Map();
  const listeners = [];
  const sessionStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
  const location = {
    href: "https://djrxexcellence.com/",
    search: "",
    reload: reloaded,
  };

  const fetches = [];
  let dropped = 0;
  window.fetch = vi.fn((url) => {
    fetches.push(String(url));
    if (dropped < drops) {
      dropped += 1;
      // What a dropped connection does: the request never reaches a server,
      // so there is no status to read and the promise rejects.
      return Promise.reject(new TypeError("Failed to fetch"));
    }
    return Promise.resolve({ ok: answers, status: answers ? 200 : 404 });
  });
  navigator.sendBeacon = vi.fn((endpoint, body) => {
    sent.push(JSON.parse(body));
    return true;
  });

  const add = window.addEventListener.bind(window);
  window.addEventListener = (type, handler, options) => {
    listeners.push([type, handler, options]);
    add(type, handler, options);
  };
  const addBare = globalThis.addEventListener;
  globalThis.addEventListener = window.addEventListener;

  new Function("location", "sessionStorage", source)(location, sessionStorage);

  window.addEventListener = add;
  globalThis.addEventListener = addBare;

  return {
    reloaded,
    sent,
    store,
    fetches,
    held: () => window.__reporter.replay(),
    stop: () => {
      for (const [type, handler, options] of listeners)
        window.removeEventListener(type, handler, options);
      document.head.querySelectorAll("link[data-test]").forEach((node) => {
        node.remove();
      });
    },
  };
}

function failed(rel, href) {
  const link = document.createElement("link");
  link.rel = rel;
  link.setAttribute("href", href);
  link.dataset.test = "1";
  document.head.appendChild(link);
  link.dispatchEvent(new Event("error", { bubbles: false, cancelable: true }));
  return link;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
// The asking backs off 300ms and then 600ms, so riding a lost second out
// takes a shade under a second of wall clock.
const rideItOut = () => new Promise((resolve) => setTimeout(resolve, 1400));

let session = null;

afterEach(() => {
  cleanup();
  if (session) session.stop();
  session = null;
});

describe("a build asset that fails on a connection that then answers", () => {
  it("does not reload the page the reader is looking at", async () => {
    session = start({ answers: true });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.reloaded).not.toHaveBeenCalled();
  });

  it("files nothing, and keeps the drop on the page for the console", async () => {
    session = start({ answers: true });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.sent).toEqual([]);
    expect(
      session
        .held()
        .some((entry) => entry.message.includes("/assets/index-Cj-iSej8.css")),
    ).toBe(true);
  });

  it("asks for the file before deciding anything about it", async () => {
    session = start({ answers: true });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.fetches).toEqual([
      "http://localhost:3000/assets/index-Cj-iSej8.css",
    ]);
  });

  it("treats a dropped module hint the same way", async () => {
    session = start({ answers: true });
    failed("modulepreload", "/assets/react-AaNUmKY_.js");
    await settle();
    expect(session.reloaded).not.toHaveBeenCalled();
    expect(session.sent).toEqual([]);
  });
});

describe("a build asset that is genuinely gone", () => {
  it("still reloads onto the current document, once", async () => {
    session = start({ answers: false });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.reloaded).toHaveBeenCalledTimes(1);
    expect(session.store.get("dj-stale-reload")).toBe("1");
  });

  it("still files when the reload has already been spent", async () => {
    session = start({ answers: false });
    session.store.set("dj-stale-reload", "1");
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.reloaded).not.toHaveBeenCalled();
    expect(session.sent.map((report) => report.message)).toEqual([
      "Failed to load link: http://localhost:3000/assets/index-Cj-iSej8.css",
    ]);
  });
});

describe("the one reload a visitor gets", () => {
  it("is given back by a load that needed no recovery", () => {
    session = start();
    session.store.set("dj-stale-reload", "1");
    window.dispatchEvent(new Event("load"));
    expect(session.store.has("dj-stale-reload")).toBe(false);
  });

  it("is not given back by a load that lost a file", async () => {
    session = start({ answers: false });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    window.dispatchEvent(new Event("load"));
    await settle();
    expect(session.store.get("dj-stale-reload")).toBe("1");
  });
});

// A dropped connection is neither a 200 nor a 404. It must not be read as a
// missing file, which would reload the page and report a file that exists.
describe("a lost second rather than a lost file", () => {
  it("does not call a file gone because the asking went unanswered", async () => {
    session = start({ drops: 99 });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await settle();
    expect(session.reloaded).not.toHaveBeenCalled();
    expect(session.sent).toEqual([]);
  });

  it("asks again, on a backoff, rather than once", async () => {
    session = start({ drops: 99 });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await rideItOut();
    expect(
      session.fetches.filter((url) => url.includes("index-Cj-iSej8.css")),
    ).toHaveLength(3);
  });

  it("rides the drop out and keeps the page, when the file comes back", async () => {
    session = start({ drops: 1, answers: true });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await rideItOut();
    expect(session.reloaded).not.toHaveBeenCalled();
    expect(session.sent).toEqual([]);
  });

  it("puts the stylesheet back on the page rather than only logging it", async () => {
    session = start({ drops: 1, answers: true });
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await rideItOut();
    const back = document.head.querySelector("link[data-dj-refit]");
    expect(back).not.toBeNull();
    expect(back.getAttribute("href")).toBe("/assets/index-Cj-iSej8.css");
  });

  it("gives the one reload back after a drop it recovered from", async () => {
    session = start({ drops: 1, answers: true });
    session.store.set("dj-stale-reload", "1");
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    window.dispatchEvent(new Event("load"));
    await rideItOut();
    expect(session.store.has("dj-stale-reload")).toBe(false);
  });

  it("still files, once the asking is spent and the file never came", async () => {
    session = start({ drops: 99 });
    session.store.set("dj-stale-reload", "1");
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await rideItOut();
    expect(session.sent.map((report) => report.message)).toEqual([
      "Failed to load link: http://localhost:3000/assets/index-Cj-iSej8.css",
    ]);
  });

  it("does not spend the three links' worth of reports on one lost second", async () => {
    session = start({ drops: 1, answers: true });
    failed("modulepreload", "/assets/index-BZXaTmr-.js");
    failed("modulepreload", "/assets/react-AaNUmKY_.js");
    failed("stylesheet", "/assets/index-Cj-iSej8.css");
    await rideItOut();
    expect(session.reloaded).not.toHaveBeenCalled();
    expect(session.sent).toEqual([]);
  });
});

// An image React rendered must be retried in place, never swapped for a clone:
// React's next render would throw `NotFoundError` and take down the page.
describe("an illustration the app rendered, dropped and then answered", () => {
  it("keeps the node the app made, rather than standing a clone in for it", async () => {
    session = start({ answers: true });
    const { container } = render(createElement(Art, { src: "/art/key.svg" }));
    const img = container.querySelector("img");

    fireEvent.error(img);
    await settle();

    expect(container.querySelector("img")).toBe(img);
    expect(img.getAttribute("data-dj-refit")).toBe("1");
  });

  it("asks for the file again on the node itself", async () => {
    session = start({ answers: true });
    const { container } = render(createElement(Art, { src: "/art/map.svg" }));
    const img = container.querySelector("img");
    const sets = [];
    const setAttribute = img.setAttribute.bind(img);
    img.setAttribute = (name, value) => {
      sets.push([name, value]);
      setAttribute(name, value);
    };

    fireEvent.error(img);
    await settle();

    expect(sets).toContainEqual(["src", "/art/map.svg"]);
  });

  it("leaves the app's own retry to finish, and renders on past it", async () => {
    session = start({ answers: true });
    const { container } = render(createElement(Art, { src: "/art/door.svg" }));

    fireEvent.error(container.querySelector("img"));
    await rideItOut();

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img.getAttribute("src")).toBe("/art/door.svg?retry=1");
  });

  it("recovers a plain image the app never rendered the same way", async () => {
    session = start({ answers: true });
    const img = document.createElement("img");
    img.setAttribute("src", "/social-card.png");
    document.body.appendChild(img);

    img.dispatchEvent(new Event("error", { bubbles: false, cancelable: true }));
    await settle();

    expect(img.parentNode).toBe(document.body);
    expect(document.body.querySelectorAll("img")).toHaveLength(1);
    img.remove();
  });
});
