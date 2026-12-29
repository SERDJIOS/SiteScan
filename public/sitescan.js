/* SiteScan — checks a website with Google PageSpeed and explains the result in plain words.
   Google measures; the SiteScan server (worker/) keeps the free-check limit and runs the AI tester. */
(function(){
'use strict';

/* ===== Settings ===== */
// Google PageSpeed API key. Free. Restrict it in Google Cloud to this site's address and to the PageSpeed API only.
var KEY='AIzaSyAFZpJk26TWWB8fFNglBzYTWxgE3kMF3U0';
// SiteScan server (Cloudflare Worker): free-check limit + AI tester. Empty = run without it.
var API=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]dev\b/.test(location.search)?'http://localhost:8787':'https://sitescan-api.zeus122127.workers.dev';
// SiteScan Telegram bot (username without @): full-report requests and messages.
var BOT='sitescan_check_bot';
// Price hints (EUR). Fix prices are placeholders until they are confirmed.
var PRICE={speed:100,seo:80,mobile:120,a11y:80,tech:60,site:450,multi:1000,shop:1000,app:500};
// On the standalone SiteScan site, "home" is the portfolio on its own domain.
var HOME=/^sitescan-/.test(location.hostname)?'https://skyaiandme.web.app/':'/';
var PER_HOUR=5, CACHE_MS=864e5;

var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===== Texts ===== */
var T={
ru:{
 title:'sitescan — проверка сайта',skip:'Пропустить',close:'Закрыть',
 v:'SiteScan v1.0 · данные: Google PageSpeed',boot:'Загрузка модулей',
 intro:['Доступ получен.','Ты в системе SiteScan.','Баги, лаги, косяки — найду всё, что сливает твоих клиентов.','60 секунд. Бесплатно.','Вводи адрес.'],
 i404:['Ошибка 404.','Тут пусто.','Зато твой сайт я разберу по косточкам.','Вводи адрес.'],
 ask:'Напиши адрес сайта (или help):',field:'Адрес сайта или команда',
 hint:'введи help — список команд · есть секретные 🐇',
 help:[['Команды:','b'],'  <адрес>     проверить сайт, например barber-hilden.de','  price       цены на сайты и приложения','  contact     написать в SiteScan (Telegram)','  lang de     сменить язык (ru / de / en)','  clear       очистить экран','  exit        закрыть'],
 bad:'Это не похоже на адрес сайта. Пример: barber-hilden.de',
 start:'Проверяю {u} …',
 wait:['Google открывает сайт как телефон','Замеряю скорость загрузки','Смотрю картинки и код','Проверяю, видит ли сайт Google','Проверяю удобство для людей','Ищу ошибки','Собираю отчёт','Ещё немного — Google думает'],
 down:'Google не смог открыть сайт. Возможно, он выключен или закрыт от проверок.',
 quota:'Google сейчас перегружен проверками. Попробуй через минуту.',
 fail:'Google не смог проверить сайт. Попробуй ещё раз.',
 slowNet:'Google не ответил за 90 секунд. Попробуй ещё раз.',
 keybad:'Бот настроен неправильно: ключ Google не работает. Напиши в SiteScan.',
 nokey:'Бот ещё настраивается: ключ Google не подключён. Введи demo — покажу пример.',
 limit:'С этого устройства уже {n} проверок за час. Напиши в SiteScan — проверим вручную.',
 lim:['Лимит исчерпан.','Бесплатные проверки: {n} из {n} за 30 дней.','Хочешь полный разбор своего сайта — с AI-тестом и планом исправлений?'],
 ai:{h:'AI-тестер · смотрю сайт глазами клиента',imp:'Первое впечатление: {n}/10',first:'Исправить первым: ',no:'AI-тестер сейчас занят — попробуй позже.',lock:'🔒 Полный разбор найдёт больше: все проблемы, тест глазами клиента, план исправлений.'},
 left:'Осталось бесплатных проверок: {n} из {m}.',
 cached:'(сохранённый результат от {t})',
 demo:'ДЕМО: это пример, а не настоящая проверка.',
 L:{perf:'Скорость на телефоне',seo:'Видимость в Google',a11y:'Удобство для людей',bp:'Надёжность и ошибки'},
 G:{slow:'медленно',bad:'плохо',mid:'средне',good:'отлично'},
 shot:'Так Google видит твой сайт на телефоне:',lcp:'Главный экран появляется через {v}.',
 probs:'Главные проблемы:',
 I:{crawl:'Сайт закрыт от Google — его не найдут в поиске.',https:'Нет защищённого соединения (https) — браузер предупреждает посетителей.',viewport:'Сайт не подстроен под экран телефона.',images:'Фото слишком тяжёлые — сайт тормозит на телефоне.',code:'Лишние скрипты и стили задерживают показ страницы.',server:'Сервер долго отвечает.',layout:'Элементы «прыгают» во время загрузки.',title:'У страницы нет названия для Google.',desc:'Нет описания для поиска Google.',tap:'Кнопки и ссылки слишком мелкие для пальца.',font:'Текст на телефоне слишком мелкий.',contrast:'Часть текста плохо читается на фоне.',alt:'У фото нет описаний — Google их «не видит».',links:'Ссылки вида «тут» и «подробнее» — Google не понимает, куда они ведут.',names:'У кнопок и полей нет подписей.',errors:'В коде сайта есть ошибки.',imgsize:'Фото искажены или размыты.'},
 fixes:'Что можно сделать:',
 F:{speed:'Ускорить сайт (фото, код)',seo:'Настроить для Google',mobile:'Доработать мобильную версию',a11y:'Улучшить читаемость и удобство',tech:'Исправить ошибки и безопасность'},
 orNew:'Или новый сайт под ключ',from:'от',approx:'Цены ориентировочные — точная после разговора.',
 vBad:'Вердикт: на телефоне сайт грузится медленно — клиенты могут уйти, не дождавшись.',
 vMid:'Вердикт: сайт неплохой, но есть что улучшить.',
 vAi:'Вердикт: клиенту сразу непонятно, что тут предлагают и куда нажать, — он может уйти к конкурентам.',
 vGood:'Вердикт: сайт в отличной форме. Честно — улучшать почти нечего. 👍',
 offer:'Могу это исправить. Хочешь?',offerGood:'Нужен ещё один сайт или приложение? Пиши.',
 bTg:'Написать в SiteScan',bFull:'Хочу полный разбор',bAgain:'Проверить другой сайт',bPrice:'Сколько стоит сайт?',bHome:'На главную',
 price:[['Цены:','b'],'  Сайт-визитка ............ 450 €','  Многостраничный сайт .... от 1 000 €','  Интернет-магазин ........ от 1 000 €','  Приложение iOS/Android .. от 500 €','  Съёмка с дрона и фото ... за доп. плату'],
 contact:'Открываю Telegram…',work:'Открываю работы…',
lang:'Язык: русский',
 S:{sudo:'Права администратора есть только у создателя SiteScan 😎',hi:'Привет-привет! Напиши адрес сайта — посмотрим, как он поживает.',coffee:'☕ Варю кофе… Готово. Пока пьёшь — проверь сайт.',matrix:'Никакой матрицы нет. Есть только твой сайт и его скорость.',rabbit:'🐇 Ты нашёл секретного кролика. Он ничего не умеет, но очень милый.',who:'Я SiteScan. Нахожу всё, что мешает сайту приводить клиентов.'}
},
de:{
 title:'sitescan — Website-Check',skip:'Überspringen',close:'Schließen',
 v:'SiteScan v1.0 · Daten: Google PageSpeed',boot:'Module werden geladen',
 intro:['Zugriff gewährt.','Du bist im SiteScan-System.','Bugs, Lags, Pannen — ich finde alles, was dich Kunden kostet.','60 Sekunden. Kostenlos.','Adresse eingeben.'],
 i404:['Fehler 404.','Hier ist nichts.','Aber deine Website nehme ich auseinander.','Adresse eingeben.'],
 ask:'Gib die Adresse deiner Website ein (oder help):',field:'Website-Adresse oder Befehl',
 hint:'gib help ein — alle Befehle · es gibt geheime 🐇',
 help:[['Befehle:','b'],'  <Adresse>   Website prüfen, z. B. friseur-hilden.de','  price       Preise für Websites und Apps','  contact     SiteScan schreiben (Telegram)','  lang ru     Sprache ändern (ru / de / en)','  clear       Bildschirm leeren','  exit        schließen'],
 bad:'Das sieht nicht wie eine Website-Adresse aus. Beispiel: friseur-hilden.de',
 start:'Prüfe {u} …',
 wait:['Google öffnet die Seite wie ein Handy','Messe die Ladezeit','Prüfe Bilder und Code','Prüfe, ob Google die Seite findet','Prüfe die Bedienbarkeit','Suche Fehler','Erstelle den Bericht','Gleich fertig — Google rechnet'],
 down:'Google konnte die Seite nicht öffnen. Vielleicht ist sie offline oder blockiert Prüfungen.',
 quota:'Google ist gerade überlastet. Bitte in einer Minute noch einmal.',
 fail:'Google konnte die Seite nicht prüfen. Bitte noch einmal versuchen.',
 slowNet:'Google hat nach 90 Sekunden nicht geantwortet. Bitte noch einmal versuchen.',
 keybad:'Der Bot ist falsch eingerichtet: Der Google-Schlüssel funktioniert nicht. Schreib SiteScan.',
 nokey:'Der Bot wird noch eingerichtet: Kein Google-Schlüssel verbunden. Gib demo ein — ich zeige ein Beispiel.',
 limit:'Von diesem Gerät kamen schon {n} Prüfungen in einer Stunde. Schreib SiteScan — wir prüfen von Hand.',
 lim:['Limit erreicht.','Kostenlose Prüfungen: {n} von {n} in 30 Tagen.','Willst du die volle Analyse deiner Website — mit KI-Test und Plan, was zu tun ist?'],
 ai:{h:'KI-Tester · ich sehe die Seite mit den Augen eines Kunden',imp:'Erster Eindruck: {n}/10',first:'Zuerst beheben: ',no:'Der KI-Tester ist gerade beschäftigt — versuch es später.',lock:'🔒 Die volle Analyse findet mehr: alle Probleme, Test aus Kundensicht, Plan zum Beheben.'},
 left:'Kostenlose Prüfungen übrig: {n} von {m}.',
 cached:'(gespeichertes Ergebnis vom {t})',
 demo:'DEMO: Das ist ein Beispiel, keine echte Prüfung.',
 L:{perf:'Tempo auf dem Handy',seo:'Sichtbarkeit bei Google',a11y:'Bedienbarkeit',bp:'Zuverlässigkeit'},
 G:{slow:'langsam',bad:'schwach',mid:'mittel',good:'sehr gut'},
 shot:'So sieht Google deine Seite auf dem Handy:',lcp:'Der Hauptbereich erscheint nach {v}.',
 probs:'Die wichtigsten Probleme:',
 I:{crawl:'Die Seite ist für Google gesperrt — sie wird nicht gefunden.',https:'Keine sichere Verbindung (https) — der Browser warnt Besucher.',viewport:'Die Seite ist nicht an Handy-Bildschirme angepasst.',images:'Die Fotos sind zu groß — die Seite lädt auf dem Handy langsam.',code:'Überflüssige Skripte und Styles verzögern die Anzeige.',server:'Der Server antwortet langsam.',layout:'Elemente „springen“ beim Laden.',title:'Die Seite hat keinen Titel für Google.',desc:'Keine Beschreibung für die Google-Suche.',tap:'Buttons und Links sind zu klein für den Finger.',font:'Der Text ist auf dem Handy zu klein.',contrast:'Ein Teil des Textes ist schlecht lesbar.',alt:'Fotos haben keine Beschreibung — Google „sieht“ sie nicht.',links:'Links wie „hier“ oder „mehr“ — Google versteht nicht, wohin sie führen.',names:'Buttons und Felder haben keine Beschriftung.',errors:'Im Code der Seite gibt es Fehler.',imgsize:'Fotos sind verzerrt oder unscharf.'},
 fixes:'Was man tun kann:',
 F:{speed:'Seite beschleunigen (Bilder, Code)',seo:'Für Google einrichten',mobile:'Handy-Version verbessern',a11y:'Lesbarkeit und Bedienung verbessern',tech:'Fehler und Sicherheit beheben'},
 orNew:'Oder eine neue Website komplett',from:'ab',approx:'Richtpreise — der genaue Preis nach einem Gespräch.',
 vBad:'Fazit: Auf dem Handy lädt die Seite langsam — Kunden springen eventuell ab, bevor sie etwas sehen.',
 vMid:'Fazit: Die Seite ist ordentlich, aber es gibt Luft nach oben.',
 vAi:'Fazit: Kunden verstehen nicht sofort, was angeboten wird und wo sie klicken sollen — sie gehen womöglich zur Konkurrenz.',
 vGood:'Fazit: Die Seite ist in Top-Form. Ehrlich — viel zu verbessern gibt es nicht. 👍',
 offer:'Ich kann das beheben. Interesse?',offerGood:'Brauchst du noch eine Website oder App? Schreib mir.',
 bTg:'SiteScan schreiben',bFull:'Volle Analyse anfragen',bAgain:'Andere Seite prüfen',bPrice:'Was kostet eine Website?',bHome:'Zur Startseite',
 price:[['Preise:','b'],'  Visitenkarten-Website ... 450 €','  Mehrseitige Website ..... ab 1 000 €','  Onlineshop .............. ab 1 000 €','  App iOS/Android ......... ab 500 €','  Drohnen- und Fotoshooting gegen Aufpreis'],
 contact:'Öffne Telegram…',work:'Öffne Arbeiten…',
lang:'Sprache: Deutsch',
 S:{sudo:'Admin-Rechte hat nur der Erfinder von SiteScan 😎',hi:'Hallo! Gib eine Adresse ein — schauen wir, wie es deiner Seite geht.',coffee:'☕ Kaffee läuft… Fertig. Prüf inzwischen deine Seite.',matrix:'Es gibt keine Matrix. Nur deine Website und ihr Tempo.',rabbit:'🐇 Du hast das geheime Kaninchen gefunden. Es kann nichts, ist aber sehr süß.',who:'Ich bin SiteScan. Ich finde alles, was eine Website Kunden kostet.'}
},
en:{
 title:'sitescan — website check',skip:'Skip',close:'Close',
 v:'SiteScan v1.0 · data: Google PageSpeed',boot:'Loading modules',
 intro:['Access granted.',"You're in the SiteScan system.",'Bugs, lag, screw-ups — I find everything that costs you customers.','60 seconds. Free.','Enter the address.'],
 i404:['Error 404.','Nothing here.','But I can take your website apart.','Enter the address.'],
 ask:'Enter your website address (or help):',field:'Website address or command',
 hint:'type help for commands · there are secret ones 🐇',
 help:[['Commands:','b'],'  <address>   check a site, e.g. barber-hilden.de','  price       prices for websites and apps','  contact     message SiteScan on Telegram','  lang ru     change language (ru / de / en)','  clear       clear the screen','  exit        close'],
 bad:'That does not look like a website address. Example: barber-hilden.de',
 start:'Checking {u} …',
 wait:['Google opens the site like a phone','Measuring load speed','Looking at images and code','Checking if Google can find it','Checking usability','Looking for errors','Putting the report together','Almost there — Google is thinking'],
 down:'Google could not open the site. It may be offline or blocking checks.',
 quota:'Google is overloaded with checks right now. Try again in a minute.',
 fail:'Google could not check the site. Please try again.',
 slowNet:'Google did not answer within 90 seconds. Please try again.',
 keybad:'The bot is misconfigured: the Google key does not work. Please message SiteScan.',
 nokey:'The bot is still being set up: no Google key yet. Type demo to see an example.',
 limit:'This device already ran {n} checks this hour. Message SiteScan — we will check by hand.',
 lim:['Limit reached.','Free checks: {n} of {n} in 30 days.','Want the full analysis of your website — with an AI test and a fix plan?'],
 ai:{h:'AI tester · looking at the site like a customer',imp:'First impression: {n}/10',first:'Fix first: ',no:'The AI tester is busy right now — try later.',lock:'🔒 The full analysis finds more: every problem, a customer-eye test, a fix plan.'},
 left:'Free checks left: {n} of {m}.',
 cached:'(saved result from {t})',
 demo:'DEMO: this is an example, not a real check.',
 L:{perf:'Speed on mobile',seo:'Visibility in Google',a11y:'Usability',bp:'Reliability'},
 G:{slow:'slow',bad:'poor',mid:'average',good:'great'},
 shot:'This is how Google sees your site on a phone:',lcp:'The main screen appears after {v}.',
 probs:'Main problems:',
 I:{crawl:'The site is blocked for Google — it will not show up in search.',https:'No secure connection (https) — browsers warn visitors.',viewport:'The site is not adapted to phone screens.',images:'Photos are too heavy — the site is slow on phones.',code:'Extra scripts and styles delay the page.',server:'The server is slow to respond.',layout:'Elements jump around while loading.',title:'The page has no title for Google.',desc:'No description for Google search.',tap:'Buttons and links are too small for a finger.',font:'Text is too small on phones.',contrast:'Some text is hard to read on its background.',alt:'Photos have no descriptions — Google cannot "see" them.',links:'Links like "here" or "more" — Google cannot tell where they lead.',names:'Buttons and fields have no labels.',errors:'The site has errors in its code.',imgsize:'Photos are stretched or blurry.'},
 fixes:'What can be done:',
 F:{speed:'Speed up the site (images, code)',seo:'Set it up for Google',mobile:'Improve the mobile version',a11y:'Improve readability and usability',tech:'Fix errors and security'},
 orNew:'Or a complete new website',from:'from',approx:'Prices are estimates — the exact price after a short chat.',
 vBad:'Verdict: the site loads slowly on phones — customers may leave before it opens.',
 vMid:'Verdict: the site is decent, but there is room to improve.',
 vAi:'Verdict: customers can’t tell at once what is offered or where to click — they may go to a competitor.',
 vGood:'Verdict: the site is in great shape. Honestly — there is little to improve. 👍',
 offer:'I can fix this. Interested?',offerGood:'Need another website or an app? Message me.',
 bTg:'Message SiteScan',bFull:'Get the full analysis',bAgain:'Check another site',bPrice:'What does a website cost?',bHome:'Home page',
 price:[['Prices:','b'],'  One-page website ........ 450 €','  Multi-page website ...... from 1 000 €','  Online store ............ from 1 000 €','  iOS/Android app ......... from 500 €','  Drone and photo shoots .. extra'],
 contact:'Opening Telegram…',work:'Opening work…',
lang:'Language: English',
 S:{sudo:'Only the maker of SiteScan has admin rights 😎',hi:'Hi there! Enter a site address — let us see how it is doing.',coffee:'☕ Brewing coffee… Done. While you drink it, check your site.',matrix:'There is no matrix. Only your website and its speed.',rabbit:'🐇 You found the secret rabbit. It cannot do anything, but it is very cute.',who:'I am SiteScan. I find everything that costs a website its customers.'}
}};

function pickLang(){
  // ?lang=de in the link wins (for sharing a German/English link), then the visitor's own choice, then the browser language.
  var q=(location.search.match(/[?&]lang=(ru|de|en)\b/)||[])[1];if(q)return q;
  try{var s=localStorage.getItem('ss:lang');if(T[s])return s;}catch(e){}
  var ls=navigator.languages||[navigator.language||'en'];
  for(var i=0;i<ls.length;i++){var c=String(ls[i]).slice(0,2).toLowerCase();
    if(c==='ru'||c==='uk'||c==='be')return 'ru';if(c==='de')return 'de';if(c==='en')return 'en';}
  return 'en';
}
var lang=pickLang(),t=T[lang];
function f(s,o){return String(s).replace(/\{(\w+)\}/g,function(m,k){return o&&o[k]!=null?o[k]:m;});}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms);});}

/* ===== Terminal UI ===== */
var ov,win,out,form,inp,log,pushed=false,rain,opener=null,pending=null,lit=false,busy=false,fast=false,mode='',booted=false,rainOn=false;

function build(){
  ov=document.createElement('div');ov.className='ss';ov.hidden=true;
  ov.setAttribute('role','dialog');ov.tabIndex=-1;ov.setAttribute('aria-modal','true');
  ov.innerHTML='<canvas class="ss-rain" aria-hidden="true"></canvas><div class="ss-flash" aria-hidden="true"></div><div class="ss-win"><div class="ss-out"></div><form class="ss-in" hidden><label for="ss-i">&gt;</label><span class="ss-fld"><span class="ss-echo" aria-hidden="true"></span><span class="ss-cur" aria-hidden="true"></span><input id="ss-i" type="text" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></span></form><div class="ss-sr" aria-live="polite"></div></div>';
  document.body.appendChild(ov);
  rain=ov.querySelector('.ss-rain');out=ov.querySelector('.ss-out');form=ov.querySelector('.ss-in');inp=form.querySelector('input');
  log=ov.querySelector('.ss-sr');win=ov.querySelector('.ss-win');
  texts();
  var echo=form.querySelector('.ss-echo');
  inp.addEventListener('input',function(){echo.textContent=inp.value;});
  form.addEventListener('submit',function(e){e.preventDefault();var v=inp.value;inp.value='';echo.textContent='';run(v);});
  // Tap anywhere on the dark screen to type (phones need a tap to show the keyboard)
  // A click or tap skips the typing; when the cursor is shown it focuses the field (phones need a tap for the keyboard)
  ov.addEventListener('click',function(e){if(e.target.closest('a,button'))return;if(busy)fast=true;else if(!form.hidden)inp.focus({preventScroll:true});});
  ov.addEventListener('keydown',function(e){
    if(e.key==='Escape'){e.preventDefault();close();return;}
    if(busy&&(e.key==='Enter'||e.key===' ')&&e.target===ov){fast=true;}
    if(e.key==='Tab'){
      var fs=[].slice.call(ov.querySelectorAll('button:not([hidden]),a[href],input')).filter(function(x){return x.offsetParent!==null;});
      if(!fs.length)return;var k=fs.indexOf(document.activeElement);e.preventDefault();
      fs[(k+(e.shiftKey?-1:1)+fs.length)%fs.length].focus();
    }
  });
}
function texts(){ov.setAttribute('aria-label',t.title);inp.setAttribute('aria-label',t.field);}

function scroll(){win.scrollTop=win.scrollHeight;}
function say(s){var p=document.createElement('p');p.textContent=s;log.appendChild(p);if(log.childNodes.length>30)log.removeChild(log.firstChild);}
// line(['text','cls'] | 'text' | [seg, seg, ...]) — segments: ['text','cls'], {bar:0-100,c:'r'}, {img:src}
async function line(segs,speed){
  if(typeof segs==='string')segs=[[segs]];else if(typeof segs[0]==='string')segs=[segs];
  var el=document.createElement('div');el.className='ss-l';el.setAttribute('aria-hidden','true');out.appendChild(el);
  var plain='';
  for(var i=0;i<segs.length;i++){
    var s=segs[i];
    if(s.bar!=null){var m=document.createElement('span');m.className='ss-m '+(s.c||'');var b=document.createElement('i');m.appendChild(b);el.appendChild(m);
      if(fast||RM||speed===0)b.style.width=s.bar+'%';else(function(b,w){setTimeout(function(){b.style.width=w+'%';},40);})(b,s.bar);continue;}
    if(s.img){var im=document.createElement('img');im.className='ss-shot';im.onload=scroll;im.src=s.img;im.alt=s.alt||'';el.appendChild(im);scroll();continue;}
    var sp=document.createElement('span');if(s[1])sp.className=s[1];el.appendChild(sp);
    var txt=String(s[0]);plain+=txt;
    if(fast||RM||speed===0){sp.textContent=txt;}
    else{var st=speed>=40?1:2;el.classList.add('typing');for(var k=0;k<txt.length;k+=st){if(fast){break;}sp.textContent=txt.slice(0,k+st);if(k%6===0)scroll();await sleep(st===1&&txt[k]===' '?speed*0.6:(speed||16));}sp.textContent=txt;el.classList.remove('typing');}
  }
  scroll();if(plain.trim())say(plain);
  if(!fast&&!RM&&speed!==0)await sleep(60);
}
async function lines(arr,speed){for(var i=0;i<arr.length;i++)await line(arr[i],speed);}
// Type a phrase, hold it, then erase it letter by letter (skipped entirely when skipping or reduced motion)
async function flick(txt){
  if(fast||RM)return;
  var el=document.createElement('div');el.className='ss-l intro typing';el.setAttribute('aria-hidden','true');var sp=document.createElement('span');el.appendChild(sp);out.appendChild(el);
  for(var k=0;k<txt.length&&!fast;k++){sp.textContent=txt.slice(0,k+1);await sleep(txt[k]===' '?45:65);}
  say(txt);
  for(var z=0;z<12&&!fast;z++)await sleep(80);
  for(var j=txt.length;j>=0&&!fast;j--){sp.textContent=txt.slice(0,j);await sleep(22);}
  if(el.parentNode)out.removeChild(el);
  for(var y=0;y<3&&!fast;y++)await sleep(80);
}
function gap(){var el=document.createElement('div');el.className='ss-l';out.appendChild(el);}
function dots(label,w){var n=Math.max(2,w-label.length);return ' '+new Array(n+1).join('.')+' ';}
function W(){return innerWidth<560?6:26;}
function actions(btns){
  var d=document.createElement('div');d.className='ss-act';
  btns.filter(function(b){return !('href' in b)||b.href;}).forEach(function(b){var el;
    if(b.href){el=document.createElement('a');el.href=b.href;el.target='_blank';el.rel='noopener';}
    else{el=document.createElement('button');el.type='button';el.addEventListener('click',b.fn);}
    el.textContent=b.t;if(b.p)el.className='p';d.appendChild(el);});
  out.appendChild(d);scroll();return d;
}
// Link into the SiteScan Telegram bot; the checked site rides along as the start parameter,
// plus `ref` from the AI tester, so the bot's full analysis reuses this check's screenshot and scores.
function botLink(host,ref){
  if(!BOT)return '';
  var p=host?'s_'+String(host).replace(/\./g,'_'):'';
  if(p&&ref&&/^[0-9a-f]{12}$/.test(ref)&&p.length+14<=64)p+='__'+ref;
  if(p.length>64||!/^[A-Za-z0-9_-]*$/.test(p))p='';
  return 'https://t.me/'+BOT+(p?'?start='+p:'');
}
// Calls to the SiteScan server. Plain-text body keeps it a "simple" request (no CORS preflight).
function api(path,body,ms){
  if(!API)return Promise.resolve(null);
  var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},ms||15000);
  return fetch(API+path,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body),signal:ctl?ctl.signal:undefined})
    .then(function(r){return r.json();}).catch(function(){return null;}).then(function(x){clearTimeout(tm);return x;});
}
function ownerKey(){try{return localStorage.getItem('ss:k')||'';}catch(e){return '';}}

async function task(fn){
  if(busy)return;busy=true;fast=false;form.hidden=true;
  try{await fn();}catch(e){await line([t.fail,'r']);}
  busy=false;fast=false;form.hidden=false;
  if(pending){var pc=pending;pending=null;run(pc);return;}
  if(ov.contains(document.activeElement)||!document.activeElement||document.activeElement===document.body)inp.focus({preventScroll:true});
  scroll();
}

/* ===== Commands ===== */
function run(raw){
  var c=String(raw||'').trim();if(!c)return;if(busy){pending=c;return;}
  task(async function(){
    if(!lit)await lightUp();
    await line([['> ','d'],[c,'u']],0);out.lastChild.classList.add('cmd');
    var low=c.toLowerCase(),w=low.split(/\s+/)[0],arg=low.split(/\s+/).slice(1).join(' ');
    var is=function(list){return list.indexOf(w)>-1;};
    if(is(['help','?','помощь','команды','hilfe'])){await lines(t.help,6);}
    else if(is(['scan','check','проверить','проверь','prüfen','pruefen'])&&arg){await scan(arg);}
    else if(is(['price','prices','цена','цены','прайс','preis','preise'])){await lines(t.price,6);actions([{t:t.bTg,href:botLink(''),p:1}]);}
    else if(is(['work','works','projects','работы','проекты','arbeiten','projekte'])){await line(t.work);await sleep(400);openWork();}
    else if(is(['contact','контакт','контакты','kontakt','telegram','tg'])){if(BOT){await line(t.contact);window.open(botLink(''),'_blank','noopener');}else await line(t.S.who);}
    else if(w==='lang'&&T[arg]){setLang(arg);await line(t.lang);}
    else if(is(['clear','cls','очистить'])){out.innerHTML='';}
    else if(is(['exit','quit','close','выход','закрыть','beenden'])){close();}
    else if(w==='owner'&&arg){try{localStorage.setItem('ss:k',c.split(/\s+/)[1]);}catch(e){}await line('ok');}
    else if(w==='demo'){await demo();}
    else if(is(['sudo','root','admin'])){await line(t.S.sudo);}
    else if(is(['hi','hello','hey','привет','hallo','moin','servus'])){await line(t.S.hi);}
    else if(is(['coffee','кофе','kaffee'])){await line(t.S.coffee);}
    else if(is(['matrix','матрица'])){await line(t.S.matrix);}
    else if(is(['rabbit','кролик','hase','kaninchen','🐇','🐰'])){await line(t.S.rabbit);}
    else if(is(['whoami','who','кто','wer'])){await line(t.S.who);}
    else if(norm(c)){await scan(c);}
    else{await crash();}
  });
}
function setLang(l){lang=l;t=T[l];try{localStorage.setItem('ss:lang',l);}catch(e){}texts();}
function openWork(){
  close();
  setTimeout(function(){var a=document.querySelector('a[href="#projects-title"]');
  if(a&&document.getElementById('projects-title'))a.click();else location.href=HOME+'#projects-title';},120);
}

/* ===== Checking a site ===== */
function norm(s){
  s=String(s).trim();if(/\s/.test(s)||s.length>200)return null;
  if(!/^https?:\/\//i.test(s))s='https://'+s;
  var u;try{u=new URL(s);}catch(e){return null;}
  var h=u.hostname.toLowerCase();
  if(!/^[a-z0-9.-]+$/.test(h)||!/\.([a-z]{2,24}|xn--[a-z0-9-]{2,20})$/.test(h))return null;
  if(/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(h)||/\.(local|internal|lan)$/.test(h))return null;
  return {url:u.protocol+'//'+h+(u.pathname||'/'),host:h};
}
function hits(add){
  var now=Date.now(),a=[];
  try{a=JSON.parse(localStorage.getItem('ss:hits')||'[]').filter(function(x){return now-x<36e5;});}catch(e){}
  if(add){a.push(now);try{localStorage.setItem('ss:hits',JSON.stringify(a));}catch(e){}}
  return a.length;
}
function cacheGet(h){try{var o=JSON.parse(localStorage.getItem('ss:c:'+h)||'null');if(o&&Date.now()-o.at<CACHE_MS)return o;}catch(e){}return null;}
function cachePut(h,r){try{localStorage.setItem('ss:c:'+h,JSON.stringify(r));}catch(e){try{var c=Object.assign({},r);delete c.shot;localStorage.setItem('ss:c:'+h,JSON.stringify(c));}catch(e2){}}}

async function scan(input){
  var n=norm(input);
  if(!n){await crash();return;}
  var cached=cacheGet(n.host);
  if(cached){await line(f(t.start,{u:n.host}));await report(cached,n.host,f(t.cached,{t:new Date(cached.at).toLocaleString(lang)}));return;}
  if(await noSuchDomain(n.host)){await problem('nf',n.host);return;}
  if(!KEY){await line(f(t.start,{u:n.host}));await line([t.nokey,'w']);return;}
  var q=null;
  if(API){
    q=await api('/check',{host:n.host,k:ownerKey()});
    if(q&&q.limit){await limitScreen(q,n.host);return;}
  }else{
    var used=hits(false);if(used>=PER_HOUR){await line([f(t.limit,{n:used}),'w']);actions([{t:t.bTg,href:botLink(n.host),p:1}]);return;}
    hits(true);
  }
  await line(f(t.start,{u:n.host}));
  var res=await psiWithProgress(n.url);
  if(res.err){await problem(res.err,n.host);return;}
  var r=analyze(res.data);r.at=Date.now();cachePut(n.host,r);
  var aiP=q&&q.ok?api('/ai',{host:n.host,url:n.url,lang:lang,k:ownerKey(),sc:r.sc,issues:issueTexts(r),shot:r.shot||''},45000):null;
  await report(r,n.host,'',aiP,q);
}
function issueTexts(r){
  var a=r.issues.map(function(k){return t.I[k];}).concat(r.extra||[]);
  return a.filter(Boolean).slice(0,6);
}
// "Limit reached": typed like the intro, then the way to the full analysis
async function limitScreen(q,host){
  var n=q.max||3;
  gap();await line([t.lim[0],'big'],28);
  await line(f(t.lim[1],{n:n}),16);
  await line(t.lim[2],16);
  actions([{t:t.bFull,href:botLink(host),p:1}]);
}
// AI tester block: spinner while Claude looks at the site, then its findings
async function aiBlock(aiP,r,host){
  gap();
  var el=document.createElement('div');el.className='ss-l b';el.setAttribute('aria-hidden','true');out.appendChild(el);say(t.ai.h);
  var done=false,res=null,t0=Date.now(),i=0,fr='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
  if(aiP&&aiP.then)aiP.then(function(x){res=x;done=true;});else{res=aiP;done=true;}
  while(!done){el.textContent=(RM?'…':fr[i++%fr.length])+' '+t.ai.h+' · '+Math.floor((Date.now()-t0)/1000)+' s';scroll();await sleep(200);}
  if(res&&res.ref)r.ref=res.ref;
  var ai=res&&res.ai;
  if(!ai){el.className='ss-l d';el.textContent=t.ai.no;return;}
  if(!r.ai){r.ai=ai;cachePut(host,r);}
  await showAi(ai,el);
}
async function showAi(ai,el){
  if(el)el.textContent=t.ai.h;else{gap();await line([t.ai.h,'b'],0);}
  var n=Math.max(1,Math.min(10,Math.round(+ai.impression||0)));
  await line([f(t.ai.imp,{n:n}),n>=8?'':n>=5?'w':'r']);
  if(ai.verdict)await line(String(ai.verdict));
  for(var b=0;b<Math.min(5,(ai.bugs||[]).length);b++)await line([['  ✗ ','r'],[String(ai.bugs[b])]]);
  if(ai.first_fix)await line([[t.ai.first,'b'],[String(ai.first_fix)]]);
}

async function psiWithProgress(url){
  var api='https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url='+encodeURIComponent(url)+'&strategy=mobile&locale='+lang+
    '&category=performance&category=seo&category=accessibility&category=best-practices&key='+encodeURIComponent(KEY);
  var ctl=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(ctl)ctl.abort();},90000);
  var done=false,result=null;
  var p=fetch(api,ctl?{signal:ctl.signal}:{}).then(function(r){return r.json().catch(function(){return {};}).then(function(j){
      if(!r.ok)return {err:classify(r.status,(j.error&&j.error.message)||'')};
      if(j.lighthouseResult&&j.lighthouseResult.runtimeError&&j.lighthouseResult.runtimeError.code&&j.lighthouseResult.runtimeError.code!=='NO_ERROR')
        return {err:classify(200,j.lighthouseResult.runtimeError.code+' '+(j.lighthouseResult.runtimeError.message||''))};
      if(!j.lighthouseResult)return {err:'fail'};
      return {data:j.lighthouseResult};
    });},function(e){return {err:e&&e.name==='AbortError'?'slow':'fail'};})
    .then(function(x){done=true;result=x;clearTimeout(timer);return x;});
  // While Google works: status lines with a spinner and elapsed seconds
  var t0=Date.now(),i=0,fr='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏',el=document.createElement('div');el.className='ss-l d';el.setAttribute('aria-hidden','true');out.appendChild(el);
  say(t.wait[0]);var said=0;
  while(!done){
    var s=Math.floor((Date.now()-t0)/1000),step=Math.min(t.wait.length-1,Math.floor(s/7));
    if(step!==said){said=step;say(t.wait[step]);}
    el.textContent=(RM?'…':fr[i%fr.length])+' '+t.wait[step]+' · '+s+' s';
    i++;scroll();await sleep(200);
  }
  el.textContent=((result&&result.err)?'✗':'✓')+' Google PageSpeed · '+(Math.round((Date.now()-t0)/100)/10)+' s';
  return result||p;
}
function classify(status,msg){
  msg=String(msg);
  if(status===429||/quota|rate ?limit/i.test(msg))return 'quota';
  if(/API key|API_KEY|PERMISSION_DENIED|referer/i.test(msg)||status===403)return 'key';
  if(/DNS_FAILURE|ERR_NAME_NOT_RESOLVED|NOT_RESOLVED/i.test(msg))return 'nf';
  if(/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|NO_FCP|NO_DOCUMENT_REQUEST|ERR_CONNECTION|ERR_TIMED_OUT|ERR_CERT|ERR_SSL|INSECURE_DOCUMENT_REQUEST/i.test(msg))return 'down';
  return 'fail';
}
async function problem(err,host){
  if(err==='nf'){
    await crash();return;
  }
  var m={down:t.down,quota:t.quota,slow:t.slowNet,key:t.keybad,fail:t.fail}[err]||t.fail;
  await line([m,'w']);
  actions([{t:t.bAgain,fn:again},{t:t.bTg,href:botLink(host)}]);
}
function again(){inp.focus();}

// Asks Google Public DNS whether the domain exists at all (NXDOMAIN = status 3). Any doubt: carry on with the real check.
async function noSuchDomain(h){
  try{var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},4000);
    var r=await fetch('https://dns.google/resolve?name='+encodeURIComponent(h)+'&type=A',ctl?{signal:ctl.signal}:{});clearTimeout(tm);
    var j=await r.json();return j.Status===3;}catch(e){return false;}
}
// Wrong address: ERROR fills the screen letter by letter from right to left, then it all falls apart
// like the glyph rain (with the typed command), and only the cursor is left.
function shatter(el){
  var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[],n;
  while((n=w.nextNode()))nodes.push(n);
  nodes.forEach(function(tn){
    var fr=document.createDocumentFragment();
    String(tn.nodeValue).split('').forEach(function(ch){
      var sp=document.createElement('span');sp.className='ss-fall';sp.textContent=ch;fall(sp,.35);fr.appendChild(sp);
    });
    tn.parentNode.replaceChild(fr,tn);
  });
}
function fall(sp,wait){
  sp.classList.add('ss-fall');
  sp.style.setProperty('--w',(Math.random()*wait).toFixed(2)+'s');
  sp.style.setProperty('--d',(.7+Math.random()*.6).toFixed(2)+'s');
  sp.style.setProperty('--r',(Math.random()*80-40).toFixed(0)+'deg');
}
async function crash(){
  say(ERR);
  var all=[].slice.call(out.children),i=all.length-1;
  while(i>=0&&!all[i].classList.contains('cmd'))i--;
  all.slice(i<0?all.length:i).forEach(function(el){el.remove();}); // the wrong input disappears
  if(fast||RM)return;
  ov.classList.add('crash'); // the rest of the screen hides for a moment
  // Typed in the top-left corner, the same way as the intro
  var layer=document.createElement('div');layer.className='ss-err';layer.setAttribute('aria-hidden','true');
  var el=document.createElement('div');el.className='ss-l intro typing';var sp=document.createElement('span');
  el.appendChild(sp);layer.appendChild(el);ov.appendChild(layer);
  await sleep(250);
  for(var k=0;k<ERR.length&&!fast;k++){sp.textContent=ERR.slice(0,k+1);await sleep(ERR[k]===' '?45:65);}
  sp.textContent=ERR;
  await sleep(fast?0:900);
  // Then our rain: it gets heavy and the letters fall with it
  el.classList.remove('typing');ov.classList.add('storm');rainBurst(2200);shatter(el);
  await sleep(fast?0:1600);
  layer.remove();ov.classList.remove('crash','storm');
}


/* ===== Turning Google's report into plain words ===== */
var MAP=[ // [key, fix group, Lighthouse audit ids]
 ['crawl','seo',['is-crawlable']],
 ['https','tech',['is-on-https','redirects-http']],
 ['viewport','mobile',['viewport']],
 ['images','speed',['image-delivery-insight','uses-optimized-images','modern-image-formats','uses-responsive-images','offscreen-images','efficient-animated-content','total-byte-weight']],
 ['code','speed',['render-blocking-insight','render-blocking-resources','unused-javascript','unused-css-rules','unminified-javascript','unminified-css','legacy-javascript','legacy-javascript-insight','bootup-time','mainthread-work-breakdown','third-parties-insight','font-display-insight','font-display','uses-text-compression','cache-insight','uses-long-cache-ttl','network-dependency-tree-insight']],
 ['server','speed',['document-latency-insight','server-response-time','redirects']],
 ['layout','speed',['cumulative-layout-shift','unsized-images','cls-culprits-insight']],
 ['title','seo',['document-title']],
 ['desc','seo',['meta-description']],
 ['tap','mobile',['target-size','tap-targets']],
 ['font','mobile',['font-size']],
 ['contrast','a11y',['color-contrast']],
 ['alt','seo',['image-alt']],
 ['links','seo',['link-text','crawlable-anchors']],
 ['names','a11y',['button-name','link-name','label','input-button-name','select-name']],
 ['errors','tech',['errors-in-console','inspector-issues','deprecations']],
 ['imgsize','tech',['image-aspect-ratio','image-size-responsive']]
];
function pct(c){return c&&c.score!=null?Math.round(c.score*100):null;}
function analyze(L){
  var C=L.categories||{},A=L.audits||{};
  var sc={perf:pct(C.performance),seo:pct(C.seo),a11y:pct(C.accessibility),bp:pct(C['best-practices'])};
  function fails(id){var a=A[id];return !!(a&&a.score!=null&&a.score<0.9&&['notApplicable','informative','manual','error'].indexOf(a.scoreDisplayMode)<0);}
  var issues=[],groups={};
  // Only suggest paid work where Google's score is below 90 (mobile problems always count)
  var low={speed:sc.perf,seo:sc.seo,a11y:sc.a11y,tech:sc.bp};
  MAP.forEach(function(m){var g=m[1];if((g==='mobile'||low[g]==null||low[g]<90)&&m[2].some(fails)){issues.push(m[0]);groups[g]=1;}});
  // Anything Google flagged that the map does not know: use Google's own (localized) title
  var extra=[];
  [['performance','speed'],['seo','seo'],['accessibility','a11y'],['best-practices','tech']].forEach(function(cg){
    var cat=C[cg[0]];if(!cat||cat.score==null||cat.score>=0.9)return;groups[cg[1]]=1;
    (cat.auditRefs||[]).slice().sort(function(a,b){return (b.weight||0)-(a.weight||0);}).forEach(function(ref){
      if(ref.weight>0&&fails(ref.id)&&!MAP.some(function(m){return m[2].indexOf(ref.id)>-1;})&&A[ref.id].title)extra.push(A[ref.id].title.replace(/`/g,''));
    });
  });
  var lcp=A['largest-contentful-paint'];
  var shot=A['final-screenshot']&&A['final-screenshot'].details&&A['final-screenshot'].details.data;
  return {sc:sc,issues:issues,extra:extra.slice(0,3),groups:Object.keys(groups),lcp:lcp&&lcp.displayValue?String(lcp.displayValue).replace(/\u00a0/g,' ').replace(/\.+$/,''):'',lcpMs:lcp&&lcp.numericValue||0,shot:shot||''};
}
function grade(v,isPerf){return v==null?['—','d']:v>=90?[t.G.good,'']:v>=50?[t.G.mid,'w']:[isPerf?t.G.slow:t.G.bad,'r'];}

async function report(r,host,note,aiP,q){
  var sc=r.sc,w=W();
  if(note)await line([note,'d'],0);
  gap();
  var rows=[['perf',1],['seo'],['a11y'],['bp']];
  for(var i=0;i<rows.length;i++){
    var k=rows[i][0],v=sc[k],g=grade(v,rows[i][1]),lab=t.L[k];
    await line([[lab],[dots(lab,w),'d'],[(v==null?'—':v)+'/100',g[1]],{bar:v||0,c:g[1]},[g[0],g[1]]],10);
  }
  if(r.lcp)await line([f(t.lcp,{v:r.lcp}),r.lcpMs>4000?'r':r.lcpMs>2500?'w':'d']);
  if(r.shot){gap();await line([t.shot,'d']);await line([{img:r.shot,alt:t.shot+' '+host}]);}
  var probs=r.issues.slice(0,3).map(function(k){return t.I[k];});
  for(var j=0;probs.length<3&&j<r.extra.length;j++)probs.push(r.extra[j]);
  var avg=avgOf(sc);
  if(probs.length){gap();await line([t.probs,'b']);for(var p=0;p<probs.length;p++)await line([['  ✗ ','r'],[probs[p]]]);}
  var gs=r.groups.filter(function(g){return T.ru.F[g];});
  if(gs.length){
    gap();await line([t.fixes,'b']);
    for(var fi=0;fi<gs.length;fi++){var lab2=t.F[gs[fi]];await line([['  '+(fi+1)+'. '+lab2],[dots(lab2,w+6),'d'],['~'+PRICE[gs[fi]]+'\u00a0€','w nw']],10);}
    if(avg<70){var lab3=t.orNew;await line([['  '+lab3],[dots(lab3,w+9),'d'],[t.from+'\u00a0'+PRICE.site+'\u00a0€','w nw']],10);}
    await line([t.approx,'d']);
  }
  if(aiP)await aiBlock(aiP,r,host);
  else if(r.ai)await showAi(r.ai);
  gap();
  var good=avg>=90&&(sc.perf==null||sc.perf>=90)&&!gs.length&&!(r.ai&&r.ai.impression<8);
  await line([sc.perf!=null&&sc.perf<50?t.vBad:r.ai&&r.ai.impression<=4?t.vAi:good?t.vGood:t.vMid,'b']);
  gap();
  await line([['> ','d'],[good?t.offerGood:t.offer]]);
  if(API||r.ai){gap();await line([t.ai.lock,'d']);}
  if(q&&q.left!=null)await line([f(t.left,{n:q.left,m:q.max||3}),'d']);
  actions([{t:t.bFull,href:botLink(host,r.ref),p:1},{t:t.bAgain,fn:again},{t:t.bPrice,fn:function(){run('price');}}]);
}
function avgOf(sc){var a=[sc.perf,sc.seo,sc.a11y,sc.bp].filter(function(x){return x!=null;});return a.length?a.reduce(function(s,x){return s+x;},0)/a.length:0;}

var DEMO_AI={
 ru:{impression:5,verdict:'Сразу не понятно, что это за бизнес и как записаться.',bugs:['Кнопка «Записаться» видна только после прокрутки.','На первом экране нет телефона и адреса.','Баннер cookie закрывает половину экрана.'],first_fix:'Поставить кнопку записи и телефон на первый экран.'},
 de:{impression:5,verdict:'Auf den ersten Blick ist unklar, was das Geschäft anbietet und wie man bucht.',bugs:['Der Button „Termin buchen“ erscheint erst nach dem Scrollen.','Kein Telefon und keine Adresse auf dem ersten Bildschirm.','Das Cookie-Banner verdeckt den halben Bildschirm.'],first_fix:'Buchungs-Button und Telefon auf den ersten Bildschirm holen.'},
 en:{impression:5,verdict:'At first glance it is unclear what the business offers and how to book.',bugs:['The “Book now” button only shows after scrolling.','No phone number or address on the first screen.','The cookie banner covers half the screen.'],first_fix:'Put the booking button and phone number on the first screen.'}
};
async function demo(){
  await line([t.demo,'w']);
  await line(f(t.start,{u:'example.com'}));
  await report({sc:{perf:38,seo:71,a11y:64,bp:78},issues:['images','code','desc','contrast'],extra:[],groups:['speed','seo','a11y'],lcp:{ru:'6,2 с',de:'6,2 s',en:'6.2 s'}[lang],lcpMs:6200,shot:'',ai:DEMO_AI[lang]},'example.com');
}

/* ===== Matrix-like rain of code glyphs (own glyph set) ===== */
var rainKick=null,burstUntil=0,ERR='Error 404. Page not found.';
function rainBurst(ms){if(RM)return;startRain();burstUntil=Date.now()+ms;if(rainKick)rainKick();}
function startRain(){
  if(RM||rainOn||!rain.getContext)return;rainOn=true;
  var cx=rain.getContext('2d'),g='01<>/{}[]#$%=+*;:SH404',fs=15,cols,ys,last=0;
  rainKick=function(){for(var i=0;i<cols;i++)ys[i]=Math.random()*-12;};
  function size(){rain.width=innerWidth;rain.height=innerHeight;cols=Math.ceil(innerWidth/fs);ys=[];for(var i=0;i<cols;i++)ys[i]=Math.random()*-60;}
  size();window.addEventListener('resize',size);
  (function tick(ts){
    if(!rainOn||ov.hidden){rainOn=false;window.removeEventListener('resize',size);return;}
    requestAnimationFrame(tick);if(ts-last<(Date.now()<burstUntil?22:55))return;last=ts;
    cx.fillStyle='rgba(2,5,4,.14)';cx.fillRect(0,0,rain.width,rain.height);
    cx.fillStyle='#06b405';cx.font=fs+'px monospace';
    for(var i=0;i<cols;i++){if(ys[i]>0)cx.fillText(g[Math.floor(Math.random()*g.length)],i*fs,ys[i]*fs);
      ys[i]=(ys[i]*fs>rain.height&&Math.random()>.975)?0:ys[i]+1;}
  })(0);
}

/* ===== Open / close ===== */
async function boot(){
  await sleep(fast||RM?0:1200); // the page fades to black first
  var seq=mode==='404'?t.i404:t.intro;
  for(var n=0;n<seq.length;n++)await flick(seq[n]);
  if(RM)await line([seq[seq.length-1],'intro'],0);
}
// First command: the screen lights up
async function lightUp(){
  if(lit)return;lit=true;
  ov.classList.remove('dark');ov.classList.add('lit');
  startRain();
  out.innerHTML='';
  if(!RM){await sleep(fast?0:650);}
  await line([t.v,'d'],0);
}
function open(opts){
  opts=opts||{};
  if(!ov)build();
  if(opts.mode)mode=opts.mode;
  opener=document.activeElement;ov.hidden=false;document.documentElement.style.overflow='hidden';
  if(!mode&&!pushed){try{history.pushState({sitescan:1},'');pushed=true;}catch(e){}}
  if(!booted){booted=true;ov.classList.add('dark');task(boot);}else{if(lit)startRain();inp.focus({preventScroll:true});}
  setTimeout(function(){if(busy)ov.focus({preventScroll:true});},30);
}
function close(){
  if(!ov||ov.hidden)return;
  if(mode){location.href=HOME;return;} // own page or 404: leaving goes to the home page
  ov.hidden=true;document.documentElement.style.overflow='';fast=true;
  if(opener&&opener.focus)opener.focus({preventScroll:true});
  if(pushed){pushed=false;try{history.back();}catch(e){}}
}
// Phone back button / browser back closes the terminal
window.addEventListener('popstate',function(){if(ov&&!ov.hidden){pushed=false;close();}});

/* ===== Mini terminal in the Projects card (types itself while visible) ===== */
function cardDemo(pre){
  var full=pre.innerHTML;
  if(RM||!('IntersectionObserver' in window))return;
  var running=false,vis=false;
  function visible(){return vis&&!pre.closest('[hidden]')&&!document.hidden;}
  async function loop(){
    if(running)return;running=true;
    while(visible()){
      var tmp=document.createElement('div');tmp.innerHTML=full;
      var parts=[];[].slice.call(tmp.childNodes).forEach(function(nd){parts.push({cls:nd.nodeType===1?nd.className:'',txt:nd.textContent});});
      pre.innerHTML='';
      for(var i=0;i<parts.length&&visible();i++){
        var p=parts[i];if(p.cls==='c')continue;
        var sp=document.createElement('span');if(p.cls)sp.className=p.cls;pre.appendChild(sp);
        for(var k=0;k<p.txt.length&&visible();k++){sp.textContent+=p.txt[k];if(p.txt[k]!==' ')await sleep(p.txt[k]==='\n'?180:22);}
      }
      var c=document.createElement('span');c.className='c';pre.appendChild(c);
      for(var z=0;z<40&&visible();z++)await sleep(150);
    }
    pre.innerHTML=full;running=false;
  }
  new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(visible())loop();},{threshold:.4}).observe(pre);
  // carousel shows/hides slides with the hidden attribute
  var slide=pre.closest('[hidden],.carousel-slide');
  if(slide&&window.MutationObserver)new MutationObserver(function(){if(visible())loop();}).observe(slide,{attributes:true,attributeFilter:['hidden']});
}

/* ===== Wiring ===== */
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-sitescan]');
  if(b){e.preventDefault();open();}
});
// Secret: press ` or ~ anywhere outside a text field
document.addEventListener('keydown',function(e){
  if((e.key==='`'||e.key==='~'||e.key==='ё'||e.key==='Ё')&&!(ov&&!ov.hidden)){
    var tg=e.target,tn=tg&&tg.tagName;
    if(tn==='INPUT'||tn==='TEXTAREA'||tn==='SELECT'||(tg&&tg.isContentEditable))return;
    e.preventDefault();open();
  }
});
[].slice.call(document.querySelectorAll('.bot-term pre[data-demo]')).forEach(cardDemo);
window.SiteScan={open:open,close:close,run:function(c){open();setTimeout(function(){run(c);},50);}};
if(document.documentElement.hasAttribute('data-sitescan-404'))open({mode:'404'});
else if(document.documentElement.hasAttribute('data-sitescan-page'))open({mode:'page'});
})();
