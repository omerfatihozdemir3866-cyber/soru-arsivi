{
const RENK={'Türkçe':'light-dark(#b03a1e,#ff9f85)','Matematik':'light-dark(#1f4fc4,#8fb2ff)','Fen Bilimleri':'light-dark(#13704a,#6fd3a4)','Sosyal Bilgiler':'light-dark(#8a5300,#eab765)','İnkılap Tarihi':'light-dark(#9c2150,#ff9dc0)','Din Kültürü':'light-dark(#0b6b7c,#6fcfe0)','İngilizce':'light-dark(#6a35b1,#c5a3ff)'};
const DERS=Object.keys(RENK),$=i=>document.getElementById(i);
const cagir=Drive.cagir;
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
const sade=x=>x.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const tarih=x=>new Date(x).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'});
const HATA={oturum:'Google oturumunun süresi doldu. Tekrar dene, gerekirse Google penceresi açılır.',pencere:'Oturum yenilenemedi. Tarayıcıda bu site için açılır pencereye izin ver, sonra tekrar dene.',izin:'Drive izni verilmediği için fotoğraflar saklanamıyor.',dolu:'Google Drive alanın dolmuş. Yer açıp tekrar dene.',yok:'Bu soru artık yok, başka cihazda silinmiş olabilir.',sunucu:'Google Drive şu an yanıt vermedi. Biraz sonra tekrar dene.'};
const hataY=e=>HATA[e&&e.kod]||'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
const kimlik=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
let acikOturum=false,K=[],hazir=false,ders='',durum='hepsi',sonYenile=0,yukluyor=false,surum=0,mz;
function mesaj(x){clearTimeout(mz);const a=document.querySelector('dialog[open]')||document.body;a.append($('mesaj'));$('mesaj').textContent=x;$('mesaj').hidden=false;mz=setTimeout(()=>$('mesaj').hidden=true,3200)}

/* İlk basış düğmeyi onaya çevirir, 5 saniye içindeki ikinci basış işlemi yapar. */
function onay(b,yazi){const eski=()=>{clearTimeout(b.sure);b.textContent=b.ilk;b.ilk=''};if(b.ilk){eski();return true}b.ilk=b.textContent;b.textContent=yazi;b.sure=setTimeout(eski,5000);return false}
const onaySil=b=>{if(b.ilk){clearTimeout(b.sure);b.textContent=b.ilk;b.ilk=''}};

/* Fotoğraflar ekrana geldikçe, altışar altışar yüklenir. */
const R=new Map(),bekle=new Map();let sira=[],ucus=0,zaman;
const blobla=b=>{if(b.startsWith('blob:'))return b;const s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return URL.createObjectURL(new Blob([a],{type:'image/jpeg'}))};
function resim(id){
  if(R.has(id))return Promise.resolve(R.get(id));
  if(!bekle.has(id)){let ok,no;const p=new Promise((a,b)=>{ok=a;no=b});p.catch(()=>{});bekle.set(id,{p,ok,no});sira.push(id);clearTimeout(zaman);zaman=setTimeout(akit,40)}
  return bekle.get(id).p;
}
async function akit(){
  while(ucus<2&&sira.length){const g=sira.splice(0,6);ucus++;
    cagir('resimler',g.map(id=>[id,(K.find(x=>x.id===id)||{}).veri||''])).catch(()=>({})).then(y=>{for(const id of g){const b=bekle.get(id);bekle.delete(id);if(y&&y[id]){if(!R.has(id))R.set(id,blobla(y[id]));b.ok(R.get(id))}else b.no()}ucus--;akit()})}
}
function koy(kutu,id,alt){
  if(!R.has(id))kutu.textContent='Yükleniyor…';
  kutu.dataset.id=id;
  resim(id).then(u=>{if(kutu.dataset.id===id)kutu.replaceChildren(el('img',{src:u,alt}))},()=>{if(kutu.dataset.id===id)kutu.textContent='Fotoğraf yüklenemedi'});
}
const goz=new IntersectionObserver(l=>{for(const x of l)if(x.isIntersecting){goz.unobserve(x.target);koy(x.target,x.target.dataset.id,x.target.dataset.alt)}},{rootMargin:'300px'});

const DUR=[['hepsi','Hepsi',()=>true],['tekrar','Tekrar çöz',x=>!x.cozuldu],['yanlis','Yanlış',x=>x.durum==='yanlis'],['bos','Boş',x=>x.durum==='bos'],['cozuldu','Çözüldü',x=>x.cozuldu]];
const aranan=()=>{const q=sade($('ara').value.trim()).split(/\s+/);return K.filter(x=>{const m=sade([x.ders,x.konu,x.kaynak,x.not].join(' '));return q.every(y=>m.includes(y))})};
const gorunen=()=>aranan().filter(x=>(!ders||x.ders===ders)&&DUR.find(y=>y[0]===durum)[2](x));
const cip=(ad,n,bas,tik)=>{const b=el('button',{type:'button',onclick:tik},ad,el('small',{textContent:n}));b.setAttribute('aria-pressed',bas);return b};
function ciz(){
  const a=aranan(),dl=[...DERS.filter(d=>K.some(x=>x.ders===d)),...new Set(K.map(x=>x.ders).filter(d=>d&&!DERS.includes(d)))];
  if(ders&&!dl.includes(ders))ders='';
  $('dersler').replaceChildren(...(K.length?[cip('Tüm dersler',a.length,!ders,()=>{ders='';ciz()}),...dl.map(d=>cip(d,a.filter(x=>x.ders===d).length,ders===d,()=>{ders=d;ciz()}))]:[]));
  const b=a.filter(x=>!ders||x.ders===ders);
  $('durumlar').replaceChildren(...(K.length?DUR.map(([i,ad,f])=>cip(ad,b.filter(f).length,durum===i,()=>{durum=i;ciz()})):[]),...(hazir?[el('button',{type:'button',textContent:'Silinenler',onclick:copAc})]:[]));
  const g=gorunen();goz.disconnect();
  $('izgara').replaceChildren(...g.map(x=>{
    const r=el('span',{className:'resim'});r.dataset.id=x.id;r.dataset.alt=x.ders+' sorusu: '+x.konu;
    if(R.has(x.id))koy(r,x.id,r.dataset.alt);else goz.observe(r);
    const alt=el('span',{className:'alt'});if(x.cozuldu)alt.append(el('b',{textContent:'Çözüldü'}));else alt.append(x.durum==='bos'?'Boş':'Yanlış');
    if(x.kaynak)alt.append(' · '+x.kaynak);
    const k=el('button',{type:'button',className:'kart',onclick:()=>ac(x.id)},r,el('div',{},el('span',{className:'ders',textContent:x.ders||'Ders yok'}),el('span',{className:'konu',textContent:x.konu||'Konu yok'}),alt));
    k.style.setProperty('--renk',RENK[x.ders]||'var(--soluk)');return k}));
  if(hazir){$('ozet').textContent=K.length?K.length+' soru, '+K.filter(x=>!x.cozuldu).length+' tanesi tekrar çözülecek':'Henüz soru yok';
    $('durum').hidden=!!g.length;
    if(!g.length)$('durum').replaceChildren(...(K.length?[el('strong',{textContent:'Uyan soru yok'}),'Aramayı ya da seçtiğin dersi değiştir.']:[el('strong',{textContent:'İlk sorunu ekle'}),'Yanlış yaptığın ya da boş bıraktığın sorunun fotoğrafını ekle. Telefonunda da bilgisayarında da burada görünür.']))}
}
async function yenile(sessiz){
  if(yukluyor)return;yukluyor=true;const s=surum;$('yenile').disabled=true;if(!sessiz)$('yenile').textContent='Yenileniyor…';
  try{const y=await cagir('listele');sonYenile=Date.now();
    if(s===surum){const l=y.kayitlar.sort((a,b)=>a.tarih<b.tarih?1:-1);if(!hazir||JSON.stringify(l)!==JSON.stringify(K)){K=l;hazir=true;ciz()}}
    $('alt').replaceChildren('Fotoğraflar '+y.eposta+' hesabının ',el('a',{href:y.klasor,textContent:'Drive klasöründe',target:'_blank',rel:'noopener'}),' durur. ',el('button',{type:'button',id:'cik',textContent:'Çıkış yap',onclick:Drive.cik}),' · ');
  }catch(e){if(!hazir){$('ozet').textContent='Açılamadı';$('durum').hidden=false;$('durum').replaceChildren(el('strong',{textContent:'Sorular yüklenemedi'}),hataY(e))}else if(!sessiz)mesaj(hataY(e))}
  finally{yukluyor=false;$('yenile').disabled=false;$('yenile').textContent='Yenile';if(s!==surum&&!hazir)yenile(true)}
}
/* Diğer cihazda eklenenler: sayfaya dönünce ve açık kaldıkça iki dakikada bir. */
const yenidenGir=()=>{sessionStorage.setItem('soru-yer',JSON.stringify({ders,durum,ara:$('ara').value,y:scrollY}));Drive.gir(true)};
const tazele=n=>{if(!acikOturum)return;if(Drive.bitiyor()){if(!document.hidden&&navigator.onLine&&!document.querySelector('dialog[open]')&&document.activeElement!==$('ara'))yenidenGir();return}if(!document.hidden&&Date.now()-sonYenile>n&&!document.querySelector('dialog[open]'))yenile(true)};
document.addEventListener('visibilitychange',()=>tazele(15000));setInterval(()=>tazele(120000),20000);
$('yenile').onclick=()=>yenile();$('ara').oninput=ciz;
const degis=y=>{surum++;K=K.map(x=>x.id===y.id?y:x);ciz()};

/* Ekleme ve düzenleme */
let F=null;
const tv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const secenek=(kutu,l,deger,f)=>$(kutu).replaceChildren(...l.map(([v,ad])=>{const b=el('button',{type:'button',textContent:ad,onclick:()=>f(v)});b.setAttribute('aria-pressed',v===deger);return b}));
function secCiz(){
  secenek('s1',[['yanlis','Yanlış yaptım'],['bos','Boş bıraktım']],F.durum,v=>{F.durum=v;secCiz()});
  secenek('s2',DERS.map(d=>[d,d]),F.ders,v=>{F.ders=v;secCiz()});
  const l=(i,a,s)=>$(i).replaceChildren(...[...new Set(K.filter(s).map(x=>x[a]).filter(Boolean))].map(v=>el('option',{value:v})));
  l('konuL','konu',x=>!F.ders||x.ders===F.ders);l('kaynakL','kaynak',()=>true);
}
function formAc(x){
  F={id:x?x.id:'',durum:x?x.durum:'',ders:x?x.ders:ders,kuyruk:[],toplam:0,sira:0,tuval:null,anahtar:'',tekrar:false};
  $('konu').value=x?x.konu:'';$('kaynak').value=x?x.kaynak:'';$('notu').value=x?x.not:'';
  onaySil($('fk'));$('fu').textContent=$('fu0').textContent='';$('fb').textContent=x?'Soruyu düzenle':'Soru ekle';
  $('ipucu').textContent=matchMedia('(pointer:fine)').matches?'Birden çok fotoğraf seçebilir, buraya sürükleyebilir ya da Ctrl+V ile yapıştırabilirsin.':'Galeriden birden çok fotoğraf seçebilirsin, sırayla kırparsın.';
  $('secim').hidden=!!x;$('kirp').hidden=true;$('alanlar').hidden=!x;$('kaydet').textContent=x?'Değişiklikleri kaydet':'Kaydet';$('kaydet').disabled=false;
  secCiz();if(!$('form').open)$('form').showModal();$('form').scrollTop=0;
}
const birak=()=>!F||F.mesgul?!F:!F.tuval||onay($('fk'),'Kaydetmeden kapat');
const formKapat=()=>{if(birak()){F=null;$('form').close()}};
$('ekle').onclick=()=>formAc();$('fk').onclick=formKapat;$('form').oncancel=e=>{e.preventDefault();formKapat()};$('form').onclose=()=>F=null;
$('cek').onclick=()=>$('d1').click();$('sec').onclick=()=>$('d2').click();
for(const i of['d1','d2'])$(i).onchange=e=>{const l=[...e.target.files];e.target.value='';al(l)};
function al(l){
  if(!acikOturum)return;
  l=l.filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));if(!l.length)return;
  if(!F)formAc();if(F.id||F.mesgul)return;
  F.kuyruk.push(...l);F.toplam+=l.length;if(!F.tuval&&!F.aciliyor)siradaki();else baslik();
}
const baslik=()=>$('fb').textContent=F.toplam>1?'Soru ekle ('+F.sira+' / '+F.toplam+')':'Soru ekle';
async function siradaki(){
  clearTimeout(kirpZamani);const f=F;f.tuval=f.temiz=f.bolge=f.guclu=f.onceki=null;f.aciliyor=true;$('kaydet').disabled=true;$('kirp').hidden=true;$('fu0').textContent='';
  while(f.kuyruk.length){const d=f.kuyruk.shift();f.sira++;const u=URL.createObjectURL(d);
    try{const m=new Image();m.src=u;await m.decode();if(F!==f)return;const q=Math.min(1,2600/Math.max(m.naturalWidth,m.naturalHeight)),c=tv(m.naturalWidth*q,m.naturalHeight*q),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);
      f.aciliyor=false;$('kaydet').disabled=false;f.anahtar=kimlik();f.tekrar=false;$('secim').hidden=true;$('kirp').hidden=$('alanlar').hidden=false;baslik();yeniTarama();goster(c);$('form').scrollTop=0;return}
    catch(e){if(F!==f)return;$('fu0').textContent='"'+d.name+'" açılamadı. JPG ya da PNG olarak dene.'}
    finally{URL.revokeObjectURL(u)}}
  f.aciliyor=false;f.toplam=f.sira=0;baslik();$('secim').hidden=false;$('kirp').hidden=$('alanlar').hidden=true;
}
let C;const UC=[['l','t','Sol üst'],['r','t','Sağ üst'],['l','b','Sol alt'],['r','b','Sağ alt']],sin=(v,a,b)=>Math.max(a,Math.min(b,v));
function goster(c,alan={l:0,t:0,r:1,b:1}){F.tuval=c;F.temiz=F.bolge=F.guclu=null;C=alan;$('tuval').width=c.width;$('tuval').height=c.height;boya();yer();kaliteYaz();durumGuncelle()}
/* Yalnızca küçük bir ızgarada kâğıt ve ışık tahmini yap. Tam çözünürlükte
   komşu pikselleri karıştırma: nokta, üs ve ince çizgiler yerinde kalsın. */
let temizlik=true;
function kagitHaritasi(d,w,h){
  const b=Math.max(10,Math.round(Math.max(w,h)/140));
  const W=Math.ceil(w/b),H=Math.ceil(h/b),N=W*H;
  const R=new Float32Array(N),G=new Float32Array(N),B=new Float32Array(N);
  const hist=new Uint32Array(256),isik=p=>(d[p]+2*d[p+1]+d[p+2])>>2;
  // En parlak tek piksel yerine açık tonların ortalaması parlamayı ve JPEG gürültüsünü sınırlar.
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const a=Math.round(i*w/W),z=Math.round((i+1)*w/W);
    const u=Math.round(j*h/H),v=Math.round((j+1)*h/H),n=(z-a)*(v-u);
    hist.fill(0);
    for(let y=u;y<v;y++)for(let p=4*(y*w+a),e=4*(y*w+z);p<e;p+=4)hist[isik(p)]++;
    let lo=0,hi=255,t=0;
    while(t+hist[lo]<n*.64)t+=hist[lo++];
    t=0;while(t+hist[hi]<n*.09)t+=hist[hi--];
    let r=0,g=0,m=0,s=0;
    for(let y=u;y<v;y++)for(let p=4*(y*w+a),e=4*(y*w+z);p<e;p+=4){
      const l=isik(p);if(l<lo||l>hi)continue;
      r+=d[p];g+=d[p+1];m+=d[p+2];s++;
    }
    const k=j*W+i;R[k]=r/s;G[k]=g/s;B[k]=m/s;
  }
  const L=G.map((g,i)=>(R[i]+2*g+B[i])/4),sirali=L.slice().sort();
  const parlak=sirali[Math.floor(N*.9)],alt=Math.max(28,parlak*.265);
  if(parlak<32)return null;
  // Masanın çoğunlukta olduğu çekimlerde parlak ve düşük doygunluklu
  // yüzeylere öncelik ver. Renkli ışık çok güçlüyse geniş örnekleme dön.
  const adaylar=[],yedek=[];
  for(let i=0;i<N;i++){
    if(L[i]<alt||L[i]<sirali[N>>1])continue;
    yedek.push(i);
    const aralik=Math.max(R[i],G[i],B[i])-Math.min(R[i],G[i],B[i]);
    if(L[i]>=parlak*.8 && aralik<L[i]*.4)adaylar.push(i);
  }
  const ornekler=adaylar.length>=N*.03?adaylar:yedek;
  const oran=a=>{
    const o=ornekler.map(i=>a[i]/L[i]).sort((x,y)=>x-y);
    return Math.max(.45,o[o.length>>1]);
  };
  const pr=oran(R),pg=oran(G),pb=oran(B);
  // Renkli şekil ve koyu dolgu içindeki aydınlatmayı çevredeki kâğıttan taşı.
  const kuyruk=new Int32Array(N),mesafe=new Int32Array(N);
  // Çevresi daha açık olan, sayfa kenarına ulaşmayan düz gri dolguları
  // kâğıt olarak örnekleme. Geniş ve kademeli ışık değişimlerini izle.
  const ziyaret=new Uint8Array(N);
  for(let bas=0;bas<N;bas++){
    if(ziyaret[bas])continue;
    let adet=1,kenar=false,acik=0,koyu=0;
    kuyruk[0]=bas;ziyaret[bas]=1;
    for(let a=0;a<adet;a++){
      const i=kuyruk[a],x=i%W;
      if(!x||x===W-1||i<W||i>=N-W)kenar=true;
      for(const k of [i-1,i+1,i-W,i+W]){
        if(k<0||k>=N||Math.abs(k%W-x)>1)continue;
        const fark=L[k]-L[i],esik=Math.max(6,.055*L[i]);
        if(fark>esik)acik++;
        else if(fark< -esik)koyu++;
        else if(!ziyaret[k]){ziyaret[k]=1;kuyruk[adet++]=k}
      }
    }
    if(!kenar&&adet<N*.35&&acik>koyu*2){
      for(let a=0;a<adet;a++)mesafe[kuyruk[a]]=-1;
    }
  }
  // Dolgunun kâğıtla karıştığı sınır hücreleri yanlış ışık örneği
  // oluşturabilir. Çevreden belirgin biçimde koyu olanları da dışla.
  const dolgu=mesafe.slice();
  for(let i=0;i<N;i++){
    if(mesafe[i])continue;
    const x=i%W,y=Math.floor(i/W);
    let yakin=false,ust=L[i];
    for(let v=Math.max(0,y-1);v<=Math.min(H-1,y+1);v++)
      for(let u=Math.max(0,x-1);u<=Math.min(W-1,x+1);u++){
        const k=v*W+u;
        if(dolgu[k])yakin=true;
        if(L[k]>ust)ust=L[k];
      }
    if(yakin && L[i]<ust*.92)mesafe[i]=-1;
  }
  let son=0;
  for(let i=0;i<N;i++){
    const r=R[i]/pr,g=G[i]/pg,m=B[i]/pb;
    // Gölgede beyaz dengesi değişebilir. Nötr griye yaklaşan kâğıt da geçerli.
    const sapma=Math.max(r,g,m)-Math.min(r,g,m);
    const ton=Math.max(R[i],G[i],B[i])-Math.min(R[i],G[i],B[i]);
    if(!mesafe[i] && L[i]>=alt && (sapma<L[i]*.115+4 || ton<L[i]*(L[i]<parlak*.76 ? .18 : .10)+3))kuyruk[son++]=i;
    else mesafe[i]=-1;
  }
  if(!son)return null;
  const komsu=[-W-1,-W,-W+1,-1,1,W-1,W,W+1];
  for(let a=0;a<son;a++){
    const i=kuyruk[a],x=i%W;
    let r=0,g=0,m=0,s=0;
    for(const adim of komsu){
      const k=i+adim;
      if(k<0||k>=N||Math.abs(k%W-x)>1)continue;
      if(mesafe[k]<0){mesafe[k]=mesafe[i]+1;kuyruk[son++]=k}
      else if(mesafe[k]<mesafe[i]){r+=R[k];g+=G[k];m+=B[k];s++}
    }
    if(s){R[i]=r/s;G[i]=g/s;B[i]=m/s;L[i]=(r+2*g+m)/(4*s)}
  }
  // Küçük koyu boşlukları kapat. Keskin gölge sınırları için yakın çevrenin
  // en düşük kâğıt parlaklığını ayrı tut.
  function filtre(a,tip){
    for(const yatay of [true,false]){
      const adim=yatay?1:W;
      const sonuc=new Float32Array(N);
      for(let i=0;i<N;i++){
        const x=yatay?i%W:Math.floor(i/W),boy=yatay?W:H;
        const l=x?a[i-adim]:a[i],r=x+1<boy?a[i+adim]:a[i];
        sonuc[i]=tip>0?Math.max(l,a[i],r):tip<0?Math.min(l,a[i],r):(l+2*a[i]+r)/4;
      }
      a=sonuc;
    }
    return a;
  }
  const kapali=filtre(filtre(L,1),-1),dusuk=filtre(filtre(kapali,-1),-1);
  // İki farklı ışığın karıştığı hücrelerde gölgenin kendi RGB örneğini sakla.
  // Sınır boyunca ara renk kullanmak kâğıtta koyu veya renkli bir şerit bırakır.
  const ornek=new Int32Array(N).fill(-1);
  for(let i=0;i<N;i++){
    if(dusuk[i]>.92*kapali[i]){
      // Koyu taraftaki hücre merkezi de aydınlık komşusuyla karışabilir.
      if(L[i]>=.96*kapali[i])ornek[i]=i;
      continue;
    }
    const x=i%W,y=Math.floor(i/W);
    let en=Infinity;
    for(let v=Math.max(0,y-2);v<=Math.min(H-1,y+2);v++)
      for(let u=Math.max(0,x-2);u<=Math.min(W-1,x+2);u++){
        const k=v*W+u;
        if(L[k]<.96*kapali[k] || kapali[k]>dusuk[i]*1.06)continue;
        const uzak=(x-u)**2+(y-v)**2;
        if(uzak<en){ornek[i]=k;en=uzak}
      }
  }
  const kanal=a=>filtre(a.map((v,i)=>v*kapali[i]/L[i]),0);
  return {W,H,r:kanal(R),g:kanal(G),b:kanal(B),dusuk,ornek,R,G,B};
}
// Bir çizginin iki yanındaki kâğıdı karşılaştır. Aynı yönde birbirini
// destekleyen üç piksel, tek bir parazit noktasından daha güvenilir.
function cizgiKontrasti(Y,i,yan,yon){
  const orta=Y[i],sol=Y[i-yon],sag=Y[i+yon];
  const dis=Math.min(Y[i-yan],Y[i+yan]);
  if(dis<=orta+2)return 0;
  const once=Math.min(Y[i-yan-yon],Y[i+yan-yon])-sol;
  const sonra=Math.min(Y[i-yan+yon],Y[i+yan+yon])-sag;
  if(once<2||sonra<2)return 0;
  return Math.min(dis-orta,(once+sonra)*.5);
}
// Uygulamadaki kaynak tuval değişmez. Döndürme ve yeni fotoğraf yeni
// tuval oluşturur. Düzey değiştiğinde aynı analizi tekrar kullan.
const analizler=new WeakMap();
// Yakın parlaklıktaki kâğıt piksellerinin farkından yerel paraziti ölç.
// Koyu baskı, kenarlar ve renkli alanlar ölçümü belirlemesin.
function parazitHaritasi(Y,w,h,{W,H,G}){
  const sonuc=new Float32Array(W*H),dagilim=new Uint16Array(32);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=j*W+i,alt=G[k]*.79;
    const x1=Math.max(1,Math.floor(i*w/W)),x2=Math.floor((i+1)*w/W);
    const y1=Math.max(1,Math.floor(j*h/H)),y2=Math.floor((j+1)*h/H);
    dagilim.fill(0);
    let adet=0;
    for(let y=y1;y<y2;y++)for(let x=x1,p=y*w+x;x<x2;x++,p++){
      if(Y[p]<alt)continue;
      const fark=Math.abs(Y[p]-Y[p-(x%2?w:1)]);
      if(fark<32){dagilim[fark]++;adet++}
    }
    let esik=0,t=0;
    if(adet>10)while(t+dagilim[esik]<adet*.6)t+=dagilim[esik++];
    sonuc[k]=Math.min(18,esik);
  }
  const ort=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    let t=0,n=0;
    for(let y=Math.max(j-1,0);y<=Math.min(j+1,H-1);y++)
      for(let x=Math.max(i-1,0);x<=Math.min(i+1,W-1);x++){t+=sonuc[y*W+x];n++}
    ort[j*W+i]=t/n;
  }
  return ort;
}
function incele(k,d,w,h){
  if(analizler.has(k))return analizler.get(k);
  const harita=kagitHaritasi(d,w,h);
  if(!harita)return null;
  const Y=new Uint8Array(w*h),adim=Math.max(2,Math.round(Math.max(w,h)/650));
  for(let i=0;i<Y.length;i++)Y[i]=(d[4*i]+2*d[4*i+1]+d[4*i+2])>>2;
  const izler=new Uint8Array(w*h);
  for(let y=adim+1;y<h-adim-1;y++){
    for(let q=adim+1,idx=y*w+q;q<w-adim-1;q++,idx++){
      if(Y[idx]<25||Y[idx]>251)continue;
      izler[idx]=Math.max(0,cizgiKontrasti(Y,idx,adim,w),cizgiKontrasti(Y,idx,adim*w,1),
        cizgiKontrasti(Y,idx,adim*(w+1),w-1),cizgiKontrasti(Y,idx,adim*(w-1),w+1));
    }
  }
  const sonuc={harita,Y,izler};
  analizler.set(k,sonuc);
  return sonuc;
}
function temizle(k,mod='oto'){
  const w=k.width,h=k.height,c=tv(w,h),x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(k,0,0);
  const veri=x.getImageData(0,0,w,h),d=veri.data,analiz=incele(k,d,w,h);
  if(!analiz)return c;
  const {harita,Y,izler}=analiz;
  const {W,H,r,g,b,dusuk}=harita;
  const oto=mod==='oto';
  const kalem=mod==='kalem',hassas=mod==='hassas'||kalem,guclu=mod==='guclu';
  if((oto||hassas)&&!analiz.parazit)analiz.parazit=parazitHaritasi(Y,w,h,harita);
  let beyaz=hassas ? .985 : guclu ? .87 : .928,siyah=hassas ? .035 : guclu ? .2 : .115;
  let carp=255/(beyaz-siyah);
  // Satırdaki ara değerleri bir kez hesapla.
  const satir=new Float32Array(4*(W+1));
  const gurultuSatiri=new Float32Array(W+1);
  for(let y=0;y<h;y++){
    const fy=sin((y+.5)*H/h-.5,0,H-1),j=Math.floor(fy),ty=fy-j;
    for(let i=0;i<=W;i++){
      const a=j*W+Math.min(i,W-1),z=j+1<H?a+W:a,t=i*4;
      if(oto||hassas)gurultuSatiri[i]=analiz.parazit[a]+(analiz.parazit[z]-analiz.parazit[a])*ty;
      satir[t]=r[a]+(r[z]-r[a])*ty;
      satir[t+1]=g[a]+(g[z]-g[a])*ty;
      satir[t+2]=b[a]+(b[z]-b[a])*ty;
      satir[t+3]=dusuk[a]+(dusuk[z]-dusuk[a])*ty;
    }
    for(let q=0,p=y*w*4;q<w;q++,p+=4){
      const fx=Math.max(0,(q+.5)*W/w-.5),i=Math.floor(fx),tx=fx-i,t=i*4;
      let kr=Math.max(12,satir[t]+(satir[t+4]-satir[t])*tx);
      let kg=Math.max(12,satir[t+1]+(satir[t+5]-satir[t+1])*tx);
      let kb=Math.max(12,satir[t+2]+(satir[t+6]-satir[t+2])*tx);
      const idx=p>>2,hucre=Math.min(W-1,Math.round(fx))+Math.round(fy)*W;
      const aday=harita.ornek[hucre];
      if(aday>=0 && harita.G[aday]<kg*.965){
        const rr=harita.R[aday],gg=harita.G[aday],bb=harita.B[aday];
        const oran=Y[idx]*4/(rr+2*gg+bb);
        if(oran>.68 && oran<1.19){
          const agirlik=sin((oran-.68)*6,0,1)*sin((1.19-oran)*12,0,1);
          kr+=(rr-kr)*agirlik;kg+=(gg-kg)*agirlik;kb+=(bb-kb)*agirlik;
        }
      }
      const a=d[p]/kr,e=d[p+1]/kg,f=d[p+2]/kb;
      const renk=Math.max(a,e,f)-Math.min(a,e,f),l=(a+2*e+f)*.25;
      let parazit=0;
      if(oto||hassas){
        parazit=gurultuSatiri[i]+(gurultuSatiri[i+1]-gurultuSatiri[i])*tx;
        // Aynı mutlak gürültü gölgede daha belirgin olur.
        const pay=sin((parazit*2.35+2)/kg,.024,.165);
        beyaz=oto ? 1-pay : .985-sin((parazit-4)*1.8/kg,0,.14);
        if(oto)siyah=.075+pay*.45;
        carp=255/(beyaz-siyah);
      }
      let kazanc=1;
      if(l<beyaz && renk<.13){
        const taban=(satir[t+3]+(satir[t+7]-satir[t+3])*tx)*4/(kr+2*kg+kb);
        if(taban<.91 && l>taban*.82){
          const yakin=sin((l/taban-.82)*8,0,1)*sin((.13-renk)*15,0,1);
          kazanc+=yakin*(1/Math.max(.55,taban)-1)*(hassas ? .45 : 1);
        }
      }
      // İnce izleri, kâğıdı beyaza kırpmadan önce ayır. Koyu baskı ve
      // doygun renkler bu aşamada değişmez.
      if(izler[idx] && l>.42 && l<.986 && renk<.12){
        const fark=izler[idx];
        const esik=oto ? Math.max(2,parazit*1.28) : kalem ? Math.max(3,parazit*.92) : Math.max(5,parazit);
        const guven=sin((fark-esik)/Math.max(4,kg*.032),0,1);
        if(guven>0){
          const iz=Math.min(.6,fark/kg)*(kalem ? 2.8 : oto ? 1.65 : 1.18)*guven;
          const ton=Math.min((l*kazanc-siyah)*carp,255*(1-iz));
          d[p]=d[p+1]=d[p+2]=ton;
          continue;
        }
      }
      // Renkli mürekkebe daha az kontrast uygula, açık renkli şekiller solmasın.
      const koru=sin((renk-.065)*11,0,1);
      // Karanlık köşelerde kanal gürültüsünün renkli beneklere dönüşmesini önle.
      if(!hassas && renk<(oto ? .065+Math.min(.05,parazit/kg) : .075) && l*kazanc>.78){
        const gurultu=oto ? 0 : sin((145-kg)/80,0,1);
        const ton=(l*kazanc-siyah+gurultu*.04)*carp;
        d[p]=d[p+1]=d[p+2]=ton;
        continue;
      }
      const katsayi=kazanc*(carp+(255-carp)*koru),ofset=siyah*carp*(1-koru);
      d[p]=a*katsayi-ofset;d[p+1]=e*katsayi-ofset;d[p+2]=f*katsayi-ofset;
    }
  }
  x.putImageData(veri,0,0);return c;
}
// Analiz düşük çözünürlükte, dönüşümler özgün piksellerde yapılır.
function tara(k,limit=640){
  const z=Math.min(1,limit/Math.max(k.width,k.height)),c=tv(k.width*z,k.height*z);
  const w=c.width,h=c.height,x=c.getContext('2d');
  x.drawImage(k,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,Y=new Uint8Array(w*h),hist=new Uint32Array(256);
  for(let i=0;i<Y.length;i++){Y[i]=(d[i*4]+2*d[i*4+1]+d[i*4+2])>>2;hist[Y[i]]++}
  function yuzde(q){let t=0;for(let i=0;i<256;i++)if((t+=hist[i])>=w*h*q)return i}
  return {w,h,Y,d,yuzde};
}
function kalite(k){
  const {w,h,Y,yuzde}=tara(k,1200);
  let enerji=0,keskin=0,sinir=0,parlama=0;
  const taban=yuzde(.6),r=Math.max(4,Math.floor(Math.min(w,h)*.065));
  for(let y=1;y<h-1;y++)for(let x=1,i=y*w+1;x<w-1;x++,i++){
    const a=Y[i],dx=Y[i+1]-Y[i-1],dy=Y[i+w]-Y[i-w];
    const g=dx*dx+dy*dy;
    // Yansımanın keskin kenarını metin odağına katma.
    if(g>196 && (taban>=237||Math.max(a,Y[i-1],Y[i+1],Y[i-w],Y[i+w])<=taban+5) && (Math.min(a,Y[i-1],Y[i+1],Y[i-w],Y[i+w])<taban-12)){
      enerji+=g;keskin+=(4*a-Y[i-1]-Y[i+1]-Y[i-w]-Y[i+w])**2;sinir++;
    }
    if(a>=253 && taban<237 && x>=r&&x<w-r&&y>=r&&y<h-r){
      if(Y[i-1]>=250&&Y[i+1]>=250&&Y[i+w]>=250&&Y[i-w]>=250&&
         Math.min(Y[i-r],Y[i+r],Y[i-r*w],Y[i+r*w])<taban+12)parlama++;
    }
  }
  return {bulanik:sinir>w*h*.002&&keskin/enerji<.105,parlak:parlama>w*h*.004};
}
// Koyu zemin üzerinde sayfa kenarlarının doğrularını uç değerleri eleyerek bul.
function sayfaKoseleri(k){
  const {w,h,Y,yuzde}=tara(k);
  const beyaz=yuzde(.8),kenar=[];
  for(let i=0;i<w;i++)kenar.push(Y[i],Y[(h-1)*w+i]);
  for(let i=0;i<h;i++)kenar.push(Y[i*w],Y[(i+1)*w-1]);
  const koyu=kenar.sort((a,b)=>a-b)[kenar.length>>1];
  if(beyaz-koyu<32||Math.min(w,h)<32)return null;
  // Gölge ve açık renkli masa tek eşiği yanıltır. Birkaç eşik dene,
  // dört kenarı da doğrulanan en geniş sayfayı seç.
  let sonuc=null,enAlan=0;
  for(const oran of [.55,.42,.3,.2,.68,.8]){
    const p=dortgen(koyu+(beyaz-koyu)*oran);
    if(!p||!kenarlarTamam(p))continue;
    const alan=Math.abs(p.reduce((t,[x,y],i)=>{const [u,v]=p[(i+1)%4];return t+x*v-u*y},0));
    if(alan>enAlan){enAlan=alan;sonuc=p}
  }
  return sonuc;
  // Kenar boyunca sayfanın içi, dışındaki zeminden açık olmalı.
  function kenarlarTamam(p){
    const pay=Math.max(3,Math.min(w,h)*.012),q=p.map(([x,y])=>[x*w/k.width,y*h/k.height]);
    return q.every(([x,y],i)=>{
      const [u,v]=q[(i+1)%4],uz=Math.hypot(u-x,v-y),nx=(y-v)/uz*pay,ny=(u-x)/uz*pay;
      const say=(bas,son,n)=>{
        let iyi=0;
        for(let j=0;j<n;j++){
          const t=bas+(son-bas)*j/(n-1),a=x+(u-x)*t,b=y+(v-y)*t;
          const ix=Math.round(a+nx),iy=Math.round(b+ny),dx=Math.round(a-nx),dy=Math.round(b-ny);
          if(Math.min(ix,iy,dx,dy)<0||Math.max(ix,dx)>=w||Math.max(iy,dy)>=h)continue;
          if(Y[iy*w+ix]>Y[dy*w+dx]*1.08+5)iyi++;
        }
        return iyi;
      };
      // Kenar köşeden sonra da sürüyorsa gölge sınırı sayfa sonu sanılmıştır.
      return say(.04,.96,40)>=32&&say(1.03,1.15,12)<9&&say(-.15,-.03,12)<9;
    });
  }
  function dortgen(esik){
  function dogru(en,boy,dikey,ters){
    let liste=[];
    for(let u=Math.floor(en*.16);u<en*.84;u++){
      let seri=0;
      for(let j=0;j<boy*.45;j++){
        const v=ters?boy-1-j:j;
        seri=Y[dikey?v*w+u:u*w+v]>=esik?seri+1:0;
        if(seri===3){liste.push([u,v+(ters?2:-2)]);break}
      }
    }
    let a=0,b=0;
    for(const tol of [.07,.025,.009,.006]){
      if(liste.length<en*.32)return null;
      let x=0,y=0,xx=0,xy=0;
      for(const [u,v] of liste){x+=u;y+=v;xx+=u*u;xy+=u*v}
      const n=liste.length;
      a=(n*xy-x*y)/(n*xx-x*x);b=(y-a*x)/n;
      liste=liste.filter(([u,v])=>Math.abs(a*u+b-v)<Math.max(2,tol*boy));
    }
    return Math.abs(a)<.8&&liste.length>=en*.32?[a,b]:null;
  }
  const t=dogru(w,h,true,false),b=dogru(w,h,true,true),l=dogru(h,w,false,false),r=dogru(h,w,false,true);
  if(!t||!b||!l||!r)return null;
  function kesisim([a,b],[c,d]){
    const x=(b*c+d)/(1-a*c);
    return [x*k.width/w,(a*x+b)*k.height/h];
  }
  const p=[kesisim(t,l),kesisim(t,r),kesisim(b,r),kesisim(b,l)];
  if(p.some(([x,y])=>x< -2||y< -2||x>k.width+1||y>k.height+1))return null;
  if(Math.min(p[1][0]-p[0][0],p[2][0]-p[3][0])<k.width*.32||
     Math.min(p[3][1]-p[0][1],p[2][1]-p[1][1])<k.height*.32)return null;
  return p;
  }
}
// Ters eşleme ve çift doğrusal örnekleme ile boş piksel bırakma.
function esle(k,w,h,konum,beyazDis=false){
  const c=tv(w,h),x=c.getContext('2d'),W=k.width,H=k.height;
  const src=k.getContext('2d').getImageData(0,0,W,H).data,out=x.createImageData(c.width,c.height),d=out.data;
  const p=[0,0];
  for(let y=0,i=0;y<c.height;y++)for(let u=0;u<c.width;u++,i+=4){
    konum(u,y,p);
    if(beyazDis&&(p[0]<0||p[1]<0||p[0]>W-1||p[1]>H-1)){d.fill(255,i,i+4);continue}
    const a=sin(p[0],0,W-1),b=sin(p[1],0,H-1),l=a|0,t=b|0,fx=a-l,fy=b-t;
    const q=4*(t*W+l),r=q+(l<W-1?4:0),v=t<H-1?4*W:0;
    for(let n=0;n<3;n++)d[i+n]=(src[q+n]*(1-fx)+src[r+n]*fx)*(1-fy)+(src[q+v+n]*(1-fx)+src[r+v+n]*fx)*fy;
    d[i+3]=255;
  }
  x.putImageData(out,0,0);return c;
}
function perspektif(k,p,ileri){
  const [A,B,D,E]=p,uz=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const w=Math.max(2,Math.min(2600,Math.round(Math.max(uz(A,B),uz(E,D))))),h=Math.max(2,Math.min(2600,Math.round(Math.max(uz(A,E),uz(B,D)))));
  const fark=n=>A[n]-B[n]+D[n]-E[n],a=B[0]-D[0],b=E[0]-D[0],c=B[1]-D[1],d=E[1]-D[1];
  const det=a*d-b*c,g=(fark(0)*d-b*fark(1))/det,f=(a*fark(1)-c*fark(0))/det;
  // Aynı izdüşümün tersi, mevcut fırça izlerini yeni koordinatlara taşır.
  if(ileri)ileri.nokta=(x,y)=>{
    const m=(1+g)*B[0]-A[0]-g*x,n=(1+f)*E[0]-A[0]-f*x;
    const r=(1+g)*B[1]-A[1]-g*y,t=(1+f)*E[1]-A[1]-f*y;
    const z=m*t-n*r;
    return [((x-A[0])*t-(y-A[1])*n)*(w-1)/z,((y-A[1])*m-(x-A[0])*r)*(h-1)/z];
  };
  if(ileri)ileri.geri=(u,v)=>[0,1].map(n=>((1-u-v)*A[n]+u*(1+g)*B[n]+v*(1+f)*E[n])/(1+g*u+f*v));
  return esle(k,w,h,(x,y,o)=>{
    const u=x/(w-1),v=y/(h-1),z=1+g*u+f*v;
    for(let n=0;n<2;n++)o[n]=((1-u-v)*A[n]+u*(1+g)*B[n]+v*(1+f)*E[n])/z;
  });
}
// Yazı satırları en iyi hizalandığında yatay izdüşümün kareler toplamı artar.
function kivrimBul(k){
  const {w,h,Y,yuzde}=tara(k,480),esik=yuzde(.8)*.64;
  const noktalar=[];
  for(let x=1;x<w-1;x++){
    const q=4*x/(w-1)*(1-x/(w-1));
    for(let y=1;y<h-1;y++)if(Y[y*w+x]<esik&&Y[(y-1)*w+x]>=esik)noktalar.push(y,q);
  }
  if(noktalar.length<w*.6)return 0;
  const satir=new Uint32Array(h*2);
  let en=0,duz=0,sonuc=0;
  for(let t=-24;t<=24;t++){
    satir.fill(0);
    for(let i=0;i<noktalar.length;i+=2)satir[Math.round(h*.5+noktalar[i]-t*.005*h*noktalar[i+1])]++;
    let puan=0;for(const n of satir)puan+=n*n;
    if(!t)duz=puan;
    if(puan>en){en=puan;sonuc=t*.005}
  }
  return en>duz*1.12?sonuc:0;
}
function kivrimDuzelt(k,oran,ileri){
  const w=k.width,h=k.height;
  if(ileri)ileri.nokta=(x,y)=>{
    const a=sin(x/Math.max(1,w-1),0,1),d=h*oran*4*a*(1-a),s=h*.16;
    return [x,y<s+d?y*s/(s+d):y>h-1-s+d?h-1-(h-1-y)*s/(s-d):y-d];
  };
  // Üst ve alt sınırları sabit tutarak uçtaki yazıların kesilmesini önle.
  return esle(k,w,h,(x,y,o)=>{
    const a=x/Math.max(1,w-1);
    o[0]=x;o[1]=y+h*oran*4*a*(1-a)*Math.min(1,y/(h*.16),(h-1-y)/(h*.16));
  });
}
// Satır başlarından bağımsız olarak her sütunun yazı yoğunluğunu ölç.
// Sürekli bir boşluk ve iki yanında aynı yükseklikte metin varsa ayır.
function sorulariBul(k,kaynak=k,duz=false){
  const {w,h,Y,yuzde}=tara(k,1000),esik=yuzde(.82)*.72;
  const dolu=new Uint16Array(w),a=Math.floor((duz ? .16:.04)*h),b=h-a;
  for(let y=a;y<b;y++)for(let x=0;x<w;x++)if(Y[y*w+x]<esik)dolu[x]++;
  function sutunlar(l,r,derinlik){
    const en=r-l;
    if(derinlik>=3||en<150)return [[l,r]];
    const es=Math.max(1,h*(duz ? .021:.005));
    let iyisi=0,orta=0;
    for(let x=l+Math.ceil(en*.2);x<r-en*.2;){
      if(dolu[x]>es){x++;continue}
      const sol=x;
      while(x<r-en*.2&&dolu[x]<=es)x++;
      const sag=x,gen=sag-sol;
      if(gen<Math.max(4,en*(duz ? .006:.025)))continue;
      let iki=0,solN=0,sagN=0;
      for(let y=a;y<b;y+=2){
        let p=0,q=0;
        for(let u=Math.max(l,sol-Math.round(en*.21));u<sol;u++)if(Y[y*w+u]<esik)p++;
        for(let u=sag;u<Math.min(r,sag+Math.round(en*.21));u++)if(Y[y*w+u]<esik)q++;
        if(p>1)solN++;if(q>1)sagN++;if(p>1&&q>1)iki++;
      }
      if(Math.min(solN,sagN)<h*.027||iki<Math.max(3,Math.min(solN,sagN)*.18))continue;
      const puan=(1-Math.abs(sol+sag-l-r)/en)*Math.min(gen,.12*en)*Math.sqrt(iki)*Math.min(solN,sagN)/Math.max(solN,sagN);
      if(puan>iyisi){iyisi=puan;orta=(sol+sag)>>1}
    }
    return orta?[...sutunlar(l,orta,derinlik+1),...sutunlar(orta,r,derinlik+1)]:[[l,r]];
  }
  const sonuc=[];
  // Kâğıdın dışında kalan masa dokusunu sütun veya soru sanma.
  const p=duz?null:sayfaKoseleri(kaynak),X=v=>Math.round(v*w/k.width),Y0=v=>Math.round(v*h/k.height);
  const sol=p?Math.max(0,X((p[0][0]+p[3][0])/2)):0,sag=p?Math.min(w,X((p[1][0]+p[2][0])/2)):w;
  const ust=p?Math.max(1,Y0(Math.max(p[0][1],p[1][1]))):1;
  const alt=p?Math.min(h-1,Y0(Math.min(p[2][1],p[3][1]))):h-1;
  for(const [l,r] of sutunlar(duz?Math.round(w*.045):sol,duz?Math.round(w*.955):sag,0)){
    const bolumler=[],en=r-l;
    for(let y=ust;y<alt;y++){
      let sol=r,sag=l,n=0;
      for(let x=l+1;x<r-1;x++)if(Y[y*w+x]<esik&&dolu[x]<h*.82){
        sol=Math.min(sol,x);sag=x;n++;
      }
      if(n<Math.max(2,en*.003)||n>en*.9)continue;
      let son=bolumler.at(-1);
      if(!son||y-son.b>Math.max(10,h*.065))bolumler.push(son={t:y,b:y,l:sol,r:sag});
      son.b=y;son.l=Math.min(son.l,sol);son.r=Math.max(son.r,sag);
    }
    for(const u of bolumler){
      if(u.r-u.l<en*.1||u.b-u.t<3)continue;
      const py=Math.min(.035*h,Math.max(5,.04*en));
      sonuc.push({l:Math.max(l,u.l-.035*en)/w,r:Math.min(r,u.r+1+.035*en)/w,
        t:Math.max(0,u.t-py)/h,b:Math.min(h,u.b+1+py)/h});
    }
  }
  return sonuc;
}
// Yatay satırların üst ve alt kenarlarını ayrı puanla. Eğim, simetrik ve
// asimetrik kıvrım ile üst ve alt satırlar arasındaki değişimi birlikte ara.
function satirModeli(k){
  const {w,h,Y}=tara(k,900),noktalar=[];
  let alan=0;
  for(let y=Math.max(2,h*.08|0);y<h*.92-2;y++)for(let x=Math.max(2,w*.09|0);x<w*.91-2;x++){
    const i=y*w+x,dy=Y[i+w]-Y[i-w];
    if(Math.abs(dy)<36||Math.abs(dy)<Math.abs(Y[i+1]-Y[i-1])*.75)continue;
    const t=2*x/(w-1)-1,q=1-t*t;
    noktalar.push(y,t,q,t*q,(y/h-.5)*q,dy>0?2.5*h:0);
    alan|=1<<Math.floor(10*x/w);
  }
  if(noktalar.length<w*4||alan.toString(2).replaceAll('0','').length<5)return null;
  const sat=new Float32Array(5*h+2),adim=6*Math.max(1,Math.ceil(noktalar.length/100000));
  function puan([eg,kv,as,ac,eg2],aralik=adim){
    sat.fill(0);
    for(let i=0;i<noktalar.length;i+=aralik){
      const q=noktalar[i+2],deg=ac*q+eg2*noktalar[i+1],y=h*.75+noktalar[i+5]+(noktalar[i]-eg*noktalar[i+1]-kv*q-as*noktalar[i+3]+deg*.5)/(1+deg/h);
      const j=Math.floor(y),f=y-j;sat[j]+=1-f;sat[j+1]+=f;
    }
    let t=0;
    for(let j=4;j<sat.length-4;j++){
      const fark=sat[j]-(sat[j-4]+sat[j+4])*.5;
      t+=fark*fark;
    }
    return t;
  }
  const model=[0,0,0,0,0],once=puan(model);
  let en=once;
  const sinir=[Math.min(h*.15,w*.14),h*.12,h*.13,h*.055,h*.115];
  // Kıvrım ve eğim aynı karedeyken tek tek aramak yerel tepelere takılır.
  // Önce seyrek noktalarla ortak bir başlangıç bul, tam örneklerle doğrula.
  const seyrek=6*Math.ceil(noktalar.length/18000),delta=Math.max(2,h/150);
  let aday=puan(model,seyrek),baslangic=model.slice();
  for(let e=-Math.floor(sinir[0]/delta);e<=Math.floor(sinir[0]/delta);e++)
    for(let b=-Math.floor(sinir[1]/delta);b<=Math.floor(sinir[1]/delta);b++){
      const m=[e*delta,b*delta,0,0,0],deger=puan(m,seyrek);
      if(deger>aday){aday=deger;baslangic=m}
    }
  const tam=puan(baslangic);
  if(tam>en){en=tam;model[0]=baslangic[0];model[1]=baslangic[1]}
  for(const ad of [Math.max(2,h/220),1,.25]){
    for(const i of [0,4,1,2,0,3,4,1,2]){
      const merkez=model[i],r=ad>1?Math.floor(sinir[i]/ad)*ad:ad===1?7:1.5;
      let sec=merkez;
      for(let a=merkez-r;a<=merkez+r+.0001;a+=ad){
        if(Math.abs(a)>sinir[i])continue;
        model[i]=a;
        const t=puan(model);
        if(t>en){en=t;sec=a}
      }
      model[i]=sec;
    }
  }
  // Büyük dönme veya şekil ağırlıklı bir sayfa aramanın sınırına
  // dayanıyorsa dönüşüm güvensizdir. Önce elle eğim düzeltmeyi öner.
  if(en<once*1.12||Math.abs(model[0])>=sinir[0]*.96||Math.abs(model[1])>=sinir[1]*.96||Math.abs(model[2])>=sinir[2]*.96)return null;
  return model.map(v=>v/h);
}
function satirDuzelt(k,model,ileri={}){
  const w=k.width,h=k.height,[eg,kv,as,ac,eg2=0]=model;
  const kay=new Float64Array(w),oran=new Float64Array(w);
  let ust=0,alt=h-1;
  for(let x=0;x<w;x++){
    const t=2*x/Math.max(1,w-1)-1,q=1-t*t;
    kay[x]=h*(eg*t+q*(kv+as*t-ac*.5)-t*eg2*.5);oran[x]=1+q*ac+t*eg2;
    ust=Math.min(ust,-kay[x]/oran[x]);alt=Math.max(alt,(h-1-kay[x])/oran[x]);
  }
  ust=Math.floor(ust);
  const z=Math.min(1,2600/(Math.ceil(alt)-ust+1));
  ileri.nokta=(x,y)=>{const i=sin(Math.round(x),0,w-1);return [x*z,((y-kay[i])/oran[i]-ust)*z]};
  return esle(k,w*z,(Math.ceil(alt)-ust+1)*z,(x,y,p)=>{
    const i=sin(Math.round(x/z),0,w-1);
    p[0]=x/z;p[1]=(y/z+ust)*oran[i]+kay[i];
  },true);
}
function aciliDondur(k,derece,ileri){
  const a=derece*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=k.width,h=k.height;
  const W=w*Math.abs(c)+h*Math.abs(s),H=h*Math.abs(c)+w*Math.abs(s),z=Math.min(1,2600/Math.max(W,H));
  const t=tv(W*z,H*z),x=t.getContext('2d');
  x.fillStyle='white';x.fillRect(0,0,t.width,t.height);x.translate(t.width/2,t.height/2);
  x.scale(z,z);x.rotate(a);x.drawImage(k,-w/2,-h/2);
  ileri.nokta=(u,v)=>[t.width/2+z*((u-w/2)*c-(v-h/2)*s),t.height/2+z*((v-h/2)*c+(u-w/2)*s)];
  return t;
}




// Açık, düşük kontrastlı izlerle ön yüzdeki keskin çizgileri ayır.
function baskiAyarla(c,arka,net,renk){
  if(!arka&&!net&&!renk)return c;
  const w=c.width,h=c.height,x=c.getContext('2d'),v=x.getImageData(0,0,w,h),d=v.data;
  const l=new Uint8Array(w*h);
  for(let i=0;i<l.length;i++)l[i]=(d[4*i]+2*d[4*i+1]+d[4*i+2])>>2;
  for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
    const p=4*i,a=l[i],ton=Math.max(d[p],d[p+1],d[p+2])-Math.min(d[p],d[p+1],d[p+2]);
    if(renk&&ton>24){
      // Kanalları parlaklık etrafında birlikte genişlet, renkli baskıyı eşikleme.
      const s=1+.16*sin((ton-24)/42,0,1);
      for(let j=p;j<p+3;j++)d[j]=a+(d[j]-a)*s;
      continue;
    }
    const ort=(l[i-1]+l[i+1]+l[i-w]+l[i+w])*.25;
    let fark=0;
    if(arka&&a>180&&ton<26){
      const yakin=Math.min(l[i-1],l[i+1],l[i-w],l[i+w]);
      const guven=sin((yakin-155)/46,0,1)*sin((a-180)/35,0,1)*sin((26-ton)/12,0,1);
      fark=(255-a)*guven*.86;
    }
    if(net&&a<246){
      // Geniş bir geçişin tam ortasında tek piksellik türev sıfıra yaklaşır.
      // İki ölçekteki kontrastı birleştir, düz zemindeki gürültüyü yükseltme.
      const u=i%w;
      const genis=u>=3&&u<w-3&&y>=3&&y<h-3?(l[i-3]+l[i+3]+l[i-3*w]+l[i+3*w])*.25:ort;
      const ayrinti=(a-ort)*.8+(a-genis)*.7;
      if(Math.abs(ayrinti)>.8)fark+=sin(ayrinti,-32,19);
    }
    for(let j=p;j<p+3;j++)d[j]+=fark;
  }
  x.putImageData(v,0,0);return c;
}
function katman(k){
  const c=tv(k.width,k.height);c.getContext('2d').drawImage(k,0,0);return c;
}
function fircala(c,kaynak,iz,x,y,bas=0){
  const ctx=c.getContext('2d'),a=iz.noktalar,r=iz.r;
  ctx.save();
  ctx.beginPath();
  for(let i=bas;i<a.length;i++){
    const [u,v]=a[i], [l,t]=a[Math.max(0,i-1)],n=Math.max(1,Math.ceil(Math.hypot(u-l,v-t)/r*2));
    for(let j=1;j<=n;j++){
      const px=l+(u-l)*j/n-x,py=t+(v-t)*j/n-y;
      ctx.moveTo(px+r,py);ctx.arc(px,py,r,0,Math.PI*2);
    }
  }
  ctx.clip();
  if(iz.silgi){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}
  else ctx.drawImage(kaynak,0,0);
  ctx.restore();
}
function izUygula(iz,bas=0){
  const {k,x,y}=F.bolge;
  if(!iz.asil&&!iz.silgi&&!F.guclu)F.guclu=temizle(k,'guclu');
  fircala(F.temiz,iz.asil?k:F.guclu,iz,x,y,bas);
}
function mercekCiz(tuval,c,x,y,olcek){
  const ctx=c.getContext('2d'),r=c.width/2;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(tuval,r-x*olcek,r-y*olcek,tuval.width*olcek,tuval.height*olcek);
  ctx.strokeStyle='#1753ca';ctx.lineWidth=2;ctx.beginPath();ctx.arc(r,r,9,0,7);ctx.stroke();
}
function kaliteYaz(){
  const k=seciliBolge().k,q=kalite(k),uyari=[];
  if(Math.max(k.width,k.height)<800)uyari.push(temizlik&&$('buyut').checked?'Kayıtta 2 kat büyütme açık.':'Düşük çözünürlük. Küçük işaretleri büyüteçle kontrol et.');
  if(temizlik&&$('kenar').checked&&F.kenarVar)uyari.push('Kenarı kontrol et. Silinen ayrıntıları Aslına döndür fırçasıyla geri alabilirsin.');
  if(temizlik&&F.desen)uyari.push('Ekran çizgileri azaltıldı. İnce yazılar için Hassas modunu da deneyebilirsin.');
  if(temizlik&&F.koyu)uyari.push('Koyu ekran algılandı. Açık yazılar korunuyor.');
  if(q.bulanik)uyari.push('Yazılar bulanık olabilir. Odağı kontrol et.');
  if(q.parlak)uyari.push('Parlama olabilir. Işığı kontrol et.');
  $('kalite').textContent=uyari.join(' ');
}
function aracSec(ad){
  isaretci=null;F.arac=ad;
  for(const b of document.querySelectorAll('[data-arac]'))b.setAttribute('aria-pressed',b.dataset.arac===ad);
  $('tuval').classList.toggle('isaret',!!ad);
  $('mercek').hidden=true;
  $('fircaBoy').hidden=!['asil','yerel','silgi'].includes(ad);
}
function durumGuncelle(){
  oneriListesi();
  $('izGeri').disabled=!F.izler.length;
  $('geometriGeri').disabled=!F.onceki;
  $('tumunuSec').disabled=C.l===0&&C.t===0&&C.r===1&&C.b===1;
}
function yeniTarama(){
  F.onceki=null;F.izler=[];F.sorular=null;F.guclu=null;
  $('yonAlan').hidden=true;$('yon').value='auto';
  $('egim').value=0;$('aci').value='0°';$('buyut').checked=$('kenar').checked=false;
  $('kivrim').value=0;$('kivrimDeger').value='0%';
  $('arka').checked=false;$('net').checked=false;$('renk').checked=true;
  aracSec('');
}
function donustur(c,alan,izler=[]){
  F.onceki={k:F.tuval,alan:{...C},izler:F.izler};
  F.izler=izler;F.sorular=null;aracSec('');goster(c,alan);
}
$('geometriGeri').onclick=()=>{
  if(!F.onceki)return;
  const {k,alan,izler}=F.onceki;
  F.onceki=null;F.izler=izler;F.sorular=null;aracSec('');goster(k,alan);
};
function izleriTasi(c,ileri){
  const {x,y,k}=F.bolge,izler=[];
  for(const iz of F.izler){
    let parca=null;
    for(const [a,b] of iz.noktalar){
      const u=a-x,v=b-y;
      if(u< -iz.r||v< -iz.r||u>k.width+iz.r||v>k.height+iz.r){parca=null;continue}
      const [l,t]=ileri.nokta(u,v);
      if(!Number.isFinite(l+t)||l< -iz.r||t< -iz.r||l>c.width+iz.r||t>c.height+iz.r){parca=null;continue}
      if(!parca){parca={...iz,noktalar:[]};izler.push(parca)}
      parca.noktalar.push([l,t]);
    }
  }
  donustur(c,undefined,izler);
}
$('perspektif').onclick=()=>{
  const k=seciliBolge().k,p=sayfaKoseleri(k);
  if(!p){mesaj('Dört kenar bulunamadı. Sayfayı koyu bir zeminde, çevresinde boşluk bırakarak çek.');return}
  const ileri={};izleriTasi(perspektif(k,p,ileri),ileri);mesaj('Perspektif düzeltildi. Kenarları kontrol et.');
};
$('kivrim').oninput=()=>{$('kivrimDeger').value=$('kivrim').value+'%'};
function kivir(oran){
  if(!oran){mesaj('Belirgin kıvrım bulunamadı. Kaydırıcıyla elle ayarlayabilirsin.');return}
  const ileri={};izleriTasi(kivrimDuzelt(seciliBolge().k,oran,ileri),ileri);
  $('kivrim').value=0;$('kivrim').oninput();
}
// Yalnızca dış kenara bağlı geniş bölgeleri maskele. Kâğıt içindeki
// çizgilerle bağlantıyı kesmek için bir piksellik dar geçişleri atla.
function kenarAyikla(k,c,yon="auto"){
  const {w,h,d,Y,yuzde}=tara(k,540);
  if(Math.min(w,h)<50)return false;
  const orta=yuzde(.75);
  if(orta<105)return false;
  const N=w*h,aday=new Uint8Array(N),maske=new Uint8Array(N),sira=new Int32Array(N);
  const renk=[];
  for(let i=0;i<N;i+=11)if(Y[i]>=orta-10)renk.push((d[4*i]-d[4*i+2])/(Y[i]+1));
  const ton=renk.sort((a,b)=>a-b)[renk.length>>1]||0;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const pay=Math.min(x/w,1-x/w,y/h,1-y/h);
    if(pay>.32)continue;
    if((yon==='sol'&&x>w*.32)||(yon==='sag'&&x<w*.68)||
       (yon==='ust'&&y>h*.32)||(yon==='alt'&&y<h*.68))continue;
    const sicak=(d[4*i]-d[4*i+2])/(Y[i]+1)-ton;
    const ten=sicak>.14&&d[4*i]>d[4*i+1]+11&&d[4*i+1]>=d[4*i+2]-6&&Y[i]<orta*.99;
    if(ten||Y[i]<orta*(pay>.21 ? .44 : .62))aday[i]=1;
  }
  let son=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;
    if(aday[i]+aday[i-1]+aday[i+1]+aday[i-w]+aday[i+w]!==5)continue;
    maske[i]=1;
    if(x===1||x===w-2||y===1||y===h-2){
      // Desenli bir şekli yalnızca koyu olduğu için kenardan silme.
      const n=x===1||x===w-2?w:1;
      if(Math.abs(Y[i]-Y[i-n])+Math.abs(Y[i]-Y[i+n])<18 &&
        (yon!=='auto'||Y[i]<orta*.23||(d[4*i]>d[4*i+1]+18&&d[4*i+1]>=d[4*i+2]&&Y[i]>orta*.58))){
        maske[i]=2;sira[son++]=i;
      }
    }
  }
  for(let a=0;a<son;a++){
    const i=sira[a];
    for(const j of [i-1,i+1,i-w,i+w])if(maske[j]===1){maske[j]=2;sira[son++]=j}
  }
  if(son<N*.001||son>N*.56)return false;
  const t=tv(w,h),ctx=t.getContext('2d');
  ctx.fillStyle='#fff';
  for(let i=0;i<son;i++)ctx.fillRect(sira[i]%w-2,Math.floor(sira[i]/w)-2,5,5);
  c.getContext('2d').drawImage(t,0,0,c.width,c.height);
  return true;
}
// Küçük kırpmalarda kayda giden pikselleri büyüt. Yeni yazı üretmez.
function ayrintiBuyut(k){
  const z=Math.min(2,1600/Math.max(k.width,k.height));
  if(z<=1)return k;
  const c=tv(k.width*z,k.height*z),x=c.getContext('2d');
  x.imageSmoothingQuality='high';x.drawImage(k,0,0,c.width,c.height);
  return baskiAyarla(c,false,true,true);
}
$('birlestir').onclick=()=>{
  if(!F?.sorular?.length)return;
  const a=F.sorular;
  alanSec({l:Math.min(...a.map(v=>v.l)),t:Math.min(...a.map(v=>v.t)),
    r:Math.max(...a.map(v=>v.r)),b:Math.max(...a.map(v=>v.b))});
  mesaj('Öneriler tek çerçevede. Şıkları ve kenarları kontrol et.');
};
function oneriListesi(){
  const alan=$('oneriler');alan.replaceChildren();
  $('birlestir').hidden=!F.sorular||F.sorular.length<2;
  if(!F.sorular||F.sorular.length<2){alan.hidden=true;return}
  alan.hidden=false;
  F.sorular.forEach((s,i)=>{
    const b=el('button',{type:'button',textContent:String(i+1)});
    b.setAttribute('aria-label',(i+1)+'. öneriyi seç');
    b.setAttribute('aria-pressed',['l','r','t','b'].every(a=>Math.abs(s[a]-C[a])<.0001));
    b.onclick=()=>{alanSec(s);F.oneri=(i+1)%F.sorular.length};
    alan.append(b);
  });
}
$('egim').oninput=()=>{$('aci').value=$('egim').value+'°'};
$('cevir').onclick=()=>{
  const d=Number($('egim').value);if(!d)return;
  const ileri={};izleriTasi(aciliDondur(seciliBolge().k,d,ileri),ileri);
  $('egim').value=0;$('egim').oninput();
};
$('otoKivir').onclick=()=>{
  const k=seciliBolge().k,m=satirModeli(k);
  if(!m){mesaj('Satırlar zaten düz ya da seçilemedi. Gerekirse eğimi elle ayarla.');return}
  const ileri={};izleriTasi(satirDuzelt(k,m,ileri),ileri);
  mesaj('Satırları ve şekilleri kontrol et. Gerekirse dönüşümü geri al.');
};
$('yon').onchange=$('kenar').onchange=()=>{
  $('yonAlan').hidden=!$('kenar').checked;
  yenileBaski();
  kaliteYaz();
  if($('kenar').checked&&!F.kenarVar)mesaj('Kenarda ayrılabilir bir nesne bulunamadı.');
};
$('buyut').onchange=()=>kaliteYaz();
// Sık tekrarlanan ekran çizgilerini düz kâğıt veya seyrek metinden ayır.
function ekranDeseni(k){
  const {w,h,Y}=tara(k,1200);
  let bolge=0,yogun=0;
  for(let y=2;y<h-26;y+=24)for(let x=2;x<w-26;x+=24){
    let n=0;
    for(let v=y;v<y+24;v++)for(let u=x;u<x+24;u++){
      const i=v*w+u;
      if(Math.abs(2*Y[i]-Y[i-1]-Y[i+1])>42||Math.abs(2*Y[i]-Y[i-w]-Y[i+w])>42)n++;
    }
    if(n>170)yogun++;
    bolge++;
  }
  return bolge>15&&yogun>bolge*.48;
}
function deseniAzalt(k){
  const w=k.width,h=k.height,c=tv(w,h),x=c.getContext('2d');
  const yaricap=sin(Math.max(w,h)/1300,.8,2.1);
  x.fillStyle='#fff';x.fillRect(0,0,w,h);
  x.filter='blur('+yaricap+'px)';x.drawImage(k,0,0);x.filter='none';
  return c;
}
function soruOner(k){
  const p=sayfaKoseleri(k);
  if(!p)return sorulariBul(temizle(k,'dengeli'),k);
  const harita={},duz=perspektif(k,p,harita);
  const s=sorulariBul(temizle(duz,'dengeli'),duz,true);
  return s.map(a=>{
    const noktalar=[[a.l,a.t],[a.l,a.b],[a.r,a.b],[a.r,a.t]].map(([u,v])=>harita.geri(u,v));
    const xs=noktalar.map(t=>t[0]/k.width),ys=noktalar.map(t=>t[1]/k.height);
    return {l:Math.max(0,Math.min(...xs)),r:Math.min(1,Math.max(...xs)),t:Math.max(0,Math.min(...ys)),b:Math.min(1,Math.max(...ys))};
  });
}

// Ekran fotoğraflarında başlık, şekil ve şıkları tek panelde tut.
function icerikKutusu(c,koyu=false){
  const {w,h,Y}=tara(c,800),sat=new Uint32Array(h),sut=new Uint32Array(w);
  const ax=Math.floor(.035*w),ay=Math.floor(.035*h);
  for(let y=ay;y<h-ay;y++)for(let x=ax;x<w-ax;x++)if(Y[y*w+x]<(koyu?100:155)){
    sat[y]++;sut[x]++;
  }
  function aralik(a,esik){
    let l=a.findIndex(v=>v>=esik),r=a.length-1;
    while(r>l&&a[r]<esik)r--;
    return [Math.max(0,l/a.length-.035),Math.min(1,(r+1)/a.length+.035)];
  }
  const [l,r]=aralik(sut,Math.max(2,h*(koyu ? .14 : .005)));
  const [t,b]=aralik(sat,Math.max(2,w*(koyu ? .14 : .005)));
  if(r-l<.15||b-t<.08||r-l>.99&&b-t>.99)return null;
  return {l,r,t,b};
}
function adayBul(k,ekran,desen){
  if(ekran){
    const alan=icerikKutusu(k,true);
    if(alan)return [alan];
  }
  const z=Math.min(1,900/Math.max(k.width,k.height)),c=tv(k.width*z,k.height*z);
  const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(desen?deseniAzalt(k):k,0,0,c.width,c.height);
  if(ekran){ctx.globalCompositeOperation='difference';ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)}
  if(desen){
    const alan=icerikKutusu(temizle(c,'oto'));if(alan)return [alan];
  }
  const aday=soruOner(c);
  if(!aday.length){
    const alan=icerikKutusu(temizle(c,'dengeli'));if(alan)return [alan];
  }
  return aday;
}

$('kivir').onclick=()=>kivir(Number($('kivrim').value)/100);
function alanSec(alan){
  C={...alan};yer();boya();kaliteYaz();durumGuncelle();
}
$('tumunuSec').onclick=()=>alanSec({l:0,t:0,r:1,b:1});
$('soruBul').onclick=()=>{
  if(!F.sorular){
    const k=F.tuval,ekran=koyuEkran(k)||$('seviye').value==='ekran';
    F.sorular=adayBul(k,ekran,!ekran&&ekranDeseni(k));F.oneri=0;
  }
  const n=F.sorular.length;
  if(!n){mesaj('Soru sınırı seçilemedi. Köşeleri elle sürükle.');return}
  alanSec(F.sorular[F.oneri]);
  mesaj(n>1?'Öneri '+(F.oneri+1)+' / '+n+' · Sonraki için tekrar dokun.':'Önerilen sınırları kontrol et.');
  F.oneri=(F.oneri+1)%n;
};
function yenileBaski(){F.temiz=null;boya()}
for(const id of ['arka','net','renk'])$(id).onchange=yenileBaski;
$('izGeri').onclick=()=>{F.izler.pop();yenileBaski();durumGuncelle()};
for(const b of document.querySelectorAll('[data-arac]'))b.onclick=()=>aracSec(F.arac===b.dataset.arac?'':b.dataset.arac);
const ekran=$('tuval'),cam=$('mercek');
let isaretci=null;
function dokun(e,ilk){
  const a=ekran.getBoundingClientRect(),sx=ekran.width/a.width,sy=ekran.height/a.height;
  const x=sin((e.clientX-a.left)*sx,0,ekran.width-1),y=sin((e.clientY-a.top)*sy,0,ekran.height-1);
  if(F.arac==='mercek'){
    cam.hidden=false;cam.style.left=x<ekran.width/2?'auto':'4px';cam.style.right=x<ekran.width/2?'4px':'auto';
    mercekCiz(ekran,cam,x,y,Math.max(1.5,8/sx));return;
  }
  if(!temizlik||!F.temiz)return;
  if(ilk){
    if(!F.izler.length)F.temiz=katman(F.temiz);
    F.izler.push({silgi:F.arac==='silgi',asil:F.arac==='asil',noktalar:[],r:Number($('kalinlik').value)*sx/2});
  }
  const iz=F.izler.at(-1);if(!iz)return;
  iz.noktalar.push([x,y]);izUygula(iz,iz.noktalar.length-1);
  ekran.getContext('2d').drawImage(F.temiz,F.bolge.x,F.bolge.y);
  durumGuncelle();
}
ekran.onpointerdown=e=>{
  if(!F?.arac||!e.isPrimary||e.button!==0)return;
  if(F.arac!=='mercek'){clearTimeout(kirpZamani);boya()}
  isaretci=e.pointerId;ekran.setPointerCapture(e.pointerId);dokun(e,true);
};
ekran.onpointermove=e=>{if(isaretci===e.pointerId&&F?.arac)dokun(e,false)};
ekran.onpointerup=ekran.onpointercancel=ekran.onlostpointercapture=()=>{isaretci=null;cam.hidden=true};
// Önizleme ve kayıt aynı piksel sınırlarını ve aynı işlenmiş tuvali kullanır.
function seciliBolge(){
  const k=F.tuval,w=k.width,h=k.height;
  const x=Math.min(w-1,Math.round(C.l*w)),y=Math.min(h-1,Math.round(C.t*h));
  const en=Math.max(1,Math.round(C.r*w)-x),boy=Math.max(1,Math.round(C.b*h)-y);
  const eski=F.bolge;
  if(eski&&eski.x===x&&eski.y===y&&eski.k.width===en&&eski.k.height===boy)return eski;
  F.temiz=F.guclu=null;
  let kaynak=k;
  if(en!==w||boy!==h){
    kaynak=tv(en,boy);
    kaynak.getContext('2d').drawImage(k,x,y,en,boy,0,0,en,boy);
  }
  return F.bolge={x,y,k:kaynak};
}
// Ekrandaki açık yazının kâğıt sanılıp silinmesini önle.
function koyuEkran(k){
  const {w,h,Y}=tara(k,300);
  let koyu=0,ters=0,n=0;
  for(let y=Math.max(3,Math.floor(h*.15));y<Math.min(h-3,h*.85);y++){
    for(let x=Math.max(3,Math.floor(w*.18));x<Math.min(w-3,w*.82);x++){
      const i=y*w+x;n++;
      if(Y[i]<89)koyu++;
      if(Y[i]>115&&Math.max(Y[i-3],Y[i+3])<89&&Y[i]-Math.max(Y[i-3],Y[i+3])>42)ters++;
    }
  }
  return koyu>n*.44&&ters>Math.max(5,n*.0006);
}
function etkin(){
  const {k}=seciliBolge();
  if(!temizlik)return k;
  if(!F.temiz){
    const mod=$('seviye').value;
    F.koyu=mod==='oto'&&koyuEkran(k);
    F.desen=mod==='oto'&&!F.koyu&&ekranDeseni(k);
    F.temiz=baskiAyarla(F.koyu||mod==='ekran'?katman(k):temizle(F.desen?deseniAzalt(k):k,mod),$('arka').checked,$('net').checked,$('renk').checked);
    F.kenarVar=$('kenar').checked&&kenarAyikla(k,F.temiz,$('yon').value);
    for(const iz of F.izler)izUygula(iz);
  }
  return F.temiz;
}
function boya(){
  clearTimeout(kirpZamani);
  $('temizle').setAttribute('aria-pressed',temizlik);
  $('rotus').hidden=$('ayar').hidden=!temizlik;
  $('kiyas').setAttribute('aria-pressed','false');
  const ctx=$('tuval').getContext('2d');
  ctx.drawImage(F.tuval,0,0);
  if(temizlik){
    const c=etkin();
    ctx.drawImage(c,F.bolge.x,F.bolge.y);
  }
}
let kirpZamani;
function kirpGuncelle(){
  clearTimeout(kirpZamani);
  if(!F?.tuval||F.mesgul)return;
  if(temizlik&&$('kiyas').getAttribute('aria-pressed')!=='true')boya();
  kaliteYaz();durumGuncelle();
}
$('temizle').onclick=()=>{temizlik=!temizlik;aracSec('');boya();kaliteYaz()};
$('seviye').onchange=()=>{F.sorular=null;oneriListesi();F.temiz=null;boya();kaliteYaz()};

// Karşılaştırma yalnızca önizlemeyi değiştirir. Kaydetme her zaman etkin() kullanır.
const kiyas=$('kiyas');
function asilGoster(){
  if(!F?.tuval||!temizlik||F.mesgul)return;
  kiyas.setAttribute('aria-pressed','true');
  $('tuval').getContext('2d').drawImage(F.tuval,0,0);
}
function kiyasBitir(){
  if(kiyas.getAttribute('aria-pressed')==='true'&&F?.tuval)boya();
}
kiyas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  kiyas.setPointerCapture(e.pointerId);asilGoster();
};
kiyas.onlostpointercapture=kiyas.onpointerup=kiyas.onpointercancel=kiyas.onblur=kiyasBitir;
kiyas.oncontextmenu=e=>e.preventDefault();
kiyas.onkeydown=e=>{
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)asilGoster()}
};
kiyas.onkeyup=e=>{if(e.key===' '||e.key==='Enter')kiyasBitir()};
window.addEventListener('blur',kiyasBitir);
function yer(){durumGuncelle();const s=$('cerceve').style,p=x=>x*100+'%';s.left=p(C.l);s.top=p(C.t);s.width=p(C.r-C.l);s.height=p(C.b-C.t);document.querySelectorAll('.tut').forEach((b,i)=>{b.style.left=p(C[UC[i][0]]);b.style.top=p(C[UC[i][1]])})}
function oyna(i,x,y){const[a,b]=UC[i];C[a]=a==='l'?sin(C.l+x,0,C.r-.06):sin(C.r+x,C.l+.06,1);C[b]=b==='t'?sin(C.t+y,0,C.b-.06):sin(C.b+y,C.t+.06,1);yer()}
UC.forEach((u,i)=>{const b=el('button',{type:'button',className:'tut'});b.setAttribute('aria-label',u[2]+' köşe, ok tuşlarıyla oynat');let p=null;
  b.onpointerdown=e=>{if(!F?.tuval)return;clearTimeout(kirpZamani);p=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{if(!p)return;const k=$('tuval').getBoundingClientRect();oyna(i,(e.clientX-p[0])/k.width,(e.clientY-p[1])/k.height);p=[e.clientX,e.clientY]};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(p){p=null;kirpGuncelle()}};
  b.onkeydown=e=>{const y={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];if(y){e.preventDefault();oyna(i,...y);clearTimeout(kirpZamani);kirpZamani=setTimeout(kirpGuncelle,180)}};
  $('sahne').append(b)});
$('dondur').onclick=()=>{const k=F.tuval,c=tv(k.height,k.width),x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(k,0,0);donustur(c,{l:1-C.b,t:C.l,r:1-C.t,b:C.r},F.izler.map(iz=>({...iz,noktalar:iz.noktalar.map(([x,y])=>[k.height-y,x])})))};
$('atla').onclick=()=>siradaki();
async function kucult(){
  const secim=etkin(),k=temizlik&&$('buyut').checked?ayrintiBuyut(secim):secim,w=k.width,h=k.height;
  // Küçük üs ve noktalara yer bırak. Dosya sınırına önce kaliteyi,
  // gerekiyorsa çözünürlüğü kademeli azaltarak uy.
  let m=Math.min(2048,Math.max(w,h));
  for(;;){
    const z=m/Math.max(w,h),c=z===1?k:tv(w*z,h*z);
    if(c!==k){
      const ctx=c.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(k,0,0,c.width,c.height);
    }
    for(const q of [.93,.86,.78,.68]){
      const u=c.toDataURL('image/jpeg',q);
      if(u.length<=560000)return {u,en:c.width,boy:c.height};
    }
    m=Math.max(1,Math.floor(m*.84));
  }
}
$('kaydet').onclick=async()=>{
  const f=F;if(!f||f.mesgul)return;const b={durum:f.durum,ders:f.ders,konu:$('konu').value.trim(),kaynak:$('kaynak').value.trim(),not:$('notu').value.trim()};
  $('fu').textContent=!b.durum?'Yanlış mı boş mu, seç.':!b.ders?'Dersi seç.':!b.konu?'Konuyu yaz.':'';if($('fu').textContent)return;
  f.mesgul=true;const ad=$('kaydet').textContent;$('kaydet').textContent='Kaydediliyor…';$('kaydet').disabled=$('fk').disabled=true;$('kirp').inert=$('alanlar').inert=true;
  let bitti=false;
  try{
    await Drive.hazirla();
    if(f.id){degis(await cagir('guncelle',f.id,b));bitti=true}
    else{const r=await kucult(),y=await cagir('ekle',{...b,en:r.en,boy:r.boy},r.u,f.anahtar,f.tekrar);R.set(y.id,blobla(r.u.split(',')[1]));surum++;K=[y,...K.filter(x=>x.id!==y.id)];hazir=true;ciz();bitti=true}
  }catch(e){f.tekrar=true;$('fu').textContent='Kaydedilemedi. '+hataY(e)}
  finally{f.mesgul=false;$('kaydet').textContent=ad;$('kaydet').disabled=$('fk').disabled=false;$('kirp').inert=$('alanlar').inert=false}
  if(!bitti)return;
  if(f.id){F=null;$('form').close();mesaj('Değişiklikler kaydedildi');ac(f.id);return}
  f.tuval=null;if(f.kuyruk.length){$('konu').value=$('notu').value='';mesaj('Kaydedildi, sıradaki fotoğraf');siradaki()}else{F=null;$('form').close();mesaj('Kaydedildi')}
};
addEventListener('paste',e=>{const l=[...(e.clipboardData?.files||[])];if(l.length&&!$('bak').open){e.preventDefault();al(l)}});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(!$('bak').open)al([...e.dataTransfer.files])});

/* Büyük görünüm */
let acik='',liste=[];
function ac(id){
  if(!$('bak').open)liste=gorunen().map(x=>x.id);if(!liste.includes(id))liste=[id];
  const x=K.find(y=>y.id===id);if(!x)return;acik=id;onaySil($('sil'));
  $('bb').textContent=x.konu||'Konu yok';$('bu').textContent='';$('buyuk').className='';koy($('buyuk'),id,x.ders+' sorusu: '+x.konu);
  const p=[el('p',{},el('span',{className:'ders',textContent:x.ders})),el('p',{textContent:(x.durum==='bos'?'Boş bıraktın':'Yanlış yaptın')+(x.kaynak?' · '+x.kaynak:'')+' · '+tarih(x.tarih)})];if(x.not)p.push(el('p',{textContent:x.not}));
  $('bilgi').replaceChildren(...p);$('bilgi').style.setProperty('--renk',RENK[x.ders]||'var(--soluk)');
  $('coz').textContent=x.cozuldu?'Tekrar çözüleceklere al':'Bu soruyu çözdüm';
  const i=liste.indexOf(id);$('once').disabled=i<1;$('sonra').disabled=i>=liste.length-1;
  if(!$('bak').open)$('bak').showModal();$('bak').scrollTop=0;
}
const git=n=>{const y=liste[liste.indexOf(acik)+n];if(y)ac(y)};
$('once').onclick=()=>git(-1);$('sonra').onclick=()=>git(1);$('bk').onclick=()=>$('bak').close();
$('bak').onkeydown=e=>{if(e.key==='ArrowLeft')git(-1);if(e.key==='ArrowRight')git(1)};
$('buyuk').onclick=e=>{if(e.target.tagName==='IMG')$('buyuk').classList.toggle('yakin')};
async function islem(dugme,f){const id=acik,b=$(dugme);b.disabled=true;$('bu').textContent='';try{await f(id)}catch(e){if(acik===id)$('bu').textContent=hataY(e)}finally{b.disabled=false}}
$('coz').onclick=()=>islem('coz',async id=>{const y=await cagir('guncelle',id,{cozuldu:!K.find(x=>x.id===id).cozuldu});degis(y);if(acik===id&&$('bak').open)ac(id);mesaj(y.cozuldu?'Çözüldü olarak işaretlendi':'Tekrar çözüleceklere alındı')});
$('duz').onclick=()=>{const x=K.find(y=>y.id===acik);$('bak').close();formAc(x)};
$('sil').onclick=()=>{if(onay($('sil'),'Silmeyi onayla'))islem('sil',async id=>{await cagir('sil',id);surum++;K=K.filter(x=>x.id!==id);ciz();if(acik===id)$('bak').close();mesaj('Silindi. Silinenler bölümünden geri yükleyebilirsin.')})};
$('indir').onclick=()=>islem('indir',async id=>{const x=K.find(y=>y.id===id),a=el('a',{href:await resim(id),download:[x.ders,x.konu].join(' - ')+'.jpg',target:'_self'});document.body.append(a);a.click();a.remove()});
/* Silinenler: Drive çöp kutusundaki sorular */
let copNo=0;
const kalan=x=>{if(!x)return '';const g=Math.ceil((Date.parse(x)+30*864e5-Date.now())/864e5);return g>1?g+' gün içinde kalıcı silinir':'Bugün kalıcı silinebilir'};
const copBos=()=>$('copL').replaceChildren(el('p',{textContent:'Silinen soru yok.'}));
async function copAc(){
  const n=++copNo;$('cu').textContent='';$('copL').replaceChildren(el('p',{textContent:'Yükleniyor…'}));
  if(!$('cop').open)$('cop').showModal();
  try{const l=await cagir('silinenler');if(n!==copNo)return;if(l.length)$('copL').replaceChildren(...l.map(copSatir));else copBos()}
  catch(e){if(n===copNo){$('copL').replaceChildren();$('cu').textContent=hataY(e)}}
}
function copSatir(x){
  const r=el('span',{className:'resim'}),b=el('button',{type:'button',textContent:'Geri yükle'});
  b.setAttribute('aria-label','Geri yükle: '+(x.konu||'Konu yok'));koy(r,x.id,x.ders+' sorusu: '+x.konu);
  const s=el('div',{className:'satir'},r,el('div',{},el('span',{className:'ders',textContent:x.ders||'Ders yok'}),el('span',{className:'konu',textContent:x.konu||'Konu yok'}),el('span',{className:'alt',textContent:kalan(x.silindi)})),b);
  s.style.setProperty('--renk',RENK[x.ders]||'var(--soluk)');
  b.onclick=async()=>{
    b.disabled=true;b.textContent='Geri yükleniyor…';$('cu').textContent='';
    try{const y=await cagir('geriYukle',x.id);surum++;K=[y,...K.filter(k=>k.id!==y.id)].sort((a,c)=>a.tarih<c.tarih?1:-1);ciz();s.remove();if(!$('copL').children.length)copBos();$('ck').focus();mesaj('Geri yüklendi')}
    catch(e){b.disabled=false;b.textContent='Geri yükle';$('cu').textContent='Geri yüklenemedi. '+hataY(e)}
  };
  return s;
}
$('ck').onclick=()=>$('cop').close();$('cop').onclose=()=>copNo++;

/* Açılış */
function disari(uyari){acikOturum=false;document.body.classList.add('disari');$('giris').hidden=false;$('ozet').textContent='';$('giru').textContent=uyari||''}
$('girB').onclick=()=>{$('girY').textContent='Google açılıyor…';Drive.gir(false)};
const yaziyiAl=()=>$('girY').textContent='Google ile gir';addEventListener('pageshow',yaziyiAl);addEventListener('focus',yaziyiAl);
if(top!==self)disari('Soru Arşivim başka bir sayfanın içinde açılmaz.');
else{
  const d=Drive.basla();
  if(d==='hazir'){
    acikOturum=true;
    try{const y=JSON.parse(sessionStorage.getItem('soru-yer'));sessionStorage.removeItem('soru-yer');if(y){ders=y.ders;durum=y.durum;$('ara').value=y.ara;yenile(true).then(()=>scrollTo(0,y.y))}else yenile(true)}catch(e){yenile(true)}
  }else if(d==='pencere')document.body.replaceChildren(el('p',{textContent:'Giriş tamamlanıyor. Bu pencere kapanmazsa kapatıp Soru Arşivim\'e dönebilirsin.',style:'padding:24px'}));
  else if(d==='izin')disari(HATA.izin);
  else if(d==='cikis')disari();
}
}
