"use strict";
const $ = s => document.querySelector(s);
const {matches,studies} = atlante;
const modal = $("#detail"), zoom = $("#zoom"), query = $("#query");
const files = m => "poster/"+m.file+".svg";
const title = m => m.a+" / "+m.b+" · "+m.year;
const year = m => m.year.match(/\d{4}(?:–\d{4})?/)[0];
const played = m => m.games.filter(g=>g[1]).length;
const norm = s => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-z0-9]+/g," ").trim();
const tag = (name,txt,cls) => {
  const x = document.createElement(name);
  if (txt!==undefined) x.textContent = txt;
  if (cls) x.className = cls;
  return x;
};
const gameName = label => (label[0]==="R" ? "Spareggio rapid " : label[0]==="S" ? "Spareggio classico " : "Partita ")+label.replace(/^([RS]|0)/,"");
const posterURL = (m,g) => "#"+m.id+(g!==null ? "/"+g : "");
const exampleList = [["1972","06"],["1886","01"],["1985","16"],["2000","02"],["2016","R4"],["2024","14"],["2026","13"]];
let current, group=matches, activeGame=null, exampleIndex=0, selected=0, selectedStudy=0;
let diagram=null, requestId=0, which="both";
const periods=["Tutti","1886–1937","1951–1990","1993–2004","2006–2026"];
const studyGroups=["Reykjavík 1972","Profili del 1886","Panoramiche"];
const cache=new Map();

// Le partite restano nei poster originali. Si caricano solo quelli aperti.
function loadPoster(m) {
  if (!cache.has(m.id)) {
    if (cache.size>=4) cache.delete(cache.keys().next().value);
    const task = fetch(files(m)).then(r=>{
      if(!r.ok) throw Error(r.status);
      return r.text();
    }).then(text=>{
      const xml = new DOMParser().parseFromString(text,"image/svg+xml");
      const games = Array.from(xml.querySelectorAll("g[data-phase]"));
      if (games.length!==m.games.length) throw Error("Poster incompleto");
      return games;
    }).catch(err=>{cache.delete(m.id);throw err;});
    cache.set(m.id,task);
  }
  return cache.get(m.id);
}
function svgTag(name,attrs,txt) {
  const e=document.createElementNS("http://www.w3.org/2000/svg",name);
  for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);
  if (txt) e.textContent=txt;
  return e;
}
function makeBoard(root,m,index,game,cover=false) {
  const label=m.games[index][0];
  const text=Array.from(game.children).filter(x=>x.localName==="text").map(x=>x.textContent);
  const win=text.at(game.dataset.forfeit==="true" ? -1 : -2);
  if (!cover) {
    const winner=[m.a,m.b].find(n=>win.startsWith(n.toUpperCase()));
    $("#result").textContent=gameName(label)+" · "+(winner ? "Vince "+winner+(m.games[index][1] ? "" : " per forfait") : "Patta");
  }
  if (game.dataset.forfeit==="true") {
    root.replaceChildren(tag("p","Nessuna mossa","eyebrow"));
    return null;
  }
  const points=game.querySelectorAll('circle[fill="#CEC7BA"]');
  const x=+points[0].getAttribute("cx"), y=+points[0].getAttribute("cy"), unit=+points[1].getAttribute("cx")-x;
  const svg=svgTag("svg",{viewBox:"-0.7 -0.5 9.2 9.1",role:"img","aria-label":title(m)+" · "+gameName(label)});
  for(let i=0;i<8;i++){
    for(let j=0;j<8;j++){
      if ((i+j)%2) svg.append(svgTag("rect",{x:i,y:j,width:1,height:1,class:"square"}));
      svg.append(svgTag("circle",{cx:i+.5,cy:j+.5,r:.018,class:"point"}));
    }
    svg.append(svgTag("text",{x:-.32,y:i+.5,class:"coord"},String(8-i)));
    svg.append(svgTag("text",{x:i+.5,y:8.32,class:"coord"},"abcdefgh"[i]));
  }
  for(const [a,b] of [[0,0],[8,0],[8,8],[0,8]]){
    svg.append(svgTag("path",{d:"M"+a+" "+b+"h"+(a?-.22:.22)+" M"+a+" "+b+"v"+(b?-.22:.22),stroke:"#6e8185","stroke-width":.017,"stroke-linecap":"butt"}));
  }
  const drawing=svgTag("g",{transform:"translate(.5 7.5) scale("+(1/unit)+") translate("+(-x)+" "+(-y)+")"});
  svg.append(drawing);
  const layers=[],turns=[];
  const attach=(e,side,step)=>{
    drawing.append(e);
    layers.push({e,side,step});
  };
  const sideOf=c=>c==="#BB4935"?"a":"b";
  for(const child of game.children) {
    if(child.localName==="path" && child.querySelector("title")){
      const name=child.querySelector("title").textContent;
      const side=sideOf(child.getAttribute("stroke"));
      if(!name.endsWith("(torre)")) turns.push(name);
      const path=child.cloneNode(true);
      path.setAttribute("class","curve");
      path.setAttribute("stroke-width",+path.getAttribute("stroke-width")*(cover?1.18:1));
      path.setAttribute("opacity",Math.min(.94, +path.getAttribute("opacity")*(cover?2.45:1.9)));
      path.style.setProperty("--thick",String(.067*unit));
      attach(path,side,turns.length);
    } else if (child.localName==="circle" && child.hasAttribute("stroke")){
      const capture=child.cloneNode(false);
      capture.setAttribute("opacity",".78");
      attach(capture,sideOf(child.getAttribute("stroke")),turns.length);
    } else if(child.localName==="g" && child.hasAttribute("data-fen")){
      for (const piece of child.children) {
        const node=piece.cloneNode(true);
        const side=node.getAttribute("data-player")===m.a?"a":"b";
        for(const p of node.querySelectorAll("path")) p.setAttribute("opacity",".42");
        attach(node,side,turns.length);
      }
    }
  }
  if(turns.length!==m.games[index][1]) throw Error("Numero di mosse incoerente");
  root.replaceChildren(svg);
  return {turns,layers};
}

async function example(delta) {
  exampleIndex=(exampleIndex+delta+exampleList.length)%exampleList.length;
  const [id,code]=exampleList[exampleIndex];
  const m=matches.find(x=>x.id===id);
  const pos=m.games.findIndex(x=>x[0]===code);
  const link=posterURL(m,code);
  $("#example").href=$("#caption").href=link;
  $("#example").setAttribute("aria-label","Esplora "+gameName(code)+" · "+title(m));
  $("#caption .red").textContent=m.a;
  $("#caption .blue").textContent=m.b;
  $("#caption .meta").textContent=(m.city.length>18?"":m.city+", ")+year(m)+" · "+gameName(code);
  const wrap=$("#heroBoard");
  if (delta) wrap.replaceChildren();
  try{
    const games=await loadPoster(m);
    if($("#example").hash===link) makeBoard(wrap,m,pos,games[pos],true);
  }catch{
    if($("#example").hash===link && !wrap.children.length) wrap.append(image("miniature/"+m.file+".jpg",title(m)));
  }
}
$("#prev").onclick=()=>example(-1);
$("#next").onclick=()=>example(1);
example(0);

function image(src,alt=""){
  const img=new Image();
  img.alt=alt;
  img.loading="lazy";
  img.src=src;
  return img;
}
function buttons(id,labels,active,select) {
  const el=$(id);
  el.replaceChildren(...labels.map((l,i)=>{
    const b=tag("button",l);
    b.setAttribute("aria-pressed",i===active);
    b.onclick=()=>{
      for (const k of el.children) k.setAttribute("aria-pressed",k===b);
      select(i);
    };
    return b;
  }));
}
function card(label,src,href){
  const a=tag("a",undefined,"card");
  a.href=href;
  const frame=tag("span",undefined,"thumb");
  frame.append(image(src));
  a.append(frame,tag("b",label));
  return a;
}
let visible=matches;
function filter(){
  const terms=norm(query.value).split(" ");
  visible=matches.filter((m,i)=>{
    const period=i<16?1:i<33?2:i<37?3:4;
    const search=norm(title(m)+" "+m.city);
    return (!selected || period===selected) && terms.every(t=>search.includes(t));
  });
  $("#empty").hidden=visible.length!==0;
  $("#total").textContent=visible.length;
  $("#collection").replaceChildren(...visible.map(m=>{
    const a=card(m.a+" / "+m.b,"miniature/"+m.file+".jpg","#"+m.id);
    const info=tag("small");
    info.append(tag("span",year(m),"year")," · "+played(m)+" partite");
    a.append(info);
    return a;
  }));
}
buttons("#periods",periods,0,i=>{selected=i;filter();});
query.oninput=filter;
$("#reset").onclick=()=>{query.value="";$("#periods button").click();query.focus();};
filter();
function showStudies(){
  $("#studies").replaceChildren(...studies.map((s,i)=>{
    if((i<6?0:i<8?1:2)!==selectedStudy) return null;
    const a=card(s.title,s.src,s.src);
    a.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();enlarge(s.src,s.title);
    };
    return a;
  }).filter(Boolean));
}
buttons("#studyFilters",studyGroups,0,i=>{selectedStudy=i;showStudies();});
showStudies();
function menu(on){
  $("#nav").classList.toggle("show",on);
  $("#mobile").setAttribute("aria-expanded",on);
}
$("#mobile").onclick=()=>menu(!$("#nav").classList.contains("show"));
$("#nav").onclick=()=>menu(false);

function progress(){
  if(!diagram)return;
  const count=+$("#move").value;
  const total=diagram.turns.length;
  for(const {e,step,side} of diagram.layers){
    e.style.display=step<=count && (which==="both" || which===side) ? "" : "none";
  }
  $("#san").textContent=diagram.turns[count-1] || "Inizio partita";
  $("#step").textContent=count+" / "+total;
  $("#move").setAttribute("aria-valuetext",$("#san").textContent);
  $("#less").disabled=count===0;
  $("#more").disabled=count===total;
  $("#pA").setAttribute("aria-pressed",which!=="b");
  $("#pB").setAttribute("aria-pressed",which!=="a");
}
$("#move").oninput=progress;
function stepBy(d){$("#move").value=Number($("#move").value)+d;progress();}
$("#less").onclick=()=>stepBy(-1);
$("#more").onclick=()=>stepBy(1);
function toggle(side){
  which=which==="both"?(side==="a"?"b":"a"):"both";
  progress();
}
$("#pA").onclick=()=>toggle("a");
$("#pB").onclick=()=>toggle("b");

async function display(m,index){
  const first=!modal.open;
  const seq=++requestId;
  current=m;
  activeGame=index;
  diagram=null;
  which="both";
  const single=index!==null;
  $("#whole").setAttribute("aria-pressed",!single);
  $("#part").setAttribute("aria-pressed",single);
  $("#posterInfo").hidden=$("#print").hidden=single;
  $("#controls").hidden=$("#single").hidden=!single;
  $("#before").hidden=$("#after").hidden=group.length===1;
  $("#number").textContent="Match "+m.file.slice(0,2)+" / "+matches.length;
  $("#save").href=files(m);
  $("#place").textContent=m.city+" · "+m.year;
  $("#names").replaceChildren(tag("span",m.a,"red"),tag("span",m.b,"blue"));
  $("#scores").replaceChildren();
  for(const [label,score] of [["Classiche",m.score],["Rapid",m.rapid]]){
    if (!score)continue;
    const block=tag("div");
    block.append(tag("small",label),score);
    $("#scores").append(block);
  }
  $("#outcome").textContent=m.outcome;
  $("#recap").textContent=played(m)+" partite giocate"+(m.rapid?", di cui "+m.games.filter(g=>g[0].startsWith("R")).length+" spareggi rapid":"")+". "+
    (m.games.length>played(m)?"Una scheda vuota indica il forfait. ":"")+"Tavola originale in formato 50 × 70 cm.";
  document.title=title(m)+" · Atlante delle mosse";
  if(!single){
    $("#print img").src=files(m);
    $("#print img").alt="Poster di "+title(m);
  }else{
    $("#games").replaceChildren(...m.games.map(([code,count],i)=>new Option(gameName(code)+(count?"":" · Forfait"),String(i))));
    $("#games").value=String(index);
    $("#pA").textContent=m.a;$("#pB").textContent=m.b;
    $("#timeline").hidden=true;
    $("#noMoves").hidden=!!m.games[index][1];
    $("#drawing").replaceChildren(tag("p","Caricamento…"));
    $("#result").textContent="";
  }
  if(first) modal.showModal();
  modal.scrollTop=0;
  if(!single) return;
  try {
    const games=await loadPoster(m);
    if(seq!==requestId||!modal.open)return;
    diagram=makeBoard($("#drawing"),m,index,games[index]);
    if(diagram){
      $("#timeline").hidden=false;
      $("#move").max=diagram.turns.length;
      $("#move").value=diagram.turns.length;
      progress();
    }
  } catch {
    if(seq===requestId) $("#drawing").replaceChildren(tag("p","Impossibile caricare le mosse. Riapri la scheda o scarica il poster."));
  }
}
function go(m,index,add=false){
  const code=index===null?null:m.games[index][0];
  const hash=posterURL(m,code);
  if(add) history.pushState({atlas:true},"",hash);
  else history.replaceState(history.state,"",hash);
  display(m,index);
}
function pick(index){go(current,index===null?null:(index+current.games.length)%current.games.length);}
function nextMatch(direction){
  const m=group[(group.indexOf(current)+direction+group.length)%group.length];
  go(m,activeGame===null?null:0);
}
$("#before").onclick=()=>nextMatch(-1);
$("#after").onclick=()=>nextMatch(1);
$("#whole").onclick=()=>pick(null);
$("#part").onclick=$("#explore").onclick=()=>pick(activeGame??0);
$("#games").onchange=e=>pick(+e.target.value);
$("#backGame").onclick=()=>pick(activeGame-1);
$("#nextGame").onclick=()=>pick(activeGame+1);
$("#print").onclick=()=>enlarge(files(current),title(current));
function route(hash){
  const [id,code]=hash.slice(1).split("/");
  const m=matches.find(x=>x.id===id);
  if(!m)return null;
  const index=m.games.findIndex(g=>g[0]===code);
  return [m,index<0?null:index];
}
function restore(){
  const target=route(location.hash);
  zoom.close();
  if(target){
    if(!group.includes(target[0]))group=matches;
    display(...target);
  }else{
    modal.close();
    document.title="Atlante delle mosse · Chess Move Atlas";
  }
}
function closeMatch(){
  if(history.state?.atlas)history.back();
  else{
    history.replaceState(null,"",location.pathname+location.search);
    restore();
  }
}
$("#close").onclick=closeMatch;
modal.oncancel=e=>{e.preventDefault();closeMatch();};
modal.onclick=e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMatch();
};
document.addEventListener("click",e=>{
  const link=e.target.closest("a[href^='#']");
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
  const target=route(link.hash);
  if(!target)return;
  e.preventDefault();
  group=link.classList.contains("card")?visible:matches;
  go(...target,true);
});
window.addEventListener("hashchange",restore);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")menu(false);
  if(!modal.open||zoom.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches("input,select"))return;
  const delta=e.key==="ArrowLeft"?-1:e.key==="ArrowRight"?1:0;
  if(!delta)return;
  if(activeGame===null)nextMatch(delta);else pick(activeGame+delta);
});

const pan=$("#pan"), enlarged=$("#pan img");
let factor=1;
function scale(n){
  const x=(pan.scrollLeft+pan.clientWidth/2)/Math.max(pan.scrollWidth,1);
  const y=(pan.scrollTop+pan.clientHeight/2)/Math.max(pan.scrollHeight,1);
  factor=Math.max(1,Math.min(n,6));
  const fit=Math.min(pan.clientWidth,pan.clientHeight*enlarged.naturalWidth/enlarged.naturalHeight);
  enlarged.style.width=Math.floor(fit*factor)+"px";
  enlarged.classList.toggle("big",factor!==1);
  pan.scrollLeft=x*pan.scrollWidth-pan.clientWidth/2;
  pan.scrollTop=y*pan.scrollHeight-pan.clientHeight/2;
  $("#minusZoom").disabled=factor<=1;
  $("#plusZoom").disabled=factor>=6;
}
function enlarge(src,label){
  $("#zoomTitle").textContent=label;
  enlarged.alt=label;
  enlarged.onload=()=>scale(1);
  enlarged.src=src;
  zoom.showModal();
  if(enlarged.complete&&enlarged.naturalWidth)scale(1);
}
$("#plusZoom").onclick=()=>scale(factor+1);
$("#minusZoom").onclick=()=>scale(factor-1);
$("#exitZoom").onclick=()=>zoom.close();
enlarged.onclick=()=>scale(factor===1?2:1);
window.addEventListener("resize",()=>{if(zoom.open)scale(factor);});
restore();
