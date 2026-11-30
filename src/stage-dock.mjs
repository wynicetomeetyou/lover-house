const gap=14, peek=18, snapDistance=36;
const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));

export function placeDock(view,size,center,edge){
  const right=view.width-size.width-gap,bottom=view.height-size.height-gap;
  const x=edge==='left'?gap:edge==='right'?right:center.x*view.width-size.width/2;
  const y=edge==='top'?gap:edge==='bottom'?bottom:center.y*view.height-size.height/2;
  return {x:clamp(x,gap,right),y:clamp(y,gap,bottom)};
}

export function snapDockEdge(view,size,{x,y}){
  const distances=[['left',x],['right',view.width-size.width-x],['top',y],['bottom',view.height-size.height-y]];
  const nearest=distances.reduce((a,b)=>b[1]<a[1]?b:a);
  return nearest[1]<=snapDistance?nearest[0]:null;
}

export function createStageDock(stage){
  const dock=stage.querySelector('#stageDock'),tools=stage.querySelector('#stageTools');
  const grip=stage.querySelector('#stageGrip'),panel=stage.querySelector('#scenePanel');
  let center={x:.5,y:1},edge='bottom',position,metrics;
  let timer,hovered=false,drag,suppressClick=false;

  function measure(){
    const height=stage.clientHeight;
    const safeBottom=parseFloat(getComputedStyle(dock).scrollMarginBottom)||gap;
    return {height,view:{width:stage.clientWidth,height:height-Math.max(0,safeBottom-gap)},
      size:{width:dock.offsetWidth,height:dock.offsetHeight}};
  }

  function moveTo(next,{view,size,height}){
    position=next;
    const {x,y}=position;
    dock.style.left=x+'px';
    dock.style.top=y+'px';
    dock.style.setProperty('--tuck-x',(edge==='left'?peek-x-size.width:edge==='right'?view.width-peek-x:0)+'px');
    dock.style.setProperty('--tuck-y',(edge==='top'?peek-y-size.height:edge==='bottom'?height-peek-y:0)+'px');
    dock.dataset.edge=edge??'free';
  }

  function positionPanel(){
    if(panel.hidden||!position||!metrics.size.width)return;
    const {view,size,height}=metrics,{x,y}=position;
    const below=view.height-y-size.height-gap,above=y-gap;
    const openDown=below>above;
    const left=clamp(x+(size.width-panel.offsetWidth)/2,gap,view.width-panel.offsetWidth-gap);
    panel.style.left=left+'px';
    panel.style.top=openDown?y+size.height+8+'px':'auto';
    panel.style.bottom=openDown?'auto':height-y+8+'px';
    panel.style.maxHeight=Math.max(0,(openDown?below:above)-8)+'px';
  }

  function layout(){
    if(drag?.moved)return;
    metrics=measure();
    if(!metrics.size.width)return;
    moveTo(placeDock(metrics.view,metrics.size,center,edge),metrics);
    positionPanel();
  }

  function reveal(){
    clearTimeout(timer);
    dock.dataset.tucked='false';
    tools.inert=false;
    grip.hidden=true;
    if(!position)layout();
    timer=setTimeout(()=>{
      if(!edge||drag||!panel.hidden||hovered||tools.querySelector(':focus-visible'))return;
      dock.dataset.tucked='true';
      tools.inert=true;
      grip.hidden=false;
    },10000);
  }

  for(const type of ['pointerenter','pointerleave']){
    dock.addEventListener(type,event=>{
      if(event.pointerType!=='mouse')return;
      hovered=type==='pointerenter';
      reveal();
    });
  }
  dock.addEventListener('focusout',event=>{
    if(dock.dataset.tucked==='false'&&!dock.contains(event.relatedTarget))reveal();
  });
  grip.addEventListener('click',()=>{
    reveal();
    stage.querySelector('#tourSwitch').focus({preventScroll:true});
  });

  dock.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    suppressClick=false;
    if(dock.dataset.tucked==='true')return;
    const {clientX,clientY,pointerId}=event;
    drag={id:pointerId,x:clientX,y:clientY,start:{...position},moved:false};
  });
  document.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved){
      if(Math.hypot(dx,dy)<6)return;
      drag.moved=true;
      dock.dataset.dragging='true';
      dock.setPointerCapture(drag.id);
      suppressClick=true;
    }
    const {view,size}=metrics;
    const desired={x:(drag.start.x+dx+size.width/2)/view.width,y:(drag.start.y+dy+size.height/2)/view.height};
    moveTo(placeDock(view,size,desired,null),metrics);
  },{passive:true});
  for(const type of ['pointerup','pointercancel']){
    document.addEventListener(type,event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const moved=drag.moved;
      drag=null;
      if(moved&&type==='pointerup'){
        const {view,size}=metrics;
        edge=snapDockEdge(view,size,position);
        center={x:(position.x+size.width/2)/view.width,y:(position.y+size.height/2)/view.height};
      }
      delete dock.dataset.dragging;
      layout();
      reveal();
    });
  }
  dock.addEventListener('click',event=>{
    if(!suppressClick||!event.detail)return;
    suppressClick=false;
    event.preventDefault();
    event.stopImmediatePropagation();
  },true);

  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  observer.observe(dock);
  layout();
  return {reveal,positionPanel};
}
