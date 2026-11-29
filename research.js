
/* Camada de pesquisa e relatório. Sem dependências externas e sem modificar os dados. */

/* Explicação determinística, baseada exclusivamente nas observações selecionadas. */
const plainHelp={
region:'Escolha a área do mundo à qual o grupo estudado está associado. O mapa não indica a origem exata de cada pessoa.',
population_code:'Escolha um grupo de pessoas incluídas em um estudo. O grupo não representa necessariamente todos os habitantes de um país.',
gene:'Escolha uma parte do nosso material hereditário que os pesquisadores relacionam a uma característica do corpo.',
variant:'Escolha uma diferença específica no DNA, o material que herdamos dos pais. O código identifica exatamente a diferença estudada.',
allele:'Escolha a versão da diferença no DNA que será contada. Uma letra é um código de identificação, não uma categoria de pessoa.',
phenotype:'Escolha uma característica observável, como a cor da pele ou a capacidade de digerir leite. A associação não determina o resultado de cada pessoa.',
selection:'Escolha uma explicação estudada para mudanças hereditárias ao longo de gerações. Uma hipótese não é automaticamente uma causa comprovada.',
evolution_period:'Escolha o período estimado em que uma diferença surgiu ou se tornou mais comum. Algumas datas são aproximadas.',
sample_period:'Escolha quando viveram as pessoas cujos dados foram estudados. Isso é diferente da data da publicação.',
measure:'Escolha o tipo de contagem feita pelo estudo. Nem todas as porcentagens medem a mesma coisa.',
review_status:'Escolha como o registro foi conferido: na publicação original ou nas contagens da base de dados.',
sample_scope:'Escolha o nível do grupo estudado. Os grupos maiores do 1000 Genomas incluem os menores: não devem ser somados.',
panel_group:'Escolha um dos cinco grandes agrupamentos usados pelo projeto 1000 Genomas. Eles são agrupamentos de pesquisa, não raças.',
source_url:'Escolha a publicação ou base de dados de onde vieram os números.',
minfreq:'Mostra apenas resultados iguais ou superiores à porcentagem escolhida.',
maxfreq:'Mostra apenas resultados iguais ou inferiores à porcentagem escolhida.',
minn:'Mostra apenas registros com quantidade publicada de participantes igual ou maior que o valor escolhido. Dados sem esse número ficam de fora.',
query:'Procura palavras ou códigos nas informações disponíveis. Combine com outros filtros para refinar.'
};
const plainGenes={
'SLC24A5':'Está relacionado à produção e distribuição do pigmento que dá cor à pele.',
'SLC45A2':'Participa de processos ligados à produção de pigmento da pele.',
'HERC2':'Algumas diferenças nessa região influenciam o funcionamento de genes ligados à pigmentação, inclusive dos olhos.',
'OCA2':'Participa da produção do pigmento que dá cor aos olhos, à pele e aos cabelos.',
'DDB1':'Está ligado a processos celulares e algumas diferenças nessa região foram associadas à cor da pele.',
'MFSD12':'Participa de processos ligados à produção de pigmento e algumas diferenças foram associadas à cor da pele.',
'EPAS1':'Participa da resposta do corpo à falta de oxigênio. Uma versão estudada tornou-se comum entre grupos do planalto tibetano.',
'TYRP1':'Participa da produção de pigmento. Uma diferença específica foi relacionada ao cabelo loiro nas Ilhas Salomão.',
'MCM6/LCT':'Esta região ajuda a explicar por que algumas pessoas continuam a digerir o açúcar do leite na idade adulta.'
};
const plainScope={'1KG população constituinte':'grupo específico do projeto 1000 Genomas','1KG superpopulação (sobreposta)':'agrupamento maior do projeto 1000 Genomas, que inclui grupos menores','Estudo curado externo':'grupo ou período estudado em uma publicação científica'};
const plainGroup={AFR:'grupos africanos e da diáspora africana',EUR:'grupos de origem europeia',EAS:'grupos do leste da Ásia',SAS:'grupos do sul da Ásia',AMR:'grupos das Américas com diferentes origens'};
const plainModes={selection:'A pesquisa reúne os resultados que correspondem aos filtros escolhidos.',map:'A pesquisa mostra, em diferentes lugares, os resultados referentes à mesma diferença no DNA e ao mesmo tipo de contagem.',time:'A pesquisa reúne resultados de pessoas que viveram em diferentes épocas.',comparison:'A pesquisa compara dois registros compatíveis.',all:'A pesquisa reúne todas as observações disponíveis no atlas, sem aplicar filtros.'};
const plainMeasures=r=>r.measure.toLowerCase().includes('haplot')?'um conjunto de diferenças no DNA que costuma ser herdado junto':r.measure.toLowerCase().includes('alélic')?'uma versão específica de um trecho do DNA':'a característica medida pelo estudo';
const plainPct=x=>x===0?'0%':x===1?'100%':x<.0001?'< 0,01%':x>.9999?'> 99,99%':pct(x);
function plainFilterValue(k,v){
 if(k==='gene')return v+(plainGenes[v]?' — '+plainGenes[v]:'');
 if(k==='population_code')return all.find(r=>r.population_code===v)?.population||v;
 if(k==='panel_group')return plainGroup[v]||v;
 if(k==='sample_scope')return plainScope[v]||v;
 if(k==='source_url')return snapshot.sources.find(s=>s.URL===v)?.Referência||v;
 if(k==='minfreq'||k==='maxfreq')return v+'%';
 return v;
}
function plainRow(r){
 let s='No grupo '+r.population+(r.time_order!=null?' ('+r.sample_period.replace('AP','antes de 1950')+')':'')+', o resultado de '+r.gene+' ('+r.variant+', versão '+r.allele+') foi '+plainPct(r.frequency)+': proporção '+(r.measure.toLowerCase().includes('estimada')?'estimada':'observada')+' de '+plainMeasures(r)+'.';
 if(r.n_alleles!=null&&r.allele_count!=null)s+=' O estudo contou '+r.allele_count+' cópias dessa versão entre '+r.n_alleles+' cópias de DNA examinadas.';
 else if(r.n_individuals!=null)s+=' O número de participantes ou amostras informado pelo estudo é '+r.n_individuals+'; não foi usado para calcular uma nova contagem de cópias.';
 if(r.ci_low!=null&&r.ci_high!=null)s+=' O estudo estimou uma faixa de incerteza de '+plainPct(r.ci_low)+' a '+plainPct(r.ci_high)+'.';
 if(r.frequency===0)s+=' O resultado zero não prova que essa versão seja inexistente fora do grupo estudado.';
 if(r.frequency===1)s+=' O resultado foi de 100% na medida publicada; isso não prova que todas as pessoas dessa origem tenham essa versão.';
 return s;
}
function plainBuckets(rows){
 const m=new Map();
 for(const r of rows){const k=[marker(r),r.source_url,r.sample_scope].join('|');if(!m.has(k))m.set(k,[]);m.get(k).push(r);}
 return [...m.values()];
}
function plainNarrative(mode,full=false){
 const rows=reportRows(mode), filters=mode==='all'?{}:filterState();
 const intro=plainModes[mode]||plainModes.selection;
 const p=[intro];
 const fs=Object.entries(filters);
 if(fs.length)p.push('Você escolheu: '+fs.map(([k,v])=>labelOf(k)+': '+plainFilterValue(k,v)).join('; ')+'.');
 else p.push('Nenhum filtro adicional foi aplicado.');
 if(!rows.length){p.push('Não há resultados para esta combinação. Isso não significa que a diferença no DNA não exista. Experimente retirar um filtro ou ampliar a pesquisa.');return p;}
 const groups=new Set(rows.map(r=>r.population_code)),genes=[...new Set(rows.map(r=>r.gene))];
 p.push('Foram encontrados '+rows.length+' registros, referentes a '+groups.size+' grupos ou períodos de estudo. Um registro é um resultado de pesquisa, não uma pessoa.');
 for(const g of genes)if(plainGenes[g])p.push('Sobre '+g+': '+plainGenes[g]);
 if(mode==='comparison'&&comparison){
  const {a,b,delta_pp,ratio_b_a}=comparison;
  p.push(plainRow(a),plainRow(b));
  if(Math.abs(delta_pp)<1e-10)p.push('As duas porcentagens são iguais nos registros selecionados.');
  else p.push('A porcentagem do grupo B é '+pp(Math.abs(delta_pp))+' pontos percentuais '+(delta_pp>0?'maior':'menor')+' que a do grupo A. Pontos percentuais são a diferença direta entre duas porcentagens.');
  if(ratio_b_a===null)p.push('Não é possível calcular quantas vezes B representa A porque A tem valor zero.');
  else p.push('Dividindo o valor de B pelo de A, o resultado é '+pp(ratio_b_a)+'. Essa relação descreve os números observados, não a chance de uma pessoa ter uma característica.');
 }else if(mode==='time'){
  const temporal=rows.slice().sort((a,b)=>a.time_order-b.time_order);
  temporal.forEach(r=>p.push(plainRow(r)));
  if(temporal.length>1){const a=temporal[0],b=temporal.at(-1),d=(b.frequency-a.frequency)*100;p.push('Entre o período mais antigo e o mais recente selecionados, a diferença observada foi de '+pp(Math.abs(d))+' pontos percentuais'+(d===0?', sem mudança líquida':d>0?', com aumento':', com redução')+'. Os grupos não são as mesmas pessoas acompanhadas ao longo do tempo. Os números não revelam, sozinhos, por que houve a mudança.');}
 }else{
  const buckets=plainBuckets(rows);
  p.push('Os resultados foram separados por diferença estudada, tipo de contagem, fonte e nível do grupo. Não foi calculada uma média geral de medidas diferentes.');
  for(const bucket of (full?buckets:buckets.slice(0,4))){
   const r=bucket[0];
   p.push('Sobre '+markerLabel(r)+': '+(plainGenes[r.gene]||'O estudo identificou esta diferença no DNA. Consulte a fonte para entender a relação com o corpo.'));
   if(bucket.length===1)p.push(plainRow(r));
   else{
    const sorted=bucket.slice().sort((a,b)=>a.frequency-b.frequency),lo=sorted[0],hi=sorted.at(-1),low=sorted.filter(r=>r.frequency===lo.frequency).map(r=>r.population),high=sorted.filter(r=>r.frequency===hi.frequency).map(r=>r.population);
    p.push('Nesta comparação de '+bucket.length+' registros semelhantes, as porcentagens vão de '+plainPct(lo.frequency)+' a '+plainPct(hi.frequency)+'. '+(lo.frequency===hi.frequency?'Os valores são iguais.':'Menor valor: '+low.join('; ')+'. Maior valor: '+high.join('; ')+'.'));
    if(full)for(const item of bucket)p.push(plainRow(item));
   }
  }
  if(!full&&buckets.length>4)p.push('Há mais '+(buckets.length-4)+' conjuntos de resultados. O relatório completo descreve todos eles.');
 }
 if(rows.some(r=>r.sample_scope==='1KG superpopulação (sobreposta)'))p.push('Os grupos maiores do projeto 1000 Genomas incluem grupos menores. Somá-los contaria algumas pessoas mais de uma vez.');
 p.push('Esses resultados descrevem as pessoas estudadas. Não permitem prever a aparência, a saúde ou as capacidades de uma pessoa, nem definir raças humanas. Uma diferença no DNA não determina sozinha uma característica. Os resultados ausentes e os valores zero têm significados diferentes.');
 return p;
}
function plainDocument(mode){
 const rows=reportRows(mode),paragraphs=plainNarrative(mode,true),refs=[...new Set(rows.map(r=>r.source_url))].map(url=>snapshot.sources.find(s=>s.URL===url)||{URL:url,'Referência':url});
 const title='Entenda sua pesquisa';
 const text=[title,'Observatório da Diversidade Evolutiva Humana','Versão '+snapshot.version,'',...paragraphs,'','De onde vieram os dados:',...refs.map(r=>r['Referência']+' — '+r.URL),'','Identificação dos resultados: '+rows.map(r=>r.id).join(', '),'Código de verificação da base: '+snapshot.input_sha256,'Código de verificação das contagens: '+reportFmt(snapshot.ingestion?.raw_sha256)].join('\n\n');
 const html='<h2>'+title+'</h2>'+paragraphs.map(s=>'<p>'+esc(s)+'</p>').join('')+'<h3>De onde vieram os dados</h3>'+refs.map(r=>'<p>'+esc(r['Referência'])+' — <a href="'+esc(r.URL)+'">'+esc(r.URL)+'</a></p>').join('')+'<p>Identificação dos resultados: '+esc(rows.map(r=>r.id).join(', '))+'</p><p>Versão '+esc(snapshot.version)+' · Código de verificação: '+esc(snapshot.input_sha256)+' · '+esc(reportFmt(snapshot.ingestion?.raw_sha256))+'</p>';
 return {rows,text,html};
}
function installPlainHelp(){
 for(const [k] of filterDefs){
  const control=$('f_'+k);if(!control)continue;
  const help=document.createElement('p');help.className='plain-help';help.id='help-'+k;control.after(help);control.setAttribute('aria-describedby',help.id);
 }
 for(const k of ['minfreq','maxfreq','minn','query']){
  const control=$(k);if(!control)continue;const help=document.createElement('p');help.className='plain-help';help.id='help-'+k;control.after(help);control.setAttribute('aria-describedby',help.id);
 }
 for(const [id,desc] of Object.entries({mapmarker:'Escolha a diferença no DNA que deseja ver no mapa. Os pontos representam grupos estudados, não pessoas individuais.',a:'Escolha o primeiro resultado que deseja entender.',b:'Escolha o segundo resultado. O sistema oferece apenas comparações do mesmo tipo, fonte e nível de grupo.',reportmode:'Escolha quais resultados deverão aparecer no texto final.',reportlevel:'Escolha uma explicação em palavras comuns ou o relatório com todos os dados e detalhes científicos.'})){
  const control=$(id);if(!control)continue;const h=document.createElement('p');h.className='plain-help';h.id='help-'+id;h.textContent=desc;control.after(h);control.setAttribute('aria-describedby',h.id);
 }
 const presets={all:'Explore todos os resultados disponíveis.', '1kg':'Veja separadamente os 26 grupos do projeto internacional.',super:'Veja os cinco agrupamentos maiores sem somá-los aos grupos menores.',pigment:'Explore diferenças relacionadas à cor da pele.',ancient:'Veja como uma diferença encontrada no planalto tibetano variou ao longo de milhares de anos.',lactase:'Explore diferenças relacionadas à digestão do leite na idade adulta.'};
 document.querySelectorAll('[data-research-preset]').forEach(b=>{const h=document.createElement('span');h.className='preset-help';h.textContent=presets[b.dataset.researchPreset];b.append(h);});
}
function refreshPlain(){
 for(const [k] of filterDefs){const el=$('f_'+k),h=$('help-'+k);if(h)h.textContent=plainHelp[k]+(el.value?' Selecionado: '+plainFilterValue(k,el.value)+'.':'');}
 for(const k of ['minfreq','maxfreq','minn','query']){const el=$(k),h=$('help-'+k);if(h)h.textContent=plainHelp[k]+(el.value?' Valor atual: '+plainFilterValue(k,el.value)+'.':'');}
 for(const [id,mode] of [['plain-selection','selection'],['plain-map','map'],['plain-time','time'],['plain-comparison','comparison']]){
  const target=$(id);if(target)target.innerHTML=plainNarrative(mode).map(s=>'<p>'+esc(s)+'</p>').join('');
 }
 const doc=plainNarrative($('reportmode').value);$('plain-report-summary').innerHTML=doc.map(s=>'<p>'+esc(s)+'</p>').join('');
}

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
 const explanation=plainDocument(mode);
 return {rows,summary,query,text:text.join('\n')+'\n\nEXPLICAÇÃO EM LINGUAGEM SIMPLES\n\n'+explanation.text,html:html+'<section>'+explanation.html+'</section>'};
}
const reportCSS='body{font:11pt/1.45 system-ui,sans-serif;color:#172b30;background:#fff;max-width:900px;margin:28px auto;padding:0 20px}h1{font-size:21pt}h2{font-size:15pt;margin-top:1.4em}h3{font-size:12pt}p{margin:7px 0}table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border-bottom:1px solid #999;padding:6px;text-align:left;vertical-align:top}caption{text-align:left;font-weight:bold}dl{display:grid;grid-template-columns:minmax(100px,30%) minmax(0,1fr);gap:3px 10px}dt{font-weight:bold}dd{margin:0;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:9pt}a{color:#16393d;overflow-wrap:anywhere}.report-record{border-top:1px solid #aaa}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4;margin:15mm}@media print{body{margin:0;padding:0;max-width:none}h2,h3{break-after:avoid}a{color:#000}}';
function selectedReport(){const mode=$('reportmode').value;if($('reportlevel').value==='plain'){const x=plainDocument(mode);return {...x,summary:{observations:x.rows.length,markers:new Set(x.rows.map(markerLabel)).size,populations:new Set(x.rows.map(r=>r.population_code)).size}};}return makeReport(mode);}
function refreshReport(){
 const r=selectedReport();
 refreshPlain();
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
 refreshReport();
 $('explorar').scrollIntoView({block:'start'});
}
function linkToResearch(){
 const url=new URL(location.href);url.search='';
 for(const [k,v] of Object.entries(filterState()))url.searchParams.set(k,v);
 if($('mapmarker').value)url.searchParams.set('map',$('mapmarker').value);
 if($('a').value)url.searchParams.set('a',$('a').value);
 if($('b').value)url.searchParams.set('b',$('b').value);
 url.searchParams.set('relatorio',$('reportmode').value);url.searchParams.set('linguagem',$('reportlevel').value);url.searchParams.set('versao',snapshot.version);if(snapshot.ingestion?.raw_sha256)url.searchParams.set('snapshot',snapshot.ingestion.raw_sha256);url.hash='explorar';return url.href;
}
async function copyResearch(text){try{await navigator.clipboard.writeText(text);$('report-feedback').textContent='Copiado.';}catch{ $('report-feedback').textContent='Cópia automática indisponível. Use o campo abaixo.';$('report-copyfallback').hidden=false;$('report-copyfallback').value=text;$('report-copyfallback').focus();$('report-copyfallback').select();}}
function restoreResearch(){
 const p=new URLSearchParams(location.search);
 if([...$('reportmode').options].some(o=>o.value===p.get('relatorio')))$('reportmode').value=p.get('relatorio');
 if(['plain','technical'].includes(p.get('linguagem')))$('reportlevel').value=p.get('linguagem');
 if((p.has('snapshot')&&p.get('snapshot')!==snapshot.ingestion?.raw_sha256)||(p.has('versao')&&p.get('versao')!==snapshot.version))$('report-feedback').textContent='A versão ou coleta atual difere daquela do link; o recorte foi reaplicado aos dados atuais.';
 for(const [k] of filterDefs){const v=p.get(k);if(v&&Array.from($('f_'+k).options).some(o=>o.value===v))$('f_'+k).value=v;}
 for(const k of ['minfreq','maxfreq','minn','query'])if(p.has(k))$(k).value=p.get(k);
 render();
 for(const [id,key] of [['mapmarker','map'],['a','a']]){const v=p.get(key);if(v&&[...$(id).options].some(o=>o.value===v)){$(id).value=v;$(id).dispatchEvent(new Event('change'));}}
 if(p.has('b')&&[...$('b').options].some(o=>o.value===p.get('b'))){$('b').value=p.get('b');compare();}
}
$('reportmode').innerHTML=reportModes.map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join('');
$('reportmode').onchange=refreshReport;
$('reportlevel').onchange=refreshReport;
installPlainHelp();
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
