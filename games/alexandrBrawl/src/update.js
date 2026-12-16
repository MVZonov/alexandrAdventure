let state=null,raf=0,last=0,hudTimer=0;
const input={keys:{},jx:0,jy:0,joyActive:false,joyId:null,blockHeld:false};

function makeFighter(cfg,isPlayer){
  return {cfg:cfg,isPlayer:isPlayer,name:cfg.name,x:isPlayer?330:630,y:GROUND,vy:0,vx:0,facing:isPlayer?1:-1,
    hp:cfg.hp,maxHp:cfg.hp,meter:0,attack:null,chainIdx:0,chainT:0,buffer:null,
    hitstun:0,blockstun:0,downT:0,ko:false,airborne:false,airPunch:false,airKick:false,blocking:false,flash:0,walkT:0,welder:0,rapT:0,
    lockT:0,specialDash:null,comboCount:0,comboT:0,moving:false,_upPrev:false,
    ai:{think:.4,blockHold:0,moveDir:0,specialCd:cfg.ai?cfg.ai.specialCd:0,follow:0}};
}
function createState(heroKey){
  return {heroKey:heroKey,heroCfg:HEROES[heroKey],player:null,enemy:null,matchIdx:0,roundsP:0,roundsE:0,roundNo:1,
    timer:ROUND_TIME,phase:'idle',phaseT:0,fightBannerT:0,announce:null,projectiles:[],fx:[],parts:[],texts:[],
    shake:0,hitstop:0,slowmoT:0,hurtFlashP:0,hurtFlashE:0,superFlash:0,comboShow:0,comboShowT:0,bestCombo:0,
    dmgDealt:0,time:0,running:false,paused:false,finishUsed:false,endMode:null,mode:'menu',roundWinner:null};
}
function resetFighter(f,x,facing){
  f.x=x;f.y=GROUND;f.vy=0;f.vx=0;f.facing=facing;f.hp=f.maxHp;f.attack=null;f.chainIdx=0;f.chainT=0;f.buffer=null;
  f.hitstun=0;f.blockstun=0;f.downT=0;f.ko=false;f.airborne=false;f.airPunch=false;f.airKick=false;f.blocking=false;f.flash=0;
  f.lockT=0;f.specialDash=null;f.comboCount=0;f.comboT=0;f.moving=false;f.welder=0;f.rapT=0;
  f.ai.think=.5;f.ai.blockHold=0;f.ai.moveDir=0;f.ai.specialCd=f.cfg.ai?f.cfg.ai.specialCd:0;f.ai.follow=0;
}

function startRun(heroKey){
  ensureAudio();
  state=createState(heroKey);
  state.running=true;state.paused=false;state.mode='play';
  state.player=makeFighter(HEROES[heroKey],true);
  $('screenStart').classList.add('hidden');
  $('screenEnd').classList.add('hidden');
  $('heroPanel')&&$('heroPanel').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('pauseMenu')&&$('pauseMenu').classList.add('hidden');
  hideFinishBtn();
  startMatch(0);
  updateHudDom();updateActionButtons();
}
function startMatch(idx){
  const s=state;if(!s)return;
  s.matchIdx=idx;s.roundsP=0;s.roundsE=0;s.roundNo=1;
  s.player=makeFighter(HEROES[s.heroKey],true);
  s.enemy=makeFighter(LADDER[idx],false);
  s.projectiles=[];s.fx=[];s.parts=[];s.texts=[];s.comboShow=0;s.comboShowT=0;
  s.phase='versus';s.phaseT=0;s.timer=ROUND_TIME;s.paused=false;musicPaused=false;s.announce=null;s.finishUsed=false;
  hideFinishBtn();
  showFightBtn(true);
  const ab=$('actions');if(ab)ab.classList.add('hidden');
  if(LADDER[idx].boss){stopMusic();startBossSong();}
  else{stopBossSong();startMusic(LADDER[idx].boss?'boss':'battle');}
  updateHudDom();updateActionButtons();
}
function showFightBtn(show){const b=$('btnFight');if(b)b.classList.toggle('hidden',!show);}
function startRound(){
  const s=state;s.roundNo=s.roundsP+s.roundsE+1;
  showFightBtn(false);
  const ab=$('actions');if(ab)ab.classList.remove('hidden');
  resetFighter(s.player,330,1);resetFighter(s.enemy,630,-1);
  s.timer=ROUND_TIME;s.phase='roundIntro';s.phaseT=1.05;s.projectiles=[];s.fx=[];s.texts=[];
  s.announce={text:'РАУНД '+s.roundNo,sub:'',t:1.05,dur:1.05,style:'round'};
  sndRound();updateHudDom();
}

function addText(x,y,text,color,size,life){const lf=life||.85;state.texts.push({x:clamp(x,40,W-40),y:y,text:text,color:color||'#fff',size:size||12,life:lf,max:lf});}
function addFx(f){state.fx.push(Object.assign({life:.3,max:.3},f));}
function dustFx(x,y){for(let i=0;i<5;i++){state.parts.push({x:x+(Math.random()*16-8),y:y-2,vx:(Math.random()-.5)*90,vy:-20-Math.random()*40,life:.25+Math.random()*.2,max:.45,color:'rgba(190,180,210,.6)',size:3+Math.random()*2});}}
function addSparks(x,y,dir,big){
  const n=big?18:10,col=big?'#ffd166':'#ffe9b0';
  for(let i=0;i<n;i++){const a=Math.random()*6.283,v=(big?150:90)+Math.random()*(big?250:130);state.parts.push({x:x,y:y,vx:Math.cos(a)*v+dir*70,vy:Math.sin(a)*v-20,life:.22+Math.random()*.22,max:.44,color:col,size:2.5+Math.random()*3,grav:180});}
  addFx({type:'spark',x:x,y:y,life:.18,max:.18,color:col,big:!!big});
  addFx({type:'impact',x:x,y:y,life:.16,max:.16,color:big?'#ffd166':'#fff2c4',big:!!big});
}
function addBlockFx(x,y){
  for(let i=0;i<6;i++){const a=Math.random()*6.283,v=60+Math.random()*80;state.parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.18,max:.3,color:'#9cc4ff',size:2+Math.random()*2});}
  addFx({type:'block',x:clamp(x,40,W-40),y:y,life:.18,max:.18});
}

function tryAttack(f,kind){
  const s=state;if(!s||s.phase!=='fight'||s.paused)return;
  if(f.ko||f.downT>0||f.hitstun>0||f.blockstun>0||f.lockT>0)return;
  if(f.attack){
    if(f.attack.kind!=='air')f.buffer={kind:kind,t:.3};
    else f.buffer={kind:kind,t:.3};
    return;
  }
  if(f.specialDash)return;
  if(f.airborne){
    if(kind==='light'){
      if(f.airPunch)return;
      f.airPunch=true;
      const mv={dmg:f.cfg.airDmg||8,startup:.07,recover:.16,range:82,kb:120,hitstun:.34,knockdown:false,air:true,airKind:'punch',name:'Удар в прыжке'};
      f.attack={kind:'air',airKind:'punch',move:mv,phase:'startup',t:mv.startup,step:0,aiChecked:true};
    }else{
      if(f.airKick)return;
      f.airKick=true;
      const mv={dmg:(f.cfg.airDmg||8)+4,startup:.08,recover:.18,range:92,kb:190,hitstun:.4,knockdown:false,air:true,airKind:'kick',name:'Пинок в прыжке'};
      f.attack={kind:'air',airKind:'kick',move:mv,phase:'startup',t:mv.startup,step:0,aiChecked:true};
    }
    if(f.isPlayer)beep(kind==='light'?470:340,.05,'square',.025,210);
    return;
  }
  if(f.blocking)return;
  if(kind==='light'){
    let idx=0;
    if(f.chainT>0&&f.chainIdx>0&&f.chainIdx<f.cfg.light.length)idx=f.chainIdx;
    const mv=f.cfg.light[idx];
    f.attack={kind:'light',move:mv,phase:'startup',t:mv.startup,step:idx,aiChecked:false};
    f.chainIdx=idx;f.chainT=0;
    f.vx+=f.facing*70;
  }else{
    const mv=f.cfg.heavy;
    f.attack={kind:'heavy',move:mv,phase:'startup',t:mv.startup,step:0,aiChecked:false};
    f.chainIdx=0;f.chainT=0;
    f.vx+=f.facing*115;
  }
  if(f.isPlayer)beep(kind==='light'?430:290,.04,'square',.022,170);
}
function startJump(f,dir){
  const s=state;if(!s||s.phase!=='fight'||s.paused)return;
  if(f.ko||f.airborne||f.attack||f.downT>0||f.hitstun>0||f.blockstun>0||f.lockT>0)return;
  f.blocking=false;f.airborne=true;f.vy=-650;f.y=GROUND;f.airPunch=false;f.airKick=false;
  if(dir)f.vx=dir*180;
  sndJump();dustFx(f.x,f.y);
}

function resolveAttack(f,o,mv){
  if(o.ko)return;
  const dx=(o.x-f.x)*f.facing;
  const heightOk=Math.abs((GROUND-f.y)-(GROUND-o.y))<(mv.air?150:84);
  if(!heightOk)return;
  if(!(dx>-16&&dx<mv.range))return;
  if(o.blocking&&!o.airborne&&!mv.unblockable)applyBlock(f,o,mv);
  else applyHit(f,o,mv);
}
function applyHit(f,o,mv){
  const s=state;if(o.ko)return;
  const combo=o.comboT>0?o.comboCount+1:1;
  let dmg=mv.dmg||0;
  if(combo>2)dmg*=Math.max(.45,1-.14*(combo-2));
  o.hp=Math.max(0,o.hp-dmg);
  o.attack=null;o.blocking=false;o.ai.blockHold=0;o.buffer=null;o.chainIdx=0;o.chainT=0;o.lockT=0;
  const dir=f.facing;
  if(mv.knockdown){o.hitstun=0;o.downT=.62;o.airborne=false;o.y=GROUND;o.vy=0;o.vx=dir*(mv.kb||160);}
  else{o.hitstun=mv.hitstun||.3;o.vx=dir*(mv.kb||70);}
  o.flash=.16;
  o.comboCount=combo;o.comboT=1.5;
  const gain=mv.meter!==undefined?mv.meter:Math.round(16+dmg*.6);
  f.meter=Math.min(100,f.meter+gain);
  o.meter=Math.min(100,o.meter+Math.round(8+dmg*.4));
  updateActionButtons();
  if(f.isPlayer){s.comboShow=combo;s.comboShowT=1.7;s.bestCombo=Math.max(s.bestCombo,combo);s.dmgDealt+=dmg;s.hurtFlashE=1;}
  else s.hurtFlashP=1;
  if(!f.isPlayer&&f.cfg.ai&&Math.random()<f.cfg.ai.combo)f.ai.follow=1;
  const hx=o.x-dir*8,hy=o.y-58;
  addSparks(hx,hy,dir,mv.knockdown||dmg>=15);
  addText(hx,hy-36,'-'+Math.round(dmg),f.isPlayer?'#ffe08a':'#ffb3b3',mv.knockdown?17:14);
  s.shake=Math.max(s.shake,mv.knockdown?.85:.4);
  s.hitstop=Math.max(s.hitstop,mv.knockdown?.06:.04);
  if(mv.knockdown)sndHeavy();else sndHit();
  if(o.hp<=0)knockOut(o,f);
}
function applyBlock(f,o,mv){
  const s=state;
  const chip=Math.round((mv.dmg||0)*.08);
  if(chip>0)o.hp=Math.max(1,o.hp-chip);
  o.blockstun=.2;o.vx=o.x>f.x?Math.abs(mv.kb||60)*.45:-Math.abs(mv.kb||60)*.45;
  o.comboCount=0;o.comboT=0;
  f.meter=Math.min(100,f.meter+7);o.meter=Math.min(100,o.meter+4);
  updateActionButtons();
  addBlockFx(o.x+(o.x>f.x?22:-22),o.y-58);
  addText(o.x,o.y-98,'БЛОК','#9cc4ff',12);
  s.hitstop=Math.max(s.hitstop,.02);
  sndBlock();
}

function knockOut(loser,winner){
  const s=state;if(s.phase!=='fight')return;
  loser.ko=true;loser.hp=0;loser.attack=null;loser.blocking=false;loser.hitstun=0;loser.blockstun=0;loser.downT=0;loser.specialDash=null;loser.lockT=0;
  loser.airborne=true;loser.vy=-300;loser.vx=(loser.x<winner.x?-1:1)*240;loser.y=GROUND;
  winner.attack=null;winner.hitstun=0;winner.blockstun=0;winner.vx=0;winner.lockT=0;
  s.phase='ko';s.phaseT=2.3;s.slowmoT=.5;s.shake=1.1;
  s.roundWinner=winner.isPlayer?'p':'e';
  if(winner.isPlayer)s.roundsP++;else s.roundsE++;
  s.announce={text:'K.O.',sub:'',t:2.3,dur:2.3,style:'ko'};
  sndKO();updateHudDom();
}
function handleTimeout(){
  const s=state,p=s.player,e=s.enemy;
  if(Math.round(p.hp)===Math.round(e.hp)){
    resetFighter(p,330,1);resetFighter(e,630,-1);
    s.timer=ROUND_TIME;s.phase='roundIntro';s.phaseT=1.3;
    s.announce={text:'НИЧЬЯ',sub:'',t:1.3,dur:1.3,style:'round'};
    updateHudDom();return;
  }
  const winner=p.hp>e.hp?p:e,loser=p.hp>e.hp?e:p;
  loser.ko=true;loser.hp=0;loser.attack=null;loser.blocking=false;loser.hitstun=0;loser.downT=99;loser.vx=0;loser.y=GROUND;loser.airborne=false;loser.specialDash=null;
  winner.attack=null;winner.blocking=false;winner.hitstun=0;winner.lockT=0;
  s.phase='ko';s.phaseT=2.2;s.roundWinner=winner.isPlayer?'p':'e';
  if(winner.isPlayer)s.roundsP++;else s.roundsE++;
  s.announce={text:'ВРЕМЯ!',sub:'',t:2.2,dur:2.2,style:'ko'};
  sndKO();updateHudDom();
}

function trySuper(f){
  const s=state;if(!s||s.phase!=='fight'||s.paused)return;
  if(f.ko||f.downT>0||f.hitstun>0||f.blockstun>0||f.attack||f.specialDash||f.lockT>0||f.blocking)return;
  if(f.meter<100){if(f.isPlayer)toast('Супер не готов');return;}
  const sup=f.cfg.super,other=f.isPlayer?s.enemy:s.player;
  f.facing=other.x>=f.x?1:-1;
  f.meter=0;f.chainIdx=0;f.chainT=0;f.buffer=null;f.blocking=false;
  s.announce={text:sup.name.toUpperCase(),sub:f.isPlayer?f.cfg.name:(f.cfg.boss?'':'Соперник'),t:.95,dur:.95,style:'super'};
  sndSuper();
  if(sup.key==='slam'){
    f.lockT=.55;f.welder=1.0;
    s.superFlash=.4;s.shake=1.25;s.hitstop=Math.max(s.hitstop,.08);
    addFx({type:'slam',x:f.x+f.facing*58,y:GROUND,life:.6,max:.6,color:'#ffb23f',dir:f.facing,range:sup.range});
    for(let i=0;i<34;i++){const a=Math.random()*6.283,v=120+Math.random()*300;state.parts.push({x:f.x+f.facing*58,y:GROUND,vx:Math.cos(a)*v,vy:Math.sin(a)*v-150,life:.4+Math.random()*.35,max:.75,color:i%2?'#ffd166':'#ff7a2a',size:3+Math.random()*3,grav:460});}
    for(let i=0;i<10;i++){state.parts.push({x:f.x+f.facing*58+(Math.random()*40-20),y:GROUND-6,vx:(Math.random()-.5)*90,vy:-260-Math.random()*180,life:.4+Math.random()*.25,max:.65,color:'#fff3c4',size:2.5+Math.random()*2,grav:520});}
    const dx=(other.x-f.x)*f.facing;
    if(!other.ko&&((dx>-50&&dx<sup.range)||Math.abs(other.x-f.x)<130)&&Math.abs((GROUND-f.y)-(GROUND-other.y))<92){
      applyHit(f,other,{dmg:sup.dmg,knockdown:true,kb:280,hitstun:.5,meter:0,unblockable:true});
      s.shake=Math.max(s.shake,1.2);
    }
  }else if(sup.key==='wave'){
    f.lockT=.55;f.rapT=1.25;
    s.shake=Math.max(s.shake,.4);
    if(s.announce){s.announce.t=1.25;s.announce.dur=1.25;}
    s.projectiles.push({owner:f,x:f.x+f.facing*46,y:GROUND-64,vx:f.facing*520,vy:0,dmg:sup.dmg,delay:.12,life:1.9,r:56,kind:'wave',color:f.cfg.accent,facing:f.facing,blockable:true,hit:false});
    for(let i=0;i<16;i++){const a=Math.random()*6.283,v=60+Math.random()*130;state.parts.push({x:f.x+f.facing*30,y:GROUND-70,vx:Math.cos(a)*v+f.facing*80,vy:Math.sin(a)*v-40,life:.3+Math.random()*.3,max:.6,color:i%2?'#d8f2a2':'#7ad8ee',size:2.5+Math.random()*2.5});}
  }else if(sup.key==='nuts'){
    f.lockT=.35;
    for(let i=0;i<sup.count;i++){
      s.projectiles.push({owner:f,x:f.x+f.facing*30,y:GROUND-72+((i%3)-1)*15,vx:f.facing*(540+i*22),vy:((i%3)-1)*16,dmg:sup.dmg,delay:i*.07,life:1.5,r:10,kind:'nut',color:f.cfg.accent,hitSet:[]});
    }
  }else if(sup.key==='bottles'){
    f.lockT=.5;
    for(let i=0;i<sup.count;i++){
      s.projectiles.push({owner:f,x:f.x+f.facing*30,y:GROUND-70+((i%2)?-14:14),vx:f.facing*(480+i*35),vy:(i-1)*18,dmg:sup.dmg,delay:.05+i*.12,life:1.7,r:11,kind:'bottle',color:'#7fbf9f',hitSet:[]});
    }
  }else if(sup.key==='flash'){
    f.lockT=.45;
    for(let i=0;i<sup.count;i++){
      s.projectiles.push({owner:f,x:f.x+f.facing*30,y:GROUND-68+((i-1)*16),vx:f.facing*(520+i*30),vy:(i-1)*10,dmg:sup.dmg,delay:.04+i*.11,life:1.6,r:12,kind:'flash',color:f.cfg.accent,hitSet:[]});
    }
  }else if(sup.key==='charge'||sup.key==='dash'){
    f.specialDash={type:sup.key,dx:f.facing,speed:sup.speed,time:sup.time,dmg:sup.dmg,hit:false,trailT:0};
  }
  if(f.isPlayer)updateActionButtons();
  updateHudDom();
}

function progressAttack(f,o,dt){
  const at=f.attack,mv=at.move;
  if(at.phase==='startup'){
    at.t-=dt;
    if(at.t<=0){resolveAttack(f,o,mv);at.phase='recover';at.t=mv.recover;}
  }else{
    at.t-=dt;
    if(at.t<=0){
      f.attack=null;
      if(at.kind==='light'&&at.step<f.cfg.light.length-1){f.chainT=.5;f.chainIdx=at.step+1;}
      else{f.chainT=0;f.chainIdx=0;}
      if(f.buffer&&!f.ko){
        const k=f.buffer.kind;
        if(!f.airborne||(k==='light'&&!f.airPunch)||(k==='heavy'&&!f.airKick)){f.buffer=null;tryAttack(f,k);}
      }
    }
  }
}
function progressSpecialDash(f,o,dt){
  const s=state,d=f.specialDash;
  d.time-=dt;d.trailT-=dt;
  f.x=clamp(f.x+d.dx*d.speed*dt,BOUNDS.xMin,BOUNDS.xMax);
  if(d.trailT<=0){d.trailT=.02;s.parts.push({x:f.x-d.dx*10,y:f.y-30,vx:-d.dx*90,vy:-20,life:.25,max:.25,color:f.cfg.accent,size:5});}
  if(!d.hit&&!o.ko){
    const dx=(o.x-f.x)*f.facing;
    if(dx>-26&&dx<70&&Math.abs((GROUND-f.y)-(GROUND-o.y))<84){
      d.hit=true;
      if(o.blocking&&!o.airborne){
        o.blockstun=.3;o.vx=d.dx*160;
        const chip=Math.round(d.dmg*.1);o.hp=Math.max(1,o.hp-chip);
        addBlockFx(o.x-d.dx*22,o.y-58);addText(o.x,o.y-98,'БЛОК','#9cc4ff',13);sndBlock();
        f.meter=Math.min(100,f.meter+7);updateActionButtons();
      }else{
        applyHit(f,o,{dmg:d.dmg,knockdown:true,kb:260,hitstun:.5,meter:0});
        s.shake=Math.max(s.shake,.95);
      }
      f.specialDash=null;f.lockT=.5;
      return;
    }
  }
  if(d.time<=0||f.x<=BOUNDS.xMin||f.x>=BOUNDS.xMax){f.specialDash=null;f.lockT=.35;}
}

function playerControl(f,other,dt){
  const s=state;
  if(s.phase!=='fight'){f.blocking=false;return;}
  const k=input.keys;
  const left=!!(k['KeyA']||k['ArrowLeft'])||(input.joyActive&&input.jx<-.35);
  const right=!!(k['KeyD']||k['ArrowRight'])||(input.joyActive&&input.jx>.35);
  const up=!!(k['KeyW']||k['ArrowUp']);
  const joyUp=input.joyActive&&input.jy<-.55;
  if(f.airborne){
    f.blocking=false;
    if(left&&!right)f.x=clamp(f.x-f.cfg.speed*.8*dt,BOUNDS.xMin,BOUNDS.xMax);
    else if(right&&!left)f.x=clamp(f.x+f.cfg.speed*.8*dt,BOUNDS.xMin,BOUNDS.xMax);
    f.walkT+=dt*6;
    f._upPrev=up;
    return;
  }
  const wantBlock=!!(k['KeyS']||k['ArrowDown'])||input.blockHeld;
  f.blocking=wantBlock;
  if(f.blocking){f.moving=false;f._upPrev=up;return;}
  const jumpNow=(up&&!f._upPrev);
  f._upPrev=up;
  let move=0;if(left&&!right)move=-1;else if(right&&!left)move=1;
  if(move!==0){
    const toward=move===f.facing;
    const sp=toward?f.cfg.speed:(f.cfg.walkBack||f.cfg.speed*.8);
    f.x=clamp(f.x+move*sp*dt,BOUNDS.xMin,BOUNDS.xMax);
    f.walkT+=dt*9;f.moving=true;
  }else{f.moving=false;}
  if(jumpNow)startJump(f,move);
}

function aiControl(f,other,dt){
  const s=state,ai=f.ai;
  if(s.phase!=='fight'){f.blocking=false;return;}
  if(ai.blockHold>0){f.blocking=true;ai.blockHold-=dt;ai.moveDir=0;if(ai.blockHold<=0)f.blocking=false;return;}
  f.blocking=false;
  if(f.airborne){
    if(f.vy>-150&&Math.abs(other.x-f.x)<125){
      if(!f.airKick)tryAttack(f,'heavy');else if(!f.airPunch)tryAttack(f,'light');
    }
    return;
  }
  if(ai.specialCd>0)ai.specialCd-=dt;
  if(ai.follow&&f.chainT>0&&f.chainIdx>0&&Math.abs(other.x-f.x)<f.cfg.light[1].range+6){ai.follow=0;tryAttack(f,'light');return;}
  const dx=other.x-f.x,adx=Math.abs(dx);
  if(other.attack&&!other.attack.aiChecked&&other.attack.phase==='startup'){
    other.attack.aiChecked=true;
    if(adx<135&&Math.random()<f.cfg.ai.blockChance){
      ai.blockHold=(other.attack.move.startup||.2)+.3;f.blocking=true;return;
    }
  }
  if(f.meter>=100&&ai.specialCd<=0&&!other.ko){
    const sup=f.cfg.super;
    if(((sup.key==='bottles'||sup.key==='flash')&&adx>140&&adx<620)||((sup.key==='charge'||sup.key==='dash')&&adx>100&&adx<520)){
      trySuper(f);return;
    }
  }
  ai.think-=dt;
  if(adx>f.cfg.light[0].range-8){
    ai.moveDir=Math.sign(dx)||1;
    if(ai.think<=0){
      ai.think=f.cfg.ai.thinkMin+Math.random()*(f.cfg.ai.thinkMax-f.cfg.ai.thinkMin);
      if(adx>120&&adx<290&&Math.random()<f.cfg.ai.jumpChance){startJump(f,Math.sign(dx));return;}
      if(Math.random()<.2)ai.moveDir=0;
    }
  }else{
    ai.moveDir=0;
    if(ai.think<=0&&!other.ko){
      ai.think=f.cfg.ai.thinkMin+Math.random()*(f.cfg.ai.thinkMax-f.cfg.ai.thinkMin);
      const r=Math.random();
      if(r<.6){tryAttack(f,'light');ai.think+=.2;}
      else if(r<.84){tryAttack(f,'heavy');ai.think+=.3;}
      else if(r<.93){ai.moveDir=-(Math.sign(dx)||1);ai.think=.4;}
    }
  }
  if(ai.moveDir&&!f.attack){
    const sp=ai.moveDir===f.facing?f.cfg.speed:(f.cfg.walkBack||f.cfg.speed*.8);
    f.x=clamp(f.x+ai.moveDir*sp*dt,BOUNDS.xMin,BOUNDS.xMax);
    f.walkT+=dt*8;
  }
}

function updateFighter(f,other,dt){
  const s=state;
  if(!isFinite(f.x))f.x=f.isPlayer?(BOUNDS.xMin+140):(BOUNDS.xMax-140);
  if(!isFinite(f.y))f.y=GROUND;
  if(!isFinite(f.vx))f.vx=0;
  if(!isFinite(f.vy))f.vy=0;
  if(!isFinite(dt))dt=0;
  f.x=clamp(f.x,BOUNDS.xMin,BOUNDS.xMax);
  if(f.flash>0)f.flash=Math.max(0,f.flash-dt);
  if(f.comboT>0){f.comboT-=dt;if(f.comboT<=0)f.comboCount=0;}
  if(f.chainT>0){f.chainT-=dt;if(f.chainT<=0&&!f.attack)f.chainIdx=0;}
  if(f.buffer){f.buffer.t-=dt;if(f.buffer.t<=0)f.buffer=null;}
  if(f.hitstun>0)f.hitstun-=dt;
  if(f.blockstun>0)f.blockstun-=dt;
  if(f.lockT>0)f.lockT-=dt;
  if(!f.specialDash){
    if(f.vx!==0){f.x=clamp(f.x+f.vx*dt,BOUNDS.xMin,BOUNDS.xMax);f.vx*=Math.pow(.03,dt);if(Math.abs(f.vx)<8)f.vx=0;}
  }
  if(f.welder>0)f.welder=Math.max(0,f.welder-dt);
  if(f.rapT>0)f.rapT=Math.max(0,f.rapT-dt);
  if(f.airborne){
    f.vy+=1650*dt;f.y+=f.vy*dt;
    if(f.y>=GROUND){
      f.y=GROUND;f.vy=0;f.airborne=false;f.airPunch=false;f.airKick=false;
      if(f.attack&&f.attack.kind==='air')f.attack=null;
      if(f.vx!==0)f.vx*=.4;
      dustFx(f.x,GROUND);
    }
  }
  if(f.downT>0){f.downT-=dt;return;}
  if(f.ko){f.hp=0;return;}
  if(f.hitstun>0||f.blockstun>0){f.blocking=false;return;}
  if(f.lockT>0){f.blocking=false;return;}
  if(f.attack){progressAttack(f,other,dt);return;}
  if(f.specialDash){progressSpecialDash(f,other,dt);return;}
  if(f.isPlayer)playerControl(f,other,dt);else aiControl(f,other,dt);
}

function pushApart(p,e){
  if(p.airborne||e.airborne||p.ko||e.ko||p.downT>0||e.downT>0)return;
  const min=46*((p.cfg.scale||1)+(e.cfg.scale||1))/2;
  const dx=e.x-p.x;
  if(Math.abs(dx)<min){
    const dir=dx>=0?1:-1,ov=(min-Math.abs(dx))/2;
    p.x=clamp(p.x-dir*ov,BOUNDS.xMin,BOUNDS.xMax);
    e.x=clamp(e.x+dir*ov,BOUNDS.xMin,BOUNDS.xMax);
  }
}

function updateProjectiles(dt){
  const s=state;
  for(let i=s.projectiles.length-1;i>=0;i--){
    const p=s.projectiles[i];
    if(p.delay>0){p.delay-=dt;continue;}
    p.life-=dt;
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.life<=0||p.x<-70||p.x>W+70||p.y<70||p.y>GROUND+24){s.projectiles.splice(i,1);continue;}
    const target=p.owner.isPlayer?s.enemy:s.player;
    if(target.ko||target.downT>0)continue;
    if(p.kind==='wave'){
      const dir=p.facing||Math.sign(p.vx)||1;
      if(!p.hit){
        const hx=p.x+dir*24;
        if(Math.abs(hx-target.x)<34+24*(target.cfg.scale||1)&&Math.abs(p.y-(target.y-58))<86){
          p.hit=true;
          if(target.blocking&&!target.airborne&&p.blockable!==false){
            target.blockstun=.26;target.vx=dir*180;
            const chip=Math.round(p.dmg*.08);target.hp=Math.max(1,target.hp-chip);
            addBlockFx(hx,p.y);addText(target.x,target.y-100,'БЛОК','#9cc4ff',13);sndBlock();
            target.meter=Math.min(100,target.meter+6);p.owner.meter=Math.min(100,p.owner.meter+7);updateActionButtons();
          }else{
            applyHit(p.owner,target,{dmg:p.dmg,hitstun:.42,kb:270,knockdown:true,meter:3});
            s.shake=Math.max(s.shake,1.0);
          }
          addFx({type:'impact',x:hx,y:p.y,life:.24,max:.24,color:'#d8f2a2',big:true});
        }
      }
      continue;
    }
    if(Math.abs(p.x-target.x)<26+6*(target.cfg.scale||1)&&Math.abs(p.y-(target.y-58))<44){
      if(target.blocking&&!target.airborne){
        target.blockstun=.12;target.vx=Math.sign(p.vx)*80;
        addBlockFx(p.x,p.y);sndBlock();
        target.meter=Math.min(100,target.meter+4);p.owner.meter=Math.min(100,p.owner.meter+7);updateActionButtons();
      }else{
        applyHit(p.owner,target,{dmg:p.dmg,hitstun:.27,kb:60,knockdown:false,meter:8});
      }
      s.projectiles.splice(i,1);
    }
  }
}

function afterKO(){
  const s=state;
  if(s.roundsP>=2){
    s.phase='finish';s.phaseT=3.0;s.finishUsed=false;
    showFinishBtn(true);
    s.announce={text:'ДОБЕЙ!',sub:'',t:3.0,dur:3.0,style:'finish'};
    updateHudDom();
  }else if(s.roundsE>=2){
    loseMatch();
  }else{
    startRound();
  }
}
function doFatality(){
  const s=state;if(!s||s.phase!=='finish'||s.finishUsed)return;
  s.finishUsed=true;showFinishBtn(false);
  s.phase='fatality';s.phaseT=1.6;
  const p=s.player,e=s.enemy;
  e.vx=(e.x<p.x?-1:1)*320;e.vy=-240;e.airborne=true;e.flash=.2;e.downT=0;e.y=GROUND;
  s.shake=1.3;s.superFlash=.55;s.hitstop=.08;
  const sk=s.heroCfg.super.key;
  const txt=sk==='slam'?'СВАРОЧНЫЙ ФИНИШ!':'РЭП-ВОЛНА!';
  s.announce={text:txt,sub:p.cfg.name,t:1.6,dur:1.6,style:'finish'};
  if(sk==='slam'){p.welder=1.6;addFx({type:'slam',x:e.x,y:GROUND,life:.65,max:.65,color:p.cfg.accent,dir:e.x<p.x?-1:1,range:170});}
  else{p.rapT=1.6;addFx({type:'waveburst',x:e.x,y:GROUND-64,life:.6,max:.6,color:p.cfg.accent});}
  for(let i=0;i<30;i++){const a=Math.random()*6.283,v=90+Math.random()*300;state.parts.push({x:e.x,y:e.y-50,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,life:.5+Math.random()*.4,max:.9,color:i%2?'#ffd166':p.cfg.accent,size:3+Math.random()*3,grav:430});}
  sndSuper();setTimeout(sndKO,230);
  updateHudDom();
}
function winMatch(){
  const s=state;if(!s)return;hideFinishBtn();
  if(s.matchIdx<LADDER.length-1){
    startMatch(s.matchIdx+1);
  }else victory();
}
function victory(){
  const s=state;if(!s)return;
  s.running=false;s.paused=false;s.endMode='victory';musicPaused=true;
  stopBossSong();stopMusic();jingleWin();
  showEnd('victory');
}
function loseMatch(){
  const s=state;if(!s)return;
  s.running=false;s.paused=false;s.endMode='defeat';musicPaused=true;
  stopBossSong();stopMusic();jingleLose();
  showEnd('defeat');
}
function restartMatch(){
  const s=state;if(!s)return;
  s.running=true;s.paused=false;
  if(!audio)ensureAudio();
  startMatch(s.matchIdx);
  $('screenEnd').classList.add('hidden');
  $('hud').classList.remove('hidden');
  updateHudDom();updateActionButtons();
}
function backToMenu(){
  state=null;musicPaused=false;
  stopBossSong();
  $('screenEnd').classList.add('hidden');
  $('pauseMenu')&&$('pauseMenu').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('screenStart').classList.remove('hidden');
  ensureAudio();
  startMusic('menu');
  refreshStartScreen();
}

function update(dt){
  const s=state;if(!s||!s.running||s.paused)return;
  s.time+=dt;
  if(s.shake>0)s.shake=Math.max(0,s.shake-dt*3.2);
  if(s.hurtFlashP>0)s.hurtFlashP=Math.max(0,s.hurtFlashP-dt*2.6);
  if(s.hurtFlashE>0)s.hurtFlashE=Math.max(0,s.hurtFlashE-dt*2.6);
  if(s.superFlash>0)s.superFlash=Math.max(0,s.superFlash-dt*2.2);
  if(s.comboShowT>0){s.comboShowT-=dt;if(s.comboShowT<=0)s.comboShow=0;}
  if(s.announce){s.announce.t-=dt;if(s.announce.t<=0)s.announce=null;}
  if(s.fightBannerT>0)s.fightBannerT-=dt;
  let gdt=dt;
  if(s.hitstop>0){s.hitstop-=dt;gdt*=.05;}
  if(s.slowmoT>0){s.slowmoT-=dt;gdt*=.38;}
  if(s.phase==='versus'){
    // ждём нажатия кнопки «В БОЙ» — сюжет не исчезает сам
  }else if(s.phase==='roundIntro'){
    s.phaseT-=dt;
    if(s.phaseT<=0){s.phase='fight';s.fightBannerT=.75;s.timer=ROUND_TIME;s.announce={text:'БОЙ!',sub:'',t:.75,dur:.75,style:'fight'};sndFight();}
  }else if(s.phase==='fight'){
    s.timer-=dt;
    if(s.timer<=0){s.timer=0;handleTimeout();}
    else{
      const p=s.player,e=s.enemy;
      if(!p.attack&&!p.specialDash&&p.downT<=0&&!p.airborne)p.facing=e.x>=p.x?1:-1;
      if(!e.attack&&!e.specialDash&&e.downT<=0&&!e.airborne)e.facing=p.x>=e.x?1:-1;
      updateFighter(p,e,gdt);
      updateFighter(e,p,gdt);
      pushApart(p,e);
      updateProjectiles(gdt);
    }
  }else if(s.phase==='ko'){
    s.phaseT-=dt;
    updateFighter(s.player,s.enemy,gdt);updateFighter(s.enemy,s.player,gdt);
    updateProjectiles(gdt);
    if(s.phaseT<=0)afterKO();
  }else if(s.phase==='finish'){
    s.phaseT-=dt;
    updateFighter(s.player,s.enemy,gdt);updateFighter(s.enemy,s.player,gdt);
    if(s.phaseT<=0){hideFinishBtn();winMatch();}
  }else if(s.phase==='fatality'){
    s.phaseT-=dt;
    updateFighter(s.player,s.enemy,gdt);updateFighter(s.enemy,s.player,gdt);
    if(s.phaseT<=0){hideFinishBtn();winMatch();}
  }
  for(let i=s.fx.length-1;i>=0;i--){const f=s.fx[i];f.life-=dt;if(f.life<=0)s.fx.splice(i,1);}
  for(let i=s.parts.length-1;i>=0;i--){const p=s.parts[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.grav)p.vy+=p.grav*dt;p.vx*=.94;p.vy*=.94;if(p.life<=0)s.parts.splice(i,1);}
  for(let i=s.texts.length-1;i>=0;i--){const p=s.texts[i];p.life-=dt;p.y-=26*dt;if(p.life<=0)s.texts.splice(i,1);}
  hudTimer-=dt;if(hudTimer<=0){hudTimer=.08;updateHudDom();updateActionButtons();}
}
