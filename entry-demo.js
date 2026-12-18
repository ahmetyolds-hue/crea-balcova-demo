
(()=>{'use strict';
const D=window.CreaDemo, type=document.body.dataset.portal, $=id=>document.getElementById(id);
const session='CREA_PUBLIC_DEMO_MEMBER_V1';
const email=v=>v.trim().toLowerCase();
const allowedName=v=>v.length>0&&v.length<=29&&/[\p{L}]/u.test(v)&&/^[\p{L}\p{M} .’'-]+$/u.test(v);
const loginFor=m=>m.portal?.email || ('uye'+String(m.id).padStart(3,'0')+'@example.com');
const previewTest={address:'test@test.com',password:'test123'};
const sampleSecret=m=>'K'+String(m.id).padStart(3,'0')+'A7';
const withState=async fn=>{
 const work=()=>fn(D.load());
 return navigator.locks?.request ? navigator.locks.request(D.key,work) : work();
};
function readSession(){try{return JSON.parse(sessionStorage.getItem(session))}catch{return null}}
function current(s=D.load()){
 const p=readSession();if(!p||p.until<Date.now())return null;
 const m=D.find(s,p.id), auth=m?.portal?.auth;
 if(!m||(!auth&&(m.id>50||p.mark!=='sample'))||(auth&&(auth.salt!==p.mark||(auth.temp&&auth.expiry<=Date.now()))))return null;
 return m;
}
function begin(m){
 const a=m.portal?.auth, until=Math.min(Date.now()+8*3600000,a?.temp?a.expiry:Infinity);
 sessionStorage.setItem(session,JSON.stringify({id:m.id,mark:a?.salt||'sample',until}));window.dispatchEvent(new Event('crea-demo-change'));
}
function end(){sessionStorage.removeItem(session);window.dispatchEvent(new Event('crea-demo-change'))}
window.CreaPortal=Object.freeze({current,end,loginFor});
if(!type)return;
function message(s){$('portal-status').textContent=s}
function action(id,fn){$(id).addEventListener('submit',async e=>{
 e.preventDefault();const b=e.submitter||e.currentTarget.querySelector('button[type=submit]');if(b.disabled)return;
 b.disabled=true;try{await fn()}catch{const el=$('portal-status');el.textContent='Bu işlem tarayıcıda tamamlanamadı. Tekrar dene.'}finally{b.disabled=false}
})}
const text=new TextEncoder(), hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const salt=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
async function hash(secret,s){
 const key=await crypto.subtle.importKey('raw',text.encode(secret),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:text.encode(s),iterations:120000,hash:'SHA-256'},key,256));
}
async function authFor(secret,temp=false){
 const s=salt();return {salt:s,hash:await hash(secret,s),temp,expiry:temp?Date.now()+86400000:0};
}
function write(s,m){
 return D.save({...s,members:s.members.map(x=>x.id===m.id?m:x)});
}
function portalOf(m){
 const words=m.name.split(' ');
 return {first:words.shift(),last:words.join(' '),phone:'',email:loginFor(m),...m.portal};
}
async function matches(m,secret){
 const a=m.portal?.auth;
 if(!a)return m.id<=50&&secret===sampleSecret(m);
 return (!a.temp||a.expiry>Date.now())&&await hash(secret,a.salt)===a.hash;
}
function newPassword(value,old){return value.length>=12&&value.length<=128&&value!==old}
if(type==='login'){
 $('signin').querySelector('button[type=submit]').disabled=false;
 $('reveal').addEventListener('click',()=>{const input=$('login-pass'),show=input.type==='password';input.type=show?'text':'password';$('reveal').setAttribute('aria-pressed',String(show));$('reveal').textContent=show?'Gizle':'Göster'});
 $('fill-test')?.addEventListener('click',()=>{
  $('login-email').value=previewTest.address;
  $('login-pass').value=previewTest.password;
  message('Test bilgileri hazır. Giriş yap düğmesine dokun.');
  $('signin').querySelector('button[type=submit]').focus();
 });
 action('signin',async()=>{
  const login=email($('login-email').value), pw=$('login-pass').value;
  if(login!==previewTest.address||pw!==previewTest.password){message('Yalnızca ekranda gösterilen demo hesabıyla giriş yap.');return}
  let m=D.load().members.find(x=>loginFor(x)===login);
  if(!m&&login===previewTest.address&&pw===previewTest.password){
   m=await withState(async s=>{
    const existing=s.members.find(x=>loginFor(x)===login||x.portal?.atlasTest===true);
    if(existing)return loginFor(existing)===login?existing:null;
    if(s.members.length>=D.maxMembers)return null;
    const now=D.today(), first='Atlas',last='Deneme';
    const test={id:s.seq,name:first+' '+last,expiry:D.months(now,12),start:now,prepaid:true,
     portal:{first,last,phone:'',email:login,atlasTest:true,auth:await authFor(pw,false)}};
    if(!D.save({...s,seq:s.seq+1,members:[...s.members,test]})){
     throw new Error('Storage unavailable');
    }
    return test;
   });
  }
  if(!m||!await matches(m,pw)){message('E-posta veya şifre geçersiz; geçici şifre de süresi dolmuş olabilir.');return}
  begin(m);location.assign("./profil.html");
 });
}
if(type==='profile'){
 let proof=null;
 const loadProfile=()=>{
  const m=current();if(!m){message('Profilini açmak için üye girişi yap.');$('profile-form').hidden=true;$('change-area').hidden=true;$('profile-exit').hidden=true;
   const a=document.createElement('a');a.href='./uye-girisi.html';a.textContent='Üye girişine git';$('portal-status').after(a);return}
  const p=portalOf(m);for(const k of ['first','last','phone','email'])$('profile-'+k).value=p[k];
  $('profile-form').hidden=false;$('profile-email').readOnly=Boolean(m.portal?.atlasTest);$('change-area').hidden=Boolean(m.portal?.atlasTest);$('profile-exit').hidden=false;
 };
 $('profile-exit').addEventListener('click',()=>{end();location.assign('./uye-girisi.html')});
 function clearVerify(){proof=null;$('verify-form').hidden=true;$('verify-code').value=''}
 $('cancel-verify').addEventListener('click',()=>{clearVerify();loadProfile();message('E-posta değişikliği iptal edildi.');$('profile-email').focus()});
 action('profile-form',()=>withState(s=>{
  const m=current(s);if(!m){message('Oturum sona erdi. Yeniden giriş yap.');return}
  const base=portalOf(m), first=$('profile-first').value.trim(),last=$('profile-last').value.trim(),phone=$('profile-phone').value.trim(),next=m.portal?.atlasTest?base.email:email($('profile-email').value);
  if(!allowedName(first)||!allowedName(last)){message('Geçerli bir örnek ad ve soyad gir.');return}
  if(phone&&!/^0500000[0-9]{4}$/.test(phone.replace(/[ ()-]/g,''))){message('GSM için yalnızca 0500 000 ile başlayan örnek numara kullan.');return}
  if(s.members.some(x=>x.id!==m.id&&loginFor(x)===next)){message('Bu örnek adres başka bir üyede kayıtlı.');return}
  if(!write(s,{...m,name:first+' '+last,portal:{...base,first,last,phone}})){message('Tarayıcı kayda izin vermedi.');return}
  clearVerify();
  if(next===base.email){message('Profil kaydedildi.');return}
  const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
  proof={code,next,id:m.id,old:base.email,until:Date.now()+300000};
  $('verify-instruction').textContent='Önizleme kodu: '+code+'. E-posta gönderilmedi. Bu kod beş dakika geçerli.';
  $('verify-form').hidden=false;message('Profil kaydedildi. E-posta doğrulama bekliyor.');$('verify-code').focus();
 }));
 action('verify-form',()=>withState(s=>{
  const m=current(s), p=proof;
  if(!m||!p||p.id!==m.id||p.old!==loginFor(m)||p.until<Date.now()){clearVerify();message('Doğrulama sona erdi. Yeni adresi yeniden kaydet.');return}
  if($('verify-code').value!==p.code){message('Doğrulama kodu eşleşmedi.');return}
  if(s.members.some(x=>x.id!==m.id&&loginFor(x)===p.next)){clearVerify();message('Bu örnek adres artık kullanımda.');return}
  if(!write(s,{...m,portal:{...portalOf(m),email:p.next}})){message('Tarayıcı kayda izin vermedi.');return}
  clearVerify();loadProfile();message('E-posta doğrulandı. Bir sonraki girişte yeni adresini kullan.');$('profile-email').focus();
 }));
 action('change-pass',()=>withState(async s=>{
  const m=current(s),old=$('previous-pass').value,value=$('profile-pass').value;
  if(m?.portal?.atlasTest){message('Demo şifresi değiştirilemez.');return}
  if(!m||!await matches(m,old)){message('Mevcut şifre eşleşmedi veya oturum sona erdi.');return}
  if(!newPassword(value,old)){message('Mevcut şifrenden farklı, en az 12 karakterli bir şifre seç.');return}
  const x={...m,portal:{...portalOf(m),auth:await authFor(value)}};
  if(!write(s,x)){message('Tarayıcı kayda izin vermedi.');return}
  begin(x);$('change-pass').reset();$('change-area').open=false;message('Şifren güncellendi.');
 }));
 loadProfile();
}
})();
