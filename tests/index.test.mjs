import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);
const html = readFileSync(new URL("index.html", root), "utf8");
const readme = readFileSync(new URL("README.md", root), "utf8");

function load() {
  return new JSDOM(html, { runScripts: "dangerously" }).window;
}

test("shows the title Kantor-kantoran and one intro paragraph", () => {
  const { document } = load();
  assert.equal(document.title, "Kantor-kantoran");
  const h1s = document.querySelectorAll("h1");
  assert.equal(h1s.length, 1);
  assert.equal(h1s[0].textContent.trim(), "Kantor-kantoran");
  const ps = document.querySelectorAll("p");
  assert.equal(ps.length, 1);
  assert.ok(ps[0].textContent.trim().length > 20);
});

test("uses no external library or framework", () => {
  const { document } = load();
  assert.equal(document.querySelectorAll("script[src]").length, 0);
  assert.equal(document.querySelectorAll("link[rel=stylesheet]").length, 0);
  assert.doesNotMatch(html, /@import/);
});

test("button switches between light and dark theme on every click", () => {
  const { document } = load();
  const html = document.documentElement;
  const button = document.getElementById("theme-toggle");
  assert.ok(button);
  assert.equal(button.type, "button");
  assert.equal(html.getAttribute("data-theme"), null);
  assert.equal(button.textContent, "Tema gelap");

  for (let i = 1; i <= 5; i++) {
    button.click();
    const dark = i % 2 === 1;
    assert.equal(html.getAttribute("data-theme"), dark ? "dark" : null);
    assert.equal(button.textContent, dark ? "Tema terang" : "Tema gelap");
    assert.equal(button.getAttribute("aria-pressed"), String(dark));
  }
});

test("dark theme overrides the colors the page uses", () => {
  const { document } = load();
  const css = document.querySelector("style").textContent;
  const dark = css.match(/\[data-theme="dark"\]\s*\{([^}]*)\}/);
  assert.ok(dark, "has a [data-theme=dark] rule");
  for (const v of ["--bg", "--fg", "--accent", "--accent-fg"]) {
    assert.match(dark[1], new RegExp(v + "\\s*:"));
  }
  assert.match(css, /background:\s*var\(--bg\)/);
  assert.match(css, /color:\s*var\(--fg\)/);
});

test("is set up for phone and desktop widths", () => {
  const { document } = load();
  const viewport = document.querySelector('meta[name="viewport"]');
  assert.ok(viewport);
  assert.match(viewport.content, /width=device-width/);
  assert.match(viewport.content, /initial-scale=1/);
  const css = document.querySelector("style").textContent;
  assert.match(css, /main\s*\{[^}]*max-width:/);
  assert.match(css, /box-sizing:\s*border-box/);
  // No fixed pixel widths that would overflow a narrow screen.
  assert.doesNotMatch(css, /(?<!max-)width:\s*\d{3,}px/);
});

test("README explains how to open the page", () => {
  assert.match(readme, /^## Cara membuka/m);
  assert.match(readme, /index\.html/);
  assert.match(readme, /browser/);
});
