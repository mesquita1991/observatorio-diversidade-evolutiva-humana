
/* Camada de pesquisa e relatório. Sem dependências externas e sem modificar os dados. */
const reportModes=[['selection','Seleção atual'],['map','Mapa / frequências do marcador'],['time','Série paleogenômica'],['comparison','Comparação A × B'],['all','Atlas completo']];
const fieldNames={id:'ID',population_code:'Código populacional',population:'População amostral',region:'Região',gene:'Gene / região genômica',variant:'Variante',allele:'Alelo / haplótipo',frequency:'Frequência (proporção)',measure:'Tipo de medida',n_individuals:'N publicado',n_alleles:'AN (alelos observados)',allele_count:'AC (alelos alvo)',phenotype:'Fenótipo associado',selection:'Pressão seletiva',evolution_period:'Período evolutivo',sample_period:'Período amostral',ci_low:'IC inferior (proporção)',ci_high:'IC superior (proporção)',selection_s:'Coeficiente s',selection_s_ci_low:'IC inferior de s',selection_s_ci_high:'IC superior de s',source_url:'Fonte',locator:'Localizador',note:'Nota',verification:'Histórico de verificação',review_status:'Verificação atual',review_source:'Fonte de revisão',n_basis:'Base do N',longitude:'Longitude ilustrativa',latitude:'Latitude ilustrativa',geo_precision:'Precisão geográfica',molecular_type:'Tipo molecular',bp_old:'Limite antigo AP',bp_young:'Limite recente AP',time_order:'Ordem temporal',sample_scope:'Escopo amostral',panel_group:'Superpopulação 1KG'};
const reportTitle='Observatório da Diversidade Evolutiva Humana';
const reportLimits='Resultados descritivos de populações amostrais, não prevalências fenotípicas nem estimativas nacionais. Não somar populações constituintes e superpopulações, nem denominadores de loci diferentes. Frequências ausentes não equivalem a zero. IC e coeficientes de seleção somente quando publicados; sem inferência causal ou classificação racial. Os intervalos de s dependem do modelo. Coordenadas são ilustrativas. A coleção Phase 3 é histórica e fixa.';
const reportFmt=x=>x===null||x===undefined?'Não informado':String(x);
function reportRows(mode){
 if(mode==='all')return all.slice();
 if(mode==='map')return current.filter(r=>marker(r)===$('mapmarker').value);
 if(mode==='time')return current.filter(r=>r.time_order!=null).sort((a,b)=>a.time_order-b.time_order);
 if(mode==='comparison')return comparison?[comparison.a,comparison.b]:[];
 return current.slice();
}
function filterState(){
 const out={};
 for(const [key,label] of filterDefs){const v=$('f_'+key).value;if(v)out[key]=v;}
 for(const k of ['minfreq','maxfreq','minn','query'])if($(k).value)out[k]=$(k).value;
 return out;
}
const labelOf=k=>filterDefs.find(d=>d[0]===k)?.[1]||({minfreq:'Frequência mínima (%)',maxfreq:'Frequência máxima (%)',minn:'N mínimo',query:'Busca livre'}[k]||k);
function makeReport(mode){
 const rows=reportRows(mode), filters=mode==='all'?{}:filterState(), refs=[...new Set(rows.map(r=>r.source_url))].map(url=>snapshot.sources.find(s=>s.URL===url)||{URL:url,'Referência':url});
 const summary={observations:rows.length,populations:new Set(rows.map(r=>r.population_code)).size,markers:new Set(rows.map(r=>[r.gene,r.variant,r.allele].join('|'))).size,curated:rows.filter(r=>r.id<1000).length,automated:rows.filter(r=>r.id>=1000).length};
 const cmp=mode==='comparison'&&comparison?{delta_pp:comparison.delta_pp,ratio_b_a:comparison.ratio_b_a,a:comparison.a.id,b:comparison.b.id}:null;
 const query={version:snapshot.version,source_hash:snapshot.input_sha256,ingestion:snapshot.ingestion,mode,filters,record_ids:rows.map(r=>r.id),map_marker:mode==='map'?$('mapmarker').value:null,comparison:cmp};
 const text=[reportTitle,'RELATÓRIO DE PESQUISA DESCRITIVA',reportModes.find(m=>m[0]===mode)[1],'Gerado em '+new Date().toISOString(),'Versão: '+snapshot.version,'Coleta 1KG: '+reportFmt(snapshot.ingestion?.retrieved_at),'SHA-256 matriz: '+snapshot.input_sha256,'SHA-256 1KG: '+reportFmt(snapshot.ingestion?.raw_sha256),'','1. RECORTE E MÉTODO',Object.keys(filters).length?Object.entries(filters).map(([k,v])=>labelOf(k)+': '+v).join('\n'):'Sem filtros no recorte.',summary.observations+' observações; '+summary.populations+' recortes populacionais; '+summary.markers+' marcadores; '+summary.curated+' curadas; '+summary.automated+' automatizadas.','', '2. RESULTADOS'];
 if(!rows.length)text.push('Nenhuma observação corresponde ao recorte.');
 if(cmp)text.push('A ID '+cmp.a+'; B ID '+cmp.b+'. Diferença B − A: '+pp(cmp.delta_pp)+' p.p. Razão B/A: '+(cmp.ratio_b_a===null?'Indefinida (A=0)':pp(cmp.ratio_b_a)+'×')+'.');
 for(const r of rows)text.push('ID '+r.id+' | '+r.population+' ('+r.population_code+') | '+markerLabel(r)+' | '+pct(r.frequency)+' | '+r.measure+' | N: '+reportFmt(r.n_individuals)+' | AN: '+reportFmt(r.n_alleles)+' | AC: '+reportFmt(r.allele_count));
 text.push('','3. LIMITAÇÕES',reportLimits,'','4. REFERÊNCIAS');
 refs.forEach(s=>text.push(s['Referência']+' ('+reportFmt(s.Ano)+') — '+s.URL+' — '+reportFmt(s['Uso / localizador'])));
 text.push('','5. APÊNDICE DE RASTREABILIDADE (TODOS OS CAMPOS)');
 rows.forEach(r=>{text.push('\nObservação '+r.id);Object.entries(r).forEach(([k,v])=>text.push((fieldNames[k]||k)+': '+reportFmt(v)));});
 text.push('','6. PARÂMETROS REPRODUZÍVEIS',JSON.stringify(query,null,2));
 const html='<h1>'+esc(reportTitle)+'</h1><p>Relatório de pesquisa descritiva · '+esc(reportModes.find(m=>m[0]===mode)[1])+'</p><p>Versão '+esc(snapshot.version)+' · Gerado em '+esc(new Date().toISOString())+'</p><h2>1. Recorte e método</h2><p>'+summary.observations+' observações · '+summary.populations+' recortes · '+summary.markers+' marcadores · '+summary.curated+' curadas · '+summary.automated+' automatizadas</p><p>'+esc(Object.entries(filters).map(([k,v])=>labelOf(k)+': '+v).join('; ')||'Sem filtros no recorte.')+'</p><p>Coleta 1KG: '+esc(reportFmt(snapshot.ingestion?.retrieved_at))+'</p><h2>2. Resultados</h2>'+(cmp?'<p>Diferença B − A: '+esc(pp(cmp.delta_pp))+' p.p. · Razão B/A: '+esc(cmp.ratio_b_a===null?'Indefinida (A=0)':pp(cmp.ratio_b_a)+'×')+'</p>':'')+(rows.length?'<table><caption>Observações do recorte</caption><thead><tr><th>ID / população</th><th>Marcador</th><th>Medida / frequência</th><th>N / AN / AC</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r.id+' · '+esc(r.population_code)+'<br>'+esc(r.population)+'</td><td>'+esc(markerLabel(r))+'</td><td>'+esc(r.measure)+'<br><strong>'+pct(r.frequency)+'</strong></td><td>'+esc([r.n_individuals,r.n_alleles,r.allele_count].map(reportFmt).join(' / '))+'</td></tr>').join('')+'</tbody></table>':'<p>Nenhuma observação corresponde ao recorte.</p>')+'<h2>3. Limitações</h2><p>'+esc(reportLimits)+'</p><h2>4. Referências</h2>'+refs.map(s=>'<p>'+esc(s['Referência'])+' ('+esc(reportFmt(s.Ano))+'). '+esc(reportFmt(s['Uso / localizador']))+'. <a href="'+esc(s.URL)+'">'+esc(s.URL)+'</a></p>').join('')+'<h2>5. Apêndice de rastreabilidade</h2>'+rows.map(r=>'<div class="report-record"><h3>Observação '+r.id+'</h3><dl>'+Object.entries(r).map(([k,v])=>'<dt>'+esc(fieldNames[k]||k)+'</dt><dd>'+esc(reportFmt(v))+'</dd>').join('')+'</dl></div>').join('')+'<h2>6. Parâmetros reproduzíveis</h2><pre>'+esc(JSON.stringify(query,null,2))+'</pre>';
 return {rows,summary,query,text:text.join('\n'),html};
}
const reportCSS='body{font:11pt/1.45 system-ui,sans-serif;color:#172b30;background:#fff;max-width:900px;margin:28px auto;padding:0 20px}h1{font-size:21pt}h2{font-size:15pt;margin-top:1.4em}h3{font-size:12pt}p{margin:7px 0}table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border-bottom:1px solid #999;padding:6px;text-align:left;vertical-align:top}caption{text-align:left;font-weight:bold}dl{display:grid;grid-template-columns:minmax(100px,30%) minmax(0,1fr);gap:3px 10px}dt{font-weight:bold}dd{margin:0;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:9pt}a{color:#16393d;overflow-wrap:anywhere}.report-record{border-top:1px solid #aaa}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4;margin:15mm}@media print{body{margin:0;padding:0;max-width:none}h2,h3{break-after:avoid}a{color:#000}}';
function refreshReport(){
 const r=makeReport($('reportmode').value);
 $('report-status').textContent=r.summary.observations+' observações no relatório · '+r.summary.markers+' marcadores · '+r.summary.populations+' recortes';
 if($('report-detail').open)$('report-preview').innerHTML=r.html;else $('report-preview').replaceChildren();
 return r;
}
function preset(name){
 $('reset').click();
 if(name==='1kg')$('f_sample_scope').value='1KG população constituinte';
 if(name==='super')$('f_sample_scope').value='1KG superpopulação (sobreposta)';
 if(name==='ancient')$('f_gene').value='EPAS1';
 if(name==='lactase')$('f_gene').value='MCM6/LCT';
 if(name==='pigment')$('f_gene').value='SLC24A5';
 render();
 $('explorar').scrollIntoView({block:'start'});
}
function linkToResearch(){
 const url=new URL(location.href);url.search='';
 for(const [k,v] of Object.entries(filterState()))url.searchParams.set(k,v);
 if($('mapmarker').value)url.searchParams.set('map',$('mapmarker').value);
 if($('a').value)url.searchParams.set('a',$('a').value);
 if($('b').value)url.searchParams.set('b',$('b').value);
 url.searchParams.set('versao',snapshot.version);if(snapshot.ingestion?.raw_sha256)url.searchParams.set('snapshot',snapshot.ingestion.raw_sha256);url.hash='explorar';return url.href;
}
async function copyResearch(text){try{await navigator.clipboard.writeText(text);$('report-feedback').textContent='Copiado.';}catch{ $('report-feedback').textContent='Cópia automática indisponível. Use o campo abaixo.';$('report-copyfallback').hidden=false;$('report-copyfallback').value=text;$('report-copyfallback').focus();$('report-copyfallback').select();}}
function restoreResearch(){
 const p=new URLSearchParams(location.search);
 if((p.has('snapshot')&&p.get('snapshot')!==snapshot.ingestion?.raw_sha256)||(p.has('versao')&&p.get('versao')!==snapshot.version))$('report-feedback').textContent='A versão ou coleta atual difere daquela do link; o recorte foi reaplicado aos dados atuais.';
 for(const [k] of filterDefs){const v=p.get(k);if(v&&Array.from($('f_'+k).options).some(o=>o.value===v))$('f_'+k).value=v;}
 for(const k of ['minfreq','maxfreq','minn','query'])if(p.has(k))$(k).value=p.get(k);
 render();
 for(const [id,key] of [['mapmarker','map'],['a','a']]){const v=p.get(key);if(v&&[...$(id).options].some(o=>o.value===v)){$(id).value=v;$(id).dispatchEvent(new Event('change'));}}
 if(p.has('b')&&[...$('b').options].some(o=>o.value===p.get('b'))){$('b').value=p.get('b');compare();}
}
$('reportmode').innerHTML=reportModes.map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join('');
$('reportmode').onchange=refreshReport;
$('report-refresh').onclick=()=>{$('report-detail').open=true;refreshReport();};
$('report-detail').addEventListener('toggle',()=>{if($('report-detail').open)refreshReport();});
$('report-txt').onclick=()=>dl('relatorio-'+$('reportmode').value+'.txt',refreshReport().text,'text/plain;charset=utf-8');
$('report-html').onclick=()=>dl('relatorio-'+$('reportmode').value+'.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relatório de pesquisa</title><style>'+reportCSS+'</style><main>'+refreshReport().html+'</main></html>','text/html;charset=utf-8');
$('report-copy').onclick=()=>copyResearch(refreshReport().text);
$('report-share').onclick=()=>copyResearch(linkToResearch());
$('report-print').onclick=()=>{const open=$('report-detail').open;$('report-detail').open=true;refreshReport();document.body.classList.add('printing-report');try{window.print();}finally{document.body.classList.remove('printing-report');$('report-detail').open=open;}};
document.querySelectorAll('[data-research-preset]').forEach(b=>b.onclick=()=>preset(b.dataset.researchPreset));
document.querySelectorAll('[data-report-mode]').forEach(b=>b.onclick=()=>{$('reportmode').value=b.dataset.reportMode;refreshReport();$('relatorio').scrollIntoView({block:'start'});$('reportmode').focus({preventScroll:true});});
$('filters').addEventListener('input',refreshReport);
for(const id of ['reset','mapmarker','a','b'])$(id).addEventListener(id==='reset'?'click':'change',refreshReport);
restoreResearch();refreshReport();
