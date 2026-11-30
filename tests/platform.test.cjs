const fs=require('fs'),path=require('path'),assert=require('assert');const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');const forbidden=/malik|malek|мал[еиэ]к/i;
const tick=()=>new Promise(r=>setImmediate(r));
async function load(page,mode='student',seed={}){
 const filename=page.split(/[?#]/)[0]||'index.html',html=fs.readFileSync(path.join(root,filename),'utf8');const errors=[];
 const dom=new JSDOM(html,{url:'http://localhost/'+page,runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:true});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLMediaElement.prototype.load=()=>{};w.HTMLMediaElement.prototype.pause=()=>{};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.confirm=()=>false;w.alert=()=>{};w.print=()=>{};w.ResizeObserver=class{observe(){}};
 w.localStorage.setItem('spotlight5.learning-mode.v1',mode);for(const [k,v]of Object.entries(seed))w.localStorage.setItem(k,JSON.stringify(v));
 w.addEventListener('error',e=>{errors.push(e.error||e.message);e.preventDefault();});await tick();Object.defineProperty(d,'readyState',{configurable:true,value:'loading'});
 for(const script of [...d.querySelectorAll('script')]){if(script.type&&script.type!=='text/javascript'&&script.type!=='module')continue;if(script.type==='module')continue;Object.defineProperty(d,'currentScript',{configurable:true,value:script});if(script.src){const url=new URL(script.src);if(url.hostname!=='localhost')continue;w.eval(fs.readFileSync(path.join(root,url.pathname),'utf8'));}else if(script.textContent.trim())w.eval(script.textContent);}
 Object.defineProperty(d,'currentScript',{configurable:true,value:null});d.dispatchEvent(new w.Event('DOMContentLoaded'));await tick();return{w,d,dom,errors,flush:tick};
}
function clean(d,label){assert(!forbidden.test(d.body.textContent),label+' personalized body');assert(!forbidden.test(d.title),label+' title');for(const el of d.querySelectorAll('[aria-label],[title],[placeholder],[alt]'))assert(!forbidden.test([...el.attributes].map(x=>x.value).join(' ')),label+' personalized attribute');}
function noTeacher(d,label){assert(!d.querySelector('[data-teacher-only],.tutor-note,.tutorNote,#teacherDialog,#coverage'),label+' teacher node in Student DOM');assert(!/Не подсказывайте|Зафиксируйте|Respond naturally\. Give the student/.test(d.body.textContent),label+' teacher text');}
(async()=>{
 const entry=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'http://localhost/spotlight-5/'});
 const entryDocument=entry.window.document;
 const destination=entryDocument.querySelector('a').href;
 assert.equal(destination,'http://localhost/spotlight-5/module3/');
 const refresh=entryDocument.querySelector('meta[http-equiv="refresh"]').content;
 assert.equal(new URL(refresh.split('url=')[1],entryDocument.URL).href,destination);
 entry.window.close();
 let blocks=0;
 for(const mode of ['student','teacher']){
  for(const page of ['module3/index.html#lesson-have','module3/worksheet.html?l=3a','module3/have-guide.html','first-snow.html']){
   const x=await load(page,mode),{w,d,dom,errors}=x;assert.equal(errors.length,0,page+' '+errors.map(String));assert.equal(d.querySelector('.s5-modebar a')?.href,'http://localhost/module3/',page);clean(d,page);
   for(const link of d.querySelectorAll('a[href]'))assert(!/\/(?:module2(?:-studio)?\.html|unit2-test\.html|spider-mission\/)/.test(link.pathname),link.href);
   if(mode==='student')noTeacher(d,page);
   if(page.startsWith('module3/index')){
    const M=w.MEA;
    w.location.hash='#home';await tick();
    const cards=[...d.querySelectorAll('.lgrid .lcard')];
    const bonus=cards.findIndex(card=>card.textContent.includes('First Snow Flight'));
    assert(bonus>0&&cards[bonus-1].textContent.includes('Who has what?'));
    assert.equal(cards[bonus].pathname,'/first-snow.html');
    for(const lesson of M.lessons)for(const stage of lesson.stages)for(const ex of stage.exercises){
      M.openEx(ex.id,lesson.id);await tick();assert.equal(errors.length,0,lesson.id+'/'+ex.id+' '+errors.map(String));clean(d,lesson.id+'/'+ex.id);assert(!d.body.textContent.includes('Unknown exercise type'));if(mode==='student')noTeacher(d,lesson.id+'/'+ex.id);blocks++;
    }
    M.openEx('warm','have');await tick();if(mode==='teacher')assert(d.querySelector('.s5-teacher-notes')?.textContent.includes('Не подсказывайте'));else assert(!d.body.textContent.includes('Не подсказывайте'));
    M.openEx('form','have');await tick();let btn=[...d.querySelectorAll('.ex-actions button')].find(x=>x.textContent==='Показать ответ');assert.equal(btn.disabled,mode==='student');
    if(mode==='student'){
      d.querySelector('[data-option]').click();[...d.querySelectorAll('.ex-actions button')].find(x=>x.textContent==='Проверить').click();assert(btn.disabled);[...d.querySelectorAll('.ex-actions button')].find(x=>x.textContent==='Проверить').click();assert(!btn.disabled);
    }
    // Shared role changes preserve the active exercise and expose / remove notes.
    M.openEx('warm','have');w.SpotlightMode.set(mode==='teacher'?'student':'teacher');await tick();assert.equal(d.querySelector('.ex-title').textContent,'Ready for a picnic?');if(mode==='teacher')noTeacher(d,'switch');else assert(d.querySelector('.s5-teacher-notes'));
   }
   dom.window.close();
  }
 }
 // Migration keeps former students' data without making the old name visible.
 const x=await load('module3/index.html','student',{'malik-english-adventures.v1':{xp:137,results:{},writing:{'have/project':'{"title":"My World","cards":[]}'},settings:{teacher:true}}});assert.equal(x.w.MEA.Store.data.xp,137);assert.equal(x.w.MEA.Store.data.settings.teacher,false);clean(x.d,'migration');x.dom.window.close();
 console.log('PASS: '+blocks+' rendered activities across both modes; Module 3 lessons and First Snow Flight; landing-page redirect; name/attribute scan; teacher DOM separation; reveal delay; role switching; legacy progress migration.');
})().catch(e=>{console.error(e);process.exit(1)});
