// Hand-computed checks for the volume profile. Run: node --experimental-strip-types source/app/checks/volumeProfile.check.ts
import { volumeProfile } from '../src/lib/volumeProfile.ts'
const c = (o:number,h:number,l:number,cl:number,v:number)=>({time:0,open:o,high:h,low:l,close:cl,volume:v})
let fail=0; const eq=(a:number,b:number,m:string)=>{ if(Math.abs(a-b)>1e-9){fail++;console.log('FAIL',m,a,b)} else console.log('ok',m,a) }
// Hand example: range 10..14, 4 rows of 1.0
// bar1 10-12 vol 100 up: rows0,1 get 50 each. bar2 11-14 vol 300 down: rows1,2,3 get 100 each. bar3 12.5-13 (h=l? no) 12.5-13 vol 60 up -> row2 gets 60
const d=[c(10,12,10,12,100), c(14,14,11,11,300), c(12.5,13,12.5,13,60)]
const vp=volumeProfile(d,0,2,4)!
eq(vp.rows[0].vol,50,'row0'); eq(vp.rows[1].vol,150,'row1'); eq(vp.rows[2].vol,160,'row2'); eq(vp.rows[3].vol,100,'row3')
eq(vp.total,460,'total'); eq(vp.rows[1].up,50,'row1 up'); eq(vp.rows[1].down,100,'row1 down')
eq(vp.poc,12.5,'POC = middle of row2 (12..13)')
// value area 70% of 460 = 322: start row2 160; above(100) vs below(150) -> below: 310; then above 100 vs below 50 -> above: 410 >= 322. rows1..3 -> VAL 11, VAH 14
eq(vp.val,11,'VAL'); eq(vp.vah,14,'VAH')
// zero-range bar goes to the close's bin; volume 0 bars ignored
const vp2=volumeProfile([c(10,10,10,10,40), c(10,20,10,20,0), c(15,20,10,12,60)],0,2,2)!
eq(vp2.rows[0].vol,40+30,'flat bar + half'); eq(vp2.rows[1].vol,30,'upper half'); eq(vp2.total,100,'total2')
// sum check on random data
let s=0; const rnd=[...Array(200)].map((_,i)=>{const o=100+Math.sin(i)*5,cl=o+Math.cos(i*3)*2;const h=Math.max(o,cl)+1,l=Math.min(o,cl)-1;return c(o,h,l,cl,1000+i)})
const vp3=volumeProfile(rnd,0,199,30)!; for(const r of vp3.rows) s+=r.vol; eq(s,vp3.total,'bins sum to total')
let va=0; for(const r of vp3.rows) if(r.inValue) va+=r.vol; console.log('value area share', (va/vp3.total).toFixed(3), va/vp3.total>=0.7?'ok':'FAIL')
console.log(fail?`${fail} FAILED`:'ALL PASS')
