"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { javascript, markup, normalize } = require("../scripts/scan-locales.cjs");
function collect(scan, source) {
  const keys = new Set();
  scan(source, text => { if (/\p{Script=Cyrillic}/u.test(text)) keys.add(normalize(text)); });
  return [...keys].sort();
}
test("extracts static HTML UI text and accessible copy, but not comments or executable markup", () => {
  const source = `<!-- Пропустить --><style>body{content:"Скрыто"}</style>
    <div title="Цена &amp; доход" data-value="Не переводить">
      <button aria-label="Открыть &nbsp; офис">Открыть</button>
      <input placeholder="Имя компании">
    </div><script>window.foo="Не разбирать как HTML";</script>`;
  assert.deepEqual(collect(markup, source),
    ["Имя компании","Открыть","Открыть офис","Цена & доход"].sort());
});
test("extracts JavaScript UI literals and template fragments without running scripts", () => {
  const source = [
    "// 'Пропустить'",
    "throw 'Видимая ошибка';",
    "const propertyMap = { 'Логический ключ': true };",
    "let a = '<button class=\"' + unknown() + '\">Купить этаж</button>';",
    "let b = `<span title=\"Доход\">Этап ${stage} из ${max}</span>`;",
    "button.setAttribute('aria-label', 'Открыть настройки');",
    "document.querySelector('.РусскийСелектор');",
  ].join("\n");
  assert.deepEqual(collect(javascript, source),
    ["Видимая ошибка","Доход","из","Купить этаж","Открыть настройки","Этап"].sort());
});
