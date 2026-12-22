/* Shared, data-backed global search; no synthetic players, clubs or teams. */
(()=>{'use strict';
 const $=(s,p=document)=>p.querySelector(s);
 const nav=$('header .nav');if(!nav)return;
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const wrapper=document.createElement('div');wrapper.className='fr-search';
 wrapper.innerHTML='<label class="fr-sr" for="fr-global-search">Buscar jugadores, canteras o selecciones</label><input id="fr-global-search" class="fr-search-input" type="search" placeholder="Jugador, club o selección" autocomplete="off" aria-controls="fr-search-results" aria-expanded="false"><div id="fr-search-results" class="fr-search-panel" role="listbox" hidden></div>';
 nav.append(wrapper);
 const input=$('input',wrapper),panel=$('.fr-search-panel',wrapper);
 for(const a of document.querySelectorAll('header .navlinks a'))if(new URL(a.href,location.href).pathname===location.pathname)a.setAttribute('aria-current','page');
 const links=$('.navlinks',nav);
 if(links){
 const items=[['Inicio','/','M3 10 12 3 21 10V21H3Z'],['Jugadores','/players/','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2'],['Canteras','/academies/','M3 21V7L12 3 21 7V21ZM9 21V14H15V21'],['Rankings','/rankings/','M4 20V12H8V20M10 20V4H14V20M16 20V8H20V20'],['Partidos','/matches/','M3 5H21V19H3ZM12 5V19M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],['Competiciones','/competitions/','M7 3H17V10a5 5 0 0 1-10 0ZM7 5H3V8a4 4 0 0 0 4 4M17 5H21V8a4 4 0 0 1-4 4M12 15V21M8 21H16'],['Seguimiento','/scouting/','M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13'],['Comparar','/compare/','M4 7H20M4 17H20M9 4 4 7 9 10M15 14 20 17 15 20'],['Informes','/reports/','M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13']];
 links.innerHTML=items.map(([name,url,d])=>'<a href="'+url+'" '+(['Seguimiento','Comparar','Informes'].includes(name)?'class="fr2-extra" ':'')+((url==='/'?location.pathname==='/':location.pathname.startsWith(url))?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="'+d+'"/></svg><span>'+name+'</span></a>').join('');
 }
 const extra=document.createElement('nav');extra.className='fr2-mobile-links';extra.setAttribute('aria-label','Herramientas de scouting');extra.innerHTML='<a href="/scouting/">Seguimiento</a><a href="/compare/">Comparar</a><a href="/reports/">Informes</a>';(document.querySelector('footer')||document.body).append(extra);
 const toggle=document.createElement('button');toggle.type='button';toggle.className='fr-search-toggle';toggle.setAttribute('aria-label','Abrir buscador');toggle.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>';nav.append(toggle);
 function openSearch(){wrapper.classList.add('fr-search-open');input.focus()}
 toggle.addEventListener('click',()=>{if(wrapper.classList.contains('fr-search-open')){wrapper.classList.remove('fr-search-open');panel.hidden=true;input.setAttribute('aria-expanded','false')}else openSearch()});
 const brand=$('.brand',nav);if(brand)brand.innerHTML='<svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="none" stroke="#2A3530"/><circle cx="18" cy="18" r="9" fill="none" stroke="#2A3530"/><path d="M18 18V2A16 16 0 0 1 31 9Z" fill="#CCFF33" opacity=".18"/><path d="M18 18 31 9" stroke="#CCFF33"/><circle cx="25" cy="13" r="2" fill="#CCFF33"/></svg><span class="brand-name">FUTURE RADAR FC</span>';
 let index=[],loaded=false,pending=null;
 async function load(){
  if(loaded)return;
  if(pending)return pending;
  pending=Promise.allSettled([
   FutureRadarData.load('players'),
   FutureRadarData.load('u17')
  ]).then(([p,t])=>{
   const players=p.status==='fulfilled'&&Array.isArray(p.value)?p.value:[];
   const teams=t.status==='fulfilled'&&Array.isArray(t.value?.teams)?t.value.teams:[];
   const clubs=new Map();
   for(const player of players){
    if(!player?.name)continue;
    const club=String(player.club||'').trim();
    index.push({type:'Jugadores',title:player.name,subtitle:[club,player.position].filter(Boolean).join(' · '),url:'/players/'+String(player.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+String(player.dateOfBirth||'').replace(/[^0-9]/g,'')+'/'});
    if(club){const name=club.replace(/\s+(?:U|Sub)[- ]?\d{2}\b/gi,'').trim();const k=norm(name);if(!clubs.has(k))clubs.set(k,{type:'Canteras',title:name,subtitle:'Plantilla registrada',url:'/academies/?q='+encodeURIComponent(name)});}
   }
   index.push(...clubs.values());
   for(const team of teams)if(team?.name)index.push({type:'Selecciones',title:team.name,subtitle:team.group?'Grupo '+team.group:'',url:'/competitions/fifa-u17-world-cup/?q='+encodeURIComponent(team.name)});
   loaded=true;
  }).finally(()=>{pending=null});
  return pending;
 }
 function render(){
  const q=norm(input.value.trim());if(!q){panel.hidden=true;input.setAttribute('aria-expanded','false');return}
  const hits=index.filter(x=>norm(x.title+' '+x.subtitle).includes(q)).slice(0,15);
  const groups=['Jugadores','Canteras','Selecciones'];
  panel.innerHTML=hits.length?groups.map(group=>{
   const rows=hits.filter(x=>x.type===group);if(!rows.length)return '';
   return '<div class="fr-search-heading">'+group+'</div>'+rows.map(x=>'<a class="fr-search-item" role="option" href="'+safe(x.url)+'"><span>'+safe(x.title)+'</span><small>'+safe(x.subtitle)+'</small></a>').join('');
  }).join(''):'<div class="fr-search-empty">No disponible en el dataset actual</div>';
  panel.hidden=false;input.setAttribute('aria-expanded','true');
 }
 input.addEventListener('focus',()=>{load().then(render).catch(()=>{panel.innerHTML='<div class="fr-search-empty">No se han podido cargar los datos</div>';panel.hidden=false})});
 input.addEventListener('input',render);
 document.addEventListener('keydown',e=>{if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!/input|textarea/i.test(document.activeElement.tagName))){e.preventDefault();openSearch()}if(e.key==='Escape'){wrapper.classList.remove('fr-search-open');panel.hidden=true;input.setAttribute('aria-expanded','false')}});
 document.addEventListener('pointerdown',e=>{if(!wrapper.contains(e.target)){panel.hidden=true;input.setAttribute('aria-expanded','false')}});
 const urlQ=new URLSearchParams(location.search).get('q');
 if(urlQ){const local=location.pathname.startsWith('/players')?'playerSearch':location.pathname.startsWith('/academies')?'academySearch':location.pathname.startsWith('/competitions/fifa-u17-world-cup')?'u17TeamSearch':null;
  if(local){let attempts=0;const tick=()=>{const el=document.getElementById(local);if(el){el.value=urlQ;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}else if(++attempts<12)setTimeout(tick,250)};setTimeout(tick,350)}
 }
})();
