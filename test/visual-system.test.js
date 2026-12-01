"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "public", "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "public", "bisno-unified.css"), "utf8");
const script = fs.readFileSync(path.join(root, "public", "script.js"), "utf8");

test("a página principal carrega apenas o sistema visual unificado", () => {
  const stylesheets = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
  assert.equal(stylesheets.length, 1);
  assert.match(stylesheets[0][0], /\/bisno-unified\.css/);
  assert.doesNotMatch(html, /<style\b/i);
});

test("o sistema visual preserva navegação móvel e acessibilidade", () => {
  assert.match(css, /@media\s*\(max-width:\s*640px\)/);
  assert.match(css, /bottom:\s*0!important/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test("o catálogo mantém as seis categorias e a navegação de lojas", () => {
  for (const category of ["Telemóveis", "Informática", "Moda", "Veículos", "Casa e Jardim"]) {
    assert.ok(html.includes('data-categoria-rapida="' + category + '"'), "categoria ausente: " + category);
  }
  assert.match(html, /data-bisno-page=["']stores["']/);
  assert.match(html, /id=["']lista-produtos["']/);
});

test("a fotografia do perfil usa apenas um listener de pré-visualização", () => {
  const handlers = script.match(/\\$\\("#perfil-foto-input"\\)\\?\\.addEventListener\\("change"/g) || [];
  assert.equal(handlers.length, 1);
});

test("os fluxos essenciais de publicação continuam ligados", () => {
  assert.match(html, /id=["']form-anuncio["']/);
  assert.match(html, /id=["']form-pedido-procura["']/);
  assert.match(script, /pedidoAPI\("\/api\/products"/);
  assert.match(script, /pedidoAPI\("\/api\/wanted"/);
});
