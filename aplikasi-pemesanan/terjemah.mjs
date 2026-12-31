/* Penerjemah templat <x-dc> ke pemanggilan React, dipakai situs.mjs dan daring.mjs */
import { parse, defaultTreeAdapter as T } from 'parse5';

export const cari = (n, f) => { if (f(n)) return n; for (const a of n.childNodes || []) { const h = cari(a, f); if (h) return h; } return null; };
const attr = (n, k) => (n.attrs.find((a) => a.name === k) || {}).value;
/* ---- templat menjadi pemanggilan React; aturannya sama dengan ui/lokal/support.js ---- */
const EV = Object.fromEntries('onClick onChange onInput onPointerDown onPointerMove onPointerUp onPointerCancel onPointerLeave onKeyDown onSubmit onScroll onFocus onBlur onLoad onAnimationEnd onTransitionEnd'.split(' ').map((k) => [k.toLowerCase(), k]));
const AT = { playsinline: 'playsInline',  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', maxlength: 'maxLength', inputmode: 'inputMode', autocomplete: 'autoComplete', readonly: 'readOnly', crossorigin: 'crossOrigin', enterkeyhint: 'enterKeyHint' };
const KOSONG = new Set(['input', 'img', 'br', 'hr', 'line', 'path', 'circle', 'rect']), J = JSON.stringify;
let tetap = [], tetapKe = {};
const unta = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const jalur = (p, lok) => { p = p.trim(); if (/^(true|false|-?[\d.]+)$/.test(p)) return p; if (!/^[\w$]+(\.[\w$]+)*$/.test(p)) throw new Error('lubang bukan nama: ' + p); const [a, ...r] = p.split('.'); return (lok.includes(a) ? a : '$v.' + a) + r.map((q) => '?.' + q).join(''); };
const nilai = (t, lok) => { const m = t.match(/^\s*\{\{([^}]*)\}\}\s*$/); if (m) return jalur(m[1], lok); if (!t.includes('{{')) return J(t); return '(""+' + t.split(/(\{\{[^}]*\}\})/).filter(Boolean).map((q) => (q.startsWith('{{') ? `$t(${jalur(q.slice(2, -2), lok)})` : J(q))).join('+') + ')'; };
const gaya = (t, lok) => {
  const o = []; t.split(/;(?![^(]*\))/).forEach((d) => { const i = d.indexOf(':'); if (i < 0) return; let k = d.slice(0, i).trim(); const v = d.slice(i + 1).trim(); if (!k || !v) return; if (!k.startsWith('--')) k = unta(k.replace(/^-(webkit|moz|ms)-/, (_, a) => a[0].toUpperCase() + a.slice(1) + '-')); o.push([k, v]); });
  const isi = '{' + o.map(([k, v]) => J(k) + ':' + (/^\s*\{\{[^}]*\}\}\s*$/.test(v) ? `""+$t(${nilai(v, lok)})` : nilai(v, lok))).join(',') + '}';
  if (t.includes('{{')) return isi; if (tetapKe[isi] === undefined) tetapKe[isi] = tetap.push(isi) - 1; return `$S[${tetapKe[isi]}]`;
};
const susun = (n, lok) => {
  if (T.isTextNode(n)) { const t = n.value; if (!t.trim() && /\n/.test(t)) return null; const r = t.replace(/\s+/g, ' '); return nilai(t.includes('{{') && t.trim() === t ? t : r, lok); }
  if (!T.isElementNode(n)) return null;
  const tag = n.tagName.replace(/^x-t-/, ''), anak = (l) => n.childNodes.map((a) => susun(a, l)).filter((a) => a !== null);
  if (tag === 'sc-if') { const A = anak(lok); return `(${nilai(attr(n, 'value'), lok)}?${A.length === 1 ? A[0] : `$h($F,null,${A.join(',')})`}:null)`; }
  if (tag === 'sc-for') { const as = attr(n, 'as'); return `${nilai(attr(n, 'list'), lok)}.map((${as},$i)=>$h($F,{key:$i},${anak([...lok, as]).join(',')}))`; }
  if (tag === 'dc-import') return `$h(${attr(n, 'name')},{${n.attrs.filter((x) => x.name !== 'name' && !x.name.startsWith('hint-')).map((x) => J(unta(x.name)) + ':' + nilai(x.value, lok)).join(',')}})`;
  const p = n.attrs.map(({ name, value }) => { if (name === 'style') return 'style:' + gaya(value, lok); if (/^on/.test(name) && !EV[name]) throw new Error('kejadian tak dikenal: ' + name); let k = EV[name] || AT[name] || name; if (k.includes('-') && !/^(aria|data)-/.test(k)) k = unta(k); return J(k) + ':' + (value === '' && ['disabled', 'checked'].includes(k) ? 'true' : nilai(value, lok)); });
  return `$h(${[J(tag), p.length ? `{${p.join(',')}}` : 'null', ...(KOSONG.has(tag) ? [] : anak(lok))].join(',')})`;
};
export function terjemah(html) {
  tetap = []; tetapKe = {};
  /* parser HTML membuang sc-for dari dalam <tbody>, jadi nama unsur tabel disamarkan dulu */
  const pohon = parse(html.replace(/<(\/?)(table|thead|tbody|tr|th|td)(?=[\s>])/g, '<$1x-t-$2')), xdc = cari(pohon, (n) => n.tagName === 'x-dc'), helmet = cari(xdc, (n) => n.tagName === 'helmet');
  return {
    gaya: cari(helmet, (n) => n.tagName === 'style').childNodes[0].value,
    kelas: cari(pohon, (n) => n.tagName === 'script' && n.attrs.some((a) => a.name === 'data-dc-script')).childNodes[0].value,
    isi: xdc.childNodes.filter((n) => n !== helmet).map((n) => susun(n, [])).filter((n) => n !== null).join(','), tetap: tetap.join(',')
  };
}
