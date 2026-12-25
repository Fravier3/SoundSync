import {Peer} from 'peerjs'
export function pair($,a,file,delay,load,role,log){
let peer,c,receiver=false,timer,version=0,ready=false,active=false,last,buffer=[],meta,offset=0,best=Infinity,timeout
const note=s=>$('room').textContent=s,limit=40*1024*1024
function close(){
let old=peer;peer=c=null;clearInterval(timer);clearTimeout(timeout);ready=active=false;buffer=[];last=meta=null;best=Infinity;offset=0;version++
$('host').disabled=$('join').disabled=false;$('leave').hidden=$('enable').hidden=$('tune').hidden=true
if(receiver){receiver=false;role(false)}
old?.destroy();note('')
}
function err(e){log(e);close();note('Sala desconectada. Comprueba internet y el código. También puedes usar Inicio por reloj.')}
function sync(){
if(!receiver&&ready&&c?.open)c.send({v:version,pos:a.currentTime,run:!a.paused,at:Date.now(),delay:delay()})
}
function follow(force){
if(!active||!last||!receiver)return
let t=Math.max(0,last.pos+(last.run?(Date.now()+offset-last.at-last.delay)/1000:0))
if(force||Math.abs(a.currentTime-t)>.09)a.currentTime=t
if(!last.run)a.pause()
else if(a.paused&&!a.ended)a.play().catch(()=>{active=false;$('enable').hidden=false;note('Toca Activar audio aquí.')})
}
async function share(f){
if(!c?.open||receiver)return
ready=false;let v=++version,conn=c
if(f.size>limit){conn.send({stop:true});return note('Elige una canción de hasta 40 MB.')}
note('Enviando pista…');conn.send({v,name:f.name,type:f.type,size:f.size})
for(let i=0;i<f.size;i+=12000){
while(conn.open&&v===version&&(conn.bufferSize>10||conn.dataChannel.bufferedAmount>256000))await new Promise(r=>setTimeout(r,20))
const bytes=await f.slice(i,i+12000).arrayBuffer()
if(v!==version||!conn.open)return
conn.send({v,bytes})
}
conn.send({v,done:true})
}
function connect(conn){
if(c){conn.close();return}clearTimeout(timeout);timeout=setTimeout(()=>err('Sin ruta entre equipos'),22000)
c=conn
conn.on('close',()=>{if(c===conn)err('Enlace cerrado')});conn.on('error',e=>{if(c===conn)err(e.type)})
conn.on('open',()=>{
if(c!==conn)return
clearTimeout(timeout);note('Enlazados. Esperando la pista…')
if(!receiver){$('tune').hidden=false;share(file());timer=setInterval(sync,650)}
else{const ping=()=>conn.send({ping:Date.now()});ping();timer=setInterval(ping,2000)}
})
conn.on('data',m=>{
if(c!==conn||!m)return
if(!receiver){
if(m.ping)conn.send({pong:m.ping,now:Date.now()})
if(m.ok===version){ready=true;note('Ambos listos. Controla la música aquí.');sync()}
if(m.loaded===version)note('Toca Activar audio aquí en el segundo equipo.')
return}
if(m.pong){let r=Date.now()-m.pong;if(r<best){best=r;offset=m.now+r/2-Date.now()}return}
if(m.stop){a.pause();active=false;note('Esperando una pista más pequeña.');return}
if(typeof m.name==='string'){
if(!(m.size>0&&m.size<=limit))return err('Tamaño no válido')
meta=m;version=m.v;buffer=[];active=false;last=null;a.pause();$('enable').hidden=true;note('Recibiendo pista…');return}
if(m.v!==version)return
if(m.bytes&&meta){if(buffer.length>=3500||m.bytes.byteLength>12000)return err('Datos no válidos');buffer.push(m.bytes)}
if(m.done&&meta){
let f=new File(buffer,meta.name,{type:meta.type});if(f.size!==meta.size)return err('Pista incompleta')
buffer=[];meta=null;load(f);$('enable').hidden=false;note('Pista recibida. Activa el audio.');conn.send({loaded:version})}
if(Number.isFinite(m.pos)){const force=!last||last.run!==m.run||last.delay!==m.delay;last=m;follow(force)}
})
}
$('enable').onclick=async()=>{try{await a.play();a.pause();a.currentTime=0;active=true;$('enable').hidden=true;note('Audio listo. Usa el celular principal.');c.send({ok:version});follow(true)}catch{note('No se pudo activar el audio. Intenta de nuevo.')}}
function start(join){
const id=join?$('code').value.trim().toUpperCase():Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
if(!/^[A-F0-9]{10}$/.test(id))return note('Escribe los 10 caracteres del código.')
receiver=join;if(join)role(true)
$('host').disabled=$('join').disabled=true;$('leave').hidden=false;note('Conectando…')
try{
let p=peer=new Peer(join?undefined:'ss-fr-'+id,{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}})
p.on('error',e=>{if(peer===p)err(e.type)})
timeout=setTimeout(()=>err('Tiempo agotado'),25000)
p.on('open',()=>{if(peer!==p)return
if(join)connect(p.connect('ss-fr-'+id,{reliable:true}))
else{clearTimeout(timeout);note('Código de sala · '+id)}})
p.on('connection',x=>{if(join||peer!==p)x.close();else connect(x)})
}catch(e){err(e.message)}
}
$('host').onclick=()=>start(false);$('join').onclick=()=>start(true);$('leave').onclick=close
return {close,sync,share}
}
