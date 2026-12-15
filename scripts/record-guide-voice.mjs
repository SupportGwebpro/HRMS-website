// Records everything the ActyvateHR guide says as MP3 files in public/audio/guide (see src/animations/guide.js).
// Uses Kokoro-82M, an open voice model (Apache 2.0, about 330 MB). It is needed only to record, so it is not a project dependency.
//
//   1. In a folder outside the project:  npm i kokoro-js@1.2.1 @breezystack/lamejs
//   2. npm run build                     (writes dist/guide.json, the list of answers)
//   3. node scripts/record-guide-voice.mjs <that folder> [--all]
//
// Only new or changed lines are recorded, and recordings no longer used are deleted. --all records everything again, for example after changing VOICE.
import { mkdirSync, readdirSync, readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { clipName } from '../src/helpers/guide-voice.js';
import { TOUR, TEXT } from '../src/content/data/guide-tour.js';

const VOICE = { en: 'af_heart', hi: 'hf_alpha' };
const OUT = 'public/audio/guide';
const tools = process.argv[2];
if (!tools) throw new Error('Pass the folder that holds kokoro-js.');

const answers = JSON.parse(readFileSync('dist/guide.json', 'utf8'));
const lines = new Map([...TOUR.en, TEXT.en.none, TEXT.en.hello, TEXT.en.done, ...answers.map(e => e.a)].map(t => [t, 'en']));
[...TOUR.hi, TEXT.hi.none, TEXT.hi.hello, TEXT.hi.done, ...answers.flatMap(e => e.hi ? [e.hi.a] : [])].forEach(t => lines.set(t, 'hi'));

if (process.argv[3] === '--hindi-lines') {
  writeFileSync(process.argv[4], JSON.stringify([...lines].filter(([, l]) => l === 'hi').map(([t]) => t)));
  process.exit();
}

const load = file => import(pathToFileURL(resolve(tools, 'node_modules', file)).href);
const { env } = await load('@huggingface/transformers/dist/transformers.node.mjs');
const { KokoroTTS } = await load('kokoro-js/dist/kokoro.js');
const { Mp3Encoder } = await load('@breezystack/lamejs/dist/lamejs.js');
env.cacheDir = resolve(tools, 'models');

// how written forms are said out loud
const spoken = t => t
  .replace(/CA\$\s?([\d,.]*\d)/g, '$1 Canadian dollars').replace(/\$\s?([\d,.]*\d)/g, '$1 US dollars').replace(/₹\s?([\d,.]*\d)/g, '$1 rupees')
  .replace(/ActyvateHR/g, 'Activate H R').replace(/(\d)\s?–\s?(\d)/g, '$1 to $2').replace(/\bSOC 2\b/g, 'sock two').replace(/\bType II\b/g, 'type two').replace(/\bISO 27001\b/g, 'I S O twenty seven thousand and one')
  .replace(/\b360-degree\b/g, 'three sixty degree').replace(/\bDPDP\b/g, 'D P D P').replace(/\bPIPEDA\b/g, 'pip-ee-da').replace(/\bSAML\b/g, 'sammel').replace(/\bSCIM\b/g, 'skim').replace(/\bADP\b/g, 'A D P').replace(/\bREST API\b/g, 'rest A P I').replace(/’/g, "'");

// Hindi sounds, one entry per Hindi line. kokoro-js can only work these out for English, so scripts/guide-voice-hi.py works them out and stores them here. Run it first after changing Hindi text.
const HINDI = existsSync('scripts/guide-voice-hi.json') ? JSON.parse(readFileSync('scripts/guide-voice-hi.json', 'utf8')) : {};

// the model sounds best with a sentence or two at a time
const chunks = text => {
  const out = [];
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    const last = out[out.length - 1];
    if (last && last.length + s.length < 170) out[out.length - 1] += ' ' + s; else out.push(s);
  }
  return out;
};

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });

async function say(text, lang) {
  if (lang === 'en') return (await tts.generate(text, { voice: VOICE.en })).audio;
  const { input_ids } = tts.tokenizer(text, { truncation: true });
  return (await tts.generate_from_ids(input_ids, { voice: VOICE.hi })).audio;
}

const RATE = 24000;
const trim = a => {
  let s = 0, e = a.length - 1;
  while (s < e && Math.abs(a[s]) < .012) s++;
  while (e > s && Math.abs(a[e]) < .012) e--;
  return a.slice(Math.max(0, s - RATE * .03), Math.min(a.length, e + RATE * .08));
};

async function record(text, lang) {
  const parts = [];
  for (const c of chunks(lang === 'en' ? spoken(text) : HINDI[text])) parts.push(trim(await say(c, lang)), new Float32Array(RATE * .26));
  parts.pop();
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((n, p) => { all.set(p, n); return n + p.length; }, 0);
  const gain = .89 / all.reduce((m, v) => Math.max(m, Math.abs(v)), .01);
  const pcm = Int16Array.from(all, v => v * gain * 32767);
  const mp3 = new Mp3Encoder(1, RATE, 48), out = [];
  for (let i = 0; i < pcm.length; i += 1152) out.push(Buffer.from(mp3.encodeBuffer(pcm.subarray(i, i + 1152))));
  out.push(Buffer.from(mp3.flush()));
  return { file: Buffer.concat(out), seconds: all.length / RATE };
}

mkdirSync(OUT, { recursive: true });
const keep = new Set([...lines.keys()].map(t => clipName(t) + '.mp3'));
if (keep.size !== lines.size) throw new Error('Two lines share a file name.');
for (const f of readdirSync(OUT)) if (f.endsWith('.mp3') && !keep.has(f)) unlinkSync(`${OUT}/${f}`);

let made = 0, secs = 0;
for (const [text, lang] of lines) {
  const path = `${OUT}/${clipName(text)}.mp3`;
  if (existsSync(path) && !process.argv.includes('--all')) continue;
  if (lang === 'hi' && !HINDI[text]) { console.warn('No Hindi sounds for:', text); continue; }
  const { file, seconds } = await record(text, lang);
  writeFileSync(path, file); made++; secs += seconds;
  console.log(clipName(text), lang, seconds.toFixed(1) + 's', text.slice(0, 60));
}
console.log(`${made} recorded (${Math.round(secs)}s of speech), ${lines.size} lines in total.`);
