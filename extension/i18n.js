/* Offline interface copy only. Page content, source code, inputs and public card identities stay original. */
(function(root,factory){const api=factory(root.PageCheckLocalePacks||(typeof module==='object'&&module.exports?require('./locale-packs.js'):{}));if(typeof module==='object'&&module.exports)module.exports=api;else root.PageCheckI18n=api;})(globalThis,function(packs){
'use strict';
const supported=['en','zh-CN','zh-TW','es','pt-BR','fr','de','ja','ko','it'];
const names=[['auto','Browser default'],['en','English'],['zh-CN','简体中文'],['zh-TW','繁體中文'],['es','Español'],['pt-BR','Português (Brasil)'],['fr','Français'],['de','Deutsch'],['ja','日本語'],['ko','한국어'],['it','Italiano']];
function match(value){const s=String(value||'').replace(/_/g,'-').toLowerCase();if(/^zh-(?:hant|tw|hk|mo)(?:-|$)/.test(s))return 'zh-TW';if(/^zh(?:-|$)/.test(s))return 'zh-CN';if(/^pt(?:-|$)/.test(s))return 'pt-BR';const b=s.split('-')[0];return supported.includes(b)?b:'en';}
function resolve(value='auto',browser){if(value!=='auto')return supported.includes(value)?value:match(value);let ui=browser;try{ui??=globalThis.chrome?.i18n?.getUILanguage?.();}catch{}return match(ui||globalThis.navigator?.language||'en');}
let locale='en';
function text(value,language=locale){const source=String(value??'');const pack=packs[language];return language==='en'||!pack||!Object.hasOwn(pack,source)?source:pack[source];}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const templates=Object.keys(packs['zh-CN']||{}).filter(k=>/\{p\d+\}/.test(k)&&(k.replace(/\{p\d+\}/g,'').replace(/[^A-Za-z]/g,'').length>=8||['About {p0}','Founder: {p0}','Auto · {p0}'].includes(k))).map(key=>{const parts=key.split(/(\{p\d+\})/),slots=[];return {key,slots,pattern:new RegExp('^'+parts.map(p=>/^\{p\d+\}$/.test(p)?(slots.push(p),'(.+?)'):escape(p)).join('')+'$')};});
function translate(source,language=locale){const direct=text(source,language);if(direct!==source||language==='en')return direct;for(const item of templates){const match=item.pattern.exec(source);if(match){let result=text(item.key,language);for(let i=0;i<item.slots.length;i++)result=result.split(item.slots[i]).join(['About {p0}','Auto · {p0}'].includes(item.key)?text(match[i+1],language):match[i+1]);return result;}}return source;}
function attach(doc){
 const originals=new WeakMap(),attributes=new WeakMap();let raw=new Set(),scheduled=false;
 const skip=node=>{const p=node.nodeType===1?node:node.parentElement;return !p||p.closest('script,style,pre,code,input,textarea,[translate="no"],#brand,.spotlight-label,.identity b,.avatar,.spotlight-description,.social-preview-image');};
 const protect=value=>{raw=new Set();const seen=new WeakSet();function collect(v){if(typeof v==='string'){raw.add(v.trim());}else if(v&&typeof v==='object'&&!seen.has(v)){seen.add(v);for(const child of Object.values(v))collect(child);}}collect(value);};
 function node(n){if(skip(n))return;if(n.nodeType===3){const old=originals.get(n),current=n.nodeValue;const source=old&&old.last===current?old.source:current;if(!source.trim()||raw.has(source.trim()))return;const trim=source.trim(),translated=translate(trim);const next=source.slice(0,source.indexOf(trim))+translated+source.slice(source.indexOf(trim)+trim.length);originals.set(n,{source,last:next});if(current!==next)n.nodeValue=next;}else if(n.nodeType===1){let record=attributes.get(n);if(!record){record={};attributes.set(n,record);}for(const attr of ['title','aria-label','placeholder']){const current=n.getAttribute(attr);if(!current||raw.has(current.trim()))continue;const old=record[attr],source=old&&old.last===current?old.source:current,next=translate(source);record[attr]={source,last:next};if(current!==next)n.setAttribute(attr,next);}}}
 function apply(){scheduled=false;node(doc.documentElement);const walk=doc.createTreeWalker(doc.body,5);let n;while(n=walk.nextNode())node(n);}
 function queue(){if(!scheduled){scheduled=true;queueMicrotask(apply);}}
 const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'||r.type==='characterData'&&(originals.get(r.target)?.last!==r.target.nodeValue)||r.type==='attributes'&&attributes.get(r.target)?.[r.attributeName]?.last!==r.target.getAttribute(r.attributeName)))queue();});
 observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']});
 function set(value){locale=resolve(value);doc.documentElement.lang=locale;apply();}
 return {set,protect,apply,stop:()=>observer.disconnect()};
}
return {supported,languageOptions:()=>names.map(row=>[...row]),resolve,match,text,translate,attach,setLanguage(value){locale=resolve(value);return locale;},get language(){return locale;},packs};
});
