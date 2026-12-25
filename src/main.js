import * as THREE from 'three';
import './style.css';

const app=document.querySelector('#app');

app.innerHTML=`
<div id="hud">
<div class="stat"><small>SCORE</small><span id="score">0</span></div>
<div class="stat"><small>COINS</small><span id="coins">0</span></div>
<div class="stat"><small>BEST</small><span id="best">0</span></div>
</div>
<div id="controls">
<button class="control" id="left">◀</button>
<button class="control" id="jump">⬆</button>
<button class="control" id="slide">⬇</button>
<button class="control" id="right">▶</button>
</div>
<div id="overlay"><div class="panel">
<h1>TILOUIS RUINER</h1>
<p id="message">READY TO RUN?<br>Evite tren, sote obstak epi kolekte coins!</p>
<button id="startBtn">START GAME</button>
</div></div>`;

const $=id=>document.getElementById(id);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x87ceeb);
scene.fog=new THREE.Fog(0x87ceeb,35,110);

const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,150);
camera.position.set(0,6,11);
camera.lookAt(0,1,-8);

const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));
renderer.setSize(innerWidth,innerHeight);
app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff,0x526070,2));
const sun=new THREE.DirectionalLight(0xffffff,2);
sun.position.set(-5,12,8);
scene.add(sun);

const material=c=>new THREE.MeshStandardMaterial({color:c});
const lanes=[-2,0,2];

const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,220),material(0x687b48));
ground.rotation.x=-Math.PI/2;
ground.position.set(0,-.15,-40);
scene.add(ground);

const track=new THREE.Mesh(new THREE.PlaneGeometry(8,210),material(0x343b45));
track.rotation.x=-Math.PI/2;
track.position.set(0,-.08,-40);
scene.add(track);

for(const x of [-3.2,-.8,.8,3.2]){
const rail=new THREE.Mesh(new THREE.BoxGeometry(.12,.15,210),material(0xb2bac3));
rail.position.set(x,.02,-40);
scene.add(rail);
}

const sleepers=[];
for(let i=0;i<55;i++){
const o=new THREE.Mesh(new THREE.BoxGeometry(7,.12,.35),material(0x59442f));
o.position.set(0,-.02,-105+i*4);
scene.add(o);sleepers.push(o);
}

const trees=[];
for(let i=0;i<24;i++){
for(const side of [-1,1]){
const g=new THREE.Group();
const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.15,.2,1.5,5),material(0x70452b));
trunk.position.y=.75;g.add(trunk);
const leaves=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.8,5),material(0x278447));
leaves.position.y=2.5;g.add(leaves);
g.position.set(side*9,0,-Math.random()*110);
scene.add(g);trees.push(g);
}}

const player=new THREE.Group();
scene.add(player);
const body=new THREE.Mesh(new THREE.BoxGeometry(.75,1,.45),material(0x087bdb));
body.position.y=1.15;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.32,8,6),material(0xf0b47f));
head.position.y=1.9;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.33,8,5,0,Math.PI*2,0,Math.PI/2),material(0x24201d));
hair.position.y=2.02;player.add(hair);

for(const x of [-.23,.23]){
const leg=new THREE.Mesh(new THREE.BoxGeometry(.23,.65,.3),material(0x222c48));
leg.position.set(x,.4,0);player.add(leg);
}
player.position.set(0,0,4);

let lane=1,targetX=0,running=false;
let score=0,coinCount=0,best=Number(localStorage.getItem('tilouisBest')||0);
let speed=18,jumpTime=0,slideTime=0,elapsed=0,spawn=0,coinSpawn=0;
const obstacles=[],coins=[];
$('best').textContent=best;

function moveLeft(){if(running){lane=Math.max(0,lane-1);targetX=lanes[lane]}}
function moveRight(){if(running){lane=Math.min(2,lane+1);targetX=lanes[lane]}}
function jump(){if(running&&jumpTime<=0&&slideTime<=0)jumpTime=.75}
function slide(){if(running&&jumpTime<=0&&slideTime<=0)slideTime=.65}

$('left').onclick=moveLeft;
$('right').onclick=moveRight;
$('jump').onclick=jump;
$('slide').onclick=slide;

let sx=0,sy=0;
renderer.domElement.addEventListener('touchstart',e=>{
sx=e.changedTouches[0].clientX;sy=e.changedTouches[0].clientY;
},{passive:true});
renderer.domElement.addEventListener('touchend',e=>{
if(!running)return;
const dx=e.changedTouches[0].clientX-sx;
const dy=e.changedTouches[0].clientY-sy;
if(Math.abs(dx)>Math.abs(dy)){if(dx>25)moveRight();if(dx< -25)moveLeft()}
else{if(dy< -25)jump();if(dy>25)slide()}
},{passive:true});

window.addEventListener('keydown',e=>{
if(e.key==='ArrowLeft')moveLeft();
if(e.key==='ArrowRight')moveRight();
if(e.key==='ArrowUp'||e.key===' ')jump();
if(e.key==='ArrowDown')slide();
});

function makeObstacle(){
const n=Math.floor(Math.random()*3),train=Math.random()<.3;
const g=new THREE.Group();
const mesh=new THREE.Mesh(
new THREE.BoxGeometry(train?1.65:1.35,train?3.2:1.5,train?5:1.2),
material(train?0xc32e36:0xe68a20));
mesh.position.y=train?1.6:.75;g.add(mesh);
if(train){
for(const z of [-1.4,0,1.4]){
const w=new THREE.Mesh(new THREE.BoxGeometry(1.67,.8,.8),material(0x183d57));
w.position.set(0,2.1,z);g.add(w);
}}
g.position.set(lanes[n],0,-100);
g.userData.train=train;
scene.add(g);obstacles.push(g);
}

function makeCoin(){
const n=Math.floor(Math.random()*3);
const c=new THREE.Mesh(new THREE.TorusGeometry(.32,.1,6,12),
new THREE.MeshStandardMaterial({color:0xffd700,metalness:.6}));
c.position.set(lanes[n],1.3,-100);
scene.add(c);coins.push(c);
}

function clearObjects(){
for(const o of [...obstacles,...coins])scene.remove(o);
obstacles.length=0;coins.length=0;
}

function endGame(){
running=false;
best=Math.max(best,Math.floor(score));
localStorage.setItem('tilouisBest',best);
$('best').textContent=best;
$('message').innerHTML=`GAME OVER!<br>Score: ${Math.floor(score)}<br>Coins: ${coinCount}<br>Best: ${best}`;
$('startBtn').textContent='PLAY AGAIN';
$('overlay').classList.remove('hidden');
}

function startGame(){
clearObjects();
score=0;coinCount=0;speed=18;lane=1;targetX=0;
jumpTime=0;slideTime=0;elapsed=0;spawn=0;coinSpawn=0;
player.position.set(0,0,4);player.scale.y=1;
$('score').textContent=0;$('coins').textContent=0;
running=true;$('overlay').classList.add('hidden');
}
$('startBtn').onclick=startGame;

const clock=new THREE.Clock();

function animate(){
requestAnimationFrame(animate);
const dt=Math.min(clock.getDelta(),.04);

if(running){
elapsed+=dt;
speed=Math.min(32,18+elapsed*.18);
score+=dt*speed*.6;

player.position.x+=(targetX-player.position.x)*Math.min(1,dt*12);
body.rotation.x=Math.sin(elapsed*14)*.08;

if(jumpTime>0){
jumpTime-=dt;
player.position.y=Math.sin((.75-jumpTime)/.75*Math.PI)*2.1;
}else player.position.y=0;

if(slideTime>0){
slideTime-=dt;player.scale.y=.45;player.position.y=-.3;
}else if(jumpTime<=0){
player.scale.y=1;player.position.y=0;
}

for(const o of sleepers){
o.position.z+=speed*dt;
if(o.position.z>8)o.position.z-=220;
}
for(const t of trees){
t.position.z+=speed*dt;
if(t.position.z>12)t.position.z=-110-Math.random()*25;
}

spawn-=dt;
if(spawn<=0){makeObstacle();spawn=Math.max(.75,1.45-elapsed*.008)}
coinSpawn-=dt;
if(coinSpawn<=0){makeCoin();coinSpawn=.65}

for(let i=obstacles.length-1;i>=0;i--){
const o=obstacles[i];o.position.z+=speed*dt;
if(o.position.z>10){scene.remove(o);obstacles.splice(i,1);continue}
const same=Math.abs(player.position.x-o.position.x)<.95;
const close=Math.abs(o.position.z-4)<1.15;
if(same&&close){
const safeJump=jumpTime>.2&&!o.userData.train;
const safeSlide=slideTime>.2&&!o.userData.train;
if(!safeJump&&!safeSlide){endGame();break}
}
}

for(let i=coins.length-1;i>=0;i--){
const c=coins[i];c.position.z+=speed*dt;c.rotation.y+=dt*5;
if(c.position.z>10){scene.remove(c);coins.splice(i,1);continue}
if(Math.abs(player.position.x-c.position.x)<.8&&
Math.abs(player.position.y+1-c.position.y)<1.5&&
Math.abs(c.position.z-4)<1.2){
coinCount++;scene.remove(c);coins.splice(i,1);
}
}
$('score').textContent=Math.floor(score);
$('coins').textContent=coinCount;
}
renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{
camera.aspect=innerWidth/innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(innerWidth,innerHeight);
});
animate();
