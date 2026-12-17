import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { formatCountryMarkdown } from "../app/countries/markdown-format.ts";

function render(markdown) {
  return renderToStaticMarkup(React.createElement(Markdown, { remarkPlugins: [remarkGfm, formatCountryMarkdown], skipHtml: true }, markdown));
}
function country(file) {
  const source = readFileSync(new URL("../content/countries/" + file, import.meta.url), "utf8");
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
}

test("repairs Japanese punctuation around emphasis while preserving other Markdown", () => {
  const html = render("球体は**天球儀（アーミラリ・スフィア）**で説明できます。\n\nつまり*「球体」*です。\n\n\`**そのまま**\` • \\*\\*「意図的な記号」\\*\\*\n\n~~訂正~~ と [出典](https://example.com/)\n\n|項目|内容|\n|-|-|\n|1|**2.3％**でした。|");
  assert.match(html, /は<strong>天球儀（アーミラリ・スフィア）<\/strong>で説明できます。/);
  assert.match(html, /つまり<em>「球体」<\/em>です。/);
  assert.match(html, /<code>\*\*そのまま\*\*<\/code>.*\*\*「意図的な記号」\*\*/);
  assert.match(html, /<del>訂正<\/del>/);
  assert.match(html, /<a href="https:\/\/example\.com\/">出典<\/a>/);
  assert.match(html, /<td><strong>2\.3％<\/strong>でした。<\/td>/);
});
test("actual notes: join broken enumerations and keep flag labels readable", () => {
  const html = render(country("gb.md"));
  assert.match(html, /音楽なら、<strong>The Beatles、Queen、The Rolling Stones、Oasis、Coldplay、Adele、Ed Sheeran<\/strong>など。/);
  assert.match(html, /文学なら、<strong>William Shakespeare、Jane Austen/);
  assert.match(html, /代表料理には、<strong>Fish and Chips、Sunday Roast/);
  assert.match(html, /<li><strong>イングランド：<\/strong> 聖ジョージ十字＝白地に赤十字<\/li>/);
  assert.match(render(country("pt.md")), /<strong>天球儀（アーミラリ・スフィア）<\/strong>/);
});
test("keep diagrams, ordinary authored lists and explicit line breaks distinct", () => {
  const html = render("**北\n↓\n南**\n\n**カナダ\nメキシコ**\n\n- 既存項目\n\n1行目  \n2行目");
  assert.match(html, /北<\/strong><br\/>\n<strong>↓<\/strong><br\/>\n<strong>南/);
  assert.match(html, /<li><strong>カナダ<\/strong><\/li>/);
  assert.match(html, /<li>既存項目<\/li>/);
  assert.match(html, /1行目<br\/>\n2行目/);
});
test("no visible stray paired emphasis or strike markers across the app's country notes", () => {
  const dir = new URL("../content/countries/", import.meta.url);
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".md"))) {
    const html = render(country(file)).replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, "").replace(/<[^>]*>/g, "");
    assert.doesNotMatch(html, /\*\*|~~|__/, file);
  }
});

test("remaining soft lines become structural lists in existing articles", () => {
  const germany = render(country("de.md"));
  const sweden = render(country("se.md"));
  const spain = render(country("es.md"));
  assert.match(germany, /代表的な企業には、Volkswagen、Mercedes-Benz、BMW、/);
  assert.match(sweden, /その後も、Roxette、Avicii、Swedish House Mafiaなど/);
  assert.match(spain, /<li><strong>パエリア<\/strong> — バレンシア発祥<\/li>/);
  assert.match(render(country("ad.md")), /<li><strong>スキー目的：12〜3月ごろ<\/strong><\/li>/);
});
test("reattach sentence fragments without flattening diagrams or ordinary prose", () => {
  assert.match(render(country("at.md")), /ウィンナー（Wiener）」とは本来、<strong>「ウィーンの」<\/strong>という意味です。/);
  assert.match(render(country("ad.md")), /意味はだいたい、<strong>「団結した力はより強い」<\/strong>です。/);
  assert.match(render(country("al.md")), /モンテネグロ<\/strong><br\/>\n<strong>↓<\/strong>/);
  assert.match(render("普通の文章なので\nこの折り返しは段落のままです。"), /^<p>普通の文章なので\nこの折り返しは段落のままです。<\/p>$/);
  assert.match(render("導入は、\n\n**コードの例**\n\nこれが次の説明です。"), /<p><strong>コードの例<\/strong><\/p>/);
});
