/* Diagram viewer V0 — viewBox navigation, no diagram data changes */
export function initializeDiagramViewer(id) {
  const root = document.getElementById(id);
  if (!root) return;
  const viewport=root.querySelector(".diagram-viewport");
  const svg=viewport?.querySelector(".mermaid svg");
  if (!viewport || !svg || svg.querySelector(".error-icon")) {
    root.querySelectorAll("button[data-view]").forEach(b=>b.disabled=true);
    return;
  }
  const parse=svg.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number);
  if (!parse || parse.length!==4 || !parse.every(Number.isFinite) || parse[2]<=0 || parse[3]<=0) return;
  const original={x:parse[0],y:parse[1],w:parse[2],h:parse[3]};
  let current={...original}, fitBox={...original}, zoom=1, expanded=false, drag=null;
  const anchor=document.createComment("diagram viewer original position");
  root.parentNode.insertBefore(anchor,root);
  const expandBtn=root.querySelector('[data-view="expand"]'), status=root.querySelector("[data-viewer-status]");
  const defaultExpandLabel=expandBtn.textContent;
  const apply=()=>svg.setAttribute("viewBox", [current.x,current.y,current.w,current.h].join(" "));
  const fit=()=>{
    const rect=viewport.getBoundingClientRect();
    const aspect=Math.max(.2,rect.width)/Math.max(.2,rect.height);
    const originalAspect=original.w/original.h;
    const w=originalAspect > aspect ? original.w : original.h*aspect;
    const h=originalAspect > aspect ? original.w/aspect : original.h;
    const pad=1.08;
    fitBox={x:original.x+(original.w-w*pad)/2,y:original.y+(original.h-h*pad)/2,w:w*pad,h:h*pad};
    current={...fitBox};zoom=1;apply();announce("Vue globale ajustée");
  };
  const announce=t=>{if(status)status.textContent=t;};
  const scale=(factor,px,py)=>{
    const rect=viewport.getBoundingClientRect();
    const fx=px === undefined ? 0.5 :Math.min(1,Math.max(0,(px-rect.left)/rect.width));
    const fy=py === undefined ? 0.5 :Math.min(1,Math.max(0,(py-rect.top)/rect.height));
    const next=Math.min(12,Math.max(.65,zoom*factor));
    const ratio=zoom/next;
    const w=current.w*ratio,h=current.h*ratio;
    current={x:current.x+(current.w-w)*fx,y:current.y+(current.h-h)*fy,w,h};
    zoom=next;apply();announce("Zoom "+Math.round(zoom*100)+" %");
  };
  root.querySelector('[data-view="plus"]').addEventListener("click",()=>scale(1.35));
  root.querySelector('[data-view="minus"]').addEventListener("click",()=>scale(1/1.35));
  root.querySelector('[data-view="fit"]').addEventListener("click",fit);
  const close=()=>{expanded=false;root.classList.remove("is-expanded");document.body.classList.remove("diagram-viewer-open");anchor.parentNode.insertBefore(root,anchor.nextSibling);expandBtn.textContent=defaultExpandLabel;expandBtn.setAttribute("aria-pressed","false");requestAnimationFrame(fit);expandBtn.focus();};
  expandBtn.addEventListener("click",()=>{
    if(expanded){close();return;}
    expanded=true;document.body.appendChild(root);root.classList.add("is-expanded");document.body.classList.add("diagram-viewer-open");
    expandBtn.textContent="Fermer";expandBtn.setAttribute("aria-pressed","true");requestAnimationFrame(fit);
  });
  document.addEventListener("keydown",ev=>{
    if(ev.key==="Escape"&&expanded){ev.preventDefault();close();return;}
    if(document.activeElement!==viewport) return;
    if(ev.key==="+"||ev.key==="="){ev.preventDefault();scale(1.35);}
    else if(ev.key==="-"){ev.preventDefault();scale(1/1.35);}
    else if(ev.key==="0"){ev.preventDefault();fit();}
    else if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(ev.key)){
      ev.preventDefault();const step=current.w*.07;const dy=current.h*.07;
      if(ev.key==="ArrowLeft")current.x-=step;
      if(ev.key==="ArrowRight")current.x+=step;
      if(ev.key==="ArrowUp")current.y-=dy;
      if(ev.key==="ArrowDown")current.y+=dy;
      apply();
    }
  });
  viewport.addEventListener("pointerdown",ev=>{
    if(ev.button!==0 || (!expanded&&ev.pointerType==="touch"))return;
    drag={x:ev.clientX,y:ev.clientY,bx:current.x,by:current.y};
    viewport.setPointerCapture(ev.pointerId);viewport.dataset.dragging="true";
  });
  viewport.addEventListener("pointermove",ev=>{
    if(!drag)return;
    const rect=viewport.getBoundingClientRect();
    current.x=drag.bx-(ev.clientX-drag.x)*current.w/rect.width;
    current.y=drag.by-(ev.clientY-drag.y)*current.h/rect.height;
    apply();
  });
  const stop=()=>{drag=null;delete viewport.dataset.dragging;};
  viewport.addEventListener("pointerup",stop);
  viewport.addEventListener("pointercancel",stop);
  viewport.addEventListener("wheel",ev=>{
    if(!ev.ctrlKey&&!ev.metaKey)return;
    ev.preventDefault();scale(ev.deltaY<0?1.12:1/1.12,ev.clientX,ev.clientY);
  },{passive:false});
  const observer=new ResizeObserver(()=>{if(zoom===1)fit()});
  observer.observe(viewport);
  requestAnimationFrame(fit);
}
