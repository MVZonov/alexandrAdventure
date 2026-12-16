let selectedHero='sanya';
const ALKASH_ICONS={};
function makeAlkashIcon(bg,gut){
  const c=document.createElement('canvas');c.width=96;c.height=96;
  const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,96,96);
  const gr=g.createRadialGradient(48,40,6,48,48,52);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(0,0,0,.25)');
  g.fillStyle=gr;g.fillRect(0,0,96,96);
  g.fillStyle='#d9a37a';g.beginPath();g.arc(48,52,30,0,6.283);g.fill();
  g.fillStyle=gut?'#3a2f4a':'#2c3e5a';g.beginPath();g.arc(48,46,30,Math.PI,0);g.fill();g.fillRect(18,38,60,12);
  g.fillStyle='#1a1418';g.beginPath();g.arc(61,55,4,0,6.283);g.fill();g.beginPath();g.arc(37,55,4,0,6.283);g.fill();
  g.fillStyle='#e0524a';g.beginPath();g.arc(67,65,9,0,6.283);g.fill();
  g.strokeStyle='#7a4a3a';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(40,75);g.lineTo(58,75);g.stroke();
  if(gut){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(18,62,12,22);g.fillRect(66,62,12,22);}
  return c.toDataURL('image/png');
}
function toast(msg){
  const t=$('toast');t.textContent=msg;t.classList.add('show');
  clearTimeout(toast._t);toast._t=setTimeout(function(){t.classList.remove('show');},1700);
}
function updateHudDom(){
  const s=state;if(!s||!s.player||!s.enemy)return;
  const p=s.player,e=s.enemy;
  $('pName').textContent=p.name.toUpperCase();
  $('eName').textContent=e.name.toUpperCase();
  const pFace=$('pFace');if(pFace.getAttribute('src')!==IMG_SRC[p.cfg.face])pFace.src=IMG_SRC[p.cfg.face];
  const eFaceSrc=(IMG_SRC[e.cfg.face]||'');
  const eFace=$('eFace');if(eFaceSrc&&eFace.getAttribute('src')!==eFaceSrc)eFace.src=eFaceSrc;
  $('pHp').style.width=clamp(p.hp/p.maxHp*100,0,100)+'%';
  $('eHp').style.width=clamp(e.hp/e.maxHp*100,0,100)+'%';
  $('pMeter').style.width=clamp(p.meter,0,100)+'%';
  $('eMeter').style.width=clamp(e.meter,0,100)+'%';
  $('pMeterTxt').textContent='СУПЕР '+Math.round(p.meter)+'%';
  $('eMeterTxt').textContent='СУПЕР '+Math.round(e.meter)+'%';
  $('pMeter').parentElement.classList.toggle('full',p.meter>=100);
  $('eMeter').parentElement.classList.toggle('full',e.meter>=100);
  $('pWins').textContent=PIPS[Math.min(2,s.roundsP)];
  $('eWins').textContent=PIPS[Math.min(2,s.roundsE)];
  $('timer').textContent=s.phase==='fight'||s.phase==='ko'?String(Math.ceil(s.timer)):String(Math.ceil(Math.max(0,s.timer)));
  $('matchLabel').textContent='Бой '+(s.matchIdx+1)+'/'+LADDER.length+' · раунд '+(s.roundsP+s.roundsE+1);
  $('btnPause').textContent=s.paused?'▶':'II';
  const comboEl=$('combo');
  if(s.comboShow>=2&&s.comboShowT>0){comboEl.textContent='КОМБО ×'+s.comboShow;comboEl.classList.add('show');}
  else comboEl.classList.remove('show');
  const mb=$('btnMuteFloat');mb.classList.toggle('muted',muted);
}
function updateActionButtons(){
  const s=state;if(!s||!s.player)return;
  const p=s.player,btn=$('btnSuper');
  const ready=p.meter>=100&&!p.ko&&s.phase==='fight';
  btn.disabled=!ready;
  btn.classList.toggle('ready',ready);
  $('superPct').textContent=Math.round(p.meter)+'%';
}
function showFinishBtn(show){$('btnFinish').classList.toggle('hidden',!show);}
function hideFinishBtn(){const b=$('btnFinish');if(b)b.classList.add('hidden');}
function showEnd(mode){
  const s=state,h=s.player;
  $('hud').classList.add('hidden');
  $('screenEnd').classList.remove('hidden');
  if(mode==='victory'){
    $('endBadge').textContent='ПОБЕДА';
    $('endTitle').textContent='Турнир за Бирмаг взят!';
    $('endText').textContent='Турникмэн Вован, Королева Гламура и Босс Виктор повержены. Бар снова ваш, а пятница — спасена!';
    $('endStats').innerHTML='Боец: <b>'+h.cfg.name+'</b> ('+h.cfg.role+')<br>Лучшее комбо: <b>×'+s.bestCombo+'</b><br>Нанесено урона: <b>'+Math.round(s.dmgDealt)+'</b><br>Время турнира: <b>'+formatTime(s.time)+'</b>';
    $('btnEndMain').textContent='Играть снова';
  }else{
    $('endBadge').textContent='НОКАУТ';
    $('endTitle').textContent='Тебя уложили…';
    $('endText').textContent='Бой '+(s.matchIdx+1)+' из '+LADDER.length+' провален: '+LADDER[s.matchIdx].name+' оказался крепче. Бери реванш!';
    $('endStats').innerHTML='Боец: <b>'+h.cfg.name+'</b><br>Соперник: <b>'+LADDER[s.matchIdx].name+'</b><br>Лучшее комбо: <b>×'+s.bestCombo+'</b><br>Раунды: <b>'+s.roundsP+' : '+s.roundsE+'</b>';
    $('btnEndMain').textContent='Реванш';
  }
}
function formatTime(t){const m=Math.floor(t/60),ss=Math.floor(t%60);return m+':'+(ss<10?'0':'')+ss;}

function refreshStartScreen(){
  const wrap=$('heroCards');wrap.innerHTML='';
  Object.keys(HEROES).forEach(function(key){
    const c=HEROES[key];
    const b=document.createElement('button');b.type='button';
    b.className='class-card'+(key===selectedHero?' sel':'');
    b.innerHTML='<img alt="'+c.name+'" src="'+IMG_SRC[c.face]+'"><div class="cc-name">'+c.name+'</div><div class="cc-role">'+c.role+' · HP '+c.hp+'</div><div class="cc-desc">'+c.desc+'</div><div class="cc-super"><b>Супер: '+c.super.name+'</b>'+c.super.desc+'</div>';
    b.addEventListener('click',function(){selectedHero=key;refreshStartScreen();ensureAudio();});
    wrap.appendChild(b);
  });
  $('ladderPreview').innerHTML='<div class="ladder-title">Лестница турнира</div>'+LADDER.map(function(o,i){return '<div class="ladder-item"><b>'+(i+1)+'. '+o.name+'</b></div>';}).join('');
}

function initJoystick(){
  const joy=$('joy'),knob=$('joyKnob'),app=$('app');
  let baseX=0,baseY=0,pid=null,maxR=40,curSize=110;
  function setKnob(dx,dy){knob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';}
  function startAt(cx,cy){
    baseX=cx;baseY=cy;
    joy.classList.add('active');
    curSize=joy.offsetWidth||110;
    maxR=curSize*.34;
    joy.style.left=(cx-curSize/2)+'px';
    joy.style.top=(cy-curSize/2)+'px';
    setKnob(0,0);
  }
  function move(e){
    if(pid===null||e.pointerId!==pid)return;
    let dx=e.clientX-baseX,dy=e.clientY-baseY;
    const l=Math.hypot(dx,dy);
    if(l>maxR){dx=dx/l*maxR;dy=dy/l*maxR;}
    input.jx=clamp(dx/maxR,-1,1);input.jy=clamp(dy/maxR,-1,1);
    setKnob(dx,dy);
  }
  function end(e){
    if(pid===null)return;
    if(e.pointerId!==pid&&e.type!=='pointercancel')return;
    pid=null;input.joyActive=false;input.jx=0;input.jy=0;
    joy.classList.remove('active');setKnob(0,0);
  }
  app.addEventListener('pointerdown',function(e){
    if(!(state&&state.running&&!state.paused&&state.phase==='fight'))return;
    if(e.target.closest('button,.overlay,#actions,#btnFinish,.mute-float'))return;
    if(pid!==null)return;
    pid=e.pointerId;input.joyActive=true;
    startAt(e.clientX,e.clientY);
    try{app.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault();
  },{passive:false});
  app.addEventListener('pointermove',move);
  app.addEventListener('pointerup',end);
  app.addEventListener('pointercancel',end);
  window.addEventListener('blur',function(){
    pid=null;input.joyActive=false;input.jx=0;input.jy=0;
    joy.classList.remove('active');setKnob(0,0);
  });
}

function initInput(){
  window.addEventListener('keydown',function(e){
    const code=e.code;
    if(code==='ArrowUp'||code==='ArrowDown'||code==='ArrowLeft'||code==='ArrowRight'||code==='Space')e.preventDefault();
    input.keys[code]=true;
    if(!state||!state.running||state.paused||!state.player)return;
    if(state.phase==='finish'&&(code==='KeyF'||code==='Enter'||code==='Space')){doFatality();return;}
    if(e.repeat)return;
    if(code==='KeyJ'||code==='Space')tryAttack(state.player,'light');
    else if(code==='KeyK')tryAttack(state.player,'heavy');
    else if(code==='KeyL'||code==='KeyE')trySuper(state.player);
  });
  window.addEventListener('keyup',function(e){input.keys[e.code]=false;});
  window.addEventListener('blur',function(){input.keys={};input.joyActive=false;input.jx=0;input.jy=0;input.blockHeld=false;document.querySelectorAll('.act').forEach(function(b){b.classList.remove('held');});});

  $('btnLight').addEventListener('pointerdown',function(e){e.preventDefault();if(state&&state.player)tryAttack(state.player,'light');});
  $('btnHeavy').addEventListener('pointerdown',function(e){e.preventDefault();if(state&&state.player)tryAttack(state.player,'heavy');});
  const blockBtn=$('btnBlock');
  blockBtn.addEventListener('pointerdown',function(e){
    e.preventDefault();
    if(!state||!state.running||!state.player)return;
    input.blockHeld=true;blockBtn.classList.add('held');
    try{blockBtn.setPointerCapture(e.pointerId);}catch(err){}
  });
  function blockUp(){if(input.blockHeld){input.blockHeld=false;blockBtn.classList.remove('held');}}
  blockBtn.addEventListener('pointerup',blockUp);
  blockBtn.addEventListener('pointercancel',blockUp);
  blockBtn.addEventListener('lostpointercapture',blockUp);
  window.addEventListener('pointerup',blockUp);
  $('btnJump').addEventListener('pointerdown',function(e){
    e.preventDefault();
    if(!state||!state.player)return;
    const d=input.joyActive&&input.jx<-0.35?-1:(input.joyActive&&input.jx>0.35?1:0);
    startJump(state.player,d);
  });
  $('btnSuper').addEventListener('pointerdown',function(e){
    e.preventDefault();
    if(!state||!state.player)return;
    const p=state.player;
    if(p.meter<100){toast('Супер ещё не готов');return;}
    trySuper(p);
    if(p.meter>=100&&state.phase==='fight')toast('Не сейчас!');
  });
  $('btnFinish').addEventListener('click',doFatality);
  $('btnFight').addEventListener('click',function(){
    if(state&&state.running&&!state.paused&&state.phase==='versus')startRound();
  });
}

function frame(ts){
  raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,((ts-last)/1000)||0);
  last=ts;
  if(state&&state.running)update(dt);
  draw();
}

function boot(){
  initJoystick();
  initInput();
  $('btnPlay').addEventListener('click',function(){ensureAudio();startRun(selectedHero);});
  $('btnEndMain').addEventListener('click',function(){
    if(!state)return;
    if(state.endMode==='victory')startRun(state.heroKey);else restartMatch();
  });
  $('btnEndMenu').addEventListener('click',backToMenu);
  function setPaused(v){
    const s=state;if(!s||!s.running)return;
    if(s.phase==='fatality')return;
    s.paused=v;musicPaused=v;
    pauseBossSong(v);
    $('pauseMenu').classList.toggle('hidden',!v);
    if(!v&&!audio)ensureAudio();
    updateHudDom();
  }
  $('btnPause').addEventListener('click',function(){ if(state&&state.running)setPaused(!state.paused); });
  $('btnResume').addEventListener('click',function(){ setPaused(false); });
  $('btnMenu').addEventListener('click',function(){
    $('pauseMenu').classList.add('hidden');
    backToMenu();
  });
  $('btnMuteFloat').addEventListener('click',function(){
    ensureAudio();muted=!muted;
    setBossSongMuted(muted);
    document.querySelectorAll('.mute-float').forEach(function(b){b.classList.toggle('muted',muted);});
    if(!muted){
      if(state&&state.running){if(!state.paused&&!musicName)startMusic(LADDER[state.matchIdx].boss?'boss':'battle');}
      else if(!musicName)startMusic('menu');
    }
    updateHudDom();
  });
  window.addEventListener('pointerdown',function(){
    ensureAudio();
    if(!state&&!musicName)startMusic('menu');
  },{passive:true});
  ensureAudio();
  startMusic('menu');
  refreshStartScreen();
  loadImages().then(function(){requestAnimationFrame(frame);});
}
/*__DEBUG_HOOK__*/
boot();
