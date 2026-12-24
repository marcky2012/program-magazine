// Aplicația de Mac și cea de pe iPhone: instalarea de pe site, bara de jos (la fel pe site și în aplicație) și intrarea cu cod.
{
  const pg=new URLSearchParams(location.hash.slice(1)),inFisa=location.pathname.endsWith("fisa.html"),iphone=/iPhone|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1),inApp=navigator.standalone===true||/ProgramMagazineMac/.test(navigator.userAgent);
  let cheie=pg.get("k");if(cheie?.length>=20)cheie=null;try{cheie=cheie||localStorage.getItem("program-cheie")}catch(e){}
  const nod=(t,p,...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
  const semn=d=>{const s=document.createElement("span");s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+d+"</svg>";return s.firstChild};

  // iPhone-ul pune pe ecran adresa din bară și ține separat datele aplicației, deci cheia trebuie să fie în adresă.
  if(iphone&&cheie&&!pg.get("k")&&!inFisa)history.replaceState(null,"","#"+new URLSearchParams({k:cheie}));
  // Creioanele se deschid în aceeași fereastră, pe site ca în aplicație.
  document.addEventListener("click",e=>{const a=e.target.closest?.("a[target=_blank]");if(a&&a.origin===location.origin)a.target="_self"},true);

  document.head.append(nod("style",{textContent:`
:root{--bara:calc(62px + env(safe-area-inset-bottom))}body.app{padding-bottom:var(--bara)}.app .center{min-height:calc(100vh - var(--bara))}
#bara{position:fixed;inset:auto 0 0;z-index:20;display:flex;justify-content:center;height:var(--bara);padding:0 8px env(safe-area-inset-bottom);background:var(--card,#fff);border-top:1px solid var(--line)}
#bara a{flex:1;max-width:180px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:var(--mut);font-size:12px;font-weight:600;text-decoration:none;border-top:3px solid transparent}
#bara a[aria-current]{color:var(--acc,#50535a);border-color:currentColor;font-weight:800}#bara a:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
#bara svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media print{#bara{display:none}body.app{padding-bottom:0}}
#instal{display:inline-flex;align-items:center;margin:10px 0 0;min-height:44px;padding:0 16px;text-decoration:none;background:#ffd821;color:#3b3d42;border:0;border-radius:10px;font-weight:700}
#cum ol{padding-left:20px;margin:0 0 14px}#cum li{display:list-item;background:none;border:0;padding:0;margin-bottom:8px}#cum p{margin:0 0 14px;font-size:14px}#cum .act a{display:grid;place-items:center;padding:0 12px;border-radius:8px;text-decoration:none}
body.intrare{display:grid;min-height:100vh;min-height:100dvh;place-items:center}body.intrare main>:not(#intrare),body.intrare #bara{display:none!important}
#intrare{width:min(360px,calc(100vw - 32px));padding:28px 24px;background:var(--card,#fff);border:1px solid var(--line);border-radius:16px;text-align:center}#intrare img{width:96px;height:96px}#intrare h1{margin:12px 0 18px}#intrare label{display:block;font-weight:700}
#intrare input{display:block;width:100%;margin:8px 0 12px;padding:12px;font-size:22px;font-weight:700;letter-spacing:.12em;text-align:center;text-transform:uppercase}#intrare input::placeholder{font-weight:400;opacity:.5}
#intrare p{margin:0 0 12px;color:var(--bad,#b3261e);font-size:14px;font-weight:600}#intrare button{width:100%;min-height:48px;background:#ffd821;color:#3b3d42;border:0;border-radius:10px;font-weight:700}
#iesi{display:block;margin:28px auto 8px;min-height:44px;color:var(--mut)}`}));

  const file=[["program","Program",'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],["magazin","Magazine",'<path d="M3 9l1-5h16l1 5M3 9v11h18V9M9 21v-8h6v8"/>'],["personal","Personal",'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>']];
  const bara=nod("nav",{id:"bara",ariaLabel:"Aplicație"});
  for(const [id,t,d] of file){
    const a=nod("a",{href:(id==="program"?"./#":"fisa.html#")+new URLSearchParams({...(cheie?{k:cheie}:{}),...(id==="program"?{}:{e:id})})},semn(d),t);a.dataset.fila=id;
    if(id==="program"&&!inFisa)a.onclick=e=>{e.preventDefault();scrollTo({top:0,behavior:"smooth"})};
    bara.append(a);
  }
  // Fișa anunță aici ce fel de evaluare este deschisă.
  window.filaActiva=id=>{for(const a of bara.children)a.dataset.fila===id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current")};
  filaActiva(inFisa?pg.get("e"):"program");
  if(cheie){document.body.classList.add("app");document.body.append(bara)}
  // Intrarea se face cu un cod de 8 semne. Linkurile vechi nu mai sunt valabile.
  const iesi=()=>{try{localStorage.removeItem("program-cheie");sessionStorage.removeItem("program-loc")}catch(e){}history.replaceState(null,"",location.pathname);location.reload()};
  window.cereLink=()=>{if(document.getElementById("intrare"))return;
    const inp=nod("input",{id:"cod",type:"text",placeholder:"XXXX-XXXX",required:true,autocomplete:"off",autocapitalize:"characters",spellcheck:false}),err=nod("p",{hidden:true}),ok=nod("button",{type:"submit",textContent:"Intră"});err.setAttribute("role","alert");
    const f=nod("form",{id:"intrare"},nod("img",{src:"logo.png",alt:"Panemar"}),nod("h1",{},"Program personal"),nod("label",{htmlFor:"cod"},"Scrie codul tău"),inp,err,ok);f.noValidate=true;
    const rau=t=>{err.textContent=t;err.hidden=false;ok.disabled=false;ok.textContent="Intră";inp.focus()};
    // Liniuța se pune singură după 4 semne; la ștergere nu este pusă la loc.
    inp.oninput=e=>{err.hidden=true;const cur=x=>x.toUpperCase().replace(/[^A-Z0-9]/g,""),sterge=/^delete/.test(e.inputType||""),lin=n=>n>4||(n===4&&!sterge)?1:0;
      const v=cur(inp.value).slice(0,8),n=Math.min(cur(inp.value.slice(0,inp.selectionStart)).length,v.length);
      inp.value=v.slice(0,4)+(lin(v.length)?"-":"")+v.slice(4);const p=n+lin(n);inp.setSelectionRange(p,p)};
    f.onsubmit=async e=>{e.preventDefault();const k=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,"");
      if(k.length!==8)return rau("Codul are 8 litere și cifre. Verifică-l și încearcă din nou.");
      ok.disabled=true;ok.textContent="Se verifică…";
      try{await window.programRpc("program_citeste",{k,s:"2026-12-21"},true)}catch(x){return rau(x.code==="link_gresit"?"Codul nu este bun. Verifică-l și încearcă din nou.":"Nu s-a putut verifica. Uită-te la internet și încearcă din nou.")}
      try{localStorage.setItem("program-cheie",k)}catch(x){}
      history.replaceState(null,"","#k="+k);location.reload()};
    document.body.classList.add("intrare");document.querySelector("main").prepend(f);inp.focus();
  };
  if(!cheie){if(inFisa)location.replace("./");else cereLink()}
  else if(!inFisa)document.querySelector("main").append(nod("button",{id:"iesi",type:"button",textContent:"Intră cu alt cod",onclick:iesi}));

  // Butonul apare în browser, pe Mac și pe iPhone. Pe iPhone Apple nu permite descărcarea, deci se folosește Partajare.
  if(!inFisa&&!inApp&&cheie&&(iphone||/Mac/.test(navigator.platform))){
    const li=(...x)=>nod("li",{},...x),t=x=>nod("b",{},x),b=nod("a",{id:"instal",href:iphone?"#":"https://github.com/marcky2012/program-magazine/releases/download/mac/Program-magazine.dmg",textContent:iphone?"Pune aplicația pe iPhone":"Descarcă aplicația pentru Mac"});
    const pasi=iphone?[
      li("Deschide site-ul în ",t("Safari")," și intră cu codul tău. Nu din WhatsApp sau alt program."),
      li("Apasă ",t("Partajare"),", pătratul cu săgeata în sus. Dacă nu îl vezi, apasă întâi pe cele trei puncte."),
      li("Derulează și alege ",t("Adaugă pe ecranul principal"),", apoi ",t("Adaugă"),"."),
      li("Deschide aplicația de la iconița cu spic.")]:[
      li("Deschide ",t("Program-magazine.dmg")," din Descărcări și trage iconița peste ",t("Applications"),"."),
      li("Deschide aplicația din Aplicații. Prima dată Mac-ul o oprește: apasă ",t("Done"),"."),
      li("Mergi la ",t("System Settings → Privacy & Security"),", derulează jos și apasă ",t("Open Anyway"),". Se face o singură dată."),
      li("Scrie în aplicație același cod cu care intri aici. Se cere o singură dată.")];
    document.getElementById("status").after(b);
    b.onclick=e=>{
      if(iphone)e.preventDefault();
      const d=nod("dialog",{id:"cum"},nod("h3",{},iphone?"Pune aplicația pe iPhone":"Se descarcă aplicația"),nod("ol",{},...pasi),
        nod("div",{className:"act"},nod("button",{type:"button",onclick:()=>d.close()},"Am înțeles")));
      d.onclose=()=>d.remove();document.body.append(d);d.showModal();
    };
  }
}
