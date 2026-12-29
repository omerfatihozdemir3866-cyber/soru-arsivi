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
  clearTimeout(kirpZamani);const f=F;f.tuval=f.temiz=f.bolge=null;f.aciliyor=true;$('fu0').textContent='';
  while(f.kuyruk.length){const d=f.kuyruk.shift();f.sira++;const u=URL.createObjectURL(d);
    try{const m=new Image();m.src=u;await m.decode();if(F!==f)return;const q=Math.min(1,2600/Math.max(m.naturalWidth,m.naturalHeight)),c=tv(m.naturalWidth*q,m.naturalHeight*q),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);
      f.aciliyor=false;f.anahtar=kimlik();f.tekrar=false;$('secim').hidden=true;$('kirp').hidden=$('alanlar').hidden=false;baslik();goster(c);$('form').scrollTop=0;return}
    catch(e){if(F!==f)return;$('fu0').textContent='"'+d.name+'" açılamadı. JPG ya da PNG olarak dene.'}
    finally{URL.revokeObjectURL(u)}}
  f.aciliyor=false;f.toplam=f.sira=0;baslik();$('secim').hidden=false;$('kirp').hidden=$('alanlar').hidden=true;
}
let C;const UC=[['l','t','Sol üst'],['r','t','Sağ üst'],['l','b','Sol alt'],['r','b','Sağ alt']],sin=(v,a,b)=>Math.max(a,Math.min(b,v));
function goster(c,alan={l:0,t:0,r:1,b:1}){F.tuval=c;F.temiz=F.bolge=null;C=alan;$('tuval').width=c.width;$('tuval').height=c.height;boya();yer()}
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
  if((oto||(mod==='kalem'||mod==='hassas'))&&!analiz.parazit)analiz.parazit=parazitHaritasi(Y,w,h,harita);
  const kalem=mod==='kalem',hassas=mod==='hassas'||kalem,guclu=mod==='guclu';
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
// Önizleme ve kayıt aynı piksel sınırlarını ve aynı işlenmiş tuvali kullanır.
function seciliBolge(){
  const k=F.tuval,w=k.width,h=k.height;
  const x=Math.min(w-1,Math.round(C.l*w)),y=Math.min(h-1,Math.round(C.t*h));
  const en=Math.max(1,Math.round(C.r*w)-x),boy=Math.max(1,Math.round(C.b*h)-y);
  const eski=F.bolge;
  if(eski&&eski.x===x&&eski.y===y&&eski.k.width===en&&eski.k.height===boy)return eski;
  F.temiz=null;
  let kaynak=k;
  if(en!==w||boy!==h){
    kaynak=tv(en,boy);
    kaynak.getContext('2d').drawImage(k,x,y,en,boy,0,0,en,boy);
  }
  return F.bolge={x,y,k:kaynak};
}
function etkin(){
  const {k}=seciliBolge();
  if(!temizlik)return k;
  if(!F.temiz)F.temiz=temizle(k,$('seviye').value);
  return F.temiz;
}
function boya(){
  clearTimeout(kirpZamani);
  $('temizle').setAttribute('aria-pressed',temizlik);
  $('ayar').hidden=!temizlik;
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
  if(F?.tuval&&temizlik&&!F.mesgul&&$('kiyas').getAttribute('aria-pressed')!=='true')boya();
}
$('temizle').onclick=()=>{temizlik=!temizlik;boya()};
$('seviye').onchange=()=>{F.temiz=null;boya()};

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
function yer(){const s=$('cerceve').style,p=x=>x*100+'%';s.left=p(C.l);s.top=p(C.t);s.width=p(C.r-C.l);s.height=p(C.b-C.t);document.querySelectorAll('.tut').forEach((b,i)=>{b.style.left=p(C[UC[i][0]]);b.style.top=p(C[UC[i][1]])})}
function oyna(i,x,y){const[a,b]=UC[i];C[a]=a==='l'?sin(C.l+x,0,C.r-.06):sin(C.r+x,C.l+.06,1);C[b]=b==='t'?sin(C.t+y,0,C.b-.06):sin(C.b+y,C.t+.06,1);yer()}
UC.forEach((u,i)=>{const b=el('button',{type:'button',className:'tut'});b.setAttribute('aria-label',u[2]+' köşe, ok tuşlarıyla oynat');let p=null;
  b.onpointerdown=e=>{if(!F?.tuval)return;clearTimeout(kirpZamani);p=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{if(!p)return;const k=$('tuval').getBoundingClientRect();oyna(i,(e.clientX-p[0])/k.width,(e.clientY-p[1])/k.height);p=[e.clientX,e.clientY]};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(p){p=null;kirpGuncelle()}};
  b.onkeydown=e=>{const y={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key];if(y){e.preventDefault();oyna(i,...y);clearTimeout(kirpZamani);kirpZamani=setTimeout(kirpGuncelle,180)}};
  $('sahne').append(b)});
$('dondur').onclick=()=>{const k=F.tuval,c=tv(k.height,k.width),x=c.getContext('2d');x.translate(c.width,0);x.rotate(Math.PI/2);x.drawImage(k,0,0);goster(c,{l:1-C.b,t:C.l,r:1-C.t,b:C.r})};
$('atla').onclick=()=>siradaki();
async function kucult(){
  const k=etkin(),w=k.width,h=k.height;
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
