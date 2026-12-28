const $=s=>document.querySelector(s),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),low=s=>s.trim().toLowerCase();
const day=t=>{const d=new Date(t);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const RULES={Familie:'mama|papa|mutter|vater|bruder|schwester|oma|opa|familie',Freunde:'freund|kumpel',Kunden:'kunde',Mitarbeiter:'mitarbeiter|kolleg',Unternehmen:'firma|gmbh|unternehmen',Projekte:'projekt',Geschäftsideen:'geschäftsidee|startup|idee',Finanzen:'€|euro|rechnung|geld|konto',Aufgaben:'todo|aufgabe|erledigen|muss ',Ziele:'ziel',Termine:'termin|meeting|uhr\\b',Reisen:'reise|urlaub|flug',Orte:'stadt|adresse|restaurant',Ereignisse:'geburtstag|party|hochzeit',Wissen:'gelernt|wissen',Personen:'herr |frau |getroffen',Sonstiges:'(?!)'};
let db,notes=[],meta,view='Start',edit=null,sel=null;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const st=(s,m='readonly')=>db.transaction(s,m).objectStore(s);
const saveMeta=()=>req(st('meta','readwrite').put(meta,'m'));
const put=n=>req(st('notes','readwrite').put(n));
async function load(){notes=(await req(st('notes').getAll())).sort((a,b)=>b.ts-a.ts)}
const threads=()=>[...new Set(notes.map(n=>n.thread))];
const color=c=>meta.cats[c]?.color||'#b8bfc6';
const tcol=t=>meta.colors[t]||color(notes.find(n=>n.thread===t)?.cats[0]);
function links(){const T=threads(),out=new Map(),add=(a,b)=>{if(a!==b)out.set([a,b].sort().join('\u0001'),[a,b])};
 notes.forEach(n=>T.forEach(t=>{if(t.length>2&&low(n.title+' '+n.content).includes(low(t)))add(n.thread,t)}));
 meta.links.forEach(([a,b])=>add(a,b));
 (meta.cut||[]).forEach(k=>out.delete(k));
 return[...out.values()].filter(([a,b])=>T.includes(a)&&T.includes(b))}
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
function findThread(title){const T=threads(),x=low(title);const same=T.find(t=>low(t)===x);if(same)return same;
 const near=T.find(t=>x.length>3&&(dist(low(t),x)<3||x.startsWith(low(t)+' ')));
 return near&&confirm(`Gehört das zum Datenstrang „${near}“?`)?near:title.trim()}
const card=n=>`<article style="border-color:${color(n.cats[0])}" data-id="${n.id}"><b>${esc(n.title)}</b><br>${esc(n.content)}<br><small>${new Date(n.ts).toLocaleString('de')} | ${esc(n.cats.join(', '))} ${esc(n.tags.map(t=>'#'+t).join(' '))}</small>
${n.files.map((f,i)=>`<a download="${esc(f.name)}" href="${URL.createObjectURL(f.blob)}">${/^image\/(png|jpe?g|gif|webp)/.test(f.type)?`<img alt="" src="${URL.createObjectURL(f.blob)}">`:''}${esc(f.name)}</a>`).join('')}
<div class="row"><button data-a="edit">Bearbeiten</button><button data-a="del">Löschen</button></div></article>`;
const list=a=>a.map(card).join('')||'<p><small>Noch keine Einträge.</small></p>';
const opts=(a,s)=>a.map(x=>`<option ${x===s?'selected':''}>${esc(x)}</option>`).join('');
const V={
Start(){const L=links();return`<h1>Second Brain</h1><p>${notes.length} Einträge, ${threads().length} Datenstränge, ${L.length} Verbindungen</p><p>${L.slice(-5).map(l=>esc(l.join(' ↔ '))).join('<br>')}</p>${list(notes.slice(0,5))}
<h1>Sicherung</h1><div class="row"><button data-a="exp">Backup exportieren</button><button data-a="wipe">Alles löschen</button></div><p><small>Backup importieren</small><input type="file" id="imp" accept=".json"></p>`},
Neu(){const n=edit||JSON.parse(localStorage.draft||'{}');return`<h1>${edit?'Eintrag bearbeiten':'Neuer Eintrag'}</h1><input id="t" list="tl" placeholder="Titel (Person, Projekt, Thema)" value="${esc(n.title)}"><datalist id="tl">${opts(threads())}</datalist><textarea id="c" rows="5" placeholder="Was willst du dir merken?">${esc(n.content)}</textarea>
<select id="k"><option value="">Kategorie automatisch</option>${opts(Object.keys(meta.cats),edit?.cats[0])}</select><input type="datetime-local" id="d" value="${edit?day(edit.ts)+'T'+new Date(edit.ts).toTimeString().slice(0,5):''}"><input type="file" id="f" multiple>
${(edit?.files||[]).map((f,i)=>`<label><input type="checkbox" class="rm" value="${i}"> ${esc(f.name)} entfernen</label><br>`).join('')}<button class="p" data-a="save">Speichern</button>`},
Brain(){return`<div class="row"><input id="bq" placeholder="Im Gehirn suchen"><select id="bk"><option value="">Alle Kategorien</option>${opts(Object.keys(meta.cats))}</select><small>seit</small><input type="date" id="bd"></div><svg id="g"></svg><div id="info"><small>Knoten antippen. Zwei Finger zoomen.</small></div>`},
Suche(){return`<input id="q" placeholder="Wort, Person, Kategorie, Dateiname"><div class="row"><small>von</small><input type="date" id="a"><small>bis</small><input type="date" id="b"></div><div id="r">${list(notes)}</div>`},
Zeit(){return`<div class="row"><select id="m">${opts(['Tag','Woche','Monat','Jahr'],'Monat')}</select><input type="date" id="z" value="${day(Date.now())}"><select id="zk"><option value="">Alle Kategorien</option>${opts(Object.keys(meta.cats))}</select></div><div id="r"></div>`},
Stränge(){return`<h1>Kategorien</h1>${Object.entries(meta.cats).map(([k,c])=>`<article style="border-color:${c.color}"><div class="row">${esc(c.icon)} <b>${esc(k)}</b><input type="color" data-col="${esc(k)}" value="${c.color}"><button data-a="cat" data-k="${esc(k)}">Bearbeiten</button></div><small>${esc(c.desc)} ${notes.filter(n=>n.cats.includes(k)).length} Einträge</small></article>`).join('')}<button class="p" data-a="cat">Kategorie anlegen</button>`}};
function render(){$('#v').innerHTML=V[view]();$('#n').innerHTML=Object.keys(V).map(k=>`<button data-v="${k}" class="${k===view?'on':''}">${k}</button>`).join('');if(view==='Zeit')timeline();if(view==='Brain')graph()}
function timeline(){const m=$('#m').value,d=new Date($('#z').value||Date.now()),k=$('#zk').value;
 const week=t=>{const x=new Date(t);x.setHours(12);x.setDate(x.getDate()-(x.getDay()+6)%7);return day(x)};
 const hit=notes.filter(n=>(!k||n.cats.includes(k))&&(m==='Tag'?day(n.ts)===day(d):m==='Woche'?week(n.ts)===week(d):day(n.ts).startsWith(day(d).slice(0,m==='Jahr'?4:7))));
 const c={};hit.forEach(n=>c[day(n.ts)]=(c[day(n.ts)]||0)+1);
 $('#r').innerHTML=`<p>${Object.entries(c).map(([t,x])=>`<button data-day="${t}">${t.slice(8)}.${t.slice(5,7)}. (${x})</button>`).join(' ')}</p>`+list(hit)}
function graph(){const s=$('#g'),q=low($('#bq').value),k=$('#bk').value,since=$('#bd').value;
 const vis=notes.filter(n=>(!k||n.cats.includes(k))&&(!since||day(n.ts)>=since)&&low(n.thread+n.content).includes(q));
 const N=new Map();vis.forEach(n=>{N.set(n.thread,{id:n.thread,col:tcol(n.thread)});n.cats.forEach(c=>N.set('§'+c,{id:'§'+c,col:color(c),cat:1}))});
 const E=links().filter(([a,b])=>N.has(a)&&N.has(b));vis.forEach(n=>n.cats.forEach(c=>E.push([n.thread,'§'+c])));
 const P=[...N.values()];P.forEach((p,i)=>{const r=30+i*9;p.x=r*Math.cos(i*2.4);p.y=r*Math.sin(i*2.4)});
 for(let it=0;it<(P.length>200?40:150);it++){for(const a of P)for(const b of P)if(a!==b){const dx=a.x-b.x,dy=a.y-b.y,f=900/(dx*dx+dy*dy+9);a.x+=dx*f*.2;a.y+=dy*f*.2}
  for(const[i,j]of E){const a=N.get(i),b=N.get(j),dx=(b.x-a.x)*.02,dy=(b.y-a.y)*.02;a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy}
  P.forEach(p=>{p.x*=.99;p.y*=.99})}
 let box=[-200,-250,400,500];const view_=()=>s.setAttribute('viewBox',box.join(' '));view_();
 s.innerHTML=E.map(([a,b])=>`<line x1="${N.get(a).x}" y1="${N.get(a).y}" x2="${N.get(b).x}" y2="${N.get(b).y}" stroke="#4a525a"/>`).join('')+P.map(p=>`<g data-node="${esc(p.id)}"><circle cx="${p.x}" cy="${p.y}" r="${p.cat?7:12}" fill="${p.col}"/><text x="${p.x}" y="${p.y+24}" fill="#fff" font-size="11" text-anchor="middle">${esc(p.id.replace('§',''))}</text></g>`).join('');
 const f=new Map();s.onpointerdown=e=>f.set(e.pointerId,e);s.onpointerup=s.onpointercancel=s.onpointerleave=e=>f.delete(e.pointerId);
 s.onpointermove=e=>{const o=f.get(e.pointerId);if(!o)return;const u=box[2]/s.clientWidth;
  if(f.size===1){box[0]-=(e.clientX-o.clientX)*u;box[1]-=(e.clientY-o.clientY)*u}
  else{const p=[...f.values()].find(x=>x.pointerId!==e.pointerId),h=x=>Math.hypot(x.clientX-p.clientX,x.clientY-p.clientY),z=h(o)/(h(e)||1);box=[box[0]+box[2]*(1-z)/2,box[1]+box[3]*(1-z)/2,box[2]*z,box[3]*z]}
  f.set(e.pointerId,e);view_()}}
function info(id){const c=id[0]==='§';sel=id;const a=notes.filter(n=>c?n.cats.includes(id.slice(1)):n.thread===id);
 $('#info').innerHTML=(c?'':`<div class="row"><b>${esc(id)}</b><input type="color" id="nc" value="${tcol(id)}"><select id="lk"><option value="">Verbinden / trennen mit …</option>${opts(threads().filter(t=>t!==id))}</select></div><small>Verbunden: ${esc(links().filter(l=>l.includes(id)).map(l=>l.find(x=>x!==id)).join(', ')||'keine')}</small>`)+list(a)}
async function save(){const title=$('#t').value.trim(),content=$('#c').value.trim();if(!title)return alert('Bitte einen Titel eingeben.');
 const thread=edit&&edit.title===title?edit.thread:findThread(title);
 if(!edit&&notes.some(n=>n.thread===thread&&low(n.content)===low(content))&&!confirm('Das steht schon genau so drin. Trotzdem speichern?'))return;
 const text=low(title+' '+content);let cats=$('#k').value?[$('#k').value]:Object.keys(meta.cats).filter(c=>new RegExp(RULES[c]||c.toLowerCase().replace(/[^a-zäöüß0-9 ]/g,'')||'(?!)').test(text));
 if(!cats.length)cats=notes.find(n=>n.thread===thread)?.cats||['Sonstiges'];
 const gone=[...document.querySelectorAll('.rm:checked')].map(x=>+x.value);
 const files=[...(edit?.files||[]).filter((_,i)=>!gone.includes(i)),...[...$('#f').files].map(f=>({name:f.name,type:f.type,blob:f}))];
 const tags=[...new Set(content.match(/[A-ZÄÖÜ][a-zäöüß]{3,}/g)||[])].slice(0,5);
 try{await put({id:edit?.id||uid(),title,thread,content,cats,tags,files,ts:$('#d').value?+new Date($('#d').value):Date.now(),updated:Date.now()})}catch(e){return alert('Speichern fehlgeschlagen: '+e.message)}
 edit=null;localStorage.removeItem('draft');await load();view='Start';render()}
const b64=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)});
async function exp(){const out=await Promise.all(notes.map(async n=>({...n,files:await Promise.all(n.files.map(async f=>({name:f.name,type:f.type,data:await b64(f.blob)})))})));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({meta,notes:out})]));a.download=`brain-${day(Date.now())}.json`;a.click()}
async function imp(file){try{const j=JSON.parse(await file.text());
 for(const n of j.notes){n.files=await Promise.all(n.files.map(async f=>({name:f.name,type:f.type,blob:await(await fetch(f.data)).blob()})));await put(n)}
 Object.assign(meta.cats,j.meta.cats);Object.assign(meta.colors,j.meta.colors);meta.links.push(...j.meta.links);await saveMeta();await load();render();alert('Backup importiert.')}catch(e){alert('Import fehlgeschlagen: '+e.message)}}
async function cat(old){const name=prompt('Name (leer lassen = löschen)',old||'');if(name===null||(old==='Sonstiges'&&name!==old))return;
 const c=meta.cats[old]||{color:'#39ff6a'};
 if(name){c.desc=prompt('Beschreibung',c.desc||'')||'';c.icon=prompt('Symbol (Emoji)',c.icon||'●')||'●'}else if(!old||!confirm('Kategorie löschen?'))return;
 if(old&&name!==old){delete meta.cats[old];for(const n of notes.filter(n=>n.cats.includes(old))){n.cats=n.cats.map(x=>x===old?name:x).filter(Boolean);if(!n.cats.length)n.cats=['Sonstiges'];await put(n)}}
 if(name)meta.cats[name]=c;await saveMeta();render()}
document.onclick=async e=>{const b=e.target.closest('[data-v],[data-a],[data-node],[data-day]');if(!b)return;const d=b.dataset,id=b.closest('[data-id]')?.dataset.id;
 if(d.v){view=d.v;edit=null;render()}else if(d.node)info(d.node);else if(d.day){$('#m').value='Tag';$('#z').value=d.day;timeline()}
 else if(d.a==='save')save();else if(d.a==='exp')exp();else if(d.a==='cat')cat(d.k);
 else if(d.a==='edit'){edit=notes.find(n=>n.id===id);view='Neu';render()}
 else if(d.a==='del'&&confirm('Eintrag löschen?')){await req(st('notes','readwrite').delete(id));await load();render()}
 else if(d.a==='wipe'&&confirm('Wirklich ALLE Daten unwiderruflich löschen?')){await req(st('notes','readwrite').clear());await req(st('meta','readwrite').clear());localStorage.removeItem('draft');location.reload()}};
document.oninput=e=>{const i=e.target.id;
 if((i==='t'||i==='c')&&!edit)localStorage.draft=JSON.stringify({title:$('#t').value,content:$('#c').value});
 if(['q','a','b'].includes(i)){const q=low($('#q').value),a=$('#a').value,z=$('#b').value;
  const match=notes.filter(n=>low([n.title,n.thread,n.content,...n.cats,...n.tags,...n.files.map(f=>f.name),new Date(n.ts).toLocaleDateString('de')].join(' ')).includes(q)&&(!a||day(n.ts)>=a)&&(!z||day(n.ts)<=z));
  $('#r').innerHTML=`<p><small>${match.length} Treffer. Datenstränge: ${esc([...new Set(match.map(n=>n.thread))].join(', '))}</small></p>`+list(match)}
 if(['m','z','zk'].includes(i))timeline();if(['bq','bk','bd'].includes(i))graph()};
document.onchange=async e=>{const t=e.target;
 if(t.id==='imp')imp(t.files[0]);
 if(t.dataset.col){meta.cats[t.dataset.col].color=t.value;await saveMeta();render()}
 if(t.id==='nc'){meta.colors[sel]=t.value;await saveMeta();graph()}
 if(t.id==='lk'&&t.value){const key=[sel,t.value].sort().join('\u0001');meta.cut=meta.cut||[];
  if(links().some(l=>[...l].sort().join('\u0001')===key)){meta.cut.push(key);meta.links=meta.links.filter(l=>[...l].sort().join('\u0001')!==key)}else{meta.cut=meta.cut.filter(k=>k!==key);meta.links.push([sel,t.value])}
  await saveMeta();graph();info(sel)}};
(async()=>{const o=indexedDB.open('brain',1);o.onupgradeneeded=()=>{o.result.createObjectStore('notes',{keyPath:'id'});o.result.createObjectStore('meta')};db=await req(o);
 meta=await req(st('meta').get('m'))||{colors:{},links:[],cats:Object.fromEntries(Object.keys(RULES).map((k,i)=>[k,{color:`#${['ff7aa2','39ff6a','4dd2ff','ffc14d','b18cff','ff6b5e'][i%6]}`,icon:'●',desc:''}]))};
 await load();render();navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js')})();
