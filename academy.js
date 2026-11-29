
const acUnits=JSON.parse(document.getElementById('academy-data').textContent);
const acKey='odeh-academy-3-local';
const acDefault=()=>({done:{},attempts:{},pre:null,post:null,postBest:null,retention:{},review:{},completedAt:null});
let acState=acDefault(),acStorage=true,acIndex=0,acSession=null;
try{const raw=localStorage.getItem(acKey);if(raw){const v=JSON.parse(raw);if(v&&v.done&&v.attempts&&v.review)acState={...acDefault(),...v};}}catch{acStorage=false;}
function acSave(){try{localStorage.setItem(acKey,JSON.stringify(acState));}catch{acStorage=false;}$('ac-storage').textContent=acStorage?'Progresso salvo neste navegador. Nenhum envio de respostas ao servidor.':'Armazenamento indisponível: o progresso vale apenas nesta sessão.';}
const acNow=()=>Date.now(),acDay=86400000;
function acQuestions(mode){
 if(mode==='pre')return acUnits.map(u=>u.questions[0]);
 if(mode==='post')return acUnits.map(u=>u.questions[1]);
 if(mode==='ret7'||mode==='ret30')return acUnits.map(u=>u.questions[2]);
 if(mode==='review'){const due=Object.entries(acState.review).filter(([,v])=>v.due<=acNow()).map(([id])=>id);return acUnits.flatMap(u=>u.questions).filter(q=>due.includes(q.id));}
 const u=acUnits[acIndex];return u.questions.slice().sort((a,b)=>(acState.attempts[b.id]?.wrong||0)-(acState.attempts[a.id]?.wrong||0));
}
function acEligible(mode){const days=mode==='ret7'?7:30;return !!acState.post&&acNow()>=acState.post.at+days*acDay;}
function acDashboard(){
 const n=Object.keys(acState.done).length;
 $('ac-progress').textContent=n+' de 16 unidades concluídas. Diagnóstico: '+(acState.pre?acState.pre.score+'/16':'não realizado')+'. Avaliação final: '+(acState.post?acState.post.score+'/16':'não realizada')+'.';
 $('ac-meter').value=n;
 $('ac-unit').innerHTML=acUnits.map((u,i)=>'<option value="'+i+'">'+u.id+'. '+esc(u.title)+(acState.done[u.id]?' — concluída':'')+'</option>').join('');
 $('ac-unit').value=String(acIndex);
 $('ac-due').textContent=Object.values(acState.review).filter(v=>v.due<=acNow()).length+' questões disponíveis para revisão espaçada.';
 $('ac-certificate').disabled=!(n===16&&acState.pre&&acState.post&&(acState.postBest||acState.post).score>=14);
 $('ac-ret7').disabled=!acEligible('ret7');$('ac-ret30').disabled=!acEligible('ret30');
 acSave();
}
function acLesson(){
 const u=acUnits[acIndex];
 $('ac-lesson').innerHTML='<h3>'+esc(u.id+'. '+u.title)+'</h3><p>'+esc(u.lesson)+'</p><p><strong>Pesquisa orientada:</strong> '+esc(u.task)+'</p><p><a href="'+esc(u.source)+'" target="_blank" rel="noopener noreferrer">Fonte de leitura</a></p>';
 $('ac-next').disabled=acIndex===15;$('ac-prev').disabled=acIndex===0;
}
function acStart(mode){
 if((mode==='ret7'||mode==='ret30')&&!acEligible(mode))return;
 if(mode==='post'&&(!acState.pre||Object.keys(acState.done).length!==16)){$('ac-result').textContent='Faça o diagnóstico e conclua as 16 unidades antes da avaliação final.';return;}
 const qs=acQuestions(mode);
 if(!qs.length){$('ac-result').textContent='Nenhuma revisão vencida no momento.';return;}
 acSession={mode,qs,answers:{},unit:acIndex};
 $('ac-eval').open=true;
 $('ac-result').textContent='Responda todas as '+qs.length+' questões. '+(mode==='unit'||mode==='review'?'O comentário aparece ao responder.':'O resultado aparece ao finalizar.');
 $('ac-questions').innerHTML=qs.map((q,i)=>{
  const choices=q.choices.map((_,k)=>k);for(let k=choices.length-1;k>0;k--){const n=Math.floor(Math.random()*(k+1));[choices[k],choices[n]]=[choices[n],choices[k]];}
  return '<fieldset class="edu-question"><legend>'+esc((i+1)+'. '+q.prompt)+'</legend>'+choices.map(k=>'<label class="edu-option"><input type="radio" name="ac-q'+i+'" value="'+k+'"><span>'+esc(q.choices[k])+'</span></label>').join('')+'<p id="ac-feedback-'+i+'" role="status"></p></fieldset>';
 }).join('');
 $('ac-questions').querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{const i=Number(el.name.slice(4));acSession.answers[i]=Number(el.value);if(['unit','review'].includes(mode))$('ac-feedback-'+i).textContent=(Number(el.value)===qs[i].correct?'Correto. ':'Revise: ')+qs[i].why;}));
 $('ac-finish').disabled=false;
}
function acFinish(){
 if(!acSession||Object.keys(acSession.answers).length!==acSession.qs.length){$('ac-result').textContent='Responda todas as questões antes de finalizar.';return;}
 const {mode,qs,answers,unit}=acSession,score=qs.filter((q,i)=>answers[i]===q.correct).length,at=acNow();
 const record={score,total:qs.length,at,ids:qs.map(q=>q.id)};
 qs.forEach((q,i)=>{const ok=answers[i]===q.correct;const prev=acState.attempts[q.id]||{right:0,wrong:0};prev[ok?'right':'wrong']++;acState.attempts[q.id]=prev;const step=ok?Math.min((acState.review[q.id]?.step||0)+1,3):0;acState.review[q.id]={step,due:at+[1,3,7,30][step]*acDay};$('ac-feedback-'+i).textContent=(ok?'Correto. ':'Resposta correta: '+q.choices[q.correct]+'. ')+q.why;});
 if(mode==='pre'&&!acState.pre){record.priorPractice=Object.keys(acState.attempts).some(id=>!qs.some(q=>q.id===id))||Object.keys(acState.done).length>0;acState.pre=record;}
 if(mode==='post'){if(!acState.post){acState.post=record;acState.completedAt=at;}if(!acState.postBest||score>acState.postBest.score)acState.postBest=record;}
 if(mode==='ret7'||mode==='ret30'){if(!acState.retention[mode])acState.retention[mode]=record;}
 if(mode==='unit'&&score>=2)acState.done[acUnits[unit].id]=record;
 $('ac-result').textContent='Resultado: '+score+' de '+qs.length+'. '+(mode==='unit'?(score>=2?'Unidade concluída.':'Revise a unidade e tente novamente.'):'Primeira avaliação registrada; novas tentativas não substituem a linha de base.');
 $('ac-finish').disabled=true;acSession=null;acDashboard();
}
function acReport(certificate=false){
 const n=Object.keys(acState.done).length;
 const lines=['Academia Digital de Genética Humana — '+(certificate?'Comprovante autodeclarado de conclusão':'Relatório pessoal de aprendizagem'),'Versão '+snapshot.version,'Data '+new Date().toISOString(),n+'/16 unidades concluídas','Diagnóstico: '+(acState.pre?acState.pre.score+'/16':'não realizado'),'Avaliação final: '+(acState.post?acState.post.score+'/16':'não realizada')];
 if(acState.postBest)lines.push('Melhor avaliação final: '+acState.postBest.score+'/16 (não substitui a primeira).');
 if(acState.pre?.priorPractice)lines.push('Diagnóstico feito após prática prévia; não constitui medida inicial independente.');
 if(acState.pre&&acState.post)lines.push('Diferença descritiva entre formas distintas: '+((acState.post.score-acState.pre.score)/16*100).toFixed(2)+' pontos percentuais. Formas ainda não validadas como equivalentes; não demonstra efeito causal.');
 for(const k of ['ret7','ret30'])lines.push('Reavaliação '+k.slice(3)+' dias: '+(acState.retention[k]?acState.retention[k].score+'/16':'não realizada'));
 acUnits.forEach(u=>lines.push(u.id+'. '+u.title+' — '+(acState.done[u.id]?'concluída':'pendente')));
 lines.push('Registro local, sem verificação de identidade, acreditação acadêmica ou validade de diagnóstico. Não constitui evidência de eficácia populacional.');
 return lines.join('\n');
}
function acPunnett(a,b){
 const counts={AA:0,Aa:0,aa:0};const cells=[];
 for(const x of a)for(const y of b){const z=[x,y].sort().join('');counts[z]++;cells.push(z);}
 return {counts,cells};
}
function acLab(){
 const a=$('ac-parent-a').value,b=$('ac-parent-b').value,{counts,cells}=acPunnett(a,b);
 $('ac-cross').innerHTML='<table><caption>Cruzamento fictício de um gene</caption><thead><tr><th scope="col">Cópias</th><th scope="col">'+b[0]+'</th><th scope="col">'+b[1]+'</th></tr></thead><tbody><tr><th scope="row">'+a[0]+'</th><td>'+cells[0]+'</td><td>'+cells[1]+'</td></tr><tr><th scope="row">'+a[1]+'</th><td>'+cells[2]+'</td><td>'+cells[3]+'</td></tr></tbody></table><p>'+Object.entries(counts).map(([k,v])=>k+': '+v*25+'%').join(' · ')+'</p>';
 let p=Number($('ac-startfreq').value)/100,s=Number($('ac-advantage').value)/100,g=Number($('ac-generations').value);
 const rows=[{g:0,p}];
 for(let i=1;i<=g;i++){p=p*(1+s)/(1+p*s);if(i===g||i%5===0)rows.push({g:i,p});}
 $('ac-selection-sim').innerHTML='<p>Frequência inicial: '+pct(rows[0].p)+'; vantagem relativa fictícia: '+s*100+'%; gerações: '+g+'.</p>'+rows.map(r=>'<div class="barrow"><span>Geração '+r.g+'</span><div class="track"><div class="bar" style="width:'+r.p*100+'%"></div></div><b class="num">'+pct(r.p)+'</b></div>').join('');
}
$('ac-unit').onchange=()=>{acIndex=Number($('ac-unit').value);acLesson();};
$('ac-next').onclick=()=>{acIndex=Math.min(15,acIndex+1);acDashboard();acLesson();};
$('ac-prev').onclick=()=>{acIndex=Math.max(0,acIndex-1);acDashboard();acLesson();};
$('ac-explore').onclick=()=>preset(acUnits[acIndex].preset);
for(const mode of ['pre','post','review','ret7','ret30'])$('ac-'+mode).onclick=()=>acStart(mode);
$('ac-unit-test').onclick=()=>acStart('unit');
$('ac-finish').onclick=acFinish;
$('ac-report').onclick=()=>dl('academia-progresso.txt',acReport(),'text/plain;charset=utf-8');
$('ac-certificate').onclick=()=>{if(!$('ac-certificate').disabled)dl('academia-conclusao.txt',acReport(true),'text/plain;charset=utf-8');};
$('ac-export').onclick=()=>dl('academia-dados-locais.json',JSON.stringify({version:snapshot.version,progress:acState},null,2),'application/json');
$('ac-clear').onclick=()=>{if(confirm('Apagar somente o progresso local da Academia?')){acState=acDefault();acSession=null;$('ac-questions').replaceChildren();$('ac-finish').disabled=true;$('ac-result').textContent='Progresso reiniciado.';acDashboard();}};
for(const id of ['ac-parent-a','ac-parent-b','ac-startfreq','ac-advantage','ac-generations'])$(id).addEventListener('input',acLab);
acDashboard();acLesson();acLab();
