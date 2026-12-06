// Exercise the browser handlers without sending any user text to a provider.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function load(fetch) {
  function element() {
    return {
      value:'', children:[], textContent:'',
      add() {}, focus() {},
      replaceChildren() { this.children = []; },
      append(node) { this.children.push(node); },
    };
  }
  const nodes = {};
  const get = id => nodes[id] ??= element();
  const document = { getElementById:get, querySelector:get,
    querySelectorAll:() => [], createElement:element };
  vm.runInNewContext(fs.readFileSync(__dirname+'/app.js','utf8'), {
    document, fetch, Option:function(){}, Intl, URLSearchParams,
    AbortController, TextEncoder, setTimeout, clearTimeout,
  });
  return get;
}

test('the local example and swap work offline', () => {
  const el = load(() => assert.fail('Unexpected network request'));
  el('example').onclick();
  assert.match(el('target').value,/الجسر/);
  el('swap').onclick();
  assert.equal(el('from').value,'ar-SA');
  assert.match(el('target').value,/bridge/);
});

test('encodes punctuation and ignores stale responses', async () => {
  let finish;
  const el = load(url => {
    assert.equal(new URL(url).searchParams.get('q'),'Tea & coffee?');
    return new Promise(resolve => { finish = resolve; });
  });
  el('source').value = 'Tea & coffee?';
  const pending = el('go').onclick();
  el('clear').onclick();
  finish({ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'late'}})});
  await pending;
  assert.equal(el('target').value,'');
});

test('dictionary accepts missing phonetics and partial synonym lists', async () => {
  const el = load(async () => ({ok:true,json:async()=>[{
    word:'tiny',meanings:[{partOfSpeech:'adjective', definitions:[
      {definition:'Very small.',synonyms:['small','small']}]}],
  }]}));
  el('input').value = 'tiny';
  el('form').onsubmit({preventDefault(){}});
  await new Promise(resolve=>setImmediate(resolve));
  const texts = el('entry').children.map(node=>node.textContent);
  assert.equal(texts.filter(t=>t==='small').length,1);
  assert.ok(texts.includes('adjective · Very small.'));
});

test('translation reports a failed request', async () => {
  const el = load(async () => ({ok:false}));
  el('source').value = 'hello';
  await el('go').onclick();
  assert.match(el('notice').textContent,/unavailable/);
});
