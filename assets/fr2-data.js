/* Data-only adapters. Never infer scores from missing values. */
(function(root){
'use strict';
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(?:u|under|sub)[ -]?\d{1,2}\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const slug=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ids={'real madrid':86,'real madrid cf':86,'barcelona':81,'fc barcelona':81,'atletico de madrid':78,'atletico madrid':78,'arsenal':57,'arsenal fc':57,'liverpool':64,'liverpool fc':64,'manchester city':65,'manchester united':66,'bayern munchen':5,'bayern munich':5,'borussia dortmund':4,'inter':108,'inter milan':108,'roma':100,'as roma':100,'napoli':113,'aston villa':58,'villarreal':94,'paris saint germain':524};
// Exact club identifiers already present in the repository's academy catalogue.
const clubIds={'feyenoord':234,'psv eindhoven':383,'fc porto':720,'club brugge':2282,'sporting cp':336,'lille':1082,'lens':826,'rc lens':826,'real betis':150,'aek athens':2441,'vfb stuttgart':79,'como':1047,'bodo glimt':1490,'galatasaray':141,'rb leipzig':23826,'shakhtar donetsk':660,'fenerbahce':36,'olympique marseille':244,'toulouse fc':415,'ogc nice':417,'olympique lyonnais':1041,'fc basel':26,'bayer 04 leverkusen':15,'ca boca juniors':189,'ca river plate':209,'rsc anderlecht':58,'krc genk':1184,'kaa gent':157,'cr flamengo':614,'se palmeiras':1023,'santos fc':221,'ss lazio':398,'athletic club':621,'gnk dinamo zagreb':419};
const excluded=new Set(['real madrid','al ittihad','melbourne victory fc','fort lauderdale united fc','inter miami cf','toronto fc','jeonbuk hyundai motors fc']);
const aliases={'porto':'fc porto','lask':'lask linz','slovan bratislava':'sk slovan bratislava','viking':'viking fk','stuttgart':'vfb stuttgart','leipzig':'rb leipzig','losc lille':'lille'};
let catalog={}; let pending;
function crest(name){const key=aliases[norm(name)]||norm(name);return ids[key]?'https://crests.football-data.org/'+ids[key]+'.png':clubIds[key]?'https://tmssl.akamaized.net/images/wappen/head/'+clubIds[key]+'.png':(!excluded.has(key)&&catalog[key]?.source&&catalog[key]?.url)||''}
function loadCrests(){return pending||=fetch('/data/academy-crests.json').then(r=>r.ok?r.json():{}).then(d=>{catalog=d;return d}).catch(()=>({}))}
function badge(name,flag){const url=flag||crest(name);return '<span class="fr2-badge">'+(url?'<img loading="lazy" alt="" src="'+esc(url)+'" onerror="this.remove()">':'')+'</span>'}
const playerUrl=p=>'/players/'+slug(p.name)+'-'+String(p.dateOfBirth||'').replace(/[^0-9]/g,'')+'/';
const validScore=m=>Number.isInteger(m.homeScore)&&m.homeScore>=0&&Number.isInteger(m.awayScore)&&m.awayScore>=0;
function mergeMatches(youth,world,snapshot,official,reports){
 const teams=new Map((world?.teams||[]).map(t=>[t.code,t])); const byKey=new Map();
 const worldRow=(m,priority,source)=>{let h=m.homeCode||m.home,a=m.awayCode||m.away;if(!teams.has(h)||!teams.has(a)||h===a||!m.date)return;const key=m.date+':'+h+':'+a;const previous=byKey.get(key);if(previous&&previous.priority>priority)return;
 const t=teams.get(h),u=teams.get(a);const next={...previous,...m,key,priority,home:t.name,away:u.name,homeCode:h,awayCode:a,homeFlag:t.flag,awayFlag:u.flag,competition:'Mundial Sub-17',source,sourceUrl:m.sourceUrl||previous?.sourceUrl,phase:({'round-of-32':'Dieciseisavos','round-of-16':'Octavos','quarter-final':'Cuartos','semi-final':'Semifinales','third-place':'Tercer puesto','final':'Final','group':'Grupos','group-stage':'Grupos'}[m.stage]||m.stage)||previous?.phase||(m.date>='2026-11-29'?'Eliminatorias':'Grupos')};
 byKey.set(key,next);};
 (world?.matches||[]).forEach(m=>worldRow(m,1,'Calendario FIFA'));
 const officialLastDate=(world?.matches||[]).map(m=>m.date).sort().pop()||'';
 const seenFinishedIds=new Set((snapshot?.matches||[]).filter(m=>m.status==='FT'&&Number.isInteger(m.home?.score)&&Number.isInteger(m.away?.score)).map(m=>m.raw?.id).filter(Boolean));
 (snapshot?.matches||[]).forEach(m=>{if(m.date<=officialLastDate&&!byKey.has(m.date+':'+m.home?.code+':'+m.away?.code))return;if(m.raw?.id&&seenFinishedIds.has(m.raw.id)&&m.status!=='FT')return;if(String(m.home?.name).includes('/')||String(m.away?.name).includes('/'))return;worldRow({date:m.date,homeCode:m.home?.code,awayCode:m.away?.code,homeScore:m.home?.score,awayScore:m.away?.score,status:m.status,sourceUrl:m.raw?.sourceUrl,penalties:m.raw?.statusDescription==='AP'},2,'Archivo de resultados (fuente no oficial)')});
 (official?.results||[]).forEach(m=>worldRow(m,3,'Resultado oficial FIFA'));
 (reports?.reports||[]).forEach(m=>worldRow(m,4,'Informe oficial FIFA'));
 const counts=new Map();for(const m of byKey.values())if(m.priority===2&&m.date>officialLastDate)for(const code of [m.homeCode,m.awayCode]){const k=m.date+':'+code;counts.set(k,(counts.get(k)||0)+1)}
 for(const [key,m] of byKey)if(m.priority===2&&m.date>officialLastDate&&[m.homeCode,m.awayCode].some(code=>counts.get(m.date+':'+code)>1))byKey.set(key,{...m,homeScore:null,awayScore:null,source:'Archivo contradictorio; marcador no mostrado'});
 return [...(youth?.matches||[]).map(m=>({...m,key:'youth:'+m.date+':'+m.home+':'+m.away,competition:'Youth League',phase:'Jornada '+m.matchday,source:m.sourceUrl?'Resultado oficial UEFA':'Calendario Youth League',sourceUrl:m.sourceUrl||m.sofascoreUrl})),...byKey.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.home.localeCompare(b.home));
}
const json=path=>fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()});
async function datasets(){const keys=['youth','u17'];const [y,w,s,o,r]=await Promise.allSettled([...keys.map(k=>FutureRadarData.load(k)),json('/data/u17-2026-snapshot.json'),json('/data/fifa-u17-2026-official-results.json'),json('/data/fifa-u17-2026-official-match-reports.json')]);return {matches:mergeMatches(y.value,w.value,s.value,o.value,r.value),partial:[y,w,s,o,r].some(x=>x.status==='rejected')}}
root.FR2={esc,norm,slug,crest,loadCrests,badge,playerUrl,validScore,mergeMatches,datasets,json};
})(typeof window==='undefined'?globalThis:window);
