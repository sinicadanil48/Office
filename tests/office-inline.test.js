const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const html = fs.readFileSync("index.html", "utf8");
let count = 0;
for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const src = attrs.match(/\bsrc=["']\.\/([^"'?]+)/)?.[1];
  if (src) {
    assert.ok(fs.existsSync(src), src);
    new vm.Script(fs.readFileSync(src, "utf8"), { filename: src });
  } else if (code.trim() && !attrs.includes("importmap")) {
    new vm.Script(code, { filename: "inline-" + ++count });
  }
}
assert.ok(count > 0);
