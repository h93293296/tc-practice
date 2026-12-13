"use strict";
/* Student practice page. The whole assignment (questions, student id, assignment id, secret token) travels in the link's
   #fragment, which browsers never send to a server. Answers are posted to the endpoint in config.js. No answer keys live here. */
const CFG = window.TC_CONFIG || {};
const app = document.getElementById("app");
function h(tag, attrs, ...kids){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs||{})){
    if(k==="class") e.className=v; else if(k==="text") e.textContent=v;
    else if(k.startsWith("on")) e.addEventListener(k.slice(2),v);
    else if(v===true) e.setAttribute(k,""); else if(v!==false&&v!=null) e.setAttribute(k,v);
  }
  kids.flat().forEach(c=>{ if(c==null) return; e.append(c.nodeType?c:document.createTextNode(String(c))); });
  return e;
}
function dec(t){ try{ t=t.replace(/-/g,"+").replace(/_/g,"/"); while(t.length%4) t+="="; const s=atob(t); const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i); return JSON.parse(new TextDecoder().decode(b)); }catch(e){ return null; } }
const ok=a=>a&&typeof a==="object"&&/^[a-z0-9-]{1,40}$/.test(a.sid||"")&&/^[A-Za-z0-9-]{1,40}$/.test(a.aid||"")&&/^[A-Za-z0-9]{16,64}$/.test(a.tok||"")&&Array.isArray(a.secs);

const b64d=t=>{ t=t.replace(/-/g,"+").replace(/_/g,"/"); while(t.length%4) t+="="; const b=atob(t); const u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; };
function say(title,text){ app.textContent=""; app.append(h("header",{},h("p",{class:"eyebrow",text:"Practice"}),h("h1",{text:title}),h("p",{class:"lead",text:text}))); }
async function start(){
  app.textContent="";
  const m=/^#\/([A-Za-z0-9_-]{12})\.([A-Za-z0-9_-]{22})$/.exec(location.hash);
  if(!m){ say("Open your link","Please open the practice link from your tutor's email. This page cannot be used without it."); return; }
  const id=m[1]; let a=null;
  try{
    const r=await fetch("a/"+id+".json",{cache:"no-store"});
    if(!r.ok){ say("Link not found","This practice link is not valid or has been removed. Ask your tutor for a new one."); return; }
    const j=await r.json();
    const key=await crypto.subtle.importKey("raw",b64d(m[2]),"AES-GCM",false,["decrypt"]);
    const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64d(j.iv),additionalData:new TextEncoder().encode(id)},key,b64d(j.ct));
    a=JSON.parse(new TextDecoder().decode(pt));
  }catch(e){ say("Link not valid","This practice link could not be opened. Please use the exact link from your tutor's email."); return; }
  if(!ok(a)){ say("Link not valid","This practice link could not be opened."); return; }
  if(a.exp && Date.now()>a.exp){ say("Link expired","This practice link has expired. Ask your tutor for a new one."); return; }
  render(a);
}

function render(a){
  const KEY="tc.v2."+a.aid+"."+a.sid;
  let st={answers:{},secs:{},startedAt:null,sent:null};
  try{ const d=JSON.parse(localStorage.getItem(KEY)||"null"); if(d&&d.answers) st=d; }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} };
  app.append(h("header",{},h("p",{class:"eyebrow",text:a.subject||"Practice"}),h("h1",{text:(a.title||"Today's Practice")+" · "+(a.name||"")}),
    h("p",{class:"lead",text:"About "+(a.minutes||15)+" minutes. Answer on your own. If you get stuck, write what you tried and move on."})));
  const done=h("div",{class:"msg ok",role:"status"},h("strong",{text:"Submitted. "}),"Well done! Your tutor will mark it and send tomorrow's practice. You can close this page.");
  const fail=h("div",{class:"msg warn",role:"status"},h("strong",{text:"Could not send. "}),"Your answers are saved on this device. Check your internet and press Submit Answers again.");
  app.append(done,fail);
  const ids=[]; const els={}; let n=0; let t0=null;
  const touch=(qid,val)=>{ if(!t0){t0=Date.now(); if(!st.startedAt) st.startedAt=new Date().toISOString();}
    st.answers[qid]=val; st.secs[qid]=Math.round((Date.now()-t0)/1000)+(st.secs["_base"]||0); save(); upd(); };
  a.secs.forEach(s=>{
    const sec=h("section",{},h("h2",{text:s.title||""}),s.hint?h("p",{class:"hint",text:s.hint}):null);
    if(s.passage) sec.append(h("div",{class:"passage"},h("h3",{text:s.passage.title||""}),h("p",{text:s.passage.text||""})));
    (s.qs||[]).forEach(q=>{
      n++; ids.push(q.id); const name="q-"+q.id; let ctrl;
      if(q.t==="mc"||q.t==="multi"){
        const multi=q.t==="multi"; const cur=st.answers[q.id];
        const sel=new Set(multi?(Array.isArray(cur)?cur:[]):(cur?[cur]:[]));
        ctrl=h("div",{class:"opts",role:multi?"group":"radiogroup","aria-label":"Question "+n,style:"flex-direction:column;gap:0"},
          (q.o||[]).map((o,i)=>{ const id=name+"-"+i;
            const inp=h("input",{type:multi?"checkbox":"radio",name,id,value:o,checked:sel.has(o)});
            inp.addEventListener("change",()=>{ if(multi){ multi_set(q.id,inp.value,inp.checked); } else touch(q.id,inp.value); });
            return h("label",{for:id},inp,o); }));
      } else if(q.t==="short"||q.t==="long"){
        ctrl=h("textarea",{id:name,class:q.t==="long"?"tall":"",autocomplete:"off"}); ctrl.value=st.answers[q.id]||""; ctrl.addEventListener("input",()=>touch(q.id,ctrl.value));
      } else { // fill, num
        const num=q.t==="num";
        ctrl=h("input",{id:name,type:"text",class:"ans",autocomplete:"off",autocapitalize:"off",spellcheck:"false",inputmode:num?"decimal":"text",enterkeyhint:"next"});
        ctrl.value=st.answers[q.id]||""; ctrl.addEventListener("input",()=>touch(q.id,ctrl.value));
      }
      els[q.id]=ctrl;
      sec.append(h("div",{class:"q"},h("div",{class:"qtext"},h("span",{class:"num",text:n+"."}),h("span",{text:q.q})),
        q.t==="mc"||q.t==="multi"?h("p",{class:"hint",style:"margin:0 0 4px 40px",text:q.t==="multi"?"Select all that apply.":"Choose one."}):null,ctrl));
    });
    app.append(sec);
  });
  function multi_set(qid,val,on){ const cur=new Set(Array.isArray(st.answers[qid])?st.answers[qid]:[]); on?cur.add(val):cur.delete(val); touch(qid,[...cur]); }
  const filled=v=>Array.isArray(v)?v.length>0:String(v==null?"":v).trim()!=="";
  const count=h("span",{}),fill=h("i"),btn=h("button",{type:"button",text:"Submit Answers"});
  const bar=h("div",{class:"bar"},h("div",{class:"in"},h("div",{class:"count"},count,h("div",{class:"track"},fill)),btn)); document.body.append(bar);
  function upd(){ const c=ids.filter(i=>filled(st.answers[i])).length; count.textContent=c+" of "+ids.length+" answered"; fill.style.width=(c/ids.length*100)+"%"; }
  function lock(on){ document.querySelectorAll("input,textarea").forEach(e=>e.disabled=on); btn.style.display=on?"none":""; done.classList.toggle("show",on); }
  upd(); if(st.sent){ lock(true); }
  btn.addEventListener("click",async()=>{
    const left=ids.length-ids.filter(i=>filled(st.answers[i])).length;
    if(left>0 && !confirm(left+" question(s) are blank. Submit anyway?")) return;
    btn.disabled=true; btn.textContent="Sending…"; fail.classList.remove("show");
    const payload={tc:2,studentId:a.sid,assignmentId:a.aid,token:a.tok,submittedAt:new Date().toISOString(),startedAt:st.startedAt,
      answered:ids.length-left,total:ids.length,answers:ids.map(i=>({id:i,answer:filled(st.answers[i])?st.answers[i]:null,seconds:st.secs[i]==null?null:st.secs[i]}))};
    let sent=false;
    try{
      const r=await fetch(CFG.endpoint,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({_subject:"[TC-ANSWERS] "+a.sid+" "+a.aid,_captcha:"false",_template:"table",payload:JSON.stringify(payload)})});
      const j=await r.json().catch(()=>({})); sent=r.ok&&String(j.success)!=="false";
    }catch(e){ sent=false; }
    btn.disabled=false; btn.textContent="Submit Answers";
    if(sent){ st.sent=payload.submittedAt; save(); lock(true); } else fail.classList.add("show");
    window.scrollTo({top:0,behavior:"smooth"});
  });
}
start();
if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(()=>{});
