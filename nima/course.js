'use strict';
// The existing device store is extended in place. No personal text leaves the browser.
const parts=['הרעיון','איך זה נולד','עכשיו תורך','בלי עזרה','לקחת ליום שלך'];
const minutes=[3,3,4,3,2];
const feelings=['הצלחתי להישאר קשוב','התרגשתי וחזרתי לשיחה','עדיין היה לי קשה'];
const nextTry=[
 'נסה שוב עם פחות הכנה. אמור את המחשבה הראשונה שמתאימה לרגע, ואז עצור כדי לשמוע מה חוזר.',
 'עצם החזרה לשיחה היא המיומנות שאתה בונה. מה החזיר אותך? נסה לחזור על אותה פעולה כשהתגובה שלה קצת שונה.',
 'בוא נקטין את המשימה. הרגש את הרגליים על הרצפה. חזור רק על מילה אחת ששמעת. אם גם היא ברחה, בקש לחזור עליה. זה מספיק לסיבוב הזה.'
];
const fieldLabels=['המחשבה הראשונה שלי','מה שמתי לב אליו','התגובה שלי','ניסיון במצב חדש','מה אקח איתי','אחרי המפגש'];
const guideQuestions=[
 'מה נכון לי להגיד בפשטות?', 'מה בהתלהבות שלי הייתי רוצה לחלוק?', 'מה קצת מצחיק במצב הזה?', 'מה נעים לי דווקא איתה?', 'איך אשאיר לה מקום לבחור?', 'מה מעניין כאן גם במעט מילים?', 'מה מסקרן אותי באמת?', 'איזה פרט נגע בי?', 'איזו סתירה קטנה תצחיק את שנינו?'
];
const num=i=>String(i+1);
const recordFor=i=>db.course?.[i]||{};
function editDay(i){db.course??={};return db.course[i]??={}}
function completed(){return course.filter((_,i)=>recordFor(i).done).length}
function suggested(){
 if(Number.isInteger(db.current)&&course[db.current]&&!recordFor(db.current).done)return db.current;
 const i=course.findIndex((_,n)=>!recordFor(n).done);return i<0?course.length-1:i;
}
function latestDay(){return course.map((_,i)=>i).filter(i=>recordFor(i).done).sort((a,b)=>recordFor(b).done-recordFor(a).done)[0]}
function dayIndex(){let i=Number(location.hash.split('/')[1])-1;return Number.isInteger(i)&&course[i]?i:suggested()}
function openLesson(i,page){
 if(!course[i])return;
 let r=editDay(i);if(!r.done)db.current=i;
 if(page!==undefined)r.page=page;
 save();navigate('lesson/'+num(i))
}
function pad(i,key,label,placeholder='אפשר גם לומר בקול ולהשאיר ריק'){
 let value=recordFor(i)[key]||'';
 return '<label class="pad">'+label+'<textarea id="book-'+key+'" data-day="'+i+'" data-field="'+key+'" rows="2" maxlength="600" placeholder="'+placeholder+'">'+esc(value)+'</textarea></label>'
}
const badgeDay=i=>'<span class="daynum '+(recordFor(i).done?'completed':'')+'">'+(recordFor(i).done?ic('check'):num(i))+'</span>';
function bookMeter(){return '<div class="stack tight"><div class="between"><b>המסלול שלי</b><span>'+completed()+' מתוך '+course.length+' שיעורים</span></div>'+meter(completed(),course.length)+'</div>'}
function schoolHome(){
 let i=suggested(),d=course[i],r=recordFor(i),last=latestDay(),finished=completed()===course.length;
 let today=last!==undefined&&new Date(recordFor(last).done).toDateString()===new Date().toDateString();
 let label=finished?'השלמת את הקורס':today&&!r.page?'השיעור הבא':'השיעור היומי';
 return '<section class="hero school"><img src="./cafe.webp" alt=""><div class="copy"><div class="meta"><span class="tag">'+ic('book',18)+label+'</span>'+ic('clock',17)+' כ־15 דקות</div><small class="dayline">לחשוב כמו פלרטטן · יום '+num(i)+' מתוך 21</small><h1>'+d.name+'</h1><p>'+d.goal+'</p>'+btn('lesson:'+i,finished?'לחזור לשיעור המסכם':r.page?'להמשיך מאיפה שעצרתי':'להתחיל את השיעור','play','pri')+'</div></section>'+
 '<section class="stack syllabus">'+bookMeter()+'<div class="actions">'+btn('go:course','כל השיעורים','book')+btn('go:journal','המחברת שלי','pen')+'</div></section>'+
 (last!==undefined?item('field:'+last,'target','משימה משיעור '+num(last),course[last].mission,'gold'):'')+
 '<section class="stack"><h2>כשאני מתרגש</h2><div class="two">'+item('go:recall','chat','ברח לי חוט השיחה','חזרה קצרה על הקשבה גם כשאני מתרגש','teal')+item('go:prep','wind','רגע לפני מפגש','חצי דקה לעצמי ובחירת כוונה לשיחה','gold')+'</div></section>'+
 '<section class="stack"><div class="between"><h2>תרגול חופשי</h2>'+btn('go:train','כל המצבים','','text small')+'</div><div class="grid">'+stages.map((t,j)=>btn('filter:'+j,art(j)+'<span><b>'+t+'</b><small>'+sub[j]+'</small></span>','','tile')).join('')+'</div></section>'+
 (session&&!session.finished?btn('go:talk','לחזור לתרגול שהתחלתי','repeat'):'')+
 item('go:styles',styles[db.style][2],'הסגנון שלי',styles[db.style][0]+' · אפשר לנסות תשעה סגנונות')+
 item('task:'+nextTask(),'target','עוד משימה לתרגול',tasks[nextTask()][0],'gold')
}
function syllabus(){return title('לחשוב כמו פלרטטן','שלושה שבועות של לימוד ותרגול פנים אל פנים. נתחיל מהיכולת להישאר בשיחה כשאתה מתרגש ונעבור בהדרגה לאלתור ולהבעת עניין.')+
 card(bookMeter()+'<p>מומלץ ללמוד שיעור אחד ביום ולנסות את המשימה כשמתאים. כל השיעורים פתוחים. אפשר לחזור על שיעור כמה פעמים ולדלג על יום בלי לאבד את המקום.</p>'+btn('lesson:'+suggested(),'לשיעור שלי','play','pri'))+
 chapters.map(([name,desc],w)=>'<section class="stack"><div class="chapter"><div class="meta">שבוע '+(w+1)+'</div><h2>'+name+'</h2><p>'+desc+'</p></div><div class="daylist">'+course.map((d,i)=>Math.floor(i/7)!==w?'':btn('lesson:'+i,badgeDay(i)+'<span><small>יום '+num(i)+(recordFor(i).done?' · הושלם':recordFor(i).page?' · באמצע השיעור':'')+'</small><b>'+d.name+'</b></span>','','dayrow '+(suggested()===i?'current':''))).join('')+'</div></section>').join('')+btn('go:journal','המחברת שלי','pen')}
function reveal(key,summary,body,open=false){return '<details data-reveal="'+key+'" '+(open?'open':'')+'><summary>'+summary+'</summary><div class="stack inset">'+body+'</div></details>'}
function recallYesterday(i){
 if(!i)return '<div class="info green"><b>לפני שמתחילים</b><p>המטרה שלך השבוע היא להצליח לחזור לשיחה גם כשהלב עוד דופק. היזכר ברגע שבו התרגשת והתקשית לענות. מה היית רוצה להצליח לעשות באותו רגע, גם אם ההתרגשות תישאר? שמור את התמונה הזאת בראש.</p></div>';
 let j=i-1,r=recordFor(j);
 return reveal('yesterday','חימום מהזיכרון · '+course[j].name,'<p>נסה לומר במילים שלך רעיון אחד מהשיעור הקודם. אם ניסית את המשימה, מה קרה בפועל?</p>'+reveal('reminder','תזכורת קצרה','<p>'+course[j].standard+'</p>'+(r.take?'<p>כתבת לעצמך ״'+esc(r.take)+'״</p>':'')))
}
function soundLine(a,t){return '<div class="between"><b>'+t+'</b>'+iconBtn(a,'sound','השמעה בקול עברי מקומי')+'</div>'}
function intro(i,d){
 return recallYesterday(i)+card('<h2>'+d.name+'</h2><p class="lead">'+d.goal+'</p><p>'+d.idea+'</p><p>'+d.depth+'</p>'+btn('hear:idea','לשמוע את ההסבר','sound','text'))+
 '<div class="info green"><b>שאלה שתלווה אותך היום</b><p>'+d.standard+'</p></div>'
}
function modelPage(i,d){
 return card(soundLine('hear:model','דמיין שאתה שם')+'<p class="speech big">'+d.model+'</p><p>עצור רגע. מה עובר לך בראש לפני שאתה מנסה למצוא את המילים?</p>')+
 card('<h2>מה עובר לי בראש</h2><div class="thinking"><section><b>מה אני קולט</b><p>'+d.thought+'</p></section><section><b>איך אני בוחר כיוון</b><p>'+d.choice+'</p></section></div>'+reveal('line','לגלות מה הייתי אומר','<blockquote>'+d.line+'</blockquote><p>'+d.why+'</p>'+btn('hear:line','לשמוע את הדוגמה','sound','text')))+
 card('<h3>ואם הרגע משתנה?</h3><p>'+d.change+'</p><div class="info"><b>דרך החשיבה של הסגנון ״'+styles[d.style][0]+'״</b><p>'+guideQuestions[d.style]+'</p></div>')
}
function ownPage(i,d){
 return card(soundLine('hear:practice','מצב חדש')+'<p class="speech big">'+d.practice+'</p><p>נסה לענות לפני שתפתח את הדוגמה. אפשר לדבר בקול או לכתוב. מה שתכתוב במחברת נשמר אוטומטית בדפדפן הזה בלבד. עדיף להשמיט שמות.</p>')+
 card('<h2>בנה את המחשבה בעצמך</h2>'+d.qs.map((q,j)=>pad(i,'q'+j,q)).join('')+recorder()+
 reveal('example','ניסיתי. איך עוד אפשר לחשוב על זה?','<blockquote>'+d.example+'</blockquote><p>'+d.reason+'</p><div class="info green"><b>בדוק את הדרך שלך</b><p>'+d.standard+'</p><p>אם התשובה שלך שונה, בדוק מה בה מתאים לך יותר. אמור אותה שוב במילים שאתה רגיל להשתמש בהן.</p></div>')+
 (i===19?reveal('nine','לבחור בין תשע נקודות מבט',styles.map((s,k)=>'<p><b>'+s[0]+'</b> · '+guideQuestions[k]+'</p>').join('')):''))
}
function freePage(i,d,r){
 return card(soundLine('hear:fresh','עכשיו בלי ניסוח לדוגמה')+'<p class="speech big">'+d.fresh+'</p><p>נסה לענות לפני שתפתח רמז. אם התרגשת, תן לזה רגע. מותר לבקש לחזור על מה שפספסת.</p>'+
 reveal('help','נתקעתי לרגע','<p>הרפה כתפיים. מה הדבר האחרון שקלטת? מה בא לך לומר עליו בכנות? אם לא שמעת, אפשר לבקש הבהרה. אם היא נפרדת, אפשר פשוט להיפרד.</p>')+pad(i,'free','התשובה שנולדה אצלי')+recorder())+
 card('<h2>איך הרגשתי תוך כדי?</h2><p>'+d.standard+'</p><div class="choices">'+feelings.map((t,k)=>chip('feel:'+k,t,r.feel===k)).join('')+(Number.isInteger(r.feel)?'<div class="info green" role="status"><b>ניסיון נוסף</b><p>'+nextTry[r.feel]+'</p></div>':'')+'<small>ההכוונה כאן מבוססת על מה שסימנת. האפליקציה לא מנתחת את ההקלטה או את הטקסט.</small>')
}
function fieldPage(i,d,r){
 return card('<h2>המשימה שלי להיום</h2><p class="lead">'+d.mission+'</p><small>בחר רגע שמתאים לשניכם. פלירטוט מתרגלים עם אדם בוגר וברצון הדדי. אפשר תמיד לתרגל בבית או להיפרד.</small>'+pad(i,'take','מה אנסה לזכור כשאתרגש?','משפט קצר לעצמי…'))+
 card('<h3>אחרי המפגש</h3><p>אפשר לסיים את השיעור עכשיו ולחזור לחלק הזה ממסך הבית או מהמחברת.</p><div class="chips">'+['ניסיתי בבית','ניסיתי בשיחה','לא התאים הפעם'].map((t,k)=>chip('fieldDone:'+k,t,r.field===k)).join('')+'</div>'+pad(i,'after','באיזה רגע הייתי נוכח, ומה עזר לי לחזור?'))+
 (i===20&&recordFor(0).q2?card('<h3>מה כתבת ביום הראשון</h3><blockquote>'+esc(recordFor(0).q2)+'</blockquote><p>איך היית חושב על אותו רגע היום?</p>'):'')
}
function lessonPage(){
 const i=dayIndex(),d=course[i],r=recordFor(i),p=r.page||0;
 return '<div class="between">'+btn('go:course','כל השיעורים','book','text')+btn('go:journal','המחברת שלי','pen','text small')+'</div>'+
 '<section class="stack tight"><div class="between"><span class="meta">יום '+num(i)+' מתוך 21 · חלק '+(p+1)+' מתוך 5</span><small>'+minutes[p]+' דקות</small></div>'+meter(p+1,5)+'<h1>'+(p?parts[p]:'הרעיון של היום')+'</h1>'+(p?'<small>'+d.name+'</small>':'')+'</section>'+
 [intro,modelPage,ownPage,freePage,fieldPage][p](i,d,r)+
 '<div class="actions">'+(p?btn('page:'+(p-1),'הקודם'):'')+(p<4?btn('page:'+(p+1),parts[p+1],'','pri'):btn('complete',r.done?'לסיכום השיעור':'סיימתי את השיעור','check','pri'))+'</div>'+
 '<small class="center">אפשר לעצור כאן ולחזור לאותו חלק. ההקלטות זמניות.</small>'
}
function recapPage(){let i=dayIndex(),r=recordFor(i),n=completed();return title(n===21?'סיימת את כל המסלול!':'סיימת את שיעור '+num(i),n===21?'אפשר להמשיך להתאמן על רגעים מהחיים ולחזור לכל שיעור.':'תן לרעיון של היום הזדמנות בשיחה אחת. אפשר לחזור לשיעור בכל עת.')+
 card(bookMeter()+(r.take?'<blockquote>'+esc(r.take)+'</blockquote>':'')+'<h3>לקחת איתך להיום</h3><p>'+course[i].mission+'</p>'+btn('field:'+i,'לתעד איך היה','pen')+btn('restart:'+i,'לקרוא שוב מההתחלה','repeat')+btn('go:home','בחזרה להיום','home','pri'))+
 (n<21?item('lesson:'+suggested(),'book','בהמשך הקורס',course[suggested()].name):btn('go:journal','לפתוח את המחברת שלי','pen'))}
function journal(){
 let list=course.map((d,i)=>{let r=recordFor(i),keys=['q0','q1','q2','free','take','after'];if(!r.done&&!r.page&&!keys.some(k=>r[k])&&r.feel===undefined&&r.field===undefined)return '';
 return '<details class="entry"><summary>יום '+num(i)+' · '+d.name+'<small>'+(r.done?'הושלם ב־'+dates(r.done):'בתהליך')+(r.field===1?' · ניסיתי בשיחה':'')+'</small></summary><div class="stack inset">'+keys.map((k,j)=>r[k]?'<div><b>'+(j<3?d.qs[j]:fieldLabels[j])+'</b><p class="note">'+esc(r[k])+'</p></div>':'').join('')+(Number.isInteger(r.feel)?'<p>'+feelings[r.feel]+'</p>':'')+'<div class="info">'+d.mission+'</div>'+btn('field:'+i,'עדכון המשימה','pen')+btn('restart:'+i,'חזרה לשיעור','book')+btn('clearNotes:'+i,'מחיקת התשובות לשיעור הזה','','text danger small')+'</div></details>'
 }).filter(Boolean).reverse().join('');
 return title('המחברת שלי','כאן נשמרות המחשבות שלך מכל שיעור בדפדפן הזה. אפשר לחזור ולשנות אותן. מחיקת נתוני האתר תמחק גם את המחברת.')+card(bookMeter()+btn('go:course','לכל השיעורים','book'))+card(list||'<p>כשתתחיל לכתוב בשיעור, התשובות יופיעו כאן.</p>')
}

const recallLines=[
 ['בראשון אני בדרך כלל מגיעה מוקדם, אבל השבוע אגיע בשני בערב. אם אתה באזור, תבוא.','יום שני בערב','איזה כיף שהצעת. תזכירי לי באיזו שעה בשני?'],
 ['הייתי בטוחה שלא אכיר שם אף אחד. בסוף פגשתי חברה מהצבא שלא ראיתי שנים.','המפגש המפתיע עם חברה','איזה קטע. איך זיהיתן אחת את השנייה?'],
 ['רציתי להכין ארוחה מושקעת ובסוף ישבנו במרפסת עם לחם וגבינה עד חצות.','הערב במרפסת','זה נשמע לי דווקא ערב מצוין. מה גרם לכם להישאר עד חצות?'],
 ['ביום שישי יש הופעה קטנה ליד הים. נדמה לי שאמרת פעם שאתה אוהב ג׳אז.','היא זכרה פרט עליך','איזה כיף שזכרת. איפה ההופעה?'],
 ['יש לי רק רגע לפני שאני יוצאת. רציתי להגיד שהיה ממש נחמד לדבר איתך קודם.','היא נהנתה ועכשיו היא יוצאת','גם לי היה נעים. שמח שעצרת להגיד. ערב טוב!'],
 ['היום אני קצת שקטה. היה לי שבוע עמוס ובא לי רגע לשבת לבד.','בקשה מפורשת למרחב','בטח. שיהיה לך ערב נעים.'],
 ['כמעט לא זיהיתי אותך בלי בגדי האימון. מה אתה עושה בשכונה שלי?','ההפתעה וההיכרות מהאימון','גם אני הופתעתי לראות אותך פה. באתי לפגוש חבר.'],
 ['אני זוכרת שסיפרת שאתה אוהב לטייל. בסוף נסעת לצפון או שנשארת בבית בגלל הגשם?','שאלה שממשיכה שיחה קודמת','איזה כיף שאת זוכרת. בסוף נשארתי בבית.']
];
let drill=0,hiddenLine=false;
function recallPage(){let [line,detail,example]=recallLines[drill];return title('ברח לי חוט השיחה','תרגול קצר של חזרה להקשבה. אין שעון ואין ציון. אפשר להתרגש ועדיין להגיב.')+
 card(!hiddenLine?'<div class="meta">מצב '+num(drill)+' מתוך '+recallLines.length+'</div><p>קרא פעם אחת או הקשב בעיניים עצומות. דמיין שהיא מספרת לך את זה עכשיו.</p><blockquote>'+line+'</blockquote>'+btn('hear:recall','השמעה','sound')+btn('hideLine','להסתיר ולנסות לענות','','pri'):'<div class="info green"><b>מה נשאר לך ממה שאמרה?</b><p>הרגש את הרגליים על הרצפה. חזור בקול לפרט אחד. אם הכול ברח, בקש לחזור עליו בפשטות. אם שמעת שהיא מבקשת לסיים, היפרד.</p></div>'+recorder()+reveal('again','לשמוע או לקרוא שוב','<blockquote>'+line+'</blockquote>'+btn('hear:recall','השמעה','sound'))+reveal('idea','אפשרות אחת לחזור לשיחה','<p>שמתי לב לעניין הבא — '+detail+'.</p><blockquote>'+example+'</blockquote><p>ייתכן שתפסת פרט אחר. מה תוכל לומר עליו בקול שלך?</p>')+btn('retryLine','לנסות את אותו רגע שוב','repeat'))+btn('nextLine','לעבור למצב אחר','','pri')+btn('go:home','בחזרה להיום','home','text')}
function courseProgress(){return card(bookMeter()+'<p>בשיעורים שבהם עצרת לבדוק איך הרגשת, סימנת את החוויות הבאות.</p>'+feelings.map((t,k)=>'<div class="between"><span>'+t+'</span><b>'+course.filter((_,i)=>recordFor(i).feel===k).length+'</b></div>').join('')+'<small>גם חזרה לשיחה אחרי רגע של התרגשות היא התקדמות.</small>'+btn('go:journal','למחברת שלי','pen')+btn('go:course','כל השיעורים','book'))}
function keepPanels(){
 let panels=[...document.querySelectorAll('details[open][data-reveal]')].map(e=>e.dataset.reveal);
 let y=scrollY;render(true);
 for(let k of panels){let el=$('details[data-reveal="'+k+'"]');if(el)el.open=true}
 scrollTo(0,y)
}
document.addEventListener('input',e=>{let {day,field}=e.target.dataset;if(day===undefined||!field)return;editDay(+day)[field]=e.target.value;save()});
document.addEventListener('click',e=>{
 let button=e.target.closest('button[data-a]');if(!button)return;
 let [action,param]=button.dataset.a.split(':'),n=+param,i=dayIndex(),d=course[i];
 switch(action){
 case 'lesson':openLesson(n);break;
 case 'page':openLesson(i,n);break;
 case 'restart':openLesson(n,0);break;
 case 'field':openLesson(n,4);break;
 case 'feel':editDay(i).feel=n;save();keepPanels();$('main [role=status]')?.scrollIntoView({block:'nearest'});break;
 case 'fieldDone':editDay(i).field=n;save();keepPanels();break;
 case 'complete':{let r=editDay(i);r.done??=Date.now();r.page=0;if(db.current===i)delete db.current;save();navigate('recap/'+num(i));break}
 case 'clearNotes':modal('מחיקת התשובות ליום '+num(n)+'?','התשובות והסימונים האישיים בשיעור יימחקו. סימון השלמת השיעור יישאר.'+btn('clearConfirmed:'+n,'מחיקת התשובות','','sec danger')+btn('close','ביטול'));break;
 case 'clearConfirmed':{let {done,page}=recordFor(n);db.course[n]={done,page};save();close();render();break}
 case 'hear':speak(({idea:[d.idea,d.depth].join(' '),model:d.model,practice:d.practice,fresh:d.fresh,line:d.line+' '+d.why,recall:recallLines[drill][0]})[param]);break;
 case 'hideLine':hiddenLine=true;render();break;
 case 'retryLine':hiddenLine=false;render();break;
 case 'nextLine':hiddenLine=false;drill=(drill+1)%recallLines.length;render();break;
 }
});
