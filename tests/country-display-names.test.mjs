import assert from "node:assert/strict";
import test from "node:test";
import { articleDisplayName, mapDisplayName } from "../app/country-display-names.ts";

test("map and article use the same Japanese short names without changing the English heading", () => {
  for (const [mapId, slug, original, common, english] of [
    ["TWN", "tw", "中華民国", "台湾", "Taiwan"],
    ["THA", "th", "タイ王国", "タイ", "Thailand"],
    ["KOR", "kr", "大韓民国", "韓国", "South Korea"],
    ["PRK", "kp", "朝鮮民主主義人民共和国", "北朝鮮", "North Korea"],
  ]) {
    assert.equal(mapDisplayName(mapId, original), common);
    assert.deepEqual(articleDisplayName(slug, original, original + "｜" + english),
      { name: common, title: common + "｜" + english });
  }
  assert.deepEqual(articleDisplayName("ca", "カナダ", "カナダ｜Canada"), { name: "カナダ", title: "カナダ｜Canada" });
});

const { buildCountrySearch } = await import("../app/country-display-names.ts");
const { readFileSync } = await import("node:fs");
const registry = JSON.parse(readFileSync(new URL("../app/countries.json", import.meta.url), "utf8"));
const search = buildCountrySearch(registry);
test("US aliases win without hiding similarly named countries or territories", () => {
  for (const query of ["USA", "US", "U.S.", "U.S.A.", "ＵＳＡ", "U S A", "アメリカ", "アメリカ合衆国", "米国", "America", "United States"]) {
    const [first] = search(query);
    assert.equal(first?.code, "USA", query);
    assert.equal(first?.name, "アメリカ", query);
  }
  assert.deepEqual(new Set(search("united").map(({ code }) => code)), new Set(["ARE", "GBR", "USA", "VIR"]));
  assert.ok(search("America").some(({ code }) => code === "ASM"));
  assert.equal(search("American Samoa")[0]?.code, "ASM");
  assert.equal(search("AUS")[0]?.code, "AUS");
  assert.equal(search("aus").some(({ code }) => code === "USA"), false);
  assert.deepEqual(articleDisplayName("us", registry.USA[0], "アメリカ合衆国｜United States"),
    { name: "アメリカ", title: "アメリカ｜United States" });
});
test("other popular aliases resolve without changing existing names or map IDs", () => {
  for (const [term, code] of [
    ["UK", "GBR"], ["英国", "GBR"], ["New Zealand", "NZL"], ["NZ", "NZL"], ["UAE", "ARE"],
    ["Czechia", "CZE"], ["Türkiye", "TUR"], ["中華民国", "TWN"], ["韓国", "KOR"],
    ["タイ", "THA"], ["カナダ", "CAN"], ["United Arab Emirates", "ARE"],
  ]) {
    assert.equal(search(term)[0]?.code, code, term);
  }
  assert.deepEqual(search("   "), []);
  assert.deepEqual(search("zzzzzzzz"), []);
});
test("reviewed bilingual labels align across search and article headings", () => {
  for (const [code, slug, label, english, aliases] of [
    ["CHN","cn","中国","China",["中華人民共和国","People's Republic of China","China"]],
    ["KOS","xk","コソボ","Kosovo",["コソボ共和国","Kosovo"]],
    ["VAT","va","バチカン市国","Vatican City",["バチカン","Vatican City"]],
    ["CZE","cz","チェコ","Czech Republic",["Czechia","Czech Republic"]],
    ["TUR","tr","トルコ","Turkey",["Türkiye","Turkiye","Turkey"]],
  ]) {
    const original = registry[code][0];
    const oldEnglish = code === "CZE" ? "Czechia" : code === "TUR" ? "Türkiye" : registry[code][1];
    assert.deepEqual(articleDisplayName(slug, original, original + "｜" + oldEnglish),
      { name: label, title: label + "｜" + english });
    for (const term of aliases) assert.deepEqual(search(term)[0], { code, name: label, english }, term);
  }
});
