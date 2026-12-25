/** @jest-environment jsdom */
import {existsSync} from 'node:fs';
import {chapters, coreLessons, lessonURL, recommendedLesson} from '../training_curriculum.js';
import {drills} from '../drills_data.js';
import '../training_history.js';

beforeEach(()=>localStorage.clear());
test('path uses real exercises and destinations, and ends in drawing 3D models',()=>{
  expect(chapters).toHaveLength(6);
  const ids = chapters.flatMap(c=>c.lessons.map(l=>l.id));
  expect(new Set(ids).size).toBe(ids.length);
  expect(coreLessons.at(-1).id).toBe('quick-model');
  for(const chapter of chapters) for(const lesson of chapter.lessons){
    const [path, query] = lessonURL(lesson).split('?');
    expect(existsSync(new URL('../'+path, import.meta.url))).toBe(true);
    expect(new URLSearchParams(query).get('from')).toBe('training');
    if(lesson.type==='drill') expect(drills.some(d=>d.scoreKey===lesson.id)).toBe(true);
  }
  expect(recommendedLesson({}).id).toBe(coreLessons[0].id);
  expect(recommendedLesson({[coreLessons[0].id]:{total:1}}).id).toBe(coreLessons[1].id);
});
test('tracks actual attempts, accuracy and per-player separation without rewriting old scores',()=>{
  const history=window.trainingHistory;
  localStorage.setItem('playerName','Sawyer');
  localStorage.setItem('leaderboard_example','{"Sawyer":40}');
  expect(history.record('example',{score:10,accuracy:90,speed:2})).toBe(true);
  history.record('example',{score:20,accuracy:86});
  history.record('example',{score:15,accuracy:88});
  expect(history.summary('example')).toMatchObject({total:3,bestAccuracy:90,average:88,consistent:true,personalBest:20});
  history.record('example',{score:8,accuracy:70});
  expect(history.summary('example').consistent).toBe(false);
  expect(localStorage.getItem('leaderboard_example')).toBe('{"Sawyer":40}');
  localStorage.setItem('playerName','Guest');
  expect(history.summary('example').total).toBe(0);
});
test('records reviewed painting studies with no numeric grade; rejects empty data',()=>{
  const history=window.trainingHistory;
  expect(history.record('quick-master',{studies:0})).toBe(false);
  expect(history.record('quick-master',{studies:3,accuracy:null})).toBe(true);
  expect(history.summary('quick-master')).toMatchObject({total:1,bestAccuracy:null,average:null,consistent:false});
});

test('training page recommends the next core lesson after a recorded result', async () => {
  const {readFileSync}=await import('node:fs');
  document.body.innerHTML=readFileSync(new URL('../training_path.html',import.meta.url),'utf8');
  await import('../training_path.js');
  expect(document.getElementById('nextTitle').textContent).toBe('Place the point');
  expect(document.querySelectorAll('details.chapter')).toHaveLength(6);
  window.trainingHistory.record('dexterity_point_drill_large',{score:12,accuracy:80});
  window.dispatchEvent(new Event('storage'));
  expect(document.getElementById('nextTitle').textContent).toBe('Straight strokes');
  expect(document.getElementById('introduced').textContent).toBe('1/'+coreLessons.length);
});
