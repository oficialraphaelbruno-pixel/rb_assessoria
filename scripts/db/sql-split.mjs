/** Divide um arquivo SQL em comandos, respeitando strings, comentários e blocos $tag$...$tag$. */
export function splitSql(text) {
  const out = [];
  let cur = "";
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    const next = text[i + 1];
    if (c === "-" && next === "-") { const e = text.indexOf("\n", i); const end = e === -1 ? n : e; cur += text.slice(i, end); i = end; continue; }
    if (c === "/" && next === "*") { const e = text.indexOf("*/", i + 2); const end = e === -1 ? n : e + 2; cur += text.slice(i, end); i = end; continue; }
    if (c === "'") { let j = i + 1; while (j < n) { if (text[j] === "'" && text[j + 1] === "'") { j += 2; continue; } if (text[j] === "'") break; j++; } cur += text.slice(i, j + 1); i = j + 1; continue; }
    if (c === "$") {
      const m = /^\$[A-Za-z_]*\$/.exec(text.slice(i));
      if (m) { const tag = m[0]; const e = text.indexOf(tag, i + tag.length); const end = e === -1 ? n : e + tag.length; cur += text.slice(i, end); i = end; continue; }
    }
    if (c === ";") { if (cur.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").trim()) out.push(cur.trim()); cur = ""; i++; continue; }
    cur += c; i++;
  }
  if (cur.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").trim()) out.push(cur.trim());
  return out;
}
