// Fișa de evaluare. Se deschide din creioanele programului: #k=cheia&e=magazin|personal&m=magazin&n=nume&f=post.
const DB="https://monoyxrivnsbmvrcyray.supabase.co/rest/v1/rpc/",ANON="sb_publishable_WmDkw0ws6VYKgNX2D2PEQA_EKR5fZ0a";
const Q=new URLSearchParams(location.hash.slice(1));
let cheie=Q.get("k");
try{cheie=cheie||localStorage.getItem("program-cheie")}catch(e){}

const MESAJ={link_gresit:"Linkul nu mai este valabil. Deschide programul din linkul primit și apasă din nou pe creion.",alt_magazin:"Acest magazin nu este în lista ta.",date_gresite:"Fișa are date greșite sau texte prea lungi. Verifică data și numele."};
async function rpc(fn,body){
  let r,o;
  try{r=await fetch(DB+fn,{method:"POST",headers:{apikey:ANON,"Content-Type":"application/json"},body:JSON.stringify({k:cheie,...body}),signal:AbortSignal.timeout(15000)});o=await r.json()}
  catch(e){throw new Error("Nu există conexiune. Verifică internetul și încearcă din nou.")}
  if(!r.ok)throw new Error(MESAJ[o?.message]||"Serverul nu a răspuns bine. Încearcă din nou.");
  return o;
}

// ---- Elemente de pagină ----
function h(tag,p,...kids){
  const [t,...c]=tag.split("."),e=document.createElement(t);if(c.length)e.className=c.join(" ");
  for(const k in p||{}){const v=p[k];if(k==="css")for(const s in v){if(v[s]!=null)e.style.setProperty(s,v[s])}else if(k in e)e[k]=v;else e.setAttribute(k,v)}
  e.append(...kids.flat(9).filter(x=>x!=null&&x!==false));return e;
}
const svg=(cls,box,inner)=>{const d=document.createElement("div");d.innerHTML=`<svg class="${cls}" viewBox="${box}" aria-hidden="true">${inner}</svg>`;return d.firstChild};
const ICO={shop:'<path d="M3 9l1-5h16l1 5M3 9v11h18V9M9 21v-8h6v8"/>',om:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',plus:'<path d="M12 5v14M5 12h14"/>',graf:'<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>',ok:'<path d="M20 6 9 17l-5-5"/>',next:'<path d="m9 18 6-6-6-6"/>'};
const ico=n=>svg("ico","0 0 24 24",ICO[n]);
const leaf='<path d="M0 0c-19 1-30 10-30 28 19 1 30-9 30-28zM0 0c19 1 30 10 30 28-19 1-30-9-30-28z" transform="translate(140 ';
const logo=()=>svg("logo","0 0 280 280",'<circle cx="140" cy="140" r="140" fill="#ffd821"/><g fill="#50535a"><path d="M140 24c-17 17-17 31 0 47 17-16 17-30 0-47z"/>'+[78,113,148].map(y=>leaf+y+')"/>').join("")+'<path d="M17 206c36-22 74-18 153-15-6 14-32 15-55 17-28 3-34 14-12 14 58 0 80-30 128-35-30 50-62 70-105 70H66C45 243 28 226 17 206z"/></g>');

const root=document.getElementById("root");let pas=0;
// Arată un ecran; dacă ecranul are nevoie de date, arată întâi "Se încarcă".
async function go(ecran,...a){
  const eu=++pas;let e=ecran(...a);
  if(e instanceof Promise){
    root.replaceChildren(h("p.note",null,"Se încarcă…"));
    try{e=await e}catch(x){e=h("main",null,h("div.err",{role:"alert"},x.message),h("button.big",{onclick:()=>go(ecran,...a)},"Încearcă din nou"),h("button.big.sec2",{onclick:()=>go(meniu)},"Meniu"))}
  }
  if(eu===pas){root.replaceChildren(...[e].flat());scrollTo(0,0)}
}
const antet=(t,sub,inapoi,text,dreapta)=>h("header",null,h("button.nav",{onclick:inapoi,css:{"justify-self":"start"}},text||"Înapoi"),h("div",null,h("b",null,t),h("small",null,sub)),dreapta||h("span"));

// ---- Date ----
let LOC={},MAG=[];
const numeMag=m=>"Magazinul "+m+(LOC[m]?" "+LOC[m]:"");
async function fise(tip){const o=await rpc("program_evaluari",{t:tip});LOC=o.loc;MAG=o.magazine.sort((a,b)=>a-b);return o.fise}
const pad=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),ro=s=>s.split("-").reverse().join(".");
// Săptămâna începe lunea, ca în program.
function saptamana(s){const d=new Date(s+"T12:00Z");d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const y=d.getUTCFullYear();return y+"-W"+pad(Math.ceil(((d-Date.UTC(y,0,1))/864e5+.5)/7))}
const plural=(n,a,b)=>n+" "+(n===1?a:b);

const ROSU="#b91c1c",PORT="#b45309",VERDE="#166534",GRI="#50535a";
const URG=[["urgent","Urgent",ROSU],["atentie","Atenție",PORT],["ok","OK",VERDE]],urg=v=>URG.find(x=>x[0]===v)||URG[2];
const NOTA=[["S","Slab"],["B","Bun"],["FB","Foarte bun"]],ATIT=[["S","Nesatisfăcător"],["B","Satisfăcător"],["FB","Exemplar"]];
const STOC=[["prea_putin","Insuficient",ROSU],["bine","Optim",VERDE],["prea_mult","Excedentar",PORT]],RETUR=[["putin","Prea puțin",PORT],["optim","Optim",VERDE],["mare","Mare",ROSU]];
const DANU=[[true,"DA",VERDE],[false,"NU",ROSU]],POST=[["Patisera","Patiseră"],["Vanzatoare","Vânzătoare"],["Sefa de tura","Șefă de tură"]];
// Fiecare rând: [câmp, întrebare, răspunsuri sau "text"/"nume", puncte]. Punctele sunt un maxim pentru răspunsul bun sau puncte pe fiecare răspuns.
const FISA=[
  ["1. Curățenie","urgenta_curatenie",[
    ["Exterior",["curatenie_exterior","Evaluare generală exterior",NOTA,{FB:12,B:8}],["obs_exterior","Observații exterior","text"]],
    ["Interior - Sală",["pardosea","Pardoseală curată",DANU,5],["mese","Mese igienizate",DANU,5],["scaune","Scaune aranjate",DANU,4],["obs_interior","Observații interior","text"]],
    ["Toaletă",["baie_toaleta","Igienă vas",DANU,3],["baie_chiuveta","Chiuvetă și oglindă",DANU,3],["baie_podea","Podea",DANU,3]],
    ["Vestiar angajați",["vestiar_curatenie","Ordine și curățenie",DANU,5],["vestiar_obs","Observații vestiar","text"]],
    ["Dulap igienizare",["dulap_organizare","Organizare produse chimice",DANU,5],["dulap_obs","Observații dulap","text"]],
    ["Bucătărie",["bucatarie_patisera","Nume patiseră","nume"],["bucatarie_pardosea","Curățenie pardoseală",DANU,5],["bucatarie_utilaje","Curățenie utilaje",DANU,5],["bucatarie_echipament","Echipament patiseră",DANU,5],["bucatarie_calitate_produse","Calitate produse coapte",NOTA,{FB:12,B:8}],["bucatarie_ingrediente","Calitate și cantitate ingrediente",STOC,{bine:5}]]]],
  ["2. Produse","urgenta_produse",[
    ["Raft pâine",["obs_raft_paine","Observații raft pâine","text"]],
    ["Vitrină produse",["obs_vitrina_produse","Observații vitrină produse","text"]],
    ["Stoc final de zi",["stoc_paine","Stoc pâine final de zi",STOC,{bine:5}],["stoc_patiserie","Stoc patiserie final de zi",STOC,{bine:5}]],
    ["Retur",["produse_retur","Cantitate retur",RETUR,{optim:5}],["obs_stoc_produse","Observații","text"]]]],
  ["3. Comportament personal","urgenta_comportament",[
    ["",["vanzatoare_echipament","Echipament complet și îngrijit",DANU,12],["vanzatoare_atitudine_rating","Atitudine față de clienți",ATIT,{FB:13,B:8}],["obs_comportament","Observații comportament","text"]]]]];
const INTREB=FISA.flatMap(s=>s[2].flatMap(g=>g.slice(1))),ZONE=FISA.map(s=>[s[1],s[0].slice(3)]);
// Scorul din 100 se calculează numai din întrebările la care s-a răspuns.
function scor(f){
  let t=0,max=0;
  for(const [c,,,p] of INTREB){const v=f[c];if(!p||v==null||v==="")continue;
    if(typeof p==="number"){max+=p;if(v===true)t+=p}else{max+=Math.max(...Object.values(p));t+=p[v]||0}}
  return max?Math.round(t/max*100):null;
}
const PUNCTE={FB:100,B:65,S:20},eticheta=(l,v)=>l.find(x=>x[0]===v)?.[1];
const TIP={
  magazin:{t:"Evaluare Magazin",val:scor,prag:80,unit:"%",un:"fișă",mai:"fișe",semn:"Reprezentant Magazin",
    nivel:v=>v>=80?["Bun",VERDE,"#f0fdf4"]:v>=55?["Mediu",PORT,"#fffbeb"]:["Critic",ROSU,"#fef2f2"]},
  personal:{t:"Evaluare Personal",val:f=>PUNCTE[f.evaluare_generala]??null,prag:65,unit:"",un:"evaluare",mai:"evaluări",semn:"Angajat Evaluat"}};

// ---- Meniuri ----
const optiune=(i,t,s,onclick)=>h("button.opt",{onclick},h("i",null,ico(i)),h("span",null,h("b",null,t),h("small",null,s)));
const meniu=()=>h("div.center",null,h("div.card",null,logo(),h("h1",null,"Fișă Magazin"),h("p",null,"Alegeți una din opțiunile de mai jos"),
  optiune("shop","Evaluare Magazin","Curățenie, produse, comportament",()=>go(optiuni,"magazin")),optiune("om","Evaluare Personal","Evaluare individuală angajat",()=>go(optiuni,"personal"))));
function optiuni(tip){
  window.filaActiva?.(tip);
  const mg=tip==="magazin",m=Number(Q.get("m")),despre=Q.get("e")!==tip?"":mg?m&&"Magazinul "+m:Q.get("n");
  return h("div.center",null,h("div.card",null,h("button.nav",{onclick:()=>go(meniu)},"← Meniu"),h("h1",null,TIP[tip].t),h("p",null,(despre?despre+" · ":"")+"Ce doriți să faceți?"),
    optiune("plus","Evaluare nouă","Completează o fișă de "+tip,()=>go(formular,tip)),
    optiune("graf",mg?"Scoruri magazine":"Vizualizare evaluări",mg?"Evaluările salvate și scorurile":"Evaluările salvate",()=>go(lista,tip)),
    optiune("graf","Raport general","Grafice și statistici pe "+(mg?"magazine":"personal"),()=>go(raport,tip))));
}

// ---- Formulare ----
const ciorna={};let folosit=false;
// O fișă începută și nesalvată se păstrează dacă treci la program și revii la același magazin sau la aceeași fată.
const locCiorna="fisa-ciorna:"+[Q.get("e"),Q.get("m"),Q.get("n")].join("|");
try{Object.assign(ciorna,JSON.parse(sessionStorage.getItem(locCiorna)))}catch(e){}
addEventListener("pagehide",()=>{try{const l=Object.fromEntries(Object.entries(ciorna).filter(([,f])=>f.atinsa));if(Object.keys(l).length)sessionStorage.setItem(locCiorna,JSON.stringify(l));else sessionStorage.removeItem(locCiorna)}catch(e){}});
// Fișa nouă pornește cu magazinul și fata de la creionul apăsat, o singură dată.
function goala(tip){
  const d=new Date(),f={data:iso(d),ora:pad(d.getHours())+":"+pad(d.getMinutes()),m:""},eu=Q.get("e")===tip&&!folosit;
  if(eu)f.m=Q.get("m")||"";
  if(tip==="magazin")return {...f,sef_tura:"",urgenta_curatenie:"ok",urgenta_produse:"ok",urgenta_comportament:"ok"};
  return {...f,nume:eu&&Q.get("n")||"",functie:eu&&{v:"Vanzatoare",b:"Patisera"}[Q.get("f")]||"",evaluare_generala:"",descriere:"",atentionare:"ok"};
}
function alege(lista,f,camp,nume,gata){
  const b=lista.map(([v,t,c])=>h("button",{type:"button",css:c?{"--c":c,"--t":"#fff"}:{},onclick:()=>{f[camp]=v;f.atinsa=true;arata();gata?.()}},t));
  const arata=()=>b.forEach((x,i)=>x.setAttribute("aria-pressed",f[camp]===lista[i][0]));arata();
  return h("div.ch",{role:"group","aria-label":nume},b);
}
const camp=(t,x)=>h("label.f",null,h("span",null,t),x);
const grup=(t,x)=>h("div.f",null,h("span",null,t),x);
const scrie=(f,c,p)=>h(p?.rows?"textarea":"input",{value:f[c]??"",maxLength:p?.rows?1500:80,...p,oninput:e=>{f[c]=e.target.value;f.atinsa=true}});
function sectiune(t,corp,f,u){
  const s=h("section.sec"),cul=()=>u&&s.style.setProperty("--s",urg(f[u])[2]);cul();
  s.append(h("div.urg",null,h("h2",null,t),u&&alege(URG,f,u,"Urgență "+t,cul)),h("div.body",null,corp));return s;
}
async function formular(tip){
  if(!MAG.length)await fise(null);
  const mg=tip==="magazin",f=ciorna[tip]=ciorna[tip]||goala(tip),inapoi=()=>go(optiuni,tip);
  if(!MAG.includes(Number(f.m)))f.m="";
  const sel=h("select",{required:true,onchange:e=>{f.m=e.target.value;f.atinsa=true}},h("option",{value:""},"— alege magazinul —"),MAG.map(m=>h("option",{value:m},numeMag(m))));sel.value=f.m;
  const cand=h("div.two",null,camp("Data",scrie(f,"data",{type:"date",required:true,min:"2020-01-01",max:"2099-12-31"})),camp("Ora",scrie(f,"ora",{type:"time",required:true})));
  const err=h("div.err",{role:"alert",hidden:true}),gata=h("button.big",{type:"submit"},"Finalizează evaluarea");
  const intreb=([c,t,r])=>r==="text"?camp(t,scrie(f,c,{rows:2,placeholder:"Detalii..."})):r==="nume"?camp(t,scrie(f,c,{placeholder:"Nume complet..."})):r===DANU?h("div.yn",null,h("span",null,t),alege(r,f,c,t)):grup(t,alege(r,f,c,t));
  const corp=mg?[sectiune("Informații generale",[camp("Magazin",sel),cand,camp("Șef tură",scrie(f,"sef_tura",{placeholder:"Nume complet...",required:true}))]),
      ...FISA.map(([t,u,g])=>sectiune(t,g.flatMap(([s,...q])=>[s&&h("h3",null,s),...q.map(intreb)]).filter(Boolean),f,u))]
    :[sectiune("Informații generale",[cand,camp("Nume angajat",scrie(f,"nume",{placeholder:"Nume complet...",required:true})),camp("Magazin",sel),grup("Funcție",alege(POST,f,"functie","Funcție"))]),
      sectiune("1. Evaluare generală",grup("Nota generală",alege(NOTA,f,"evaluare_generala","Nota generală"))),
      sectiune("2. Descriere situație sau comportament",camp("Observații",scrie(f,"descriere",{rows:4,placeholder:"Descrieți situația sau comportamentul observat..."}))),
      sectiune("3. Atenționare",h("div.urg",null,alege(URG,f,"atentionare","Atenționare")))];
  const form=h("form",{css:{display:"contents"},onsubmit:async e=>{
    e.preventDefault();if(gata.disabled)return;
    const spune=t=>{err.textContent=t;err.hidden=!t};
    if(!mg&&!f.nume.trim())return spune("Scrie numele angajatului.");
    if(!mg&&!f.functie)return spune("Alege funcția.");
    if(!mg&&!f.evaluare_generala)return spune("Alege nota generală.");
    if(mg&&scor(f)==null)return spune("Răspunde la cel puțin o întrebare.");
    spune("");gata.disabled=true;gata.textContent="Se înregistrează…";
    const {m,nume,atinsa,...date}=f,ev={...date,m:Number(m),nume:(nume||"").trim(),sapt:saptamana(f.data)};
    try{const r=await rpc("program_evalueaza",{t:tip,mag:ev.m,fata:ev.nume,s:ev.sapt,f:date});delete ciorna[tip];if(Q.get("e")===tip)folosit=true;go(salvat,tip,ev,r.inlocuit)}
    catch(x){spune(x.message);gata.disabled=false;gata.textContent="Finalizează evaluarea"}
  }},corp,err,gata);
  return [antet(mg?"Fișa de Evaluare":"Evaluare Personal",mg?"Magazin":"Formular evaluare",inapoi,"Meniu",h("button.nav.r",{onclick:()=>go(lista,tip)},mg?"Scoruri":"Evaluări")),h("main",null,form)];
}
const salvat=(tip,ev,inlocuit)=>[antet(TIP[tip].t,numeMag(ev.m),()=>go(optiuni,tip),"Meniu"),h("main",null,h("div.ok",{role:"status"},ico("ok"),h("h2",null,"Fișă înregistrată"),
  h("p",null,"Evaluarea a fost salvată cu succes."+(inlocuit?" A înlocuit fișa făcută deja în aceeași săptămână.":"")),
  butonPdf(()=>pdfFisa(tip,ev)),h("button.big",{onclick:()=>go(lista,tip)},tip==="magazin"?"Vizualizare scoruri":"Vizualizare personal"),h("button.big.sec2",{onclick:()=>go(formular,tip)},"Evaluare nouă")))];

// ---- Evaluări salvate ----
const media=l=>l.length?Math.round(l.reduce((a,b)=>a+b,0)/l.length*10)/10:null;
const fel=(tip,f)=>tip==="magazin"?f.m:f.nume.toLocaleLowerCase("ro");
const titlu=(tip,f)=>tip==="magazin"?numeMag(f.m):f.nume;
function insigna(tip,v,atent){
  if(tip==="personal"){const u=urg(atent);return h("span.badge",{css:{"--c":u[2],"--b":u[2]+"14"}},u[1])}
  if(v==null)return h("span.badge",{css:{"--b":"#f5f3f0"}},"-");
  const n=TIP.magazin.nivel(v);return h("span.badge",{css:{"--c":n[1],"--b":n[2]}},h("strong",null,Math.round(v)),n[0]);
}
const rand=(ins,t,s,onclick,rau)=>h("button.row"+(rau?".bad":""),{onclick},ins,h("span",null,h("b",null,t),h("small",null,s)),ico("next"));
async function lista(tip){
  const T=TIP[tip],mg=tip==="magazin",gr=new Map();
  for(const f of await fise(tip)){const k=fel(tip,f);gr.has(k)?gr.get(k).push(f):gr.set(k,[f])}
  // Fișele vin de la server cu cea mai nouă prima, deci grupurile sunt deja în ordinea "Recente".
  const toate=[...gr.values()].map(l=>({l,t:titlu(tip,l[0]),v:media(l.map(T.val).filter(x=>x!=null)),rau:mg&&l.some(f=>ZONE.some(z=>f[z[0]]==="urgent"))}));
  const corp=h("div",{css:{display:"contents"}}),st={ord:"r",q:""};
  const arata=()=>{
    const q=st.q.trim().toLocaleLowerCase("ro"),l=toate.filter(g=>!q||g.t.toLocaleLowerCase("ro").includes(q)||g.l.some(f=>numeMag(f.m).toLocaleLowerCase("ro").includes(q)));
    if(st.ord==="s")l.sort((a,b)=>(b.v??-1)-(a.v??-1));if(st.ord==="n")l.sort((a,b)=>a.t.localeCompare(b.t,"ro",{numeric:true}));
    corp.replaceChildren(...l.map(g=>rand(insigna(tip,g.v,g.l[0].atentionare),g.t,plural(g.l.length,"evaluare","evaluări")+(mg?" · media "+(g.v??"-")+" / 100":" · "+numeMag(g.l[0].m)),()=>go(istoric,tip,g),g.rau)));
    if(!l.length)corp.append(h("p.note",null,toate.length?"Niciun rezultat pentru această căutare.":"Nu există evaluări."));
  };
  const cauta=h("input",{type:"search",placeholder:mg?"Caută magazin...":"Caută după nume sau magazin...",oninput:e=>{st.q=e.target.value;arata()}});cauta.setAttribute("aria-label","Caută");
  arata();
  return [antet(mg?"Scoruri Magazine":"Evaluări Personal",mg?plural(toate.length,"magazin","magazine"):plural(toate.length,"angajat","angajați"),()=>go(optiuni,tip)),
    h("main",null,mg&&file([["r","Recente"],["s","După scor"],["n","Alfabetic"]],st.ord,v=>{st.ord=v;arata()}),h("div.f",null,cauta),corp)];
}
function file(l,ales,schimba){
  const b=l.map(([v,t])=>h("button",{onclick:()=>{ales=v;arata();schimba(v)}},t)),arata=()=>b.forEach((x,i)=>x.setAttribute("aria-pressed",l[i][0]===ales));
  arata();return h("div.tabs",null,b);
}
const istoric=(tip,g)=>[antet(g.t,(tip==="magazin"?"media "+(g.v??"-")+" / 100 · ":"")+plural(g.l.length,"evaluare","evaluări"),()=>go(lista,tip)),
  h("main",null,g.l.map(f=>rand(insigna(tip,TIP[tip].val(f),f.atentionare),ro(f.data)+", ora "+f.ora,tip==="magazin"?f.sapt+" · "+f.sef_tura:numeMag(f.m)+" · "+(eticheta(POST,f.functie)||""),()=>go(detaliu,tip,f,()=>go(istoric,tip,g)))))];

// Aceeași descriere a fișei se folosește și pe ecran, și în PDF: [titlu, urgență, [[întrebare, răspuns, culoare, text lung]]].
function continut(tip,f){
  if(tip==="personal"){const u=urg(f.atentionare);return [["Performanță",null,[["Notă generală",eticheta(NOTA,f.evaluare_generala)],["Atenționare",u[1],u[2]]]],["Descriere situație sau comportament",null,[["Observații",f.descriere,null,true]]]].map(([t,u,r])=>[t,u,r.filter(x=>x[1])]).filter(s=>s[2].length)}
  return FISA.map(([t,u,g])=>[t.slice(3),f[u],g.flatMap(([s,...q])=>q.map(([c,i,r])=>{
    const v=f[c];if(v==null||v==="")return null;if(typeof r==="string")return [i,v,null,r==="text"];
    const x=r.find(y=>y[0]===v);return x&&[(r===DANU&&s?s+" · ":"")+i,x[1],x[2]];
  }).filter(Boolean))]);
}
function detaliu(tip,f,inapoi){
  const v=TIP[tip].val(f),mg=tip==="magazin";
  return [antet(titlu(tip,f),f.sapt+" · "+ro(f.data),inapoi),h("main",null,
    h("div.row",null,insigna(tip,v,f.atentionare),h("span",null,h("b",null,mg?"Scor "+(v??"-")+" din 100":numeMag(f.m)),h("small",null,(mg?"Șef tură: "+f.sef_tura:eticheta(POST,f.functie))+" · "+ro(f.data)+", ora "+f.ora))),
    butonPdf(()=>pdfFisa(tip,f)),
    continut(tip,f).map(([t,u,r])=>h("section.sec",{css:{"--s":u?urg(u)[2]:null}},h("div",null,h("h2",null,t),u&&u!=="ok"&&h("b",{css:{color:urg(u)[2]}},urg(u)[1])),
      h("div.body.tight",null,r.length?r.map(([i,x,c,lung])=>h("div.kv"+(lung?".long":""),null,h("span",null,i),h("b",{css:{color:c}},x))):h("small",null,"Fără răspunsuri.")))))];
}

// ---- Rapoarte ----
const PER=[["30","30 zile"],["90","3 luni"],["365","12 luni"],["tot","Tot"]];
const culoare=v=>v>=80?GRI:v>=55?PORT:ROSU;
// Bucățile raportului, folosite și pe ecran, și în PDF: {t, nota, bare:[{t,v,c,d,go}], max, unit, prag, nr} sau {t, nota, citate:[{x,s,t}]}.
function sinteza(tip,toate,per,m){
  const T=TIP[tip],mg=tip==="magazin",azi=new Date(),lim=n=>{const d=new Date(azi);d.setDate(d.getDate()-n);return iso(d)};
  const ale=toate.filter(f=>m==null||f.m===m),in_=l=>l.map(T.val).filter(v=>v!=null),n=Number(per);
  const l=per==="tot"?ale:ale.filter(f=>f.data>lim(n)),inainte=per==="tot"?[]:ale.filter(f=>f.data<=lim(n)&&f.data>lim(2*n));
  const med=media(in_(l)),ant=media(in_(inainte)),cat=x=>plural(x,T.un,T.mai);
  const pe=(cheie,nume)=>{const g=new Map();for(const f of l){if(T.val(f)==null)continue;const k=cheie(f);g.has(k)?g.get(k).push(f):g.set(k,[f])}
    return [...g].map(([k,x])=>({k,f:x[0],t:nume(x[0]),v:media(in_(x)),n:x.length,d:cat(x.length)}))};
  const mag=pe(f=>f.m,f=>numeMag(f.m)).sort((a,b)=>b.v-a.v),sapt=pe(f=>f.sapt,f=>f.sapt).sort((a,b)=>a.t<b.t?-1:1).slice(-12),b=[];
  const nota=x=>x.map(y=>({...y,d:y.d+(mg?" · "+T.nivel(y.v)[0]:"")}));
  let cifre;
  if(mg){
    const z=ZONE.map(([u,t])=>({t,v:l.filter(f=>f[u]==="urgent").length,c:ROSU,d:plural(l.filter(f=>f[u]==="atentie").length,"semnalare","semnalări")+" de tip atenție"})),tot=z.reduce((a,x)=>a+x.v,0);
    cifre=[[med??"-","scor din 100"],[l.length,l.length===1?"fișă":"fișe"],[tot,"probleme urgente"],[mag.filter(x=>x.v<55).length,"magazine sub 55%"]];if(m!=null)cifre.pop();
    b.push({t:"Probleme pe zone",nota:"semnalări urgente",bare:z,max:Math.max(1,...z.map(x=>x.v)),unit:""});
    const ur=l.filter(f=>ZONE.some(([u])=>f[u]==="urgent"));
    if(ur.length)b.push({t:"Fișe cu probleme urgente",nota:ur.length,citate:ur.slice(0,20).map(f=>({x:numeMag(f.m)+": "+ZONE.filter(([u])=>f[u]==="urgent").map(x=>x[1].toLowerCase()).join(", "),s:ro(f.data),c:ROSU}))});
    if(m!=null)b.push({t:"Fișele din perioadă",bare:l.map(f=>({t:ro(f.data)+" · "+f.sef_tura,v:T.val(f)??0})),max:100,unit:"%",prag:80});
  }else{
    const oam=pe(f=>f.nume.toLocaleLowerCase("ro"),f=>f.nume+" · "+(m==null?numeMag(f.m):eticheta(POST,f.functie))).sort((a,b)=>b.v-a.v),at=l.filter(f=>f.atentionare==="urgent");
    cifre=[[med??"-","indice din 100"],[l.length,l.length===1?"evaluare":"evaluări"],[oam.length,"angajați"],[at.length,"atenționări urgente"]];
    if(at.length)b.push({t:"Atenționări urgente",nota:at.length,citate:at.map(f=>({x:f.nume+(f.descriere?": "+f.descriere:""),s:numeMag(f.m)+" · "+ro(f.data),c:ROSU}))});
    b.push({t:"Distribuția calificativelor",nota:cat(l.length),max:100,unit:"%",bare:[...NOTA].reverse().map(([k,t],i)=>{const c=l.filter(f=>f.evaluare_generala===k).length;return {t,v:Math.round(c/(l.length||1)*100),c:[VERDE,PORT,ROSU][i],d:c+" din "+cat(l.length)}})});
    b.push({t:m==null?"Angajați evaluați":"Angajații acestui magazin",nota:oam.length,bare:oam,max:100,unit:"",prag:65});
  }
  if(m==null)b.splice(mg?1:b.length-1,0,{t:mg?"Clasament magazine":"Indicele pe magazine",nota:"apasă pentru detalii",bare:nota(mag).map(x=>({...x,go:x.k})),max:100,unit:T.unit,prag:T.prag,nr:true});
  if(sapt.length>1)b.push({t:"Evoluție pe săptămâni",bare:sapt,max:100,unit:T.unit,prag:T.prag});
  const obs=l.flatMap(f=>(mg?INTREB.filter(q=>q[2]==="text").map(q=>f[q[0]]):[f.descriere]).filter(x=>x&&x.trim().length>3).map(x=>({x:x.trim(),s:[mg?m==null&&numeMag(f.m):f.nume,ro(f.data)].filter(Boolean).join(" · ")})));
  if(obs.length)b.push({t:mg?"Observații din teren":"Observațiile evaluatorilor",nota:obs.length,citate:obs});
  return {n:l.length,med,trend:med!=null&&ant!=null?Math.round((med-ant)*10)/10:null,cifre,b,mag:mag.length};
}
const bara=(x,i,b,deschide)=>{const c=x.c||culoare(x.v/b.max*100);
  return h(x.go!=null?"button.bar":"div.bar",x.go!=null?{onclick:()=>deschide(x.go)}:null,h("span",null,(b.nr?i+1+". ":"")+x.t,h("strong",{css:{"--c":c}},x.v+b.unit)),
    h("i",{css:{"--c":c,"--w":Math.min(100,x.v/b.max*100)+"%","--p":b.prag?b.prag+"%":null}}),x.d&&h("small",null,x.d))};
async function raport(tip,m=null,per="90",date){
  const T=TIP[tip],toate=date||await fise(tip),s=sinteza(tip,toate,per,m),v=s.med;
  return [antet(m==null?"Raport":numeMag(m),T.t,()=>m==null?go(optiuni,tip):go(raport,tip,null,per,toate)),h("main",null,file(PER,per,p=>go(raport,tip,m,p,toate)),
    !s.n?h("p.note",null,"Nu există evaluări în perioada selectată."):[
      h("div.rep",null,h("div",null,h("h2",null,m!=null?"Scorul magazinului":tip==="magazin"?"Scorul rețelei":"Indicele de personal")),h("div.score",{css:{"--c":culoare(v??0)}},v??"-",h("small",null," / 100")),
        h("p",null,plural(s.n,T.un,T.mai)+(m==null?" · "+plural(s.mag,"magazin","magazine"):"")+(s.trend!=null?" · "+(s.trend>0?"+":"")+s.trend+" față de perioada anterioară":""))),
      s.b.map(b=>h("section.rep",null,h("div",null,h("h2",null,b.t),b.nota!=null&&h("small",null,b.nota)),
        b.bare?b.bare.map((x,i)=>bara(x,i,b,k=>go(raport,tip,k,per,toate))):b.citate.map(c=>h("blockquote",{css:{"border-color":c.c}},c.x,h("small",null,c.s))),
        b.bare&&b.prag&&h("small",null,"Linia punctată marchează pragul de "+b.prag+b.unit+"."))),
      butonPdf(()=>pdfRaport(tip,m,per,s))])];
}

// ---- PDF ----
const CDN="https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/";
const script=u=>new Promise((ok,no)=>{const e=h("script",{src:u,onload:ok,onerror:()=>{e.remove();no(new Error("script"))}});document.head.append(e)});
function butonPdf(fa){
  const b=h("button.big",{type:"button",onclick:async()=>{
    b.disabled=true;b.textContent="Se generează…";let t="Generează PDF";
    try{if(!window.pdfMake)await script(CDN+"pdfmake.min.js");if(!window.pdfMake.vfs)await script(CDN+"vfs_fonts.js");
      const [nume,def]=fa(),blob=await new Promise(ok=>window.pdfMake.createPdf(def).getBlob(ok)),a=h("a",{href:URL.createObjectURL(blob),download:nume.replace(/[^\p{L}\d.-]+/gu,"_")+".pdf"});
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
    catch(e){t="PDF-ul nu s-a făcut. Încearcă din nou"}
    b.disabled=false;b.textContent=t}},"Generează PDF");return b;
}
const LINIE={hLineWidth:()=>.5,vLineWidth:()=>.5,hLineColor:()=>"#9a9590",vLineColor:()=>"#9a9590"};
const foaie=(t,dr,content,semn)=>({info:{title:t},pageSize:"A4",pageMargins:[40,36,40,40],defaultStyle:{fontSize:9,color:"#222"},
  content:[{columns:[[{text:t.toUpperCase(),fontSize:14,bold:true},{text:"PANEMAR SRL · CONTROL INTERN",fontSize:8}],{width:"auto",stack:dr,alignment:"right",fontSize:9}]},
    {canvas:[{type:"line",x1:0,y1:4,x2:515,y2:4,lineWidth:1.2}],margin:[0,0,0,10]},...content,
    {unbreakable:true,margin:[0,45,0,0],columns:semn.map(x=>({stack:[{canvas:[{type:"line",x1:0,y1:0,x2:170,y2:0,lineWidth:.5}]},{text:x,bold:true,margin:[0,4,0,0]}],alignment:"center"}))}],
  footer:(p,n)=>({text:"Pagina "+p+" din "+n,alignment:"center",fontSize:8,color:"#777",margin:[0,12,0,0]})});
const cap=t=>({text:t.toUpperCase(),bold:true,fontSize:10,margin:[0,10,0,5],headlineLevel:1});
function pdfFisa(tip,f){
  const mg=tip==="magazin",t="Raport evaluare "+tip,tabel=r=>({table:{widths:[190,"*"],dontBreakRows:true,body:r.map(([a,b,c])=>[{text:a,bold:true,fillColor:"#f5f5f5"},{text:b||"-",color:c||"#222"}])},layout:LINIE});
  return [t+" "+titlu(tip,f)+" "+f.data,foaie(t,[{text:mg?"SCOR: "+(scor(f)??"-")+" / 100":"ATENȚIONARE: "+urg(f.atentionare)[1].toUpperCase(),bold:true},ro(f.data)+", ora "+f.ora],[
    cap("Date identificare"),tabel([...(mg?[["Șef tură",f.sef_tura]]:[["Nume angajat",f.nume],["Funcție",eticheta(POST,f.functie)]]),["Magazin",numeMag(f.m)],["Săptămâna",f.sapt]]),
    ...continut(tip,f).flatMap(([s,u,r])=>r.length||u?[cap(s),tabel([...(u?[["Urgență",urg(u)[1],urg(u)[2]]]:[]),...r])]:[])],["Semnătură Evaluator","Semnătură "+TIP[tip].semn])];
}
function pdfRaport(tip,m,per,s){
  const t="Raport evaluare "+(tip==="magazin"?"magazine":"personal")+(m==null?"":" "+numeMag(m));
  const bare=b=>b.bare.map((x,i)=>{const c=x.c||culoare(x.v/b.max*100),w=Math.max(3,515*Math.min(1,x.v/b.max));return {unbreakable:true,margin:[0,0,0,7],stack:[
    {columns:[(b.nr?i+1+". ":"")+x.t,{width:"auto",text:x.v+b.unit,bold:true,color:c}]},
    {canvas:[{type:"rect",x:0,y:2,w:515,h:8,r:4,color:"#eeebe6"},{type:"rect",x:0,y:2,w,h:8,r:Math.min(4,w/2),color:c},...(b.prag?[{type:"line",x1:515*b.prag/100,y1:0,x2:515*b.prag/100,y2:12,lineWidth:.7,lineColor:"#777"}]:[])]},
    ...(x.d?[{text:x.d,fontSize:7.5,color:"#777",margin:[0,3,0,0]}]:[])]}});
  const [prim,...rest]=s.b,bloc=b=>{const x=b.bare?bare(b):b.citate.map(c=>({margin:[0,0,0,6],stack:[c.x,{text:c.s,fontSize:7.5,color:"#777"}]}));return x.length?[{unbreakable:true,stack:[cap(b.t),x[0]]},...x.slice(1)]:[]};
  return [t+" "+iso(new Date()),foaie(t,[eticheta(PER,per),ro(iso(new Date()))],[{columns:s.cifre.map(([v,x])=>({alignment:"center",stack:[{text:String(v),fontSize:24,bold:true},{text:x,fontSize:8,color:"#666"}]})),margin:[0,4,0,8]},
    ...bloc(prim),...rest.flatMap(bloc)],["Întocmit","Aprobat"])];
}

addEventListener("hashchange",()=>location.reload());
if(!cheie)root.replaceChildren(h("main",null,h("div.err",null,MESAJ.link_gresit)));
else TIP[Q.get("e")]?go(optiuni,Q.get("e")):go(meniu);
