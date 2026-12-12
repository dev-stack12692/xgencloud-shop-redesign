const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"₹"+Number(n||0).toLocaleString("en-IN");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function show(id){$("#"+id).classList.add("show")}function hide(id){$("#"+id).classList.remove("show")}
$$("[data-close]").forEach(b=>b.onclick=()=>hide(b.dataset.close));
$$(".overlay").forEach(o=>o.addEventListener("click",e=>{if(e.target===o)o.classList.remove("show")}));

let config=null,products={},categories=[],cart={},coupon="",discountPct=0,activeOrder=null;
const PERIOD_LABEL={monthly:"Monthly",quarterly:"Quarterly",yearly:"Yearly"};
const PERIOD_SUFFIX={monthly:"/mo",quarterly:"/qtr",yearly:"/yr"};
const CAT_ICONS=[`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7.5" cy="7.5" r=".8" fill="currentColor"/><circle cx="7.5" cy="16.5" r=".8" fill="currentColor"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="8" width="14" height="11" rx="2.5"/><path d="M12 8V4.5"/><circle cx="12" cy="3.5" r="1"/><circle cx="9.5" cy="13" r=".8" fill="currentColor"/><circle cx="14.5" cy="13" r=".8" fill="currentColor"/><path d="M9.5 16.5h5"/><path d="M5 12H3m18 0h-2"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5z"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11L9.8 22 19 10h-6.5L13 2z"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V5.8L12 3z"/><path d="m9 12 2 2 4-4.5"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.2 12 3 3 8.2v7.6L12 21l9-5.2V8.2z"/><path d="M3.3 8.3 12 13.2l8.7-4.9M12 13.2V21"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 18.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.2 9.1 4.2 4.2 0 0 0 6.5 18.5h11z"/></svg>`,`<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15c5-2.5 7-7.5 7-11-3.5 0-8.5 2-11 7l-3 1 2.5 2.5M12 15l-1 3 2.5-2.5M12 15l-5.5.5M5 19c1-1.5 2.5-2 4-2"/></svg>`];

// ---------- Routing: / is the homepage, /category/<id> is one page per category ----------
const catMatch=location.pathname.match(/\/category\/([^/]+)\/?$/);
const routeCatId=catMatch?decodeURIComponent(catMatch[1]):null;
const catUrl=c=>"category/"+encodeURIComponent(c.id);

// ---------- Hamburger drawer ----------
const drawer=$("#drawer"),backdrop=$("#drawer-backdrop"),burger=$("#menu-open");
function openDrawer(){drawer.hidden=false;backdrop.hidden=false;requestAnimationFrame(()=>{drawer.classList.add("show");backdrop.classList.add("show")});burger.classList.add("open");burger.setAttribute("aria-expanded","true")}
function closeDrawer(){drawer.classList.remove("show");backdrop.classList.remove("show");burger.classList.remove("open");burger.setAttribute("aria-expanded","false");setTimeout(()=>{if(!drawer.classList.contains("show")){drawer.hidden=true;backdrop.hidden=true}},320)}
burger.onclick=()=>drawer.classList.contains("show")?closeDrawer():openDrawer();
$("#menu-close").onclick=closeDrawer;
backdrop.onclick=closeDrawer;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&drawer.classList.contains("show"))closeDrawer()});
$("#drawer-cat-toggle").onclick=()=>{const t=$("#drawer-cat-toggle"),c=$("#drawer-cats"),open=!c.classList.contains("open");c.classList.toggle("open",open);t.classList.toggle("on",open);t.setAttribute("aria-expanded",String(open))};
$$("#drawer [data-nav]").forEach(a=>a.addEventListener("click",closeDrawer));

function renderDrawerCats(){
  const wrap=$("#drawer-cats"),mains=categories.filter(c=>!c.parentId);
  if(!mains.length){wrap.innerHTML='<p class="drawer-empty">Categories coming soon.</p>';return}
  wrap.innerHTML=mains.map(c=>{const subs=categories.filter(s=>s.parentId===c.id);
    return `<div class="drawer-cat"><div class="drawer-cat-row"><a class="drawer-cat-head${c.id===routeCatId?" current":""}" href="${esc(catUrl(c))}" data-nav-cat>${esc(c.name)}</a>${subs.length?`<button class="drawer-cat-expand" data-cat="${esc(c.id)}" aria-label="Show subcategories"><span class="chev">▾</span></button>`:""}</div>${subs.length?`<div class="drawer-subs" id="subs-${esc(c.id)}">${subs.map(s=>`<a class="drawer-sub" href="${esc(catUrl(c))}#cat-${esc(s.id)}" data-nav-cat>${esc(s.name)}</a>`).join("")}</div>`:""}</div>`}).join("");
  wrap.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{
    const subs=$("#subs-"+CSS.escape(b.dataset.cat));if(!subs)return;
    const open=!subs.classList.contains("open");
    subs.classList.toggle("open",open);b.classList.toggle("on",open);
  });
  wrap.querySelectorAll("[data-nav-cat]").forEach(a=>a.addEventListener("click",closeDrawer));
}

// ---------- Shop rendering ----------
function defaultPeriod(p){return ["monthly","quarterly","yearly"].find(k=>Number(p.prices[k])>0)||"monthly"}
let PC=0;
function productCard(p,tierLabel){
  const dp=defaultPeriod(p),price=Number(p.prices[dp]);
  const alt=["monthly","quarterly","yearly"].filter(k=>k!==dp&&Number(p.prices[k])>0).map(k=>`${money(p.prices[k])}${PERIOD_SUFFIX[k]}`).join(" · ");
  const out=p.stock===0;
  const stockLine=p.stock<0?"":out?'<p class="p-stock out"><i></i>Out of stock</p>':p.stock<=5?`<p class="p-stock low"><i></i>Only ${p.stock} left</p>`:'<p class="p-stock"><i></i>In stock</p>';
  const specs=(p.specs||[]).slice(0,6).map(s=>`<li>${esc(s)}</li>`).join("");
  const num=Number(price).toLocaleString("en-IN");
  return `<article class="product-card">
    <div class="p-head">${tierLabel?`<p class="p-tier">${esc(tierLabel)}</p>`:""}<h4>${esc(p.name)}</h4></div>
    <div class="p-price"><span class="p-cur">₹</span><b>${num}</b><small>${PERIOD_SUFFIX[dp]}</small></div>
    <p class="p-alt">${alt?esc(alt):"&nbsp;"}</p>
    ${p.description?`<p class="p-desc">${esc(p.description)}</p>`:""}
    ${specs?`<ul class="p-specs">${specs}</ul>`:""}
    ${stockLine}
    <button class="btn add" data-add="${esc(p.id)}" ${out?"disabled":""}>${out?"Out of stock":"Add to cart"}</button></article>`;
}
function catIcon(c,i){return c.imageUrl?`<img src="${esc(c.imageUrl)}" alt="${esc(c.name)}" loading="lazy">`:`<div class="cat-icon">${CAT_ICONS[i%CAT_ICONS.length]}</div>`}

// Category feature blurbs shown on the home cards (edit here when categories change).
const CAT_FEATURES={
 "CAT-MC":["<b>2 to 32 GB</b> RAM options","<b>SSD</b> storage on every plan","<b>Budget &amp; Performance</b> tiers","<b>100% to 800%</b> CPU"],
 "CAT-VPS":["<b>Full root</b> access","<b>Docker</b> support","<b>Pterodactyl + Wings</b> support","<b>IPv4</b> add-ons available"],
 "CAT-BOT":["<b>360 MB to 2 GB</b> memory","<b>30% to 200%</b> shared CPU","<b>From just ₹5</b>/month","<b>1 to 3 GB</b> disk"],
 "CAT-WEB":["<b>Control panel</b> included","<b>PHP &amp; MySQL</b> support","<b>Free SSL</b> certificate","<b>Email &amp; FTP</b> accounts"]
};
const kindOf=c=>{const s=(c.id+" "+c.name).toLowerCase();return /minecraft|-mc|\bmc\b/.test(s)?"mc":/vps/.test(s)?"vps":/bot/.test(s)?"bot":/web/.test(s)?"web":"x"};
const art3d=(c,i)=>{const k=kindOf(c);return XG3D.art(k,k==="web"?CAT_ICONS[2]:CAT_ICONS[i%CAT_ICONS.length])};
// Homepage: one card per main category, each linking to that category's own page.
function renderHome(){
  const wrap=$("#category-cards"),mains=categories.filter(c=>!c.parentId);
  if(!mains.length){wrap.innerHTML='<p class="shop-empty">Hosting categories are being set up. Please check back soon, or join our Discord for updates.</p>';return}
  wrap.innerHTML=mains.map((c,i)=>{
    const subs=categories.filter(s=>s.parentId===c.id);
    const prods=Object.values(products).filter(p=>p.categoryId===c.id||subs.some(s=>s.id===p.categoryId||s.id===p.subcategoryId));
    const prices=prods.flatMap(p=>["monthly","quarterly","yearly"].map(k=>Number(p.prices[k])||Infinity));
    const min=Math.min(...prices);
    const feats=(CAT_FEATURES[c.id]||[]).slice(0,4);
    const num=isFinite(min)?min.toLocaleString("en-IN"):"";
    return `<a class="cat-card" href="${esc(catUrl(c))}">
      <div class="c-main">
        <p class="c-kicker">SERVICE ${String(i+1).padStart(2,"0")}</p>
        <h3>${esc(c.name)}</h3>
        <p class="c-desc">${esc(c.description||"")}</p>
        <ul class="c-feats">${feats.map(f=>`<li>${f}</li>`).join("")}</ul>
        <div class="c-bottom">
          ${isFinite(min)?`<p class="c-price"><span>from</span><b>₹${num}</b><small>/mo</small></p>`:""}
          <span class="c-more">View plans <i aria-hidden="true">→</i></span>
        </div>
      </div>
      <div class="c-art">${art3d(c,i)}</div>
    </a>`;
  }).join("");
}

const CHARS=[["CREEPER","Silent green blaster","#6fcf5a"],["ZOMBIE","Classic night wanderer","#6fd3ff"],["SKELETON","Bow-wielding bone archer","#e6e6dc"],["ENDERMAN","Tall teleporting stalker","#6fd3ff"]];
function catHero(c,i,min){
  const mc=kindOf(c)==="mc",parts=c.name.split(" "),last=parts.length>1?parts.pop():"",dc=(config&&config.discordInvite)||"https://discord.gg/kBHUk8FcB";
  const art=mc?`<div class="ch-art" id="ch-art"><div id="ch-stage"></div><p class="ch-name" id="ch-name"></p><p class="ch-role" id="ch-role"></p><div class="ch-dots">${CHARS.map((_,n)=>`<button data-ch="${n}" aria-label="Character ${n+1}"></button>`).join("")}</div></div>`:`<div class="ch-art">${art3d(c,i)}</div>`;
  return `<div class="cat-hero"><canvas class="fx" aria-hidden="true"></canvas><div class="ch-copy"><p class="eyebrow">${esc(c.name.toUpperCase())}</p><h3>${esc(parts.join(" "))}${last?`<em>${esc(last)}</em>`:""}</h3>${c.description?`<p class="muted">${esc(c.description)}</p>`:""}<div class="hero-actions"><a class="btn primary" href="#plans">Choose plan <span>→</span></a><a class="btn ghost" href="${esc(dc)}" target="_blank" rel="noreferrer">Join Discord</a></div><div class="ch-stats">${isFinite(min)?`<div><b data-n="${min}" data-pre="₹">₹${min}</b><span>Starting price /mo</span></div>`:""}<div><b>UPI</b><span>QR checkout</span></div><div><b>Discord</b><span>Ticket support</span></div></div></div>${art}</div>`;
}
function bindChars(){
  const st=$("#ch-stage"),nm=$("#ch-name"),rl=$("#ch-role"),art=$("#ch-art"),dots=$$("[data-ch]");if(!st)return;let n=0,tm;
  const set=(k,first)=>{const go=()=>{n=k;st.innerHTML=XG3D.char(k)+'<div class="props">'+XG3D.art('mc')+'</div>';nm.textContent=CHARS[k][0];rl.textContent=CHARS[k][1];art.style.setProperty("--ac",CHARS[k][2]);st.style.opacity=1;dots.forEach((d,j)=>d.classList.toggle("on",j===k))};if(first)go();else{st.style.opacity=0;setTimeout(go,260)}};
  const auto=()=>{tm=setInterval(()=>set((n+1)%CHARS.length),5200)};
  dots.forEach((d,j)=>d.onclick=()=>{clearInterval(tm);set(j);auto()});set(0,true);auto();
}
// Category page: the category's own subcategories and products, nothing hardcoded.
function renderCategoryPage(){PC=0;
  const view=$("#view-category"),detail=$("#category-detail");
  const c=categories.find(x=>x.id===routeCatId&&!x.parentId);
  if(!c){document.title="Category not found | XgenCloud";detail.innerHTML='<p class="shop-empty">This category does not exist or is no longer available. <a href="./#categories">Browse all hosting categories</a>.</p>';return}
  document.title=c.name+" | XgenCloud";
  const mains=categories.filter(x=>!x.parentId),i=mains.indexOf(c);
  const subs=categories.filter(s=>s.parentId===c.id);
  const prodsIn=id=>Object.values(products).filter(p=>p.categoryId===id||p.subcategoryId===id);
  const direct=Object.values(products).filter(p=>p.categoryId===c.id&&!p.subcategoryId);
  let inner="";
  if(direct.length)inner+=`<div class="product-grid">${direct.map(p=>productCard(p,c.name)).join("")}</div>`;
  for(const s of subs){
    const sp=prodsIn(s.id);
    inner+=`<div id="cat-${esc(s.id)}" class="sub-block"><p class="sub-head">${esc(s.name.toUpperCase())}</p>${sp.length?`<div class="product-grid">${sp.map(p=>productCard(p,s.name)).join("")}</div>`:'<p class="shop-empty">Plans coming soon.</p>'}</div>`;
  }
  if(!inner)inner='<p class="shop-empty">Plans coming soon.</p>';
  const all=Object.values(products).filter(p=>p.categoryId===c.id||subs.some(s=>s.id===p.categoryId||s.id===p.subcategoryId));
  const min=Math.min(...all.flatMap(p=>["monthly","quarterly","yearly"].map(k=>Number(p.prices[k])||Infinity)));
  detail.innerHTML=catHero(c,i<0?0:i,min)+`<div id="plans">${inner}</div>`;
  XG3D.fx(detail.querySelector(".fx"));if(kindOf(c)==="mc")bindChars();
  if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)t.scrollIntoView()}
}

function renderRoute(){
  const home=$("#view-home"),view=$("#view-category");
  if(routeCatId){home.hidden=true;view.hidden=false;renderCategoryPage();bindAddButtons()}
  else{document.title="XgenCloud™ | Premium Hosting Store";view.hidden=true;home.hidden=false;renderHome()}
}
function bindAddButtons(){$$("#view-category [data-add]").forEach(b=>b.onclick=()=>{const p=products[b.dataset.add];if(!p)return;const key=p.id+":"+defaultPeriod(p);cart[key]=(cart[key]||0)+1;renderCart();toast(p.name+" added to cart")})}

// ---------- Cart ----------
function cartEntries(){return Object.entries(cart).map(([key,qty])=>{const[id,period]=key.split(":");return{key,id,period,qty,p:products[id]}}).filter(x=>x.p)}
function totals(){const sub=cartEntries().reduce((s,x)=>s+Number(x.p.prices[x.period])*x.qty,0);const disc=Math.floor(sub*discountPct/100);return{sub,discount:disc,total:sub-disc}}
function renderCart(){
  const entries=cartEntries();
  $("#cart-count").textContent=entries.reduce((s,x)=>s+x.qty,0);
  $("#cart-items").innerHTML=entries.length?entries.map(x=>{
    const periods=["monthly","quarterly","yearly"].filter(k=>Number(x.p.prices[k])>0);
    const opts=periods.map(k=>`<option value="${k}" ${k===x.period?"selected":""}>${PERIOD_LABEL[k]} - ${money(x.p.prices[k])}${PERIOD_SUFFIX[k]}</option>`).join("");
    return `<div class="cart-line"><div class="cl-info"><b>${esc(x.p.name)}</b><small>${money(x.p.prices[x.period])}${PERIOD_SUFFIX[x.period]} × ${x.qty} = ${money(Number(x.p.prices[x.period])*x.qty)}</small></div><div class="cl-side"><select data-period="${esc(x.key)}" aria-label="Billing period">${opts}</select><button class="qty" data-dec="${esc(x.key)}" aria-label="Decrease">−</button><button class="qty" data-inc="${esc(x.key)}" aria-label="Increase">+</button><button class="rm" data-remove="${esc(x.key)}">Remove</button></div></div>`;
  }).join(""):'<p class="muted">Your cart is empty. Choose a hosting plan to get started.</p>';
  $$("[data-remove]").forEach(b=>b.onclick=()=>{delete cart[b.dataset.remove];renderCart()});
  $$("[data-inc]").forEach(b=>b.onclick=()=>{if(cart[b.dataset.inc]<10)cart[b.dataset.inc]++;renderCart()});
  $$("[data-dec]").forEach(b=>b.onclick=()=>{cart[b.dataset.dec]--;if(cart[b.dataset.dec]<=0)delete cart[b.dataset.dec];renderCart()});
  $$("[data-period]").forEach(sel=>sel.onchange=()=>{const[id]=sel.dataset.period.split(":");const nk=id+":"+sel.value;cart[nk]=(cart[nk]||0)+cart[sel.dataset.period];delete cart[sel.dataset.period];renderCart()});
  const t=totals();
  $("#subtotal").textContent=money(t.sub);$("#discount").textContent="-"+money(t.discount);$("#total").textContent=money(t.total);
  $("#checkout-start").disabled=!entries.length;
}
$("#cart-open").onclick=()=>{renderCart();show("cart-modal")};
$("#apply-coupon").onclick=async()=>{const code=$("#coupon-input").value.trim().toUpperCase();if(!code)return toast("Enter a coupon code");try{const r=await fetch("/api/coupons/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw Error(d.error);coupon=code;discountPct=d.discount;$("#coupon-message").textContent=`${code} applied — ${d.discount}% off`;renderCart()}catch(e){coupon="";discountPct=0;$("#coupon-message").textContent=e.message;renderCart()}};
$("#checkout-start").onclick=()=>{if(!cartEntries().length)return;hide("cart-modal");show("checkout-modal")};

// ---------- Checkout / payment ----------
$("#checkout-form").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  const body={name:f.get("name"),location:f.get("location"),phone:f.get("phone"),username:f.get("username"),email:f.get("email"),coupon,items:cartEntries().map(x=>({productId:x.id,period:x.period,qty:x.qty}))};
  try{const r=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();
    if(d.maintenance)applyMaintenance({enabled:true,message:d.message});
    if(!r.ok)throw Error(d.error);
    activeOrder={id:d.orderId,total:d.total};$("#purchase-prompt").textContent=d.prompt;$("#payment-total").textContent=money(d.total);
    hide("checkout-modal");show("prompt-modal");copyText(d.prompt,false);
    cart={};coupon="";discountPct=0;$("#coupon-input").value="";$("#coupon-message").textContent="";renderCart();
  }catch(err){toast(err.message)}};
async function copyText(text,notify=true){try{await navigator.clipboard.writeText(text);if(notify)toast("Copied to clipboard")}catch{const t=document.createElement("textarea");t.value=text;document.body.append(t);t.select();document.execCommand("copy");t.remove();if(notify)toast("Copied")}}
$("#copy-prompt").onclick=()=>copyText($("#purchase-prompt").textContent);
$("#already-copy").onclick=()=>{hide("prompt-modal");show("discord-modal")};
$("#show-payment").onclick=()=>{hide("discord-modal");show("payment-modal");fetch("/api/config").then(r=>r.json()).then(d=>{$("#upi-line").textContent=d.upiId?"UPI ID: "+d.upiId:"Use the payment QR code above.";if(d.paymentQrVersion)$("#payment-qr-img").src="/media/payment-qr?v="+encodeURIComponent(d.paymentQrVersion)})};
$("#paid-button").onclick=async()=>{if(!activeOrder)return;try{const r=await fetch(`/api/orders/${activeOrder.id}/paid`,{method:"POST"});const d=await r.json();if(!r.ok)throw Error(d.error);$("#code-result").hidden=false;$("#code-result").innerHTML=`<b>Payment submission code</b><code>${d.verificationCode}</code><button class="btn ghost" id="copy-code">Copy code</button><p class="muted">Give this code to an admin in your Discord Buy Item ticket. The code is not proof that funds have cleared.</p>`;$("#copy-code").onclick=()=>copyText(d.verificationCode);$("#paid-button").disabled=true;$("#paid-button").textContent="CODE GENERATED";}catch(e){toast(e.message)}};

// ---------- Live store facts: numbers in the page copy come from the catalogue, never hardcoded ----------
function fillFacts(){
  const all=Object.values(products);
  const prices=all.flatMap(p=>["monthly","quarterly","yearly"].map(k=>Number(p.prices[k])||Infinity));
  const min=Math.min(...prices);
  const mains=categories.filter(c=>!c.parentId);
  $$("[data-plans]").forEach(el=>el.textContent=all.length);
  $$("[data-cats]").forEach(el=>el.textContent=mains.length);
  if(isFinite(min))$$("[data-min]").forEach(el=>el.textContent=money(min));
  mains.forEach(c=>{
    const subs=categories.filter(s=>s.parentId===c.id);
    const prods=all.filter(p=>p.categoryId===c.id||subs.some(s=>s.id===p.categoryId||s.id===p.subcategoryId));
    const m=Math.min(...prods.flatMap(p=>["monthly","quarterly","yearly"].map(k=>Number(p.prices[k])||Infinity)));
    $$('[data-min-cat="'+c.id+'"]').forEach(el=>el.textContent=isFinite(m)?money(m)+"/mo":"—");
  });
}

// ---------- Config / branding / Discord ----------
function applyDiscord(url){if(!url)return;$$(".discord-cta").forEach(a=>a.href=url);const d=$("#drawer-discord");if(d)d.href=url}
async function loadConfig(){try{const d=await fetch("/api/config").then(r=>r.json());config=d;
  categories=(d.categories||[]).sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name));
  products={};(d.products||[]).forEach(p=>products[p.id]=p);
  if(d.announcement){const bar=$("#announcement-bar");bar.hidden=false;$("#announcement-text").textContent=d.announcement;$("#announcement-copy").textContent=d.announcement}else $("#announcement-bar").hidden=true;
  if(d.logoUrl){["nav-logo","footer-logo"].forEach(id=>{const el=document.getElementById(id);if(el){el.src=d.logoUrl+"?v="+Date.now();el.hidden=false}})}
  if(d.backgroundUrl){document.body.classList.add("has-custom-bg");document.body.style.setProperty("--custom-bg",`url("${d.backgroundUrl}?v=${Date.now()}")`)}
  applyDiscord(d.discordInvite);
  renderDrawerCats();renderRoute();renderCart();fillFacts();
}catch(e){const target=routeCatId?$("#category-detail"):$("#category-cards");target.innerHTML='<p class="shop-empty" id="shop-loading">Could not load hosting plans. Please refresh to try again.</p>'}finally{window.__xgReady=true;document.dispatchEvent(new Event("xgen:ready"))}}

// ---------- Maintenance Mode: polled live from the database (no redeploy). The server also rejects orders while ON. ----------
let maintOn=false;
function applyMaintenance(m){const on=!!(m&&m.enabled),scr=$("#maintenance-screen");if(!scr)return;const fs=$("#foot-status");if(fs){fs.textContent=on?"Shop under maintenance":"Shop online · orders open";fs.parentElement.classList.toggle("off",on)}
  if(on){$("#maint-message").textContent=m.message||"We are performing scheduled maintenance. Please check back soon.";$$(".overlay.show").forEach(o=>o.classList.remove("show"));closeDrawer()}
  if(on===maintOn&&!on)return;const was=maintOn;maintOn=on;scr.hidden=!on;document.documentElement.classList.toggle("maint-lock",on);
  $$("body > :not(#maintenance-screen):not(script):not(#toast)").forEach(el=>{if(on)el.setAttribute("inert","");else el.removeAttribute("inert")});
  if(on&&!was)scr.querySelector(".maint-discord").focus({preventScroll:true})}
async function refreshMaintenance(){try{const r=await fetch("/api/maintenance",{cache:"no-store"});if(!r.ok)return;applyMaintenance(await r.json())}catch{}}
refreshMaintenance();setInterval(refreshMaintenance,15000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshMaintenance()});

// Refresh the active announcement periodically so admin edits appear without a site redeploy.
async function refreshAnnouncement(){try{const r=await fetch("/api/announcement",{cache:"no-store"});const d=await r.json();const bar=$("#announcement-bar");if(d.text){bar.hidden=false;$("#announcement-text").textContent=d.text;$("#announcement-copy").textContent=d.text}else bar.hidden=true}catch{}}
setInterval(refreshAnnouncement,60000);

if(routeCatId){$("#view-home").hidden=true;$("#view-category").hidden=false}
renderCart();loadConfig();

$$("[data-copy]").forEach(b=>b.onclick=()=>{copyText(b.dataset.copy);b.textContent="Copied";setTimeout(()=>b.textContent="Copy",1600)});
