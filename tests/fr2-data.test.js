'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../assets/fr2-data.js');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const rows=FR2.mergeMatches(read('uefa-youth-league-2026-27.json'),read('u17-world-cup-2026.json'),read('data/u17-2026-snapshot.json'),read('data/fifa-u17-2026-official-results.json'),read('data/fifa-u17-2026-official-match-reports.json'));
assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
assert(rows.some(r=>r.date==='2026-12-13'&&r.homeCode==='ESP'&&r.awayCode==='ITA'&&r.homeScore===1&&r.awayScore===3));
assert(!rows.some(r=>r.date==='2026-12-13'&&r.homeCode==='ESP'&&r.awayCode==='FRA'));
assert.equal(FR2.validScore({homeScore:null,awayScore:0}),false);
assert.equal(FR2.validScore({homeScore:0,awayScore:0}),true);
assert(FR2.crest('Real Madrid U19').endsWith('/86.png'));
assert.equal(FR2.crest('Unverified club'),'');
for(const f of ['assets/fr2-page.js','assets/fr2-data.js','assets/future-radar-shell.js'])new vm.Script(fs.readFileSync(f,'utf8'));
for(const f of ['index.html','matches/index.html']){const html=fs.readFileSync(f,'utf8');assert(html.includes('/assets/fr2-page.js'));assert(html.includes('/assets/fr2-data.js'));assert(html.includes('id="fr2-dialog"'));}
console.log('FR 2.0 data checks passed:',rows.length,'matches,',rows.filter(FR2.validScore).length,'with scores');
