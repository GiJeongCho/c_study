const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const KEY='packet-atelier-course-v3';let state={done:[],deepDone:[],answers:{},notes:'',size:18,dark:false,current:0};let storageOK=true;
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch(e) { storageOK=false }
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){storageOK=false}if($('#saveState'))$('#saveState').textContent=storageOK?'이 브라우저에 저장됨 · 외부 전송 없음':'브라우저 저장소를 사용할 수 없습니다. 학습 기록을 내보내세요.'}
function toast(msg){$('#toast').textContent=msg;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').textContent='',2500)}
function download(name,data,type){let blob=new Blob([data],{type:type||'application/octet-stream'});let url=URL.createObjectURL(blob);let a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function grade(card,announce=true){let key=card.dataset.key;let [ci,qi]=key.split('-').map(Number);let question=CHAPTERS[ci].qs[qi];let selected=$('input:checked',card);let output=$('.quiz-feedback',card);if(!selected){output.className='quiz-feedback visible incorrect';output.textContent='답을 하나 골라주세요.';return}let answer=Number(selected.value);state.answers[key]=answer;let right=answer===question.correct;output.className='quiz-feedback visible'+(right?'':' incorrect');output.textContent=(right?'정답입니다. ':'다시 확인해 보세요. ')+question.why;save();if(announce)toast(right?'정답! 근거까지 읽어보세요.':'해설을 읽고 다시 풀어보세요.')}
document.addEventListener('click',async e=>{let copy=e.target.closest('.copy');if(copy){let text=$('code',copy.closest('.codebox')).textContent;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{let area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();if(!document.execCommand('copy'))throw Error('copy');area.remove()}toast('복사했습니다.')}catch(err){toast('복사가 제한되어 있습니다. 코드를 선택해 Ctrl+C로 복사하세요.')}return}let nav=e.target.closest('.nav-link');if(nav){e.preventDefault();showChapter(+nav.dataset.index);return}if(e.target.closest('.grade')){grade(e.target.closest('.quiz-card'));return}let dl=e.target.closest('[data-download]');if(dl){let file=PCAPS[+dl.dataset.download];let bytes=Uint8Array.from(atob(file.data),c=>c.charCodeAt(0));download(file.name,bytes);toast(file.name+' 다운로드');return}let row=e.target.closest('[data-packet]');if(row){selectPacket(+row.dataset.packet);return}});
let detailsOpen=[];function preparePrint(){detailsOpen=$$('details').map(d=>d.open);$$('details').forEach(d=>d.open=true);$$('.quiz-card').forEach(card=>{let [ci,qi]=card.dataset.key.split('-').map(Number);let question=CHAPTERS[ci].qs[qi];let f=$('.quiz-feedback',card);f.dataset.previous=f.textContent;f.textContent='정답: '+question.choices[question.correct]+' · '+question.why})}function restorePrint(){$$('details').forEach((d,i)=>d.open=!!detailsOpen[i]);$$('.quiz-feedback').forEach(f=>{if('previous'in f.dataset){f.textContent=f.dataset.previous;delete f.dataset.previous}})}window.addEventListener('beforeprint',preparePrint);window.addEventListener('afterprint',restorePrint);
if ($('#labDownloads')) { $('#labDownloads').innerHTML=PCAPS.map((x,i)=>`<article class="download-card"><h4>${escapeHTML(x.title)}</h4><p>${escapeHTML(x.desc)}</p><button data-download="${i}">PCAP 내려받기 ↓</button><small>SHA-256<br>${x.sha256}</small></article>`).join(''); }
let simFilter='all',selectedPacket=4;
function renderSim(){let visible=SIM.filter(x=>simFilter==='all'||x.protocol===simFilter);$('#packetSimulator').innerHTML='<div class="sim-controls"><button id="simAll" class="secondary">전체 흐름</button><button id="simHTTP" class="secondary">HTTP만</button></div><p class="muted">'+visible.length+' / 10프레임 표시 · 번호 버튼을 눌러 해설 보기</p><div class="table-wrap"><table class="sim-table"><thead><tr><th>No.</th><th>초</th><th>출발지</th><th>목적지</th><th>프로토콜</th><th>요약</th></tr></thead><tbody>'+visible.map(x=>`<tr data-packet-row="${x.no}"><td><button data-packet="${x.no}" aria-label="패킷 ${x.no} 해설">${x.no}</button></td><td>${x.time}</td><td>${x.src}</td><td>${x.dst}</td><td>${x.protocol}</td><td>${escapeHTML(x.info)}</td></tr>`).join('')+'</tbody></table></div><div class="sim-detail" id="packetDetail" aria-live="polite"></div>';$('#simAll').addEventListener('click',()=>{simFilter='all';renderSim()});$('#simHTTP').addEventListener('click',()=>{simFilter='HTTP';if(![4,6].includes(selectedPacket))selectedPacket=4;renderSim()});selectPacket(selectedPacket)}
function selectPacket(no){selectedPacket=no;let x=SIM.find(x=>x.no===no);$$('[data-packet-row]').forEach(r=>r.classList.toggle('selected',+r.dataset.packetRow===no));$('#packetDetail').innerHTML=`<b>#${x.no} · ${escapeHTML(x.info)}</b><p>${escapeHTML(x.explain)}</p><details><summary>이 프레임의 실제 바이트 · ${x.length}바이트</summary><pre>${x.hex}</pre></details>`}
function renderFilters(term=''){let list=FILTERS.filter(x=>x.join(' ').toLowerCase().includes(term.toLowerCase()));$('#filterLibrary').innerHTML='<p class="muted">'+list.length+'개 필터</p>'+list.map(x=>`<div class="filter-item"><h4>${escapeHTML(x[0])}</h4><p>${escapeHTML(x[2])}</p><div class="codebox"><div class="codehead"><span>표시 필터</span><button class="copy">복사</button></div><pre><code>${escapeHTML(x[1])}</code></pre></div></div>`).join('')}
if ($('#filterSearch')) { $('#filterSearch').addEventListener('input',e=>renderFilters(e.target.value)); }
if ($('#sourceLinks')) { $('#sourceLinks').innerHTML='<div class="table-wrap"><table><thead><tr><th>공식 자료</th><th>참고 내용</th></tr></thead><tbody>'+SOURCES.map(x=>`<tr><td><a href="${x[1]}" target="_blank" rel="noopener noreferrer">${escapeHTML(x[0])} ↗</a></td><td>${escapeHTML(x[2])}</td></tr>`).join('')+'</tbody></table></div>'; }
if ($('#notes')) { $('#notes').value=state.notes;$('#notes').addEventListener('input',e=>{state.notes=e.target.value;save()});$('#exportNotes').addEventListener('click',()=>{let result='패킷 탐정 수업 · 학습 기록\n\n학습 완료:\n'+state.done.slice().sort((a,b)=>a-b).map(i=>`${i+1}. ${CHAPTERS[i].title}`).join('\n')+'\n\n심화 학습 완료:\n'+(state.deepDone||[]).map(i=>`${i+1}. ${CHAPTERS[i].title}`).join('\n')+'\n\n퀴즈 응답:\n'+Object.entries(state.answers).map(([k,v])=>{let[c,q]=k.split('-').map(Number),item=CHAPTERS[c]?.qs[q];return item?`${c+1}-${q+1} ${item.prompt}\n나의 답: ${item.choices[v]} / 정답: ${item.choices[item.correct]}\n해설: ${item.why}`:''}).join('\n\n')+'\n\n메모:\n'+state.notes;download('wireshark-learning-notes.txt','\ufeff'+result,'text/plain;charset=utf-8')});$('#resetProgress').addEventListener('click',()=>{if(confirm('학습 완료 표시와 퀴즈 응답을 초기화할까요? 작성한 메모는 유지됩니다.')){state.done=[];state.deepDone=[];state.answers={};$$('.advanced-completion').forEach(x=>x.checked=false);$$('.quiz-card input').forEach(x=>x.checked=false);$$('.quiz-feedback').forEach(x=>{x.textContent='';x.className='quiz-feedback'});save();toast('학습 상태를 초기화했습니다. 메모는 유지했습니다.')}}); }
$$('.quiz-card').forEach(card=>{let v=state.answers[card.dataset.key];if(v!==undefined){let radio=$(`input[value="${v}"]`,card);if(radio){radio.checked=true;grade(card,false)}}});

if ($('#packetSimulator')) renderSim();
if ($('#filterLibrary')) renderFilters();
for (const input of $$('.completion,.advanced-completion')) {
  const field = input.classList.contains('completion') ? 'done' : 'deepDone';
  const id = Number(input.dataset.index);
  input.checked = state[field].includes(id);
  input.addEventListener('change', () => {
    state[field] = state[field].filter(i => i !== id);
    if (input.checked) state[field].push(id);
    save();
  });
}
const search = document.createElement('input');
search.type = 'search';
search.placeholder = 'Wireshark 교안 전체 검색';
search.setAttribute('aria-label', search.placeholder);
const sidebar = $('#sidebar');
sidebar.prepend(search);
search.addEventListener('input', () => {
  const term = search.value.trim().toLowerCase();
  for (const link of sidebar.querySelectorAll('a[href^="ws"]')) {
    const index = Number(link.getAttribute('href').slice(2,4)) - 1;
    link.style.display = CHAPTERS[index].search.includes(term) ? '' : 'none';
  }
});
