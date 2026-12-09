'use strict';
const $=q=>document.querySelector(q), main=$('main'),dlg=$('dialog'),key='nima.private.1',blank=()=>({style:0,log:[],saved:[],planned:-1,learn:[],focus:0});
let db=blank(),persistent=true;
try{Object.assign(db,JSON.parse(localStorage.getItem(key)||'{}'));localStorage.setItem(key,JSON.stringify(db))}catch{persistent=false}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let notice,timer,install,offline=false,route='',filter=-1,si=0,st=0,chosen=0,session=null,prep={place:0,step:0,text:'',done:false},logForm=null,voiceURL='',rec=null,stream=null,serial=0,timeout,showHint=false;
const tabs=[['home','home','היום'],['train','chat','תרגול'],['styles','book','סגנונות'],['tasks','target','משימות'],['progress','stats','התקדמות']];
const btn=(a,t,k='',c='sec',more='')=>'<button data-a="'+a+'" class="'+c+'" '+more+'>'+(k?ic(k):'')+t+'</button>';
const iconBtn=(a,k,title)=>btn(a,'',k,'round','aria-label="'+title+'" title="'+title+'"');
const badge=(k,c='')=>'<span class="badge '+c+'">'+ic(k,25)+'</span>';
const card=(s,c='')=>'<section class="card stack '+c+'">'+s+'</section>';
const title=(t,p='')=>'<div class="pageTop"><h1>'+t+'</h1>'+(p?'<p>'+p+'</p>':'')+'</div>';
const item=(a,k,t,p,c='',end='')=>btn(a,badge(k,c)+'<span><b>'+t+'</b><small>'+p+'</small></span>'+end,'','item');
const chip=(a,t,on,k='')=>btn(a,t,k,'chip','aria-pressed="'+!!on+'"');
const select=(id,lab,arr,n)=>'<label>'+lab+'<select id="'+id+'">'+arr.map((t,i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
const meter=(a,b)=>'<div class="meter" aria-hidden="true"><i style="width:'+100*a/b+'%"></i></div>';
const placeNames=scenes.map(s=>s.title),styleNames=styles.map(s=>s[0]);
const done=i=>db.log.some(l=>l.kind==='task'&&l.id===i&&l.real);
const nextTask=()=>db.planned>=0?db.planned:Math.max(0,tasks.findIndex((_,i)=>!done(i)));
const sessions=()=>db.log.filter(l=>l.kind==='talk');
const dates=t=>new Date(t).toLocaleDateString('he-IL',{day:'numeric',month:'short'});
function toast(t){clearTimeout(notice);$('#toast').textContent=t;notice=setTimeout(()=>$('#toast').textContent='',3800)}
function save(){try{localStorage.setItem(key,JSON.stringify(db))}catch{persistent=false;toast('השמירה במכשיר לא זמינה כרגע')}}
function navigate(to){if(location.hash.slice(1)===to)render();else location.hash=to}
function close(){if(dlg.open)dlg.close()}
function modal(t,s){dlg.innerHTML='<div class="stack"><div class="between"><h2 id="modalTitle">'+t+'</h2>'+iconBtn('close','x','סגירה')+'</div>'+s+'</div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function home(){
 const i=nextTask(),n=sessions().length,s=styles[db.style];
 return '<section class="hero"><img src="./cafe.webp" alt=""><div class="copy"><div class="meta"><span class="tag">'+ic('spark',18)+' האימון היומי</span>'+ic('clock',17)+' כ־3 דקות</div><h1>'+scenes[n%scenes.length].title+'</h1><p>'+scenes[n%scenes.length].intro+'</p>'+btn('start:'+(n%scenes.length)+':-1','להתחיל לתרגל','play','pri')+'</div></section>'+
 '<section class="stack"><div class="between"><h2>מה בא לך לתרגל?</h2>'+btn('go:train','כל המצבים','','text small')+'</div><div class="grid">'+stages.map((t,i)=>btn('filter:'+i,art(i)+'<span><b>'+t+'</b><small>'+sub[i]+'</small></span>','','tile')).join('')+'</div></section>'+
 '<div class="two">'+item('go:prep','wind','רגע לפני מפגש','דקה להירגע ולבחור איך להתחיל','teal')+item('task:'+i,'target','המשימה שלי',tasks[i][0],'gold')+'</div>'+
 btn('go:styles',badge(s[2])+'<span><b>הסגנון שלי</b><small>'+s[0]+' · '+s[1]+'</small></span><span class="left">החלפה</span>','','strip')+
 (session&&!session.finished?btn('go:talk','לחזור לתרגול שהתחלתי','repeat'):'');
}
let cue=0,answer=-1;
function cuePage(){let [line,why,correct]=cues[cue];return btn('go:train','כל התרגולים','chat','text')+title('איך ממשיכים מכאן?','שים לב למילים ולמה שקורה בפועל. כשיש ספק, אפשר להאט או לסיים בנעימות.')+card('<b>מצב '+(cue+1)+' מתוך '+cues.length+'</b>'+meter(cue+1,cues.length)+'<p class="big">'+line+'</p>'+cueOptions.map((t,i)=>chip('answer:'+i,t,answer===i)).join('')+(answer<0?'':'<div role="status" class="info green"><b>'+(answer===correct?'זו בחירה שמתאימה לרגע הזה':'אפשר לשקול גם את האפשרות ״'+cueOptions[correct]+'״')+'</b><p>'+why+'</p></div>'+btn('nextCue',cue===cues.length-1?'סיום התרגול':'למצב הבא','','pri')))}
function train(){return title('תרגול פנים אל פנים','בחר שיחה מלאה או רגע אחד שתרצה לנסות בקול.')+
 item('go:cues','spark','איך יודעים אם להמשיך?','שישה מצבים לזיהוי הדדיות עם הסבר לכל בחירה','teal')+
 '<div class="chips">'+['שיחה מלאה',...stages].map((t,i)=>chip('filter:'+(i-1),t,filter===i-1)).join('')+'</div>'+
 (filter>=0?card('<h2>'+stages[filter]+'</h2><p>'+lessons[filter][0]+'</p><p>'+lessons[filter][1]+'</p>'):'')+
 '<div class="two">'+scenes.map((s,i)=>item('start:'+i+':'+filter,['chat','sun','book','smile','sound','bolt'][i],s.title,s.intro,['','gold','teal'][i%3])).join('')+'</div>'+btn('go:prep','הכנה למפגש משלי','wind')}
function stylePage(){return title('תשעה סגנונות שיחה','אפשר לנסות את אותה סיטואציה בכמה סגנונות ולערבב ביניהם. בחר סגנון כדי ללמוד ולשמוע איך הוא נשמע בקול שלך.')+
 '<div class="two">'+styles.map((s,i)=>item('style:'+i,s[2],s[0],s[1]+(db.learn.includes(i)?' · תרגלת':''),['','gold','teal'][i%3],i===db.style?'<span class="left ok">'+ic('check')+'<span class="sr">נבחר</span></span>':'')).join('')+'</div>'}
function sample(i,j,k){let code=[i,j,k].join('-'),yes=db.saved.includes(code);return '<blockquote>״'+scenes[i].samples[j][k]+'״</blockquote><div class="actions">'+btn('fav:'+code,yes?'הסרה מהשמורים':'שמירת המשפט',yes?'check':'save','text small','aria-pressed="'+yes+'"')+btn('say:'+code,'השמעה','sound','text small')+'</div>'}
function styleDetail(){let s=styles[chosen];return btn('go:styles','כל הסגנונות','book','text')+title(s[0],s[3])+card(select('compare','השוואה לסגנון אחר',styleNames,chosen)+select('place','איפה אתם נפגשים?',placeNames,si)+'<div class="chips">'+stages.map((t,i)=>chip('step:'+i,t,i===st)).join('')+'</div><p>'+promptText(si,st)+'</p>'+sample(si,st,chosen)+'<div class="info"><b>נסה בקול</b><p>'+s[4]+'</p></div><p><b>שים לב</b> · '+s[5]+'</p>'+btn('use','לתרגל בסגנון הזה','play','pri')+btn('choose',db.style===chosen?'זה הסגנון הנבחר שלי':'לקבוע כסגנון שלי','check'))}
function promptText(i,j){let s=scenes[i];return j===0?s.intro:j===1?'היא מספרת לך ״'+s.lines[0]+'״':s.lines[1]}
function rating(field,v,lab){return '<div class="stack tight"><b>'+lab+'</b><div class="rating" role="group" aria-label="'+lab+'">'+[1,2,3,4,5].map(x=>btn('rate:'+field+':'+x,x,'',v===x?'on':'','aria-pressed="'+(v===x)+'"')).join('')+'</div><div class="labels"><span>קשה לי להירגע</span><span>נינוח לגמרי</span></div></div>'}
function start(i,j){session={i,j:Math.max(0,j),only:j,k:db.style,phase:'before',before:0,after:0,branch:0,draft:'',note:'',checks:[],tried:[],finished:false};showHint=false;navigate('talk')}
const branches=['היא רוצה להמשיך','היא ממהרת','היא לא מעוניינת','הפתעה'];
const endings=['','היה נחמד לדבר, אבל אני ממש צריכה לזוז.','תודה, אבל אני לא מעוניינת להמשיך.'];
const exits=['גם לי נעים. מתאים לך שנמשיך לדבר עוד קצת?','בטח, שיהיה לך המשך יום נעים.','ברור, שמחתי להכיר.'];
function recorder(){return '<div id="recorder" class="stack tight">'+(rec?btn('stop','עצירה והאזנה','stop','sec danger'):btn('record',voiceURL?'להקליט שוב':'להקליט את עצמי','mic'))+(voiceURL?'<audio controls src="'+voiceURL+'"></audio>'+btn('discard','מחיקת ההקלטה','','text small'):'')+'<small>אפשר גם פשוט לדבר בקול. ההקלטה לבחירתך, עד 45 שניות. היא זמנית ונמחקת במעבר לשלב הבא או ביציאה.</small></div>'}
function talk(){
 let a=session;if(!a)return train();
 let {i,j,k,phase,only}=a,s=scenes[i];
 let head='<div class="between"><b>'+s.title+'</b>'+btn('go:train','יציאה','x','text')+'</div>';
 if(phase==='before')return head+title(only<0?'שיחה בשלושה רגעים':stages[j],s.intro)+card(rating('before',a.before,'כמה נינוח אתה כרגע?')+select('talkStyle','באיזה סגנון ננסה?',styleNames,k)+((only<0||only===2)?select('branch','איזו תגובה תרצה לתרגל בסוף?',branches,a.branch):'')+btn('begin','מתחילים','play','pri')+'<small>הדירוג לבחירתך. זה תרגול עם תגובות מוכנות מראש, בלי ניתוח של הקול או המילים. אפשר לעצור ולנסות שוב בכל רגע.</small>');
 if(phase==='summary')return head+title('איך היה לך?','גם אם התרגשת, שמת לב לרגע וניסית להגיב. זה בדיוק מה שמתרגלים כאן.')+card('<div class="info"><b>רעיון לחזרה הבאה</b><p>'+(!a.checks[a.j]?lessons[a.j][1]:styles[k][4])+'</p></div>'+rating('after',a.after,'כמה נינוח אתה עכשיו?')+
 (a.before?'<small>לפני התרגול בחרת '+a.before+' מתוך 5.</small>':'')+noteBox(a.note)+btn('finish','שמירת האימון','check','pri')+btn('again','לנסות שוב','repeat'));
 if(phase==='finished')return title('האימון נשמר','אפשר לחזור על אותו רגע בסגנון אחר או לקחת משימה קטנה ליום שלך.')+card(btn('again','לנסות שוב בסגנון אחר','repeat','pri')+btn('go:tasks','לבחור משימה','target')+btn('go:progress','לראות את ההתקדמות','stats'));
 let end=phase==='end',last=only>=0||j===2,br=a.branch,step=end?3:j;
 let line=end?'״'+(br?endings[br]:s.yes)+'״':promptText(i,j);
 let guide=end?(br?'כאן מסיימים בחום. אין צורך לברר למה או להציע שוב.':'יש רצון להמשיך בשיחה. ענה בקצב שלך, בלי להניח שיש כאן הבטחה להמשך.'):lessons[j][0];
 let question=end?(br?'קיבלתי את התשובה וסיימתי בלי ללחוץ':'השארתי לה בחירה איך להמשיך'):['השארתי לה רגע לענות','התייחסתי לפרט שהיא סיפרה','דיברתי על מה שנעים לי והשארתי לה בחירה'][j];
 let hint=end?'<blockquote>״'+exits[br]+'״</blockquote>':select('talkStyle','נסה ניסוח בסגנון אחר',styleNames,k)+sample(i,j,k)+'<p>'+styles[k][4]+'</p><small>'+lessons[j][2]+'</small>';
 return head+(only<0?meter(step+1,4):'')+title(end?'להגיב לתשובה שלה':stages[j],guide)+card('<div class="speech"><div class="between"><b>'+(end?'היא אומרת':'במפגש')+'</b>'+iconBtn('speak','sound','השמעת המצב')+'</div><p class="big">'+line+'</p></div><b>מה היית אומר לה? נסה בקול.</b><div class="actions">'+btn('hint',showHint?'להסתיר דוגמה':'תן לי דוגמה','spark')+btn('stuck','נתקעתי לרגע','wind')+'</div>'+(showHint?'<div class="stack info" id="hint">'+hint+'</div>':'')+recorder()+'<details '+(a.draft?'open':'')+'><summary>לנסח גם בכתב</summary><textarea id="draft" maxlength="400" placeholder="במילים שלי…" aria-label="התשובה שלי">'+esc(a.draft)+'</textarea><small>הטיוטה לא נשמרת ביומן.</small></details><div class="info"><b>בדיקה עצמית</b><label class="check"><input type="checkbox" id="check" '+(a.checks[step]?'checked':'')+'>'+question+'</label><small>אם זה הרגיש מאולץ, נסה שוב במשפט קצר יותר. הסימון לבחירתך.</small></div>'+btn('advance',end||(last&&j<2)?'לסיכום האימון':j===2?'איך היא מגיבה?':'להמשך השיחה','','pri')+(j<2?btn('early','לתרגל סיום מוקדם של השיחה','','text small'):''))
}
function noteBox(v){return '<label>מה תרצה לזכור לפעם הבאה? (רשות)<textarea id="note" rows="2" maxlength="400" placeholder="למשל, עזר לי לעצור לשנייה לפני שעניתי">'+esc(v)+'</textarea></label><small>ההערה נשמרת בדפדפן הזה. כדאי להשאיר שמות ופרטים מזהים בחוץ.</small>'}

function prepPage(){let {place:i,step:j}=prep;return title('רגע לפני מפגש','קח דקה לעצמך. אפשר להתרגש ועדיין להיות סקרן, להקשיב ולדבר.')+
 card('<h2>חצי דקה להתארגן</h2><p>הנח את כפות הרגליים על הרצפה. הרפה כתפיים ונשום בנוחות. אפשר לעקוב אחרי העיגול בקצב שנעים לך, או פשוט להסתכל סביב.</p><div class="orb" id="orb">'+(prep.done?'סיימנו':'30 שניות')+'</div><div class="center" id="breath">'+btn('breathe',prep.done?'עוד חצי דקה':'להתחיל','wind')+'</div>')+
 card('<h2>משפט אחד לקחת איתך</h2>'+select('prepPlace','איזה מצב הכי קרוב למפגש שלך?',placeNames,i)+select('prepStep','מה תרצה לתרגל?',stages,j)+select('preferred','סגנון',styleNames,db.style)+sample(i,j,db.style)+'<label>איך זה יישמע במפגש שלך?<textarea id="plan" maxlength="400" placeholder="דמיין את המקום, ונסה גרסה קצרה שתישמע כמוך">'+esc(prep.text)+'</textarea></label><small>הניסוח האישי זמני. הוא ייעלם בסגירת האפליקציה או ברענון.</small><div class="info"><b>אם פתאום יברחו המילים</b><p>מותר לחייך, לעצור ולומר ״רגע, ברח לי מה שרציתי להגיד״. חזור לפרט אחד ששמעת. אם היא עסוקה, אפשר לסיים ב״היה נחמד לדבר, נתראה״.</p></div>'+btn('start:'+i+':'+j,'לעשות חזרה בקול','mic','pri'))}
function tasksPage(){let n=tasks.filter((_,i)=>done(i)).length;return title('משימות ליום־יום','בחר משימה אחת שמתאימה לך. אפשר להתחיל בחזרה בבית ולהתקדם כשנוח. תרגל פלירטוט רק במפגש מתאים בין מבוגרים וברצון הדדי.')+
 card('<b>'+n+' מתוך '+tasks.length+' משימות שניסית במפגש</b>'+meter(n,tasks.length)+item('task:'+nextTask(),'target',db.planned<0?'הצעה להיום':'המשימה שבחרתי',tasks[nextTask()][0],'gold'))+
 stages.map((s,j)=>'<section class="stack"><h2>'+s+'</h2><div class="two">'+tasks.map((t,i)=>t[4]===j?item('task:'+i,done(i)?'check':'target',t[0],done(i)?'ניסיתי במפגש':db.log.some(l=>l.kind==='task'&&l.id===i)?'תרגלתי בבית':'לפרטים ולתרגול',done(i)?'teal':''):'').join('')+'</div></section>').join('')}
function taskPage(){let f=logForm;if(!f)return tasksPage();let t=tasks[f.id];return btn('go:tasks','כל המשימות','target','text')+title(t[0],t[1])+card('<b>דוגמה שאפשר לשנות</b><blockquote>״'+t[3]+'״</blockquote><div class="info green"><b>מה נחשב הצלחה מבחינתי?</b><p>'+t[2]+'</p></div>'+btn('planTask',db.planned===f.id?'להסיר מהתכנון שלי':'לבחור כמשימה שלי','target')+btn('filter:'+t[4],'להתאמן לפני המפגש','chat'))+
 card('<h2>אחרי הניסיון</h2><div class="chips">'+chip('real:0','תרגלתי בבית',f.real===false)+chip('real:1','ניסיתי במפגש',f.real===true)+'</div>'+rating('task',f.after,'כמה נינוח הרגשת?')+noteBox(f.note)+btn('logTask','שמירה ביומן','check','pri','id="logTask" '+(f.real===null?'disabled':'')))}
function progress(){
 let a=sessions(),b=db.log.filter(x=>x.kind==='task'&&x.real),pairs=a.filter(x=>x.before&&x.after).slice(0,5),avg=k=>(pairs.reduce((v,l)=>v+l[k],0)/pairs.length).toFixed(1);
 return title('ההתקדמות שלי','כל ניסיון נחשב. שים לב מתי קל לך יותר להקשיב ולהגיב, גם אם עדיין יש התרגשות.')+
 card('<div class="numbers"><span><b>'+a.length+'</b>אימונים</span><span><b>'+b.length+'</b>ניסיונות במפגש</span><span><b>'+db.learn.length+'</b>סגנונות שניסיתי</span></div>')+
 card('<h2>תחושת נוחות</h2>'+(pairs.length?'<p>ממוצע מתוך 5 לפי דירוגי לפני ואחרי (עד חמישה אימונים אחרונים).</p><b>לפני · '+avg('before')+'</b>'+meter(avg('before'),5)+'<b>אחרי · '+avg('after')+'</b>'+meter(avg('after'),5):'<p>דרג את תחושת הנוחות לפני אימון ואחריו כדי לראות כאן את השינוי. אפשר גם לדלג.</p>')+
 '<h3>כמה פעמים תרגלתי כל שלב?</h3>'+stages.map((s,i)=>'<div class="between"><span>'+s+'</span><b>'+a.filter(l=>l.steps.includes(i)).length+'</b></div>').join(''))+
 card('<h2>משפטים ששמרתי</h2>'+(db.saved.length?db.saved.map(code=>{let [i,j,k]=code.split('-').map(Number);return '<div><b>'+scenes[i].title+' · '+styles[k][0]+'</b>'+sample(i,j,k)+'</div>'}).join(''):'<p>ליד כל דוגמה בסגנונות תוכל ללחוץ על ״שמירת המשפט״ כדי לחזור אליה כאן.</p>'))+
 card('<h2>היומן שלי</h2>'+(db.log.length?db.log.map((l,i)=>'<div class="logs"><div class="between"><b>'+esc(l.title)+'</b>'+iconBtn('delete:'+i,'x','מחיקת רישום')+'</div><small>'+dates(l.time)+' · '+(l.kind==='task'?l.real?'במפגש':'חזרה בבית':(l.styles||[l.k]).map(k=>styles[k][0]).join(' / ')+' · '+l.steps.map(j=>stages[j]).join(', '))+'</small>'+(l.before||l.after?'<p>נוחות '+(l.before?'לפני '+l.before+' מתוך 5 ':'')+(l.after?(l.kind==='task'?'במשימה ':'אחרי ')+l.after+' מתוך 5':'')+'</p>':'')+(l.note?'<p>'+esc(l.note)+'</p>':'')+'</div>').join(''):'<p>כאן יופיעו האימונים והמשימות שתבחר לשמור.</p>')+'<small>הנתונים נשמרים בדפדפן הזה בלבד. מחיקת נתוני האתר תמחק אותם.</small>')}
function installButton(){
 $('#tools').innerHTML=(installed()?'':btn('addHome','התקנה','phone','chip'))+iconBtn('settings','gear','הגדרות והתקנה')
}
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone}
function settings(){modal('הגדרות והתקנה',card('<h3>נימה במסך הבית</h3>'+(installed()?'<p class="ok">נימה פתוחה כאפליקציה עצמאית.</p>':(install?btn('install','התקנה במכשיר','phone','pri'):'')+'<p>באנדרואיד, פתח את נימה בדפדפן Chrome, לחץ על שלוש הנקודות ובחר ״הוספה למסך הבית״ ואז ״התקנה״ אם האפשרות מוצגת. אם מופיע רק קיצור דרך, זו גישה דרך הדפדפן.</p>')+'<small id="offstate">'+offlineLabel()+'</small>')+card('<h3>פרטיות</h3><p>היומן, ההעדפות והמשפטים השמורים נמצאים בדפדפן הזה במכשיר הזה. כל מי שיש לו גישה לדפדפן שלך יכול לראות אותם. הם חולקים אחסון מקומי עם שאר הדפים באותה כתובת אתר. אין סנכרון בין מכשירים.</p><p>האפליקציה לא שולחת הקלטות או טיוטות לשרת. השמעת דוגמאות משתמשת בקול עברי מקומי, אם מותקן במכשיר. אין ניתוח אוטומטי של השיחה.</p>'+btn('reset','מחיקת כל הנתונים שלי','','text danger')))}
function offlineLabel(){return offline?'קובצי התרגול מוכנים גם בלי חיבור בדפדפן הזה. אפשר לפתוח את נימה ממסך הבית גם במצב טיסה.':'עדיין אין אישור לשימוש ללא חיבור. פתח פעם אחת בדפדפן עם אינטרנט.'}
function stuck(){modal('אפשר לקחת רגע','<p>הרפה את הלסת ואת הכתפיים. תן לעצמך שנייה. בחר רק דבר אחד להגיד.</p><div class="info stack"><b>אם איבדת את הריכוז</b>״רגע, פספסתי את הסוף. מה אמרת?״<b>אם מתחשק לך להיות כן</b>״קצת התרגשתי וברח לי מה שרציתי להגיד.״<b>אם מתאים לסיים</b>״היה לי נעים לדבר איתך. שיהיה לך יום טוב.״</div>'+btn('close','חזרה לשיחה','','pri'))}
function render(keep=false){
 let y=scrollY,id=document.activeElement?.id,action=document.activeElement?.dataset?.a;
 route=location.hash.slice(1)||'home';let tab=({cues:'train',style:'styles',talk:'train',task:'tasks',prep:'home'})[route]||route;
 if(!keep){close();cleanup();stopBreath()}
 $('nav').innerHTML=tabs.map(([r,k,t])=>btn('go:'+r,t,k,r===tab?'active':'',r===tab?'aria-current="page"':'')).join('');
 installButton();
 let pages={home,cues:cuePage,train,styles:stylePage,style:styleDetail,talk,prep:prepPage,tasks:tasksPage,task:taskPage,progress};
 let view=Object.hasOwn(pages,route)?pages[route]:home;
 main.innerHTML='<div class="page '+(route==='home'?'home':['train','styles','tasks'].includes(route)?'':'narrow')+'">'+(!persistent?'<div role="alert">השמירה בדפדפן חסומה. ההתקדמות עלולה להימחק בסגירה.</div>':'')+view()+'</div>';
 if(keep){let el=id?document.getElementById(id):action?document.querySelector('[data-a="'+action+'"]'):null;el?.focus({preventScroll:true});scrollTo(0,y);if(route==='prep'&&timer)tickBreath()}else{main.focus({preventScroll:true});scrollTo(0,0)}
}
function noteSave(){save();close();navigate('progress')}
function move(phase){cleanup();session.phase=phase;session.draft='';showHint=false;render()}
function finish(){let a=session;if(a.finished)return;let steps=a.only<0?Array.from({length:a.j+1},(_,i)=>i):[a.j];db.log.unshift({kind:'talk',title:scenes[a.i].title,k:a.k,styles:[...new Set(a.tried)],steps,time:Date.now(),before:a.before,after:a.after,note:a.note});db.learn=[...new Set([...a.tried,...db.learn])];a.finished=true;save();move('finished')}
function saveTask(){let f=logForm;if(f.real===null)return;db.log.unshift({...f,kind:'task',title:tasks[f.id][0],time:Date.now()});if(f.real&&db.planned===f.id)db.planned=-1;logForm={...f,note:'',real:null,after:0};noteSave()}

let breathStart;
function stopBreath(){clearInterval(timer);timer=null}
function tickBreath(){let orb=$('#orb');if(!orb)return stopBreath();let t=Math.floor((Date.now()-breathStart)/1000);if(t>=30){stopBreath();prep.done=true;render(true);return}orb.classList.add('run');orb.textContent=(t%10<4?'שאיפה':'נשיפה')+' · '+(30-t);$('#breath').innerHTML=btn('breathe','לעצור','stop')}
function tell(t){modal('לתשומת לבך','<p>'+t+'</p>'+btn('close','הבנתי','','pri'))}
function speak(t){let syn=window.speechSynthesis,v=syn?.getVoices().filter(v=>v.localService&&/^(he|iw)(-|_|$)/i.test(v.lang));if(!v?.length)return tell('לא נמצא כרגע קול עברי מקומי בדפדפן. אפשר לקרוא בקול בעצמך או להתקין קול עברי בהגדרות הדיבור במכשיר ולנסות שוב.');syn.cancel();let u=new SpeechSynthesisUtterance(t);u.voice=v.find(v=>/carmit|female|hila/i.test(v.name))||v[0];u.lang=u.voice.lang;u.rate=.94;u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))toast('ההשמעה לא זמינה כרגע')};syn.speak(u)}
function cleanURL(){if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL=''}
function release(){stream?.getTracks().forEach(t=>t.stop());stream=null;clearTimeout(timeout)}
function cleanup(){serial++;if(rec&&rec.state!=='inactive')rec.stop();rec=null;release();cleanURL();window.speechSynthesis?.cancel()}
function updateAudio(){let el=$('#recorder');if(el)el.outerHTML=recorder()}
async function record(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return tell('הקלטה אינה זמינה כאן. נסה לפתוח ב־Chrome בחיבור מאובטח, או תרגל בקול ללא הקלטה.');
 cleanup();let token=serial;updateAudio();let b=$('[data-a="record"]');if(b){b.disabled=true;b.textContent='ממתין למיקרופון…'}
 try{let mic=await navigator.mediaDevices.getUserMedia({audio:true});if(serial!==token){mic.getTracks().forEach(t=>t.stop());return}
 stream=mic;let r=rec=new MediaRecorder(mic),parts=[];r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 r.onstop=()=>{if(token!==serial)return;release();rec=null;if(parts.length)voiceURL=URL.createObjectURL(new Blob(parts,{type:r.mimeType||parts[0].type}));else toast('לא התקבל שמע. נסה שוב.');updateAudio()};
 r.onerror=()=>{cleanup();updateAudio();toast('ההקלטה הופסקה')};r.start();timeout=setTimeout(()=>{if(r.state==='recording')r.stop()},45000);updateAudio()
 }catch{if(token===serial){cleanup();updateAudio();tell('המיקרופון לא זמין או שלא ניתנה הרשאה. אפשר להמשיך בקול ללא הקלטה, או לאפשר גישה למיקרופון בהגדרות האתר ב־Chrome.')}}}
document.addEventListener('input',e=>{let {id,value}=e.target;if(id==='draft')session.draft=value;if(id==='plan')prep.text=value;if(id==='note')(route==='task'?logForm:session).note=value;if(id==='check')session.checks[session.phase==='end'?3:session.j]=e.target.checked});
document.addEventListener('change',e=>{let n=+e.target.value;switch(e.target.id){
case 'place':si=n;break;case 'compare':chosen=n;break;case 'talkStyle':session.k=n;break;case 'branch':session.branch=n;break;case 'prepPlace':prep.place=n;break;case 'prepStep':prep.step=n;break;case 'preferred':db.style=n;save();break;default:return}render(true)});
document.addEventListener('click',async e=>{let b=e.target.closest('button[data-a]');if(!b||b.disabled)return;let [act,p,q]=b.dataset.a.split(':'),n=+p,a=session;
switch(act){
case 'go':navigate(p);break;
case 'close':close();break;
case 'settings':settings();break;
case 'addHome':if(install){let h=install;install=null;await h.prompt();await h.userChoice;installButton()}else settings();break;
case 'install':if(install){let h=install;install=null;await h.prompt();await h.userChoice;settings()}break;
case 'answer':answer=n;render(true);document.querySelector('main [role=status]')?.scrollIntoView({block:'nearest'});break;
case 'nextCue':answer=-1;cue=(cue+1)%cues.length;if(cue)render();else{navigate('train');toast('סיימת את ששת המצבים')}break;
case 'filter':filter=n;navigate('train');break;
case 'style':chosen=n;navigate('style');break;
case 'step':st=n;render(true);break;
case 'choose':db.style=chosen;save();navigate('styles');toast('הסגנון נשמר');break;
case 'use':db.style=chosen;save();start(si,st);break;
case 'fav':{let i=db.saved.indexOf(p);if(i<0)db.saved.unshift(p);else db.saved.splice(i,1);save();render(true);break}
case 'say':{let [i,j,k]=p.split('-');speak(scenes[i].samples[j][k]);break}
case 'speak':speak(a.phase==='end'?(endings[a.branch]||scenes[a.i].yes):promptText(a.i,a.j));break;
case 'start':start(n,+q);break;
case 'rate':if(p==='task')logForm.after=+q;else a[p]=+q;render(true);break;
case 'begin':if(a.branch===3)a.branch=Math.floor(Math.random()*3);move('practice');break;
case 'hint':showHint=!showHint;render(true);if(showHint)$('#hint').scrollIntoView({block:'nearest'});break;
case 'stuck':if(a.phase==='end'&&a.branch)tell('אפשר לסיים במשפט פשוט. למשל, ״ברור, שמחתי להכיר. שיהיה לך המשך יום נעים.״ ואז להיפרד.');else stuck();break;
case 'record':await record();break;
case 'stop':if(rec?.state==='recording')rec.stop();break;
case 'discard':cleanup();updateAudio();break;
case 'early':a.tried.push(a.k);a.branch=1;move('end');break;
case 'advance':a.tried.push(a.k);if(a.phase==='end')move('summary');else if(a.j===2)move('end');else if(a.only>=0)move('summary');else{a.j++;move('practice')}break;
case 'finish':finish();break;
case 'again':start(a.i,a.only);break;
case 'breathe':if(timer){stopBreath();render(true)}else{breathStart=Date.now();prep.done=false;timer=setInterval(tickBreath,500);tickBreath()}break;
case 'task':logForm={id:n,real:null,note:'',after:0};navigate('task');break;
case 'planTask':db.planned=db.planned===logForm.id?-1:logForm.id;save();render(true);toast(db.planned<0?'המשימה הוסרה מהתכנון':'המשימה מחכה לך במסך היום');break;
case 'real':logForm.real=!!n;render(true);break;
case 'logTask':saveTask();break;
case 'delete':modal('למחוק את הרישום?','הוא יוסר גם מנתוני ההתקדמות.'+btn('erase:'+n,'למחוק','x','sec danger')+btn('close','לבטל'));break;
case 'erase':db.log.splice(n,1);db.learn=[...new Set(sessions().flatMap(l=>l.styles||[l.k]))];save();close();render(true);break;
case 'reset':modal('למחוק את כל הנתונים?','היומן, ההעדפות והמשפטים השמורים יימחקו מהדפדפן הזה. אי אפשר לשחזר אותם.'+btn('wipe','כן, למחוק הכל','x','sec danger')+btn('close','לבטל'));break;
case 'wipe':db=blank();save();cleanup();location.replace(location.pathname+location.search);location.reload();break;
}});
window.addEventListener('hashchange',()=>render());
window.addEventListener('pagehide',()=>{cleanup();stopBreath()});
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(rec||stream||$('[data-a=record]:disabled'))){cleanup();updateAudio()}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e;installButton();if(dlg.open&&$('#offstate'))settings()});
window.addEventListener('appinstalled',()=>{install=null;installButton();close();toast('נימה הותקנה')});
window.speechSynthesis?.getVoices();
if(location.pathname==='/nima')history.replaceState(null,'','/nima/'+location.search+location.hash);
render();
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('/nima/sw.js',{scope:'/nima/',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(async r=>{let c=new MessageChannel();c.port1.onmessage=e=>{offline=e.data===true;if($('#offstate'))$('#offstate').textContent=offlineLabel()};r.active?.postMessage('ready',[c.port2])}).catch(()=>{offline=false})
}

