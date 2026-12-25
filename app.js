// Segmentele {n: nume, m: magazine} și localitățile vin din baza de date, ca să nu apară în codul public.
let SEG=[],LOC={};
const SLOTS=[["s1v",0,"Vânzare"],["s1b",0,"Bucătărie"],["s2v",1,"Vânzare"],["s2b",1,"Bucătărie"],["co",2,"Concediu de odihnă"],["cm",2,"Concediu medical"]];
const WORK=SLOTS.filter(x=>x[1]<2);
const key=n=>n.replace(/\s*\([^)]*\)/g,"").trim().toLocaleLowerCase("ro");
const SHIFT=["Schimbul 1 · 05:30–13:30","Schimbul 2 · 13:30–21:30"];
const shopName=m=>"Magazinul "+m+(LOC[m]?" "+LOC[m]:"");
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const pad=n=>String(n).padStart(2,"0");
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const shift=(s,n)=>{const d=new Date(s+"T12:00");d.setDate(d.getDate()+n);return iso(d)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const monday=s=>shift(s,-((new Date(s+"T12:00").getDay()+6)%7));
const ro=s=>s.split("-").reverse().join("."),week=s=>ro(s)+" – "+ro(shift(s,6));
const tab=uid(),cards={},chains={};
const RO="Codul nu mai este valabil. Scrie din nou codul pe care l-ai primit.";
// La întoarcerea din fișă programul se deschide unde a rămas: aceeași săptămână, același responsabil, același loc în pagină.
let loc=null;try{const x=JSON.parse(sessionStorage.getItem("program-loc"));if(x&&Date.now()-x.t<18e5)loc=x}catch(e){}
addEventListener("pagehide",()=>{try{sessionStorage.setItem("program-loc",JSON.stringify({d:date,s:seg,y:scrollY,t:Date.now()}))}catch(e){}});
let db=null,dl=null,date=loc?.d||monday(iso(new Date())),seg=loc?.s??-1,data={},ready=false,canWrite=true,unsub=null,timer=null,busy=false,taken={},admin=false,trim=[],others=[];

function status(t,err){if(t===RO)window.cereLink?.();$("status").textContent=t;$("status").className=err?"err":""}
// Creioanele deschid fișa de evaluare într-o filă nouă, cu magazinul și fata deja completate.
const pen=(what,label,m,extra)=>{const a=el("a","ed","✎"),k=new URLSearchParams(location.hash.slice(1)).get("k");a.href="fisa.html#"+new URLSearchParams({...(k?{k}:{}),e:what,m,...extra});a.target="_blank";a.rel="noopener noreferrer";a.title="Evaluare "+what;a.setAttribute("aria-label",label);return a};
const names=(m,k)=>Object.entries((data[m]||{})[k]||{}).filter(e=>typeof e[1]==="string"&&e[1]).sort((a,b)=>a[0]<b[0]?-1:1);

for(let m=1;m<=51;m++){
  const c=el("article","shop"),title=el("h3"),head=el("div","head");head.append(title,pen("magazin","Evaluare magazinul "+m,m));c.append(head);const lists={},add=el("button","add","+ Adaugă persoană");
  add.disabled=true;add.setAttribute("aria-label","Adaugă persoană la magazinul "+m);add.onclick=()=>openDlg({d:date,m,place:"0"});c.append(add);
  [0,1,2].forEach(s=>{
    const box=el("div",s<2?"shift "+(s?"b":"a"):""),cols=el("div",s<2?"cols":"leave");
    if(s<2)box.append(el("b",null,SHIFT[s]));box.append(cols);
    SLOTS.filter(x=>x[1]===s).forEach(([k,,label])=>{
      const col=el("div",s<2?"":k),ul=el("ul");col.append(el("div","lbl",label),ul);cols.append(col);lists[k]=ul;
    });
    c.append(box);
  });
  cards[m]={el:c,title,lists,add,seg:-1};
}

const ref=(d,m)=>db.doc("saptamani/"+d+"/magazine/m"+pad(m));
async function write(d,m,patch){
  const r=ref(d,m);
  try{await r.update(patch)}
  catch(e){
    if(e.code!=="invalid_argument"&&e.code!=="unavailable"&&e.code!=="resource_exhausted")throw e;
    await new Promise(ok=>setTimeout(ok,600));
    const s=await r.get();
    if(!s.exists){const l=await r.acquire({holder:tab,ttlMs:1500,data:{m}});if(!l.acquired)await new Promise(ok=>setTimeout(ok,1700))}
    await r.update(patch);
  }
}
function save(d,m,patch){
  const k=d+m;
  const p=(chains[k]||Promise.resolve()).then(()=>write(d,m,patch));
  chains[k]=p.catch(()=>{});
  return p.catch(e=>{if(e&&e.code==="link_gresit"){canWrite=false;status(RO,true);render()}else status("Modificarea de la magazinul "+m+" nu s-a salvat. Verifică internetul și încearcă din nou.",true);throw e});
}

// Numele de probă au id-uri care încep cu "proba", ca să poată fi găsite și șterse din baza de date.
const INT=/\s*\(intermediar[ăa]?\)/i;
// O intermediară stă într-un singur loc, la Vânzare sau la Bucătărie, în schimbul 1. twin găsește a doua apariție
// rămasă de la o versiune veche a paginii, ca să fie scoasă odată cu prima.
// Postul din schimb, sau cel dinaintea concediului: v = vânzare, b = bucătărie.
const post=(m,k,id)=>(k==="co"||k==="cm"?backOf(m,id)?.k||"":k).slice(-1);
const twin=(m,k,id)=>{const n=((data[m]||{})[k]||{})[id],o=k==="s1v"?"s1b":k==="s1b"?"s1v":"";if(!o||!n||!INT.test(n))return null;
  const t=names(m,o).find(e=>e[1]===n);return t?{k:o,id:t[0]}:null};
const without=(m,k,id)=>{const t=twin(m,k,id);return {[k]:{[id]:""},...(t?{[t.k]:{[t.id]:""}}:{})}};
// Zilele de concediu de odihnă: fiecare fată are 22 pe an; luate vine din baza de date, adunat pe tot anul.
const ZILE=22,left=n=>ZILE-(taken[key(n)]||0),zile=n=>n===1||n===-1?n+" zi":n+" zile";
const daysOf=(m,id)=>{const z=((data[m]||{}).zile||{})[id];return z===undefined?5:Number(z)};
// Concediul programat din calendar ține minte zilele exacte: 7 cifre 0/1, de luni până duminică.
const perOf=(m,id)=>((data[m]||{}).per||{})[id]||"";
const LUNI=["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
const zi=(d,y=true)=>{const [a,l,z]=d.split("-").map(Number);return z+" "+LUNI[l-1]+(y?" "+a:"")};
const interval=(a,b,y=true)=>a===b?zi(a,y):a.slice(0,7)===b.slice(0,7)?Number(a.slice(8))+"–"+zi(b,y):zi(a,y&&a.slice(0,4)!==b.slice(0,4))+" – "+zi(b,y);
const dates=(w,z)=>[...z].flatMap((x,i)=>x==="1"?[shift(w,i)]:[]);
// Zile la rând → perioade [prima, ultima].
const runs=l=>{const o=[];for(const d of [...new Set(l)].sort()){const x=o[o.length-1];if(x&&shift(x[1],1)===d)x[1]=d;else o.push([d,d])}return o};
const perText=(d,z)=>runs(dates(d,z)).map(([a,b])=>interval(a,b,false)).join(", ");
// După ultima zi serverul pune fata înapoi în schimb și ține zilele luate în "luat".
const luat=(m,n)=>{const z=Object.values((data[m]||{}).luat||{}).filter(x=>key(x.n)===key(n)).flatMap(x=>dates(date,x.z));return z.length?"a avut concediu "+runs(z).map(([a,b])=>interval(a,b,false)).join(", "):""};
const lucr=d=>{const x=new Date(d+"T12:00").getDay();return x>0&&x<6};
// Numele deschide fereastra fetei (post, mutare, concediu).
$("list").previousElementSibling.textContent="Apasă pe un nume ca să vezi postul, să muți sau să modifici. Apasă pe ✎ ca să evaluezi magazinul sau persoana, iar pe × ca să scoți.";
document.head.append(el("style",null,".ed{display:grid;place-items:center;min-height:28px;color:inherit;text-decoration:none;border-radius:8px}.ed:hover{background:var(--line)}.ed:focus-visible{outline:2px solid var(--acc);outline-offset:1px}.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}.shop .head h3{margin:0}.head .ed{width:44px;min-height:36px;font-size:18px;border:1px solid var(--line)}.shop li{display:grid;grid-template-columns:1fr 32px;gap:0;align-items:center}.shop li .nm{grid-row:1/3}.shop li button:not(.nm){min-height:28px;padding:0}.shop li .nm{padding:2px 0}"));
function render(){
  const count={};
  for(let m=1;m<=51;m++)SLOTS.forEach(([k])=>names(m,k).forEach(([id,n])=>{if(k==="s1b"&&twin(m,k,id))return;const x=key(n);count[x]=(count[x]||0)+1}));
  let filled=0;
  for(let m=1;m<=51;m++){
    let any=false;
    SLOTS.forEach(([k])=>{
      const list=names(m,k);if(list.length&&k!=="co"&&k!=="cm")any=true;
      cards[m].lists[k].replaceChildren(...list.map(([id,n])=>{
        const dup=count[key(n)]>1,li=el("li",dup?"dup":""),x=el("button",null,"×"),b=el("button","nm",n),ed=pen("personal","Evaluare personal: "+n,m,{n:n.replace(INT,"").trim(),f:post(m,k,id)}),z=left(n);
        b.append(el("small",z>0?"":"gata",(k==="co"?(perOf(m,id)?perText(date,perOf(m,id)):"acum "+zile(daysOf(m,id)))+" · ":k!=="cm"&&luat(m,n)?luat(m,n)+" · ":"")+(z<0?"depășit cu "+zile(-z):z===1?"rămâne 1 zi":"rămân "+zile(z))));
        b.disabled=!ready||!canWrite;b.title="Vezi sau modifică";b.onclick=()=>openDlg({d:date,m,k,id,n});li.append(b,ed,x);if(dup)li.title="Acest nume apare de mai multe ori în săptămâna aleasă";
        const away=k==="co"||k==="cm";x.setAttribute("aria-label",(away?"Scoate din concediu: ":"Șterge ")+n);if(away)x.title="Scoate din concediu";x.disabled=!canWrite;
        x.onclick=()=>away?endLeave(m,k,id,n):save(date,m,without(m,k,id)).catch(()=>{});return li;
      }));
    });
    cards[m].add.disabled=!ready||!canWrite;
    if(any)filled++;
  }
  $("sum").textContent=ready?filled+" din "+SEG.reduce((a,x)=>a+x.m.length,0)+" magazine completate":"";
  $("copy").disabled=!ready||!canWrite||busy;$("pdf").disabled=!ready||making;
  filter();segButtons();drawTrim();
}
// "back" ține minte de unde a plecat fiecare fată în concediu: {id:{m,k,i}} (magazin, rubrică, intermediară).
const backOf=(m,id)=>{const b=((data[m]||{}).back||{})[id];return b&&cards[b.m]&&cards[b.m].seg>=0&&WORK.some(x=>x[0]===b.k)?b:null};
async function endLeave(m,k,id,n){
  const b=backOf(m,id),d=date;
  if(!b)return openDlg({d,m,k,id,n,ret:true});
  const nid=(id.startsWith("proba")?"proba":"")+uid(),add={[b.k]:{[nid]:n+(b.i?" (intermediară)":"")}},del={[k]:{[id]:""},back:{[id]:""},zile:{[id]:""},per:{[id]:""}};
  try{
    // Săptămâna în care nu s-a făcut încă programul rămâne goală, ca să se poată copia în ea.
    if(b.v&&!WORK.some(([w])=>names(b.m,w).length)){await save(d,m,del);return status("Concediul lui "+n+" din săptămâna "+week(d)+" a fost scos.")}
    if(b.m===m)await save(d,m,{...add,...del});else{await save(d,b.m,add);await save(d,m,del)}
    status(n+" a ieșit din concediu și e din nou la magazinul "+b.m+", schimbul "+b.k[1]+".");
  }catch(e){}
}
// Fereastra de adăugare și mutare. ctx fără id = nume nou.
let ctx=null,sure=false;
{
  const f=el("div"),l=el("label","f","Zile de concediu în această săptămână"),x=el("select"),t=el("p");
  f.id="dCo";x.id="dDays";t.id="dLeft";for(let i=1;i<=7;i++){const o=el("option",null,zile(i));o.value=i;x.append(o)}
  l.append(x);f.append(l,t);$("dRole").before(f);x.onchange=daysInfo;$("dName").oninput=daysInfo;
  document.head.append(el("style",null,".nm small{display:block;font-size:12px;color:var(--mut)}.nm small.gata{color:var(--bad);font-weight:600}#dLeft{margin:-4px 0 12px;font-size:14px}"));
}
// Câte zile îi rămân după ce se salvează fereastra, fără să numere de două ori concediul modificat.
function daysInfo(){
  const own0=ctx&&ctx.id&&ctx.k==="co"&&perOf(ctx.m,ctx.id),on=$("dPlace").value==="co"&&!own0,n=$("dName").value.trim();$("dCo").hidden=!on;if(!on)return;
  if(!n){$("dLeft").textContent="Fiecare persoană are "+ZILE+" de zile pe an.";return}
  const c=ctx,own=c&&c.id&&c.k==="co"&&key(c.n)===key(n)?daysOf(c.m,c.id):0,z=left(n)+own-Number($("dDays").value);
  $("dLeft").textContent=z<0?"Atenție: depășește cele "+ZILE+" de zile cu "+zile(-z)+".":"După acest concediu îi rămân "+zile(z)+" din "+ZILE+".";
  $("dLeft").style.color=z<0?"var(--bad)":"";
}
const role=()=>document.querySelector("[name=role]:checked")?.value||"v";
const setRole=v=>{document.querySelector("[name=role][value="+v+"]").checked=true};
function places(){const p=$("dPlace").value,is=document.querySelectorAll("[name=role][value^=i]");
  $("dRole").hidden=p==="co"||p==="cm";is.forEach(i=>i.disabled=p==="1");if(p==="1"&&role()[0]==="i")setRole(role()==="ib"?"b":"v");daysInfo();resure()}
function resure(){if(!sure)return;sure=false;dErr();if(ctx)$("dOk").textContent=ctx.id?"Salvează":"Adaugă"}
function dErr(t){$("dErr").textContent=t||"";$("dErr").hidden=!t}
function openDlg(c,v){
  ctx=c;sure=false;const edit=!!c.id;
  v=v||{name:edit?c.n.replace(INT,""):"",shop:c.m,place:!edit?c.place:c.ret?"0":c.k==="co"||c.k==="cm"?c.k:c.k[1]==="1"?"0":"1",role:!edit?"v":INT.test(c.n)?(c.k==="s1b"?"ib":"iv"):c.k.endsWith("b")?"b":"v"};
  $("dName").value=v.name;$("dShop").value=v.shop;$("dPlace").value=v.place;$("dDays").value=edit&&c.k==="co"?daysOf(c.m,c.id):5;setRole(v.role);places();dErr();
  $("dT").textContent=c.ret?"Unde revine "+c.n+"?":edit?"Mută sau modifică":"Adaugă persoană la magazinul "+c.m;
  $("dMove").hidden=!edit;$("dOk").textContent=edit?"Salvează":"Adaugă";$("dOk").disabled=$("dDel").disabled=false;$("dDel").hidden=!(edit&&(c.k==="co"||c.k==="cm"));
  // La alt responsabil se poate trimite numai o fată care e în schimb, nu una în concediu.
  $("dSend").hidden=$("dSend").disabled=!edit||c.k==="co"||c.k==="cm"||!others.length;$("dName").readOnly=!!c.tr;
  for(const o of $("dPlace").options)if(o.value[0]==="c")o.hidden=o.disabled=!!c.tr;
  if(c.tr){$("dT").textContent="Pune persoana primită la un magazin";$("dMove").hidden=false;$("dOk").textContent="Pune la magazin"}
  sending();calOpen(c);
  // La o fată existentă fereastra pornește pe titlu: pe iPhone, un câmp ales din start își deschide singur lista sau tastatura.
  if(!$("dlg").open){$("dT").tabIndex=-1;$("dT").autofocus=!!(edit||c.tr);$("dT").style.outline="none";$("dlg").showModal();(edit||c.tr?$("dT"):$("dName")).focus()}
}
$("dPlace").onchange=places;$("dX").onclick=()=>$("dlg").close();$("dlg").onclose=()=>{if(!$("dlg").open){ctx=null;cal=null}};
$("dDel").onclick=async()=>{const c=ctx;if(!c)return;$("dDel").disabled=$("dOk").disabled=true;
  try{await save(c.d,c.m,{[c.k]:{[c.id]:""},back:{[c.id]:""},zile:{[c.id]:""},per:{[c.id]:""}});if(ctx===c)$("dlg").close()}
  catch(e){$("dDel").disabled=$("dOk").disabled=false;dErr(canWrite?"Nu s-a șters. Încearcă din nou.":RO)}};
// Trimiterea la alt responsabil: fata pleacă din magazin și așteaptă până când el o pune la un magazin al lui.
const target=()=>others.find(o=>"r:"+o.p===$("dShop").value);
function sending(){
  const o=target(),c=ctx;$("dPlace").parentElement.hidden=!!o;$("dInfo").hidden=!o;$("dName").readOnly=!!o||!!c?.tr;resure();$("dCal").classList.toggle("off",!!o);
  if(o){$("dRole").hidden=$("dCo").hidden=true;$("dName").value=c.n.replace(INT,"");$("dInfo").textContent="Pleacă din magazinul "+c.m+" în săptămâna "+week(c.d)+". "+o.n+" o primește și alege magazinul."}else places();
  if(c?.id)$("dOk").textContent=o?"Trimite":"Salvează";
}
{const p=el("p");p.id="dInfo";p.hidden=true;p.style.cssText="margin:0 0 12px;font-size:14px";$("dMove").after(p);$("dShop").onchange=sending}
// Calendarul mic din fereastra fetei: prima și ultima zi, apoi concediul se pune singur în toate săptămânile perioadei.
let cal=null;
{
  const c=el("section");c.id="dCal";c.hidden=true;c.setAttribute("aria-label","Programează concediu de odihnă");$("dErr").before(c);
  document.head.append(el("style",null,`#dCal{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px;min-width:0}#dCal.off{display:none}#dCal h4{margin:0 0 8px;font-size:14px}
#dCal .luna{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-weight:700}#dCal .luna button{width:44px;min-height:40px;font-size:18px;padding:0}
#dCal .zile{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}#dCal .zile span{text-align:center;font-size:12px;color:var(--mut)}
#dCal .zile button{position:relative;min-height:40px;padding:0;border-radius:7px;font-size:14px;font-variant-numeric:tabular-nums}
#dCal .zile .eu,#dCal .leg .eu{background:var(--co);border-color:var(--coL)}#dCal .zile .alt::after,#dCal .leg .alt::after{content:"";position:absolute;left:5px;right:5px;bottom:4px;height:4px;border-radius:2px;background:var(--bad)}
#dCal .zile .azi{font-weight:800;text-decoration:underline}#dCal .zile .ales{background:var(--acc);border-color:var(--acc);color:var(--bg);font-weight:700}#dCal .zile .ales.alt::after{background:var(--bg)}
#dCal .leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:8px 0;font-size:12px;color:var(--mut)}#dCal .leg i{position:relative;display:inline-block;width:20px;height:16px;border:1px solid var(--line);border-radius:4px;vertical-align:-3px;margin-right:5px}#dCal .leg i.alt::after{left:2px;right:2px;bottom:2px}
#dCal p{margin:0 0 8px;font-size:14px}#dCal .av{padding:10px;border:2px solid var(--bad);border-radius:8px;color:var(--bad);font-weight:600}#dCal .bine{padding:10px;border:2px solid var(--coL);border-radius:8px;font-weight:600}
#dCal .go{width:100%;min-height:44px}#dCal ul{margin:10px 0 0}#dCal li{align-items:center;font-size:14px}#dCal li button{min-height:44px;color:var(--bad);font-weight:600}
@media(min-width:800px){#dlg.larg{width:800px}#dlg.larg form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:repeat(8,auto) 1fr auto auto;column-gap:22px}
#dlg.larg form>*{grid-column:1}#dlg.larg #dT,#dlg.larg #dErr,#dlg.larg .act{grid-column:1/-1}#dlg.larg #dCal{grid-column:2;grid-row:2/10;align-self:start}#dlg.larg #dErr{grid-row:10}#dlg.larg .act{grid-row:11}}`));
}
function calOpen(c,msg){
  const on=!!(c.id&&!c.ret&&!c.tr);$("dCal").hidden=!on;$("dlg").classList.toggle("larg",on);cal=null;if(!on)return;
  const azi=iso(new Date());cal={c,luna:(c.d>azi?c.d:azi).slice(0,7),a:"",b:"",ev:null,an:{},msg:msg||"",err:"",busy:false};calDraw();calLoad(cal);
}
async function calLoad(k){
  try{const o=await window.programRpc("program_concedii",{s:k.c.d,mag:k.c.m,rubrica:k.c.k,id:k.c.id},true);k.ev=o.ev;k.an=o.an;k.err=""}
  catch(e){k.err=e.code==="link_gresit"?RO:e.code==="lipseste"?"Altcineva a mutat-o între timp. Închide fereastra și apasă din nou pe nume.":"Concediile nu s-au încărcat. Verifică internetul și încearcă din nou.";k.reia=true}
  if(cal===k)calDraw();
}
function calDraw(){
  const k=cal,root=$("dCal"),foc=root.contains(document.activeElement)?document.activeElement.dataset.f:"",c=k.c,nume=c.n.replace(INT,"").trim();
  const eu=new Set(),alt={};for(const e of k.ev||[])for(const d of dates(e.s,e.z))if(e.eu)eu.add(d);else(alt[d]=alt[d]||new Set()).add(e.n);
  const a=k.a,b=k.b||k.a,sel=[];if(a)for(let d=a;d<=b;d=shift(d,1))sel.push(d);
  const btn=(f,cls,t,fn)=>{const x=el("button",cls,t);x.type="button";x.dataset.f=f;x.onclick=fn;return x};
  const [Y,M]=k.luna.split("-").map(Number),mut=n=>()=>{const x=new Date(Y,M-1+n,1);k.luna=x.getFullYear()+"-"+pad(x.getMonth()+1);calDraw()};
  const cap=el("div","luna"),pv=btn("pv","","‹",mut(-1)),nx=btn("nx","","›",mut(1)),t=el("span",null,LUNI[M-1]+" "+Y);pv.setAttribute("aria-label","Luna anterioară");nx.setAttribute("aria-label","Luna următoare");t.setAttribute("aria-live","polite");cap.append(pv,t,nx);
  const g=el("div","zile"),prima=k.luna+"-01",azi=iso(new Date());["L","Ma","Mi","J","V","S","D"].forEach(x=>g.append(el("span",null,x)));
  for(let i=0;i<(new Date(prima+"T12:00").getDay()+6)%7;i++)g.append(el("span"));
  for(let d=prima;d.slice(0,7)===k.luna;d=shift(d,1)){
    const x=btn(d,(eu.has(d)?"eu ":"")+(alt[d]?"alt ":"")+(sel.includes(d)?"ales ":"")+(d===azi?"azi":""),Number(d.slice(8)),()=>{k.msg="";k.err="";
      if(k.a===d&&!k.b)k.a="";else if(!k.a||k.b||d<k.a){k.a=d;k.b=""}else k.b=d;calDraw()});
    const cine=[...(alt[d]||[])];x.title=[eu.has(d)?nume+" este în concediu":"",cine.length?"În concediu: "+cine.join(", "):""].filter(Boolean).join(". ");
    x.setAttribute("aria-label",zi(d)+(x.title?". "+x.title:""));x.setAttribute("aria-pressed",sel.includes(d));x.disabled=!canWrite||k.busy;g.append(x);
  }
  const leg=el("div","leg");for(const [cl,tx] of [["eu",nume],["alt","încă o persoană din magazin"]]){const s=el("span"),i=el("i",cl);s.append(i,tx);leg.append(s)}
  const out=[el("h4",null,"Programează concediu de odihnă"),cap,g,leg];
  const p=(cl,tx,role)=>{const x=el("p",cl,tx);if(role)x.setAttribute("role",role);out.push(x)};
  if(k.msg)p("bine",k.msg,"status");
  if(k.err){p("av",k.err,"alert");if(k.reia)out.push(btn("re","","Încearcă din nou",()=>{k.reia=false;k.err="";calDraw();calLoad(k)}))}
  if(!k.ev&&!k.err)p("","Se încarcă concediile…");
  if(!a&&k.ev&&!k.msg)p("","Apasă pe prima zi, apoi pe ultima zi de concediu.");
  if(a){
    const lung=sel.length>63,noi=sel.filter(d=>lucr(d)&&!eu.has(d)),ani={};for(const d of noi){const y=monday(d).slice(0,4);ani[y]=(ani[y]||0)+1}
    const cate=Object.entries(ani).map(([y,n])=>{const z=ZILE-(k.an[y]||0)-n;return z<0?"depășește cele "+ZILE+" de zile din "+y+" cu "+zile(-z):"îi rămân "+zile(z)+" din "+ZILE+" pe "+y});
    p("",interval(a,b)+" · se scad "+zile(noi.length)+(cate.length?", "+cate.join(", "):"")+"."+(k.b?"":" Apasă și pe ultima zi, dacă sunt mai multe."));
    const cu={};for(const d of sel)for(const n of alt[d]||[])(cu[n]=cu[n]||[]).push(d);
    const cine=Object.entries(cu).map(([n,l])=>n+" ("+runs(l).map(([x,y])=>interval(x,y,false)).join(", ")+")");
    if(lung)p("av","Alege cel mult 63 de zile odată.","alert");
    if(cine.length)p("av","Atenție: "+cine.join(", ")+(cine.length>1?" sunt":" este")+" deja în concediu în aceeași perioadă, la același magazin.","alert");
    const ok=btn("ok","go",k.busy?"Se programează…":cine.length?"Programează oricum":"Programează concediul",()=>calSave(k,a,b,!!cine.length));ok.disabled=k.busy||!k.ev||lung||!canWrite;out.push(ok);
  }
  const mele=runs([...eu]).filter(x=>x[1]>=(azi<c.d?azi:c.d));
  if(mele.length){const u=el("ul");for(const [x,y] of mele){const li=el("li"),del=btn("x"+x,"","Anulează",()=>calDel(k,x,y));del.setAttribute("aria-label","Anulează concediul "+interval(x,y));del.disabled=k.busy||!canWrite;li.append(el("span",null,"Concediu "+interval(x,y)),del);u.append(li)}out.push(u)}
  root.replaceChildren(...out);if(foc)root.querySelector('[data-f="'+foc+'"]')?.focus();
}
async function calRun(k,fn,x,done){
  const c=k.c;k.busy=true;k.err=k.msg="";calDraw();
  try{
    const o=await window.programRpc(fn,{s:c.d,mag:c.m,rubrica:c.k,id:c.id,...x});if(cal!==k)return;
    // Altcineva a programat între timp o fată în aceleași zile: calendarul se reîncarcă și arată anunțul.
    if(!o.ok){k.busy=false;return calLoad(k)}
    const t=done(o);status(t);
    if(o.poz&&c.d===date&&cards[o.poz.m]?.seg>=0){const n={...c,m:o.poz.m,k:o.poz.k,id:o.poz.id,n:o.poz.n};openDlg(n);calOpen(n,t);if(x.de)cal.luna=x.de.slice(0,7),calDraw()}else $("dlg").close();
  }catch(e){k.busy=false;if(cal!==k)return;k.err=e.code==="link_gresit"?RO:e.code==="lipseste"?"Altcineva a mutat-o între timp. Închide fereastra și apasă din nou pe nume.":"Nu s-a salvat. Verifică internetul și încearcă din nou.";calDraw()}
}
const calSave=(k,de,pana,sigur)=>calRun(k,"program_concediu",{de,pana,sigur},o=>"Concediu programat pentru "+k.c.n.replace(INT,"").trim()+": "+interval(de,pana)+"."+(o.sarite.length?" În săptămâna "+o.sarite.map(week).join(", ")+" este în concediu medical și a rămas acolo.":""));
const calDel=(k,de,pana)=>calRun(k,"program_concediu_sterge",{de,pana},o=>o.ramase.length?"Nu știu în ce schimb să o pun înapoi. Alege mai sus schimbul și apasă Salvează.":"Concediul "+interval(de,pana)+" a fost anulat.");
async function call(fn,body,done){
  if(!window.programRpc){const e=new Error();e.text="Reîncarcă pagina și încearcă din nou.";throw e}
  try{await window.programRpc(fn,body);status(done)}
  catch(e){e.text=e.code==="link_gresit"?RO:e.code==="lipseste"?"Altcineva a mutat-o între timp.":"Nu s-a salvat. Verifică internetul și încearcă din nou.";throw e}
}
const trimBox=el("section");trimBox.id="trim";trimBox.hidden=true;$("segs").after(trimBox);
document.head.append(el("style",null,`#trim{margin:12px 0;padding:14px;background:var(--card);border:2px solid var(--acc);border-radius:12px}#trim h2{margin:0 0 8px}#trim h2:not(:first-child){margin-top:14px}
#trim li{flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px}#trim li span{flex:1 1 200px}#trim small{display:block;color:var(--mut)}#trim li button{border:1px solid var(--line);background:var(--card);min-height:44px;padding:0 12px}#trim li .go{background:var(--acc)}`));
let trimKey="";
function drawTrim(){
  const me=admin?null:SEG[0]?.p,k=JSON.stringify([trim,me,canWrite]);if(k===trimKey)return;trimKey=k;
  const row=t=>{
    const li=el("li"),x=el("span"),put=admin||t.la===me,back=el("button",null,put?"Trimite înapoi":"Anulează");
    x.append(el("b",null,t.n),el("small",null,(t.la===me?"de la "+t.nde:t.de===me?"la "+t.nla:"de la "+t.nde+" la "+t.nla)+" · săptămâna "+week(t.s)));li.append(x);
    if(put){const b=el("button","go","Pune la un magazin");b.disabled=!canWrite;li.append(b);
      b.onclick=()=>{const own=admin?SEG.find(s=>s.p===t.la)||SEG[0]:SEG[0];openDlg({tr:t,d:t.s,m:own.m[0]},{name:t.n,shop:own.m[0],place:t.k[1]==="1"?"0":"1",role:(t.i?"i":"")+t.k[2]})}}
    back.disabled=!canWrite;back.onclick=async()=>{back.disabled=true;try{await call("program_primeste",{id:t.id},t.n+(t.la===me?" s-a întors la "+t.nde+".":" e din nou la magazinul "+t.m+"."))}catch(e){back.disabled=false;status(e.text,true)}};
    li.append(back);return li};
  const part=(title,l)=>{if(!l.length)return [];const u=el("ul");u.append(...l.map(row));return [el("h2",null,title+" ("+l.length+")"),u]};
  trimBox.replaceChildren(...(admin?part("Persoane trimise, în așteptare",trim):[...part("Persoane primite, de pus la un magazin",trim.filter(t=>t.la===me)),...part("Persoane trimise, în așteptare",trim.filter(t=>t.de===me))]));
  trimBox.hidden=!trim.length;
}
$("dF").onsubmit=async e=>{
  e.preventDefault();const c=ctx,name=$("dName").value.replace(INT,"").trim();if(!c||$("dOk").disabled)return;
  if(!name)return dErr("Scrie un nume.");
  if(cal?.a&&!target())return dErr("Ai ales zile în calendar. Apasă „"+$("dCal").querySelector(".go").textContent+"” sau apasă din nou pe zi ca să renunți la ea.");
  if(!canWrite||!db)return dErr(RO);
  if(c.id&&c.d===date&&ready&&!((data[c.m]||{})[c.k]||{})[c.id])return dErr("Altcineva a mutat sau a șters acest nume între timp.");
  const to=target();
  if(to||c.tr){
    $("dOk").disabled=true;dErr();const m=Number($("dShop").value),ro=role(),sh=$("dPlace").value==="0"?"s1":"s2";
    try{
      if(to)await call("program_trimite",{s:c.d,mag:c.m,rubrica:c.k,id:c.id,la:to.p},"Am trimis-o pe "+name+" la "+to.n+".");
      else await call("program_primeste",{id:c.tr.id,mag:m,rubrica:sh+(ro.endsWith("b")?"b":"v"),interm:ro[0]==="i"},name+" este acum la magazinul "+m+", în săptămâna "+week(c.d)+".");
      if(ctx===c)$("dlg").close();
    }catch(x){$("dOk").disabled=false;dErr(x.text)}
    return;
  }
  const m=Number($("dShop").value),p=$("dPlace").value,ro=role(),k=p==="co"||p==="cm"?p:(p==="0"?"s1":"s2")+(ro.endsWith("b")?"b":"v"),mid=ro[0]==="i"&&p==="0",tw=c.id&&twin(c.m,c.k,c.id);
  const full=name+(mid?" (intermediară)":"");
  const days=$("dDays").value;
  if(c.id&&m===c.m&&full===c.n&&k===c.k&&!tw&&(k!=="co"||!!perOf(c.m,c.id)||Number(days)===daysOf(c.m,c.id)))return $("dlg").close();
  const nid=(c.id&&c.id.startsWith("proba")&&name===c.n.replace(INT,"")?"proba":"")+uid(),patch={[k]:{[nid]:full}};
  const per=c.id&&c.k==="co"&&k==="co"?perOf(c.m,c.id):"";
  if(k==="co"){patch.zile={[nid]:per?String(daysOf(c.m,c.id)):days};if(per)patch.per={[nid]:per}}
  if(k==="co"&&!sure&&!(c.id&&c.k==="co"&&c.m===m)){
    const alte=names(m,"co").filter(([i,n])=>key(n)!==key(name));
    if(alte.length){sure=true;$("dOk").textContent="Pune oricum în concediu";return dErr("Atenție: la "+shopName(m)+" "+alte.map(([i,n])=>n+" ("+(perOf(m,i)?perText(c.d,perOf(m,i)):"toată săptămâna")+")").join(", ")+(alte.length>1?" sunt":" este")+" deja în concediu în această săptămână.")}
  }
  const wasAway=c.id&&(c.k==="co"||c.k==="cm");
  if(c.id&&(k==="co"||k==="cm")){const b=wasAway?backOf(c.m,c.id):{m:c.m,k:c.k,i:INT.test(c.n)};if(b)patch.back={[nid]:b}}
  const gone={...(c.id?without(c.m,c.k,c.id):{}),...(wasAway?{back:{[c.id]:""},zile:{[c.id]:""},per:{[c.id]:""}}:{})};
  $("dOk").disabled=true;dErr();
  try{
    if(c.id&&m===c.m)for(const f in gone)patch[f]={...patch[f],...gone[f]};
    await save(c.d,m,patch);
  }catch(x){$("dOk").disabled=false;return dErr(canWrite?"Nu s-a salvat. Verifică internetul și încearcă din nou.":RO)}
  if(ctx===c)$("dlg").close();
  if(c.id&&m!==c.m){
    try{await save(c.d,c.m,gone);status("Am mutat-o pe "+name+" de la magazinul "+c.m+" la magazinul "+m+".")}
    catch(x){status(name+" a fost adăugată la magazinul "+m+", dar a rămas și la magazinul "+c.m+". Șterge-o de acolo cu ×.",true)}
  }
};
function filter(){
  const q=$("search").value.trim().toLocaleLowerCase("ro"),vis=SEG.map(()=>0);
  for(let m=1;m<=51;m++){
    const c=cards[m];
    const hit=!q||(/^\d+$/.test(q)?String(m)===q:(LOC[m]||"").toLocaleLowerCase("ro").includes(q)||SLOTS.some(([k])=>names(m,k).some(([,n])=>n.toLocaleLowerCase("ro").includes(q))));
    const show=hit&&(seg<0||c.seg===seg);c.el.hidden=!show;if(show&&c.seg>=0)vis[c.seg]++;
  }
  vis.forEach((n,i)=>$("sec"+i).hidden=!n);
}

function load(){
  $("date").value=date;$("wk").textContent="Săptămâna "+week(date);data={};ready=false;if(unsub)unsub();clearTimeout(timer);render();
  if(!db)return;
  status("Se încarcă programul…");
  timer=setTimeout(()=>status("Datele nu pot fi încărcate încă. Verifică internetul.",true),10000);
  unsub=db.collection("saptamani/"+date+"/magazine").onSnapshot(s=>{
    data={};s.docs.forEach(d=>data[Number(d.id.slice(1))]=d.data());
    if(!s.metadata.fromCache){ready=true;clearTimeout(timer);
      status(canWrite?"● Conectat. Modificările se salvează și apar la toți în câteva secunde.":RO,!canWrite)}
    render();if(loc&&ready){scrollTo(0,loc.y);loc=null}
  },e=>{clearTimeout(timer);status(e.code==="link_gresit"?RO:"Conexiunea la date s-a oprit. Reîncarcă pagina.",true)});
}

// Profilul: un responsabil primește de la server numai magazinele lui; cel administrativ le vede pe toate.
const COL=["#1f5fd0","#0b7a5b","#a8480f","#7a3fb0"],GREY="#5b6472";
document.head.append(el("style",null,`#segs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))}
#segs .prof{display:flex;gap:10px;align-items:center;text-align:left;min-height:60px;border-radius:12px}
#segs .prof[aria-pressed=true]{border-color:var(--c);box-shadow:inset 0 0 0 2px var(--c)}
.ava{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--c);color:#fff;font-weight:700;font-size:14px}
.prof b,.prof small{display:block}.prof small{color:var(--mut);font-size:13px}
#profil{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;margin:12px 0;padding:14px;background:var(--card);border:1px solid var(--line);border-left:6px solid var(--c);border-radius:12px}
#profil .ava{width:54px;height:54px;font-size:20px}#profil h2{margin:0;font-size:20px}#profil dl{display:flex;flex-wrap:wrap;gap:8px 20px;margin:0;flex:1 1 260px}
#profil dl div{display:flex;flex-direction:column-reverse}#profil dt{font-size:13px;color:var(--mut)}#profil dd{margin:0;font-size:20px;font-weight:700}`));
const box=el("section");box.id="profil";box.hidden=true;$("segs").before(box);
// Numără fiecare persoană o singură dată.
function stats(shops){
  const all=new Set(),co=new Set(),cm=new Set();let empty=0;
  for(const m of shops){let any=false;
    SLOTS.forEach(([k])=>names(m,k).forEach(([,n])=>{const x=key(n);all.add(x);if(k==="co")co.add(x);else if(k==="cm")cm.add(x);else any=true}));if(!any)empty++}
  return [["Magazine",shops.length],["Persoane",all.size],["Concediu de odihnă",co.size],["Concediu medical",cm.size],["Magazine goale",empty]];
}
function ava(s){const a=el("span","ava",s?s.n.split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase():"A");a.setAttribute("aria-hidden","true");return a}
function segButtons(){
  box.hidden=!SEG.length;if(!SEG.length)return;
  const every=SEG.flatMap(s=>s.m),who=admin?SEG[seg]:SEG[0],color=s=>s&&COL[s.c]||GREY,focus=[...$("segs").children].indexOf(document.activeElement);
  document.querySelector("h1").textContent="Program personal · "+every.length+" magazine";
  $("segs").hidden=!admin;
  $("segs").replaceChildren(...(admin?[-1,...SEG.keys()]:[]).map(i=>{
    const s=SEG[i],b=el("button","prof"),t=el("span"),x=stats(s?s.m:every);b.style.setProperty("--c",color(s));b.setAttribute("aria-pressed",i===seg);
    t.append(el("b",null,s?s.n:"Toate"),el("small",null,x[0][1]+" magazine"+(ready?" · "+x[1][1]+" pers.":"")));
    b.append(ava(s),t);b.onclick=()=>{seg=i;disarm();filter();segButtons()};return b;
  }));
  if(focus>=0)$("segs").children[focus]?.focus();
  const h=el("div"),dl=el("dl");box.style.setProperty("--c",color(who));
  h.append(el("h2",null,who?who.n:"Profil administrativ"),el("span","lbl",who?"Magazinele "+shopList(who.m):"Toate magazinele și toți responsabilii"));
  stats(who?who.m:every).forEach(([t,v])=>{const d=el("div");d.append(el("dt",null,t),el("dd",null,ready?v:"…"));dl.append(d)});
  box.replaceChildren(ava(who),h,dl);
}
// Pe telefon fiecare magazin are o bandă colorată cu numele mare, care rămâne sus cât derulezi prin el.
document.head.append(el("style",null,`@media (max-width:640px){
#list{margin-top:16px}#list .grid{gap:22px}#list .shop{border:2px solid var(--c);border-radius:14px;box-shadow:0 3px 10px rgb(0 0 0/.14)}
.shop .head{position:sticky;top:0;z-index:2;margin:-12px -12px 10px;padding:10px 12px;background:var(--c);color:#fff;border-radius:11px 11px 0 0}
.shop .head h3{font-size:22px;font-weight:800;line-height:1.2;min-width:0;overflow-wrap:anywhere}
.head .ed{flex:none;min-height:44px;font-size:20px;border:0;background:#fff;color:var(--c)}.head .ed:hover{background:#fff}
#list>section:only-child>h2{display:none}#list h2{font-size:18px;margin-top:26px}
#copy,#pdf{flex:1 1 140px;font-size:13px;min-height:44px}#prev,#next,#today{min-height:44px}#date{flex:1;min-height:44px}#today{flex:1 1 100%}
#profil{padding:10px 12px;gap:8px 12px}#profil .ava{width:42px;height:42px;font-size:16px}#profil h2{font-size:17px}#profil>div{flex:1;min-width:0}
#profil dl{flex:1 1 100%;gap:4px 14px}#profil dl div{flex-direction:row-reverse;gap:4px;align-items:baseline}#profil dd{font-size:15px}
}`));
addEventListener("hashchange",()=>location.reload());
$("search").oninput=filter;
const go=d=>{if(d){date=monday(d);disarm();load()}};
$("date").onchange=e=>go(e.target.value);$("prev").onclick=()=>go(shift(date,-7));
$("next").onclick=()=>go(shift(date,7));$("today").onclick=()=>go(iso(new Date()));

let making=false,armed=false;
function disarm(){armed=false;$("copy").textContent="Copiază săptămâna precedentă"}
$("copy").onclick=async()=>{
  if(!armed){disarm();armed=true;$("copy").textContent="Confirmă: copiază și inversează schimburile în magazinele goale ("+(seg<0?"toate":SEG[seg].n)+")";return}
  disarm();busy=true;render();const to=date,only=seg;
  try{
    const s=await db.collection("saptamani/"+shift(to,-7)+"/magazine").get();
    const now=await db.collection("saptamani/"+to+"/magazine").get();
    const has=(d,l=SLOTS)=>d&&l.some(([k])=>Object.values(d[k]||{}).some(Boolean));
    const cur={};now.docs.forEach(d=>cur[d.id]=d.data());
    // Concediul de odihnă nu se copiază, ca să nu scadă zile din nou: fata revine în schimbul ei.
    const all={},open=m=>cards[m]&&cards[m].seg>=0&&(only<0||cards[m].seg===only)&&!has(cur["m"+pad(m)],WORK),put=(m,k,id,v)=>{((all[m]=all[m]||{})[k]=all[m][k]||{})[id]=v};
    // Fetele care sunt deja trecute la concediu în săptămâna nouă: nume → locul lor.
    const plecate={};for(const x in cur)for(const k of ["co","cm"])for(const [id,n] of Object.entries(cur[x][k]||{}))if(n)plecate[key(n)]={m:Number(x.slice(1)),id};
    let n=0,lost=0,inv=0;const echipa={},medical=[],pune=(m,k,id,x)=>(echipa[m]=echipa[m]||[]).push([k,id,x]);
    for(const d of s.docs){
      const m=Number(d.id.slice(1)),v=d.data(),of=k=>Object.entries(v[k]||{}).filter(e=>e[1]);
      if(open(m)){WORK.forEach(([k])=>of(k).forEach(([id,x])=>pune(m,k,id,x)));
        of("cm").forEach(([id,x])=>{if(!plecate[key(x)])medical.push([m,id,x,v.back&&v.back[id]])})}
      of("co").forEach(([id,x])=>{const b=v.back&&v.back[id];
        if(!b){if(open(m))lost++}else if(open(b.m)){pune(b.m,b.k,id,x+(b.i?" (intermediară)":""))}});
    }
    // Schimburile se inversează numai la magazinele cu fete în ambele. Intermediara rămâne în schimbul 1 și nu se numără.
    // La fel rămân fetele de la bucătărie de dimineață, dacă la magazin nu e nimeni la bucătărie în schimbul 2.
    const invers={},sing=(m,k)=>k==="s1b"&&!(echipa[m]||[]).some(e=>e[0]==="s2b"),alt=(m,k,i)=>invers[m]&&!i&&!sing(m,k)?(k[1]==="1"?"s2":"s1")+k[2]:k;
    for(const m in echipa){const are=z=>echipa[m].some(([k,,x])=>k[1]===z&&!INT.test(x)&&!sing(m,k)&&!plecate[key(x)]);invers[m]=are("1")&&are("2");n++;if(invers[m])inv++;
      for(const [k,id,x] of echipa[m]){const i=INT.test(x),k2=alt(m,k,i),p=plecate[key(x)];if(p)put(p.m,"back",p.id,{m:Number(m),k:k2,i});else put(m,k2,id,x)}}
    for(const [m,id,x,b] of medical){put(m,"cm",id,x);if(b)put(m,"back",id,{...b,k:alt(b.m,b.k,b.i)})}
    for(const m in all)await save(to,Number(m),all[m]);
    status((n?"Am copiat programul pentru "+n+" magazine."+(inv?" Schimburile s-au inversat la "+inv+(inv<n?", iar la celelalte au rămas la fel, pentru că nu au persoane în ambele schimburi.":"."):" Schimburile au rămas la fel, pentru că niciunul nu are persoane în ambele."):"Nu era nimic de copiat din săptămâna precedentă.")+(lost?" "+(lost===1?"O persoană aflată":lost+" persoane aflate")+" în concediu fără schimb nu "+(lost===1?"a fost copiată":"au fost copiate")+".":""));
  }catch(e){status("Copierea nu s-a încheiat. Încearcă din nou.",true)}
  busy=false;render();
};

// Raportul PDF: câte un tabel pentru fiecare segment, pe pagină A4 culcată.
const CDN="https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/";
const script=u=>new Promise((ok,no)=>{const e=el("script");e.src=u;e.onload=ok;e.onerror=()=>{e.remove();no(new Error("script"))};document.head.append(e)});
async function pdfLib(){if(!window.pdfMake)await script(CDN+"pdfmake.min.js");if(!window.pdfMake.vfs)await script(CDN+"vfs_fonts.js")}
function report(d,only){
  const FILL={s1v:"#fff6df",s1b:"#fff6df",s2v:"#e9efff",s2b:"#e9efff",co:"#fff3a6",cm:"#ffd9d6"};
  const h=(text,k,x)=>({text,bold:true,alignment:"center",fillColor:k?FILL[k]:"#eceef2",...x});
  const content=[];
  SEG.forEach(({n:who,m:shops},i)=>{
    if(only>=0&&only!==i)return;
    const body=[[h("Magazin",0,{rowSpan:2,margin:[0,8,0,0]}),h(SHIFT[0],"s1v",{colSpan:2}),{},h(SHIFT[1],"s2v",{colSpan:2}),{},h("Concediu de odihnă","co",{rowSpan:2,margin:[0,8,0,0]}),h("Concediu medical","cm",{rowSpan:2,margin:[0,8,0,0]})],
      [{},...WORK.map(([k,,l])=>h(l,k)),{},{}]];
    for(const m of shops)body.push([{text:m+(LOC[m]?"\n"+LOC[m]:""),bold:true,alignment:"center",fontSize:11},...SLOTS.map(([k])=>({text:names(m,k).map(([id,x])=>k==="co"?x+" ("+(perOf(m,id)?perText(d,perOf(m,id))+", ":"")+zile(daysOf(m,id))+", rămân "+left(x)+")":k!=="cm"&&luat(m,x)?x+" ("+luat(m,x)+")":x).join("\n")||"–",fillColor:k==="co"||k==="cm"?FILL[k]:null}))]);
    content.push({text:"Raport personal pe magazine",fontSize:17,bold:true,...(content.length?{pageBreak:"before"}:{})},
      {text:"Săptămâna "+week(d)+"  ·  Segment "+who+", magazinele "+shopList(shops),fontSize:11,margin:[0,2,0,8]},
      {table:{headerRows:2,dontBreakRows:true,widths:[46,"*","*","*","*","*","*"],body},layout:{hLineWidth:()=>.5,vLineWidth:()=>.5,hLineColor:()=>"#9aa2b1",vLineColor:()=>"#9aa2b1",paddingTop:()=>2.5,paddingBottom:()=>2.5}});
  });
  return {info:{title:"Raport personal pe magazine"},pageSize:"A4",pageOrientation:"landscape",pageMargins:[28,26,28,30],defaultStyle:{fontSize:9},content,
    footer:(p,n)=>({text:"Pagina "+p+" din "+n,alignment:"center",fontSize:8,color:"#646b78",margin:[0,8,0,0]})};
}
$("pdf").onclick=async()=>{
  if(making)return;making=true;$("pdf").disabled=true;const def=report(date,seg),name="Raport personal pe magazine "+date+(seg<0?"":" "+SEG[seg].n)+".pdf";
  status("Se pregătește raportul PDF…");
  try{
    await pdfLib();
    const blob=await new Promise((ok,no)=>{try{window.pdfMake.createPdf(def).getBlob(ok)}catch(e){no(e)}});
    try{await dl.save({filename:name,data:blob});status("Raportul PDF este gata. Îl găsești în descărcări.")}
    catch(e){status("Raportul nu a fost descărcat. Apasă din nou pe buton dacă îl vrei.")}
  }catch(e){status("Raportul PDF nu s-a putut face. Verifică internetul și încearcă din nou.",true)}
  making=false;$("pdf").disabled=!ready;
};

window.programOffline=()=>status("Fără conexiune. Modificările celorlalți nu se văd până revine internetul.",true);
const shopList=a=>{const out=[];for(let i=0;i<a.length;i++){let j=i;while(a[j+1]===a[j]+1)j++;out.push(j-i>1?a[i]+"–"+a[j]:a.slice(i,j+1).join(", "));i=j}return out.join(", ")};
let segKey="";
window.programConcedii=o=>{taken={};for(const n in o){const x=key(n);taken[x]=(taken[x]||0)+Number(o[n])}};
window.programSegmente=({trim:t=[],...o})=>{trim=t;const j=JSON.stringify(o);if(j===segKey)return;segKey=j;SEG=o.lista;admin=!!o.admin;others=o.alti||[];for(const m in cards)cards[m].seg=-1;LOC=o.loc||{};if(seg>=SEG.length)seg=-1;
  $("list").replaceChildren(...SEG.map((s,i)=>{const sec=el("section"),g=el("div","grid");sec.id="sec"+i;sec.style.setProperty("--c",COL[s.c]||GREY);sec.append(el("h2",null,s.n+" · magazinele "+shopList(s.m)),g);
    s.m.forEach(m=>{cards[m].seg=i;cards[m].title.textContent=shopName(m);g.append(cards[m].el)});return sec}));
  $("dShop").replaceChildren(...Object.keys(cards).filter(m=>cards[m].seg>=0).map(m=>{const x=el("option",null,shopName(m)+" · "+(SEG[cards[m].seg]?.n||""));x.value=m;return x}));
  const send=el("optgroup");send.id="dSend";send.label="Trimite la alt responsabil";send.append(...others.map(x=>{const o=el("option",null,x.n);o.value="r:"+x.p;return o}));$("dShop").append(send);
  segButtons()};
$("date").value=date;$("wk").textContent="Săptămâna "+week(date);
db=window.programDb;dl=window.programDownloads;$("pdf").hidden=false;
if(db)load();else status("Scrie codul tău ca să vezi programul.");
