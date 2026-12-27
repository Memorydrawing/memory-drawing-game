import {chapters,coreLessons,lessonURL,recommendedLesson} from './training_curriculum.js';
const symbols = {
  point:'<circle cx="12" cy="15" r="2"/><circle cx="35" cy="32" r="2"/><circle cx="35" cy="32" r="8" stroke-dasharray="2 4"/><path d="M12 15 35 32" stroke-dasharray="3 4"/>',
  angle:'<path d="M8 38h34M8 38 34 12M21 38a13 13 0 0 0-4-9"/>',
  recall:'<rect x="10" y="10" width="30" height="30" rx="3" stroke-dasharray="3 5"/><path d="M15 33 25 16 35 33Z"/>',
  shape:'<path d="M7 29 16 10 37 14 43 33 24 42Z"/><circle cx="16" cy="10" r="2"/><circle cx="43" cy="33" r="2"/>',
  study:'<rect x="9" y="6" width="32" height="38" rx="2"/><path d="M15 26q10-13 20 0-10 13-20 0Z"/><circle cx="25" cy="26" r="4"/>',
  cube:'<path d="M25 6 43 16 43 35 25 45 7 35 7 16Z M7 16 25 26 43 16 M25 26v19"/>'
};
const root = document;
const el = (tag,cls,text) => {const node=root.createElement(tag); if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const pct = value => value === null || value === undefined ? '—' : value.toFixed(1)+'%';
const getSummary = id => window.trainingHistory.summary(id);
function render() {
  const summaries=Object.fromEntries(chapters.flatMap(c=>c.lessons).map(l=>[l.id,getSummary(l.id)]));
  const initial = coreLessons.filter(l=>summaries[l.id].total>0).length;
  const runs = Object.values(summaries).reduce((a,s)=>a+s.total,0);
  const consistent=coreLessons.filter(l=>l.type==='drill'&&summaries[l.id].consistent).length;
  root.getElementById('introduced').textContent=initial+'/'+coreLessons.length;
  root.getElementById('runCount').textContent=runs;
  root.getElementById('consistent').textContent=consistent;
  root.getElementById('progressText').textContent=initial===0?'Start a core lesson to build your practice history.':initial+' of '+coreLessons.length+' core lessons introduced. Review and repeat as needed.';
  const progress=root.getElementById('pathProgress');progress.max=coreLessons.length;progress.value=initial;
  const next=recommendedLesson(summaries), nextChapter=chapters.find(c=>c.lessons.includes(next));
  root.getElementById('nextChapter').textContent='Suggested next · '+nextChapter.title;
  root.getElementById('nextTitle').textContent=next.title;
  root.getElementById('nextInstruction').textContent=next.instruction;
  root.getElementById('nextLink').href=lessonURL(next);
  root.getElementById('nextLink').textContent=summaries[next.id].total?'Practice again →':'Begin practice →';
  const chapterList=root.getElementById('chapters');
  const openIds=new Set([...chapterList.querySelectorAll('details[open]')].map(d=>d.dataset.id));
  chapterList.replaceChildren();
  for(const [i,c] of chapters.entries()){
    const details=el('details','chapter');details.dataset.id=c.id;details.style.setProperty('--accent',c.color);
    details.open=openIds.size?openIds.has(c.id):c===nextChapter;
    const summary=el('summary');const icon=el('div','chapter-icon');icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[c.icon]+'</svg>';
    const label=el('div');label.append(el('p','chapter-kicker',String(i+1).padStart(2,'0')+' · '+c.subtitle),el('h3','',c.title),el('p','chapter-principle',c.principle));
    const core=c.lessons.filter(l=>!l.optional);const done=core.filter(l=>summaries[l.id].total).length;const count=el('div','chapter-count',done+'/'+core.length+' introduced');count.append(el('b','','⌄'));
    summary.append(icon,label,count);details.append(summary);
    const body=el('div','chapter-body');body.append(el('p','focus',c.focus));const list=el('div','lesson-list');
    for(const l of c.lessons){
      const item=el('article','lesson'),title=el('h4','lesson-title');title.style.margin='0';title.append(el('small','',l.optional?'Optional practice':l.type==='drill'?'Core drill':'Core study'),root.createTextNode(l.title));item.append(title,el('p','',l.instruction));
      const labels=el('div','labels');for(const label of [l.reference,l.exercise])labels.append(el('span','tag',label));item.append(labels);
      const s=summaries[l.id];const result=el('div','lesson-progress');
      if(l.type==='tool')result.textContent='Open practice · not tracked';
      else if(!s.total)result.textContent='Not yet practiced';
      else if(l.type==='visual')result.textContent=s.total+' reviewed '+(s.total===1?'session':'sessions');
      else if(l.type==='study')result.textContent=s.total+' reviewed '+(s.total===1?'session':'sessions')+' · last placement '+pct(s.latest?.accuracy);
      else result.textContent=s.total+' '+(s.total===1?'run':'runs')+' · '+(s.consistent?'Consistent accuracy':'Practice recorded');
      if(s.total&&l.type==='drill'){
        result.append(el('em','','Last: '+pct(s.latest?.accuracy)+' · Best: '+pct(s.bestAccuracy)+' · Recent avg: '+pct(s.average)));
        const recent = s.runs.slice(-5).filter(r=>r.accuracy!==null&&r.accuracy!==undefined);
        if(recent.length>1) result.append(el('em','','Last '+recent.length+' accuracies: '+recent.map(r=>pct(r.accuracy)).join(' → ')));
      }
      if(s.total&&l.type==='study')result.append(el('em','','Best session: '+pct(s.bestAccuracy)+' (line placement only)'));
      if(!s.total||l.type==='tool'||l.type==='visual')result.append(el('em','',l.feedback));
      item.append(result);const link=el('a','',l.type==='tool'?'Open →':s.total?'Practice again →':'Practice →');link.href=lessonURL(l);item.append(link);list.append(item);
    }body.append(list);details.append(body);chapterList.append(details);
  }
}
render();window.addEventListener('pageshow',event=>{if(event.persisted)render()});window.addEventListener('storage',render);
