// Where the Crate Listens: how many club members live in each city, from the City column on the Rotation tab of
// Nathan's sheet (?map=1). Counts only, never names. The map is the lower 48 (us-map.json, an Albers projection
// made with d3-geo from us-atlas); cities elsewhere still show in the list under it. Kept a day per visit.
safe("club map",()=>{const S=$("s-map");if(!S||typeof SHEET_URL==="undefined"||!SHEET_URL)return;
const get=async()=>{const c=store.get("ac.map",null),q=new URLSearchParams(location.search).has("map");if(c&&c.d&&!q&&Date.now()-c.t<864e5)return c.d;if(LITE)return c?c.d:null;
 try{const d=await(await fetch(SHEET_URL+"?map=1",{cache:"no-store"})).json();if(d&&Array.isArray(d.cities)){store.set("ac.map",{t:Date.now(),d});return d}}catch(e){}return c?c.d:null};
const R=Math.PI/180,y0=29.5*R,sy0=Math.sin(y0),n=(sy0+Math.sin(45.5*R))/2,c0=1+sy0*(2*n-sy0),r0=Math.sqrt(c0)/n;
const proj=(m,lng,lat)=>{const l=(lng+96)*R*n,r=Math.sqrt(c0-2*n*Math.sin(lat*R))/n;return[m.k*r*Math.sin(l)+m.dx,m.dy-m.k*(r0-r*Math.cos(l))]};
const go=async()=>{const d=await get();const C=(d&&d.cities||[]).filter(x=>x&&typeof x.c==="string"&&x.n>0).map(x=>({c:x.c.slice(0,60),n:Math.min(999,x.n|0),lat:+x.lat,lng:+x.lng}));if(!C.length)return;
 const m=await(await fetch("us-map.json")).json();C.sort((p,q)=>q.n-p.n||(p.c<q.c?-1:1));const tot=C.reduce((a,x)=>a+x.n,0);
 // nearby cities (Raleigh and Durham, say) share one bubble with their total, so a small one can't hide a big one
 const pts=C.filter(x=>x.lat>24&&x.lat<50&&x.lng>-125&&x.lng<-66).map(x=>({...x,p:proj(m,x.lng,x.lat)})),on=[];
 pts.forEach(x=>{const g=on.find(b=>Math.hypot(b.p[0]-x.p[0],b.p[1]-x.p[1])<70);if(g){g.n+=x.n;g.c+=" + "+x.c}else on.push({...x})});
 on.forEach(x=>x.r=16+11*Math.sqrt(x.n));on.sort((p,q)=>q.r-p.r);
 const label=`Map of the US: ${C.map(x=>`${x.c}, ${x.n}`).join("; ")}.`;
 $("mapV").innerHTML=`<svg viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="${esc(label)}"><path class="mpl" d="${m.land}"/><path class="mpi" d="${m.inner}"/>${on.map(x=>`<g class="mpb"><circle cx="${x.p[0].toFixed(1)}" cy="${x.p[1].toFixed(1)}" r="${x.r.toFixed(1)}"><title>${esc(x.c)}: ${x.n}</title></circle><text x="${x.p[0].toFixed(1)}" y="${x.p[1].toFixed(1)}" font-size="${Math.round(x.r*.9+6)}">${x.n}</text></g>`).join("")}</svg>`;
 $("mapL").innerHTML=C.map(x=>`<li><b>${x.n}</b> ${esc(x.c)}</li>`).join("");
 $("mapE").textContent=`${tot} member${tot===1?"":"s"} in ${C.length} cit${C.length===1?"y":"ies"}`;S.hidden=false};
// only once the stats area is nearly on screen (or right away if the browser can't tell)
const near=$("nums")||document.body,io=window.IntersectionObserver?new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go().catch(()=>{})}},{rootMargin:"900px"}):null;
io?io.observe(near):go().catch(()=>{})});
