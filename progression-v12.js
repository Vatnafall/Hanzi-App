/* Wowmao V12 – durable achievements, independent of the V11 scheduler. */
(function(root){'use strict';
 const KEY='wowmao-progression-v12', VERSION=1;
 const rewards=['Deine Reise beginnt','Der erste Baum','Die Blumenwiese','Der Lotusteich','Das Katzenhaus','Der chinesische Garten','Die erste Pagodenstufe','Die Pagode wächst','Die Pagode erstrahlt','Der Palastgarten','Das Katzenkönigreich'];
 const empty=()=>({version:VERSION,migrated:false,normal:Object.create(null),hard:Object.create(null),mastered:{normal:Object.create(null),hard:Object.create(null)},pending:[],access:[]});
 const day=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const owns=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const isMap=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function load(raw){const s=empty();if(raw===null)return s;const x=JSON.parse(raw);if(!isMap(x)||x.version!==VERSION||!isMap(x.mastered)||!Array.isArray(x.pending))throw Error('Invalid progression');
  for(const mode of ['normal','hard']){if(!isMap(x[mode])||!isMap(x.mastered[mode]))throw Error('Invalid progression');for(const [k,v] of Object.entries(x[mode])){if(!isMap(v)||v.learned!==true||!Array.isArray(v.days)||v.days.some(d=>typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)))throw Error('Invalid card achievement');s[mode][k]={learned:true,days:[...new Set(v.days)].slice(0,2)}}for(const [ch,t] of Object.entries(x.mastered[mode])){if(!/^\d+$/.test(ch)||!Number.isFinite(t))throw Error('Invalid reward');s.mastered[mode][ch]=t}}
  s.access=Array.isArray(x.access)?[...new Set(x.access.filter(n=>Number.isInteger(n)&&n>=1&&n<=9999))]:[];s.migrated=x.migrated===true;s.pending=x.pending.filter(v=>v&&Number.isInteger(v.ch)&&['normal','hard'].includes(v.mode)&&Number.isInteger(v.stage)&&v.stage>=0&&v.stage<=10&&owns(s.mastered[v.mode],v.ch));return s;
 }
 function migrate(s,entries,progress,records){if(s.migrated)return false;s.migrated=true;let changed=true;for(const e of entries){if(e.archived)continue;for(const mode of ['normal','hard']){const r=records[mode]?.[e.key];if(!s[mode][e.key]&&(progress[mode]?.has(e.key)||r?.rating===2||r?.rating===3||r?.rating===4)){s[mode][e.key]={learned:true,days:[]};changed=true}}}return changed}
 function record(s,mode,key,{correct,revealed,first,previous,now}){if(!correct||revealed>=2||!key)return false;const old=s[mode][key];const e=old||{learned:true,days:[]};let changed=!old;
  // Initial learning and intra-round retries never count as a spaced success.
  if(first&&revealed===0&&previous&&Number.isFinite(previous.last)&&previous.due<=now&&day(previous.last)!==day(now)&&e.days.length<2&&!e.days.includes(day(now))){e.days.push(day(now));changed=true}
  if(changed)s[mode][key]=e;return changed;
 }
 function summarize(s,entries,mode='normal',records={},now=Date.now()){
  const levels=new Map();for(const e of entries){if(e.archived)continue;let a=levels.get(e.ch);if(!a){a={ch:e.ch,word:{total:0,learned:0,stable:0,due:0},sentence:{total:0,learned:0,stable:0,due:0}};levels.set(e.ch,a)}const t=e.sentence?a.sentence:a.word,v=s[mode][e.key],r=records[e.key];t.total++;if(v?.learned)t.learned++;if(v?.days.length>=2)t.stable++;if(r&&r.due<=now)t.due++}
  return [...levels.values()].sort((a,b)=>a.ch-b.ch).map(a=>{let earned=0,max=0;for(const [t,l,f] of [[a.word,35,30],[a.sentence,20,15]])if(t.total){earned+=(l*t.learned+f*t.stable)/t.total;max+=l+f}const full=[a.word,a.sentence].every(t=>t.learned===t.total&&t.stable===t.total);const score=full?100:Math.min(99,Math.floor(earned/max*100+1e-8));return {...a,score,full,mastered:owns(s.mastered[mode],a.ch),phase:full?'Erblühen':score>=70?'Verwurzeln':score>=40?'Wachsen':'Entdecken'}})
 }
 // Access is permanent; mastery remains a separate, spaced-learning achievement.
 const ACCESS_RATIO=.8;
 function ready(a){return !!a&&[a.word,a.sentence].every(t=>!t.total||t.learned>=Math.ceil(t.total*ACCESS_RATIO));}
 function openLevels(s,levels){const ordered=[...levels].sort((a,b)=>a.ch-b.ch);let frontier=0;for(let i=0;i<ordered.length;i++){if(s.access.includes(ordered[i].ch))frontier=Math.max(frontier,i);if(owns(s.mastered.normal,ordered[i].ch))frontier=Math.max(frontier,i+1)}const out=[];for(let i=0;i<ordered.length;i++){out.push(ordered[i].ch);if(i>=frontier&&!ready(ordered[i]))break}return out;}
 function rememberAccess(s,levels){const next=[...new Set([...s.access,...openLevels(s,levels)])];if(next.length===s.access.length)return false;s.access=next;return true;}
 function stage(s){return Math.min(10,Object.keys(s.mastered.normal).length)}
 function unlock(s,levels,mode,now=Date.now()){let changed=false;for(const a of levels){if(!a.full||owns(s.mastered[mode],a.ch))continue;s.mastered[mode][a.ch]=now;s.pending.push({ch:a.ch,mode,stage:stage(s)});changed=true}return changed}
 root.WowmaoProgress=Object.freeze({KEY,rewards,empty,load,migrate,record,summarize,stage,unlock,day,ready,openLevels,rememberAccess,ACCESS_RATIO});
})(typeof window==='undefined'?globalThis:window);
