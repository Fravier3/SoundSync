export function test(){
const n=12000,b=new ArrayBuffer(44+n*24),d=new DataView(b)
function str(o,s){[...s].forEach((x,i)=>d.setUint8(o+i,x.charCodeAt(0)))}
function u(o,v){d.setUint32(o,v,true)}
str(0,'RIFF');u(4,b.byteLength-8);str(8,'WAVEfmt ');u(16,16);u(20,65537);u(24,n);u(28,2*n);u(32,1048578);str(36,'data');u(40,b.byteLength-44)
for(let i=0;i<12*n;i++){let t=i%n/n;d.setInt16(44+i*2,5000*Math.sin(t*5200)*Math.exp(-45*t),true)}
return new File([b],'Pulsos de sincronización',{type:'audio/wav'})
}
