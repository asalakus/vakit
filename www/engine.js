// İstiva = |Y-X|/2 + X ; kesirli dakika AŞAĞI yuvarlanır (örnek: 11:49,5 -> 11:49)
(function(g){
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
const fmt=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function hesapla(d,kusluk=45){
  const x=toMin(d.imsak);let y=toMin(d.aksam);if(y<x)y+=1440;
  const ist=x+Math.floor((y-x)/2), ogle=toMin(d.ogle);
  const o=ogle<ist?ogle+1440:ogle, sure=o-ist, ks=toMin(d.gunes)+kusluk;
  return {istiva:fmt(ist),istivaDk:ist,kerahatBitis:fmt(ogle),kerahatSure:sure,
    kuslukBas:fmt(ks),kuslukBasDk:ks,kuslukBit:fmt(ist),girdi:{imsak:d.imsak,aksam:d.aksam,ogle:d.ogle,gunes:d.gunes}};
}
const sureYaz=m=>(m>=60?Math.floor(m/60)+' sa ':'')+(m%60)+' dk';
const api={toMin,fmt,hesapla,sureYaz};
if(typeof module!=='undefined')module.exports=api;else g.Engine=api;
})(this);
