/* Wowmao V11: independent implementation of the FSRS-4.5 memory equations.
 * Sources: https://open-spaced-repetition.github.io/ts-fsrs/guide/model/fsrs-4dot5
 * Default weights: https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm/d040f23afdfcc33a1fab734f821008668ccfd116
 * Wowmao policies: 90% target, 10-minute relearning, first attempt per round,
 * no interval inflation for early successful practice. No personalized fitting.
 */
(function(root){'use strict';
 const DAY=86400000, MIN=60000, W=[.4872,1.4003,3.7145,13.8206,5.1618,1.2298,.8975,.031,1.6474,.1367,1.0461,2.1072,.0793,.3246,1.587,.2272,2.8755];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const retention=(elapsed,s)=>Math.pow(1+19/81*Math.max(0,elapsed)/s,-.5);
 const valid=x=>x&&Number.isFinite(x.due)&&((x.last===null&&x.s===null&&x.d===null)||(Number.isFinite(x.last)&&Number.isFinite(x.s)&&x.s>=.01&&x.s<=36500&&Number.isFinite(x.d)&&x.d>=1&&x.d<=10));
 function schedule(old,g,now=Date.now()){
  if(![1,2,3,4].includes(g))throw Error('Invalid rating');
  old=valid(old)?old:null;
  if(old&&old.last!==null&&now<old.due&&g>1)return old;
  let s,d;
  if(!old||old.last===null){s=W[g-1];d=W[4]-(g-3)*W[5]}
  else{const r=retention((now-old.last)/DAY,old.s),prev=old.s,dp=old.d;
   d=W[7]*W[4]+(1-W[7])*(dp-W[6]*(g-3));
   s=g===1?Math.min(prev,W[11]*dp**(-W[12])*((prev+1)**W[13]-1)*Math.exp(W[14]*(1-r))):prev*(1+Math.exp(W[8])*(11-dp)*prev**(-W[9])*Math.expm1(W[10]*(1-r))*(g===2?W[15]:1)*(g===4?W[16]:1));
  }
  s=clamp(s,.01,36500);d=clamp(d,1,10);
  return {s,d,last:now,due:now+(g===1?10*MIN:Math.max(1,Math.round(s))*DAY),rating:g,reps:(old?.reps||0)+1,lapses:(old?.lapses||0)+(g===1?1:0)};
 }
 function pending(now=Date.now()){return {s:null,d:null,last:null,due:now,rating:null,reps:0,lapses:0}}
 root.WowmaoSRS=Object.freeze({DAY,schedule,pending,valid,retention});
})(typeof window==='undefined'?globalThis:window);
