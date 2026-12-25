// Checks src/content/*.json against the source entries in scripts/content-src.json.
// Plain Node, no dependencies. Exits 1 on any failure.
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const src = read('./content-src.json');
const duas = read('../src/content/duas.json');
const hadith = read('../src/content/hadith.json');
const seerah = read('../src/content/seerah.json');
const business = read('../src/content/business.json');

// Named works a lesson may cite without a number.
const WORKS = [
  'Ibn Hisham, Sirah',
  'al-Nawawi, Sharh Sahih Muslim',
  'Ibn Qudamah, al-Mughni',
  'Ibn Rushd, Bidayat al-Mujtahid',
];
// Duas whose sources give no English translation: our own wording, labelled as such.
const APP_TRANSLATED = ['sayyid-al-istighfar'];
const APP_LABEL = '(App translation';

const errors = [];
const fail = (id, msg) => errors.push(`${id}: ${msg}`);

const arabicNorm = (s) =>
  s.replace(/[\u200e\u200f\u0640"'\u2018\u2019\u201c\u201d\u00ab\u00bb]/g, '').replace(/\s+/g, ' ').trim();
// Double quote marks are ignored: the source often leaves them unbalanced. Words must still match exactly.
const englishNorm = (s) => s.replace(/"/g, '').replace(/\s+/g, ' ').trim();

// "Quran 2:1-3", "Sahih al-Bukhari 1, 2", "Sahih Muslim 3" (joined by ";") -> groups of keys.
function parseSource(text) {
  const groups = [];
  for (const part of text.split(';').map((p) => p.trim())) {
    let m;
    if ((m = part.match(/^Quran (\d+):(\d+)(?:-(\d+))?$/))) {
      const keys = [];
      for (let v = Number(m[2]); v <= Number(m[3] ?? m[2]); v++) keys.push(`quran:${m[1]}:${v}`);
      groups.push({ keys, joined: true });
    } else if ((m = part.match(/^Sahih (al-Bukhari|Muslim) (\d+(?:, \d+)*)$/))) {
      const book = m[1] === 'Muslim' ? 'muslim' : 'bukhari';
      for (const n of m[2].split(', ')) groups.push({ keys: [`${book}:${n}`] });
    } else return null;
  }
  return groups;
}

const used = new Set();
// Texts of the cited entries. A Quran range is one text; each hadith stays separate.
function texts(id, source) {
  const groups = parseSource(source);
  if (!groups) {
    fail(id, `unrecognised source "${source}"`);
    return { arabic: [], english: [] };
  }
  const arabic = [];
  const english = [];
  for (const { keys } of groups) {
    for (const k of keys) {
      used.add(k);
      if (!src[k]) fail(id, `${k} is not in content-src.json`);
    }
    const found = keys.map((k) => src[k]).filter(Boolean);
    arabic.push(arabicNorm(found.map((e) => e.arabic).join(' ')));
    english.push(englishNorm(found.map((e) => e.english).join(' ')));
  }
  return { arabic, english };
}

function checkFields(id, item, required) {
  for (const f of required) if (item[f] === undefined) fail(id, `missing ${f}`);
  for (const [k, v] of Object.entries(item)) {
    const values = Array.isArray(v) ? v : [v];
    if (!values.length || values.some((x) => typeof x !== 'string' || !x.trim())) fail(id, `empty ${k}`);
  }
}

function checkList(name, list) {
  if (list.length !== 30) fail(name, `expected 30 items, got ${list.length}`);
  const ids = new Set(list.map((x) => x.id));
  if (ids.size !== list.length) fail(name, 'duplicate ids');
}

function checkQuote(id, label, quote, haystacks) {
  const fragments = quote.split('...').map(englishNorm).filter(Boolean);
  if (!fragments.length) fail(id, `empty ${label}`);
  for (const f of fragments) {
    if (!haystacks.some((h) => h.includes(f))) fail(id, `${label} not found in source: "${f.slice(0, 60)}"`);
  }
}

function checkScripture(item, quoteField) {
  const { arabic, english } = texts(item.id, item.source ?? '');
  const a = arabicNorm(item.arabic ?? '');
  if (!a || !arabic.some((h) => h.includes(a))) fail(item.id, 'Arabic not found in source');
  const quote = item[quoteField] ?? '';
  if (quote.startsWith(APP_LABEL)) {
    if (!APP_TRANSLATED.includes(item.id)) fail(item.id, 'app translation not allowed here');
  } else checkQuote(item.id, quoteField, quote, english);
}

// Numbered references written anywhere in a lesson's prose.
function proseRefs(text) {
  const refs = [];
  for (const m of text.matchAll(/(?:Quran|Qur'an|Surah)\s+(\d+):(\d+)(?:-(\d+))?/g))
    for (let v = Number(m[2]); v <= Number(m[3] ?? m[2]); v++) refs.push(`quran:${m[1]}:${v}`);
  for (const m of text.matchAll(/(Bukhari|Sahih Muslim)\s+(\d+(?:,\s*\d+)*)/g))
    for (const n of m[2].split(/,\s*/)) refs.push(`${m[1] === 'Bukhari' ? 'bukhari' : 'muslim'}:${n}`);
  return refs;
}

let lessonWords = [Infinity, 0];
function checkLesson(item, isBusiness) {
  const required = ['id', 'title', 'body', 'takeaway', 'sources'];
  if (isBusiness) required.push('action');
  checkFields(item.id, item, required);
  const body = item.body ?? [];
  if (body.length < 3 || body.length > 5) fail(item.id, `${body.length} paragraphs, expected 3-5`);
  const words = body.join(' ').split(/\s+/).filter(Boolean).length;
  lessonWords = [Math.min(lessonWords[0], words), Math.max(lessonWords[1], words)];
  if (words < 100 || words > 240) fail(item.id, `${words} words, expected 100-240`);

  const cited = [];
  for (const s of item.sources ?? []) if (!WORKS.includes(s)) cited.push(...texts(item.id, s).english);
  const prose = [item.title, ...body, item.takeaway, item.action, item.scholarsDiffer].filter(Boolean).join(' ');
  for (const k of proseRefs(prose)) {
    used.add(k);
    if (!src[k]) fail(item.id, `${k} (in text) is not in content-src.json`);
  }
  // Anything in curly quotes must be a real excerpt of a source this lesson cites.
  for (const m of prose.matchAll(/\u201c([^\u201d]+)\u201d/g)) checkQuote(item.id, 'quotation', m[1], cited);
}

for (const [name, list] of Object.entries({ duas, hadith, seerah, business })) checkList(name, list);
for (const d of duas) {
  checkFields(d.id, d, ['id', 'title', 'when', 'arabic', 'transliteration', 'meaning', 'source']);
  checkScripture(d, 'meaning');
}
for (const h of hadith) {
  checkFields(h.id, h, ['id', 'topic', 'arabic', 'english', 'source', 'takeaway']);
  checkScripture(h, 'english');
}
seerah.forEach((l) => checkLesson(l, false));
business.forEach((l) => checkLesson(l, true));
for (const k of Object.keys(src)) if (!used.has(k)) fail('content-src', `${k} is not used`);

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\nContent check FAILED: ${errors.length} problem(s).`);
  process.exit(1);
}
console.log(
  `Content check passed: ${duas.length} duas, ${hadith.length} hadith, ${seerah.length} seerah, ` +
    `${business.length} business lessons (${lessonWords[0]}-${lessonWords[1]} words), ` +
    `${Object.keys(src).length} source entries.`,
);
