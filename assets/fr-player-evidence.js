/* Join official competition data to registered players, without modifying source datasets. */
(function(root){
'use strict';
const words=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const identity=p=>[p.nationalTeamCode,p.name,p.dateOfBirth].join('|');
const nameFits=(short,full)=>{const a=words(short),b=words(full);return new Set(a).size>=2&&a.every(w=>b.includes(w))};
const int=v=>Number.isInteger(v)&&v>=0?v:null;
const recordKey=p=>[p.name,p.dateOfBirth,p.club].map(v=>v??"").join("|");
function join(players,golden,structured,verified){
 const groups=new Map(),stats=new Map(),starts=new Map(),duplicates=new Set();
 for(const p of players){if(!p.nationalTeamCode)continue;const group=groups.get(p.nationalTeamCode)||[];group.push(p);groups.set(p.nationalTeamCode,group);}
 for(const row of golden?.players||[]){
  const hits=(groups.get(row.team)||[]).filter(p=>nameFits(row.name,p.name));
  if(hits.length!==1)continue;
  const k=identity(hits[0]);if(stats.has(k)){duplicates.add(k);continue}
  const value={competition:'FIFA Mundial Sub-17 2026',source:'FIFA',sourceUrl:golden.source,updatedAt:golden.updatedAt,coverage:golden.coverage,sourceName:row.name,goals:int(row.goals),assists:int(row.assists),minutesPlayed:int(row.minutes)};
  if([value.goals,value.assists,value.minutesPlayed].some(v=>v!==null))stats.set(k,value);
 }
 for(const k of duplicates)stats.delete(k);
 for(const game of structured?.matches||[]){
  const [date,home,away]=String(game.matchKey||'').split(':');if(!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
  for(const [side,team,opponent] of [['home',home,away],['away',away,home]]){
   const lineup=game.lineups?.[side];if(!Array.isArray(lineup)||lineup.length!==11)continue;
   for(const item of lineup){
    if(!Number.isInteger(item.number))continue;
    const hits=(groups.get(team)||[]).filter(p=>p.squadNumber===item.number&&nameFits(item.name,p.name));
    if(hits.length!==1)continue;
    const k=identity(hits[0]),rows=starts.get(k)||[];
    if(!rows.some(x=>x.matchKey===game.matchKey))rows.push({matchKey:game.matchKey,date,team,opponent,sourceUrl:game.sourceUrl,number:item.number,sourceName:item.name});
    starts.set(k,rows);
   }
  }
 }
 const date=p=>{const d=String(p.dateOfBirth||'');return d.includes('/')?d.split('/').reverse().map((v,i)=>i?v.padStart(2,'0'):v).join('-'):d};
 const byDay=new Map();for(const p of players){const d=date(p);if(!d)continue;const a=byDay.get(d)||[];a.push(p);byDay.set(d,a)}
 const get=p=>{const exact=verified?.records?.[recordKey(p)]||{};let k=identity(p),linked=null;
 if(!p.nationalTeamCode&&date(p)){const a=(byDay.get(date(p))||[]).filter(q=>q.nationalTeamCode&&p.nationality===q.nationality&&(nameFits(p.name,q.name)||nameFits(q.name,p.name)));if(a.length===1){linked=a[0];k=identity(linked)}}
 const other=linked?verified?.records?.[recordKey(linked)]||{}:{};
 return {worldCupStats:exact.fifa||other.fifa||stats.get(k)||null,youthStats:exact.youth||p.youthLeagueStats||null,otherStats:Array.isArray(exact.other)?exact.other:[],verifiedStarts:(starts.get(k)||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)),linkedNational:linked}}
 return {get,counts:{stats:players.filter(p=>get(p).worldCupStats).length,starts:players.filter(p=>get(p).verifiedStarts.length).length,updated:Object.keys(verified?.records||{}).length}};
}
let pending;const json=url=>fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()});
function load(players){return pending||=Promise.allSettled([json('/data/fifa-u17-2026-golden-boot.json'),json('/data/fifa-u17-2026-pdf-structured.json'),json('/data/player-verified-stats.json')]).then(([g,s,v])=>join(players,g.value,s.value,v.value));}
const api={join,load,nameFits};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FRPlayerEvidence=api;
})(typeof window!=='undefined'?window:globalThis);
