import test from 'node:test';
import assert from 'node:assert/strict';
process.env.NODE_ENV='test';
process.env.DATABASE_URL ||= 'postgresql://unused:unused@localhost:5432/unused';
process.env.ADMIN_USERNAME ||= 'admin';
process.env.ADMIN_PASSWORD ||= 'testpassword-1234';
process.env.SESSION_SECRET ||= 'test-only-secret-do-not-use-in-production-12345';
const {validateState}=await import('../server/index.js');
const base=()=>({students:[{id:'s',name:'Ali',phone:'',group:'MMA',note:''}],plans:[{id:'p',name:'Oylik',price:100000,months:1}],memberships:[],payments:[],attendance:[]});
test('validates empty memberships',()=>assert.equal(validateState(base()),true));
test('rejects invalid payment references',()=>{const s=base();s.payments.push({id:'a',studentId:'notfound',day:'2026-10-27',amount:1000,method:'Naqd'});assert.equal(validateState(s),false)});
test('rejects duplicate ids',()=>{const s=base();s.students.push({...s.students[0]});assert.equal(validateState(s),false)});
test('rejects negative plan prices',()=>{const s=base();s.plans[0].price=-1;assert.equal(validateState(s),false)});
test('accepts valid subscription and payment',()=>{const s=base();s.memberships.push({id:'m',studentId:'s',planId:'p',start:'2026-10-27',end:'2026-11-27',price:100000});s.payments.push({id:'x',studentId:'s',day:'2026-10-27',amount:100000,method:'Naqd'});assert.equal(validateState(s),true)});

test('accepts legacy groups and a registered empty group',()=>{const s=base();assert.equal(validateState(s),true);s.groups=['MMA','Boks'];assert.equal(validateState(s),true)});
test('rejects duplicate groups ignoring case and extra spaces',()=>{const s=base();s.groups=['MMA','mma'];assert.equal(validateState(s),false);s.groups=['MMA','Boks  17:00'];assert.equal(validateState(s),false)});
test('rejects student groups missing from registry',()=>{const s=base();s.groups=['Boks'];assert.equal(validateState(s),false)});
test('rejects invalid group registries',()=>{for(const groups of ['MMA',[null],[''],['x'.repeat(121)]]){const s=base();s.groups=groups;assert.equal(validateState(s),false)}});


test('rejects impossible calendar dates but accepts leap day',()=>{const s=base();s.payments=[{id:'pay',studentId:'s',day:'2026-02-31',amount:100,method:'Naqd'}];assert.equal(validateState(s),false);s.payments[0].day='2024-02-29';assert.equal(validateState(s),true);s.payments[0].day='2026-02-29';assert.equal(validateState(s),false)});
test('rejects reversed subscription dates and invalid visit limits',()=>{const s=base();s.memberships=[{id:'m',studentId:'s',planId:'p',start:'2026-12-10',end:'2026-12-01',price:100}];assert.equal(validateState(s),false);s.memberships[0].end='2026-12-31';for(const visits of [-1,1.5,'12']){s.memberships[0].visits=visits;assert.equal(validateState(s),false)}s.memberships[0].visits=0;assert.equal(validateState(s),true)});
test('rejects multiple attendance records for the same student and day',()=>{const s=base();s.attendance=['a','b'].map(id=>({id,studentId:'s',day:'2026-12-14',status:'Keldi'}));assert.equal(validateState(s),false);s.attendance[1].day='2026-12-15';assert.equal(validateState(s),true)});
