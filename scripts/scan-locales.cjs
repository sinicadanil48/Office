#!/usr/bin/env node
"use strict";
// Extract statically authored UI copy; never loads or executes game scripts.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
let acorn;
try { acorn = require("acorn"); } catch (error) {
  // Acorn ships with supported Node releases; prefer the declared dev dependency.
  if (error.code !== "MODULE_NOT_FOUND") throw error;
  const source = process.binding("natives")["internal/deps/acorn/acorn/dist/acorn"];
  if (!source) throw error;
  const module = { exports: {} };
  vm.runInThisContext("(function(exports,module) {" + source + "\n})")(module.exports, module);
  acorn = module.exports;
}
const normalize = text => text.replace(/\\n/g, "\n").replace(/\s+/gu, " ").trim();
const cyr = /\p{Script=Cyrillic}/u;
const entityMap = {amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" ",ndash:"–",mdash:"—",hellip:"…",laquo:"«",raquo:"»",times:"×",middot:"·",rarr:"→",larr:"←",bull:"•"};
const entities = text => text.replace(/&(#x[\da-f]+|#\d+|[a-z][\da-z]+);/gi, (whole,name) => {
  if (name[0] !== "#") return entityMap[name] ?? whole;
  const value = /^#x/i.test(name) ? parseInt(name.slice(2),16) : Number(name.slice(1));
  return value > 0 && value <= 0x10ffff && !(value>=0xd800 && value<=0xdfff) ? String.fromCodePoint(value) : "\uFFFD";
});
const htmlToken = /<!--[\s\S]*?-->|<![a-z][^>]*>|<(\/?)([a-z][\w:-]*)(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
const labelAttr = /(?:^|\s)(?:title|placeholder|aria-(?:label|description|valuetext)|alt)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const slot = "\uE000";
function parts(value, add) {
  for (const text of value.split(slot)) add(text);
}
function markup(html, add, script = () => {}) {
  const tokens = new RegExp(htmlToken.source, htmlToken.flags);
  let prev = 0, token;
  const emit = text => parts(entities(text), add);
  while ((token = tokens.exec(html))) {
    emit(html.slice(prev, token.index));
    const [tag, close, name] = token;
    prev = tokens.lastIndex;
    if (!close && name) {
      for (const attr of tag.matchAll(labelAttr)) emit(attr[1] ?? attr[2] ?? attr[3]);
      if (/^(script|style)$/i.test(name)) {
        const end = new RegExp(`<\\/${name}\\s*>`, "gi");
        end.lastIndex = prev;
        const match = end.exec(html);
        if (!match) return;
        if (name.toLowerCase() === "script") script(html.slice(prev, match.index), tag);
        prev = tokens.lastIndex = end.lastIndex;
      }
    }
  }
  emit(html.slice(prev));
}
function javascript(source, add, file) {
  let tree;
  try { tree = acorn.parse(source, { ecmaVersion:"latest", sourceType:"module", allowHashBang:true, allowReturnOutsideFunction:true }); }
  catch (error) { throw new Error(`${file}: ${error.message}`); }
  const visible = raw => {
    if (!raw || !cyr.test(raw)) return;
    if (/<\/?[a-z][\w:-]*(?=[\s/>])|<!--/i.test(raw)) markup(raw, add);
    else parts(raw, add);
  };
  function displayConcat(node, state) {
    if (node.type === "BinaryExpression" && node.operator === "+") {
      return displayConcat(node.left, state) + displayConcat(node.right, state);
    }
    if (node.type === "Literal" && typeof node.value === "string") {
      state.found = true;
      return node.value;
    }
    if (node.type === "TemplateLiteral") {
      state.found = true;
      state.dynamic.push(...node.expressions);
      return node.quasis.map(part => part.value.cooked ?? part.value.raw).join(slot);
    }
    state.dynamic.push(node);
    return slot;
  }
  function visit(node, parent) {
    if (!node || typeof node.type !== "string") return;
    if (node.type === "BinaryExpression" && node.operator === "+") {
      const state = {found:false,dynamic:[]};
      const text = displayConcat(node, state);
      if (state.found) {
        visible(text);
        for (const expression of state.dynamic) visit(expression, node);
        return;
      }
    }
    if (node.type === "Literal" && typeof node.value === "string") {
      const identifier = parent && (
        ((parent.type === "Property" || parent.type === "MethodDefinition" || parent.type === "PropertyDefinition") && parent.key === node) ||
        (parent.type === "MemberExpression" && parent.property === node) ||
        parent.type === "ImportDeclaration" || parent.type === "ExportNamedDeclaration" ||
        (parent.type === "ExpressionStatement" && parent.directive) ||
        (parent.type === "CallExpression" && /^(?:querySelector(?:All)?|getElementById|createElement|addEventListener|removeEventListener|require)$/.test(parent.callee?.property?.name ?? parent.callee?.name ?? ""))
      );
      if (!identifier) visible(node.value);
    }
    if (node.type === "TemplateLiteral") visible(node.quasis.map(part => part.value.cooked ?? part.value.raw).join(slot));
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const child of value) visit(child, node);
      else visit(value, node);
    }
  }
  visit(tree, null);
}
function extract(root) {
  const html = fs.readFileSync(path.join(root,"index.html"),"utf8");
  const values = new Set(), scripts = new Set();
  const add = raw => {
    const key = normalize(raw);
    if (cyr.test(key) && !/^https?:\/\//i.test(key)) values.add(key);
  };
  markup(html, add, (source, tag) => {
    const src = tag.match(/\bsrc\s*=\s*["'](?:\.\/)?([\w.-]+\.js)(?:[?#][^"']*)?["']/i)?.[1];
    if (src && !/^(?:office-i18n|office-uk|office-en|translations?)\.js$/i.test(src)) scripts.add(src);
    if (source.trim() && !/\btype\s*=\s*["'](?:importmap|application\/json)[ "']/i.test(tag)) javascript(source,add,"index.html <script>");
  });
  // There are also dynamically loaded root gameplay modules, not just script src tags.
  for (const file of fs.readdirSync(root)) {
    if (/\.js$/i.test(file) && !/^(?:server|office-i18n|office-uk|office-en|translations?)\.js$/i.test(file)) scripts.add(file);
  }
  for (const file of [...scripts].sort()) javascript(fs.readFileSync(path.join(root,file),"utf8"),add,file);
  return [...values].sort();
}
if (require.main === module) {
  const [mode = "extract", arg, root = process.cwd()] = process.argv.slice(2);
  const keys = extract(root);
  if (mode === "extract") {
    const result = JSON.stringify(keys, null, 2) + "\n";
    if (arg) fs.writeFileSync(arg, result);
    else process.stdout.write(result);
  } else if (mode === "check" && arg) {
    const dictionary = JSON.parse(fs.readFileSync(arg, "utf8"));
    const missing = keys.filter(key => !Object.hasOwn(dictionary, key) || typeof dictionary[key] !== "string" || !dictionary[key].trim());
    if (missing.length) {
      console.error(`${missing.length} UI strings need Ukrainian translations:\n${missing.join("\n")}`);
      process.exitCode = 1;
    } else console.log(`All ${keys.length} game UI strings have Ukrainian entries.`);
  } else {
    console.error("Usage: node scripts/scan-locales.cjs extract [keys.json] [root] | check <uk.json> [root]");
    process.exitCode = 2;
  }
}
module.exports = {extract,markup,javascript,normalize};
