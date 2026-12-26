const $=id=>document.getElementById(id);
const W=960,H=540;
const GROUND=452;
const BOUNDS={xMin:84,xMax:876};
const IMG_SRC={sanya:'__IMG_SANYA__',rus:'__IMG_RUS__',vitya:'__IMG_VITYA__',beermug:'__IMG_BEERMUG__',queencut:'__IMG_QUEENCUT__',vlad:'__IMG_VLAD__'};
const IMG={};
function loadImages(){return Promise.all(Object.keys(IMG_SRC).map(k=>new Promise(res=>{const im=new Image();im.onload=()=>{IMG[k]=im;res();};im.onerror=()=>{IMG[k]=null;res();};im.src=IMG_SRC[k];})));}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function hash2(x,y){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))^0x5bf03635;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}

const HEROES={
  sanya:{key:'sanya',name:'Санёк',role:'Сварщик',face:'sanya',color:'#ffb23f',pants:'#2a2c40',accent:'#ffd166',scale:1.08,hp:155,speed:200,walkBack:160,airDmg:10,
    desc:'Тяжёлый и надёжный: крепкий прямой удар рукой, пинок снизу вверх и супер-сварочный аппарат по площади.',
    light:[
      {dmg:7,startup:.09,recover:.16,range:76,kb:70,hitstun:.3},
      {dmg:8,startup:.1,recover:.18,range:78,kb:85,hitstun:.31},
      {dmg:13,startup:.15,recover:.32,range:86,kb:210,hitstun:.42,knockdown:true,name:'Хук'}
    ],
    heavy:{dmg:21,startup:.24,recover:.42,range:98,kb:250,hitstun:.46,knockdown:true,name:'Пинок снизу вверх'},
    super:{key:'slam',name:'Сварочный аппарат',desc:'Достаёт из-за пазухи сварочный аппарат и бьёт электродом по земле: сноп искр бьёт по площади, пробивает блок. Если соперник близко — ему не поздоровится.',dmg:46,range:270,unblockable:true}},
  ruslan:{key:'ruslan',name:'Руслан',role:'IT-специалист',face:'rus',color:'#9be37b',pants:'#263040',accent:'#d8f2a2',scale:1.04,hp:125,speed:245,walkBack:205,airDmg:8,
    desc:'Быстрый и дерзкий: шустрые серии, пинок с разворота и супер «Рэп-волна», сносящий соперника.',
    light:[
      {dmg:5,startup:.06,recover:.11,range:74,kb:50,hitstun:.26},
      {dmg:5,startup:.06,recover:.11,range:74,kb:50,hitstun:.26},
      {dmg:10,startup:.1,recover:.24,range:86,kb:170,hitstun:.4,knockdown:false,name:'С разворота'}
    ],
    heavy:{dmg:16,startup:.2,recover:.34,range:94,kb:215,hitstun:.42,knockdown:true,name:'Пинок снизу вверх'},
    super:{key:'wave',name:'Рэп-волна',desc:'Руслан зачитывает рэп — вперёд летит мощная рэп-волна. Блокируется, но пробивает и отбрасывает соперника.',dmg:36,blockable:true}}
};

const LADDER=[
  {key:'vladimir',name:'Турникмэн Вован',title:'Драка за чухонь',story:'Турникмэн Вован увозит Чухонь просто куда-то — не потому, что она ему нужна, а чтобы насолить Саньку. Санёк вступает в драку: Чухонь нужна ему, а Вовану — нет.',hp:110,speed:158,walkBack:130,scale:1.03,color:'#eef3f9',pants:'#22304a',accent:'#ffd166',face:'vlad',airDmg:6,
   light:[
     {dmg:5,startup:.11,recover:.19,range:72,kb:60,hitstun:.27},
     {dmg:5,startup:.11,recover:.19,range:72,kb:60,hitstun:.27},
     {dmg:9,startup:.15,recover:.32,range:78,kb:160,hitstun:.36,knockdown:false}
   ],
   heavy:{dmg:16,startup:.3,recover:.48,range:86,kb:195,hitstun:.42,knockdown:true,name:'Пинок турникмена'},
   super:{key:'bottles',name:'Бутылочный залп',dmg:8,count:3,blockable:true},
   ai:{blockChance:.2,thinkMin:.32,thinkMax:.64,specialCd:5.5,jumpChance:.04,combo:.38}},
  {key:'queen',name:'Королева Гламура',title:'Гламурный передел',story:'Королева Гламура говорит Чухони: «Тебе незачем идти с Саньком. Пошли со мной, оставайся, а Санёк пускай гуляет». Санёк против — и вот уже гламурный передел.',hp:145,speed:172,walkBack:141,scale:1.08,color:'#ff6fb5',pants:'#3a2440',accent:'#ffb3d9',face:'queencut',airDmg:8,
   light:[
     {dmg:6,startup:.1,recover:.16,range:74,kb:60,hitstun:.27},
     {dmg:6,startup:.1,recover:.16,range:74,kb:60,hitstun:.27},
     {dmg:11,startup:.14,recover:.3,range:82,kb:175,hitstun:.38,knockdown:false}
   ],
   heavy:{dmg:17,startup:.24,recover:.36,range:88,kb:205,hitstun:.42,knockdown:true,name:'Гламурный пинок'},
   super:{key:'flash',name:'Селфи-вспышка',dmg:9,count:3,blockable:true},
   ai:{blockChance:.24,thinkMin:.3,thinkMax:.58,specialCd:5.5,jumpChance:.06,combo:.45}},
  {key:'vitya',name:'Босс Виктор',title:'Финал: разборка у Бирмага',story:'Босс Виктор встречает Санька у Бирмага и заявляет: пивом его не угостили. Слово за слово — и с Виктором приходится драться по-настоящему.',hp:205,speed:208,walkBack:171,scale:1.45,color:'#6b2b3a',pants:'#22242e',accent:'#ff8a8a',face:'vitya',boss:true,airDmg:12,
   light:[
     {dmg:7,startup:.09,recover:.15,range:78,kb:70,hitstun:.29},
     {dmg:7,startup:.09,recover:.15,range:78,kb:70,hitstun:.29},
     {dmg:12,startup:.13,recover:.27,range:86,kb:175,hitstun:.38,knockdown:false}
   ],
   heavy:{dmg:19,startup:.25,recover:.4,range:94,kb:215,hitstun:.43,knockdown:true,name:'Пинок охотника'},
   super:{key:'dash',name:'Рывок охотника',dmg:30,speed:780,time:.4,blockable:true},
   ai:{blockChance:.36,thinkMin:.22,thinkMax:.44,specialCd:5,jumpChance:.08,combo:.55}}
];

function ladderStory(o,heroKey){
  if(o.key==='vladimir'&&heroKey==='ruslan')return 'Турникмэн Вован увозит Чухонь просто куда-то — не потому, что она ему нужна, а чтобы насолить Саньку. Руслан встаёт за Санька и борется за его любовь.';
  if(o.key==='queen'&&heroKey==='ruslan')return 'Королева Гламура говорит Чухони: «Тебе незачем идти с Саньком. Пошли со мной, оставайся, а Санёк пускай гуляет». Руслан встаёт за Санька — и вот уже гламурный передел.';
  if(o.key==='vitya'&&heroKey==='ruslan')return 'Босс Виктор встречает Руслана у Бирмага и заявляет: пивом его не угостили. Слово за слово — и с Виктором приходится драться по-настоящему.';
  return o.story;
}

const ROUND_TIME=60;
const PIPS=['○○','●○','●●'];

let audio=null,muted=false,audioPinged=false;
// iOS: 'ambient' глушит переключатель «без звука», 'playback' играет и с ним.
function applyAudioSession(){
  try{if(window.navigator&&navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
}
// iOS/WKWebView умеет состояние 'interrupted' — будим при любом != running.
function kickAudio(){
  if(!audio)return;
  const st=audio.state;
  if(st==='running'||st==='closed')return;
  try{const p=audio.resume();if(p&&p.catch)p.catch(()=>{});}catch(e){}
}
function ensureAudio(){
  applyAudioSession();
  if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)();}catch(e){audio=null;}}
  kickAudio();
  if(audio&&musicName&&!musicTimer)beginMusicLoop();
}
function unlockAudio(){
  ensureAudio();
  if(audio&&!audioPinged){
    audioPinged=true;
    try{const b=audio.createBuffer(1,1,22050),s=audio.createBufferSource();s.buffer=b;s.connect(audio.destination);s.start(0);}catch(e){}
  }
}
// Без жеста только будим уже созданный контекст.
function wakeAudio(){applyAudioSession();kickAudio();}
// Контекст в iOS создаётся/просыпается только внутри жеста (в т.ч. в iframe Telegram).
(function bindAudioUnlock(){
  if(typeof window==='undefined')return;
  const events=['touchstart','touchend','pointerdown','pointerup','mousedown','click','keydown'];
  for(let i=0;i<events.length;i++)window.addEventListener(events[i],unlockAudio,true);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)wakeAudio();});
  window.addEventListener('focus',wakeAudio);
  window.addEventListener('pageshow',wakeAudio);
})();
function beep(freq,dur,type,vol,toFreq){if(!audio||muted)return;try{const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=type||'square';o.frequency.setValueAtTime(freq,t);if(toFreq)o.frequency.exponentialRampToValueAtTime(Math.max(20,toFreq),t+dur);g.gain.setValueAtTime(vol||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+dur+.03);}catch(e){}}
function sndHit(){beep(190,.06,'square',.05,90);}
function sndHeavy(){beep(130,.12,'sawtooth',.06,55);setTimeout(()=>beep(320,.07,'square',.04,120),20);}
function sndBlock(){beep(520,.06,'square',.035,340);}
function sndJump(){beep(300,.12,'square',.035,620);}
function sndSuper(){beep(160,.4,'sawtooth',.07,900);setTimeout(()=>beep(900,.25,'square',.05,120),120);}
function sndKO(){beep(90,.6,'sawtooth',.08,35);setTimeout(()=>beep(300,.3,'square',.04,60),260);}
function sndRound(){beep(440,.1,'square',.045);setTimeout(()=>beep(660,.14,'square',.05),110);}
function sndFight(){beep(520,.08,'square',.05,780);setTimeout(()=>beep(780,.16,'square',.055,1040),80);}

function playTone(freq,when,dur,type,vol){
  if(!audio)return;
  try{
    const o=audio.createOscillator(),g=audio.createGain();
    o.type=type||'square';o.frequency.setValueAtTime(freq,when);
    g.gain.setValueAtTime(0.0001,when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol||.04),when+0.008);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001,(vol||.04)*.6),when+Math.max(0.04,dur*.7));
    g.gain.exponentialRampToValueAtTime(0.0001,when+Math.max(0.05,dur));
    o.connect(g);g.connect(audio.destination);
    o.start(when);o.stop(when+Math.max(0.05,dur)+.03);
  }catch(e){}
}
let noiseBuf=null;
function getNoise(){
  if(!noiseBuf&&audio){const len=Math.floor(audio.sampleRate*.35);noiseBuf=audio.createBuffer(1,len,audio.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;}
  return noiseBuf;
}
function playDrum(kind,when){
  if(!audio)return;
  try{
    if(kind==='kick'){
      const o=audio.createOscillator(),g=audio.createGain();
      o.type='square';o.frequency.setValueAtTime(165,when);o.frequency.exponentialRampToValueAtTime(45,when+.11);
      g.gain.setValueAtTime(.085,when);g.gain.exponentialRampToValueAtTime(.0001,when+.13);
      o.connect(g);g.connect(audio.destination);o.start(when);o.stop(when+.15);
    }else{
      const src=audio.createBufferSource();src.buffer=getNoise();
      const g=audio.createGain(),f=audio.createBiquadFilter();
      f.type=kind==='snare'?'bandpass':'highpass';
      f.frequency.setValueAtTime(kind==='snare'?1700:7500,when);
      g.gain.setValueAtTime(kind==='snare'?.055:.028,when);
      g.gain.exponentialRampToValueAtTime(.0001,when+(kind==='snare'?.14:.045));
      src.connect(f);f.connect(g);g.connect(audio.destination);src.start(when);src.stop(when+.18);
    }
  }catch(e){}
}

const NOTE_IDX={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
function noteFreq(name){const m=/^([A-G]#?)(\d)$/.exec(name);if(!m)return 0;const n=NOTE_IDX[m[1]]+(parseInt(m[2],10)-4)*12-9;return 440*Math.pow(2,n/12);}
function S(str){return str.trim().split(/\s+/);}
const MUSIC_DEFS={
  menu:{bpm:112,
    lead:{type:'square',vol:.038,gate:1.7,seq:'A4 . E5 . A5 . G5 . E5 . D5 . E5 - - . F4 . C5 . F5 . E5 . D5 . C5 . D5 - - . E5 . G5 . C6 . B5 . G5 . E5 . G5 - - . D5 . G5 . B5 . A5 . G5 . F5 . E5 - D5 -'},
    lead2:{type:'square',vol:.022,gate:.9,seq:'A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 F3 A3 C4 A3 F3 A3 C4 A3 F3 A3 C4 A3 F3 A3 C4 A3 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3'},
    bass:{type:'triangle',vol:.095,gate:3.4,seq:'A2 - - - A2 - - - E3 - - - A2 - - - F2 - - - F2 - - - C3 - - - F2 - - - C3 - - - C3 - - - G3 - - - C3 - - - G2 - - - G2 - - - D3 - - - G2 - - -'},
    drums:{seq:'K . H . S . H . K . K H S . H . K . H . S . H . K . K H S . H . K . H . S . H . K . K H S . H . K . H . S . H . K . K H S . H H'}},
  battle:{bpm:166,
    lead:{type:'square',vol:.04,gate:1.6,seq:'E5 . . E5 . . G5 . E5 . . A5 . G5 . . C5 . . C5 . . E5 . C5 . . G5 . E5 . . D5 . . D5 . . F#5 . D5 . . A5 . F#5 . . E5 . F#5 . G5 . A5 . B5 - A5 . G5 . E5 .'},
    lead2:{type:'square',vol:.02,gate:.9,seq:'E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 D4 F#4 A4 F#4 E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4 E4 G4 B4 G4'},
    bass:{type:'square',vol:.06,gate:.9,seq:'E2 E2 . E2 E2 . E3 . E2 E2 . E2 E3 . E2 . C2 C2 . C2 C2 . C3 . C2 C2 . C2 C3 . C2 . D2 D2 . D2 D2 . D3 . D2 D2 . D2 D3 . D2 . E2 E2 . E2 E2 . E3 . E2 E2 . E2 E3 . E2 .'},
    drums:{seq:'K . H S . H K H S . H K S . H H K . H S . H K H S . H K S . H H K H . S K . H S . K H S . H S . K . H S . H K H S . H K S . H H'}},
  boss:{bpm:184,
    lead:{type:'square',vol:.042,gate:1.5,seq:'E5 . E5 F5 E5 . D5 . E5 . G5 . A5 . G5 . F5 . F5 G5 F5 . E5 . F5 . A5 . B5 . A5 . E5 . E5 F5 E5 . D5 . E5 . B4 . E5 . D5 . B5 . A5 . F#5 . D#5 . F#5 . A5 . B5 - - .'},
    lead2:{type:'square',vol:.02,gate:.9,seq:'E4 B4 E5 B4 E4 B4 E5 B4 E4 B4 E5 B4 E4 B4 E5 B4 F4 C5 F5 C5 F4 C5 F5 C5 F4 C5 F5 C5 F4 C5 F5 C5 E4 B4 E5 B4 E4 B4 E5 B4 E4 B4 E5 B4 E4 B4 E5 B4 B3 F#4 B4 F#4 B3 F#4 B4 F#4 B3 F#4 B4 F#4 B3 F#4 B4 F#4'},
    bass:{type:'square',vol:.065,gate:.9,seq:'E2 E2 E2 . E2 E2 E3 . E2 E2 E2 . E2 E2 D3 . F2 F2 F2 . F2 F2 F3 . F2 F2 F2 . F2 F2 E3 . E2 E2 E2 . E2 E2 E3 . E2 E2 E2 . E2 E2 D3 . B2 B2 B2 . B2 B2 B3 . B2 B2 B2 . B2 B2 A2 .'},
    drums:{seq:['K H S H K H S H K K S H K H S H','K H S H K H S H K K S H K H S H','K H S H K K S H K H S H K S S H','K H S H K H S H K K S H K H S H'].join(' ')}}
};
const MUSIC_TRACKS={};
for(const k in MUSIC_DEFS){const d=MUSIC_DEFS[k];MUSIC_TRACKS[k]={bpm:d.bpm,lead:{type:d.lead.type,vol:d.lead.vol,gate:d.lead.gate,seq:S(d.lead.seq)},lead2:{type:d.lead2.type,vol:d.lead2.vol,gate:d.lead2.gate,seq:S(d.lead2.seq)},bass:{type:d.bass.type,vol:d.bass.vol,gate:d.bass.gate,seq:S(d.bass.seq)},drums:S(d.drums.seq)};}
let musicName=null,musicTimer=null,musicStep=0,musicNext=0,musicPaused=false;
function beginMusicLoop(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}if(!audio)return;musicNext=audio.currentTime+0.07;musicTimer=setInterval(scheduleMusic,55);}
function startMusic(name){
  if(musicName===name&&musicTimer)return;
  musicName=name;musicStep=0;
  if(!audio)return;
  beginMusicLoop();
}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}musicName=null;}
function scheduleMusic(){
  if(!audio||!musicName)return;
  if(muted||musicPaused){musicNext=audio.currentTime+0.05;return;}
  const tr=MUSIC_TRACKS[musicName];if(!tr)return;
  if(musicNext<audio.currentTime-0.25)musicNext=audio.currentTime+0.05;
  const stepDur=60/tr.bpm/4;
  let guard=0;
  while(musicNext<audio.currentTime+0.22&&guard++<32){
    for(const chName of ['lead','lead2','bass']){
      const ch=tr[chName];
      const tok=ch.seq[musicStep%ch.seq.length];
      if(tok&&tok!=='.'&&tok!=='-'){const fr=noteFreq(tok);if(fr)playTone(fr,musicNext,stepDur*(ch.gate||1.4),ch.type,ch.vol);}
    }
    const dt=tr.drums[musicStep%tr.drums.length];
    if(dt==='K')playDrum('kick',musicNext);
    else if(dt==='S')playDrum('snare',musicNext);
    else if(dt==='H')playDrum('hat',musicNext);
    else if(dt==='B'){playDrum('kick',musicNext);playDrum('snare',musicNext);}
    musicStep++;musicNext+=stepDur;
  }
}
const VITEK_SONG_SRC='__AUDIO_VITEK__';
let vitekAudio=null;
function startBossSong(){
  if(!vitekAudio){try{vitekAudio=new Audio(VITEK_SONG_SRC);vitekAudio.loop=true;vitekAudio.volume=.6;}catch(e){vitekAudio=null;}}
  if(!vitekAudio)return;
  vitekAudio.muted=muted;
  try{vitekAudio.currentTime=0;vitekAudio.play().catch(()=>{});}catch(e){}
}
function stopBossSong(){
  if(vitekAudio){try{vitekAudio.pause();vitekAudio.currentTime=0;}catch(e){}}
}
function pauseBossSong(p){
  if(!vitekAudio)return;
  try{if(p)vitekAudio.pause();else{vitekAudio.muted=muted;vitekAudio.play().catch(()=>{});}}catch(e){}
}
function setBossSongMuted(m){if(vitekAudio){vitekAudio.muted=m;}}
function jingleWin(){
  if(!audio||muted)return;
  const t=audio.currentTime+.06,seq=[['E5',.13],['G5',.13],['B5',.13],['E6',.2],['D6',.12],['E6',.4]];
  let tt=t;for(const s of seq){playTone(noteFreq(s[0]),tt,s[1]*1.1,'square',.055);tt+=s[1];}
  playTone(noteFreq('E4'),t,.5,'triangle',.06);
}
function jingleLose(){
  if(!audio||muted)return;
  const t=audio.currentTime+.06,seq=[['E4',.22],['D4',.22],['C4',.22],['B3',.5]];
  let tt=t;for(const s of seq){playTone(noteFreq(s[0]),tt,s[1]*1.15,'square',.05);tt+=s[1];}
}
