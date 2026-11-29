
/* Trilha educativa: exercícios locais, com dados do recorte e feedback verificável. */
const eduGlossary=[
 ['DNA','Material que guarda informações hereditárias.'],
 ['Gene','Trecho de DNA que contém instruções para produzir moléculas funcionais.'],
 ['Variante','Diferença na sequência do DNA em um lugar específico.'],
 ['Alelo','Uma das versões do DNA nesse lugar.'],
 ['Frequência de alelo','Parte das cópias examinadas que apresenta a versão escolhida. Não é necessariamente a parte das pessoas que a possuem.'],
 ['Haplótipo','Conjunto de versões de trechos próximos do DNA que podem ser herdados juntos.'],
 ['População amostral','Grupo incluído numa pesquisa, não a totalidade de uma população nacional.'],
 ['Ancestralidade genética','Relação entre o DNA de uma pessoa e o de seus antepassados; não é equivalente a raça ou nacionalidade.'],
 ['Característica observável','Aspecto do corpo ou do seu funcionamento, influenciado por fatores hereditários e ambientais.'],
 ['Seleção natural','Processo em que diferenças hereditárias associadas à sobrevivência e reprodução podem mudar de frequência ao longo das gerações.'],
 ['Pontos percentuais','Diferença direta entre duas porcentagens: de 20% para 30%, são 10 pontos percentuais.'],
 ['Faixa de incerteza','Intervalo calculado pelo estudo segundo seu método; não é uma garantia para cada pessoa.'],
 ['AC e AN','AC conta as cópias da versão escolhida; AN conta todas as cópias examinadas naquele ponto do DNA.'],
 ['Zero e ausência','Zero indica que o valor observado ou estimado é zero; sem dados significa que não há resultado disponível.'],
 ['Fonte científica','Publicação ou base de dados que permite verificar o resultado e entender como foi obtido.']
];
function eduQuestions(rows){
 const q=[
 {prompt:'Uma frequência de 30% de uma versão do DNA significa necessariamente que 30% das pessoas possuem a característica associada?',choices:['Sim, sempre.','Não. Cópias de DNA e pessoas são unidades diferentes.','Sim, quando o grupo é grande.'],correct:1,why:'Em muitos trechos do DNA uma pessoa tem duas cópias. Além disso, uma característica pode depender de várias diferenças hereditárias e do ambiente.'},
 {prompt:'Uma pesquisa não encontrou registros para um filtro. O que podemos concluir?',choices:['A diferença no DNA não existe.','O valor é certamente zero.','Não há informação disponível neste recorte.'],correct:2,why:'Uma pesquisa sem registros não mede uma frequência. Não se pode transformar uma ausência de dados em um número.'},
 {prompt:'Podemos somar os cinco grupos maiores do 1000 Genomas aos 26 grupos menores para contar pessoas?',choices:['Não, pois os grupos maiores incluem os menores.','Sim, porque todos os nomes são distintos.','Sim, se os valores forem arredondados.'],correct:0,why:'Os dois níveis descrevem conjuntos sobrepostos. A soma repetiria participantes.'},
 {prompt:'Uma diferença encontrada entre dois grupos comprova que a origem geográfica é a causa da diferença?',choices:['Sim.','Não. A diferença observada, sozinha, não demonstra sua causa.','Sim, se uma porcentagem for maior que 50%.'],correct:1,why:'A história das populações e vários outros fatores podem influenciar os números. São necessárias outras evidências para investigar a causa.'}
 ];
 const row=rows.find(r=>Number.isInteger(r.allele_count)&&Number.isInteger(r.n_alleles)&&r.n_alleles>0);
 if(row)q.unshift({prompt:'No registro '+row.id+' ('+row.population+', '+row.variant+' '+row.allele+'), foram encontradas '+row.allele_count+' cópias da versão escolhida entre '+row.n_alleles+' cópias examinadas. Qual é a porcentagem?',choices:['Dividir o total pelo número encontrado.','Dividir '+row.allele_count+' por '+row.n_alleles+' e multiplicar por 100.','Usar o número de cópias encontradas como porcentagem.'],correct:1,why:'A conta resulta em '+plainPct(row.allele_count/row.n_alleles)+', compatível com o registro. A unidade é cópias de DNA, não pessoas.',id:row.id,source:row.source_url});
 const zero=rows.find(r=>r.frequency===0);
 if(zero)q.push({prompt:'O registro '+zero.id+' mostra 0% em '+zero.population+'. Isso prova que a versão não existe em nenhuma pessoa dessa origem?',choices:['Sim.','Não. O zero diz respeito ao resultado estudado.','Sim, se outros grupos tiverem valor maior.'],correct:1,why:'O registro não permite generalizar para todas as pessoas fora da amostra. Consulte a fonte e a forma de contagem.',id:zero.id,source:zero.source_url});
 return q;
}
let eduActive=[],eduAnswers=new Map();
function eduReset(){
 eduActive=eduQuestions(current);eduAnswers=new Map();
 $('edu-quiz').innerHTML=eduActive.map((q,i)=>'<fieldset class="edu-question"><legend>'+esc((i+1)+'. '+q.prompt)+'</legend>'+q.choices.map((c,k)=>'<label class="edu-option"><input type="radio" name="edu-q'+i+'" value="'+k+'"> <span>'+esc(c)+'</span></label>').join('')+'<p id="edu-feedback-'+i+'" role="status" class="edu-feedback"></p></fieldset>').join('');
 $('edu-score').textContent='0 de '+eduActive.length+' respondidas nesta sessão.';
 $('edu-quiz').querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{
  const i=Number(el.name.slice(5)),q=eduActive[i],correct=Number(el.value)===q.correct;
  eduAnswers.set(i,correct);
  $('edu-feedback-'+i).textContent=(correct?'Correto. ':'Revise sua resposta. ')+q.why;
  $('edu-score').textContent=eduAnswers.size+' de '+eduActive.length+' respondidas; '+[...eduAnswers.values()].filter(Boolean).length+' corretas nas respostas atuais.';
 }));
}
function eduInit(){
 $('edu-glossary').innerHTML=eduGlossary.map(([a,b])=>'<details><summary>'+esc(a)+'</summary><p>'+esc(b)+'</p></details>').join('');
 $('edu-reset').onclick=eduReset;
 $('edu-practice').onclick=()=>{eduReset();$('edu-quiz').closest('details').open=true;$('aprender').scrollIntoView({block:'start'});$('edu-reset').focus({preventScroll:true});};
 eduReset();
}
eduInit();
