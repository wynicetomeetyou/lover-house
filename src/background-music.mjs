const preference='lover-house-music-paused';

export function backgroundMusic(audio,button){
  let pausedByVisitor=false, needsGesture=false;
  try{pausedByVisitor=localStorage.getItem(preference)==='true';}catch{}
  audio.volume=.38;

  function sync(){
    const playing=!audio.paused&&!audio.ended;
    const label=playing?'暂停音乐':'开启音乐';
    button.setAttribute('aria-pressed',String(playing));
    button.setAttribute('aria-label',label);
    button.title=label;
  }

  function play(){
    needsGesture=false;
    audio.play().catch(error=>{
      needsGesture=!pausedByVisitor&&error.name==='NotAllowedError';
      sync();
    });
  }

  function resumeAfterGesture(event){
    if(event.type==='keydown'&&event.code==='KeyM')return;
    if(event.isTrusted&&needsGesture&&audio.paused&&!button.contains(event.target))play();
  }

  button.addEventListener('click',()=>{
    pausedByVisitor=!audio.paused;
    try{localStorage.setItem(preference,String(pausedByVisitor));}catch{}
    if(pausedByVisitor)audio.pause();
    else play();
    sync();
  });
  document.addEventListener('click',resumeAfterGesture,true);
  document.addEventListener('keydown',resumeAfterGesture,true);
  for(const event of ['playing','pause','error'])audio.addEventListener(event,sync);
  return ()=>{if(!pausedByVisitor)play();};
}
