const $ = id => document.getElementById(id);
const from = $('from'), to = $('to'), source = $('source'), target = $('target');
const input = document.querySelector('input');
const langs = ['ar-SA','en-GB','fr-FR','de-DE','it-IT','es-ES','pt-BR','tr-TR','hi-IN',
  'ja-JP','ko-KR','ru-RU','nl-NL','sv-SE','el-GR','pl-PL','id-ID','uk-UA','zh-CN','fa-IR'];
const names = new Intl.DisplayNames(['en'], {type:'language'});
for (const locale of langs) {
  const label = names.of(locale.split('-')[0]);
  for (const select of [from,to]) select.add(new Option(label, locale));
}
from.value = 'en-GB';
to.value = 'ar-SA';
let translation, lookup;
const notice = text => $('notice').textContent = text;
function cancel() {
  translation?.abort();
  target.value = '';
  notice('');
}
source.oninput = from.onchange = to.onchange = cancel;
$('clear').onclick = () => { source.value = ''; cancel(); source.focus(); };
$('swap').onclick = () => {
  translation?.abort();
  [from.value,to.value] = [to.value,from.value];
  [source.value,target.value] = [target.value,source.value];
  notice('');
};

async function getJSON(url, controller) {
  const timer = setTimeout(() => controller.abort('timeout'), 12000);
  try {
    const response = await fetch(url,{signal:controller.signal,referrerPolicy:'no-referrer'});
    if (!response.ok) throw Error('Lookup failed');
    return await response.json();
  } finally { clearTimeout(timer); }
}

$('go').onclick = async () => {
  cancel();
  const q = source.value.trim();
  if (!q) return notice('Enter a phrase first.');
  if (new TextEncoder().encode(q).length > 500) return notice('Try a shorter phrase (500 bytes maximum).');
  if (from.value === to.value) { target.value = q; return; }
  const query = new URLSearchParams({q,langpair:from.value+'|'+to.value});
  const current = translation = new AbortController();
  notice('Translating…');
  try {
    const data = await getJSON('https://api.mymemory.translated.net/get?'+query,current);
    if (current.signal.aborted) return;
    const text = data.responseData?.translatedText;
    if (Number(data.responseStatus) !== 200 || !text) throw Error();
    target.value = text;
    notice('Translation by MyMemory.');
  } catch {
    if (!current.signal.aborted || current.signal.reason === 'timeout')
      notice('Translation unavailable. Try a different language pair or the local example.');
  }
};

function speak(text,lang) {
  if (!text) return;
  if (!window.speechSynthesis) return alert('Speech playback is unavailable in this browser.');
  const audio = new SpeechSynthesisUtterance(text);
  audio.lang = lang;
  speechSynthesis.cancel();
  speechSynthesis.speak(audio);
}
for (const button of document.querySelectorAll('[data-read]')) {
  button.onclick = () => speak($(button.dataset.read).value,button.dataset.read === 'source' ? from.value : to.value);
}
for (const button of document.querySelectorAll('[data-copy]')) {
  button.onclick = async () => {
    const field = $(button.dataset.copy);
    if (!field.value) return;
    try { await navigator.clipboard.writeText(field.value); notice('Copied.'); }
    catch { field.select(); notice('Text selected. Use your device’s copy command.'); }
  };
}

const entry = $('entry');
function append(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  entry.append(node);
  return node;
}
function display(word, meaning, definition, phonetic = '') {
  entry.replaceChildren();
  append('b',word+' ');
  append('span',phonetic);
  append('button','Listen').onclick = () => speak(word,'en-GB');
  append('p',meaning.partOfSpeech+' · '+definition.definition);
  if (definition.example) append('p','“'+definition.example+'”');
  const synonyms = new Set([...(definition.synonyms || []), ...(meaning.synonyms || [])]);
  for (const synonym of [...synonyms].slice(0,5)) {
    append('button',synonym).onclick = () => { input.value = synonym; search(); };
  }
}
async function search() {
  const word = input.value.trim();
  lookup?.abort();
  if (!word) { entry.replaceChildren(); return; }
  const current = lookup = new AbortController();
  entry.textContent = 'Looking up '+word+'…';
  try {
    const data = await getJSON('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word),current);
    if (current.signal.aborted) return;
    const item = data[0];
    const meaning = item.meanings.find(m => m.definitions?.length);
    display(item.word,meaning,meaning.definitions[0],item.phonetic || item.phonetics?.find(p=>p.text)?.text);
  } catch {
    if (!current.signal.aborted || current.signal.reason === 'timeout')
      entry.textContent = 'No result available. Check the spelling or your connection.';
  }
}
input.oninput = () => { lookup?.abort(); entry.replaceChildren(); };
document.querySelector('form').onsubmit = event => { event.preventDefault(); search(); };
$('example').onclick = () => {
  cancel();
  lookup?.abort();
  from.value = 'en-GB';
  to.value = 'ar-SA';
  source.value = 'Meet me by the old bridge.';
  target.value = 'قابلني عند الجسر القديم.';
  input.value = 'bridge';
  display('bridge',{partOfSpeech:'noun'},{
    definition:'A structure that carries a path across a river or another obstacle.',
    example:'We crossed the bridge on foot.'
  },'/brɪdʒ/');
  notice('Local example · No request sent.');
};
