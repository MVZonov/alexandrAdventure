const cvs=$('game'),ctx=cvs.getContext('2d');
let dpr=1,scale=1,offX=0,offY=0;
const VIEW={x0:0,x1:W,y0:0,y1:H};
function updateView(){
  const w=window.innerWidth,h=window.innerHeight;
  if(!(w>0&&h>0&&isFinite(scale)&&scale>0))return;
  const vw=Math.min(W,w/scale),vh=Math.min(H,h/scale);
  VIEW.x0=(W-vw)/2;VIEW.x1=VIEW.x0+vw;
  VIEW.y0=(H-vh)/2;VIEW.y1=VIEW.y0+vh;
  const btnWorld=150/scale;
  BOUNDS.xMin=Math.max(70,VIEW.x0+90);
  BOUNDS.xMax=Math.min(VIEW.x1-btnWorld-20,830);
  if(BOUNDS.xMax<BOUNDS.xMin+140)BOUNDS.xMax=BOUNDS.xMin+140;
}
function resize(){
  dpr=Math.min(window.devicePixelRatio||1,2);
  const w=window.innerWidth,h=window.innerHeight;
  cvs.width=Math.round(w*dpr);cvs.height=Math.round(h*dpr);
  scale=Math.max(w/W,h/H);offX=(w-W*scale)/2;offY=(h-H*scale)/2;
  updateView();
}
window.addEventListener('resize',resize);
resize();

function shade(hex,amt){
  if(!hex||hex[0]!=='#')return hex||'#555';
  if(hex.slice(0,4)==='rgb('){return hex;}
  const n=parseInt(hex.slice(1),16);
  let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  r=Math.max(0,Math.round(r*(1-amt)));g=Math.max(0,Math.round(g*(1-amt)));b=Math.max(0,Math.round(b*(1-amt)));
  return 'rgb('+r+','+g+','+b+')';
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawCover(img,x,y,w,h){
  if(!img)return;
  const ir=img.width/img.height,r=w/h;let sw,sh,sx,sy;
  if(ir>r){sh=img.height;sw=sh*r;sx=(img.width-sw)/2;sy=0;}
  else{sw=img.width;sh=sw/r;sx=0;sy=(img.height-sh)/2;}
  ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);
}
function drawCutHead(img,cx,bottom,w,h){
  if(!(img&&img.complete&&img.naturalWidth))return false;
  const x=cx-w/2,y=bottom-h,r=Math.min(5,w/4,h/4);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h-r);
  ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);
  ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.closePath();ctx.clip();
  ctx.drawImage(img,x,y,w,h);
  ctx.restore();
  return true;
}

function drawBackground(t,s){
  // sky
  const sky=ctx.createLinearGradient(0,0,0,332);
  sky.addColorStop(0,'#080b22');sky.addColorStop(.55,'#1d1638');sky.addColorStop(1,'#3a1d38');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,332);
  // stars
  for(let i=0;i<70;i++){
    const x=hash2(i,3)*W,y=hash2(i,11)*210+6;
    const tw=.35+.45*Math.abs(Math.sin(t*1.6+i));
    ctx.fillStyle='rgba(235,230,255,'+tw.toFixed(2)+')';
    const sz=hash2(i,17)>.85?2:1.2;
    ctx.fillRect(x,y,sz,sz);
  }
  // moon
  ctx.save();
  const mg=ctx.createRadialGradient(804,82,6,804,82,120);
  mg.addColorStop(0,'rgba(255,238,190,.35)');mg.addColorStop(.4,'rgba(255,220,160,.1)');mg.addColorStop(1,'rgba(255,220,160,0)');
  ctx.fillStyle=mg;ctx.fillRect(660,0,290,240);
  ctx.fillStyle='#f2e6c2';ctx.beginPath();ctx.arc(804,82,40,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(190,170,130,.22)';
  ctx.beginPath();ctx.arc(792,70,7,0,6.283);ctx.fill();
  ctx.beginPath();ctx.arc(818,92,5,0,6.283);ctx.fill();
  ctx.beginPath();ctx.arc(798,98,3.5,0,6.283);ctx.fill();
  ctx.restore();
  // far skyline
  ctx.fillStyle='#121029';
  const towers=[[0,246,52],[52,232,40],[92,258,46],[138,238,32],[170,250,54],[224,224,36],[260,246,52],[312,236,40],[352,256,50],[402,230,34],[436,248,46],[482,240,36],[518,252,44],[562,236,38],[600,252,40],[640,228,30],[670,246,44],[714,238,36],[750,254,42],[792,232,34],[826,250,48],[874,240,38],[912,256,48]];
  for(const tt of towers){
    ctx.fillRect(tt[0],tt[1],tt[2],332-tt[1]);
    if(tt[2]>40){ctx.fillRect(tt[0]+tt[2]/2-3,tt[1]-24,6,24);}
  }
  // ---- buildings ----
  // left blocks
  drawFacade(0,158,176,160,'#1c1a31','#121022',3,4,7);
  drawFacade(176,126,164,192,'#221c38','#17132a',3,5,19);
  drawFacade(340,168,180,150,'#1b2035','#121726',4,4,31);
  // bar building
  ctx.fillStyle='#2b1a2d';ctx.fillRect(520,104,440,214);
  ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=1;
  for(let y=112;y<318;y+=14){ctx.beginPath();ctx.moveTo(520,y);ctx.lineTo(960,y);ctx.stroke();}
  for(let x=540;x<960;x+=44){ctx.beginPath();ctx.moveTo(x,104);ctx.lineTo(x,318);ctx.stroke();}
  ctx.fillStyle='#1b1020';ctx.fillRect(520,104,440,8);
  // neon sign
  ctx.save();
  ctx.shadowColor='rgba(255,170,60,.85)';ctx.shadowBlur=18;
  ctx.fillStyle='#160d18';rr(556,116,368,38,8);ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,.65)';ctx.lineWidth=2;rr(556,116,368,38,8);ctx.stroke();
  ctx.fillStyle='#ffd166';ctx.font='italic 900 26px system-ui,sans-serif';ctx.textAlign='center';
  ctx.fillText('БИРМАГ',740,145);
  ctx.restore();
  ctx.textAlign='left';
  // photo facade
  ctx.save();
  ctx.shadowColor='rgba(255,160,70,.35)';ctx.shadowBlur=22;
  ctx.fillStyle='#120c14';rr(644,160,208,152,8);ctx.fill();
  ctx.restore();
  ctx.save();rr(646,162,204,148,7);ctx.clip();
  if(IMG.beermug)drawCover(IMG.beermug,646,162,204,148);else{ctx.fillStyle='#3a2a1c';ctx.fillRect(646,162,204,148);}
  const og=ctx.createLinearGradient(0,250,0,310);og.addColorStop(0,'rgba(10,6,14,0)');og.addColorStop(1,'rgba(10,6,14,.75)');
  ctx.fillStyle=og;ctx.fillRect(646,162,204,148);
  ctx.restore();
  ctx.strokeStyle='rgba(255,209,102,.5)';ctx.lineWidth=2;rr(646,162,204,148,7);ctx.stroke();
  // door + window left of photo
  ctx.fillStyle='#150e16';ctx.fillRect(548,176,74,142);ctx.strokeStyle='rgba(255,209,102,.25)';ctx.lineWidth=2;ctx.strokeRect(548,176,74,142);
  const dg=ctx.createLinearGradient(0,180,0,318);dg.addColorStop(0,'rgba(255,170,80,.45)');dg.addColorStop(1,'rgba(120,50,20,.25)');
  ctx.fillStyle=dg;ctx.fillRect(558,188,54,130);
  ctx.fillStyle='rgba(255,209,102,.7)';ctx.beginPath();ctx.arc(606,258,3,0,6.283);ctx.fill();
  // poster right of photo
  ctx.fillStyle='#1c1220';ctx.fillRect(864,176,70,136);ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=1.5;ctx.strokeRect(864,176,70,136);
  ctx.fillStyle='#ffd166';ctx.font='italic 900 13px system-ui,sans-serif';ctx.textAlign='center';
  ctx.fillText('ПЯТ-',899,210);ctx.fillText('НИЦА',899,228);
  ctx.fillStyle='rgba(255,255,255,.6)';ctx.font='700 9px system-ui,sans-serif';ctx.fillText('КАЖДУЮ',899,250);ctx.fillText('НЕДЕЛЮ',899,264);
  ctx.textAlign='left';

  // street lamp glow (behind figures)
  for(const lx of [214,498]){
    ctx.save();
    const lg=ctx.createRadialGradient(lx+34,176,4,lx+34,176,150);
    lg.addColorStop(0,'rgba(255,214,140,.5)');lg.addColorStop(.35,'rgba(255,190,110,.18)');lg.addColorStop(1,'rgba(255,170,90,0)');
    ctx.fillStyle=lg;ctx.fillRect(lx-130,40,330,260);
    // cone on ground
    const cg=ctx.createLinearGradient(lx+34,180,lx+34,GROUND);
    cg.addColorStop(0,'rgba(255,200,120,.16)');cg.addColorStop(1,'rgba(255,180,90,0)');
    ctx.fillStyle=cg;ctx.beginPath();ctx.moveTo(lx+22,180);ctx.lineTo(lx+46,180);ctx.lineTo(lx+150,GROUND+20);ctx.lineTo(lx-90,GROUND+20);ctx.closePath();ctx.fill();
    ctx.restore();
    // pole
    ctx.strokeStyle='#0f0e18';ctx.lineWidth=7;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(lx,330);ctx.lineTo(lx,196);ctx.quadraticCurveTo(lx,176,lx+26,176);ctx.stroke();
    ctx.fillStyle='#0f0e18';rr(lx+20,170,32,13,6);ctx.fill();
    ctx.fillStyle='#ffe6a8';ctx.beginPath();ctx.ellipse(lx+36,182,11,5,0,0,6.283);ctx.fill();
  }
  // sidewalk
  ctx.fillStyle='#2b2a40';ctx.fillRect(0,318,W,30);
  ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(0,318,W,3);
  ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=1.5;
  for(let x=22;x<W;x+=74){ctx.beginPath();ctx.moveTo(x,320);ctx.lineTo(x-8,347);ctx.stroke();}
  // spectators silhouettes
  for(let i=0;i<4;i++){
    const sx=[76,304,462,64][i],ph=i*1.7;
    const bob=Math.sin(t*2.1+ph)*2;
    ctx.fillStyle='rgba(10,9,18,.86)';
    rr(sx-15,296+bob,30,50,12);ctx.fill();
    ctx.beginPath();ctx.arc(sx,288+bob,12,0,6.283);ctx.fill();
    if(i===1){ctx.fillStyle='rgba(10,9,18,.86)';ctx.fillRect(sx+10,282+bob,5,22);}
    ctx.fillStyle='rgba(255,200,120,.25)';ctx.beginPath();ctx.arc(sx-4,285+bob,3,0,6.283);ctx.fill();
  }
  // curb
  ctx.fillStyle='#12111c';ctx.fillRect(0,346,W,9);
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(0,346,W,2);
  // asphalt
  const ag=ctx.createLinearGradient(0,354,0,H);
  ag.addColorStop(0,'#1a1925');ag.addColorStop(.6,'#12111a');ag.addColorStop(1,'#0b0a12');
  ctx.fillStyle=ag;ctx.fillRect(0,354,W,H-354);
  for(let i=0;i<90;i++){
    const x=hash2(i,41)*W,y=360+hash2(i,43)*(H-364);
    ctx.fillStyle='rgba(255,255,255,'+(0.02+hash2(i,47)*.03).toFixed(2)+')';
    ctx.fillRect(x,y,2,2);
  }
  // road dashed line
  ctx.strokeStyle='rgba(255,209,102,.2)';ctx.lineWidth=5;ctx.setLineDash([54,40]);
  ctx.beginPath();ctx.moveTo(0,512);ctx.lineTo(W,512);ctx.stroke();ctx.setLineDash([]);
  // puddles with reflections
  ctx.fillStyle='rgba(120,150,255,.07)';
  ctx.beginPath();ctx.ellipse(176,504,78,11,0,0,6.283);ctx.fill();
  ctx.beginPath();ctx.ellipse(748,392,64,9,0,0,6.283);ctx.fill();
  ctx.fillStyle='rgba(255,160,70,.10)';
  ctx.beginPath();ctx.ellipse(700,470,90,12,0,0,6.283);ctx.fill();
  ctx.beginPath();ctx.ellipse(320,420,58,8,0,0,6.283);ctx.fill();
  // fence line at back edge of sidewalk
  ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,332);ctx.lineTo(W,332);ctx.stroke();
}
function drawFacade(x,y,w,h,color,dark,cols,rows,seed){
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=dark;ctx.fillRect(x,y,w,7);
  const cw=w/cols,rh=(h-22)/rows;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const wx=x+c*cw+cw*.24,wy=y+16+r*rh+rh*.18,ww=cw*.52,wh=rh*.55;
    const hv=hash2(seed+c*7,r*13+seed);
    if(hv>.52){ctx.fillStyle=hv>.85?'#ffd88a':'#e8a85a';ctx.globalAlpha=.78;ctx.fillRect(wx,wy,ww,wh);ctx.globalAlpha=1;}
    else{ctx.fillStyle='rgba(8,10,20,.65)';ctx.fillRect(wx,wy,ww,wh);}
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;ctx.strokeRect(wx,wy,ww,wh);
  }
}

function drawFighter(f){
  const s=state,cfg=f.cfg,sc=cfg.scale||1,t=s.time;
  const airH=Math.max(0,GROUND-f.y);
  const lying=f.ko||f.downT>0;
  const shW=28*sc*(1-Math.min(.45,airH/280));
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,'+(.42-Math.min(.24,airH/520))+')';
  ctx.beginPath();ctx.ellipse(lying?clamp(f.x,BOUNDS.xMin,W-BOUNDS.xMin):f.x,GROUND+2,lying?46*sc:shW,7*sc,0,0,6.283);ctx.fill();
  ctx.restore();

  const effFacing=lying?(f.x>W/2?1:-1):f.facing;
  let drawX=f.x;
  if(lying){
    const reach=160*sc+16;
    if(effFacing===1)drawX=Math.max(drawX,VIEW.x0+reach);
    else drawX=Math.min(drawX,VIEW.x1-reach);
  }
  ctx.save();
  ctx.translate(drawX,f.y);
  if(lying){
    ctx.translate(-effFacing*10*sc,-14*sc);
    ctx.rotate(-effFacing*1.26);
  }
  ctx.scale(effFacing*sc,sc);
  const flash=f.flash>0;
  const bodyCol=flash?'#ffffff':cfg.color;
  const bodyDark=flash?'#e8e8e8':shade(cfg.color,.38);
  const pantsCol=flash?'#f0f0f0':cfg.pants;
  const accent=flash?'#ffffff':cfg.accent;
  const skin=flash?'#ffffff':'#e2b08a';

  const at=f.attack;
  const atProg=at?(at.phase==='startup'?1-clamp(at.t/at.move.startup,0,1):1-clamp(at.t/at.move.recover,0,1)):0;
  const isAirKick=!!(at&&at.kind==='air'&&at.airKind==='kick');
  const isAirPunch=!!(at&&at.kind==='air'&&at.airKind==='punch');
  const isKickStand=!!((at&&at.kind==='heavy')||f.specialDash);
  const isKick=isKickStand||isAirKick;
  const isPunch=!!(at&&(at.kind==='light'||isAirPunch));

  let tilt=0;
  if(!lying){
    if(f.hitstun>0)tilt=-0.14;
    else if(f.blockstun>0)tilt=-0.07;
    else if(f.attack){
      if(at.phase==='startup'){
        if(at.kind==='heavy')tilt=-0.05+0.18*atProg;
        else if(at.kind==='air'&&at.airKind==='kick')tilt=0.16;
        else tilt=0.07*atProg;
      }else{
        tilt=at.kind==='heavy'?0.18*(1-atProg):0.08*(1-atProg);
      }
    }else if(f.blocking)tilt=0.04;
    else if(f.lockT>0)tilt=0.08;
  }
  if(tilt){ctx.translate(0,-30);ctx.rotate(tilt);ctx.translate(0,30);}

  const bob=Math.sin(t*3+f.x*.05)*1.2;
  const walking=f.moving&&!f.airborne&&!f.attack&&!lying&&!f.blocking;
  const swing=walking?Math.sin(f.walkT)*11:(f.airborne?7:0);
  const crouch=f.blocking?3:(cfg.key==='sanya'&&f.welder>0.55?6:0);
  const lerp=(a,b,k)=>a+(b-a)*k;
  const limb=(x1,y1,x2,y2,x3,y3,col,w,fist)=>{
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.stroke();
    if(fist){ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x3,y3,w*.62,0,6.283);ctx.fill();
      ctx.strokeStyle=flash?'#fff':shade(cfg.color,.4);ctx.lineWidth=1.2;ctx.stroke();}
  };

  // ---- legs ----
  if(isKick){
    // support leg
    ctx.strokeStyle=pantsCol;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(-6,-38);ctx.lineTo(-8,-20);ctx.lineTo(-9,-4);ctx.stroke();
    ctx.strokeStyle=flash?'#fff':'#15131b';ctx.lineWidth=9;
    ctx.beginPath();ctx.moveTo(-9,-4);ctx.lineTo(-2,-4);ctx.stroke();
    // kicking leg: rising from low to high (снизу вверх)
    const extX=isAirKick?52:56, extY=isAirKick?-66:-76;
    const extKX=isAirKick?28:32, extKY=isAirKick?-50:-52;
    let lowX=8,lowY=-4,lowKX=8,lowKY=-20;
    if(isAirKick){lowX=4;lowY=-26;lowKX=4;lowKY=-26;}
    let fx,fy,kx,ky;
    if(f.specialDash||!at){fx=extX;fy=extY;kx=extKX;ky=extKY;}
    else if(at.phase==='startup'){
      const k=atProg;
      fx=lerp(lowX,extX,k);fy=lerp(lowY,extY,k);
      kx=lerp(lowKX,extKX,k);ky=lerp(lowKY,extKY,k);
    }else{
      const k=atProg;
      fx=lerp(extX,lowX,k);fy=lerp(extY,lowY,k);
      kx=lerp(extKX,lowKX,k);ky=lerp(extKY,lowKY,k);
    }
    ctx.strokeStyle=pantsCol;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(6,-38);ctx.lineTo(kx,ky);ctx.lineTo(fx,fy);ctx.stroke();
    ctx.strokeStyle=flash?'#fff':'#15131b';ctx.lineWidth=10;
    const sdx=fx-kx,sdy=fy-ky,sl=Math.hypot(sdx,sdy)||1;
    ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+(sdx/sl)*8+3,fy+(sdy/sl)*8-2);ctx.stroke();
  }else{
    ctx.strokeStyle=pantsCol;ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';
    const l1x=-7+(f.airborne?-7:swing*.8),l2x=7+(f.airborne?11:-swing*.8);
    ctx.beginPath();ctx.moveTo(-6,-38);ctx.lineTo(-7,-20);ctx.lineTo(l1x,-5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(6,-38);ctx.lineTo(7,-20);ctx.lineTo(l2x,-5);ctx.stroke();
    ctx.strokeStyle=flash?'#fff':'#15131b';ctx.lineWidth=9;
    ctx.beginPath();ctx.moveTo(l1x,-4);ctx.lineTo(l1x+6,-4);ctx.stroke();
    ctx.beginPath();ctx.moveTo(l2x,-4);ctx.lineTo(l2x+7,-4);ctx.stroke();
  }

  // ---- torso ----
  ctx.save();
  ctx.translate(0,crouch+bob*.35);
  ctx.fillStyle=bodyCol;
  rr(-20,-88,40,52,13);ctx.fill();
  ctx.strokeStyle=flash?'#fff':shade(cfg.color,.55);ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-84);ctx.lineTo(0,-44);ctx.stroke();
  ctx.fillStyle=bodyDark;ctx.fillRect(-19,-46,38,5);
  if(cfg.key==='ruslan'){ctx.strokeStyle=bodyDark;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-11,-64);ctx.lineTo(11,-64);ctx.stroke();}
  if(cfg.key==='vladimir'){ctx.strokeStyle='#ffd166';ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(0,-86,15,0.25,Math.PI-0.25);ctx.stroke();}
  if(cfg.key==='queen'){ctx.fillStyle=accent;ctx.beginPath();ctx.moveTo(-17,-48);ctx.lineTo(17,-48);ctx.lineTo(23,-32);ctx.lineTo(-23,-32);ctx.closePath();ctx.fill();}
  ctx.restore();

  // ---- head (cut-out model, enlarged) ----
  const hx=2,hy=-103+crouch+bob*.35;
  const headDims={sanya:[27,40],ruslan:[25,40],vitya:[28,38],queen:[25,42],vladimir:[30,36]};
  const hd=headDims[cfg.key]||[26,38];
  const faceImg=cfg.face?IMG[cfg.face]:null;
  const drewHead=faceImg?drawCutHead(faceImg,hx,hy+hd[1]/2,hd[0],hd[1]):false;
  if(!drewHead){
    ctx.fillStyle=flash?'#fff':'#d9a37a';ctx.beginPath();ctx.arc(hx,hy,22,0,6.283);ctx.fill();
    ctx.fillStyle=flash?'#fff':'#2c3e5a';
    ctx.beginPath();ctx.arc(hx,hy-2,22,Math.PI,0);ctx.fill();ctx.fillRect(hx-22,hy-8,44,10);
    ctx.fillStyle='#1a1418';ctx.beginPath();ctx.arc(hx+7,hy+1,2.4,0,6.283);ctx.fill();ctx.beginPath();ctx.arc(hx-5,hy+1,2.4,0,6.283);ctx.fill();
    ctx.strokeStyle='#7a4a3a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hx-2,hy+13);ctx.lineTo(hx+7,hy+13);ctx.stroke();
  }
  if(f.meter>=100&&!f.ko){
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.strokeStyle=f.isPlayer?'rgba(255,209,102,.7)':'rgba(255,90,90,.7)';
    ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-2,32+Math.sin(t*6)*3,9,0,0,6.283);ctx.stroke();
    ctx.restore();
  }

  // ---- arms (two segments each, with fists) ----
  const shF=[9,-78+crouch], shB=[-9,-78+crouch];
  let fe=[17,-68+crouch], fh=[22,-84+crouch];
  let be=[-17,-68+crouch], bh=[-10,-56+crouch];
  if(f.blocking){
    fe=[13,-72+crouch];fh=[25,-88+crouch];
    be=[3,-68+crouch];bh=[21,-72+crouch];
  }else if(isKick){
    fe=[16,-70+crouch];fh=[9,-58+crouch];
    be=[-16,-72+crouch];bh=[-25,-64+crouch];
  }else if(isPunch&&at){
    const ge=[17,-68+crouch],gh=[22,-84+crouch];
    const ee=[24,-76+crouch],eh=[47,-74+crouch];
    const k=at.phase==='startup'?atProg:1-atProg;
    fe=[lerp(ge[0],ee[0],k),lerp(ge[1],ee[1],k)];
    fh=[lerp(gh[0],eh[0],k),lerp(gh[1],eh[1],k)];
    be=[-18,-72+crouch];bh=[-24,-66+crouch];
  }else if(cfg.key==='ruslan'&&f.rapT>0){
    fe=[18,-76+crouch];fh=[17,-96+crouch];
  }else if(cfg.key==='sanya'&&f.welder>0){
    fe=[16,-66+crouch];fh=[28,-32+crouch];
  }else if(walking){
    const sw=Math.sin(f.walkT+3.14)*5;
    fe=[17+sw,-68+crouch];fh=[22+sw*1.4,-84+crouch];
    be=[-17-sw,-68+crouch];bh=[-10-sw*1.2,-56+crouch];
  }else if(f.lockT>0&&!f.attack){
    fe=[18,-74+crouch];fh=[28,-62+crouch];
  }else if(f.airborne){
    fe=[16,-72+crouch];fh=[20,-88+crouch];
  }

  // back arm with fist (no weapon — both hands are plain fists)
  limb(shB[0],shB[1],be[0],be[1],bh[0],bh[1],bodyDark,9,true);
  // front arm with fist
  limb(shF[0],shF[1],fe[0],fe[1],fh[0],fh[1],flash?'#fff':shade(cfg.color,.18),9,true);

  if(f.blocking){
    ctx.save();ctx.globalAlpha=.3;ctx.fillStyle='#9cc4ff';
    ctx.beginPath();ctx.arc(28,-74+crouch,26,Math.PI*.62,Math.PI*1.42);ctx.lineTo(28,-74+crouch);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(156,196,255,.75)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }
  // Ruslan mic while rapping
  if(cfg.key==='ruslan'&&f.rapT>0){
    ctx.fillStyle=flash?'#fff':'#2b2b38';ctx.beginPath();ctx.arc(fh[0]+3,fh[1]-4,5,0,6.283);ctx.fill();
    ctx.strokeStyle='#d8f2a2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(fh[0]+3,fh[1]-4,7,0,6.283);ctx.stroke();
  }
  // Ruslan rap sound rings near head
  if(cfg.key==='ruslan'&&f.rapT>0){
    ctx.save();ctx.strokeStyle='#d8f2a2';ctx.globalAlpha=.55;ctx.lineWidth=2.5;
    for(let i=0;i<3;i++){const rr2=16+i*9+Math.sin(t*18+i)*2;ctx.beginPath();ctx.arc(20,-104,rr2,-0.7,0.7);ctx.stroke();}
    ctx.restore();
  }
  // Sanya welding machine (pulled from the bosom) during super / fatality
  if(cfg.key==='sanya'&&f.welder>0){
    ctx.save();
    const wx=34,wy=0;
    ctx.fillStyle=flash?'#fff':'#3a2f3a';rr(wx,wy-30,40,30,6);ctx.fill();
    ctx.strokeStyle='#ffb23f';ctx.lineWidth=2;rr(wx,wy-30,40,30,6);ctx.stroke();
    ctx.fillStyle='#ffb23f';ctx.fillRect(wx+5,wy-25,30,5);
    ctx.fillStyle='#8a8fa3';ctx.beginPath();ctx.arc(wx+20,wy-12,7,0,6.283);ctx.fill();
    ctx.fillStyle='#1a1424';ctx.beginPath();ctx.arc(wx+20,wy-12,3,0,6.283);ctx.fill();
    ctx.strokeStyle='#1a1424';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(wx+8,wy-30);ctx.lineTo(wx+8,wy-38);ctx.lineTo(wx+32,wy-38);ctx.lineTo(wx+32,wy-30);ctx.stroke();
    ctx.strokeStyle='#c25a14';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(wx+40,wy-16);ctx.quadraticCurveTo(wx+52,wy-26,52,wy-14);ctx.stroke();
    ctx.globalCompositeOperation='lighter';
    const glow=ctx.createRadialGradient(wx+22,wy-2,1,wx+22,wy-2,28);
    glow.addColorStop(0,'rgba(255,240,170,.95)');glow.addColorStop(.4,'rgba(255,160,60,.5)');glow.addColorStop(1,'rgba(255,120,40,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.arc(wx+22,wy-2,28,0,6.283);ctx.fill();
    ctx.strokeStyle='#fff6c8';ctx.lineWidth=2;
    for(let i=0;i<5;i++){
      const aa=-2.6+i*.55+Math.sin(t*31+i)*.18;
      ctx.beginPath();ctx.moveTo(wx+22,wy-2);ctx.lineTo(wx+22+Math.cos(aa)*(12+Math.abs(Math.sin(t*47+i*2))*16),wy-2+Math.sin(aa)*(9+Math.abs(Math.cos(t*53+i))*14));ctx.stroke();
    }
    ctx.restore();
  }
  // swing FX: straight punch streaks / rising kick arc
  if(at){
    const alpha=at.phase==='startup'?clamp(atProg-.3,0,1)*.35:clamp(1-atProg*1.3,0,1)*.9;
    if(alpha>0.03){
      ctx.save();ctx.strokeStyle=flash?'#fff':cfg.accent;ctx.globalAlpha=alpha;ctx.lineCap='round';
      if(isKick){
        ctx.lineWidth=10;
        ctx.beginPath();ctx.arc(6,-38,50,-1.2,-0.2);ctx.stroke();
      }else{
        ctx.lineWidth=6;
        ctx.beginPath();ctx.moveTo(fh[0]-14,fh[1]-6);ctx.lineTo(fh[0]+16,fh[1]-6);ctx.stroke();
        ctx.beginPath();ctx.moveTo(fh[0]-10,fh[1]+4);ctx.lineTo(fh[0]+12,fh[1]+4);ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();

  // enemy windup indicator
  if(!f.isPlayer&&!f.ko&&(f.specialDash||(f.attack&&f.attack.move.knockdown&&f.attack.phase==='startup'))){
    const px=f.x,py=f.y-160+Math.sin(t*18)*3;
    ctx.save();
    ctx.fillStyle='#ff5d5d';ctx.font='italic 900 26px system-ui,sans-serif';ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=4;
    ctx.strokeText('!',px,py);ctx.fillText('!',px,py);
    ctx.restore();ctx.textAlign='left';
  }
}

function drawProjectiles(s){
  const t=s.time;
  for(const p of s.proj||[]){}
  for(const p of s.projectiles){
    if(p.delay>0)continue;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(0,0,1,0,0,p.r*3.2);
    g.addColorStop(0,p.color);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=.55;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,p.r*3.2,0,6.283);ctx.fill();
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(p.kind==='wave'){
      const dir=p.facing||Math.sign(p.vx)||1;
      ctx.save();
      ctx.scale(dir,1);ctx.globalCompositeOperation='lighter';
      for(let w=0;w<5;w++){
        const ox=-w*20+Math.sin(t*18+w)*3;
        ctx.strokeStyle='rgba(216,242,162,'+(0.95-w*0.16)+')';
        ctx.lineWidth=6-w;
        ctx.beginPath();ctx.arc(ox,0,56-w*3+Math.sin(t*14+w*1.3)*3,-1.0,1.0);ctx.stroke();
      }
      ctx.strokeStyle='rgba(122,216,238,.85)';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(-8,0,72,-.85,.85);ctx.stroke();
      ctx.restore();
      ctx.font='italic 900 30px system-ui,sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
      const ws=[['СЛОВО!','#ffe08a',-58],['РИФМА!','#d8f2a2',-20],['ПАНЧ!','#9ff0ff',18],['БИТ!','#ffb3d9',54]];
      for(let i=0;i<ws.length;i++){
        const wy=ws[i][2]+Math.sin(t*8+i*1.7)*3;
        const wx2=-8+i*4+Math.sin(t*7+i)*4;
        ctx.strokeStyle='rgba(6,10,16,.92)';ctx.lineWidth=7;ctx.strokeText(ws[i][0],wx2,wy);
        ctx.fillStyle=ws[i][1];ctx.fillText(ws[i][0],wx2,wy);
      }
      ctx.textAlign='left';
      ctx.restore();
      continue;
    }
    if(p.kind==='nut'){
      ctx.rotate(t*12+ (p.x*.01));
      ctx.fillStyle=p.color;
      ctx.beginPath();ctx.ellipse(0,0,11,7,0,0,6.283);ctx.fill();
      ctx.strokeStyle='#fffbdc';ctx.lineWidth=2;ctx.stroke();
    }else if(p.kind==='bottle'){
      ctx.rotate(Math.atan2(p.vy,p.vx));
      ctx.fillStyle=flashGreen(p.color);rr(-11,-5,18,10,4);ctx.fill();
      ctx.fillStyle='#3d6b52';rr(7,-2.5,9,5,2);ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.5;rr(-11,-5,18,10,4);ctx.stroke();
    }else{
      ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(0,0,p.r,0,6.283);ctx.fill();
    }
    ctx.restore();
  }
}
function flashGreen(c){return c||'#7fbf9f';}

function drawFx(s){
  const t=s.time;
  for(const f of s.fx){
    const k=clamp(1-f.life/f.max,0,1);
    ctx.save();
    if(f.type==='spark'){
      ctx.globalAlpha=1-k;ctx.strokeStyle=f.color;ctx.lineWidth=f.big?4:2.5;ctx.lineCap='round';
      const R=f.big?30:18;
      for(let i=0;i<6;i++){const a=i*1.047+k*.6;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*R*.35,f.y+Math.sin(a)*R*.35);ctx.lineTo(f.x+Math.cos(a)*R,f.y+Math.sin(a)*R);ctx.stroke();}
    }else if(f.type==='block'){
      ctx.globalAlpha=1-k;ctx.strokeStyle='#9cc4ff';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(f.x,f.y,16+k*18,-1.1,1.1);ctx.stroke();
      ctx.lineWidth=2;ctx.beginPath();ctx.arc(f.x,f.y,22+k*14,-.8,.8);ctx.stroke();
    }else if(f.type==='impact'){
      ctx.globalAlpha=1-k;
      const R=(f.big?46:30)*(0.55+k*0.75);
      ctx.strokeStyle=f.color;ctx.lineWidth=f.big?5:3.5;ctx.lineCap='round';
      for(let i=0;i<8;i++){
        const a=i*0.785+k*.3,r1=R*(i%2?0.45:0.7),r2=R;
        ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);ctx.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);ctx.stroke();
      }
      ctx.fillStyle=f.color;ctx.beginPath();ctx.arc(f.x,f.y,Math.max(1,R*.32*(1-k)),0,6.283);ctx.fill();
    }else if(f.type==='waveburst'){
      ctx.globalAlpha=1-k;ctx.strokeStyle=f.color;ctx.lineWidth=6*(1-k)+2;
      for(let r=0;r<3;r++){
        const rad=(30+120*k)*(1-r*.28);
        ctx.beginPath();ctx.arc(f.x,f.y,rad,-1.0,1.0);ctx.stroke();
      }
    }else if(f.type==='slam'){
      ctx.globalAlpha=1-k;
      ctx.strokeStyle=f.color;ctx.lineWidth=6*(1-k)+2;
      for(let r=0;r<2;r++){
        const rad=(f.range||150)*(0.25+0.75*k)*(1-r*.35);
        ctx.beginPath();ctx.ellipse(f.x,f.y,rad,rad*.32,0,0,6.283);ctx.stroke();
      }
      // lightning cracks
      ctx.strokeStyle='#ffe28a';ctx.lineWidth=3;ctx.lineJoin='round';ctx.shadowColor=f.color;ctx.shadowBlur=12;
      const dir=f.dir||1,range=(f.range||150);
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.moveTo(f.x,f.y-4);
        let px=f.x,py=f.y-4;
        const steps=5;
        for(let i=1;i<=steps;i++){
          px=f.x+dir*(range*i/steps)*(1-k*.2);
          py=f.y-4-(Math.random()-.3)*26;
          ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
function drawParts(s){
  for(const p of s.parts){
    ctx.save();ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;
    ctx.beginPath();ctx.arc(p.x,p.y,p.size*(0.5+0.5*p.life/p.max),0,6.283);ctx.fill();ctx.restore();
  }
}
function drawTexts(s){
  for(const p of s.texts){
    ctx.save();
    ctx.globalAlpha=clamp(p.life/p.max,0,1);
    ctx.font='italic 900 '+p.size+'px system-ui,sans-serif';ctx.textAlign='center';
    ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=4;ctx.strokeText(p.text,p.x,p.y);
    ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,p.y);
    ctx.restore();
  }
  ctx.textAlign='left';
}

function bigBanner(text,x,y,size,fill,stroke,scaleIn){
  ctx.save();
  ctx.translate(x,y);ctx.scale(scaleIn,scaleIn);ctx.textAlign='center';
  ctx.font='italic 900 '+size+'px system-ui,sans-serif';
  ctx.lineJoin='round';ctx.strokeStyle=stroke||'#1a0d12';ctx.lineWidth=Math.max(6,size*.14);
  ctx.strokeText(text,0,0);
  ctx.fillStyle=fill;ctx.fillText(text,0,0);
  ctx.restore();
  ctx.textAlign='left';
}
function fitBanner(text,x,y,maxW,size,fill,stroke){
  ctx.save();ctx.font='italic 900 '+size+'px system-ui,sans-serif';
  const wdt=ctx.measureText(text).width;ctx.restore();
  const sz=wdt>maxW?size*maxW/wdt:size;
  bigBanner(text,x,y,sz,fill,stroke,1);
}
function drawAnnounce(s){
  const a=s.announce;
  if(s.phase==='versus'){
    ctx.save();
    ctx.fillStyle='rgba(6,4,12,.62)';ctx.fillRect(0,132,W,296);
    ctx.fillStyle='rgba(255,209,102,.5)';ctx.fillRect(0,132,W,2);ctx.fillRect(0,426,W,2);
    const pname=s.player.cfg.name.toUpperCase(),ename=s.enemy.cfg.name.toUpperCase();
    fitBanner(pname,228,246,340,38,'#ffffff','#160a10');
    fitBanner(ename,732,246,340,38,s.enemy.cfg.boss?'#ff8a8a':'#ffffff','#160a10');
    const vs=1+Math.sin(s.time*5)*.07;
    bigBanner('VS',480,258,72,'#ffd166','#3a1206',vs);
    ctx.textAlign='center';
    ctx.font='italic 900 15px system-ui,sans-serif';ctx.fillStyle='#ffd166';
    ctx.fillText('БОЙ '+(s.matchIdx+1)+' / '+LADDER.length+' · '+LADDER[s.matchIdx].title,480,300);
    // story wrapped into lines (depends on chosen hero)
    ctx.font='700 13px system-ui,sans-serif';ctx.fillStyle='#e8defa';
    const words=ladderStory(LADDER[s.matchIdx],s.heroKey).split(' ');
    const lines=[];let line='';
    for(const w of words){const test=line?line+' '+w:w;if(ctx.measureText(test).width>820&&line){lines.push(line);line=w;}else line=test;}
    if(line)lines.push(line);
    lines.slice(0,4).forEach((ln,i)=>ctx.fillText(ln,480,330+i*20));
    ctx.restore();ctx.textAlign='left';
    return;
  }
  if(!a)return;
  const k=clamp(1-a.t/a.dur,0,1);
  if(a.style==='round'){
    const sc=Math.min(1,1.5-Math.min(k*6,1)*.5);
    bigBanner(a.text,480,280,58,'#ffd166','#2a0e08',sc);
  }else if(a.style==='fight'){
    bigBanner(a.text,480,290,96,'#ffdf6b','#5a1206',1.15-.15*Math.min(1,k*5));
  }else if(a.style==='ko'){
    bigBanner(a.text,480,280,100,'#ff5d5d','#1c0508',1.25-.25*Math.min(1,k*4));
  }else if(a.style==='super'){
    ctx.save();
    ctx.globalAlpha=clamp(a.t*2.2,0,1);
    ctx.fillStyle='rgba(8,5,14,.55)';ctx.fillRect(0,196,W,76);
    bigBanner(a.text,480,244,40,'#ffd166','#2a0d40',1);
    if(a.sub){ctx.textAlign='center';ctx.font='italic 800 14px system-ui,sans-serif';ctx.fillStyle='#e2d6ff';ctx.fillText(a.sub.toUpperCase(),480,214);ctx.textAlign='left';}
    ctx.restore();
  }else if(a.style==='finish'){
    const pulse=1+Math.sin(performance.now()/90)*.06;
    bigBanner(a.text,480,190,54,'#ffd166','#3a0b06',pulse);
    if(a.sub){ctx.save();ctx.textAlign='center';ctx.font='italic 800 15px system-ui,sans-serif';ctx.fillStyle='#ffe6b0';ctx.fillText(a.sub.toUpperCase(),480,222);ctx.restore();ctx.textAlign='left';}
  }
}

function drawScreenFx(s){
  // vignette
  const vg=ctx.createRadialGradient(480,270,180,480,270,570);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,2,10,.62)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  if(s.hurtFlashP>0){
    const g=ctx.createRadialGradient(480,270,180,480,270,560);
    g.addColorStop(0,'rgba(255,40,40,0)');g.addColorStop(1,'rgba(255,40,40,'+(s.hurtFlashP*.5)+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  if(s.superFlash>0){ctx.fillStyle='rgba(255,235,190,'+(s.superFlash*.3)+')';ctx.fillRect(0,0,W,H);}
  if(s.phase==='fatality'){ctx.fillStyle='rgba(255,180,60,'+(0.08+0.05*Math.sin(s.time*30))+')';ctx.fillRect(0,0,W,H);}
}
function drawPause(){
  ctx.fillStyle='rgba(5,4,10,.45)';ctx.fillRect(0,0,W,H);
}

function draw(){
  ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*offX,dpr*offY);
  ctx.clearRect(0,0,W,H);
  const s=state;
  const t=performance.now()/1000;
  if(!s||!s.player||!s.enemy){
    drawBackground(t,null);
    ctx.fillStyle='rgba(6,4,12,.55)';ctx.fillRect(0,0,W,H);
    return;
  }
  if(s.phase==='fight'||s.phase==='ko'||s.phase==='finish'||s.phase==='fatality'){
    ctx.save();
    if(s.shake>0)ctx.translate((Math.random()-.5)*12*s.shake,(Math.random()-.5)*8*s.shake);
    drawBackground(t,s);
    drawFighter(s.enemy);
    drawFighter(s.player);
    drawProjectiles(s);
    drawFx(s);
    drawParts(s);
    drawTexts(s);
    ctx.restore();
  }else{
    drawBackground(t,s);
    drawFighter(s.enemy);
    drawFighter(s.player);
  }
  drawScreenFx(s);
  drawAnnounce(s);
  if(s.paused)drawPause();
}
