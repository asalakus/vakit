// Kaynak: EzanVakti (üçüncü taraf, Diyanet verisini yayınlar, giriş gerekmez). Uç noktalar canlıda doğrulanmalı.
const CFG={base:'https://ezanvakti.emushaf.net',iller:'/sehirler/2',ilceler:id=>'/ilceler/'+id,aylik:id=>'/vakitler/'+id,
 alan:{imsak:'Imsak',gunes:'Gunes',ogle:'Ogle',ikindi:'Ikindi',aksam:'Aksam',yatsi:'Yatsi',tarih:'MiladiTarihKisa'}};
const ISIM={imsak:'İmsak',gunes:'Güneş',ogle:'Öğle',ikindi:'İkindi',aksam:'Akşam',yatsi:'Yatsı'};
const $=i=>document.getElementById(i);const P=n=>String(n).padStart(2,'0');
const LN=window.Capacitor&&Capacitor.Plugins.LocalNotifications;
// --- Depolama: SQLite (cihaz) ; tarayıcıda localStorage ---
const DB={async init(){const s=window.Capacitor&&Capacitor.Plugins.CapacitorSQLite;
 if(!s){this.ls=1;return}const {CapacitorSQLite:_}=window;this.s=s;
 await s.createConnection({database:'vakit',version:1,encrypted:false,mode:'no-encryption'});await s.open({database:'vakit'});
 await s.execute({database:'vakit',statements:'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT);'})},
 async set(k,v){if(this.ls)return localStorage.setItem(k,JSON.stringify(v));
  await this.s.run({database:'vakit',statement:'INSERT OR REPLACE INTO kv VALUES(?,?)',values:[k,JSON.stringify(v)]})},
 async get(k,d){let r;if(this.ls)r=localStorage.getItem(k);else{const q=await this.s.query({database:'vakit',statement:'SELECT v FROM kv WHERE k=?',values:[k]});r=q.values&&q.values[0]&&q.values[0].v}
  return r?JSON.parse(r):d}};
let S={ilce:null,veri:{},son:null,ay:new Date(),ayar:{kd:45,fs:20,koyu:false,n:{}}};
const iso=d=>d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate());
async function http(path,opt={}){const r=await fetch(CFG.base+path,opt);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function liste(yol){const j=await http(yol);return Array.isArray(j)?j:(j.data||[])}
function norm(x){const f=CFG.alan,t=x[f.tarih].split('.');const o={};for(const k of ['imsak','gunes','ogle','ikindi','aksam','yatsi'])o[k]=x[f[k]].slice(0,5);
 if(!Object.values(o).every(v=>/^\d\d:\d\d$/.test(v)))throw new Error('Eksik vakit');return [t[2]+'-'+t[1]+'-'+t[0],o]}
async function indir(){const d=$('durum');try{d.textContent='İndiriliyor…';const id=$('ilce').value;if(!id)throw new Error('İlçe seçin');
 const ham=await liste(CFG.aylik(id)),yeni={};ham.forEach(x=>{const [k,v]=norm(x);yeni[k]=v});
 if(!Object.keys(yeni).length)throw new Error('Boş yanıt; eski veri korundu');
 S.ilce={id,ad:$('ilce').selectedOptions[0].text,il:$('il').selectedOptions[0].text};
 if(S.veri.id!==id)S.veri={id,gunler:{}};Object.assign(S.veri.gunler,yeni);S.son=new Date().toISOString();
 await DB.set('ilce',S.ilce);await DB.set('veri',S.veri);await DB.set('son',S.son);d.textContent='Tamam: '+Object.keys(yeni).length+' gün kaydedildi';ciz();planla()}
 catch(e){d.textContent='Hata: '+e.message+' (kayıtlı veriler korundu)'}}
async function illeriYukle(){try{const l=await liste(CFG.iller);$('il').innerHTML=l.map(i=>`<option value="${i.SehirID}">${i.SehirAdi}</option>`).join('');ilceYukle()}catch(e){$('durum').textContent=e.message}}
async function ilceYukle(){const l=await liste(CFG.ilceler($('il').value));$('ilce').innerHTML=l.map(i=>`<option value="${i.IlceID}">${i.IlceAdi}</option>`).join('')}
const gun=k=>S.veri.gunler&&S.veri.gunler[k];
function ciz(){const n=new Date(),k=iso(n),v=gun(k);$('yer').textContent=S.ilce?S.ilce.il+' / '+S.ilce.ad:'Ayarlardan konum seçin';
 $('tar').textContent=n.toLocaleDateString('tr-TR',{dateStyle:'full'})+' • '+n.toLocaleDateString('tr-TR-u-ca-islamic-umalqura',{dateStyle:'long'});
 $('kaynak').innerHTML='Diyanet vakitleri; EzanVakti (üçüncü taraf) hizmetinden alındı, resmî Diyanet servisi değildir<br>Son güncelleme: '+(S.son?new Date(S.son).toLocaleString('tr-TR'):'—');
 const ks=Object.keys(S.veri.gunler||{}).sort(),son=ks[ks.length-1];let u='';
 if(!v)u='Bugüne ait kayıtlı veri yok. İnternetle Ayarlar > Verileri yenile.';else if(son){const kalan=(new Date(son)-n)/864e5;if(kalan<30)u='Veri '+son+' tarihinde bitiyor ('+Math.max(0,Math.ceil(kalan))+' gün). Yenileyin.'}
 $('uyari').innerHTML=u?`<div class="uy">${u}</div>`:'';if(!v)return;
 const nm=n.getHours()*60+n.getMinutes(),sira=Object.keys(ISIM).find(a=>Engine.toMin(v[a])>nm);
 $('vakitler').innerHTML=Object.keys(ISIM).map(a=>`<div class="c ${a===sira?'sira':''}">${ISIM[a]}<b>${v[a]}</b></div>`).join('');
 $('kalan').innerHTML=sira?`${ISIM[sira]} vaktine <b>${Engine.sureYaz(Engine.toMin(v[sira])-nm)}</b> kaldı`:'Bugünün vakitleri bitti';
 const h=Engine.hesapla(v,S.ayar.kd);
 $('ist').innerHTML=`İstiva: <b>${h.istiva}</b> • Kerahat: ${h.istiva}–${h.kerahatBitis} (${Engine.sureYaz(h.kerahatSure)})<br>Kuşluk: <b>${h.kuslukBas}–${h.kuslukBit}</b> • Öğleye ${Engine.sureYaz(Math.max(0,Engine.toMin(v.ogle)-nm))}`;
 const a=h.kuslukBasDk,b=h.istivaDk,c=b+h.kerahatSure,t=c-a+30;const w=x=>(x/t*100)+'%';
 const seg=[[w(b-a),'#2e8b57','Kuşluk '+h.kuslukBas+'–'+h.kuslukBit,'Kuşluk namazı için uygun aralık'],[w(h.kerahatSure),'#c4472b','Kerahat '+Engine.sureYaz(h.kerahatSure),'İstiva '+h.istiva+' → Öğle '+h.kerahatBitis],['30px','#c9a227','Öğle','Öğle: '+v.ogle]];
 $('bar').innerHTML=seg.map(s=>`<div style="width:${s[0]};background:${s[1]}" onclick="$('detay').textContent='${s[3]}'">${s[2]}</div>`).join('');
 $('detay').textContent='Hesap girdileri: İmsak '+v.imsak+', Akşam '+v.aksam+' (Diyanet). Kerahat başlangıcı = İstiva.'}
function takvim(){const y=S.ay.getFullYear(),m=S.ay.getMonth();$('ay').textContent=S.ay.toLocaleDateString('tr-TR',{month:'long',year:'numeric'});
 let h='<tr><th>Gün<th>İmsak<th>Öğle<th>İstiva<th>Kerahat</tr>';for(let d=1;d<=new Date(y,m+1,0).getDate();d++){const k=y+'-'+P(m+1)+'-'+P(d),v=gun(k);
  if(!v){h+=`<tr><td>${d}<td colspan=4>veri yok</tr>`;continue}const r=Engine.hesapla(v,S.ayar.kd);h+=`<tr onclick="detay('${k}')"><td>${d}<td>${v.imsak}<td>${v.ogle}<td>${r.istiva}<td>${r.kerahatSure} dk</tr>`}$('tb').innerHTML=h}
window.detay=k=>{const v=gun(k),r=Engine.hesapla(v,S.ayar.kd);$('gun').innerHTML=`<b>${k}</b><br>`+Object.keys(ISIM).map(a=>ISIM[a]+' '+v[a]).join(' • ')+`<br>İstiva ${r.istiva} (imsak ${v.imsak}, akşam ${v.aksam}) • Kuşluk ${r.kuslukBas}–${r.kuslukBit} • Kerahat ${r.istiva}–${r.kerahatBitis}`};
async function planla(){if(!LN||!S.veri.gunler)return;try{const p=await LN.requestPermission();if(p.display!=='granted')return;
 const q=await LN.getPending();if(q.notifications.length)await LN.cancel(q);const n=S.ayar.n,L=[];let id=1;const now=Date.now();
 for(let i=0;i<7;i++){const dt=new Date();dt.setDate(dt.getDate()+i);const v=gun(iso(dt));if(!v)continue;const r=Engine.hesapla(v,S.ayar.kd);
  const ekle=(dk,t,b)=>{const at=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),0,dk);if(at>now)L.push({id:id++,title:t,body:b,schedule:{at,allowWhileIdle:true}})};
  if(n.vakit!==false)Object.keys(ISIM).forEach(a=>ekle(Engine.toMin(v[a]),ISIM[a]+' vakti girdi',v[a]));
  if(n.istiva!==false)ekle(r.istivaDk-10,'İstiva yaklaşıyor','10 dk sonra kerahat başlıyor ('+r.istiva+')');
  if(n.kusluk!==false)ekle(r.kuslukBasDk,'Kuşluk vakti başladı',r.kuslukBas+'–'+r.kuslukBit);
  if(n.bitis!==false)ekle(Engine.toMin(v.ogle),'Kerahat bitti','Öğle vakti girdi')}
 L.length&&await LN.schedule({notifications:L.slice(0,60)})}catch(e){console.log(e)}}
function ayarKaydet(){S.ayar.kd=+$('kd').value||45;S.ayar.fs=+$('fs').value;S.ayar.koyu=$('koyu').checked;
 S.ayar.n={vakit:$('nVakit').checked,istiva:$('nIstiva').checked,kusluk:$('nKusluk').checked,bitis:$('nBitis').checked};
 document.documentElement.style.setProperty('--fs',S.ayar.fs+'px');document.body.classList.toggle('koyu',S.ayar.koyu);DB.set('ayar',S.ayar);ciz()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button,section').forEach(e=>e.classList.remove('on'));b.classList.add('on');$(b.dataset.s).classList.add('on');if(b.dataset.s==='takvim')takvim()});
$('onc').onclick=()=>{S.ay.setMonth(S.ay.getMonth()-1);takvim()};$('snr').onclick=()=>{S.ay.setMonth(S.ay.getMonth()+1);takvim()};
$('indir').onclick=indir;$('yenile').onclick=()=>{if(S.ilce){$('ilce').innerHTML=`<option value="${S.ilce.id}">${S.ilce.ad}</option>`;$('il').innerHTML=`<option>${S.ilce.il}</option>`;indir()}};
$('il').onchange=ilceYukle;$('bil').onclick=async()=>{ayarKaydet();await planla();$('durum').textContent='Bildirimler yeniden planlandı'};
$('ara').oninput=()=>{const q=$('ara').value.toLowerCase();[...$('il').options].forEach(o=>o.hidden=!o.text.toLowerCase().includes(q));const f=[...$('il').options].find(o=>!o.hidden);if(f){$('il').value=f.value;ilceYukle()}};
['kd','fs','koyu','nVakit','nIstiva','nKusluk','nBitis'].forEach(i=>$(i).onchange=ayarKaydet);
illeriYukle().catch(()=>{});
(async()=>{await DB.init();S.ilce=await DB.get('ilce',null);S.veri=await DB.get('veri',{});S.son=await DB.get('son',null);S.ayar=await DB.get('ayar',S.ayar);
 $('fs').value=S.ayar.fs;$('koyu').checked=S.ayar.koyu;$('kd').value=S.ayar.kd;ayarKaydet();
 setInterval(()=>{$('saat').textContent=new Date().toLocaleTimeString('tr-TR');},1000);setInterval(ciz,30000);
 if(navigator.onLine&&S.ilce)setTimeout(()=>{$('yenile').click()},2000);planla()})();
