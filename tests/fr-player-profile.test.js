const assert=require('node:assert/strict'),fs=require('fs');
const profile=require('../assets/fr-player-profile'),ev=require('../assets/fr-player-evidence');
const players=require('../future-radar-players.json'),latest=require('../data/player-verified-stats.json');
const joined=ev.join(players,require('../data/fifa-u17-2026-golden-boot.json'),require('../data/fifa-u17-2026-pdf-structured.json'),latest);
const will=players.find(p=>p.name==='Will Wright');
const youth=joined.get(will).youthStats;
assert.equal(youth.goals,10);assert.equal(youth.matchesPlayed,6);assert.equal(youth.minutesPlayed,540);
const ebrima=players.find(p=>p.name==='Ebrima Tunkara');assert.equal(joined.get(ebrima).worldCupStats.goals,6);assert.equal(joined.get(ebrima).worldCupStats.minutesPlayed,561);
const abass=players.find(p=>p.name==='Abass Luc DIARRASSOUBA');assert.equal(joined.get(abass).otherStats[0].matchesPlayed,10);assert.equal(joined.get(abass).otherStats[0].goals,3);
assert.equal(profile.age(will,new Date('2026-12-23')),18);
assert.equal(profile.per90(null,90),null);assert.equal(profile.per90(0,90),'0.00');assert.equal(profile.per90(10,540),'1.67');
assert(!profile.statsPanel({competition:'Test',goals:null,minutesPlayed:0}).includes('Goles / 90'));
assert(profile.statsPanel(youth).includes('10'));
const ids=new Set(players.map(p=>[p.name,p.dateOfBirth,p.club].map(v=>v??'').join('|')));
for(const [id,rec] of Object.entries(latest.records)){assert(ids.has(id));for(const row of Object.values(rec).flat()){assert(/^https:\/\/((?:es\.|www\.)?(?:uefa|fifa)\.com|www\.lapreferente\.com)\//.test(row.sourceUrl));for(const k of ['goals','assists','minutesPlayed','matchesPlayed'])if(k in row)assert(Number.isInteger(row[k])&&row[k]>=0)}}
assert(fs.readFileSync('detail.html','utf8').includes('FRProfile.render'));
console.log('Verified profile data:',joined.counts,'new records:',Object.keys(latest.records).length);
