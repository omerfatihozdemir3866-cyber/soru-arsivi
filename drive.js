/* Google girişi ve Drive işlemleri. Sunucu yoktur: fotoğraflar tarayıcıdan doğrudan
   giriş yapan kişinin kendi Drive'ına gider. drive.file izni yalnızca bu uygulamanın
   oluşturduğu dosyaları kapsar. İstemci kimliği gizli değildir, yalnızca kayıtlı adreste çalışır. */
'use strict';
const Drive=(()=>{
const KIMLIK='58146955168-e3jccsdeeph3kj590kvi175i841njj1m.apps.googleusercontent.com';
const IZIN='https://www.googleapis.com/auth/drive.file';
const GIRIS='https://accounts.google.com/o/oauth2/v2/auth';
const API='https://www.googleapis.com/drive/v3/',YUKLE='https://www.googleapis.com/upload/drive/v3/files';
const ALAN='id,description,createdTime,appProperties';
const DONUS=new URL('.',location.href).href;
const kanal=new BroadcastChannel('soru-arsivi-giris');
const hata=(kod,ek)=>Object.assign(new Error(kod),{kod,ek});
const rastgele=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
const hesap=()=>localStorage.getItem('soru-hesap')||'';

function anahtar(pay=60000){
  try{const j=JSON.parse(sessionStorage.getItem('soru-oturum'));if(j&&j.son-pay>Date.now())return j.deger}catch(e){}
  return '';
}
function sakla(p){
  if(!(p.get('scope')||'').split(' ').includes(IZIN))throw hata('izin');
  sessionStorage.setItem('soru-oturum',JSON.stringify({deger:p.get('access_token'),son:Date.now()+1000*(Number(p.get('expires_in'))||3000)}));
}
function adres(durum,istem){
  const p=new URLSearchParams({client_id:KIMLIK,redirect_uri:DONUS,response_type:'token',scope:IZIN,state:durum});
  if(hesap())p.set('login_hint',hesap());
  if(istem)p.set('prompt',istem);
  return GIRIS+'?'+p;
}
/* Sayfanın kendisi Google'a gidip döner. Sessiz geçişte Google hiç ekran göstermez. */
let gidiyor=false;
function gir(sessiz){
  /* İkinci bir geçiş ilkinin güvenlik kodunu ezmesin. Geri tuşuyla dönülürse kilit açılır. */
  if(gidiyor)return;gidiyor=true;setTimeout(()=>gidiyor=false,8000);
  const d='s.'+rastgele();sessionStorage.setItem('soru-durum',d);
  const u=adres(d,sessiz?'none':hesap()?'':'select_account');
  if(sessiz)location.replace(u);else location.assign(u);
}
/* Kaydedilmemiş bir form açıkken sayfa değişmesin diye oturum küçük pencerede yenilenir. */
let yenilenen=null;
function pencerede(){
  if(yenilenen)return yenilenen;
  const d='p.'+rastgele();sessionStorage.setItem('soru-pencere',d);
  const w=window.open(adres(d,''),'_blank','popup,width=480,height=640');
  if(!w)return Promise.reject(hata('pencere'));
  return yenilenen=new Promise((ok,no)=>{
    const bitir=(f,x)=>{clearTimeout(z);kanal.removeEventListener('message',dinle);yenilenen=null;f(x)};
    const z=setTimeout(()=>bitir(no,hata('oturum')),90000);
    const dinle=e=>{
      const p=new URLSearchParams(String(e.data));if(p.get('state')!==d)return;
      kanal.postMessage('alindi='+d);
      try{if(!p.get('access_token'))throw hata('oturum');sakla(p);bitir(ok)}catch(x){bitir(no,x)}
    };
    kanal.addEventListener('message',dinle);
  });
}
/* Google'dan dönüş. 'hazir', 'cikis' (giriş ekranı), 'gidiyor' ya da 'pencere' döner. */
function basla(){
  const p=new URLSearchParams(location.hash.slice(1)),d=p.get('state')||'';
  if(d&&(p.has('access_token')||p.has('error'))){
    history.replaceState(null,'',location.pathname);
    if(d.startsWith('p.')){
      /* Asıl sayfa yanıt verirse pencere kapanır. Tarayıcı pencere yerine aynı sekmeyi kullandıysa giriş burada tamamlanır. */
      const z=setTimeout(()=>{if(d===sessionStorage.getItem('soru-pencere')&&p.has('access_token'))try{sakla(p)}catch(e){}location.replace(location.pathname)},1200);
      kanal.addEventListener('message',e=>{if(e.data==='alindi='+d){clearTimeout(z);window.close()}});
      kanal.postMessage(p.toString());return 'pencere';
    }
    const beklenen=sessionStorage.getItem('soru-durum');sessionStorage.removeItem('soru-durum');
    if(d!==beklenen)return anahtar()?'hazir':'cikis';
    if(p.has('error'))return 'cikis';
    try{sakla(p)}catch(e){return 'izin'}
    return 'hazir';
  }
  if(anahtar())return 'hazir';
  if(hesap()&&navigator.onLine){gir(true);return 'gidiyor'}
  return 'cikis';
}
const hazirla=()=>anahtar()?Promise.resolve():navigator.userActivation&&!navigator.userActivation.isActive?Promise.reject(hata('oturum')):pencerede();

async function iste(yol,o={}){
  await hazirla();
  const c=new AbortController(),z=setTimeout(()=>c.abort(),90000);
  try{
    const y=await fetch(yol.startsWith('https:')?yol:API+yol,{...o,signal:c.signal,headers:{...o.headers,Authorization:'Bearer '+anahtar(0)}});
    if(y.ok)return o.blob?await y.blob():await y.json();
    let n='';try{n=(await y.json()).error.errors[0].reason}catch(e){}
    if(y.status===401){sessionStorage.removeItem('soru-oturum');throw hata('oturum')}
    throw hata(n==='storageQuotaExceeded'?'dolu':y.status===404?'yok':'sunucu',y.status+' '+n);
  }finally{clearTimeout(z)}
}
const sorgu=o=>'files?'+new URLSearchParams(o);
const json=(yontem,b)=>({method:yontem,headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});

let klasorId=null;
function klasor(){
  return klasorId||(klasorId=(async()=>{
    const y=await iste(sorgu({q:"mimeType='application/vnd.google-apps.folder' and trashed=false and appProperties has { key='tur' and value='arsiv' }",orderBy:'createdTime',fields:'files(id)',pageSize:1}));
    if(y.files.length)return y.files[0].id;
    return (await iste('files?fields=id',json('POST',{name:'Soru Arşivim',mimeType:'application/vnd.google-apps.folder',appProperties:{tur:'arsiv'}}))).id;
  })().catch(e=>{klasorId=null;throw e}));
}
function duzelt(b){
  const y=(x,n)=>String(x==null?'':x).replace(/\s+/g,' ').trim().slice(0,n);
  return {ders:y(b.ders,40),konu:y(b.konu,120),kaynak:y(b.kaynak,80),not:y(b.not,500),durum:b.durum==='bos'?'bos':'yanlis',cozuldu:b.cozuldu===true,en:Number(b.en)||0,boy:Number(b.boy)||0};
}
function kayit(f){let b={};try{b=JSON.parse(f.description||'{}')||{}}catch(e){}return {...duzelt(b),id:f.id,tarih:f.createdTime}}
const dosyaAdi=b=>[b.ders,b.konu,b.kaynak].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]/g,' ').slice(0,150)+'.jpg';

const islemler={
  async listele(){
    const [k,ben]=await Promise.all([klasor(),iste('about?fields=user(emailAddress)')]);
    localStorage.setItem('soru-hesap',ben.user.emailAddress);
    const kayitlar=[];let s='';
    do{
      const y=await iste(sorgu({q:"trashed=false and appProperties has { key='tur' and value='soru' }",pageSize:1000,fields:'nextPageToken,files('+ALAN+')',...(s&&{pageToken:s})}));
      kayitlar.push(...y.files.map(kayit));s=y.nextPageToken;
    }while(s);
    return {eposta:ben.user.emailAddress,klasor:'https://drive.google.com/drive/folders/'+k,kayitlar};
  },
  /* Bağlantı koptuktan sonraki denemede aynı soru ikinci kez yazılmaz. */
  async ekle(bilgi,foto,no,tekrar){
    const b=duzelt(bilgi),k=await klasor();
    if(tekrar){const v=await iste(sorgu({q:"trashed=false and appProperties has { key='anahtar' and value='"+no+"' }",fields:'files('+ALAN+')'}));if(v.files.length)return kayit(v.files[0])}
    const s=atob(foto.split(',')[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
    const sinir='soru'+rastgele(),ust={name:dosyaAdi(b),parents:[k],description:JSON.stringify(b),appProperties:{tur:'soru',anahtar:no}};
    const govde=new Blob(['--'+sinir+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(ust)+'\r\n--'+sinir+'\r\nContent-Type: image/jpeg\r\n\r\n',a,'\r\n--'+sinir+'--']);
    return kayit(await iste(YUKLE+'?uploadType=multipart&fields='+ALAN,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+sinir},body:govde}));
  },
  /* Yalnızca gönderilen alanlar değişir, diğer cihazdaki değişiklik korunur. */
  async guncelle(id,degisen){
    const b=duzelt({...kayit(await iste('files/'+id+'?fields='+ALAN)),...degisen});
    return kayit(await iste('files/'+id+'?fields='+ALAN,json('PATCH',{name:dosyaAdi(b),description:JSON.stringify(b)})));
  },
  async sil(id){try{await iste('files/'+id+'?fields=id',json('PATCH',{trashed:true,appProperties:{silindi:new Date().toISOString()}}))}catch(e){if(e.kod!=='yok')throw e}return id},
  async silinenler(){
    const l=[];let s='';
    do{
      const y=await iste(sorgu({q:"trashed=true and appProperties has { key='tur' and value='soru' }",pageSize:1000,fields:'nextPageToken,files('+ALAN+')',...(s&&{pageToken:s})}));
      l.push(...y.files.map(f=>({...kayit(f),silindi:(f.appProperties||{}).silindi||''})));s=y.nextPageToken;
    }while(s);
    return l.sort((a,b)=>(a.silindi||a.tarih)<(b.silindi||b.tarih)?1:-1);
  },
  async geriYukle(id){return kayit(await iste('files/'+id+'?fields='+ALAN,json('PATCH',{trashed:false,appProperties:{silindi:null}})))},
  async resimler(l){
    return Object.fromEntries(await Promise.all(l.map(async([id])=>[id,await iste('files/'+id+'?alt=media',{blob:true}).then(b=>URL.createObjectURL(b),()=>null)])));
  }
};
return {
  basla,gir,hazirla,cagir:(f,...a)=>islemler[f](...a),
  bitiyor:()=>!anahtar(300000),
  cik(){sessionStorage.removeItem('soru-oturum');localStorage.removeItem('soru-hesap');location.replace(location.pathname)}
};
})();
