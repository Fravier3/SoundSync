import './style.css'
import {test} from './test'
import {pair} from './pair'
const $=id=>document.getElementById(id),a=new Audio(),b=new Audio(),md=navigator.mediaDevices
let tracks=[test()],idx=0,dual=false,remote=false,guest=false,solo=null,url,delay=Number(localStorage.ssLag)||0
const say=t=>$('msg').textContent=t
function log(t){$('log').textContent=(new Date().toLocaleTimeString()+' · '+t+'\n'+$('log').textContent).slice(0,850)}
function fail(e){log(e.name+' '+e.message);say('No se pudo completar la operación. '+e.name+' · Revisa las salidas y vuelve a tocar ▶.')}
for(let i=0;i<55;i++){const x=document.createElement('i');x.style.height=10+Math.abs(Math.sin(i*.21)*Math.cos(i*.52))*78+'%';x.style.animationDelay=-i*.13+'s';$('wave').append(x)}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function stop(){cancelStart();a.pause();b.pause();solo=null;render()}
function render(){let run=!a.paused||!b.paused;$('wave').classList.toggle('playing',run);$('play').textContent=run?'Ⅱ':'▶';$('play').ariaLabel=run?'Pausar':'Reproducir'}
function load(i,file=tracks[i]){
stop();idx=i;URL.revokeObjectURL(url);url=URL.createObjectURL(file);a.src=b.src=url
$('kind').textContent=guest?'RECEPTOR':i?'MI MÚSICA':'PRUEBA DE AUDIO';$('title').textContent=file.name;$('list').value=i
if(!guest)link.share(file)
}
function align(force=false){
if(dual&&!solo&&!a.paused&&!b.paused){let t=Math.max(0,a.currentTime-delay/1000);if(force||Math.abs(b.currentTime-t)>.1)b.currentTime=t}
}
function play(){cancelStart();
solo=null
const jobs=[a.play()]
if(dual){b.currentTime=Math.max(0,a.currentTime-delay/1000);jobs.push(b.play())}
Promise.all(jobs).then(()=>{render();link.sync();say(dual?'Comprueba que suenen ambas JBL. Si oyes eco, ajusta el desfase.':'Reproduciendo en la salida seleccionada.')}).catch(e=>{stop();fail(e)})
}
for(const x of [a,b]){
x.onplay=render;x.onpause=()=>{render();if(x===a&&!solo){b.pause();link.sync()}}
x.onerror=()=>say('El navegador no puede leer esta pista. Prueba con MP3, M4A o WAV.')
x.ontimeupdate=()=>{if(x!==(solo||a))return;$('seek').value=x.currentTime;$('time').textContent=clock(x.currentTime);align()}
x.onloadedmetadata=()=>{if(x===a){$('seek').max=a.duration;$('end').textContent=clock(a.duration)}}
x.onended=()=>{if(solo===x)stop();else if(x===a&&!guest&&idx&&idx<tracks.length-1){load(idx+1);if(!remote)play()}}
}
$('seek').oninput=e=>{(solo||a).currentTime=+e.target.value;align(true);link.sync()}
$('play').onclick=()=>a.paused&&b.paused?play():stop()
$('load').onclick=()=>$('files').click()
$('files').onchange=e=>{if(!e.target.files.length)return;tracks=[tracks[0],...e.target.files];$('list').replaceChildren(...tracks.map((x,i)=>new Option(x.name,i)));$('list').hidden=false;load(1);say('Toca ▶ para escuchar tu música.');e.target.value=''}
$('list').onchange=e=>load(+e.target.value)
for(let [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{if(tracks.length===1){a.currentTime=b.currentTime=0;return}let run=!a.paused;load((idx+step+tracks.length)%tracks.length);if(run&&!remote)play()}
function lag(){delay=+$('delay').value;localStorage.ssLag=delay;$('ms').textContent=delay+' ms';align(true);link.sync()}
$('delay').oninput=lag;$('reset').onclick=()=>{$('delay').value=0;lag()}
$('diag').textContent='Selección de salida '+(a.setSinkId?'disponible':'no disponible')+' · Lista de dispositivos '+(md?.enumerateDevices?'disponible':'no disponible')
function clear(){stop();dual=false;$('routes').hidden=$('tune').hidden=true;$('status').textContent='Salida del sistema';for(const x of [a,b])if(x.sinkId)x.setSinkId('').catch(fail)}
async function scan(){
clear()
try{
const out=(await md.enumerateDevices()).filter(x=>x.kind==='audiooutput'&&x.deviceId&&!['default','communications'].includes(x.deviceId))
log(out.length+' salidas individuales')
$('info').textContent=(!a.setSinkId?'Este navegador no permite elegir la salida.':out.length<2?'El navegador ofrece menos de dos salidas individuales. Prueba Dos dispositivos.':'Elige una salida distinta para cada bocina y pruébalas de una en una.')
if(!a.setSinkId||out.length<2)return
const r=$('routes');r.replaceChildren();r.hidden=false
const selectors=[a,b].map((x,i)=>{
let row=document.createElement('div'),s=document.createElement('select'),p=document.createElement('button')
row.className='line';s.ariaLabel='Salida '+(i+1);out.forEach((d,j)=>s.add(new Option(d.label||'Salida '+(j+1),d.deviceId)));s.selectedIndex=i;p.textContent='Probar '+(i+1)
s.onchange=()=>{stop();dual=false;$('status').textContent='Pendiente de aplicar';$('tune').hidden=true}
p.onclick=async()=>{stop();try{await x.setSinkId(s.value);solo=x;x.currentTime=0;await x.play();say('Escucha cuál suena. Toca pausa para terminar la prueba.')}catch(e){fail(e)}}
row.append(s,p);r.append(row)
let v=document.createElement('input');v.type='range';v.value=80;v.ariaLabel='Volumen '+(i+1);v.oninput=()=>{x.volume=v.value/100;if(Math.abs(x.volume-v.value/100)>.01)say('Usa los botones físicos de la bocina para cambiar el volumen.')};v.oninput();r.append(v)
return s})
let go=document.createElement('button');go.className='primary';go.textContent='Usar ambas salidas';r.append(go)
go.onclick=async()=>{stop();dual=false;const [u,v]=selectors.map(s=>s.value);if(u===v)return say('Selecciona dos salidas diferentes.')
try{await Promise.all([a.setSinkId(u),b.setSinkId(v)]);if(a.sinkId!==u||b.sinkId!==v)throw Error('Rutas no confirmadas');dual=true;$('status').textContent='Dos salidas elegidas';$('tune').hidden=false;play()}catch(e){clear();fail(e)}}
}catch(e){fail(e);$('info').textContent='No se pudo consultar las salidas. Prueba Dos dispositivos.'}}
$('scan').onclick=scan
$('permission').onclick=async()=>{try{(await md.getUserMedia({audio:true})).getTracks().forEach(t=>t.stop())}catch(e){log(e.name)}scan()}
md?.addEventListener('devicechange',()=>{if(!remote&&!$('routes').hidden){clear();$('info').textContent='Cambiaron los dispositivos. Busca las salidas otra vez.'}})
for(let id of ['one','two'])$(id).onclick=()=>{if(remote===(id==='two'))return;link.close();clear();remote=id==='two';$('local').hidden=remote;$('remote').hidden=!remote;$('one').classList.toggle('on',!remote);$('two').classList.toggle('on',remote);$('info').textContent='';say(remote?'Usa una bocina por dispositivo.':'Busca las salidas disponibles.')}
let timerId,when=0;function cancelStart(){clearTimeout(timerId);when=0;$('count').textContent="";$('timed').textContent="Programar inicio"}
const link=pair($,a,()=>tracks[idx],()=>delay,(f)=>load(0,f),g=>{guest=g;for(let id of ['play','seek','load','prev','next','list'])$(id).disabled=g;if(!g)load(0);else say('Controla la música desde el celular principal.')},log)
load(0);$('delay').value=delay;lag()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{
function update(){if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})}
document.addEventListener('visibilitychange',update);window.addEventListener('online',update)
}).catch(fail)
$('timed').onclick=async()=>{
if(when){cancelStart();return}
if($('host').disabled)return say('Sal de la sala antes de programar el inicio.')
stop()
const target=when=(Math.floor((Date.now()+2500)/15000)+1)*15000
try{
await a.play();a.pause();a.currentTime=0
if(target!==when)return
$('timed').textContent='Cancelar inicio'
$('count').textContent='Inicio a las '+new Date(target).toLocaleTimeString()
timerId=setTimeout(()=>{if(target===when)play()},Math.max(0,target-Date.now()))
}catch(e){cancelStart();fail(e)}
}
for(const [id,n] of [['minus',-.02],['plus',.02]])$(id).onclick=()=>{a.currentTime=Math.max(0,a.currentTime+n)}
for(const id of ['host','join'])$(id).addEventListener('click',cancelStart,true)
