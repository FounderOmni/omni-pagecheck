const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const I=require('../extension/i18n.js');
test('ten website languages resolve browser regions and retain an English fallback',()=>{
 assert.equal(I.supported.length,10);assert.equal(I.languageOptions().length,11);
 for(const [tag,expected]of [['en-GB','en'],['zh-Hans-SG','zh-CN'],['zh-Hant-HK','zh-TW'],['zh_TW','zh-TW'],['pt-PT','pt-BR'],['pt-BR','pt-BR'],['es-MX','es'],['ko-KR','ko'],['it-IT','it'],['ar-SA','en']])assert.equal(I.resolve('auto',tag),expected);
 assert.equal(I.translate('About Language','ko'),'언어 정보');
 assert.equal(I.text('Favicon','zh-CN'),'网站图标');
 assert.equal(I.text('Domain Expiration','zh-CN'),'域名到期日期');
 assert.equal(I.text('No JSON-LD syntax errors observed','zh-CN'),'未发现 JSON-LD 语法错误');
 assert.equal(I.text('Retry DR','ko'),'DR 다시 조회');
 assert.equal(I.translate('Auto · Product','zh-CN'),'自动 · 产品页');
 assert.equal(I.translate('Founder: JackFOmni','zh-TW'),'創辦人：JackFOmni');
 assert.equal(I.resolve('ja','fr'),'ja');assert.equal(I.resolve('unknown','fr'),'en');
});
test('every bundled PageCheck locale preserves protected fields and the exact required Ahrefs credit',()=>{
 const fields=s=>[...s.matchAll(/\{(\w+)\}/g)].map(x=>x[1]).sort();
 for(const locale of I.supported.filter(v=>v!=='en')){
  const pack=I.packs[locale];assert.ok(pack&&Object.keys(pack).length>=800,locale);
  for(const [en,value]of Object.entries(pack)){assert.equal(typeof value,'string');assert.ok(value.trim(),locale+':'+en);assert.deepEqual(fields(value),fields(en),locale+':'+en);}
  assert.equal(I.text('Domain Rating by Ahrefs',locale),'Domain Rating by Ahrefs');
  for(const value of Object.values(pack))assert.ok(!value.includes('<unk>'),'Unknown model token must never ship');
  assert.equal(I.text('No snippet restriction observed',locale),'No snippet restriction observed');
  assert.notEqual(I.text('Overview',locale),'Overview');assert.notEqual(I.text('Language',locale),'Language');
 }
 for(const key of ['unrecognized source','__proto__','constructor','toString'])assert.equal(I.text(key,'ko'),key);
});
test('ten manifest locale catalogs name the same products without altering the permissions',()=>{
 const root=path.resolve(__dirname,'../extension');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
 assert.equal(manifest.default_locale,'en');assert.equal(manifest.name,'__MSG_extensionName__');
 const codes=fs.readdirSync(path.join(root,'_locales')).filter(v=>!v.startsWith('.')).sort();
 assert.deepEqual(codes,['de','en','es','fr','it','ja','ko','pt_BR','zh_CN','zh_TW']);
 for(const code of codes){const m=JSON.parse(fs.readFileSync(path.join(root,'_locales',code,'messages.json')));assert.equal(m.extensionName.message,'Omni PageCheck — SEO & GEO Audit');assert.ok(m.extensionDescription.message.length<=132);}
 assert.deepEqual(manifest.permissions,['activeTab','scripting','storage','sidePanel']);
});
