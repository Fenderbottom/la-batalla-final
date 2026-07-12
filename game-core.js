
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const FLOOR_Y = 805;
const keys = {};

// Audio: inicia después de la primera tecla/click por restricciones del navegador.
const audio = {
  unlocked: false,
  music: (() => {
    const track = new Audio();
    track.preload = "metadata";
    track.src = "assets/audio/Fatality Arena.mp3";
    return track;
  })(),
  hit: new Audio("assets/audio/hit.wav"),
  fireImpact: new Audio("assets/audio/fire_impact.wav"),
  acid: new Audio("assets/audio/acid.wav"),
  wormDeath: new Audio("assets/audio/worm_death.wav"),
  xPain: new Audio("assets/audio/x_pain.wav"),
  wormPain: new Audio("assets/audio/worm_pain.wav"),
  xBreath: new Audio("assets/audio/x_breath.wav"),
  wormMonster: new Audio("assets/audio/worm_monster.wav")
};
audio.music.loop = true;
audio.xBreath.loop = true;
audio.wormMonster.loop = true;
audio.music.volume = 0.34;
audio.hit.volume = 0.95;
audio.fireImpact.volume = 0.92;
audio.acid.volume = 0.84;
audio.wormDeath.volume = 0.96;
audio.xPain.volume = 0.82;
audio.wormPain.volume = 0.90;
audio.xBreath.volume = 0.10;
audio.wormMonster.volume = 0.14;

function unlockAudio(){
  if(audio.unlocked) return;
  audio.unlocked = true;
  audio.music.currentTime = 0;
  audio.music.play().catch(()=>{});
  if(audio.xBreath){ audio.xBreath.currentTime = 0; audio.xBreath.play().catch(()=>{}); }
  if(audio.wormMonster){ audio.wormMonster.currentTime = 0; audio.wormMonster.play().catch(()=>{}); }
}
function playSfx(name){
  if(!audio.unlocked || !audio[name]) return;
  try {
    const s = audio[name].cloneNode();
    s.volume = audio[name].volume;
    s.play().catch(()=>{});
  } catch(e){}
}
window.addEventListener("pointerdown", unlockAudio);
window.addEventListener("keydown", unlockAudio);


window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "r") { hideRestartButton(); resetGame(); gameMode = "play"; }
});
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);


// Controles táctiles para celular: activan las mismas teclas del juego.

const restartButton = document.getElementById("restartButton");

function showRestartButton(){
  if(restartButton) restartButton.classList.add("show");
}

function hideRestartButton(){
  if(restartButton) restartButton.classList.remove("show");
}

if(restartButton){
  const restartFromButton = (e) => {
    e.preventDefault();
    e.stopPropagation();
    hideRestartButton();
    if(typeof unlockAudio === "function") unlockAudio();
    resetGame();
    gameMode = "play";
  };
  restartButton.addEventListener("pointerdown", restartFromButton, {passive:false});
}

function setupMobileControls(){
  const buttons = document.querySelectorAll("#mobileControls button[data-key]");
  if(!buttons.length) return;

  buttons.forEach(button => {
    const key = button.dataset.key;

    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      keys[key] = true;
      button.classList.add("isPressed");

      if(typeof unlockAudio === "function") unlockAudio();

      // En pantalla de inicio, cualquier botón táctil comienza el juego.
      if(typeof startGame === "function" && typeof gameMode !== "undefined" && gameMode === "start"){
        startGame();
      }
    };

    const release = (e) => {
      if(e) {
        e.preventDefault();
        e.stopPropagation();
      }
      keys[key] = false;
      button.classList.remove("isPressed");
    };

    button.addEventListener("pointerdown", press, {passive:false});
    button.addEventListener("pointerup", release, {passive:false});
    button.addEventListener("pointerleave", release, {passive:false});
    button.addEventListener("pointercancel", release, {passive:false});

  });

  window.addEventListener("blur", () => {
    ["a","d","w","j","k"].forEach(k => keys[k] = false);
    document.querySelectorAll("#mobileControls button").forEach(b => b.classList.remove("isPressed"));
  });
}

if(document.readyState === "loading"){
  document.addEventListener("DOMContentLoaded", setupMobileControls);
} else {
  setupMobileControls();
}

canvas.addEventListener("touchmove", (e) => e.preventDefault(), {passive:false});



function isMobileDevice(){
  return window.matchMedia("(hover: none), (pointer: coarse), (max-width: 900px)").matches;
}

function requestGameFullscreen(){
  if(!isMobileDevice()) return;
  const el = document.documentElement;
  try {
    if(!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(()=>{});
    } else if(el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    }
  } catch(e){}
}

const lbfAssetState = { total: 0, loaded: 0, failed: 0 };
const lbfInitialAssetPromises = [];
const lbfDeferredAssets = { miondado: [], maburro: [], doctor: [], sapa: [] };
const lbfDeferredPromises = {};

function deferredAssetGroup(src){
  if(src === "assets/background_miondado.png" || src.startsWith("assets/miondado/")) return "miondado";
  if(src === "assets/background_maburro.png" || src.startsWith("assets/maburro/")) return "maburro";
  if(src.startsWith("assets/doctor-loco/")) return "doctor";
  if(src.startsWith("assets/sapa-mayor/")) return "sapa";
  return "";
}

function beginImageLoad(im, src, trackInitial){
  if(trackInitial) lbfAssetState.total++;
  return new Promise(resolve => {
    let settled = false;
    const finish = ok => {
      if(settled) return;
      settled = true;
      if(trackInitial){
        if(ok) lbfAssetState.loaded++;
        else lbfAssetState.failed++;
      }
      resolve(ok);
    };
    im.onload = () => finish(true);
    im.onerror = () => finish(false);
    im.decoding = "async";
    im.src = src;
    if(im.complete) finish(!!im.naturalWidth);
  });
}

function load(src){
  const im = new Image();
  const group = deferredAssetGroup(src);
  if(group){
    im._lbfSrc = src;
    im._lbfGroup = group;
    lbfDeferredAssets[group].push(im);
  } else {
    lbfInitialAssetPromises.push(beginImageLoad(im, src, true));
  }
  return im;
}

function loadDeferredGroup(group){
  if(!lbfDeferredAssets[group]) return Promise.resolve([]);
  if(lbfDeferredPromises[group]) return lbfDeferredPromises[group];
  const jobs = lbfDeferredAssets[group].map(im => beginImageLoad(im, im._lbfSrc, false));
  lbfDeferredPromises[group] = Promise.all(jobs);
  return lbfDeferredPromises[group];
}
function clamp(v,a,b){ return Math.max(a, Math.min(b,v)); }
function overlap(a,b){ return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y; }

const img = {
  bg: load("assets/background.png"),
  laJefaIdle: load("assets/lajefa/idle.png"),
  laJefaWalk: load("assets/lajefa/camina.png"),
  laJefaPunch: load("assets/lajefa/puno.png"),
  laJefaActas1: load("assets/lajefa/actas1.png"),
  laJefaActas2: load("assets/lajefa/actas2.png"),
  laJefaActas3: load("assets/lajefa/acta3.png"),
  laJefaBox: load("assets/lajefa/actasola.png"),
  titleHero: load("assets/title/title_xwarrior.png"),
  fireball: load("assets/fx/fireball.png"),
  acid: load("assets/fx/acid.png"),
  portraitX: load("assets/hud/portrait_xwarrior.png"),
  portraitW: load("assets/hud/portrait_gusano.png"),
  xIdle: load("assets/xwarrior/idle.png"),
  xGuard: load("assets/xwarrior/guard.png"),
  xJump: load("assets/xwarrior/jump.png"),
  xPunch: load("assets/xwarrior/punch.png"),
  xShoot: load("assets/xwarrior/shoot.png"),
  xHit: load("assets/xwarrior/hit.png"),
  xWalk: [
    load("assets/xwarrior/walk_01.png"),
    load("assets/xwarrior/walk_02.png"),
    load("assets/xwarrior/walk_03.png"),
    load("assets/xwarrior/walk_04.png")
  ],
  wIdle: [
    load("assets/worm/idle_01.png"),
    load("assets/worm/idle_02.png")
  ],
  wMove: [
    load("assets/worm/move_01.png"),
    load("assets/worm/move_02.png"),
    load("assets/worm/move_03.png")
  ],
  wDead1bd: load("assets/worm/dead_1bd.png"),
  wDead1e: load("assets/worm/dead_1e.png"),
  wDead1f: load("assets/worm/dead_1f.png")
};

const player = {
  x: 245, y: FLOOR_Y, vx:0, vy:0,
  w: 420, h: 560,
  hp: 320, maxHp: 320,
  state:"idle", timer:0, onGround:true, hurt:0, facing:1
};

const worm = {
  x: 1110, y: FLOOR_Y,
  w: 760, h: 445,
  hp: 520, maxHp: 520,
  state:"idle", timer:0, cd:55, hurt:0,
  alive:true, deathTimer:0, dead:false
};

let frame=0, projectiles=[], acid=[], particles=[], victory=false, defeat=false;
let score=0;
let wormRound=1;
let wormDefeats=0;
let bonusUsed=false;
let bonusAnnounced=false;
let laJefaActive=false;
let laJefaReady=false;
let laJefaTimer=0;
let laJefa={x:-420, y:0, state:"off"};
let actaProjectiles=[];
let xwarriorRecharge=0;
let roundPause=0;
let roundMessage="";
let bonusButtonRect={x:0,y:0,w:0,h:0};
let wormDeathHandled = false;
let wormRespawnTimer = 0;
const ROUND_HP=[0,170,240,330];
let gameMode = "start";
let mouse = {x:0, y:0, overStart:false};


function isInsideStart(mx, my){
  return mx >= W/2 - 210 && mx <= W/2 + 210 && my >= 625 && my <= 735;
}

function startGame(){
  hideRestartButton();
  if(gameMode !== "start") return;
  unlockAudio();
  resetGame();
  gameMode = "play";
}

canvas.addEventListener("pointermove", (e) => {
  if(gameMode !== "start") return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  mouse.x = (e.clientX - rect.left) * scaleX;
  mouse.y = (e.clientY - rect.top) * scaleY;
  mouse.overStart = isInsideStart(mouse.x, mouse.y);
  canvas.style.cursor = mouse.overStart ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (e) => {
  if(gameMode !== "start") return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  if(isInsideStart(mx, my)){
    startGame();
  }
});

window.addEventListener("keydown", (e) => {
  if(gameMode === "start" && (e.key === "Enter" || e.key === " ")){
    startGame();
  }
});


function roundHp(){ return ROUND_HP[Math.min(3, Math.max(1, wormRound))] || 170; }
function addScore(points){
  score += points;
  if(score >= 2000 && !bonusUsed && !bonusAnnounced){
    bonusAnnounced = true;
    roundMessage = "BONO LA JEFA LISTO";
    roundPause = 105;
  }
  laJefaReady = score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat && gameMode !== "start";
}
function setRound(n){
  wormRound = Math.min(3, Math.max(1,n));
  worm.hp = roundHp(); worm.maxHp = roundHp();
  worm.alive = true; worm.state = "idle"; worm.timer=0; worm.cd = Math.max(40, 62 - wormRound*8); worm.hurt=0; worm.deathTimer=0;
  worm.x = 1110; worm.y = FLOOR_Y;
  acid=[]; projectiles=[]; actaProjectiles=[];
  victory=false;
}
function onWormKilled(){
  if(worm.state === "dead" && worm.deathTimer > 0) return;
  worm.alive=false; worm.state="dead"; worm.deathTimer=1;
  wormDefeats++;
  addScore(650 + wormRound*250);
  roundMessage = wormDefeats < 3 ? ("ROUND " + wormRound + " SUPERADO") : "VICTORIA FINAL";
  roundPause = wormDefeats < 3 ? 150 : 0;
  spawnImpact(worm.x-140, worm.y-190, "acid");
  playSfx("wormDeath");
}
function bonusAvailable(){ return score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat && gameMode !== "start"; }
function activateLaJefa(){
  if(!bonusAvailable()) return;
  if(typeof unlockAudio === "function") unlockAudio();
  bonusUsed=true; laJefaReady=false; laJefaActive=true; laJefaTimer=0; laJefa.state="enter"; laJefa.x=-260; laJefa.y=FLOOR_Y; xwarriorRecharge=255; actaProjectiles=[];
}
function drawKeepHeight(im,cx,floorY,targetH,flip=false){
  if(!im || !im.complete || !im.naturalWidth || !im.naturalHeight) return;
  const h=targetH, w=targetH*im.naturalWidth/im.naturalHeight;
  drawSprite(im,cx,floorY,w,h,flip);
}
function currentWormImage(){
  if(!worm.alive){
    if(worm.deathTimer<45) return img.wDead1bd;
    if(worm.deathTimer<95) return img.wDead1e;
    return img.wDead1f;
  }
  if(worm.state==="advance" || worm.state==="attack" || worm.state==="hit") return img.wMove[Math.floor(frame/16)%img.wMove.length];
  return img.wIdle[Math.floor(frame/40)%img.wIdle.length];
}
function wormTargetH(){ return worm.alive ? 210 : 155; }
function wormDrawBox(){
  const im=currentWormImage();
  const h=wormTargetH();
  const w=(im&&im.naturalWidth&&im.naturalHeight)? h*im.naturalWidth/im.naturalHeight : 620;
  return {x:worm.x-w/2,y:worm.y-h,w,h};
}
function drawBonusInGameButton(){
  const bw=470,bh=122,bx=W/2-bw/2,by=126; bonusButtonRect={x:bx,y:by,w:bw,h:bh};
  ctx.save(); ctx.fillStyle="rgba(0,0,0,.76)"; ctx.fillRect(bx-14,by-14,bw+28,bh+28);
  const g=ctx.createLinearGradient(0,by,0,by+bh); g.addColorStop(0,frame%36<18?"#fff269":"#ffd033"); g.addColorStop(.45,"#ff8c00"); g.addColorStop(1,"#8d1a00");
  ctx.fillStyle=g; ctx.fillRect(bx,by,bw,bh); ctx.lineWidth=6; ctx.strokeStyle="#fff"; ctx.strokeRect(bx,by,bw,bh);
  ctx.textAlign="center"; ctx.font="bold 52px Impact, Arial Black, sans-serif"; ctx.lineWidth=7; ctx.strokeStyle="#000"; ctx.fillStyle="#fff"; ctx.strokeText("BONO LA JEFA",W/2,by+72); ctx.fillText("BONO LA JEFA",W/2,by+72);
  ctx.font="bold 21px monospace"; ctx.lineWidth=4; ctx.strokeText("TOCA O PRESIONA B",W/2,by+103); ctx.fillStyle="#111"; ctx.fillText("TOCA O PRESIONA B",W/2,by+103); ctx.restore();
}
function tryBonusClick(mx,my){ if(bonusAvailable()&&mx>=bonusButtonRect.x&&mx<=bonusButtonRect.x+bonusButtonRect.w&&my>=bonusButtonRect.y&&my<=bonusButtonRect.y+bonusButtonRect.h){activateLaJefa(); return true;} return false; }
function spawnActaBox(){ actaProjectiles.push({x:laJefa.x+245,y:FLOOR_Y-300,vx:21,w:170,h:138,life:170,hit:false}); }
function updateLaJefa(){
  if(!laJefaActive) return; laJefaTimer++;
  if(laJefa.state==="enter") { laJefa.x += 14; if(laJefa.x >= player.x-80 || laJefaTimer>48){laJefa.state="fight"; laJefaTimer=0;} }
  else if(laJefa.state==="fight") { if(laJefaTimer===16||laJefaTimer===36){ worm.hp=Math.max(0,worm.hp-10); addScore(110); spawnImpact(worm.x-180,worm.y-120,"hit"); if(worm.hp<=0) onWormKilled(); } if(laJefaTimer>58){laJefa.state="prepare"; laJefaTimer=0;} }
  else if(laJefa.state==="prepare") { if(laJefaTimer>32){laJefa.state="throw"; laJefaTimer=0;} }
  else if(laJefa.state==="throw") { if(laJefaTimer===14) spawnActaBox(); if(laJefaTimer>62){laJefa.state="exit"; laJefaTimer=0;} }
  else if(laJefa.state==="exit") { laJefa.x-=12; if(laJefaTimer>55){laJefaActive=false; laJefa.state="off"; xwarriorRecharge=0;} }
}
function drawLaJefa(){
  if(!laJefaActive) return;
  let im=img.laJefaIdle,h=430;
  if(laJefa.state==="enter"||laJefa.state==="exit"){im=img.laJefaWalk; h=410;}
  else if(laJefa.state==="fight"){im=img.laJefaPunch; h=420;}
  else if(laJefa.state==="prepare"){im=img.laJefaActas1; h=410;}
  else if(laJefa.state==="throw"){im=laJefaTimer<28?img.laJefaActas2:img.laJefaActas3; h=410;}
  drawKeepHeight(im,laJefa.x,FLOOR_Y+4,h,false);
  if(xwarriorRecharge>0){ ctx.save(); ctx.font="bold 22px monospace"; ctx.textAlign="center"; ctx.lineWidth=4; ctx.strokeStyle="#000"; ctx.fillStyle="#ffe86a"; ctx.strokeText("XWARRIOR RECARGANDO",player.x+90,player.y-350); ctx.fillText("XWARRIOR RECARGANDO",player.x+90,player.y-350); ctx.restore(); }
}
function updateActaProjectiles(){
  const wb=wormDrawBox();
  for(const b of actaProjectiles){ b.x+=b.vx; b.life--; if(!b.hit && overlap({x:b.x,y:b.y,w:b.w,h:b.h},wb)){ b.hit=true; b.life=0; worm.hp=0; addScore(2200); spawnImpact(b.x+b.w*.6,b.y+b.h*.45,"fire"); onWormKilled(); } }
  actaProjectiles=actaProjectiles.filter(b=>b.life>0&&b.x<W+220);
}
function drawActaProjectiles(){ for(const b of actaProjectiles){ if(img.laJefaBox&&img.laJefaBox.complete){ ctx.save(); ctx.shadowColor="#ffd44a"; ctx.shadowBlur=18; ctx.drawImage(img.laJefaBox,b.x,b.y,b.w,b.h); ctx.restore(); } } }
function drawProgressHUD(){
  ctx.save(); ctx.textAlign="left"; ctx.font="bold 22px monospace"; ctx.lineWidth=4; ctx.strokeStyle="#000";
  ctx.fillStyle="#ffe86a"; ctx.strokeText("SCORE "+String(score).padStart(6,"0"),92,146); ctx.fillText("SCORE "+String(score).padStart(6,"0"),92,146);
  ctx.fillStyle="#fff"; ctx.strokeText("ROUND "+wormRound+"/3",92,176); ctx.fillText("ROUND "+wormRound+"/3",92,176);
  ctx.fillStyle=score>=2000?"#7CFF6B":"#b9d6ff"; ctx.strokeText("BONO "+Math.min(score,2000)+"/2000",92,206); ctx.fillText("BONO "+Math.min(score,2000)+"/2000",92,206);
  if(bonusAvailable()) drawBonusInGameButton(); ctx.restore();
  if(roundPause>0|| (score>=2000&&!bonusUsed&&!laJefaActive&&!victory&&!defeat&&bonusAnnounced)){ const text=roundMessage || "BONO LA JEFA LISTO"; ctx.save(); ctx.fillStyle="rgba(0,0,0,.58)"; ctx.fillRect(0,260,W,130); ctx.textAlign="center"; ctx.font="bold 62px Impact, Arial Black, sans-serif"; ctx.lineWidth=8; ctx.strokeStyle="#000"; ctx.fillStyle="#ffe86a"; ctx.strokeText(text,W/2,344); ctx.fillText(text,W/2,344); ctx.restore(); }
}

function resetGame(){
  hideRestartButton();
  player.x=245; player.y=FLOOR_Y; player.vx=0; player.vy=0; player.hp=player.maxHp;
  player.state="idle"; player.timer=0; player.onGround=true; player.hurt=0; player.facing=1;
  wormRound=1; wormDefeats=0; bonusUsed=false; bonusAnnounced=false; laJefaActive=false; laJefaReady=false; laJefaTimer=0; laJefa={x:-420,y:0,state:"off"}; actaProjectiles=[]; xwarriorRecharge=0; roundPause=0; roundMessage="";
  worm.x=1110; worm.y=FLOOR_Y; worm.state="idle"; worm.timer=0; worm.cd=55; worm.hurt=0; worm.alive=true; worm.deathTimer=0; worm.hp=roundHp(); worm.maxHp=roundHp();
  score=0; frame=0; projectiles=[]; acid=[]; particles=[]; victory=false; defeat=false;
}

function drawSprite(im,cx,floorY,w,h,flip=false){
  if(!im || !im.complete) return;
  const x=cx-w/2, y=floorY-h;
  ctx.save();
  if(flip){ ctx.translate(cx+w/2,y); ctx.scale(-1,1); ctx.drawImage(im,0,0,w,h); }
  else ctx.drawImage(im,x,y,w,h);
  ctx.restore();
}

function playerRect(){
  if(!player.onGround){
    return {x:player.x-72, y:player.y-395, w:144, h:300};
  }
  return {x:player.x-86, y:player.y-420, w:172, h:395};
}
function wormRect(){ return {x:worm.x-350, y:worm.y-340, w:700, h:320}; }

function playerDraw(){
  if(!player.onGround) return {im:img.xJump, w:336, h:448}; // 20% más pequeño al saltar
  if(player.state==="punch") return {im:img.xPunch, w:player.w, h:player.h};
  if(player.state==="shoot") return {im:img.xShoot, w:player.w, h:player.h};
  if(player.state==="hit") return {im:img.xHit, w:player.w, h:player.h};
  if(Math.abs(player.vx)>0.2) return {im:img.xWalk[Math.floor(frame/7)%img.xWalk.length], w:player.w, h:player.h};
  return {im:img.xGuard || img.xIdle, w:player.w, h:player.h};
}

function wormDraw(){
  if(!worm.alive){
    // Secuencia corregida: 1bd.png → 1e.png → 1f.png
    if(worm.deathTimer < 55) return {im:img.wDead1bd, w:560, h:330};
    if(worm.deathTimer < 115) return {im:img.wDead1e, w:620, h:365};
    return {im:img.wDead1f, w:360, h:212};
  }
  if(worm.state==="advance" || worm.state==="attack" || worm.state==="hit"){
    return {im:img.wMove[Math.floor(frame/16)%img.wMove.length], w:worm.w, h:worm.h};
  }
  // retroceso usa idle
  return {im:img.wIdle[Math.floor(frame/40)%img.wIdle.length], w:worm.w, h:worm.h};
}

function spawnImpact(x,y,type){
  const count = type === "acid" ? 18 : 14;
  for(let i=0;i<count;i++){
    const ang = Math.random()*Math.PI*2;
    const spd = type === "acid" ? (1.5+Math.random()*4.0) : (1.2+Math.random()*3.5);
    particles.push({
      x,y,
      vx:Math.cos(ang)*spd,
      vy:Math.sin(ang)*spd-(type==="acid"?0.8:0.3),
      life:24+Math.random()*16,
      maxLife:40,
      size:type==="acid"?3+Math.random()*5:2+Math.random()*4,
      type
    });
  }
}

function updateParticles(){
  for(const p of particles){
    p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
  }
  particles = particles.filter(p=>p.life>0);
}

function drawParticles(){
  ctx.save();
  for(const p of particles){
    const a = Math.max(0, Math.min(1, p.life/p.maxLife));
    if(p.type==="acid") ctx.fillStyle = `rgba(150,255,55,${a})`;
    else if(p.type==="fire") ctx.fillStyle = `rgba(255,210,70,${a})`;
    else ctx.fillStyle = `rgba(255,255,230,${a})`;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function updatePlayer(){
  if(xwarriorRecharge>0){ xwarriorRecharge--; player.vx=0; player.state="idle"; return; }
  if(player.hurt>0) player.hurt--;
  player.vx=0;

  if(!victory && !defeat){
    if(keys["a"]){ player.vx=-5.7; player.facing=-1; }
    if(keys["d"]){ player.vx=5.7; player.facing=1; }
    if(keys["w"] && player.onGround){
      player.vy=-23.5; player.onGround=false; player.state="jump";
    }
    if(keys["j"] && player.timer<=0){
      player.state="punch"; player.timer=18;
      const hit={x:player.x+95,y:player.y-335,w:165,h:190};
      if(worm.alive && worm.hurt<=0 && overlap(hit,wormRect())){
        worm.hp-=26; addScore(80); if(worm.hp<=0) onWormKilled(); worm.state="hit"; worm.timer=18; worm.hurt=16;
        spawnImpact(worm.x-310, worm.y-260, "hit");
        playSfx("hit");
        playSfx("xPain");
        playSfx("wormPain");
      }
    }
    if(keys["k"] && player.timer<=0){
      player.state="shoot"; player.timer=18;
      // Corregido: los disparos de Xwarrior siempre salen hacia el gusano, a la derecha.
      projectiles.push({x:player.x+130,y:player.y-330,vx:13.5,life:110});
    }
  }

  player.x=clamp(player.x+player.vx,90,1510);
  player.vy+=0.70; player.y+=player.vy;
  if(player.y>=FLOOR_Y){ player.y=FLOOR_Y; player.vy=0; player.onGround=true; }

  if(player.timer>0) player.timer--;
  else if(player.onGround) player.state=Math.abs(player.vx)>0 ? "walk" : "idle";
}

function updateWorm(){
  if(!worm.alive){
    worm.deathTimer++;
    if(wormDefeats < 3 && worm.deathTimer > 120){
      wormRound = wormDefeats + 1;
      roundMessage = "ROUND " + wormRound;
      roundPause = 90;
      setRound(wormRound);
    } else if(wormDefeats >= 3 && worm.deathTimer > 130){
      victory = true;
    }
    return;
  }
  if(worm.hurt>0) worm.hurt--;
  if(worm.hp<=0){ onWormKilled(); return; }
  if(worm.timer>0){ worm.timer--; return; }
  if(worm.cd>0) worm.cd--;
  const dist=player.x-worm.x, absDist=Math.abs(dist);
  if(worm.state==="hit"){ worm.state="back"; worm.timer=22; worm.x+=8; return; }
  const diff = 1 + (wormRound-1)*0.18;
  if(worm.cd<=0){
    if(absDist<260){
      worm.state="attack"; worm.timer=28; worm.cd=Math.max(42, 78 - wormRound*8);
      const bite={x:worm.x-365,y:worm.y-245,w:310,h:210};
      if(player.hurt<=0 && overlap(playerRect(),bite)){ player.hp-=24; player.state="hit"; player.hurt=30; spawnImpact(player.x+20,player.y-300,"hit"); playSfx("hit"); }
    } else {
      worm.state="attack"; worm.timer=22; worm.cd=Math.max(48, 90 - wormRound*9);
      acid.push({x:worm.x-250,y:worm.y-205,vx:-13.5*diff,vy:0.18,size:112+wormRound*8,life:180});
    }
  } else {
    if(absDist>360){ worm.state="advance"; worm.x+=Math.sign(dist)*(1.15+wormRound*.22); }
    else if(absDist<175){ worm.state="back"; worm.x-=Math.sign(dist)*1.05; }
    else worm.state="idle";
  }
  worm.x=clamp(worm.x,540,1460);
}

function updateShots(){
  for(const p of projectiles){
    p.x+=p.vx; p.life--;
    if(worm.alive && p.life>0 && overlap({x:p.x-24,y:p.y-20,w:48,h:40}, wormRect())){
      worm.hp-=18; addScore(60); if(worm.hp<=0) onWormKilled(); worm.state="hit"; worm.timer=22; worm.hurt=14;
      spawnImpact(p.x, p.y, "fire");
      playSfx("fireImpact");
      playSfx("wormPain"); // v15-worm
      p.life=0;
    }
  }
  projectiles=projectiles.filter(p=>p.life>0 && p.x>-160 && p.x<W+160);

  for(const a of acid){
    a.x+=a.vx; a.y+=a.vy; a.life--;
    const ar={x:a.x-a.size*0.52,y:a.y-a.size*0.42,w:a.size*1.04,h:a.size*0.84};
    if(player.hurt<=0 && overlap(ar,playerRect())){
      player.hp-=15; player.state="hit"; player.hurt=30;
      spawnImpact(a.x, a.y, "acid");
      playSfx("acid");
      playSfx("xPain"); // v15-pain
      a.life=0;
    }
  }
  acid=acid.filter(a=>a.life>0 && a.x>-220 && a.x<W+220);
}

function drawHUDBox(x,y,side,portrait,name,hp,max,color){
  ctx.save();
  ctx.fillStyle="rgba(0,0,0,.76)";
  ctx.strokeStyle="#d5ddff";
  ctx.lineWidth=4;
  ctx.fillRect(x,y,124,104);
  ctx.strokeRect(x,y,124,104);
  ctx.save();
  ctx.beginPath(); ctx.rect(x+7,y+7,110,90); ctx.clip();
  if(portrait && portrait.complete) ctx.drawImage(portrait,x+7,y+7,110,90);
  ctx.restore();

  const tx=side==="left" ? x+145 : x-505;
  ctx.font="bold 30px monospace";
  ctx.fillStyle=side==="left" ? "#8eeaff" : "#ffdddd";
  ctx.fillText(name,tx,y+28);
  ctx.strokeStyle="#e5e5e5"; ctx.lineWidth=4;
  ctx.strokeRect(tx,y+42,485,28);
  ctx.fillStyle=color;
  ctx.fillRect(tx+4,y+46,477*Math.max(0,hp/max),20);
  ctx.restore();
}

function drawHUD(){
  drawHUDBox(34,22,"left",img.portraitX,"XWARRIOR",player.hp,player.maxHp,"#50ff2f");
  drawHUDBox(1442,22,"right",img.portraitW,"GUSANO",worm.hp,worm.maxHp,"#ff3030");
}


function drawBlueLogoText(text, x, y, size){
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = `bold ${size}px Impact, Arial Black, sans-serif`;
  ctx.lineJoin = "round";

  // sombra externa
  ctx.lineWidth = 18;
  ctx.strokeStyle = "rgba(0, 6, 40, 0.95)";
  ctx.strokeText(text, x, y);

  // brillo azul externo
  ctx.lineWidth = 11;
  ctx.strokeStyle = "rgba(0, 150, 255, 0.78)";
  ctx.strokeText(text, x, y);

  // borde azul oscuro
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#001b6e";
  ctx.strokeText(text, x, y);

  // relleno con gradiente azul metálico
  const g = ctx.createLinearGradient(0, y-size, 0, y+20);
  g.addColorStop(0, "#e6fbff");
  g.addColorStop(0.22, "#72d7ff");
  g.addColorStop(0.50, "#0d6eff");
  g.addColorStop(0.78, "#062d9a");
  g.addColorStop(1, "#b8f3ff");
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);

  // línea de brillo superior
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.strokeText(text, x-2, y-3);
  ctx.restore();
}

function drawStartButton(){
  const bx = W/2 - 210, by = 625, bw = 420, bh = 110;
  const hover = mouse.overStart;
  const pulse = 0.55 + Math.sin(frame/12) * 0.25;

  ctx.save();

  // glow del botón
  const glow = ctx.createRadialGradient(W/2, by+55, 20, W/2, by+55, hover ? 310 : 230);
  glow.addColorStop(0, hover ? "rgba(60,190,255,0.65)" : `rgba(0,120,255,${0.25+pulse*0.16})`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(W/2-360, by-150, 720, 410);

  // base
  ctx.fillStyle = hover ? "rgba(3, 20, 55, 0.96)" : "rgba(0, 8, 28, 0.92)";
  ctx.fillRect(bx, by, bw, bh);

  // bordes arcade
  ctx.lineWidth = hover ? 7 : 5;
  ctx.strokeStyle = hover ? "#8eeaff" : (frame % 38 < 19 ? "#009dff" : "#0050d8");
  ctx.strokeRect(bx, by, bw, bh);

  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.strokeRect(bx+12, by+12, bw-24, bh-24);

  // texto START
  ctx.textAlign = "center";
  ctx.font = "bold 56px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#000";
  ctx.strokeText("START", W/2, by + 72);

  const tg = ctx.createLinearGradient(0, by+20, 0, by+85);
  tg.addColorStop(0, "#ffffff");
  tg.addColorStop(0.45, hover ? "#79f0ff" : "#3bc4ff");
  tg.addColorStop(1, hover ? "#007bff" : "#003dca");
  ctx.fillStyle = tg;
  ctx.fillText("START", W/2, by + 72);

  // botón redondo debajo
  ctx.beginPath();
  ctx.ellipse(W/2, by+132, hover ? 78 : 68, hover ? 26 : 22, 0, 0, Math.PI*2);
  ctx.fillStyle = hover ? "#149dff" : "#064bd8";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#bceeff";
  ctx.stroke();

  ctx.restore();
}

function drawStartScreen(){
  ctx.clearRect(0,0,W,H);
  if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  else { ctx.fillStyle="#050505"; ctx.fillRect(0,0,W,H); }

  ctx.save();

  // oscurecer fondo
  ctx.fillStyle="rgba(0,0,0,0.55)";
  ctx.fillRect(0,0,W,H);

  // scanlines arcade
  ctx.fillStyle="rgba(255,255,255,0.035)";
  for(let y=0; y<H; y+=4){
    ctx.fillRect(0,y,W,1);
  }

  // aura azul central
  const aura = ctx.createRadialGradient(W/2, 320, 40, W/2, 320, 650);
  aura.addColorStop(0, "rgba(0,145,255,0.42)");
  aura.addColorStop(0.38, "rgba(0,40,150,0.20)");
  aura.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0,0,W,H);

  // héroe a la izquierda
  if(img.titleHero && img.titleHero.complete){
    ctx.drawImage(img.titleHero, 115, 255, 325, 460);
  }

  // marcador arcade
  ctx.textAlign="center";
  ctx.font="bold 28px monospace";
  ctx.fillStyle="#39a8ff";
  ctx.fillText("1UP", 210, 60);
  ctx.fillStyle="#f5f5ff";
  ctx.fillText("00", 210, 105);

  ctx.fillStyle="#ffd84c";
  ctx.fillText("HI SCORE", W/2, 60);
  ctx.fillStyle="#ffffff";
  ctx.fillText("10000", W/2, 105);

  ctx.fillStyle="#39a8ff";
  ctx.fillText("2UP", 1390, 60);
  ctx.fillStyle="#f5f5ff";
  ctx.fillText("00", 1390, 105);

  // logo azul
  drawBlueLogoText("LA BATALLA FINAL", W/2+40, 310, 72);

  ctx.font="bold 28px monospace";
  ctx.fillStyle="#61d8ff";
  ctx.fillText("LA BATALLA POR VENEZUELA", W/2+40, 365);

  // insert coin parpadeante
  ctx.font="bold 30px monospace";
  ctx.fillStyle = frame % 50 < 25 ? "#ffe45c" : "rgba(255,228,92,0.25)";
  ctx.fillText("INSERT COIN", W/2, 585);

  drawStartButton();

  ctx.font="bold 22px monospace";
  ctx.fillStyle="#dff7ff";
  ctx.fillText("CLIC EN START O PRESIONA ENTER", W/2, 815);

  ctx.font="16px monospace";
  ctx.fillStyle="rgba(190,230,255,0.85)";
  ctx.fillText("A/D MOVER  ·  W SALTAR  ·  J GOLPE  ·  K DISPARO", W/2, 850);

  ctx.restore();
}

function draw(){
  ctx.clearRect(0,0,W,H);
  if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H); else {ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H);}
  ctx.save(); ctx.globalAlpha=.35; ctx.fillStyle="#000";
  ctx.beginPath(); ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(worm.x,FLOOR_Y+12,240,24,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  const pd=playerDraw(); drawSprite(pd.im,player.x,player.y,pd.w*.8,pd.h*.8,false);
  drawKeepHeight(currentWormImage(),worm.x,worm.y,wormTargetH(),false);
  for(const p of projectiles){ if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46); else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();} }
  for(const a of acid){ if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size); else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();} }
  drawActaProjectiles(); drawLaJefa(); drawParticles(); drawHUD(); drawProgressHUD();
  if(player.hp<=0){ defeat=true; showRestartButton(); ctx.save(); ctx.fillStyle="rgba(0,0,0,.48)"; ctx.fillRect(0,0,W,H); ctx.textAlign="center"; ctx.fillStyle="#ff3030"; ctx.font="bold 86px Arial"; ctx.fillText("DERROTA",W/2,H/2-30); ctx.font="34px Arial"; ctx.fillStyle="#fff"; ctx.fillText("RESTART",W/2,H/2+35); ctx.restore(); }
  if(victory && wormDefeats>=3){ showRestartButton(); ctx.save(); ctx.fillStyle="rgba(0,0,0,.35)"; ctx.fillRect(0,0,W,H); ctx.textAlign="center"; ctx.fillStyle="#ffe100"; ctx.font="bold 80px Arial"; ctx.fillText("VICTORIA FINAL",W/2,H/2-30); ctx.font="34px Arial"; ctx.fillStyle="#fff"; ctx.fillText("RESTART",W/2,H/2+35); ctx.restore(); }
  if(roundPause>0) roundPause--;
}

function loop(){
  frame++;
  if(gameMode === "start") { drawStartScreen(); requestAnimationFrame(loop); return; }
  if(!defeat && !victory){
    updatePlayer();
    updateWorm();
    updateShots();
    updateActaProjectiles();
    updateLaJefa();
    updateParticles();
  }
  draw();
  requestAnimationFrame(loop);
}
resetGame();
loop();


function setRealViewportHeight(){
  document.documentElement.style.setProperty("--vh", `${window.innerHeight * 0.01}px`);
}
setRealViewportHeight();
window.addEventListener("resize", setRealViewportHeight);
window.addEventListener("orientationchange", () => setTimeout(setRealViewportHeight, 250));

// Tecla B movida a V37 (listener unificado abajo)

// V31-V35 eliminados: código muerto sobrescrito por V36+.
// Estas versiones redefinían currentWormDraw, drawLaJefa, updateLaJefa, spawnActaBox
// y updateActaProjectiles, pero V36 corrigió que el render usa wormTargetH(),
// no currentWormDraw(), por lo que los cambios V31-V35 nunca tuvieron efecto visual.
// V36+ redefine todas estas funciones nuevamente de forma correcta.

/* ================= V36 FIX REAL DEL TAMAÑO DEL GUSANO =================
   El draw real del juego usa wormTargetH(), no currentWormDraw().
   Por eso los cambios anteriores no se veían.
   Aquí se corrige la función que SÍ usa el render principal.
   ===================================================================== */

// Doble real de la altura anterior: antes era 210 vivo / 155 muerto.
function wormTargetH(){
  return worm.alive ? 430 : 320;
}

// Caja de colisión ajustada al tamaño real dibujado.
function wormDrawBox(){
  const im = currentWormImage();
  const h = wormTargetH();
  const w = (im && im.naturalWidth && im.naturalHeight) ? h * im.naturalWidth / im.naturalHeight : 1200;
  return {x: worm.x - w/2, y: worm.y - h, w, h};
}

// Colisión de golpes ajustada al gusano grande.
function wormRect(){
  return wormDrawBox();
}

// Sombra del gusano más grande para que visualmente pese más.
const v36OldDraw = draw;
draw = function(){
  ctx.clearRect(0,0,W,H);
  if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  else { ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H); }

  ctx.save();
  ctx.globalAlpha=.35;
  ctx.fillStyle="#000";
  ctx.beginPath();
  ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(worm.x,FLOOR_Y+14,390,38,0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const pd=playerDraw();
  drawSprite(pd.im,player.x,player.y,pd.w*.8,pd.h*.8,false);

  // Aquí se usa directamente la altura corregida.
  drawKeepHeight(currentWormImage(),worm.x,worm.y,wormTargetH(),false);

  for(const p of projectiles){
    if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46);
    else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();}
  }

  for(const a of acid){
    if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size);
    else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();}
  }

  drawActaProjectiles();
  drawLaJefa();
  drawParticles();
  drawHUD();
  drawProgressHUD();

  if(player.hp<=0){
    defeat=true;
    showRestartButton();
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,.48)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign="center";
    ctx.fillStyle="#ff3030";
    ctx.font="bold 86px Arial";
    ctx.fillText("DERROTA",W/2,H/2-30);
    ctx.restore();
  }

  if(victory && wormDefeats>=3){
    showRestartButton();
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,.35)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign="center";
    ctx.fillStyle="#ffe100";
    ctx.font="bold 80px Arial";
    ctx.fillText("VICTORIA FINAL",W/2,H/2-30);
    ctx.restore();
  }

  if(roundPause>0) roundPause--;
};

// Proyectil de actas ajustado al nuevo tamaño de colisión.
updateActaProjectiles = function(){
  const wb = wormDrawBox();
  for(const b of actaProjectiles){
    b.x += b.vx;
    b.life--;

    if(!b.hit && overlap({x:b.x,y:b.y,w:b.w,h:b.h}, wb)){
      b.hit = true;
      b.life = 0;
      worm.hp = 0;
      addScore(2200);
      spawnImpact(b.x+b.w*.6,b.y+b.h*.45,"fire");
      onWormKilled();
    }
  }
  actaProjectiles = actaProjectiles.filter(b => b.life > 0 && b.x < W + 260);
};

/* ================= END V36 ================= */



/* ================= V37 GAMEPLAY FIX ================= */

const V37_ROUND_HP = [0, 240, 360, 520];
const V37_ROUND_PAUSE_FRAMES = 210;
let v37BonusWasAnnounced = false;
let v37RoundBanner = "";
let v37RoundBannerTimer = 0;

function wormTargetH(){ return worm.alive ? 430 : 320; }

function wormDrawBox(){
  const im = currentWormImage();
  const h = wormTargetH();
  const w = (im && im.naturalWidth && im.naturalHeight) ? h * im.naturalWidth / im.naturalHeight : 1200;
  return {x: worm.x - w/2, y: worm.y - h, w, h};
}
function wormRect(){ return wormDrawBox(); }

function v37SetWormForRound(r){
  wormRound = Math.min(3, Math.max(1, r || 1));
  const hp = V37_ROUND_HP[wormRound] || 240;
  worm.hp = hp;
  worm.maxHp = hp;
  worm.dead = false;
  worm.alive = true;
  wormDeathHandled = false;
  wormRespawnTimer = 0;
  victory = false;
  if(typeof hideRestartButton === "function") hideRestartButton();
  v37RoundBanner = "ROUND " + wormRound;
  v37RoundBannerTimer = 95;
  updateBonusButton();
}

function addScore(points=0){
  score += points;
  if(score >= 2000 && !bonusUsed && !v37BonusWasAnnounced){
    v37BonusWasAnnounced = true;
    v37RoundBanner = "BONO LA JEFA LISTO";
    v37RoundBannerTimer = 145;
  }
  updateBonusButton();
}

function bonusIsAvailable(){
  return score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat && gameMode !== "start";
}
function updateBonusButton(){ laJefaReady = bonusIsAvailable(); }

function activateLaJefa(){
  updateBonusButton();
  if(!laJefaReady || laJefaActive || victory || defeat) return;
  if(typeof unlockAudio === "function") unlockAudio();

  bonusUsed = true;
  laJefaReady = false;
  laJefaActive = true;
  laJefaTimer = 0;
  laJefa.x = -330;
  laJefa.y = player.y;
  laJefa.state = "enter";
  laJefa.frame = 0;
  xwarriorRecharge = 250;
  actaProjectiles = [];
  v37RoundBanner = "LA JEFA ENTRA";
  v37RoundBannerTimer = 80;
}

function onWormKilled(){
  if(wormDeathHandled) return;
  wormDeathHandled = true;
  worm.dead = true;
  worm.alive = false;
  wormDefeats += 1;
  addScore(500 + wormRound * 350);

  if(wormDefeats < 3){
    victory = false;
    wormRespawnTimer = V37_ROUND_PAUSE_FRAMES;
    v37RoundBanner = "ROUND " + wormRound + " SUPERADO";
    v37RoundBannerTimer = V37_ROUND_PAUSE_FRAMES;
    if(typeof hideRestartButton === "function") hideRestartButton();
  } else {
    victory = true;
    v37RoundBanner = "VICTORIA FINAL";
    v37RoundBannerTimer = 180;
    updateBonusButton();
  }
}

function handleWormDefeatProgress(){
  if(worm.hp <= 0 && !wormDeathHandled) onWormKilled();

  if(wormRespawnTimer > 0){
    wormRespawnTimer--;
    if(wormRespawnTimer <= 0 && wormDefeats < 3 && !defeat){
      v37SetWormForRound(wormDefeats + 1);
    }
  }
  if(v37RoundBannerTimer > 0) v37RoundBannerTimer--;
}

const v37OldUpdateWorm = updateWorm;
updateWorm = function(){
  if(wormRespawnTimer > 0 || worm.dead || worm.hp <= 0) return;
  v37OldUpdateWorm();
  if(wormRound === 2) worm.x += (worm.x < player.x ? 0.6 : -0.6);
  if(wormRound === 3) worm.x += (worm.x < player.x ? 1.2 : -1.2);
  if(wormRound === 3 && frame % 115 === 0 && typeof acid !== "undefined"){
    acid.push({x: worm.x-130, y: worm.y-145, vx:-7.5, vy:0.15, size:42, life:180});
    acid.push({x: worm.x-95, y: worm.y-110, vx:-6.5, vy:0.12, size:36, life:160});
  }
};

const v37OldUpdatePlayer = updatePlayer;
updatePlayer = function(){
  if(xwarriorRecharge > 0){
    xwarriorRecharge--;
    player.vx = 0;
    player.action = "idle";
    if(xwarriorRecharge <= 0) updateBonusButton();
    return;
  }
  v37OldUpdatePlayer();
};

drawLaJefa = function(){
  if(!laJefaActive) return;
  let im = img.laJefaIdle, w = 255, h = 395;
  if(laJefa.state === "enter") { im = img.laJefaWalk; w = 280; h = 365; }
  else if(laJefa.state === "fight") { im = img.laJefaPunch; w = 312; h = 380; }
  else if(laJefa.state === "prepare") { im = img.laJefaActas1; w = 255; h = 350; }
  else if(laJefa.state === "throw") { im = laJefaTimer < 18 ? img.laJefaActas2 : img.laJefaActas3; w = 285; h = 360; }
  else if(laJefa.state === "exit") { im = img.laJefaWalk; w = 280; h = 365; }
  if(typeof drawLaJefaSprite === "function") drawLaJefaSprite(im, laJefa.x, player.y+8, w, h);
  else if(im && im.complete) ctx.drawImage(im, laJefa.x, player.y+8-h, w, h);

  if(xwarriorRecharge > 0){
    ctx.save();
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe86a";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 4;
    ctx.strokeText("XWARRIOR RECARGANDO", player.x + 90, player.y - 350);
    ctx.fillText("XWARRIOR RECARGANDO", player.x + 90, player.y - 350);
    ctx.restore();
  }
};

function spawnActaBox(){
  actaProjectiles.push({x: laJefa.x + 255, y: player.y - 295, vx: 22, w: 175, h: 140, hit:false, life:180});
}

function updateLaJefa(){
  if(!laJefaActive) return;
  laJefaTimer++;
  laJefa.frame++;
  if(laJefa.state === "enter"){
    laJefa.x += 13;
    if(laJefa.x >= player.x + 10 || laJefaTimer > 45){ laJefa.state = "fight"; laJefaTimer = 0; }
  } else if(laJefa.state === "fight"){
    if(laJefaTimer === 14 || laJefaTimer === 32 || laJefaTimer === 48){
      worm.hp = Math.max(0, worm.hp - Math.ceil(worm.maxHp * 0.04));
      addScore(70);
      if(typeof shake !== "undefined") shake = Math.max(shake || 0, 7);
      if(typeof spawnImpact === "function") spawnImpact(worm.x-160, worm.y-170, "fire");
      handleWormDefeatProgress();
    }
    if(laJefaTimer > 62){ laJefa.state = "prepare"; laJefaTimer = 0; }
  } else if(laJefa.state === "prepare"){
    if(laJefaTimer > 30){ laJefa.state = "throw"; laJefaTimer = 0; }
  } else if(laJefa.state === "throw"){
    if(laJefaTimer === 14) spawnActaBox();
    if(laJefaTimer > 52){ laJefa.state = "exit"; laJefaTimer = 0; }
  } else if(laJefa.state === "exit"){
    laJefa.x -= 12;
    if(laJefaTimer > 55){
      laJefaActive = false;
      laJefa.state = "off";
      xwarriorRecharge = 0;
      updateBonusButton();
    }
  }
}

function updateActaProjectiles(){
  const wb = wormDrawBox();
  for(const b of actaProjectiles){
    b.x += b.vx;
    b.life--;
    if(!b.hit && overlap({x:b.x,y:b.y,w:b.w,h:b.h}, wb)){
      b.hit = true;
      b.life = 0;
      const damage = Math.ceil(worm.maxHp * (wormRound === 1 ? 0.80 : wormRound === 2 ? 0.65 : 0.55));
      if(worm.hp <= worm.maxHp * 0.55) worm.hp = 0;
      else worm.hp = Math.max(0, worm.hp - damage);
      addScore(350);
      if(typeof spawnImpact === "function") spawnImpact(b.x+b.w*.6,b.y+b.h*.45,"fire");
      if(typeof shake !== "undefined") shake = Math.max(shake || 0, 24);
      handleWormDefeatProgress();
    }
  }
  actaProjectiles = actaProjectiles.filter(b => b.life > 0 && b.x < W + 260);
}

function drawProgressHUD(){
  ctx.save();
  const x = 76, y = 132, w = 300, h = 112;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x-12, y-28, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x-12, y-28, w, h);
  ctx.textAlign = "left";
  ctx.font = "bold 28px monospace";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), x, y);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), x, y);
  ctx.fillStyle = "#ffffff";
  ctx.strokeText("ROUND " + wormRound + "/3", x, y+34);
  ctx.fillText("ROUND " + wormRound + "/3", x, y+34);
  ctx.fillStyle = score >= 2000 && !bonusUsed ? "#78ff5f" : "#b9d6ff";
  const bonusText = score >= 2000 && !bonusUsed ? "BONO LISTO" : "BONO " + Math.min(score,2000) + "/2000";
  ctx.strokeText(bonusText, x, y+68);
  ctx.fillText(bonusText, x, y+68);
  if(bonusIsAvailable()) drawBonusInGameButton();
  ctx.restore();
  drawV37Banner();
}

function drawV37Banner(){
  if(v37RoundBannerTimer <= 0 && !bonusIsAvailable()) return;
  let text = v37RoundBanner;
  let sub = "";
  if(bonusIsAvailable()){
    text = "BONO LA JEFA LISTO";
    sub = "PRESIONA B O TOCA EL BOTON";
  }
  if(!text) return;
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,0.62)";
  ctx.fillRect(0, 260, W, 150);
  ctx.font = "bold 66px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText(text, W/2, 340);
  ctx.fillText(text, W/2, 340);
  if(sub || (wormRespawnTimer > 0 && wormDefeats < 3)){
    ctx.font = "bold 28px monospace";
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 5;
    const s = sub || "PREPARATE";
    ctx.strokeText(s, W/2, 382);
    ctx.fillText(s, W/2, 382);
  }
  ctx.restore();
}

function drawBonusInGameButton(){
  const bw = 470, bh = 122;
  const bx = W/2 - bw/2;
  const by = 420;
  bonusButtonRect = {x:bx, y:by, w:bw, h:bh};
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.78)";
  ctx.fillRect(bx-14, by-14, bw+28, bh+28);
  const grad = ctx.createLinearGradient(0, by, 0, by+bh);
  grad.addColorStop(0, frame % 36 < 18 ? "#fff269" : "#ffd033");
  grad.addColorStop(.45, "#ff8c00");
  grad.addColorStop(1, "#8d1a00");
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(bx, by, bw, bh);
  ctx.textAlign = "center";
  ctx.font = "bold 52px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 7;
  ctx.strokeText("BONO LA JEFA", W/2, by+72);
  ctx.fillText("BONO LA JEFA", W/2, by+72);
  ctx.font = "bold 21px monospace";
  ctx.lineWidth = 4;
  ctx.strokeText("TOCA O PRESIONA B", W/2, by+103);
  ctx.fillStyle = "#111";
  ctx.fillText("TOCA O PRESIONA B", W/2, by+103);
  ctx.restore();
}

function tryBonusCanvasClick(mx, my){
  if(bonusIsAvailable() &&
     mx >= bonusButtonRect.x && mx <= bonusButtonRect.x + bonusButtonRect.w &&
     my >= bonusButtonRect.y && my <= bonusButtonRect.y + bonusButtonRect.h){
    activateLaJefa();
    return true;
  }
  return false;
}

const v37OriginalShowRestart = typeof showRestartButton === "function" ? showRestartButton : null;
showRestartButton = function(){
  if(defeat || (victory && wormDefeats >= 3)){
    if(v37OriginalShowRestart) v37OriginalShowRestart();
  }
};

const v37OriginalResetGame = resetGame;
resetGame = function(){
  v37OriginalResetGame();
  score = 0;
  wormRound = 1;
  wormDefeats = 0;
  bonusUsed = false;
  v37BonusWasAnnounced = false;
  laJefaReady = false;
  laJefaActive = false;
  laJefaTimer = 0;
  actaProjectiles = [];
  xwarriorRecharge = 0;
  wormDeathHandled = false;
  wormRespawnTimer = 0;
  v37RoundBanner = "";
  v37RoundBannerTimer = 0;
  v37SetWormForRound(1);
  updateBonusButton();
};

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top) * (H / rect.height);
  if(tryBonusCanvasClick(mx, my)){
    e.preventDefault();
    e.stopPropagation();
  }
}, {passive:false});

window.addEventListener("keydown", (e) => {
  if(e.key && e.key.toLowerCase() === "b") activateLaJefa();
});

v37SetWormForRound(1);

/* ================= END V37 PATCH ================= */



/* ================= V38 ROUND STUCK FIX =================
   Corrige el bug donde el juego se quedaba pegado al matar
   al gusano en round 1 o round 2.
   Causa: wormRespawnTimer no se actualizaba cada frame.
   ====================================================== */

let v38LastRoundTickFrame = -1;

// Asegura que la pausa de round avance una sola vez por frame.
function v38RoundTick(){
  if(gameMode === "start" || defeat || victory) return;
  if(v38LastRoundTickFrame === frame) return;
  v38LastRoundTickFrame = frame;

  if(worm.hp <= 0 && !wormDeathHandled){
    onWormKilled();
  }

  if(wormRespawnTimer > 0){
    wormRespawnTimer--;

    // Mantener mensaje grande durante la pausa.
    if(typeof v37RoundBannerTimer !== "undefined"){
      v37RoundBannerTimer = Math.max(v37RoundBannerTimer, wormRespawnTimer);
    }
    if(typeof roundPause !== "undefined"){
      roundPause = Math.max(roundPause, wormRespawnTimer);
    }

    if(wormRespawnTimer <= 0 && wormDefeats < 3){
      const nextRound = wormDefeats + 1;

      wormRound = nextRound;
      const hp = nextRound === 1 ? 240 : nextRound === 2 ? 360 : 520;

      worm.hp = hp;
      worm.maxHp = hp;
      worm.alive = true;
      worm.dead = false;
      worm.state = "idle";
      worm.timer = 0;
      worm.cd = Math.max(38, 66 - nextRound * 8);
      worm.hurt = 0;
      worm.deathTimer = 0;
      wormDeathHandled = false;
      victory = false;

      acid = [];
      projectiles = [];
      actaProjectiles = [];

      if(typeof roundMessage !== "undefined") roundMessage = "ROUND " + nextRound;
      if(typeof v37RoundBanner !== "undefined") v37RoundBanner = "ROUND " + nextRound;
      if(typeof v37RoundBannerTimer !== "undefined") v37RoundBannerTimer = 95;
      if(typeof roundPause !== "undefined") roundPause = 95;

      if(typeof hideRestartButton === "function") hideRestartButton();
      if(typeof updateBonusButton === "function") updateBonusButton();
    }
  }
}

// Reemplaza onWormKilled para que NO ponga victory ni restart antes del round 3.
onWormKilled = function(){
  if(wormDeathHandled) return;

  wormDeathHandled = true;
  worm.alive = false;
  worm.dead = true;
  worm.state = "dead";
  worm.deathTimer = 1;

  wormDefeats += 1;

  if(typeof addScore === "function"){
    addScore(500 + wormRound * 350);
  }

  if(typeof spawnImpact === "function") spawnImpact(worm.x - 140, worm.y - 190, "acid");
  if(typeof playSfx === "function") playSfx("wormDeath");

  if(wormDefeats < 3){
    victory = false;
    wormRespawnTimer = 210;

    if(typeof roundMessage !== "undefined") roundMessage = "ROUND " + wormRound + " SUPERADO";
    if(typeof roundPause !== "undefined") roundPause = 210;

    if(typeof v37RoundBanner !== "undefined") v37RoundBanner = "ROUND " + wormRound + " SUPERADO";
    if(typeof v37RoundBannerTimer !== "undefined") v37RoundBannerTimer = 210;

    if(typeof hideRestartButton === "function") hideRestartButton();
  } else {
    victory = true;
    if(typeof v37RoundBanner !== "undefined") v37RoundBanner = "VICTORIA FINAL";
    if(typeof v37RoundBannerTimer !== "undefined") v37RoundBannerTimer = 160;
    if(typeof roundMessage !== "undefined") roundMessage = "VICTORIA FINAL";
    if(typeof updateBonusButton === "function") updateBonusButton();
  }
};

// Envolver updateParticles porque el loop original siempre lo llama.
// Así el timer de round avanza aunque el gusano esté muerto.
const v38OldUpdateParticles = updateParticles;
updateParticles = function(){
  v38RoundTick();
  v38OldUpdateParticles();
};

// Envolver draw para que también avance si por alguna razón no entró updateParticles.
const v38OldDraw = draw;
draw = function(){
  v38RoundTick();
  v38OldDraw();
};

// Evitar que updateWorm actúe durante pausa o muerte.
const v38OldUpdateWorm = updateWorm;
updateWorm = function(){
  if(wormRespawnTimer > 0 || worm.dead || !worm.alive || worm.hp <= 0) return;
  v38OldUpdateWorm();
};

// Reinicio limpio.
const v38OldResetGame = resetGame;
resetGame = function(){
  v38OldResetGame();

  wormRound = 1;
  wormDefeats = 0;
  wormRespawnTimer = 0;
  wormDeathHandled = false;
  victory = false;
  defeat = false;

  worm.alive = true;
  worm.dead = false;
  worm.state = "idle";
  worm.deathTimer = 0;
  worm.hp = 240;
  worm.maxHp = 240;

  if(typeof roundPause !== "undefined") roundPause = 0;
  if(typeof roundMessage !== "undefined") roundMessage = "";
  if(typeof v37RoundBanner !== "undefined") v37RoundBanner = "";
  if(typeof v37RoundBannerTimer !== "undefined") v37RoundBannerTimer = 0;

  if(typeof hideRestartButton === "function") hideRestartButton();
};

/* ================= END V38 FIX ================= */



/* ================= V39 ENEMY ANIMATION FIX =================
   - Enemigos siempre orientados hacia la izquierda.
   - Render arcade/pixel art sin suavizado.
   - No toca jugador, sprites ni colisiones.
   ========================================================== */

const ENEMY_SOURCE_FACES_LEFT = true;

function enemyFrame(frames, speed){
  if(!frames || !frames.length) return null;
  return frames[Math.floor(frame / speed) % frames.length];
}

function drawEnemySprite(im, cx, floorY, w, h){
  if(!im || !im.complete || !im.naturalWidth || !im.naturalHeight) return;
  const x = cx - w / 2;
  const y = floorY - h;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if(ENEMY_SOURCE_FACES_LEFT){
    ctx.drawImage(im, x, y, w, h);
  } else {
    ctx.translate(cx + w / 2, y);
    ctx.scale(-1, 1);
    ctx.drawImage(im, 0, 0, w, h);
  }
  ctx.restore();
}

function drawEnemyKeepHeight(im, cx, floorY, targetH){
  if(!im || !im.complete || !im.naturalWidth || !im.naturalHeight) return;
  const h = targetH;
  const w = h * im.naturalWidth / im.naturalHeight;
  drawEnemySprite(im, cx, floorY, w, h);
}

currentWormImage = function(){
  if(!worm.alive || worm.dead || worm.hp <= 0){
    if(worm.deathTimer < 55) return img.wDead1bd;
    if(worm.deathTimer < 115) return img.wDead1e;
    return img.wDead1f;
  }

  if(worm.state === "advance" || worm.state === "attack" || worm.state === "hit"){
    return enemyFrame(img.wMove, 16) || enemyFrame(img.wIdle, 40);
  }

  return enemyFrame(img.wIdle, 40);
};

draw = function(){
  ctx.clearRect(0,0,W,H);
  if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  else { ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H); }

  ctx.save();
  ctx.globalAlpha=.35;
  ctx.fillStyle="#000";
  ctx.beginPath();
  ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(worm.x,FLOOR_Y+14,390,38,0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const pd=playerDraw();
  drawSprite(pd.im,player.x,player.y,pd.w*.8,pd.h*.8,false);
  drawEnemyKeepHeight(currentWormImage(),worm.x,worm.y,wormTargetH());

  for(const p of projectiles){
    if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46);
    else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();}
  }

  for(const a of acid){
    if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size);
    else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();}
  }

  drawActaProjectiles();
  drawLaJefa();
  drawParticles();
  drawHUD();
  drawProgressHUD();

  if(player.hp<=0){
    defeat=true;
    showRestartButton();
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,.48)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign="center";
    ctx.fillStyle="#ff3030";
    ctx.font="bold 86px Arial";
    ctx.fillText("DERROTA",W/2,H/2-30);
    ctx.font="34px Arial";
    ctx.fillStyle="#fff";
    ctx.fillText("RESTART",W/2,H/2+35);
    ctx.restore();
  }

  if(victory && wormDefeats>=3){
    showRestartButton();
    ctx.save();
    ctx.fillStyle="rgba(0,0,0,.35)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign="center";
    ctx.fillStyle="#ffe100";
    ctx.font="bold 80px Arial";
    ctx.fillText("VICTORIA FINAL",W/2,H/2-30);
    ctx.font="34px Arial";
    ctx.fillStyle="#fff";
    ctx.fillText("RESTART",W/2,H/2+35);
    ctx.restore();
  }

  if(roundPause>0) roundPause--;
};

/* ================= END V39 ENEMY ANIMATION FIX ================= */



/* ================= V40 UI CLEANUP =================
   - Evita textos duplicados y banners permanentes.
   - Compacta el boton del bono para no tapar la pelea.
   - Mueve "recargando" a una zona de HUD.
   ================================================== */

function drawUiPanel(x, y, w, h){
  ctx.fillStyle = "rgba(0,0,0,0.68)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

drawBonusInGameButton = function(){
  const bw = 360, bh = 82;
  const bx = W / 2 - bw / 2;
  const by = 132;
  bonusButtonRect = {x: bx, y: by, w: bw, h: bh};

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.fillRect(bx - 10, by - 10, bw + 20, bh + 20);

  const grad = ctx.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, frame % 36 < 18 ? "#fff269" : "#ffd033");
  grad.addColorStop(.45, "#ff8c00");
  grad.addColorStop(1, "#8d1a00");
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(bx, by, bw, bh);

  ctx.textAlign = "center";
  ctx.font = "bold 38px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 6;
  ctx.strokeText("BONO LA JEFA", W / 2, by + 50);
  ctx.fillText("BONO LA JEFA", W / 2, by + 50);

  ctx.font = "bold 17px monospace";
  ctx.lineWidth = 4;
  ctx.strokeText("B / TOCAR", W / 2, by + 72);
  ctx.fillStyle = "#111";
  ctx.fillText("B / TOCAR", W / 2, by + 72);
  ctx.restore();
};

drawProgressHUD = function(){
  ctx.save();
  const x = 76, y = 132, w = 300, h = 104;
  drawUiPanel(x - 12, y - 28, w, h);

  ctx.textAlign = "left";
  ctx.font = "bold 26px monospace";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), x, y);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), x, y);

  ctx.fillStyle = "#ffffff";
  ctx.strokeText("ROUND " + wormRound + "/3", x, y + 32);
  ctx.fillText("ROUND " + wormRound + "/3", x, y + 32);

  ctx.fillStyle = score >= 2000 && !bonusUsed ? "#78ff5f" : "#b9d6ff";
  const bonusText = score >= 2000 && !bonusUsed ? "BONO LISTO" : "BONO " + Math.min(score,2000) + "/2000";
  ctx.strokeText(bonusText, x, y + 64);
  ctx.fillText(bonusText, x, y + 64);
  ctx.restore();

  if(bonusIsAvailable()) drawBonusInGameButton();
  drawV37Banner();
};

drawV37Banner = function(){
  const bonusOnly = bonusIsAvailable() && v37RoundBannerTimer <= 0;
  if(bonusOnly) return;
  if(v37RoundBannerTimer <= 0 && !(wormRespawnTimer > 0 && wormDefeats < 3)) return;

  let text = v37RoundBanner;
  let sub = "";
  if(!text && wormRespawnTimer > 0 && wormDefeats < 3) text = "ROUND " + wormRound + " SUPERADO";
  if(!text) return;
  if(wormRespawnTimer > 0 && wormDefeats < 3) sub = "PREPARATE";

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0,0,0,0.62)";
  ctx.fillRect(0, 250, W, sub ? 126 : 92);

  ctx.font = "bold 56px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText(text, W / 2, 322);
  ctx.fillText(text, W / 2, 322);

  if(sub){
    ctx.font = "bold 24px monospace";
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 5;
    ctx.strokeText(sub, W / 2, 360);
    ctx.fillText(sub, W / 2, 360);
  }
  ctx.restore();
};

drawLaJefa = function(){
  if(!laJefaActive) return;
  let im = img.laJefaIdle, w = 255, h = 395;
  if(laJefa.state === "enter") { im = img.laJefaWalk; w = 280; h = 365; }
  else if(laJefa.state === "fight") { im = img.laJefaPunch; w = 312; h = 380; }
  else if(laJefa.state === "prepare") { im = img.laJefaActas1; w = 255; h = 350; }
  else if(laJefa.state === "throw") { im = laJefaTimer < 18 ? img.laJefaActas2 : img.laJefaActas3; w = 285; h = 360; }
  else if(laJefa.state === "exit") { im = img.laJefaWalk; w = 280; h = 365; }

  if(typeof drawLaJefaSprite === "function") drawLaJefaSprite(im, laJefa.x, player.y + 8, w, h);
  else if(im && im.complete) ctx.drawImage(im, laJefa.x, player.y + 8 - h, w, h);

  if(xwarriorRecharge > 0){
    ctx.save();
    const rw = 360, rh = 38, rx = W / 2 - rw / 2, ry = 232;
    drawUiPanel(rx, ry, rw, rh);
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe86a";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 4;
    ctx.strokeText("XWARRIOR RECARGANDO", W / 2, ry + 26);
    ctx.fillText("XWARRIOR RECARGANDO", W / 2, ry + 26);
    ctx.restore();
  }
};

/* ================= END V40 UI CLEANUP ================= */



/* ================= V41 SINGLE UI MESSAGE SOURCE =================
   - Bonus listo: solo el boton, sin banner duplicado.
   - Restart: solo el boton HTML, sin texto detras.
   - Victoria/derrota: solo el titulo final, sin banner de round.
   - Rounds: aviso compacto sin franja negra pegada.
   =============================================================== */

drawProgressHUD = function(){
  ctx.save();
  const x = 76, y = 132, w = 300, h = 104;
  drawUiPanel(x - 12, y - 28, w, h);

  ctx.textAlign = "left";
  ctx.font = "bold 26px monospace";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), x, y);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), x, y);

  ctx.fillStyle = "#ffffff";
  ctx.strokeText("ROUND " + wormRound + "/3", x, y + 32);
  ctx.fillText("ROUND " + wormRound + "/3", x, y + 32);

  ctx.fillStyle = "#b9d6ff";
  ctx.strokeText("BONO " + Math.min(score,2000) + "/2000", x, y + 64);
  ctx.fillText("BONO " + Math.min(score,2000) + "/2000", x, y + 64);
  ctx.restore();

  if(bonusIsAvailable()) drawBonusInGameButton();
  drawV37Banner();
};

drawV37Banner = function(){
  if(victory || defeat || bonusIsAvailable()) return;
  if(v37RoundBannerTimer <= 0 && !(wormRespawnTimer > 0 && wormDefeats < 3)) return;

  let text = v37RoundBanner;
  let sub = "";
  if(!text && wormRespawnTimer > 0 && wormDefeats < 3) text = "ROUND " + wormRound + " SUPERADO";
  if(!text || text === "BONO LA JEFA LISTO" || text === "VICTORIA FINAL") return;
  if(wormRespawnTimer > 0 && wormDefeats < 3) sub = "PREPARATE";

  ctx.save();
  ctx.textAlign = "center";
  const boxW = 640;
  const boxH = sub ? 104 : 74;
  const boxX = W / 2 - boxW / 2;
  const boxY = 238;
  ctx.fillStyle = "rgba(0,0,0,0.42)";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.font = "bold 48px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText(text, W / 2, boxY + 50);
  ctx.fillText(text, W / 2, boxY + 50);

  if(sub){
    ctx.font = "bold 22px monospace";
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 5;
    ctx.strokeText(sub, W / 2, boxY + 82);
    ctx.fillText(sub, W / 2, boxY + 82);
  }
  ctx.restore();
};

draw = function(){
  ctx.clearRect(0,0,W,H);
  if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  else { ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H); }

  ctx.save();
  ctx.globalAlpha=.35;
  ctx.fillStyle="#000";
  ctx.beginPath();
  ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(worm.x,FLOOR_Y+14,390,38,0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const pd = playerDraw();
  drawSprite(pd.im, player.x, player.y, pd.w*.8, pd.h*.8, false);
  drawEnemyKeepHeight(currentWormImage(), worm.x, worm.y, wormTargetH());

  for(const p of projectiles){
    if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46);
    else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();}
  }

  for(const a of acid){
    if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size);
    else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();}
  }

  drawActaProjectiles();
  drawLaJefa();
  drawParticles();
  drawHUD();
  drawProgressHUD();

  if(player.hp <= 0){
    defeat = true;
    showRestartButton();
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.48)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff3030";
    ctx.font = "bold 86px Arial";
    ctx.fillText("DERROTA", W/2, H/2 - 76);
    ctx.restore();
  }

  if(victory && wormDefeats >= 3){
    showRestartButton();
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe100";
    ctx.font = "bold 80px Arial";
    ctx.fillText("VICTORIA FINAL", W/2, H/2 - 76);
    ctx.restore();
  }

  if(roundPause > 0) roundPause--;
};

/* ================= END V41 SINGLE UI MESSAGE SOURCE ================= */



/* ================= V42 MIONDADO LEVEL =================
   - Segundo nivel con fondo Altamira y nuevo adversario.
   - Transicion: continuar o rejugar gusano.
   - Miondado usa mazo con conmocion de piso.
   - La Jefa solo se activa en round 3 de Miondado.
   ====================================================== */

img.bgMiondado = load("assets/background_miondado.png");
img.mionIdle = load("assets/miondado/idle.png");
img.mionWalk = [
  load("assets/miondado/walk1.png"),
  load("assets/miondado/walk2.png"),
  load("assets/miondado/walk3.png"),
  load("assets/miondado/walk4.png"),
  load("assets/miondado/walk5.png")
];
img.mionAttack = [
  load("assets/miondado/mazo1.png"),
  load("assets/miondado/mazo2.png"),
  load("assets/miondado/mazo3.png")
];
img.mionHit = [
  load("assets/miondado/golpe1.png"),
  load("assets/miondado/golpe2.png"),
  load("assets/miondado/golpe3.png")
];
img.mionDead = [
  load("assets/miondado/defeact1.png"),
  load("assets/miondado/defeact2.png"),
  load("assets/miondado/defeact3.png"),
  load("assets/miondado/defeact4.png"),
  load("assets/miondado/defeact5.png")
];

let gameStage = "gusano";
let levelTransition = false;
let mionShockwaves = [];
let mionIntroTimer = 0;
let mionAttackDidHit = false;
let transitionButtons = {
  continue: {x: W/2 - 250, y: 520, w: 500, h: 86},
  replay: {x: W/2 - 190, y: 626, w: 380, h: 64}
};
const MION_HP = [0, 330, 470, 650];

function isMiondadoStage(){
  return gameStage === "miondado";
}

const v42BaseRoundTick = typeof v38RoundTick === "function" ? v38RoundTick : null;
v38RoundTick = function(){
  if(isMiondadoStage() || levelTransition) return;
  if(v42BaseRoundTick) v42BaseRoundTick();
};

function mionRoundHp(){
  return MION_HP[Math.min(3, Math.max(1, wormRound))] || 330;
}

function setMionRound(n){
  wormRound = Math.min(3, Math.max(1, n || 1));
  worm.hp = mionRoundHp();
  worm.maxHp = mionRoundHp();
  worm.x = 1130;
  worm.y = FLOOR_Y;
  worm.alive = true;
  worm.dead = false;
  worm.state = "intro";
  worm.timer = 0;
  worm.cd = Math.max(42, 88 - wormRound * 10);
  worm.hurt = 0;
  worm.deathTimer = 0;
  wormDeathHandled = false;
  wormRespawnTimer = 0;
  mionAttackDidHit = false;
  mionShockwaves = [];
  acid = [];
  projectiles = [];
  actaProjectiles = [];
  v37RoundBanner = "MIONDADO ROUND " + wormRound;
  v37RoundBannerTimer = 110;
  updateBonusButton();
}

function startMiondadoLevel(){
  gameStage = "miondado";
  levelTransition = false;
  gameMode = "play";
  victory = false;
  defeat = false;
  wormDefeats = 0;
  wormRound = 1;
  player.x = 245;
  player.y = FLOOR_Y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.state = "idle";
  player.timer = 0;
  player.hurt = 0;
  bonusUsed = false;
  bonusAnnounced = false;
  v37BonusWasAnnounced = false;
  laJefaActive = false;
  laJefaReady = false;
  laJefaTimer = 0;
  laJefa = {x:-420, y:0, state:"off"};
  xwarriorRecharge = 0;
  mionIntroTimer = 95;
  hideRestartButton();
  setMionRound(1);
}

const v42BaseResetGame = resetGame;
resetGame = function(){
  gameStage = "gusano";
  levelTransition = false;
  mionShockwaves = [];
  mionIntroTimer = 0;
  v42BaseResetGame();
};

function drawMiondadoBg(){
  const bg = isMiondadoStage() ? img.bgMiondado : img.bg;
  if(bg && bg.complete) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H); }
}

function mionCurrentImage(){
  if(!worm.alive || worm.dead || worm.hp <= 0){
    const t = worm.deathTimer || 0;
    if(t < 45) return img.mionDead[0];
    if(t < 85) return img.mionDead[1];
    if(t < 120) return img.mionDead[2];
    if(t < 155) return img.mionDead[3];
    return img.mionDead[4];
  }

  if(worm.state === "attack"){
    if(worm.timer > 28) return img.mionAttack[0];
    if(worm.timer > 12) return img.mionAttack[1];
    return img.mionAttack[2];
  }

  if(worm.state === "hit"){
    const i = Math.min(2, Math.floor((22 - Math.max(0, worm.timer)) / 7));
    return img.mionHit[i] || img.mionHit[2];
  }

  if(worm.state === "advance" || worm.state === "intro"){
    return enemyFrame(img.mionWalk, 9) || img.mionIdle;
  }

  return img.mionIdle;
}

function mionTargetH(){
  if(!worm.alive || worm.dead || worm.hp <= 0){
    const t = worm.deathTimer || 0;
    if(t < 45) return 260;
    if(t < 85) return 250;
    if(t < 120) return 225;
    if(t < 155) return 205;
    return 188;
  }
  if(worm.state === "attack" && worm.timer <= 12) return 300;
  return 455;
}

const v42BaseWormTargetH = wormTargetH;
wormTargetH = function(){
  return isMiondadoStage() ? mionTargetH() : v42BaseWormTargetH();
};

const v42BaseCurrentWormImage = currentWormImage;
currentWormImage = function(){
  return isMiondadoStage() ? mionCurrentImage() : v42BaseCurrentWormImage();
};

const v42BaseWormDrawBox = wormDrawBox;
wormDrawBox = function(){
  if(!isMiondadoStage()) return v42BaseWormDrawBox();
  const im = currentWormImage();
  const h = wormTargetH();
  const w = (im && im.naturalWidth && im.naturalHeight) ? h * im.naturalWidth / im.naturalHeight : 310;
  return {x: worm.x - w/2, y: worm.y - h, w, h};
};
wormRect = function(){ return wormDrawBox(); };

function mionAttackBox(){
  return {x: worm.x - 440, y: FLOOR_Y - 170, w: 390, h: 150};
}

function spawnMionShockwave(){
  mionShockwaves.push({x: worm.x - 295, y: FLOOR_Y - 18, r: 16, life: 34, max: 34});
}

function updateMionShockwaves(){
  for(const s of mionShockwaves){
    s.r += 22;
    s.life--;
  }
  mionShockwaves = mionShockwaves.filter(s => s.life > 0);
}

function drawMionShockwaves(){
  ctx.save();
  for(const s of mionShockwaves){
    const a = Math.max(0, s.life / s.max);
    ctx.globalAlpha = a;
    ctx.strokeStyle = "#ffd15a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(s.x - s.r * .35, s.y, s.r, 16, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,210,90,${a * .42})`;
    for(let i=0;i<5;i++){
      ctx.fillRect(s.x - s.r + i * s.r * .42, s.y + 5 + (i % 2) * 6, 28, 5);
    }
  }
  ctx.restore();
}

function applyMionGroundHit(){
  if(mionAttackDidHit) return;
  mionAttackDidHit = true;
  spawnMionShockwave();
  triggerCameraShake();
  spawnImpact(worm.x - 300, FLOOR_Y - 26, "fire");

  const zone = mionAttackBox();
  if(overlap(playerRect(), zone) && player.hurt <= 0){
    const jumpRelief = player.onGround ? 0 : (player.y < FLOOR_Y - 140 ? 1 : .55);
    const damage = jumpRelief === 1 ? 0 : Math.round((42 + wormRound * 5) * jumpRelief);
    if(damage > 0){
      player.hp -= damage;
      player.state = "hit";
      player.hurt = 32;
      spawnImpact(player.x + 18, player.y - 250, "hit");
      playSfx("hit");
      playSfx("xPain");
    }
  }
}

function updateMiondado(){
  updateMionShockwaves();

  if(worm.dead || !worm.alive || worm.hp <= 0){
    worm.deathTimer++;
    if(wormRespawnTimer > 0){
      wormRespawnTimer--;
      v37RoundBannerTimer = Math.max(v37RoundBannerTimer, wormRespawnTimer);
      if(wormRespawnTimer <= 0 && wormDefeats < 3 && !defeat){
        setMionRound(wormDefeats + 1);
      }
    }
    return;
  }

  if(mionIntroTimer > 0){
    mionIntroTimer--;
    worm.state = mionIntroTimer > 42 ? "intro" : "idle";
    if(mionIntroTimer === 42){
      spawnMionShockwave();
      spawnImpact(worm.x - 260, FLOOR_Y - 28, "fire");
    }
    return;
  }

  if(worm.hurt > 0) worm.hurt--;
  if(worm.state === "hit" && worm.timer > 0){
    worm.timer--;
    if(worm.timer <= 0) worm.state = "idle";
    return;
  }

  if(worm.state === "attack"){
    worm.timer--;
    if(worm.timer === 10) applyMionGroundHit();
    if(worm.timer <= 0){
      worm.state = "idle";
      worm.cd = Math.max(34, 82 - wormRound * 12);
      mionAttackDidHit = false;
    }
    return;
  }

  if(worm.cd > 0) worm.cd--;
  const dist = player.x - worm.x;
  const absDist = Math.abs(dist);
  const speed = 1.75 + wormRound * .48;

  if(absDist > 360){
    worm.state = "advance";
    worm.x += Math.sign(dist) * speed;
  } else if(worm.cd <= 0){
    worm.state = "attack";
    worm.timer = 48;
    mionAttackDidHit = false;
  } else {
    worm.state = "idle";
  }

  worm.x = clamp(worm.x, 520, 1460);
}

const v42BaseUpdateWorm = updateWorm;
updateWorm = function(){
  if(isMiondadoStage()) updateMiondado();
  else v42BaseUpdateWorm();
};

const v42BaseUpdateShots = updateShots;
updateShots = function(){
  if(!isMiondadoStage()){
    v42BaseUpdateShots();
    return;
  }

  for(const p of projectiles){
    p.x += p.vx;
    p.life--;
    if(worm.alive && p.life > 0 && overlap({x:p.x-24,y:p.y-20,w:48,h:40}, wormRect())){
      worm.hp -= 14;
      addScore(55);
      if(worm.hp <= 0) onWormKilled();
      else {
        worm.state = "hit";
        worm.timer = 20;
        worm.hurt = 12;
      }
      spawnImpact(p.x, p.y, "fire");
      playSfx("fireImpact");
      playSfx("wormPain");
      p.life = 0;
    }
  }
  projectiles = projectiles.filter(p => p.life > 0 && p.x > -160 && p.x < W + 160);
};

const v42BaseAddScore = addScore;
addScore = function(points=0){
  score += points;
  if(!isMiondadoStage() && score >= 2000 && !bonusUsed && !v37BonusWasAnnounced){
    v37BonusWasAnnounced = true;
    v37RoundBanner = "BONO LA JEFA LISTO";
    v37RoundBannerTimer = 145;
  }
  updateBonusButton();
};

bonusIsAvailable = function(){
  const roundOk = !isMiondadoStage() || wormRound >= 3;
  return roundOk && score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat && gameMode !== "start" && !levelTransition;
};
updateBonusButton = function(){ laJefaReady = bonusIsAvailable(); };

onWormKilled = function(){
  if(wormDeathHandled) return;
  wormDeathHandled = true;
  worm.alive = false;
  worm.dead = true;
  worm.state = "dead";
  worm.deathTimer = 1;
  wormDefeats += 1;

  addScore(isMiondadoStage() ? 700 + wormRound * 430 : 500 + wormRound * 350);
  spawnImpact(worm.x - 140, worm.y - 190, "acid");
  playSfx("wormDeath");

  if(wormDefeats < 3){
    victory = false;
    wormRespawnTimer = isMiondadoStage() ? 230 : 210;
    v37RoundBanner = "ROUND " + wormRound + " SUPERADO";
    v37RoundBannerTimer = wormRespawnTimer;
    roundMessage = v37RoundBanner;
    roundPause = wormRespawnTimer;
    hideRestartButton();
    return;
  }

  if(isMiondadoStage()){
    victory = true;
    v37RoundBanner = "";
    v37RoundBannerTimer = 0;
    roundMessage = "MIONDADO DERROTADO";
    updateBonusButton();
  } else {
    levelTransition = true;
    gameMode = "between";
    victory = false;
    v37RoundBanner = "";
    v37RoundBannerTimer = 0;
    roundMessage = "";
    hideRestartButton();
  }
};

function drawMionPortrait(portrait, x, y){
  ctx.save();
  ctx.beginPath();
  ctx.rect(x+7, y+7, 110, 90);
  ctx.clip();
  if(portrait && portrait.complete){
    ctx.drawImage(portrait, x - 16, y - 12, 150, 222);
  }
  ctx.restore();
}

drawHUD = function(){
  drawHUDBox(34,22,"left",img.portraitX,"XWARRIOR",player.hp,player.maxHp,"#50ff2f");
  if(!isMiondadoStage()){
    drawHUDBox(1442,22,"right",img.portraitW,"GUSANO",worm.hp,worm.maxHp,"#ff3030");
    return;
  }

  ctx.save();
  const x = 1442, y = 22;
  ctx.fillStyle="rgba(0,0,0,.76)";
  ctx.strokeStyle="#d5ddff";
  ctx.lineWidth=4;
  ctx.fillRect(x,y,124,104);
  ctx.strokeRect(x,y,124,104);
  drawMionPortrait(img.mionIdle, x, y);
  const tx = x - 505;
  ctx.font="bold 30px monospace";
  ctx.fillStyle="#ffdddd";
  ctx.fillText("MIONDADO",tx,y+28);
  ctx.strokeStyle="#e5e5e5";
  ctx.lineWidth=4;
  ctx.strokeRect(tx,y+42,485,28);
  ctx.fillStyle="#ff3030";
  ctx.fillRect(tx+4,y+46,477*Math.max(0,worm.hp/worm.maxHp),20);
  ctx.restore();
};

const v42BaseDrawProgressHUD = drawProgressHUD;
drawProgressHUD = function(){
  v42BaseDrawProgressHUD();
  if(isMiondadoStage() && wormRound < 3 && score >= 2000 && !bonusUsed){
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = "bold 18px monospace";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#ffcc66";
    ctx.strokeText("LA JEFA ENTRA EN ROUND 3", W/2, 226);
    ctx.fillText("LA JEFA ENTRA EN ROUND 3", W/2, 226);
    ctx.restore();
  }
};

function drawLevelTransition(){
  ctx.clearRect(0,0,W,H);
  if(img.bgMiondado.complete) ctx.drawImage(img.bgMiondado,0,0,W,H);
  else if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.48)";
  ctx.fillRect(0,0,W,H);
  ctx.textAlign = "center";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.font = "bold 74px Impact, Arial Black, sans-serif";
  ctx.strokeText("GUSANO DERROTADO", W/2, 210);
  ctx.fillText("GUSANO DERROTADO", W/2, 210);
  ctx.font = "bold 42px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#fff";
  ctx.strokeText("SIGUIENTE: MIONDADO", W/2, 292);
  ctx.fillText("SIGUIENTE: MIONDADO", W/2, 292);
  ctx.font = "bold 30px monospace";
  ctx.fillStyle = "#b9d6ff";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), W/2, 350);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), W/2, 350);

  const c = transitionButtons.continue;
  const r = transitionButtons.replay;
  ctx.fillStyle = "#ff9d00";
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 5;
  ctx.strokeRect(c.x,c.y,c.w,c.h);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 50px Impact, Arial Black, sans-serif";
  ctx.strokeText("CONTINUAR", W/2, c.y + 59);
  ctx.fillText("CONTINUAR", W/2, c.y + 59);

  ctx.fillStyle = "rgba(0,0,0,.68)";
  ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.strokeStyle = "rgba(255,255,255,.72)";
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x,r.y,r.w,r.h);
  ctx.font = "bold 28px monospace";
  ctx.fillStyle = "#fff";
  ctx.strokeText("REJUGAR GUSANO", W/2, r.y + 42);
  ctx.fillText("REJUGAR GUSANO", W/2, r.y + 42);
  ctx.restore();
}

function transitionHit(mx,my,rect){
  return mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h;
}

canvas.addEventListener("pointerdown", (e) => {
  if(!levelTransition || gameMode !== "between") return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top) * (H / rect.height);
  if(transitionHit(mx,my,transitionButtons.continue)){
    e.preventDefault();
    e.stopPropagation();
    startMiondadoLevel();
  } else if(transitionHit(mx,my,transitionButtons.replay)){
    e.preventDefault();
    e.stopPropagation();
    gameStage = "gusano";
    levelTransition = false;
    resetGame();
    gameMode = "play";
  }
}, {passive:false});

const v42BaseDraw = draw;
draw = function(){
  if(levelTransition && gameMode === "between"){
    drawLevelTransition();
    return;
  }

  ctx.clearRect(0,0,W,H);
  drawMiondadoBg();

  ctx.save();
  ctx.globalAlpha=.35;
  ctx.fillStyle="#000";
  ctx.beginPath();
  ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(worm.x,FLOOR_Y+14,isMiondadoStage()?160:390,isMiondadoStage()?24:38,0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const pd = playerDraw();
  drawSprite(pd.im, player.x, player.y, pd.w*.8, pd.h*.8, false);
  drawEnemyKeepHeight(currentWormImage(), worm.x, worm.y, wormTargetH());

  for(const p of projectiles){
    if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46);
    else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();}
  }

  for(const a of acid){
    if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size);
    else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();}
  }

  if(isMiondadoStage()) drawMionShockwaves();
  drawActaProjectiles();
  drawLaJefa();
  drawParticles();
  drawHUD();
  drawProgressHUD();

  if(player.hp <= 0){
    defeat = true;
    showRestartButton();
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.48)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff3030";
    ctx.font = "bold 86px Arial";
    ctx.fillText("DERROTA", W/2, H/2 - 76);
    ctx.restore();
  }

  if(victory && wormDefeats >= 3){
    showRestartButton();
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe100";
    ctx.font = "bold 80px Arial";
    ctx.fillText(isMiondadoStage() ? "MIONDADO DERROTADO" : "VICTORIA FINAL", W/2, H/2 - 76);
    ctx.restore();
  }

  if(roundPause > 0) roundPause--;
};

loop = function(){
  frame++;
  if(gameMode === "start") { drawStartScreen(); requestAnimationFrame(loop); return; }
  if(levelTransition && gameMode === "between") { draw(); requestAnimationFrame(loop); return; }
  if(!defeat && !victory){
    updatePlayer();
    updateWorm();
    updateShots();
    updateActaProjectiles();
    updateLaJefa();
    updateParticles();
  }
  draw();
  requestAnimationFrame(loop);
};

/* ================= END V42 MIONDADO LEVEL ================= */



/* ================= V43 MIONDADO SCALE + BUTTON CONTRAST =================
   - Miondado se dibuja mas cerca del tamano de Xwarrior.
   - Botones canvas con colores mas contrastados y texto legible.
   ================================================================ */

mionTargetH = function(){
  if(!worm.alive || worm.dead || worm.hp <= 0){
    const t = worm.deathTimer || 0;
    if(t < 45) return 245;
    if(t < 85) return 230;
    if(t < 120) return 210;
    if(t < 155) return 192;
    return 176;
  }
  if(worm.state === "attack" && worm.timer <= 12) return 270;
  return 398;
};

drawBonusInGameButton = function(){
  const bw = 360, bh = 82;
  const bx = W / 2 - bw / 2;
  const by = 132;
  bonusButtonRect = {x: bx, y: by, w: bw, h: bh};

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.78)";
  ctx.fillRect(bx - 10, by - 10, bw + 20, bh + 20);

  const grad = ctx.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, "#7df9ff");
  grad.addColorStop(.48, "#0077ff");
  grad.addColorStop(1, "#00236f");
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeRect(bx, by, bw, bh);

  ctx.textAlign = "center";
  ctx.font = "bold 38px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 7;
  ctx.strokeText("BONO LA JEFA", W / 2, by + 50);
  ctx.fillText("BONO LA JEFA", W / 2, by + 50);

  ctx.font = "bold 17px monospace";
  ctx.lineWidth = 5;
  ctx.fillStyle = "#ffffff";
  ctx.strokeText("B / TOCAR", W / 2, by + 72);
  ctx.fillText("B / TOCAR", W / 2, by + 72);
  ctx.restore();
};

drawLevelTransition = function(){
  ctx.clearRect(0,0,W,H);
  if(img.bgMiondado.complete) ctx.drawImage(img.bgMiondado,0,0,W,H);
  else if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.52)";
  ctx.fillRect(0,0,W,H);
  ctx.textAlign = "center";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.font = "bold 74px Impact, Arial Black, sans-serif";
  ctx.strokeText("GUSANO DERROTADO", W/2, 210);
  ctx.fillText("GUSANO DERROTADO", W/2, 210);
  ctx.font = "bold 42px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#fff";
  ctx.strokeText("SIGUIENTE: MIONDADO", W/2, 292);
  ctx.fillText("SIGUIENTE: MIONDADO", W/2, 292);
  ctx.font = "bold 30px monospace";
  ctx.fillStyle = "#b9d6ff";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), W/2, 350);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), W/2, 350);

  const c = transitionButtons.continue;
  const r = transitionButtons.replay;
  const primary = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
  primary.addColorStop(0, "#72f6ff");
  primary.addColorStop(.5, "#0078ff");
  primary.addColorStop(1, "#00276f");
  ctx.fillStyle = primary;
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.strokeRect(c.x,c.y,c.w,c.h);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 50px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 8;
  ctx.strokeText("CONTINUAR", W/2, c.y + 59);
  ctx.fillText("CONTINUAR", W/2, c.y + 59);

  ctx.fillStyle = "rgba(8,14,28,.92)";
  ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.strokeStyle = "#9eeaff";
  ctx.lineWidth = 3;
  ctx.strokeRect(r.x,r.y,r.w,r.h);
  ctx.font = "bold 28px monospace";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.strokeText("REJUGAR GUSANO", W/2, r.y + 42);
  ctx.fillText("REJUGAR GUSANO", W/2, r.y + 42);
  ctx.restore();
};

/* ================= END V43 MIONDADO SCALE + BUTTON CONTRAST ================= */



/* ================= V44 MABURRO FINAL BOSS + CLEAN UI =================
   - Tercer nivel final con fondo Fuerte Tiuna.
   - Maburro tiene 3 rounds y ataques de cadena.
   - Al derrotarlo se reproduce captura con helicoptero.
   - Mensajes sin franja negra pegada ni textos duplicados.
   ================================================================ */

img.bgMaburro = load("assets/background_maburro.png");
img.mabIdle = [
  load("assets/maburro/idle1.png"),
  load("assets/maburro/idle2.png"),
  load("assets/maburro/idle3.png")
];
img.mabWalk = [
  load("assets/maburro/walk1.png"),
  load("assets/maburro/walk2.png"),
  load("assets/maburro/walk3.png"),
  load("assets/maburro/walk4.png")
];
img.mabChain = [
  load("assets/maburro/ataque1.png"),
  load("assets/maburro/ataque2.png"),
  load("assets/maburro/ataque4.png"),
  load("assets/maburro/ataque3.png")
];
img.mabSweep = [
  load("assets/maburro/golpe1.png"),
  load("assets/maburro/golpe2.png"),
  load("assets/maburro/golpe3.png"),
  load("assets/maburro/golpe4.png")
];
img.mabHit = [
  load("assets/maburro/recibegolpe1.png"),
  load("assets/maburro/recibegolpe2.png"),
  load("assets/maburro/recibegolpe3.png")
];
img.mabHeliLand = load("assets/maburro/aterriza_alpha.png");
img.mabCapture = [
  load("assets/maburro/captura1_alpha.png"),
  load("assets/maburro/captura2_alpha.png"),
  load("assets/maburro/captura3_alpha.png"),
  load("assets/maburro/captura4_alpha.png"),
  load("assets/maburro/captura5_alpha.png"),
  load("assets/maburro/captura6_alpha.png"),
  load("assets/maburro/captura7_alpha.png")
];
img.mabTakeoff = load("assets/maburro/depega_alpha.png");

const MAB_HP = [0, 520, 720, 980];
let transitionTarget = "miondado";
let mabAttackDidHit = false;
let mabDefeatScene = false;
let mabDefeatTimer = 0;

function isMaburroStage(){
  return gameStage === "maburro";
}

function activeEnemyName(){
  if(isMaburroStage()) return "MABURRO";
  if(isMiondadoStage()) return "MIONDADO";
  return "GUSANO";
}

function mabRoundHp(){
  return MAB_HP[Math.min(3, Math.max(1, wormRound))] || 520;
}

function setMaburroRound(n){
  wormRound = Math.min(3, Math.max(1, n || 1));
  worm.hp = mabRoundHp();
  worm.maxHp = mabRoundHp();
  worm.x = 1120;
  worm.y = FLOOR_Y;
  worm.alive = true;
  worm.dead = false;
  worm.state = "intro";
  worm.timer = 0;
  worm.cd = Math.max(34, 92 - wormRound * 12);
  worm.hurt = 0;
  worm.deathTimer = 0;
  wormDeathHandled = false;
  wormRespawnTimer = 0;
  mabAttackDidHit = false;
  mabDefeatScene = false;
  mabDefeatTimer = 0;
  acid = [];
  projectiles = [];
  actaProjectiles = [];
  mionShockwaves = [];
  v37RoundBanner = "MABURRO ROUND " + wormRound;
  v37RoundBannerTimer = 110;
  updateBonusButton();
}

function startMaburroLevel(){
  gameStage = "maburro";
  transitionTarget = "maburro";
  levelTransition = false;
  gameMode = "play";
  victory = false;
  defeat = false;
  wormDefeats = 0;
  wormRound = 1;
  player.x = 245;
  player.y = FLOOR_Y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.state = "idle";
  player.timer = 0;
  player.hurt = 0;
  bonusUsed = false;
  bonusAnnounced = false;
  v37BonusWasAnnounced = false;
  laJefaActive = false;
  laJefaReady = false;
  laJefaTimer = 0;
  laJefa = {x:-420, y:0, state:"off"};
  xwarriorRecharge = 0;
  hideRestartButton();
  setMaburroRound(1);
}

const v44StartMiondadoLevel = startMiondadoLevel;
startMiondadoLevel = function(){
  if(transitionTarget === "maburro") return startMaburroLevel();
  return v44StartMiondadoLevel();
};

const v44ResetGame = resetGame;
resetGame = function(){
  transitionTarget = "miondado";
  mabAttackDidHit = false;
  mabDefeatScene = false;
  mabDefeatTimer = 0;
  v44ResetGame();
};

function drawActiveBackground(){
  const bg = isMaburroStage() ? img.bgMaburro : (isMiondadoStage() ? img.bgMiondado : img.bg);
  if(bg && bg.complete) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle="#111"; ctx.fillRect(0,0,W,H); }
}
drawMiondadoBg = drawActiveBackground;

function mabCurrentImage(){
  if(worm.state === "hit"){
    const i = Math.min(2, Math.floor((24 - Math.max(0, worm.timer)) / 8));
    return img.mabHit[i] || img.mabHit[0];
  }
  if(worm.state === "chain"){
    if(worm.timer > 34) return img.mabChain[0];
    if(worm.timer > 22) return img.mabChain[1];
    if(worm.timer > 10) return img.mabChain[2];
    return img.mabChain[3];
  }
  if(worm.state === "sweep"){
    if(worm.timer > 34) return img.mabSweep[0];
    if(worm.timer > 22) return img.mabSweep[1];
    if(worm.timer > 10) return img.mabSweep[2];
    return img.mabSweep[3];
  }
  if(worm.state === "advance" || worm.state === "intro") return enemyFrame(img.mabWalk, 11) || img.mabIdle[0];
  return enemyFrame(img.mabIdle, 34) || img.mabIdle[0];
}

const v44CurrentWormImage = currentWormImage;
currentWormImage = function(){
  if(isMaburroStage()) return mabCurrentImage();
  return v44CurrentWormImage();
};

const v44WormTargetH = wormTargetH;
wormTargetH = function(){
  if(isMaburroStage()){
    if(worm.state === "chain" || worm.state === "sweep") return 430;
    return 410;
  }
  return v44WormTargetH();
};

const v44WormDrawBox = wormDrawBox;
wormDrawBox = function(){
  if(!isMaburroStage()) return v44WormDrawBox();
  const im = currentWormImage();
  const h = wormTargetH();
  const w = (im && im.naturalWidth && im.naturalHeight) ? h * im.naturalWidth / im.naturalHeight : 250;
  return {x: worm.x - w/2, y: worm.y - h, w, h};
};
wormRect = function(){ return wormDrawBox(); };

function mabChainBox(){
  return {x: worm.x - 520, y: FLOOR_Y - 285, w: 500, h: 230};
}

function mabSweepBox(){
  return {x: worm.x - 470, y: FLOOR_Y - 145, w: 430, h: 120};
}

function applyMaburroHit(){
  if(mabAttackDidHit) return;
  mabAttackDidHit = true;
  const isSweep = worm.state === "sweep";
  const zone = isSweep ? mabSweepBox() : mabChainBox();

  if(isSweep){
    spawnMionShockwave();
    spawnImpact(worm.x - 300, FLOOR_Y - 26, "fire");
  }

  if(overlap(playerRect(), zone) && player.hurt <= 0){
    const jumpedClean = isSweep && !player.onGround && player.y < FLOOR_Y - 130;
    const damage = jumpedClean ? 8 : (isSweep ? 34 + wormRound * 6 : 28 + wormRound * 7);
    player.hp -= damage;
    player.state = "hit";
    player.hurt = 34;
    player.vx = isSweep ? -8 : -12;
    spawnImpact(player.x + 18, player.y - 250, "hit");
    playSfx("hit");
    playSfx("xPain");
  }
}

function updateMaburro(){
  updateMionShockwaves();

  if(mabDefeatScene){
    mabDefeatTimer++;
    if(mabDefeatTimer > 790){
      victory = true;
      showRestartButton();
    }
    return;
  }

  if(worm.dead || !worm.alive || worm.hp <= 0){
    if(wormRespawnTimer > 0){
      wormRespawnTimer--;
      v37RoundBannerTimer = Math.max(v37RoundBannerTimer, wormRespawnTimer);
      if(wormRespawnTimer <= 0 && wormDefeats < 3 && !defeat){
        setMaburroRound(wormDefeats + 1);
      }
    }
    return;
  }

  if(worm.state === "intro"){
    worm.timer++;
    if(worm.timer > 70) worm.state = "idle";
    return;
  }

  if(worm.hurt > 0) worm.hurt--;
  if(worm.state === "hit" && worm.timer > 0){
    worm.timer--;
    if(worm.timer <= 0) worm.state = "idle";
    return;
  }

  if(worm.state === "chain" || worm.state === "sweep"){
    worm.timer--;
    if(worm.timer === 14) applyMaburroHit();
    if(worm.timer <= 0){
      worm.state = "idle";
      worm.cd = Math.max(28, 78 - wormRound * 12);
      mabAttackDidHit = false;
    }
    return;
  }

  if(worm.cd > 0) worm.cd--;
  const dist = player.x - worm.x;
  const absDist = Math.abs(dist);
  const speed = 1.55 + wormRound * .48;

  if(absDist > 390){
    worm.state = "advance";
    worm.x += Math.sign(dist) * speed;
  } else if(worm.cd <= 0){
    worm.state = (wormRound >= 2 && frame % 2 === 0) ? "sweep" : "chain";
    worm.timer = 52;
    mabAttackDidHit = false;
  } else {
    worm.state = "idle";
  }

  worm.x = clamp(worm.x, 560, 1450);
}

const v44UpdateWorm = updateWorm;
updateWorm = function(){
  if(isMaburroStage()) updateMaburro();
  else v44UpdateWorm();
};

const v44UpdateShots = updateShots;
updateShots = function(){
  if(!isMaburroStage()){
    v44UpdateShots();
    return;
  }

  for(const p of projectiles){
    p.x += p.vx;
    p.life--;
    if(worm.alive && p.life > 0 && overlap({x:p.x-24,y:p.y-20,w:48,h:40}, wormRect())){
      worm.hp -= 10;
      addScore(45);
      if(worm.hp <= 0) onWormKilled();
      else {
        worm.state = "hit";
        worm.timer = 22;
        worm.hurt = 12;
      }
      spawnImpact(p.x, p.y, "fire");
      playSfx("fireImpact");
      playSfx("wormPain");
      p.life = 0;
    }
  }
  projectiles = projectiles.filter(p => p.life > 0 && p.x > -160 && p.x < W + 160);
};

bonusIsAvailable = function(){
  const stagedRoundOk = (!isMiondadoStage() && !isMaburroStage()) || wormRound >= 3;
  return stagedRoundOk && score >= 2000 && !bonusUsed && !laJefaActive && !victory && !defeat && gameMode !== "start" && !levelTransition && !mabDefeatScene;
};
updateBonusButton = function(){ laJefaReady = bonusIsAvailable(); };

onWormKilled = function(){
  if(wormDeathHandled) return;
  wormDeathHandled = true;
  worm.alive = false;
  worm.dead = true;
  worm.state = "dead";
  worm.deathTimer = 1;
  wormDefeats += 1;

  addScore(isMaburroStage() ? 1200 + wormRound * 550 : (isMiondadoStage() ? 700 + wormRound * 430 : 500 + wormRound * 350));
  spawnImpact(worm.x - 140, worm.y - 190, isMaburroStage() ? "fire" : "acid");
  playSfx("wormDeath");

  if(wormDefeats < 3){
    victory = false;
    wormRespawnTimer = isMaburroStage() ? 245 : (isMiondadoStage() ? 230 : 210);
    v37RoundBanner = "ROUND " + wormRound + " SUPERADO";
    v37RoundBannerTimer = wormRespawnTimer;
    roundMessage = v37RoundBanner;
    roundPause = wormRespawnTimer;
    hideRestartButton();
    return;
  }

  if(isMaburroStage()){
    mabDefeatScene = true;
    mabDefeatTimer = 0;
    victory = false;
    v37RoundBanner = "";
    v37RoundBannerTimer = 0;
    roundMessage = "";
    hideRestartButton();
    return;
  }

  if(isMiondadoStage()){
    transitionTarget = "maburro";
    levelTransition = true;
    gameMode = "between";
    victory = false;
    v37RoundBanner = "";
    v37RoundBannerTimer = 0;
    roundMessage = "";
    hideRestartButton();
  } else {
    transitionTarget = "miondado";
    levelTransition = true;
    gameMode = "between";
    victory = false;
    v37RoundBanner = "";
    v37RoundBannerTimer = 0;
    roundMessage = "";
    hideRestartButton();
  }
};

function drawMaburroPortrait(x, y){
  ctx.save();
  ctx.beginPath();
  ctx.rect(x+7, y+7, 110, 90);
  ctx.clip();
  if(img.mabIdle[0] && img.mabIdle[0].complete){
    ctx.drawImage(img.mabIdle[0], x+20, y-5, 85, 225);
  }
  ctx.restore();
}

drawHUD = function(){
  drawHUDBox(34,22,"left",img.portraitX,"XWARRIOR",player.hp,player.maxHp,"#50ff2f");
  if(!isMiondadoStage() && !isMaburroStage()){
    drawHUDBox(1442,22,"right",img.portraitW,"GUSANO",worm.hp,worm.maxHp,"#ff3030");
    return;
  }

  ctx.save();
  const x = 1442, y = 22;
  ctx.fillStyle="rgba(0,0,0,.68)";
  ctx.strokeStyle="#d5ddff";
  ctx.lineWidth=4;
  ctx.fillRect(x,y,124,104);
  ctx.strokeRect(x,y,124,104);
  if(isMaburroStage()) drawMaburroPortrait(x, y);
  else drawMionPortrait(img.mionIdle, x, y);
  const tx = x - 505;
  ctx.font="bold 30px monospace";
  ctx.fillStyle=isMaburroStage() ? "#ffd6b8" : "#ffdddd";
  ctx.fillText(activeEnemyName(),tx,y+28);
  ctx.strokeStyle="#e5e5e5";
  ctx.lineWidth=4;
  ctx.strokeRect(tx,y+42,485,28);
  ctx.fillStyle=isMaburroStage() ? "#ff7a1a" : "#ff3030";
  ctx.fillRect(tx+4,y+46,477*Math.max(0,worm.hp/worm.maxHp),20);
  ctx.restore();
};

drawBonusInGameButton = function(){
  const bw = 390, bh = 76;
  const bx = W / 2 - bw / 2;
  const by = 132;
  bonusButtonRect = {x: bx, y: by, w: bw, h: bh};

  ctx.save();
  ctx.fillStyle = "#ffd84a";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#173c9d";
  ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.textAlign = "center";
  ctx.font = "bold 29px Arial, sans-serif";
  ctx.fillStyle = "#003a9c";
  ctx.fillText("LA JEFA AL RESCATE", W / 2, by + 44);
  ctx.font = "bold 15px monospace";
  ctx.fillText("B / TOCAR", W / 2, by + 64);
  ctx.restore();
};

drawProgressHUD = function(){
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = "bold 22px monospace";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText("SCORE " + String(score).padStart(6,"0"), 62, 136);
  ctx.fillText("SCORE " + String(score).padStart(6,"0"), 62, 136);
  ctx.fillStyle = "#ffffff";
  ctx.strokeText("ROUND " + wormRound + "/3", 62, 168);
  ctx.fillText("ROUND " + wormRound + "/3", 62, 168);
  const helperText = bonusIsAvailable() ? "LA JEFA LISTA" : "JEFA " + Math.min(score,2000) + "/2000";
  ctx.fillStyle = bonusIsAvailable() ? "#78ff5f" : "#b9d6ff";
  ctx.strokeText(helperText, 62, 200);
  ctx.fillText(helperText, 62, 200);
  if(bonusIsAvailable()) drawBonusInGameButton();

  if(v37RoundBannerTimer > 0 && !victory && !defeat && !mabDefeatScene){
    const text = v37RoundBanner || roundMessage;
    if(text && text !== "BONO LA JEFA LISTO" && text !== "VICTORIA FINAL"){
      ctx.textAlign = "center";
      ctx.font = "bold 58px Impact, Arial Black, sans-serif";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#000";
      ctx.fillStyle = "#ffe86a";
      ctx.strokeText(text, W/2, 292);
      ctx.fillText(text, W/2, 292);
    }
  }
  ctx.restore();
};

drawLevelTransition = function(){
  ctx.clearRect(0,0,W,H);
  const nextIsMaburro = transitionTarget === "maburro";
  const bg = nextIsMaburro ? img.bgMaburro : img.bgMiondado;
  if(bg && bg.complete) ctx.drawImage(bg,0,0,W,H);
  else if(img.bg.complete) ctx.drawImage(img.bg,0,0,W,H);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.36)";
  ctx.fillRect(0,0,W,H);
  ctx.textAlign = "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.font = "bold 68px Impact, Arial Black, sans-serif";
  ctx.strokeText(nextIsMaburro ? "MIONDADO DERROTADO" : "GUSANO DERROTADO", W/2, 210);
  ctx.fillText(nextIsMaburro ? "MIONDADO DERROTADO" : "GUSANO DERROTADO", W/2, 210);
  ctx.font = "bold 38px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.strokeText(nextIsMaburro ? "BOSS FINAL: MABURRO" : "SIGUIENTE: MIONDADO", W/2, 292);
  ctx.fillText(nextIsMaburro ? "BOSS FINAL: MABURRO" : "SIGUIENTE: MIONDADO", W/2, 292);

  const c = transitionButtons.continue;
  const r = transitionButtons.replay;
  ctx.fillStyle = "#009d4f";
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 42px Arial, sans-serif";
  ctx.fillText("CONTINUAR", W/2, c.y + 56);

  ctx.fillStyle = "#005bff";
  ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.font = "bold 24px Arial, sans-serif";
  ctx.fillText(nextIsMaburro ? "REJUGAR MIONDADO" : "REJUGAR GUSANO", W/2, r.y + 40);
  ctx.restore();
};

canvas.addEventListener("pointerdown", (e) => {
  if(!levelTransition || gameMode !== "between" || transitionTarget !== "maburro") return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top) * (H / rect.height);
  if(transitionHit(mx,my,transitionButtons.continue)){
    e.preventDefault();
    e.stopImmediatePropagation();
    startMaburroLevel();
  } else if(transitionHit(mx,my,transitionButtons.replay)){
    e.preventDefault();
    e.stopImmediatePropagation();
    transitionTarget = "miondado";
    v44StartMiondadoLevel();
  }
}, {capture:true, passive:false});

function drawMabDefeatScene(){
  const t = mabDefeatTimer;
  drawActiveBackground();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if(t < 150){
    const p = Math.min(t / 150, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    const shake = Math.sin(t * .82) * (p < 1 ? 3 : 1.5);
    drawFullFrame(img.mabHeliLand, -42 * (1 - ease), -260 * (1 - ease) + shake);
    drawEnemyKeepHeight(img.mabIdle[0], W/2, FLOOR_Y+6, 520);
  } else if(t < 390){
    const i = Math.min(3, Math.floor((t - 150) / 60));
    drawFullFrame(img.mabCapture[i], 0, 0);
  } else if(t < 600){
    const i = Math.min(6, 4 + Math.floor((t - 390) / 70));
    drawFullFrame(img.mabCapture[i], 0, 0);
  } else {
    const p = Math.min((t - 600) / 190, 1);
    const shake = Math.sin(t * .95) * 4;
    drawFullFrame(img.mabTakeoff, -700 * p, -260 * p + shake);
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "bold 58px Impact, Arial Black, sans-serif";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe86a";
  ctx.strokeText(t < 600 ? "MABURRO CAPTURADO" : "MISION CUMPLIDA", W/2, 146);
  ctx.fillText(t < 600 ? "MABURRO CAPTURADO" : "MISION CUMPLIDA", W/2, 146);
  ctx.restore();
}

function drawFullFrame(im, dx, dy){
  if(!im || !im.complete || !im.naturalWidth) return;
  ctx.drawImage(im, dx || 0, dy || 0, W, H);
}

draw = function(){
  if(levelTransition && gameMode === "between"){
    drawLevelTransition();
    return;
  }

  if(mabDefeatScene){
    drawMabDefeatScene();
    if(mabDefeatTimer > 790){
      showRestartButton();
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.22)";
      ctx.fillRect(0,0,W,H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe100";
      ctx.font = "bold 76px Arial";
      ctx.fillText("VICTORIA FINAL", W/2, H/2 - 66);
      ctx.restore();
    }
    return;
  }

  ctx.clearRect(0,0,W,H);
  drawActiveBackground();

  ctx.save();
  ctx.globalAlpha=.35;
  ctx.fillStyle="#000";
  ctx.beginPath();
  ctx.ellipse(player.x,FLOOR_Y+10,105,18,0,0,Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(worm.x,FLOOR_Y+14,isExtraStage()?110:(isMaburroStage()?105:(isMiondadoStage()?160:390)),isExtraStage()?20:(isMaburroStage()?18:(isMiondadoStage()?24:38)),0,0,Math.PI*2);
  ctx.fill();
  ctx.restore();

  const pd = playerDraw();
  drawSprite(pd.im, player.x, player.y, pd.w*.8, pd.h*.8, false);
  drawEnemyKeepHeight(currentWormImage(), worm.x, worm.y, wormTargetH());

  for(const p of projectiles){
    if(img.fireball.complete) ctx.drawImage(img.fireball,p.x-30,p.y-24,70,46);
    else {ctx.fillStyle="orange"; ctx.beginPath(); ctx.arc(p.x,p.y,16,0,Math.PI*2); ctx.fill();}
  }
  for(const a of acid){
    if(img.acid.complete) ctx.drawImage(img.acid,a.x-a.size/2,a.y-a.size/2,a.size,a.size);
    else {ctx.fillStyle="#9aff36"; ctx.beginPath(); ctx.arc(a.x,a.y,a.size/2,0,Math.PI*2); ctx.fill();}
  }

  if(isMiondadoStage() || isMaburroStage() || isExtraStage()) drawMionShockwaves();
  drawActaProjectiles();
  drawLaJefa();
  drawParticles();
  drawHUD();
  drawProgressHUD();

  if(defeat){
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.48)";
    ctx.fillRect(0,0,W,H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff3030";
    ctx.font = "bold 86px Arial";
    ctx.fillText("DERROTA", W/2, H/2 - 76);
    ctx.restore();
  }

  if(roundPause > 0) roundPause--;
  if(v37RoundBannerTimer > 0) v37RoundBannerTimer--;
};

loop = function(){
  frame++;
  if(gameMode === "start") { drawStartScreen(); requestAnimationFrame(loop); return; }
  if(levelTransition && gameMode === "between") { draw(); requestAnimationFrame(loop); return; }

  // Deteccion de derrota en la logica de actualizacion (no en draw)
  if(!defeat && !victory && player.hp <= 0 && !mabDefeatScene && !extraFinalStage){
    defeat = true;
    showRestartButton();
  }

  if(!defeat && !victory){
    updatePlayer();
    updateWorm();
    updateShots();
    updateActaProjectiles();
    updateLaJefa();
    updateParticles();
  }
  draw();
  requestAnimationFrame(loop);
};

/* ================= END V44 MABURRO FINAL BOSS + CLEAN UI ================= */

/* ================= V45 DOCTOR LOCO + SAPA MAYOR =================
   - Dos niveles adicionales con tres fases cada uno.
   - Doctor Loco usa rayos a distancia y fondo de derrota propio.
   - Sapa Mayor usa lengua de largo alcance y ataques de salto.
   ================================================================ */

img.bgDoctor = load("assets/doctor-loco/background.webp");
img.bgDoctorDefeat = load("assets/doctor-loco/background-defeat.webp");
img.doctorIdle = [1,2,3,4].map(n => load(`assets/doctor-loco/idle/${n}.webp`));
img.doctorWalk = [1,2,3].map(n => load(`assets/doctor-loco/advance/${n}.webp`));
img.doctorAttack = [1,2,3,4,5].map(n => load(`assets/doctor-loco/attack/${n}.webp`));
img.doctorHit = [1,2,3].map(n => load(`assets/doctor-loco/hit/${n}.webp`));
img.doctorDead = [1,2,3,4,5].map(n => load(`assets/doctor-loco/defeat/${n}.webp`));

img.bgSapa = load("assets/sapa-mayor/background.webp");
img.finalMessage = load("assets/sapa-mayor/ending-venezuela-resiste.webp");
img.sapaIdle = [1,2,3].map(n => load(`assets/sapa-mayor/idle/${n}.webp`));
img.sapaWalk = [1,2,3,4].map(n => load(`assets/sapa-mayor/advance/${n}.webp`));
img.sapaAttack = [1,2,3,4].map(n => load(`assets/sapa-mayor/attack/${n}.webp`));
img.sapaHit = [1,2,3].map(n => load(`assets/sapa-mayor/hit/${n}.webp`));
img.sapaDead = [1,2,3,4,5].map(n => load(`assets/sapa-mayor/defeat/${n}.webp`));

img.sapaIdle.forEach((im, i) => im._lbfTargetH = [521, 572, 562][i]);
img.sapaWalk.forEach((im, i) => im._lbfTargetH = [661, 720, 627, 700][i]);
img.sapaAttack.forEach((im, i) => im._lbfTargetH = [720, 652, 526, 616][i]);
img.sapaHit.forEach((im, i) => im._lbfTargetH = [564, 460, 494][i]);

const EXTRA_HP = {
  doctor: [0, 650, 850, 1100],
  sapa: [0, 800, 1050, 1350]
};
let doctorRays = [];
let extraAttackDidHit = false;
let extraFinalTimer = 0;
let extraFinalStage = "";
let extraVictoryScene = false;
let extraEndingTimer = 0;
let sapaPounceLength = 0;

function isDoctorStage(){
  return gameStage === "doctor";
}

function isSapaStage(){
  return gameStage === "sapa";
}

function isExtraStage(){
  return isDoctorStage() || isSapaStage();
}

function extraEnemyLabel(){
  return isDoctorStage() ? "DOCTOR LOCO" : "SAPA MAYOR";
}

function extraRoundHp(){
  const table = isDoctorStage() ? EXTRA_HP.doctor : EXTRA_HP.sapa;
  return table[Math.min(3, Math.max(1, wormRound))];
}

function clearExtraCombat(){
  doctorRays = [];
  extraAttackDidHit = false;
  sapaPounceLength = 0;
  acid = [];
  projectiles = [];
  actaProjectiles = [];
  mionShockwaves = [];
}

function setExtraRound(n){
  wormRound = Math.min(3, Math.max(1, n || 1));
  worm.hp = extraRoundHp();
  worm.maxHp = worm.hp;
  worm.x = isDoctorStage() ? 1200 : 1160;
  worm.y = FLOOR_Y;
  worm.alive = true;
  worm.dead = false;
  worm.state = "intro";
  worm.timer = 72;
  worm.cd = isDoctorStage() ? 62 : 50;
  worm.hurt = 0;
  worm.deathTimer = 0;
  wormDeathHandled = false;
  wormRespawnTimer = 0;
  clearExtraCombat();
  v37RoundBanner = extraEnemyLabel() + " ROUND " + wormRound;
  v37RoundBannerTimer = 110;
  updateBonusButton();
}

function startExtraLevel(stage){
  gameStage = stage;
  transitionTarget = stage;
  levelTransition = false;
  gameMode = "play";
  victory = false;
  defeat = false;
  extraVictoryScene = false;
  extraEndingTimer = 0;
  extraFinalStage = "";
  extraFinalTimer = 0;
  wormDefeats = 0;
  wormRound = 1;
  player.x = 245;
  player.y = FLOOR_Y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.state = "idle";
  player.timer = 0;
  player.hurt = 0;
  player.hp = Math.min(player.maxHp, player.hp + 110);
  bonusUsed = false;
  bonusAnnounced = false;
  v37BonusWasAnnounced = false;
  laJefaActive = false;
  laJefaReady = false;
  laJefaTimer = 0;
  laJefa = {x:-420, y:0, state:"off"};
  xwarriorRecharge = 0;
  hideRestartButton();
  setExtraRound(1);
}

function startDoctorLevel(){
  startExtraLevel("doctor");
}

function startSapaLevel(){
  startExtraLevel("sapa");
}

const v45ResetGame = resetGame;
resetGame = function(){
  doctorRays = [];
  extraAttackDidHit = false;
  extraFinalTimer = 0;
  extraFinalStage = "";
  extraVictoryScene = false;
  extraEndingTimer = 0;
  sapaPounceLength = 0;
  v45ResetGame();
};

const v45ActiveEnemyName = activeEnemyName;
activeEnemyName = function(){
  if(isExtraStage()) return extraEnemyLabel();
  return v45ActiveEnemyName();
};

const v45DrawActiveBackground = drawActiveBackground;
drawActiveBackground = function(){
  if(isDoctorStage()){
    const bg = extraFinalStage === "doctor" && extraFinalTimer >= 125 ? img.bgDoctorDefeat : img.bgDoctor;
    if(bg && bg.complete) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = "#110908"; ctx.fillRect(0,0,W,H); }
    return;
  }
  if(isSapaStage()){
    if(img.bgSapa && img.bgSapa.complete) ctx.drawImage(img.bgSapa, 0, 0, W, H);
    else { ctx.fillStyle = "#251801"; ctx.fillRect(0,0,W,H); }
    return;
  }
  v45DrawActiveBackground();
};
drawMiondadoBg = drawActiveBackground;

function extraDeadFrame(frames){
  const t = worm.deathTimer || 0;
  if(t < 42) return frames[0];
  if(t < 82) return frames[1];
  if(t < 122) return frames[2];
  if(t < 172) return frames[3];
  return frames[4];
}

function extraCurrentImage(){
  const idle = isDoctorStage() ? img.doctorIdle : img.sapaIdle;
  const walk = isDoctorStage() ? img.doctorWalk : img.sapaWalk;
  const attack = isDoctorStage() ? img.doctorAttack : img.sapaAttack;
  const hit = isDoctorStage() ? img.doctorHit : img.sapaHit;
  const dead = isDoctorStage() ? img.doctorDead : img.sapaDead;

  if(!worm.alive || worm.dead || worm.hp <= 0) return extraDeadFrame(dead);
  if(worm.state === "attack"){
    const total = isDoctorStage() ? 60 : 50;
    const progress = 1 - Math.max(0, worm.timer) / total;
    return attack[Math.min(attack.length - 1, Math.floor(progress * attack.length))] || attack[0];
  }
  if(worm.state === "hit"){
    return hit[Math.min(hit.length - 1, Math.floor((24 - Math.max(0, worm.timer)) / 8))] || hit[0];
  }
  if(worm.state === "advance" || worm.state === "intro" || worm.state === "pounce"){
    return enemyFrame(walk, isDoctorStage() ? 10 : 7) || idle[0];
  }
  return enemyFrame(idle, isDoctorStage() ? 27 : 22) || idle[0];
}

const v45CurrentWormImage = currentWormImage;
currentWormImage = function(){
  if(isExtraStage()) return extraCurrentImage();
  return v45CurrentWormImage();
};

const v45WormTargetH = wormTargetH;
wormTargetH = function(){
  if(isDoctorStage()) return 530;
  if(isSapaStage()){
    const current = extraCurrentImage();
    return current?._lbfTargetH || 520;
  }
  return v45WormTargetH();
};

const v45WormDrawBox = wormDrawBox;
wormDrawBox = function(){
  if(!isExtraStage()) return v45WormDrawBox();
  const im = currentWormImage();
  const h = wormTargetH();
  const w = im && im.naturalWidth && im.naturalHeight ? h * im.naturalWidth / im.naturalHeight : 375;
  return {x:worm.x-w*.34, y:worm.y-h*.78, w:w*.68, h:h*.76};
};
wormRect = function(){ return wormDrawBox(); };

function damagePlayer(amount, knockback){
  if(player.hurt > 0 || defeat) return;
  player.hp -= amount;
  player.state = "hit";
  player.hurt = 34;
  player.vx = knockback || -10;
  spawnImpact(player.x + 18, player.y - 250, "hit");
  playSfx("hit");
  playSfx("xPain");
}

function spawnDoctorRay(){
  doctorRays.push({
    x: worm.x - 150,
    y: FLOOR_Y - 300,
    vx: -(10.5 + wormRound * 1.8),
    life: 145,
    phase: Math.random() * Math.PI * 2
  });
}

function applySapaTongue(){
  if(extraAttackDidHit) return;
  extraAttackDidHit = true;
  const zone = {x:worm.x-610, y:FLOOR_Y-390, w:565, h:315};
  if(overlap(playerRect(), zone)){
    const airborneRelief = !player.onGround && player.y < FLOOR_Y - 190 ? .55 : 1;
    damagePlayer(Math.round((38 + wormRound * 9) * airborneRelief), -13);
  }
}

function applySapaPounce(){
  if(extraAttackDidHit) return;
  extraAttackDidHit = true;
  const zone = {x:worm.x-165, y:FLOOR_Y-230, w:330, h:230};
  if(overlap(playerRect(), zone)) damagePlayer(44 + wormRound * 10, -16);
  spawnMionShockwave();
  spawnImpact(worm.x, FLOOR_Y - 28, "acid");
}

function updateDoctorRays(){
  for(const ray of doctorRays){
    ray.x += ray.vx;
    ray.life--;
    ray.phase += .28;
    const zone = {x:ray.x-46, y:ray.y-32, w:92, h:64};
    if(ray.life > 0 && overlap(playerRect(), zone)){
      damagePlayer(34 + wormRound * 9, -12);
      ray.life = 0;
    }
  }
  doctorRays = doctorRays.filter(ray => ray.life > 0 && ray.x > -120);
}

function updateExtraEnemy(){
  updateDoctorRays();

  if(worm.dead || !worm.alive || worm.hp <= 0){
    worm.deathTimer++;
    if(extraFinalStage){
      extraFinalTimer++;
      if(extraFinalStage === "doctor" && extraFinalTimer > 270){
        if(window.lbfPracticeStage === "doctor"){
          finishPracticeToMenu();
          return;
        }
        transitionTarget = "sapa";
        levelTransition = true;
        gameMode = "between";
        extraFinalStage = "";
        extraFinalTimer = 0;
        doctorRays = [];
      } else if(extraFinalStage === "sapa" && extraFinalTimer > 285){
        if(window.lbfPracticeStage === "sapa"){
          finishPracticeToMenu();
          return;
        }
        extraVictoryScene = true;
        extraEndingTimer = 0;
        victory = true;
        hideRestartButton();
        for(const track of Object.values(audio)){
          if(track && typeof track.pause === "function") track.pause();
        }
      }
      return;
    }
    if(wormRespawnTimer > 0){
      wormRespawnTimer--;
      v37RoundBannerTimer = Math.max(v37RoundBannerTimer, wormRespawnTimer);
      if(wormRespawnTimer <= 0 && wormDefeats < 3 && !defeat) setExtraRound(wormDefeats + 1);
    }
    return;
  }

  if(worm.state === "intro"){
    worm.timer--;
    if(worm.timer <= 0) worm.state = "idle";
    return;
  }
  if(worm.hurt > 0) worm.hurt--;
  if(worm.state === "hit"){
    worm.timer--;
    if(worm.timer <= 0) worm.state = "idle";
    return;
  }
  if(worm.state === "attack"){
    worm.timer--;
    if(isDoctorStage() && worm.timer === 28) spawnDoctorRay();
    if(isSapaStage() && worm.timer === 20) applySapaTongue();
    if(worm.timer <= 0){
      worm.state = "idle";
      worm.cd = isDoctorStage() ? Math.max(22, 52 - wormRound * 7) : Math.max(18, 42 - wormRound * 6);
      extraAttackDidHit = false;
    }
    return;
  }
  if(worm.state === "pounce"){
    worm.timer--;
    const progress = 1 - worm.timer / sapaPounceLength;
    worm.y = FLOOR_Y - Math.sin(Math.PI * Math.max(0, Math.min(1, progress))) * 190;
    worm.x += Math.sign(player.x - worm.x) * (5.2 + wormRound * .8);
    if(worm.timer === 15) applySapaPounce();
    if(worm.timer <= 0){
      worm.y = FLOOR_Y;
      worm.state = "idle";
      worm.cd = Math.max(20, 46 - wormRound * 5);
      extraAttackDidHit = false;
    }
    return;
  }

  if(worm.cd > 0) worm.cd--;
  const dist = player.x - worm.x;
  const absDist = Math.abs(dist);
  const rage = worm.hp / worm.maxHp < .35 ? .75 : 0;

  if(isDoctorStage()){
    if(absDist > 470){
      worm.state = "advance";
      worm.x += Math.sign(dist) * (2.0 + wormRound * .45 + rage);
    } else if(absDist < 235 && worm.x < 1430){
      worm.state = "advance";
      worm.x += 2.6 + rage;
    } else if(worm.cd <= 0){
      worm.state = "attack";
      worm.timer = 60;
      extraAttackDidHit = false;
    } else {
      worm.state = "idle";
    }
    worm.x = clamp(worm.x, 520, 1460);
  } else {
    if(absDist > 430){
      worm.state = "advance";
      worm.x += Math.sign(dist) * (2.65 + wormRound * .62 + rage);
    } else if(worm.cd <= 0){
      if(wormRound >= 2 && frame % 3 === 0){
        worm.state = "pounce";
        worm.timer = 52;
        sapaPounceLength = 52;
      } else {
        worm.state = "attack";
        worm.timer = 50;
      }
      extraAttackDidHit = false;
    } else {
      worm.state = "idle";
    }
    worm.x = clamp(worm.x, 500, 1460);
  }
}

const v45UpdateWorm = updateWorm;
updateWorm = function(){
  if(isExtraStage()) updateExtraEnemy();
  else v45UpdateWorm();
};

const v45UpdateShots = updateShots;
updateShots = function(){
  if(!isExtraStage()){
    v45UpdateShots();
    return;
  }
  const damage = isDoctorStage() ? 9 : 8;
  for(const p of projectiles){
    p.x += p.vx;
    p.life--;
    if(worm.alive && p.life > 0 && overlap({x:p.x-24,y:p.y-20,w:48,h:40}, wormRect())){
      worm.hp -= damage;
      addScore(isDoctorStage() ? 48 : 52);
      if(worm.hp <= 0) onWormKilled();
      else {
        worm.state = "hit";
        worm.timer = 22;
        worm.hurt = 12;
      }
      spawnImpact(p.x, p.y, "fire");
      playSfx("fireImpact");
      playSfx("wormPain");
      p.life = 0;
    }
  }
  projectiles = projectiles.filter(p => p.life > 0 && p.x > -160 && p.x < W + 160);
};

const v45OnWormKilled = onWormKilled;
onWormKilled = function(){
  if(!isExtraStage()){
    v45OnWormKilled();
    return;
  }
  if(wormDeathHandled) return;
  wormDeathHandled = true;
  worm.alive = false;
  worm.dead = true;
  worm.state = "dead";
  worm.deathTimer = 1;
  wormDefeats += 1;
  doctorRays = [];
  addScore((isDoctorStage() ? 1450 : 1750) + wormRound * (isDoctorStage() ? 620 : 760));
  spawnImpact(worm.x, worm.y - 210, isDoctorStage() ? "fire" : "acid");
  playSfx("wormDeath");

  if(wormDefeats < 3){
    wormRespawnTimer = isDoctorStage() ? 230 : 245;
    v37RoundBanner = "ROUND " + wormRound + " SUPERADO";
    v37RoundBannerTimer = wormRespawnTimer;
    roundMessage = v37RoundBanner;
    roundPause = wormRespawnTimer;
    hideRestartButton();
    return;
  }

  extraFinalStage = gameStage;
  extraFinalTimer = 0;
  v37RoundBanner = "";
  v37RoundBannerTimer = 0;
  roundMessage = "";
  hideRestartButton();
};

const v45UpdateMaburro = updateMaburro;
updateMaburro = function(){
  if(mabDefeatScene && mabDefeatTimer >= 790){
    if(window.lbfPracticeStage === "maburro"){
      finishPracticeToMenu();
      return;
    }
    mabDefeatScene = false;
    victory = false;
    transitionTarget = "doctor";
    levelTransition = true;
    gameMode = "between";
    hideRestartButton();
    return;
  }
  v45UpdateMaburro();
};

function drawExtraPortrait(portrait, x, y){
  ctx.save();
  ctx.beginPath();
  ctx.rect(x+7, y+7, 110, 90);
  ctx.clip();
  if(portrait && portrait.complete) ctx.drawImage(portrait, x-5, y-52, 138, 196);
  ctx.restore();
}

const v45DrawHUD = drawHUD;
drawHUD = function(){
  if(!isExtraStage()){
    v45DrawHUD();
    return;
  }
  drawHUDBox(34,22,"left",img.portraitX,"XWARRIOR",player.hp,player.maxHp,"#50ff2f");
  ctx.save();
  const x = 1442, y = 22;
  ctx.fillStyle = "rgba(0,0,0,.72)";
  ctx.strokeStyle = isDoctorStage() ? "#c58cff" : "#f7dc55";
  ctx.lineWidth = 4;
  ctx.fillRect(x,y,124,104);
  ctx.strokeRect(x,y,124,104);
  drawExtraPortrait(isDoctorStage() ? img.doctorIdle[0] : img.sapaIdle[0], x, y);
  const tx = x - 505;
  ctx.font = "bold 30px monospace";
  ctx.fillStyle = isDoctorStage() ? "#eedcff" : "#fff0a8";
  ctx.fillText(extraEnemyLabel(),tx,y+28);
  ctx.strokeStyle = "#e5e5e5";
  ctx.lineWidth = 4;
  ctx.strokeRect(tx,y+42,485,28);
  ctx.fillStyle = isDoctorStage() ? "#a838ff" : "#b3d622";
  ctx.fillRect(tx+4,y+46,477*Math.max(0,worm.hp/worm.maxHp),20);
  ctx.restore();
};

function drawDoctorRays(){
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for(const ray of doctorRays){
    const pulse = .72 + Math.sin(ray.phase) * .22;
    ctx.globalAlpha = Math.max(0, ray.life / 145);
    ctx.strokeStyle = `rgba(201,80,255,${pulse})`;
    ctx.shadowColor = "#b839ff";
    ctx.shadowBlur = 20;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(ray.x-48, ray.y);
    ctx.bezierCurveTo(ray.x-18,ray.y-34,ray.x+18,ray.y+34,ray.x+48,ray.y);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#f5d5ff";
    ctx.stroke();
  }
  ctx.restore();
}

const v45DrawMionShockwaves = drawMionShockwaves;
drawMionShockwaves = function(){
  v45DrawMionShockwaves();
  if(isDoctorStage()) drawDoctorRays();
};

const v45DrawLevelTransition = drawLevelTransition;
drawLevelTransition = function(){
  if(transitionTarget !== "doctor" && transitionTarget !== "sapa"){
    v45DrawLevelTransition();
    return;
  }
  ctx.clearRect(0,0,W,H);
  const toDoctor = transitionTarget === "doctor";
  const bg = toDoctor ? img.bgDoctor : img.bgDoctorDefeat;
  if(bg && bg.complete) ctx.drawImage(bg,0,0,W,H);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(0,0,W,H);
  ctx.textAlign = "center";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#ffe04b";
  ctx.font = "bold 68px Impact, Arial Black, sans-serif";
  const defeated = toDoctor ? "MABURRO CAPTURADO" : "DOCTOR LOCO DERROTADO";
  ctx.strokeText(defeated,W/2,205);
  ctx.fillText(defeated,W/2,205);
  ctx.font = "bold 39px Impact, Arial Black, sans-serif";
  ctx.fillStyle = "#fff";
  const next = toDoctor ? "SIGUIENTE: DOCTOR LOCO" : "SIGUIENTE: SAPA MAYOR";
  ctx.strokeText(next,W/2,286);
  ctx.fillText(next,W/2,286);
  ctx.font = "bold 28px monospace";
  ctx.fillStyle = "#b9e3ff";
  ctx.fillText("SCORE " + String(score).padStart(6,"0"),W/2,346);

  const c = transitionButtons.continue;
  const r = transitionButtons.replay;
  ctx.fillStyle = "#009d4f";
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 42px Arial, sans-serif";
  ctx.fillText("CONTINUAR",W/2,c.y+52);
  ctx.fillStyle = "#142232";
  ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.font = "bold 29px Arial, sans-serif";
  ctx.fillText(toDoctor ? "REJUGAR MABURRO" : "REJUGAR DOCTOR LOCO",W/2,r.y+54);
  ctx.restore();
};

canvas.addEventListener("pointerdown", event => {
  if(!levelTransition || gameMode !== "between" || (transitionTarget !== "doctor" && transitionTarget !== "sapa")) return;
  const rect = canvas.getBoundingClientRect();
  const mx = (event.clientX - rect.left) * (W / rect.width);
  const my = (event.clientY - rect.top) * (H / rect.height);
  if(transitionHit(mx,my,transitionButtons.continue)){
    event.preventDefault();
    event.stopImmediatePropagation();
    if(transitionTarget === "doctor") startDoctorLevel();
    else startSapaLevel();
  } else if(transitionHit(mx,my,transitionButtons.replay)){
    event.preventDefault();
    event.stopImmediatePropagation();
    if(transitionTarget === "doctor") startMaburroLevel();
    else startDoctorLevel();
  }
}, {capture:true, passive:false});

function drawExtraVictory(){
  extraEndingTimer++;
  if(extraEndingTimer > 1080){
    extraVictoryScene = false;
    try { localStorage.setItem("lbf_campaign_complete", "1"); } catch(_){}
    window.lbfCampaignJustCompleted = true;
    gameMode = "start";
    resetGame();
    audio.unlocked = false;
    return;
  }
  ctx.clearRect(0,0,W,H);
  if(img.finalMessage && img.finalMessage.complete){
    ctx.drawImage(img.finalMessage,0,0,W,H);
  } else {
    ctx.fillStyle = "#020713";
    ctx.fillRect(0,0,W,H);
  }
}

const v45Draw = draw;
draw = function(){
  if(extraVictoryScene){
    drawExtraVictory();
    return;
  }
  v45Draw();
};

/* ================= END V45 DOCTOR LOCO + SAPA MAYOR ================= */

/* ================= V46 ARCADE FEEDBACK + PRACTICE ================= */

let lbfBossHitFx = 0;
let lbfBossHitColor = "white";
let lbfPlayerHitFx = 0;
let lbfDeathCenterActive = false;
let lbfDeathCenterFrom = W / 2;
let lbfDeathCenterFrame = 0;
let lbfPracticeReturnTimer = 0;
let lbfPendingTransitionTimer = 0;
let lbfPendingTransitionTarget = "";

function triggerCameraShake(){
  const wrap = document.getElementById("gameWrap");
  if(!wrap) return;
  wrap.classList.remove("groundShake");
  void wrap.offsetWidth;
  wrap.classList.add("groundShake");
  setTimeout(() => wrap.classList.remove("groundShake"), 280);
  try {
    if(navigator.vibrate && isMobileDevice()) navigator.vibrate(35);
  } catch(_){}
}

function finishPracticeToMenu(){
  window.lbfPracticeStage = "";
  window.lbfCampaignJustCompleted = true;
  lbfPracticeReturnTimer = 0;
  levelTransition = false;
  mabDefeatScene = false;
  extraFinalStage = "";
  extraVictoryScene = false;
  victory = false;
  gameMode = "start";
  resetGame();
  audio.unlocked = false;
}

const v46ResetGame = resetGame;
resetGame = function(){
  lbfBossHitFx = 0;
  lbfPlayerHitFx = 0;
  lbfDeathCenterActive = false;
  lbfPracticeReturnTimer = 0;
  lbfPendingTransitionTimer = 0;
  lbfPendingTransitionTarget = "";
  v46ResetGame();
};

const v46OnWormKilled = onWormKilled;
onWormKilled = function(){
  const alreadyHandled = wormDeathHandled;
  const defeatedStage = gameStage;
  const isFinalRound = wormDefeats >= 2;
  if(!alreadyHandled){
    lbfDeathCenterActive = true;
    lbfDeathCenterFrom = worm.x;
    lbfDeathCenterFrame = 0;
  }
  v46OnWormKilled();

  const practice = window.lbfPracticeStage;
  if(!alreadyHandled && practice && isFinalRound &&
     (defeatedStage === "gusano" || defeatedStage === "miondado")){
    levelTransition = false;
    gameMode = "play";
    victory = false;
    lbfPracticeReturnTimer = 220;
    hideRestartButton();
  } else if(!alreadyHandled && !practice && isFinalRound &&
            (defeatedStage === "gusano" || defeatedStage === "miondado")){
    lbfPendingTransitionTarget = transitionTarget;
    lbfPendingTransitionTimer = 180;
    levelTransition = false;
    gameMode = "play";
    victory = false;
    hideRestartButton();
  }
};

const v46UpdatePlayer = updatePlayer;
updatePlayer = function(){
  const before = worm.hp;
  v46UpdatePlayer();
  if(worm.alive && worm.hp < before){
    lbfBossHitFx = 5;
    lbfBossHitColor = "white";
  }
};

const v46UpdateShots = updateShots;
updateShots = function(){
  const before = worm.hp;
  v46UpdateShots();
  if(worm.alive && worm.hp < before){
    lbfBossHitFx = 6;
    lbfBossHitColor = "orange";
  }
};

const v46UpdateLaJefa = updateLaJefa;
updateLaJefa = function(){
  const before = worm.hp;
  v46UpdateLaJefa();
  if(worm.alive && worm.hp < before){
    lbfBossHitFx = 6;
    lbfBossHitColor = "white";
  }
};

const v46UpdateActaProjectiles = updateActaProjectiles;
updateActaProjectiles = function(){
  const before = worm.hp;
  v46UpdateActaProjectiles();
  if(worm.hp < before){
    lbfBossHitFx = 7;
    lbfBossHitColor = "orange";
  }
};

const v46UpdateWorm = updateWorm;
updateWorm = function(){
  const playerBefore = player.hp;
  v46UpdateWorm();
  if(player.hp < playerBefore) lbfPlayerHitFx = 10;

  if(lbfDeathCenterActive){
    if(worm.alive){
      lbfDeathCenterActive = false;
    } else {
      lbfDeathCenterFrame++;
      const p = Math.min(1, lbfDeathCenterFrame / 24);
      const ease = 1 - Math.pow(1 - p, 3);
      const centeredX = lbfDeathCenterFrom + (800 - lbfDeathCenterFrom) * ease;
      worm.x = Number.isFinite(centeredX) ? centeredX : 800;
    }
  }

  if(lbfPracticeReturnTimer > 0){
    lbfPracticeReturnTimer--;
    if(lbfPracticeReturnTimer <= 0) finishPracticeToMenu();
  }

  if(lbfPendingTransitionTimer > 0){
    lbfPendingTransitionTimer--;
    victory = false;
    hideRestartButton();
    if(lbfPendingTransitionTimer <= 0){
      transitionTarget = lbfPendingTransitionTarget;
      lbfPendingTransitionTarget = "";
      levelTransition = true;
      gameMode = "between";
    }
  }
};

const v46DrawEnemySprite = drawEnemySprite;
drawEnemySprite = function(im, cx, floorY, w, h){
  const jitter = lbfBossHitFx > 0 ? Math.sin(frame * 2.9) * 5 : 0;
  const doctorOffset = isDoctorStage() ? 30 : 0;
  v46DrawEnemySprite(im, cx + jitter, floorY + doctorOffset, w, h);
  if(lbfBossHitFx <= 0) return;
  ctx.save();
  ctx.filter = lbfBossHitColor === "orange"
    ? "brightness(0) saturate(100%) invert(66%) sepia(95%) saturate(1900%) hue-rotate(350deg) brightness(105%)"
    : "brightness(0) invert(1)";
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = lbfBossHitColor === "orange" ? .25 : .28;
  v46DrawEnemySprite(im, cx + jitter, floorY + doctorOffset, w, h);
  ctx.restore();
};

const v46DrawSprite = drawSprite;
drawSprite = function(im, cx, floorY, w, h, flip=false){
  const drawingPlayer = Math.abs(cx - player.x) < 1 && Math.abs(floorY - player.y) < 1;
  if(drawingPlayer && lbfPlayerHitFx > 0){
    const jitter = Math.sin(frame * 3.2) * 4;
    v46DrawSprite(im, cx + jitter, floorY, w, h, flip);
    ctx.save();
    ctx.filter = "brightness(0) invert(1)";
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = .28;
    v46DrawSprite(im, cx + jitter, floorY, w, h, flip);
    ctx.restore();
    return;
  }
  v46DrawSprite(im, cx, floorY, w, h, flip);
};

const v46Draw = draw;
draw = function(){
  v46Draw();
  if(lbfBossHitFx > 0) lbfBossHitFx--;
  if(lbfPlayerHitFx > 0) lbfPlayerHitFx--;
};

/* ================= END V46 ARCADE FEEDBACK + PRACTICE ================= */

/* ================= V47 ENEMY CONTACT ALIGNMENT =================
   Mantiene la distancia de combate basada en el tamano visible de ambos
   personajes. Los sprites conservan sus archivos y su escala de dibujo.
   ================================================================ */

function lbfEnemyContactDistance(){
  const playerDrawData = playerDraw();
  const playerWidth = playerDrawData && Number.isFinite(playerDrawData.w)
    ? playerDrawData.w * .8
    : (player.w || 420) * .8;
  const enemyImage = currentWormImage();
  const enemyHeight = Number(wormTargetH()) || 320;
  const enemyWidth = enemyImage && enemyImage.naturalWidth && enemyImage.naturalHeight
    ? enemyHeight * enemyImage.naturalWidth / enemyImage.naturalHeight
    : 280;

  // No aumenta la separacion historica de los enemigos grandes.
  return clamp(playerWidth * .5 + enemyWidth * .5 + 18, 250, 360);
}

function lbfEnemyCanClose(){
  return worm.alive && !worm.dead && !victory && !defeat &&
    !levelTransition && !mabDefeatScene &&
    worm.state !== "intro" && worm.state !== "attack" &&
    worm.state !== "chain" && worm.state !== "sweep" &&
    worm.state !== "hit";
}

const v47UpdateWorm = updateWorm;
updateWorm = function(){
  if(worm.state !== "hit") worm._lbfContactHitReacted = false;
  v47UpdateWorm();

  // Retroceso corto y consistente: solo una vez por impacto.
  if(worm.state === "hit" && !worm._lbfContactHitReacted){
    worm.x = Math.min(1460, worm.x + 14);
    worm._lbfContactHitReacted = true;
  }

  if(!lbfEnemyCanClose()) return;

  const distance = player.x - worm.x;
  const absoluteDistance = Math.abs(distance);
  const desiredDistance = lbfEnemyContactDistance();
  if(absoluteDistance > desiredDistance && absoluteDistance < 420){
    const step = Math.min(2.4, absoluteDistance - desiredDistance);
    worm.x += Math.sign(distance) * step;
  }
};

/* ================= END V47 ENEMY CONTACT ALIGNMENT ================= */

/* ================= V48 MIONDADO CLOSE COMBAT =================
   El limite original de x=520 dejaba demasiado espacio entre ambos
   personajes. Acercamos solo a Miondado sin alterar al jugador ni sprites.
   ================================================================ */

const v48MionContactDistance = 235;
const v48UpdateWorm = updateWorm;
updateWorm = function(){
  v48UpdateWorm();
  if(!isMiondadoStage() || !worm.alive || worm.dead || victory || defeat ||
     levelTransition || worm.state === "intro" || worm.state === "attack" ||
     worm.state === "hit") return;

  const distance = player.x - worm.x;
  const absoluteDistance = Math.abs(distance);
  if(absoluteDistance > v48MionContactDistance && absoluteDistance < 420){
    worm.x += Math.sign(distance) * Math.min(5, absoluteDistance - v48MionContactDistance);
  }
  worm.x = clamp(worm.x, 455, 1460);
};

/* ================= END V48 MIONDADO CLOSE COMBAT ================= */

/* ================= V49 HUD + ALL BOSS CONTACT =================
   Ordena el HUD en la escala logica del canvas y evita que los retratos
   recorten la cabeza. Tambien acerca a los bosses al rango de XWarrior.
   ================================================================ */

function lbfDrawCleanHudPortrait(portrait, x, y, cropped){
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 7, y + 7, 110, 90);
  ctx.clip();
  if(portrait && portrait.complete){
    if(cropped) ctx.drawImage(portrait, x + 7, y - 18, 110, 156);
    else ctx.drawImage(portrait, x + 7, y + 7, 110, 90);
  }
  ctx.restore();
}

function lbfDrawCleanHudBox(x, side, portrait, name, hp, max, color, cropped){
  const y = 22;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.8)";
  ctx.strokeStyle = "#d5ddff";
  ctx.lineWidth = 4;
  ctx.fillRect(x, y, 124, 104);
  ctx.strokeRect(x, y, 124, 104);
  lbfDrawCleanHudPortrait(portrait, x, y, cropped);

  const tx = side === "left" ? x + 145 : x - 505;
  ctx.font = "bold 28px monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = side === "left" ? "#8eeaff" : "#ffdddd";
  ctx.fillText(name, tx, y + 24);
  ctx.strokeStyle = "#e5e5e5";
  ctx.lineWidth = 4;
  ctx.strokeRect(tx, y + 36, 485, 28);
  ctx.fillStyle = color;
  ctx.fillRect(tx + 4, y + 40, 477 * Math.max(0, hp / Math.max(1, max)), 20);
  ctx.restore();
}

drawHUD = function(){
  const leftX = 28;
  const rightX = W - 152;
  lbfDrawCleanHudBox(leftX, "left", img.portraitX, "XWARRIOR", player.hp, player.maxHp, "#50ff2f", false);

  if(isExtraStage()){
    lbfDrawCleanHudBox(
      rightX,
      "right",
      isDoctorStage() ? img.doctorIdle[0] : img.sapaIdle[0],
      extraEnemyLabel(),
      worm.hp,
      worm.maxHp,
      isDoctorStage() ? "#a838ff" : "#b3d622",
      true
    );
  } else if(isMaburroStage()){
    lbfDrawCleanHudBox(rightX, "right", img.mabIdle[0], "MABURRO", worm.hp, worm.maxHp, "#ff7a22", true);
  } else if(isMiondadoStage()){
    lbfDrawCleanHudBox(rightX, "right", img.mionIdle, "MIONDADO", worm.hp, worm.maxHp, "#ff3030", true);
  } else {
    lbfDrawCleanHudBox(rightX, "right", img.portraitW, "GUSANO", worm.hp, worm.maxHp, "#ff3030", false);
  }
};

const v49UpdateWorm = updateWorm;
updateWorm = function(){
  v49UpdateWorm();
  if(!worm.alive || worm.dead || victory || defeat || levelTransition ||
     worm.state === "intro" || worm.state === "attack" ||
     worm.state === "chain" || worm.state === "sweep" ||
     worm.state === "hit") return;

  let desired = 340;
  let minimum = 455;
  if(isMiondadoStage()){ desired = 235; minimum = 420; }
  else if(isMaburroStage()){ desired = 265; minimum = 430; }
  else if(isDoctorStage()){ desired = 275; minimum = 445; }
  else if(isSapaStage()){ desired = 265; minimum = 445; }
  else return;

  const distance = player.x - worm.x;
  const absoluteDistance = Math.abs(distance);
  if(absoluteDistance > desired && absoluteDistance < 540){
    worm.x += Math.sign(distance) * Math.min(6, absoluteDistance - desired);
  }
  worm.x = Math.max(minimum, Math.min(1460, worm.x));
};

/* ================= END V49 HUD + ALL BOSS CONTACT ================= */
