import 'dotenv/config';
import {mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const base='http://localhost:'+(process.env.PORT||3000);
let cookie='';
async function api(route,options={}){const r=await fetch(base+route,{...options,headers:{'Content-Type':'application/json',cookie}});if(!r.ok)throw Error(route+' HTTP '+r.status);if(route==='/api/login')cookie=r.headers.get('set-cookie').split(';')[0];return r.json()}
await api('/api/login',{method:'POST',body:JSON.stringify({username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD})});
try{
 const before=await api('/api/state');
 const backupDir=await mkdtemp(path.join(tmpdir(),'asian-wolves-before-demo-'));
 await writeFile(path.join(backupDir,'state.json'),JSON.stringify(before,null,2));
 const state=structuredClone(before.state);
 const prefix='aw-demo-';
 const append=(key,item)=>{if(!state[key].some(x=>x.id===item.id))state[key].push(item)};
 const plans=[{id:prefix+'mma',name:'MMA / Oylik',price:450000,months:1},{id:prefix+'boxing',name:'Boks / Oylik',price:350000,months:1},{id:prefix+'junior',name:'Yoshlar / Oylik',price:300000,months:1}];
 for(const p of plans)append('plans',p);
 const groups=['MMA Kattalar 18:00','Boks 19:30','MMA Yoshlar 16:00','K-1 20:00','MMA Ertalab 07:00'];
 const first=['Azizbek','Sardor','Javohir','Bekzod','Shahzod','Diyor','Temur','Islom','Bobur','Sanjar','Asadbek','Oybek','Jamshid','Akmal','Abdulloh','Muhammad','Alisher','Rustam','Sherzod','Davron','Jasur','Nodir','Ulugbek','Farruh','Miraziz'];
 const last=['Karimov','Tursunov','Rahimov','Abdullayev','Aliyev','Yusupov','Nazarov','Ergashev','Mamatov','Saidov'];
 const until='2026-12-14';
 for(let i=0;i<50;i++){
  const id=prefix+'student-'+String(i+1).padStart(2,'0'),g=i%5,p=plans[g===1?1:g===2?2:0];
  append('students',{id,name:first[i%25]+' '+last[Math.floor(i/5)%10],phone:'',group:groups[g],note:'DEMO: UI va hisobot sinovi uchun suniy malumot.'});
  for(const month of ['2026-11','2026-12']){
   if(month==='2026-12'&&i%7===0)continue;
   append('memberships',{id:prefix+'membership-'+i+'-'+month,studentId:id,planId:p.id,start:month+'-01',end:month==='2026-11'?'2026-11-30':'2026-12-31',price:p.price,visits:0});
   const paid=i%9===0?0:i%6===0?p.price/2:p.price;
   if(paid>0)append('payments',{id:prefix+'payment-'+i+'-'+month,studentId:id,day:month+'-'+String(1+i%8).padStart(2,'0'),amount:paid,method:['Naqd','Karta','O‘tkazma'][i%3]});
  }
  let d=new Date('2026-11-01T12:00:00Z');
  while(d.toISOString().slice(0,10)<=until){
   const day=d.toISOString().slice(0,10),weekday=d.getUTCDay();
   const scheduled=g%2===0?[1,3,5]:[2,4,6];
   if(scheduled.includes(weekday)&&!(day.startsWith('2026-12')&&i%7===0))append('attendance',{id:prefix+'attendance-'+i+'-'+day,studentId:id,day,status:(i+d.getUTCDate())%8===0?'Kelmadi':'Keldi'});
   d.setUTCDate(d.getUTCDate()+1);
  }
 }
 const saved=await api('/api/state',{method:'PUT',body:JSON.stringify({state,revision:before.revision})});
 const after=await api('/api/state');
 for(const key of ['students','plans','memberships','payments','attendance'])for(const original of before.state[key])if(!after.state[key].some(x=>JSON.stringify(x)===JSON.stringify(original)))throw Error('Original record changed: '+key);
 const summary={backup:path.join(backupDir,'state.json'),revision:saved.revision,totalStudents:after.state.students.length,demoStudents:after.state.students.filter(s=>s.id.startsWith(prefix)).length,added:Object.fromEntries(['students','plans','memberships','payments','attendance'].map(k=>[k,after.state[k].length-before.state[k].length])),months:['2026-11','2026-12'].map(month=>{const payments=after.state.payments.filter(p=>p.day.startsWith(month)),attendance=after.state.attendance.filter(a=>a.day.startsWith(month));return{month,revenue:payments.reduce((s,p)=>s+p.amount,0),payments:payments.length,present:attendance.filter(a=>a.status==='Keldi').length,absent:attendance.filter(a=>a.status==='Kelmadi').length}})};
 console.log(JSON.stringify(summary,null,2));
 await writeFile(path.join(backupDir,'summary.json'),JSON.stringify(summary,null,2));
}finally{await api('/api/logout',{method:'POST'})}
