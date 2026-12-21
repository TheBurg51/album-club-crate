// Where the Music Comes From: a world map of where the club's albums' artists are from (notes.json "o", placed with
// places.json, drawn on world-map.json: an Equal Earth projection made with d3-geo from world-atlas). Places close
// together share a bubble; tap one to see which places it holds. Under the map: countries for the world view, states and
// provinces for North America and Australia, and countries (England and Scotland on their own) for Europe.
safe("artist map",()=>{const S=$("s-wmap");if(!S)return;
const A1=1.340264,A2=-0.081106,A3=0.000893,A4=0.003796,M=Math.sqrt(3)/2,R=Math.PI/180;
const proj=(m,lng,lat)=>{const l=Math.asin(M*Math.sin(lat*R)),l2=l*l,l6=l2*l2*l2;return[m.k*lng*R*Math.cos(l)/(M*(A1+3*A2*l2+l6*(7*A3+9*A4*l2)))+m.dx,m.dy-m.k*l*(A1+A2*l2+l6*(A3+A4*l2))]};
const go=async()=>{const [N,P,m]=await Promise.all(["notes.json","places.json","world-map.json"].map(u=>fetch(u).then(r=>r.json())));
 // albums heard so far (this week's join next Sunday), so the count matches "albums heard" in the numbers above
 const al=A.filter((x,i,a)=>a.findIndex(y=>y.t===x.t&&y.a===x.a)===i);
 const pts=[],hits=[];let n=0;
 al.forEach(x=>{const o=N[x.t+"|"+x.a]&&N[x.t+"|"+x.a].o,p=o&&P[o];if(!p)return;n++;
  hits.push(p.ll.map((ll,j)=>({c:p.c,r:(p.r&&p.r[j])||p.c})));
  p.ll.forEach((ll,j)=>{const f=pts.find(z=>z.o===o&&z.j===j);f?f.n++:pts.push({o,j,n:1,p:proj(m,ll[1],ll[0])})})});
 if(!n)return;
 pts.sort((p,q)=>q.n-p.n);
 const EU=new Set(["United Kingdom","Ireland","France","Germany","Iceland","Sweden","Norway","Denmark","Finland","Netherlands","Belgium","Spain","Portugal","Italy","Switzerland","Austria","Poland"]);
 // each view: its map window [west, south, east, north], what the list under it counts, and that list's label
 const VIEWS=[["World",null,h=>h.c,"By country"],["North America",[-128,22,-62,54],h=>/^(United States|Canada)$/.test(h.c)&&h.r,"By state and province"],["Europe",[-25,35,25,67],h=>EU.has(h.c)&&h.r,"By country"],["Australia",[112,-44,155,-10],h=>h.c==="Australia"&&h.r,"By state"]];
 const tally=vi=>{const by=new Map(),key=VIEWS[vi][2];hits.forEach(hs=>new Set(hs.map(key).filter(Boolean)).forEach(k=>by.set(k,(by.get(k)||0)+1)));return[...by].sort((p,q)=>q[1]-p[1]||(p[0]<q[0]?-1:1))};
 const cs=tally(0);
 // long lists (North America has 20+ states) show the top 8 with a button for the rest, so switching views doesn't jump the page
 const list=(vi,all)=>{const t=tally(vi),cut=all||t.length<=10?t.length:8;$("wmapLH").textContent=VIEWS[vi][3];
  $("wmapL").innerHTML=t.slice(0,cut).map(([c,k])=>`<li><b>${k}</b> ${esc(c)}</li>`).join("")+(cut<t.length?`<li class="wmm"><button type="button" class="wlink" data-all="${vi}">+ ${t.length-cut} more</button></li>`:"")};
 $("wmapL").onclick=e=>{const b=e.target.closest("[data-all]");if(b){list(+b.dataset.all,true);const li=$("wmapL").children[8];if(li){li.tabIndex=-1;li.focus()}}};
 $("wmapP").innerHTML=`<summary>Every place (${pts.length})</summary><ul>${pts.map(x=>`<li><b>${x.n}</b> ${esc(x.o.replace(/, and /," & "))}</li>`).join("")}</ul>`;
 list(0);
 $("wmapE").textContent=`${n} albums from ${cs.length} countr${cs.length===1?"y":"ies"}`;
 $("wmapT").innerHTML=VIEWS.map(([v],i)=>`<button type="button" aria-pressed="${i?"false":"true"}" data-v="${i}">${v}</button>`).join("");
 const cap=$("wmapC");let cl=[];
 const draw=vi=>{const bb=VIEWS[vi][1];let box=[0,0,m.w,m.h];
  if(bb){const a=proj(m,bb[0],bb[3]),b=proj(m,bb[2],bb[1]),c=proj(m,bb[0],bb[1]),d=proj(m,bb[2],bb[3]);const x0=Math.min(a[0],c[0]),x1=Math.max(b[0],d[0]),y0=Math.min(a[1],d[1]),y1=Math.max(b[1],c[1]);
   let w=x1-x0,h=y1-y0;const ar=m.w/m.h;if(w/h<ar){const nw=h*ar;box=[x0-(nw-w)/2,y0,nw,h]}else{const nh=w/ar;box=[x0,y0-(nh-h)/2,w,nh]}}
  const z=m.w/box[2];
  // places within ~250 km (at world size; closer when zoomed in) share a bubble, named after the biggest one
  cl=[];pts.forEach(x=>{const g=cl.find(b=>Math.hypot(b.p0[0]-x.p[0],b.p0[1]-x.p[1])<6.5/z);if(g){g.n+=x.n;g.m.push(x)}else cl.push({p0:x.p,p:[...x.p],n:x.n,m:[x]})});
  cl.forEach(c=>{c.r=(5+3.6*Math.sqrt(c.n))/Math.sqrt(z);c.name=c.m[0].o.split(",")[0]+(c.m.length>1?" area":"")});cl.sort((p,q)=>q.r-p.r);
  for(let it=0;it<40;it++){let mv=false;for(let i=0;i<cl.length;i++)for(let j=i+1;j<cl.length;j++){const a=cl[i],b=cl[j],dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],d=Math.hypot(dx,dy)||1,need=a.r+b.r+2/z;if(d<need){const k=(need-d)/d;b.p=[b.p[0]+dx*k,b.p[1]+dy*k];mv=true}}if(!mv)break}
  const f=v=>v.toFixed(2),hit=14*box[2]/Math.max(200,$("wmapV").clientWidth||340);   // every bubble is at least ~24px to tap
  $("wmapV").innerHTML=`<svg viewBox="${box.map(f).join(" ")}" role="img" aria-label="${esc(`Map (${VIEWS[vi][0]}) of where our albums' artists are from: ${cs.map(([c,k])=>`${c}, ${k}`).join("; ")}.`)}"><path class="mpl" d="${m.land}"/><path class="mpi wmi" d="${m.inner}"/>${cl.map((c,i)=>`<g class="mpb wmb" data-i="${i}"><circle class="wmh" cx="${f(c.p[0])}" cy="${f(c.p[1])}" r="${f(Math.max(c.r,hit))}"/><circle cx="${f(c.p[0])}" cy="${f(c.p[1])}" r="${f(c.r)}"><title>${esc(c.name)}: ${c.n}</title></circle>${c.r*Math.sqrt(z)>=9?`<text x="${f(c.p[0])}" y="${f(c.p[1])}" font-size="${f(c.r*.95+3/Math.sqrt(z))}">${c.n}</text>`:""}</g>`).join("")}</svg>`;
  cap.textContent="Tap a bubble to see where."};
 draw(0);
 $("wmapT").onclick=e=>{const b=e.target.closest("button");if(!b)return;Q("#wmapT button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));draw(+b.dataset.v);list(+b.dataset.v)};
 $("wmapV").onclick=e=>{const g=e.target.closest(".wmb");if(!g)return;const c=cl[+g.dataset.i];Q("#wmapV .wmb.on").forEach(x=>x.classList.remove("on"));g.classList.add("on");
  const ms=c.m.map(x=>`${x.o.replace(/, and /," & ")}${c.m.length>1?` (${x.n})`:""}`);cap.textContent=`${c.n} album${c.n===1?"":"s"}: ${ms.slice(0,5).join(" · ")}${ms.length>5?` · and ${ms.length-5} more`:""}`};
 S.hidden=false};
const near=$("nums")||document.body,io=window.IntersectionObserver?new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go().catch(()=>{})}},{rootMargin:"900px"}):null;
io?io.observe(near):go().catch(()=>{})});
