// Kaynak: EzanVakti (üçüncü taraf, Diyanet verisini yayınlar, giriş gerekmez). Uç noktalar canlıda doğrulanmalı.
const CFG={base:'https://ezanvakti.emushaf.net',iller:'/sehirler/2',ilceler:id=>'/ilceler/'+id,aylik:id=>'/vakitler/'+id,
 alan:{imsak:'Imsak',gunes:'Gunes',ogle:'Ogle',ikindi:'Ikindi',aksam:'Aksam',yatsi:'Yatsi',tarih:'MiladiTarihKisa'}};
const ISIM={imsak:'İmsak',gunes:'Güneş',ogle:'Öğle',ikindi:'İkindi',aksam:'Akşam',yatsi:'Yatsı'};
const $=i=>document.getElementById(i),P=n=>String(n).padStart(2,'0');
const LN=window.Capacitor&&Capacitor.Plugins.LocalNotifications;
const DB={async init(){const s=window.Capacitor&&Capacitor.Plugins.CapacitorSQLite;if(!s){this.ls=1;return}this.s=s;
 await s.createConnection({database:'vakit',version:1,encrypted:false,mode:'no-encryption'});await s.open({database:'vakit'});
 await s.execute({database:'vakit',statements:'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT);'})},
 async set(k,v){if(this.ls)return localStorage.setItem(k,JSON.stringify(v));await this.s.run({database:'vakit',statement:'INSERT OR REPLACE INTO kv VALUES(?,?)',values:[k,JSON.stringify(v)]})},
 async get(k,d){let r;if(this.ls)r=localStorage.getItem(k);else{const q=await this.s.query({database:'vakit',statement:'SELECT v FROM kv WHERE k=?',values:[k]});r=q.values&&q.values[0]&&q.values[0].v}return r?JSON.parse(r):d}};
let S={mv:[],mvSil:[],kus:{},manevi:{dua:[],hadis:[],nur:[]},ilce:null,veri:{},son:null,ay:new Date(),ayar:{kd:45,fs:20,koyu:false,n:{vakit:true,istiva:true,kusluk:true,bitis:true}}},V=null,H=null;
const iso=d=>d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate());
const gun=k=>S.veri.gunler&&S.veri.gunler[k];
const hms=s=>{s=Math.max(0,s);return P(Math.floor(s/3600))+':'+P(Math.floor(s%3600/60))+':'+P(s%60)};
const dur=(a,b)=>{let d=Engine.toMin(b)-Engine.toMin(a);if(d<0)d+=1440;return Engine.sureYaz(d)};
function hicri(d){return new Intl.DateTimeFormat('tr-TR-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).formatToParts(d).filter(x=>x.type!=='era').map(x=>x.value).join('').trim()+' H'}
async function http(p){const r=await fetch(CFG.base+p);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function liste(p){const j=await http(p);return Array.isArray(j)?j:(j.data||[])}
function norm(x){const f=CFG.alan,t=x[f.tarih].split('.'),o={};for(const k of Object.keys(ISIM))o[k]=x[f[k]].slice(0,5);
 if(!Object.values(o).every(v=>/^\d\d:\d\d$/.test(v)))throw new Error('Eksik vakit');return [t[2]+'-'+t[1]+'-'+t[0],o]}
async function indir(c){const d=$('durum');try{d.textContent='İndiriliyor…';if(!c||!c.id)throw new Error('Önce il ve ilçe seçin');
 const ham=await liste(CFG.aylik(c.id)),yeni={};ham.forEach(x=>{const [k,v]=norm(x);yeni[k]=v});
 if(!Object.keys(yeni).length)throw new Error('Boş yanıt; eski veri korundu');
 S.ilce=c;if(S.veri.id!==c.id)S.veri={id:c.id,gunler:{}};Object.assign(S.veri.gunler,yeni);S.son=new Date().toISOString();
 await DB.set('ilce',S.ilce);await DB.set('veri',S.veri);await DB.set('son',S.son);d.textContent='Tamam: '+Object.keys(yeni).length+' gün kaydedildi';ciz();planla()}
 catch(e){d.textContent='Hata: '+e.message+' (kayıtlı veriler korundu)'}}
async function illeriYukle(){try{const l=await liste(CFG.iller);$('il').innerHTML=l.map(i=>`<option value="${i.SehirID}">${i.SehirAdi}</option>`).join('');
 if(S.ilce)$('il').value=S.ilce.ilId;await ilceYukle();if(S.ilce)$('ilce').value=S.ilce.id;pkGuncelle()}catch(e){$('durum').textContent='Liste alınamadı (internet gerekli)'}}
async function ilceYukle(){const l=await liste(CFG.ilceler($('il').value));$('ilce').innerHTML=l.map(i=>`<option value="${i.IlceID}">${i.IlceAdi}</option>`).join('');pkGuncelle()}
function ciz(){const n=new Date();V=gun(iso(n));H=V?Engine.hesapla(V,S.ayar.kd):null;
 $('yer').textContent=S.ilce?'📍 '+S.ilce.il+' / '+S.ilce.ad:'Ayarlardan konum seçin';$('secili').textContent=S.ilce?'Seçili: '+S.ilce.il+' / '+S.ilce.ad:'Henüz konum seçilmedi';
 $('tar').textContent=n.toLocaleDateString('tr-TR',{dateStyle:'full'})+' • '+hicri(n);
 $('sonG').textContent='Son güncelleme: '+(S.son?new Date(S.son).toLocaleString('tr-TR'):'—');
 const ks=Object.keys(S.veri.gunler||{}).sort(),son=ks[ks.length-1];let u='';
 if(!V)u='Bugüne ait kayıtlı veri yok. İnternetle Ayarlar’dan vakitleri indirin.';
 else if(son){const k=Math.ceil((new Date(son+'T23:59:59')-n)/864e5);if(k<=3)u=k<=0?'Veri bugün bitiyor. Yenileyin.':'Veri '+k+' gün sonra bitiyor. İnternet açıkken yenileyin.'}
 $('uyari').innerHTML=u?`<div class="uy">⚠️ ${u}</div>`:'';maneviCiz();kusCiz();if(!V)return;
 const nm=n.getHours()*60+n.getMinutes(),sira=Object.keys(ISIM).find(a=>Engine.toMin(V[a])>nm);
 $('vakitler').innerHTML=Object.keys(ISIM).map(a=>`<div class="c ${a===sira?'sira':''}">${ISIM[a]}<b>${V[a]}</b></div>`).join('');
 const t=H.kerahatSure+(H.istivaDk-H.kuslukBasDk),w=x=>(x/t*100)+'%';
 const seg=[[H.istivaDk-H.kuslukBasDk,'ks','Kuşluk'],[H.kerahatSure,'kr','Kerahat '+Engine.sureYaz(H.kerahatSure)]];
 $('bar').innerHTML=seg.map(x=>`<div class="${x[1]}" style="width:${w(x[0])}">${x[2]}</div>`).join('')+'<div id="mk"></div>';
 $('kChips').innerHTML=`<span>Kuşluk ${H.kuslukBas}</span><span>İstiva ${H.istiva}</span><span>Öğle ${V.ogle}</span>`;maneviCiz()}
function tick(){const n=new Date();if(!V)return;
 const ns=n.getHours()*3600+n.getMinutes()*60+n.getSeconds(),M=a=>Engine.toMin(V[a])*60,ks=Object.keys(ISIM),i=ks.findIndex(a=>M(a)>ns);let nx,pv,ad;
 if(i<0){const tm=gun(iso(new Date(n.getTime()+864e5)));ad='İmsak';nx=tm?Engine.toMin(tm.imsak)*60+86400:null;pv=M('yatsi')}else{ad=ISIM[ks[i]];nx=M(ks[i]);pv=i?M(ks[i-1]):M('yatsi')-86400}
 if(nx){$('hAd').textContent=ad+' vaktine kalan';$('hSure').textContent=hms(nx-ns);$('hSaat').textContent=ad+' • '+Engine.fmt(nx/60);$('rg').style.strokeDashoffset=327*(1-Math.min(1,Math.max(0,(ns-pv)/(nx-pv))))}
 else{$('hAd').textContent='Yarının vakitleri';$('hSure').textContent='veri yok'}
 const a=H.kuslukBasDk*60,b=H.istivaDk*60,c=M('ogle'),kp=$('kp');let st,d,s,e;
 if(ns<a){st='bek';d='Kuşluk bekleniyor';s=a-ns;e='kuşluk vaktine kalan'}
 else if(ns<b){st='kus';d='Kuşluk vakti';s=b-ns;e='kerahata (istiva) kalan'}
 else if(ns<c){st='ker';d='Kerahat vakti • namaz kılınmaz';s=c-ns;e='kerahat bitişine kalan'}
 else{st='bit';d='Bugünün kuşluğu bitti';s=0;e='yarın tekrar görüşmek üzere'}
 kp.dataset.st=st;$('kDurum').textContent=d;$('kSayac').textContent=st==='bit'?'—':hms(s);$('kEtiket').textContent=e;
 const mk=$('mk');if(mk){const r=(ns-a)/(c-a);mk.style.display=(r<0||r>1)?'none':'block';mk.style.left=Math.min(98,Math.max(0,r*100))+'%'}}
function takvim(){const y=S.ay.getFullYear(),m=S.ay.getMonth(),bu=iso(new Date());$('ay').textContent=S.ay.toLocaleDateString('tr-TR',{month:'long',year:'numeric'});
 let h='<tr><th>Gün<th>İmsak<th>Güneş<th>Öğle<th>İkindi<th>Akşam<th>Yatsı<th>İstiva<th>Kerahat</tr>';
 for(let d=1;d<=new Date(y,m+1,0).getDate();d++){const k=y+'-'+P(m+1)+'-'+P(d),v=gun(k);
  if(!v){h+=`<tr><td>${d}${S.kus[k]?' ✓':''}<td colspan=8 style="color:var(--mu)">veri yok</tr>`;continue}const r=Engine.hesapla(v,S.ayar.kd);
  h+=`<tr onclick="detay('${k}')" ${k===bu?'class="sec"':''}><td>${d}${S.kus[k]?' ✓':''}<td>${v.imsak}<td>${v.gunes}<td>${v.ogle}<td>${v.ikindi}<td>${v.aksam}<td>${v.yatsi}<td>${r.istiva}<td>${r.kerahatSure} dk</tr>`}$('tb').innerHTML=h}
window.detay=k=>{const v=gun(k),r=Engine.hesapla(v,S.ayar.kd),nx=gun(iso(new Date(new Date(k).getTime()+864e5)));
 const L=[['İmsak → Güneş',v.imsak,v.gunes],['Güneş → Öğle',v.gunes,v.ogle],['Öğle → İkindi',v.ogle,v.ikindi],['İkindi → Akşam',v.ikindi,v.aksam],['Akşam → Yatsı',v.aksam,v.yatsi],['Yatsı → İmsak',v.yatsi,nx?nx.imsak:v.imsak]];
 $('gun').innerHTML='<b>'+new Date(k).toLocaleDateString('tr-TR',{dateStyle:'full'})+'</b>'+L.map(x=>`<div class="row"><div>${x[0]}<small>${x[1]} – ${x[2]}</small></div><b>${dur(x[1],x[2])}</b></div>`).join('')+
 `<div class="row"><div>Kuşluk<small>${r.kuslukBas} – ${r.kuslukBit}</small></div><b>${Engine.sureYaz(r.istivaDk-r.kuslukBasDk)}</b></div><div class="row"><div>Kerahat (istiva ${r.istiva})<small>${r.istiva} – ${r.kerahatBitis}</small></div><b>${Engine.sureYaz(r.kerahatSure)}</b></div>`};
const MT={dua:'Dua',hadis:'Hadis',nur:'Risale-i Nur'};let MI={tur:'dua'};
const mListe=t=>S.mv.filter(x=>x.tur===t);
function maneviCiz(){const L=mListe(MI.tur);document.querySelectorAll('#mSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===MI.tur));
 if(!L.length){$('mMetin').textContent='Henüz içerik yok. Ayarlar’dan ekleyebilirsiniz.';$('mKaynak').textContent='';return}
 const d=new Date(),x=L[Math.floor((d-new Date(d.getFullYear(),0,0))/864e5)%L.length];$('mMetin').textContent=x.t;$('mKaynak').textContent=x.k?'— '+x.k:''}
function kusCiz(){const k=iso(new Date()),y=!!S.kus[k],d0=Date.now(),b=$('kKil');b.textContent=y?'✓ Bugün kılındı (geri almak için dokunun)':'Bugün kuşluk namazını kıldım';b.classList.toggle('yap',y);
 let w=0,a=0,i=y?0:1;for(let q=0;q<7;q++)if(S.kus[iso(new Date(d0-q*864e5))])w++;while(S.kus[iso(new Date(d0-i*864e5))]){a++;i++}
 $('kIst').innerHTML='<span>Art arda '+a+' gün</span><span>Son 7 günde '+w+' gün</span>'}
async function planla(sessiz){const dm=$('bilDurum'),say=m=>{if(!sessiz)dm.textContent=m};
 if(!LN){say('Bildirim eklentisi bulunamadı (yalnızca kurulu uygulamada çalışır).');return}
 if(!S.veri.gunler||!Object.keys(S.veri.gunler).length){say('Önce vakitleri indirin.');return}
 try{const p=await LN.requestPermissions();if(p.display!=='granted'){say('Bildirim izni verilmemiş. Telefon ayarlarından açın.');return}
  try{await LN.createChannel({id:'vakit',name:'Namaz vakitleri',importance:4,visibility:1,vibration:true})}catch(e){}
  const q=await LN.getPending();if(q.notifications.length)await LN.cancel(q);
  const n=S.ayar.n,L=[];let id=1;const now=Date.now();
  for(let i=0;i<7;i++){const dt=new Date();dt.setDate(dt.getDate()+i);const v=gun(iso(dt));if(!v)continue;const r=Engine.hesapla(v,S.ayar.kd);
   const ekle=(dk,t,b)=>{const at=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),0,dk);if(at>now)L.push({id:id++,title:t,body:b,channelId:'vakit',schedule:{at,allowWhileIdle:true}})};
   Object.keys(ISIM).forEach(a=>{if(n.v[a])ekle(Engine.toMin(v[a]),ISIM[a]+' vakti girdi',v[a])});
   if(n.istiva)ekle(r.istivaDk-10,'İstiva yaklaşıyor','10 dk sonra kerahat başlıyor ('+r.istiva+')');
   if(n.kusluk)ekle(r.kuslukBasDk,'Kuşluk vakti başladı',r.kuslukBas+'–'+r.kuslukBit);
   if(n.bitis)ekle(Engine.toMin(v.ogle),'Kerahat bitti','Öğle vakti girdi')}
  if(L.length)await LN.schedule({notifications:L.slice(0,60)});
  say(L.length?'Planlandı: '+Math.min(L.length,60)+' bildirim':'Planlanacak bildirim yok (bugünün vakitleri geçmiş olabilir).');
  try{const x=await LN.checkExactNotificationSetting();if(x.exact_alarm==='denied'&&!sessiz){say('Planlandı ama “Alarmlar ve hatırlatıcılar” izni kapalı. Açılan ekranda izin verin.');await LN.changeExactNotificationSetting()}}catch(e){}
 }catch(e){say('Hata: '+(e.message||e))}}
function uygula(){const a=S.ayar;document.documentElement.style.setProperty('--fs',a.fs+'px');document.body.classList.toggle('koyu',a.koyu);$('kdV').textContent=a.kd;
 document.querySelectorAll('#sFs button').forEach(b=>b.classList.toggle('on',+b.dataset.v===a.fs));document.querySelectorAll('#sTema button').forEach(b=>b.classList.toggle('on',(+b.dataset.v===1)===a.koyu));
 [['nIstiva','istiva'],['nKusluk','kusluk'],['nBitis','bitis']].forEach(x=>$(x[0]).checked=!!a.n[x[1]]);rafCiz()}
const kaydet=()=>{DB.set('ayar',S.ayar);uygula();ciz()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button,section').forEach(e=>e.classList.remove('on'));b.classList.add('on');$(b.dataset.s).classList.add('on');scrollTo(0,0);
 if(b.dataset.s==='takvim'){S.ay=new Date();takvim();if(V)detay(iso(new Date()))}});
$('onc').onclick=()=>{S.ay.setMonth(S.ay.getMonth()-1);takvim()};$('snr').onclick=()=>{S.ay.setMonth(S.ay.getMonth()+1);takvim()};
$('il').onchange=()=>ilceYukle().catch(()=>{});
$('indir').onclick=()=>{const i=$('ilce');indir(i.value?{id:i.value,ad:i.selectedOptions[0].text,il:$('il').selectedOptions[0].text,ilId:$('il').value}:S.ilce)};
$('bil').onclick=async()=>{await planla();$('bilDurum').textContent='Bildirimler yeniden planlandı'};
[['nIstiva','istiva'],['nKusluk','kusluk'],['nBitis','bitis']].forEach(x=>$(x[0]).onchange=e=>{S.ayar.n[x[1]]=e.target.checked;kaydet();planla()});
document.querySelectorAll('#sFs button').forEach(b=>b.onclick=()=>{S.ayar.fs=+b.dataset.v;kaydet()});
document.querySelectorAll('#sTema button').forEach(b=>b.onclick=()=>{S.ayar.koyu=b.dataset.v==='1';kaydet()});
$('kdE').onclick=()=>{S.ayar.kd=Math.max(0,S.ayar.kd-5);kaydet();planla()};$('kdA').onclick=()=>{S.ayar.kd=Math.min(90,S.ayar.kd+5);kaydet();planla()};
document.querySelectorAll('#mSeg button').forEach(b=>b.onclick=()=>{MI.tur=b.dataset.v;maneviCiz()});
$('kKil').onclick=()=>{const k=iso(new Date());if(S.kus[k])delete S.kus[k];else S.kus[k]=true;DB.set('kus',S.kus);kusCiz()};

function ayarGoc(){const n=S.ayar.n=S.ayar.n||{},hep=n.vakit!==false;n.v=Object.assign({imsak:hep,gunes:hep,ogle:hep,ikindi:hep,aksam:hep,yatsi:hep},n.v||{});['istiva','kusluk','bitis'].forEach(k=>{if(n[k]===undefined)n[k]=true})}
function rafCiz(){const sh=$('vShelf'),n=S.ayar.n;sh.textContent='';Object.keys(ISIM).forEach(k=>{const r=document.createElement('div');r.className='row';
 r.innerHTML='<div>'+ISIM[k]+'</div><label class="sw"><input type="checkbox"><i></i></label>';const c=r.querySelector('input');c.checked=!!n.v[k];c.onchange=()=>{n.v[k]=c.checked;kaydet();planla()};sh.append(r)});
 const on=Object.values(n.v).filter(Boolean).length;$('vOzet').textContent=on===6?'Altı vaktin tamamı açık':on?on+' vakit açık':'Kapalı'}
let SH=null;
function pick(id,baslik){const s=$(id);if(!s.options.length){$('durum').textContent='Liste için internet gerekli';return}SH=s;$('shT').textContent=baslik;$('shQ').value='';shCiz();$('sh').hidden=false;const o=$('shL').querySelector('.on');if(o)o.scrollIntoView({block:'center'})}
function shCiz(){const q=$('shQ').value.toLocaleLowerCase('tr'),L=$('shL');L.textContent='';[...SH.options].filter(o=>o.text.toLocaleLowerCase('tr').includes(q)).forEach(o=>{const b=document.createElement('button');b.className='opt'+(o.value===SH.value?' on':'');b.textContent=o.text;
 b.onclick=()=>{SH.value=o.value;SH.dispatchEvent(new Event('change'));$('sh').hidden=true;pkGuncelle()};L.append(b)})}
function pkGuncelle(){const a=$('il').selectedOptions[0],b=$('ilce').selectedOptions[0];$('ilTx').textContent=a?a.text:(S.ilce?S.ilce.il:'Seçin');$('ilceTx').textContent=b?b.text:(S.ilce?S.ilce.ad:'Seçin')}
async function maneviYukle(){let L=await DB.get('manevi2',null);const sil=await DB.get('mseed_sil',[]);
 if(!L){L=[];const es=await DB.get('manevi',{});['dua','hadis','nur'].forEach(t=>(es[t]||[]).forEach((x,j)=>L.push({id:'u'+Date.now()+t+j,tur:t,t:x.t,k:x.k||''})))}
 const var_=new Set(L.map(x=>x.id));['dua','hadis','nur'].forEach(t=>((window.ICERIK&&ICERIK[t])||[]).forEach((x,j)=>{const id='s'+t+j;if(!var_.has(id)&&!sil.includes(id))L.push({id,tur:t,t:x.t,k:x.k||''})}));
 S.mv=L;S.mvSil=sil;DB.set('manevi2',L)}
let MF={q:'',tur:'hepsi',duz:null};
function mvAc(){$('mOv').hidden=false;document.body.style.overflow='hidden';mvCiz()}
function mvKapat(){$('mOv').hidden=true;document.body.style.overflow=''}
function mvCiz(){const q=MF.q.toLocaleLowerCase('tr'),bx=$('mvL');bx.textContent='';
 const L=S.mv.filter(x=>(MF.tur==='hepsi'||x.tur===MF.tur)&&(x.t+' '+x.k).toLocaleLowerCase('tr').includes(q));$('mvSay').textContent=L.length+' kayıt';
 L.forEach(x=>{const b=document.createElement('button');b.className='mi';const sm=document.createElement('small'),p=document.createElement('span');sm.textContent=MT[x.tur]+(x.k?' • '+x.k:'');p.textContent=x.t.length>140?x.t.slice(0,140)+'…':x.t;b.append(sm,p);b.onclick=()=>mvForm(x);bx.append(b)});
 if(!L.length)bx.textContent='Kayıt bulunamadı.'}
function mvForm(x){MF.duz=x||null;$('mfT').value=x?x.tur:(MF.tur==='hepsi'?'dua':MF.tur);$('mfM').value=x?x.t:'';$('mfK').value=x?x.k:'';$('mfSil').hidden=!x;$('mfBas').textContent=x?'Kaydı düzenle':'Yeni kayıt';$('mFm').hidden=false}
$('ilBtn').onclick=()=>pick('il','İl seçin');$('ilceBtn').onclick=()=>pick('ilce','İlçe seçin');$('shQ').oninput=shCiz;$('sh').onclick=e=>{if(e.target===$('sh'))$('sh').hidden=true};
$('vRow').onclick=()=>{const k=$('vShelf');k.hidden=!k.hidden;$('vChev').classList.toggle('up',!k.hidden)};
$('bTest').onclick=async()=>{const dm=$('bilDurum');if(!LN){dm.textContent='Bildirim eklentisi bulunamadı.';return}
 try{const p=await LN.requestPermissions();if(p.display!=='granted'){dm.textContent='Bildirim izni verilmemiş.';return}
  try{await LN.createChannel({id:'vakit',name:'Namaz vakitleri',importance:4,visibility:1,vibration:true})}catch(e){}
  await LN.schedule({notifications:[{id:9999,title:'Test bildirimi',body:'Bildirimler çalışıyor ✓',channelId:'vakit',schedule:{at:new Date(Date.now()+5000),allowWhileIdle:true}}]});
  dm.textContent='5 saniye içinde bildirim gelmeli. Uygulamayı kapatabilirsiniz.'}catch(e){dm.textContent='Hata: '+(e.message||e)}};
$('mvAc').onclick=mvAc;$('mvGeri').onclick=mvKapat;$('mvYeni').onclick=()=>mvForm(null);$('mvQ').oninput=e=>{MF.q=e.target.value;mvCiz()};
document.querySelectorAll('#mvSeg button').forEach(b=>b.onclick=()=>{MF.tur=b.dataset.v;document.querySelectorAll('#mvSeg button').forEach(x=>x.classList.toggle('on',x===b));mvCiz()});
$('mfIp').onclick=()=>$('mFm').hidden=true;
$('mfKay').onclick=()=>{const t=$('mfM').value.trim();if(!t)return;const tur=$('mfT').value,k=$('mfK').value.trim();if(MF.duz)Object.assign(MF.duz,{tur,t,k});else S.mv.push({id:'u'+Date.now(),tur,t,k});
 DB.set('manevi2',S.mv);$('mFm').hidden=true;mvCiz();maneviCiz()};
$('mfSil').onclick=()=>{const x=MF.duz;if(!x||!confirm('Bu kayıt silinsin mi?'))return;S.mv=S.mv.filter(y=>y!==x);if(x.id[0]==='s'){S.mvSil.push(x.id);DB.set('mseed_sil',S.mvSil)}
 DB.set('manevi2',S.mv);$('mFm').hidden=true;mvCiz();maneviCiz()};
(async()=>{await DB.init();S.ilce=await DB.get('ilce',null);S.veri=await DB.get('veri',{});S.son=await DB.get('son',null);
 S.ayar=Object.assign(S.ayar,await DB.get('ayar',{}));ayarGoc();S.kus=await DB.get('kus',{});await maneviYukle();pkGuncelle();
 uygula();ciz();tick();setInterval(tick,1000);setInterval(ciz,30000);
 await illeriYukle();if(navigator.onLine&&S.ilce)indir(S.ilce);planla()})();
