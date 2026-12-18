(function () {
'use strict';
const key='CREA_PUBLIC_DEMO_DATA_V1', tz='Europe/Istanbul', maxMembers=100, maxBookings=1000;
const first='Duru Kerem Bade Aras Nehir Mert İdil Bora İpek Efe Elif Tuna Lara Deniz Selin Alp Melis Kuzey Ekin Emir Beren Rüzgar Defne Ozan Güneş Batı Ceren Koray Azra Kaan Naz Irmak Arya Burak Ece Sinan Ela Baran Maya Yaman Sude Alaz Derin Cem Nil Volkan Serra Kağan Ada Cemre'.split(' ');
const last='Gölpınar Taşova Sarıyel Günışık Çamören Kayalan Söğütlü Aydereli Esinyurt Uluçay Akserin Dalören Yelöz Günova Ardıçlı Gökpınar Ilgazlı Koralp Sazgül Denizova Gülören Özderen Akarsu Çakırbey Başpınar Sedefli Kırlangıç Yalınsoy Kurudere Okyaz Kumsal Işıksoy Çamaltı Ilısal Bozdağlı Keskinay Gökyel Beyazsu Demiriz Yazgöl Onarkın Ayören Kervancı Koruöz Vadiören Gölören Selkaya Kavaklı İnceyol Gökdal'.split(' ');
const formatter=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:tz});
function now(){const p=Object.fromEntries(formatter.formatToParts(new Date()).map(x=>[x.type,x.value]));return {day:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute}}
const today=()=>now().day;
function date(iso,days=0){const [y,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+days,12))}
const isoDate=d=>d.toISOString().slice(0,10);
const days=(iso,n)=>isoDate(date(iso,n));
function months(iso,n){const [y,m,d]=iso.split('-').map(Number);return isoDate(new Date(Date.UTC(y,m-1+n,Math.min(d,new Date(Date.UTC(y,m+n,0)).getUTCDate()),12)))}
const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(+date(s))&&isoDate(date(s))===s;
const times=Array.from({length:14},(_,i)=>String(i+8).padStart(2,'0')+':00');
const end=t=>String(Number(t.slice(0,2))+1).padStart(2,'0')+':00';
const past=(d,t,c=now())=>d<c.day||(d===c.day&&t<c.time);
const open=(b,c=now())=>b.day>c.day||(b.day===c.day&&c.time<end(b.time));
const code=id=>'DEMO-'+String(id).padStart(3,'0');
const labels={active:'Aktif',due:'Yenileme yaklaşıyor',expired:'Süresi doldu',unpaid:'Peşin ödeme yok'};
const eligible=(m,c=today())=>Boolean(m?.prepaid&&m.expiry>=c);
const status=(m,c=today())=>m.expiry<c?'expired':!m.prepaid?'unpaid':months(m.expiry,-1)<=c?'due':'active';
function seed(d=today()){
 return {seq:51,members:first.map((fn,i)=>{
  const expiry=i<45?days(d,65+i*6):i<48?days(d,[7,14,23][i-45]):days(d,[-6,-18][i-48]);
  return {id:i+1,name:fn+' '+last[i],expiry,start:months(expiry,-12),prepaid:true};
 }),bookings:[],cancelled:[]};
}
function read(){
 try{
  const r=JSON.parse(localStorage.getItem(key));if(!r||!Array.isArray(r.members)||!Array.isArray(r.bookings)||!Number.isSafeInteger(r.seq))return null;
  const seen=new Set();
  const members=r.members.filter(m=>m&&Number.isSafeInteger(m.id)&&m.id>0&&m.id<100000&&typeof m.name==='string'&&m.name.length<=60&&m.name.trim().includes(' ')&&valid(m.expiry)&&valid(m.start)&&m.start<=m.expiry&&typeof m.prepaid==='boolean'&&!seen.has(m.id)&&seen.add(m.id)).slice(0,maxMembers);
  if(members.length<50)return null;
  const ids=new Set(members.map(m=>m.id)),slots=new Set();
  const validBooking=b=>b&&ids.has(b.member)&&ids.has(b.opponent)&&b.member!==b.opponent&&b.venue===0&&Number.isInteger(b.court)&&b.court>=0&&b.court<5&&valid(b.day)&&times.includes(b.time);
  const bookings=r.bookings.filter(b=>validBooking(b)&&!slots.has([b.day,b.time,b.court].join('|'))&&slots.add([b.day,b.time,b.court].join('|'))).slice(-maxBookings);
  const cancelled=Array.isArray(r.cancelled)?r.cancelled.filter(b=>validBooking(b)&&Number.isFinite(b.cancelledAt)).slice(-maxBookings):[];
  return {members,bookings,cancelled,seq:Math.max(r.seq,...members.map(m=>m.id+1))};
 }catch{return null}
}
function save(state){try{localStorage.setItem(key,JSON.stringify(state));window.dispatchEvent(new Event('crea-demo-change'));return true}catch{return false}}
function load(){const r=read();if(r)return r;const s=seed();save(s);return s}
const find=(state,id)=>state.members.find(m=>m.id===id);
const lock=(state,id,c=now())=>state.bookings.find(b=>(b.member===id||b.opponent===id)&&open(b,c));
const bookingKey=b=>b.id||[b.member,b.opponent,b.court,b.day,b.time].join('|');
const forMember=(b,id)=>b.member===id||b.opponent===id;
function serialize(action){
 return navigator.locks?.request ? navigator.locks.request(key,action) : Promise.resolve().then(action);
}
function cancel(keyToRemove,sessionMember){
 return serialize(()=>{
  const state=read();if(!state)return {ok:false,reason:'storage'};
  const m=sessionMember(state);if(!m)return {ok:false,reason:'login'};
  const b=state.bookings.find(b=>bookingKey(b)===keyToRemove&&forMember(b,m.id));
  if(!b||!open(b))return {ok:false,reason:'missing'};
  const next={...state,bookings:state.bookings.filter(x=>x!==b),cancelled:[...state.cancelled,{...b,cancelledAt:Date.now()}].slice(-maxBookings)};
  return save(next)?{ok:true,b}:{ok:false,reason:'storage'};
 });
}
const mask=name=>name.trim().split(/\s+/).map(s=>Array.from(s).slice(0,2).join('')+'**').join(' ');
const demoName=id=>'Çağrı Deneme'+String(id).padStart(3,'0');
window.CreaDemo=Object.freeze({key,maxMembers,maxBookings,now,today,date,days,months,valid,times,end,past,open,code,labels,eligible,status,seed,read,save,load,find,lock,bookingKey,forMember,serialize,cancel,mask,demoName});
})();