/* تطلب إيه — منطق التطبيق (assets/app.js)
   يُحمَّل بعد assets/data.js، ويعتمد على API و RESTS منه.
   الأقسام: أدوات مساعدة، عرض الصفحات، القوائم والبحث،
   إرسال الطلب، الطلبات، الجروبات، الجولة التعريفية، الإشعارات.
   ملاحظات التنظيف: أُعيدت تسمية show الخاصة بالجولة إلى
   showTourStep، وحُذفت 4 دوال ميتة (fmtT/gtype/gdesc/gdone)،
   ودالة gimg بقيت كما هي رغم أنها غير موصولة بأي زر حاليًا. */
var $=function(i){return document.getElementById(i)};
function dig(s){return String(s||'').replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}).replace(/[۰-۹]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)}).replace(/\D/g,'')}
function normPhone(s){var d=dig(s);if(d.indexOf('0020')==0)d=d.slice(4);else if(d.indexOf('20')==0&&d.length>=12)d=d.slice(2);if(d.length==10&&d[0]=='1')d='0'+d;return d}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function money(n){return n+' جنيه'}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}}
var R={};RESTS.forEach(function(r){R[r.id]=r;r.by={};(r.menu||[]).forEach(function(c){c.i.forEach(function(x){r.by[x.id]={c:c,x:x}})})});
var cur=null,sel={},editId=null,orders=[],tab=1,loadedFor='';
function api(method,body,qs){
 var u=API+(qs?('?'+qs):'');
 var o=method=='POST'?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}:{};
 return fetch(u,o).then(function(r){return r.json()});
}
function phone(){return normPhone($('ph').value)}
function VP(p){return /^01[0125]\d{8}$/.test(p)}
var PMSG='اكتب رقم هاتف مصري صحيح: 11 رقمًا يبدأ بـ 010 أو 011 أو 012 أو 015.';
var NMSG='اكتب اسمك (حتى 40 حرفًا).';
function VN(n){n=String(n||'').trim();return n.length>=1&&n.length<=40}
function ferr(id,on){var e=$(id);e.textContent=on?(id=='nme'||id=='wne'?NMSG:PMSG):'';e.classList.toggle('show',!!on)}
function ident(){ls('rest.nm',$('nm').value);var p=phone();if(VP(p))ls('rest.ph',p)}
/* ---------- views ---------- */
function show(v){$('hd').classList.toggle('hide',v=='home');$('brand').classList.toggle('big',v=='home');['home','rest','orders'].forEach(function(x){$('v-'+x).classList.toggle('hide',x!=v)});$('bar').classList.toggle('hide',v!='rest')}
function hlogo(t){var k=Object.keys(R).filter(function(i){return R[i].name==t})[0];return k?'<img class="hl" src="'+(R[k].logo||'/tatlob-eh/assets/default-restaurant.svg')+'" alt="">':''}
function head(t,p,back){var sb=$('sb');sb.classList.toggle('hide',!back);if(back){sb.textContent='‹ '+back;sb.onclick=function(){if(editId&&cur&&!$('v-rest').classList.contains('hide')&&dirty()&&!confirm('لديك تعديلات لم تُحفظ. هل تريد الخروج؟'))return;go(back=='المطاعم'?'home':'orders')}}$('hd').innerHTML='<h1>'+hlogo(t)+esc(t)+'</h1>'+(p?'<p>'+esc(p)+'</p>':'')}
document.querySelector('.brand .lg').onclick=function(){go('home')};
function go(v,rid){
 if(v=='home'&&OPEN){location.href='../';return}
 if(v=='home'){show('home');head('المطاعم','اختر مطعمًا أو ابحث عن صنف');drawList();window.scrollTo(0,0);if(location.hash)history.replaceState(null,'',location.pathname)}
 else if(v=='orders'){tab=1;ident();if(location.hash)history.replaceState(null,'',location.pathname);show('orders');head('طلباتي',($('nm').value.trim()||'')+(phone()?' · '+phone():''),'المطاعم');loadOrders(true);window.scrollTo(0,0)}
 else if(v=='rest'){openRest(rid)}
}
/* ---------- home list + search ---------- */
function N1(c){c=c.toLowerCase();if(/[\u064B-\u065F\u0670\u0640]/.test(c))return '';return c.replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')}
function N(s){var o='';String(s).split('').forEach(function(c){o+=N1(c)});return o}
function toks(s){return N(s).split(/\s+/).filter(Boolean)}
function allin(h,tk){return tk.every(function(k){return h.indexOf(k)>-1})}
function hl(t,q){t=String(t);if(!q||!q.length)return esc(t);var nm='',mp=[];for(var i=0;i<t.length;i++){var c=N1(t[i]);for(var k=0;k<c.length;k++){nm+=c[k];mp.push(i)}}var on=new Array(t.length);q.forEach(function(k){var p=nm.indexOf(k);if(p<0)return;for(var z=p;z<p+k.length;z++)on[mp[z]]=1});var o='',m=false;for(var i=0;i<t.length;i++){if(on[i]&&!m){o+='<mark>';m=true}if(!on[i]&&m){o+='</mark>';m=false}o+=esc(t[i])}if(m)o+='</mark>';return o}
var EXP={};
function drawList(){
 var raw=$('rq').value.trim(),tk=toks(raw),q=(N(raw).replace(/\s/g,'').length>=2)?tk:[],h='',n=0;
 RESTS.forEach(function(r){
  var nameHit=q.length&&allin(N(r.name),q),items=[];
  if(q.length&&r.menu){var rn=N(r.name);r.menu.forEach(function(c){var cn=N(c.t);c.i.forEach(function(x){if(allin(rn+' '+cn+' '+N(x.n+' '+(x.d||'')),q))items.push({x:x,c:c})})})}
  if(q.length&&!nameHit&&!items.length)return;
  n++;
  var soon=!r.menu;
  h+='<div class="card'+(q&&items.length?'':'')+'"><div class="rc'+(soon?' soon':'')+'" '+(soon?'':'data-r="'+r.id+'"')+'>'+'<div class="ic im"><img src="'+(r.logo||'/tatlob-eh/assets/default-restaurant.svg')+'" alt=""></div>'+'<div><h3>'+hl(r.name,nameHit?q:[])+'</h3><p>'+esc(r.sub)+'</p></div><span class="tag'+(soon?' o':'')+'">'+(soon?'قريبًا':r.count+' صنفًا')+'</span></div>';
  if(q.length&&items.length){h+='<div style="margin-top:8px">';var tot=items.length,ex=EXP[r.id],shown=ex?items:items.slice(0,8);shown.forEach(function(m){var p=m.x.p.filter(function(z){return z!=null});h+='<div class="hi" data-r="'+r.id+'"><span>'+hl(m.x.n,q)+'<small style="color:var(--muted);font-size:12px"> · '+esc(m.c.t)+'</small></span><span>'+(p.length?(p[0]||'')+(p.length>1?'+':''):'—')+'</span></div>'});if(tot>8)h+='<div class="hit" data-m="'+r.id+'" style="margin:6px 0 0;text-align:center;cursor:pointer;color:var(--gt);font-weight:700">'+(ex?'عرض أقل':'+ '+(tot-8)+' أخرى')+'</div>';h+='</div>'}
  h+='</div>';
 });
 if(q.length)h='<div class="hit">'+(n?n+' من المطاعم':'لا توجد نتائج')+' لـ "'+esc(raw)+'"</div>'+h;
 else h+='';
 $('rl').innerHTML=h;
}
var rqT;$('rq').addEventListener('input',function(){clearTimeout(rqT);rqT=setTimeout(function(){EXP={};drawList()},120)});
$('rl').addEventListener('click',function(e){var m=e.target.closest('[data-m]');if(m){EXP[m.dataset.m]=!EXP[m.dataset.m];drawList();return}var t=e.target.closest('[data-r]');if(t){ident();go('rest',t.dataset.r)}});
/* ---------- restaurant menu ---------- */
function render(r){
 var h='';
 r.menu.forEach(function(c,ci){
  h+='<details class="cat"><summary><span>'+esc(c.t)+'<span class="cnt" id="cc'+ci+'"></span></span></summary>';
  if(c.n)h+='<div class="cnote">'+esc(c.n)+'</div>';
  c.i.forEach(function(x){
   h+='<div class="it" data-s="'+esc(N(x.n+' '+(x.d||'')+' '+c.t))+'"><div class="nm">'+esc(x.n)+(x.new?'<span class="new">جديد</span>':'')+'</div>';
   if(x.d)h+='<div class="ds">'+esc(x.d)+'</div>';
   h+='<div class="vs">';
   x.p.forEach(function(p,vi){
    var lab=c.s[vi];
    if(p==null){h+='<div class="v off">'+(lab?esc(lab)+' ':'')+'—</div>';return}
    h+='<div class="v" data-k="'+x.id+'|'+vi+'" role="button" tabindex="0">'+(lab?'<span>'+esc(lab)+'</span>':'')+'<b>'+(p||'')+'</b><span class="ad">＋ اضافة</span><span class="q"><span data-d="-1">−</span><em>1</em><span data-d="1">+</span></span></div>';
   });
   h+='</div></div>';
  });
  h+='</details>';
 });
 $('menu').innerHTML=h;
}
function line(k){var r=R[cur],a=k.split('|'),m=r.by[a[0]];if(!m)return null;var p=m.x.p[+a[1]];if(p==null)return null;var lab=m.c.s[+a[1]];return{k:k,name:m.x.n+(lab?' ('+lab+')':''),cat:m.c.t,p:p,q:sel[k]}}
function lines(){return Object.keys(sel).map(line).filter(Boolean)}
function pendingOf(rid){return orders.filter(function(o){return o.restaurant==R[rid].name&&o.status=='قيد الطلب'})[0]}
function enterEdit(o){sel={};(o.items||[]).forEach(function(i){sel[i.k]=i.q});editId=o.id}
function dirty(){var o=orders.filter(function(x){return x.id==editId})[0];if(!o)return true;var a={};(o.items||[]).forEach(function(i){a[i.k]=i.q});var ka=Object.keys(a),kb=Object.keys(sel);if(ka.length!=kb.length||ka.some(function(k){return sel[k]!=a[k]}))return true;return false}
function refresh(){
 if(!cur)return;
 var L=lines(),t=0,n=0;L.forEach(function(l){t+=l.p*l.q;n+=l.q});
 $('tot').textContent=money(t);
 $('cnt').textContent=n?('عدد الأصناف: '+n):'لم تختر شيئًا';
 var pend=!editId&&pendingOf(cur);
 $('gob').disabled=editId?(!n||!dirty()):(!n||!!pend);
 $('gob').textContent=(editId||pend)?'تعديل الطلب':'أرسل الطلب';
 document.querySelectorAll('.v[data-k]').forEach(function(e){var q=sel[e.dataset.k]||0;e.classList.toggle('on',q>0);var em=e.querySelector('em');if(em)em.textContent=q||1});
 var cc={};L.forEach(function(l){var ci=l.k.split('|')[0].split('.')[0];cc[ci]=(cc[ci]||0)+l.q});
 R[cur].menu.forEach(function(c,ci){var e=$('cc'+ci);if(e){e.textContent=cc[ci]||'';e.classList.toggle('on',!!cc[ci])}});
 var eb=$('editb');
 if(editId){eb.className='card';eb.innerHTML='<b>أنت تعدّل طلبك الحالي من هذا المطعم</b><div class="note" style="margin-top:4px">عدّل الأصناف ثم اضغط «تعديل الطلب»</div>';}
 else if(pend){eb.className='card';eb.innerHTML='<div class="warn" style="margin:0">لديك طلب قيد الطلب من '+esc(R[cur].name)+'. أكّد استلامه أو عدّله أو ألغه قبل طلب جديد من نفس المطعم.</div><div class="btns"><button class="main" id="gpo">افتح طلباتي</button></div>';$('gpo').onclick=function(){go('orders')}}
 else eb.className='card hide';
 try{gbox()}catch(e){}
 saveSel();
}
function reconcile(){if(!cur||!editId||loadedFor!=phone())return;if(orders.some(function(x){return x.id==editId&&x.status=='قيد الطلب'}))return;editId=null;sel={};saveSel();var p=pendingOf(cur);if(p){enterEdit(p);saveSel()}refresh()}
function saveSel(){ls('rest.sel.'+cur,JSON.stringify({sel:sel,edit:editId}))}
function status(msg,err){var s=$('st');s.textContent=msg||'';s.className='status'+(msg?' show':'')+(err?' err':'')}
function openRest(rid){
 cur=rid;var r=R[rid];sel={};editId=null;$('q').value='';$('nores').style.display='none';
 try{var s=JSON.parse(ls('rest.sel.'+rid)||'null');if(s){sel=s.sel||{};editId=s.edit||null}}catch(e){}
 Object.keys(sel).forEach(function(k){if(!line(k))delete sel[k]});
 var fo=window.FROMO;window.FROMO=0;render(r);show('rest');head(r.name,r.sub,fo?'طلباتي':'المطاعم');status('');
 if(VP(phone()))loadOrders(false).then(function(){if(cur==rid)reconcile();var p=pendingOf(rid);if(p&&cur==rid&&(!editId||!orders.some(function(x){return x.id==editId&&x.status=='قيد الطلب'}))){enterEdit(p);saveSel()}refresh()});
 refresh();window.scrollTo(0,0);
 if(history.replaceState)history.replaceState(null,'','#'+rid);
}
document.addEventListener('click',function(ev){
 var v=ev.target.closest('.v[data-k]');if(!v)return;
 var k=v.dataset.k,d=ev.target.closest('[data-d]');
 if(d){var q=(sel[k]||0)+(+d.dataset.d);if(q<=0)delete sel[k];else sel[k]=Math.min(q,50)}
 else{if(!sel[k])sel[k]=1;else return}
 refresh();
});
$('q').addEventListener('input',function(){
 var t=toks(this.value),tany=false;if(N(this.value).replace(/\s/g,'').length<2)t=[];
 document.querySelectorAll('.cat').forEach(function(c){
  var any=false;c.querySelectorAll('.it').forEach(function(i){var m=!t.length||allin(i.dataset.s,t);i.style.display=m?'':'none';if(m)any=true});
  c.style.display=any?'':'none';if(t.length&&any)c.open=true;
  if(any)tany=true;
 });
 $('nores').style.display=(t.length&&!tany)?'block':'none';
});
$('nm').addEventListener('input',function(){ferr('nme',0);ident()});$('wn').addEventListener('input',function(){ferr('wne',0)});$('ph').addEventListener('input',function(){ferr('phe',0);ident()});$('wp').addEventListener('input',function(){ferr('wpe',0)});
/* ---------- send ---------- */
$('gob').addEventListener('click',function(){
 var name=$('nm').value.trim(),ph=phone(),L=lines();
 if(!VN(name)||!VP(ph)){var bn=!VN(name),bp=!VP(ph);$('mb').click();document.querySelectorAll('.mi').forEach(function(x){x.classList.remove('open')});$('mi1').classList.add('open');ferr('nme',bn);ferr('phe',bp);status(bn&&bp?'الاسم ورقم الهاتف غير صحيحين، صحّحهما من بياناتك.':bn?'الاسم غير صحيح، صحّحه من بياناتك.':'رقم الهاتف غير صحيح، صحّحه من بياناتك.',true);var b=$('bk');window.scrollTo(0,0);return}
 if(!L.length)return;
 var total=0;L.forEach(function(l){total+=l.p*l.q});
 var jn0=editId?null:jget(cur),payload={a:'save',id:editId||'',restaurant:R[cur].name,name:name,phone:ph,total:total,note:'',items:L.map(function(l){return{k:l.k,q:l.q,n:l.name,c:l.cat,p:l.p}})};
 if(!editId&&!pendingOf(cur)){if(jn0)payload.g=jn0.id;else if(GN[cur]){payload.gnew=GN[cur].type;payload.gname=GN[cur].name;payload.gmode=GN[cur].mode}}
 var b=$('gob'),was=editId;b.disabled=true;b.textContent='جارٍ الحفظ...';
 api('POST',payload).then(function(r){
  if(!r||!r.ok){if(r&&r.error=='pending')throw new Error('pending');if(r&&r.error=='group')throw new Error('group');if(r&&r.error=='approval')throw new Error('approval');if(r&&r.error=='rate')throw new Error('rate');if(r&&r.error=='locked')throw new Error('locked');throw new Error('fail')}
  var rid=cur,ng=r.g;sel={};editId=null;ls('rest.sel.'+rid,null);jset(rid,null);GN[rid]=null;SOLO[rid]=0;
  $('sh').innerHTML='<h3>'+(was?'تم تحديث طلبك':'تم حفظ طلبك')+'</h3><div style="color:var(--muted)">'+esc(R[rid].name)+' · حالته قيد الطلب</div><div class="note">بعد وصول الطلب إليك افتح "طلباتي" واضغط "تم استلام الطلب" لينتقل إلى طلباتك القديمة.</div><div class="btns"><button class="main" id="gor">طلباتي</button>'+(ng?'<button class="alt" id="ggo">الجروب</button>':'')+'</div>';
  PQ=1;$('md').classList.add('show');$('gor').onclick=function(){$('md').classList.remove('show');go('orders')};if(ng)$('ggo').onclick=function(){gsheet(ng)};
  $('gob').textContent='تعديل الطلب';loadOrders(false).then(function(){var p=pendingOf(rid);if(p&&cur==rid){enterEdit(p);saveSel()}refresh()});
 }).catch(function(e){
  if(e.message=='group'||e.message=='approval')jset(cur,null);
  status(e.message=='approval'?'يجب أن يوافق صاحب الجروب على طلبك الأول.':e.message=='group'?'الجروب انتهى أو لم يعد متاحًا. يمكنك الطلب منفردًا أو الانضمام إلى جروب آخر.':e.message=='pending'?'لديك طلب قيد الطلب من هذا المطعم. أكّد استلامه أو ألغه أولًا.':e.message=='locked'?'اكتمل الطلب الجماعي ولا يمكن تعديل طلبك.':e.message=='rate'?'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.':'لم يتم الحفظ. تحقق من الاتصال وأعد المحاولة.',true);window.scrollTo(0,0);
  loadOrders(false).then(refresh);refresh();
 });
});
$('md').addEventListener('click',function(e){if(e.target===this)this.classList.remove('show')});
/* ---------- orders ---------- */
var NT=[];function noticeF(a){var d=[];try{d=JSON.parse(localStorage.getItem('rest.nd')||'[]')}catch(e){}return(a||[]).filter(function(x){return d.indexOf(x.id)<0})}
function loadOrders(draw){
 var p=phone();
 if(!VP(p)){orders=[];if(draw)drawOrders();return Promise.resolve()}
 if(draw)ost('جارٍ تحميل طلباتك...');
 return api('GET',null,'a=get&phone='+encodeURIComponent(p)).then(function(r){
  if(!r||!r.ok)throw 0;orders=r.orders||[];NT=noticeF(r.notices);loadedFor=p;if(draw){ost('');drawOrders()}updTag();
 }).catch(function(){if(draw)ost('تعذر الاتصال. حاول مرة أخرى.',true)});
}
function ost(m,err){var s=$('ost');s.textContent=m||'';s.className='status'+(m?' show':'')+(err?' err':'')}
function updTag(){var n=orders.filter(function(o){return o.status=='قيد الطلب'}).length;$('myot').textContent=n?n+' قيد الطلب':'';$('myot').className='tag'+(n?' o':'');$('myot').style.display=n?'':'none'}
function ordHTML(o){
 var t=0,h='<div class="card ord"><div class="t"><span>'+esc(o.restaurant)+'</span><span class="tag'+(o.status=='قيد الطلب'?' o':(o.status=='ملغي'?' x':''))+'">'+esc(o.status)+(o.status=='تم الاستلام'?' ✓':'')+'</span></div><div class="d">'+esc(o.created)+(o.closed?' · '+esc(o.closedLabel||'')+' '+esc(o.closed):'')+'</div><div style="margin-top:6px">';
 (o.items||[]).forEach(function(l){t+=l.p*l.q;h+='<div class="ln"><span>'+esc(l.n)+(l.q>1?' × '+l.q:'')+'</span><b>'+(l.p?money(l.p*l.q):'')+'</b></div>'});
 h+='<div class="tot"><span>الإجمالي</span><span>'+money(o.total!=null?o.total:t)+'</span></div>';
 if(o.note)h+='<div class="note" style="white-space:pre-wrap">Open Space: '+esc(o.note)+'</div>';
 h+='</div>';
 if(o.status=='قيد الطلب'&&o.lock)h+='<div class="btns"><button class="main" data-act="rcv" data-id="'+esc(o.id)+'">✓ تم استلام الطلب</button></div><div class="note">اكتمل الطلب الجماعي ولا يمكن تعديله أو إلغاؤه.</div>';else if(o.status=='قيد الطلب')h+='<div class="btns"><button class="main" data-act="rcv" data-id="'+esc(o.id)+'">✓ تم استلام الطلب</button><button class="sec" data-act="edit" data-id="'+esc(o.id)+'">تعديل</button><button class="dng" data-act="cancel" data-id="'+esc(o.id)+'">إلغاء الطلب</button></div>';
 return h+'</div>';
}
$('ol').addEventListener('click',function(e){var b=e.target.closest('[data-nd]');if(!b)return;var d=[];try{d=JSON.parse(localStorage.getItem('rest.nd')||'[]')}catch(x){}d.push(b.dataset.nd);try{localStorage.setItem('rest.nd',JSON.stringify(d.slice(-30)))}catch(x){}NT=noticeF(NT);drawOrders()});
function drawOrders(){
 $('tb1').className=tab==1?'on':'';$('tb2').className=tab==2?'on':'';
 var P=orders.filter(function(o){return o.status=='قيد الطلب'}),D=orders.filter(function(o){return o.status!='قيد الطلب'});
 var h='';
 if(!VP(phone()))h='<div class="warn">سجّل رقم هاتفك من القائمة الجانبية لتظهر طلباتك.</div>';
 else if(tab==1){
  h+=NT.map(function(x){return '<div class="kn"><span>تم إخراجك من الجروب <b>'+esc(x.name)+'</b>'+(x.rest?' ('+esc(x.rest)+')':'')+' وإلغاء طلبك.</span><button data-nd="'+esc(x.id)+'" aria-label="إغلاق">×</button></div>'}).join('');
  h+=P.length?P.map(ordHTML).join(''):'<div class="empty">لا يوجد طلب قيد الطلب</div>';
  h+='<div class="btns"><button class="main" onclick="go(\'home\')">＋ ابدأ طلبًا جديدًا من مطعم</button></div>';
 }else h+=D.length?D.map(ordHTML).join(''):'<div class="empty">لا توجد طلبات قديمة بعد. تظهر هنا بعد تأكيد استلامها.</div>';
 $('ol').innerHTML=h;
}
$('tb1').onclick=function(){tab=1;drawOrders()};$('tb2').onclick=function(){tab=2;drawOrders()};
$('ol').addEventListener('click',function(e){
 var b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 var id=b.dataset.id,act=b.dataset.act,o=orders.filter(function(x){return x.id==id})[0];if(!o)return;
 if(act=='edit'){
  var rid=Object.keys(R).filter(function(k){return R[k].name==o.restaurant})[0];if(!rid)return;
  sel={};(o.items||[]).forEach(function(i){sel[i.k]=i.q});
  ls('rest.sel.'+rid,JSON.stringify({sel:sel,edit:o.id}));window.FROMO=1;go('rest',rid);return;
 }
 if(act=='cancel'&&!confirm('إلغاء هذا الطلب؟'))return;
 b.disabled=true;
 api('POST',{a:act=='rcv'?'receive':'cancel',id:id,phone:phone()}).then(function(r){
  if(!r||!r.ok)throw 0;return loadOrders(true);
 }).then(function(){try{loadGroups(false)}catch(e){}try{var rq=Object.keys(R).filter(function(k){return R[k].name==o.restaurant})[0],sv=JSON.parse(ls('rest.sel.'+rq)||'null');if(sv&&sv.edit==id)ls('rest.sel.'+rq,null)}catch(e){}if(act=='rcv'){tab=2;drawOrders();ost('تم تأكيد الاستلام. انتقل الطلب إلى طلباتك القديمة.')}else ost('تم إلغاء الطلب.')}).catch(function(){b.disabled=false;ost('لم يتم التنفيذ. حاول مرة أخرى.',true)});
});
/* ---------- boot ---------- */
$('nm').value=ls('rest.nm')||ls('salsa.nm')||'';$('ph').value=ls('rest.ph')||ls('salsa.ph')||'';
var start=OPEN||(location.hash||'').slice(1),QG=((location.search||'').match(/[?&]g=([A-Za-z0-9]{4,10})/)||[])[1];
if(QG){if(!OPEN)go('home');gapi('gv='+encodeURIComponent(QG)+'&phone='+encodeURIComponent(phone())).then(function(d){
 var rid=d&&d.ok?Object.keys(R).filter(function(k){return R[k].name==d.restaurant})[0]:null;
 if(!rid||d.status!='open'&&!d.member){$('sh').innerHTML='<h3>الجروب غير متاح</h3><div class="note">الجروب غير موجود أو انتهى.</div><div class="btns"><button class="alt" data-a="close">إغلاق</button></div>';$('md').classList.add('show');return}
 if(OPEN&&OPEN!=rid){location.replace(GBASE+'?g='+QG);return}
 if(history.replaceState)history.replaceState(null,'',location.pathname);
 go('rest',rid);if(d.member)gsheet(d.id);else jsheet({id:d.id,rid:rid,owner:d.owner,name:d.name,mode:d.mode,req:d.req})}).catch(function(){})}
else if(start&&R[start]&&R[start].menu)openRest(start);else go('home');
if(VP(phone()))loadOrders(false).then(function(){updTag();if(cur)refresh()});

function dopen(o){$('dr').classList.toggle('show',o);$('ov').classList.toggle('show',o)}
$('mb').onclick=function(){dopen(true)};$('dx').onclick=$('ov').onclick=function(){dopen(false)};
document.querySelectorAll('.mi .mp').forEach(function(p){p.previousElementSibling.onclick=function(){var d=p.parentNode,o=d.classList.contains('open');document.querySelectorAll('.mi').forEach(function(x){x.classList.remove('open')});if(!o)d.classList.add('open')}});
$('dlg').onclick=function(){dopen(false);go('home')};
$('dl1').onclick=function(){dopen(false);go('orders')};$('dl4').onclick=function(){dopen(false);MYG=1;gopen(true)};$('dl2').onclick=function(){dopen(false);go('home')};
$('dsave').onclick=function(){var s=$('dst');var bn=!VN($('nm').value),bp=!VP(phone());s.className='status';ferr('nme',bn);ferr('phe',bp);if(bn||bp)return;$('ph').value=phone();ident();s.textContent='تم الحفظ.';s.className='status show';setTimeout(function(){dopen(false);s.className='status'},700);loadedFor='';if(!$('v-orders').classList.contains('hide'))go('orders')};

/* ---------- real groups ---------- */
var GBASE='https://baselgehad.github.io/tatlob-eh/',PUB=[],GV={},GN={},GCH={},SOLO={},GSI=null,GST=null;
function pplTxt(n){return n==1?'شخص واحد':n==2?'شخصان':n<=10?n+' أشخاص':n+' شخصًا'}
function jget(rid){try{return JSON.parse(ls('rest.join.'+rid)||'null')}catch(e){return null}}
function jset(rid,o){ls('rest.join.'+rid,o?JSON.stringify(o):null)}
function gapi(q){return fetch(API+'?'+q).then(function(r){return r.json()})}
function gpost(o){o.phone=phone();o.name=$('nm').value.trim();return fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)}).then(function(r){return r.json()})}
function gview(id){return gapi('gv='+encodeURIComponent(id)+'&phone='+encodeURIComponent(phone())).then(function(d){if(d&&d.ok)GV[id]=d;return d})}
function seg(v,o){return '<div class="seg">'+o.map(function(x){return '<div data-ty="'+x[0]+'"'+(v==x[0]?' class="on"':'')+'>'+x[1]+'</div>'}).join('')+'</div>'}
var SEG=[['public','عام'],['private','خاص']];
function glink(id){return GBASE+'?g='+id}
function gbox(){
 var b=$('gbox');if(!b)return;if(!cur){b.className='gh hide';return}
 var r=R[cur],p=pendingOf(cur),h='',jn=jget(cur),nw=GN[cur];
 if(p&&p.g){var v=GV[p.g];if(!v)gview(p.g).then(function(){gbox()});
  h='<span data-act="open" data-g="'+p.g+'">'+(v?(v.isOwner?'أنت صاحب ':'أنت في ')+esc(v.name)+(v.status=='open'?'':' (انتهى)'):'جروبك')+'</span><button data-act="open" data-g="'+p.g+'">فتح</button>'}
 else if(jn){h='<span>ستطلب ضمن '+esc(jn.name||('جروب '+jn.owner))+'</span><button data-act="unjoin">إلغاء</button>'}
 else if(nw){h='<span>ستبدأ جروبًا «'+esc(nw.name)+'»</span><button data-act="unnew">إلغاء</button>'}
 else{var pg=PUB.filter(function(g){return !g.done&&g.restaurant==r.name&&!g.mine&&!g.people.some(function(x){return x.mine})});
  if(pg.length)h='<span class="gd"></span><span data-act="panel">يوجد جروب يطلب من هنا ›</span>'}
 b.className=h?'gh':'gh hide';b.innerHTML=h}
$('gbox').addEventListener('click',function(e){
 var a=e.target.closest('[data-act]');if(!a)return;var k=a.dataset.act;
 if(k=='panel')gopen(true);
 else if(k=='unjoin'){jset(cur,null);gbox()}
 else if(k=='unnew'){GN[cur]=null;gbox()}
 else if(k=='open')gsheet(a.dataset.g)
});
function needId(){var bn=!VN($('nm').value.trim()),bp=!VP(phone());if(!bn&&!bp)return true;gopen(false);$('md').classList.remove('show');$('mb').click();document.querySelectorAll('.mi').forEach(function(x){x.classList.remove('open')});$('mi1').classList.add('open');ferr('nme',bn);ferr('phe',bp);return false}
function defName(){var f=$('nm').value.trim().split(/\s+/)[0];return f?'جروب '+f:'جروبي'}
function startSheet(){window.__C={type:'public',mode:'open'};gopen(false);cdraw();$('md').classList.add('show')}
function cdraw(){var C=window.__C,p=cur?pendingOf(cur):null,nm=($('gnm')?$('gnm').value:'')||defName();
 $('sh').innerHTML='<h3>'+(p&&!p.g?'حوّل طلبك لجروب':'جروب جديد')+'</h3><input id="gnm" class="nmf" maxlength="40" value="'+esc(nm)+'" aria-label="اسم الجروب"><div class="seg">'+[['public','عام'],['private','خاص']].map(function(x){return '<div data-ct="'+x[0]+'"'+(C.type==x[0]?' class="on"':'')+'>'+x[1]+'</div>'}).join('')+'</div>'+(C.type=='public'?'<div class="seg sm2">'+[['open','انضمام مفتوح'],['request','انضمام بطلب']].map(function(x){return '<div data-cm="'+x[0]+'"'+(C.mode==x[0]?' class="on"':'')+'>'+x[1]+'</div>'}).join('')+'</div>':'')+'<div class="btns"><button class="main" data-a="cstart">'+(p&&!p.g?'إنشاء الجروب':'ابدأ الجروب')+'</button><button class="alt" data-a="close">إلغاء</button></div>'}
function lsheet(o){window.__L=o;var tx=o.own?(o.nx?'سيُلغى طلبك قيد الطلب، وسيكون صاحب الجروب الجديد <b>'+esc(o.nx)+'</b> (أول من طلب بعدك).':'لا يوجد أحد آخر في الجروب، فسيُغلق الجروب ويُلغى طلبك قيد الطلب.'):'سيُلغى طلبك قيد الطلب من هذا المطعم ولن تظهر في الجروب.';
 $('sh').innerHTML='<h3>الخروج من '+esc(o.name)+'؟</h3><div class="note">'+tx+'</div><div class="btns"><button class="dng" data-a="lconf">تأكيد الخروج</button><button class="alt" data-a="close">رجوع</button></div>';$('md').classList.add('show');GSI=null}
function jsheet(o){window.__J=o;var h='',nm=esc(o.name),rq=o.mode=='request';
 if(rq&&o.req=='pending')h='<h3>'+nm+'</h3><div class="note">طلبك قيد المراجعة عند '+esc(o.owner)+'.</div><div class="btns"><button class="alt" data-a="jcan">إلغاء الطلب</button><button class="alt" data-a="close">إغلاق</button></div>';
 else if(rq&&o.req=='declined')h='<h3>'+nm+'</h3><div class="note">'+esc(o.owner)+' رفض طلب الانضمام. يمكنك الطلب منفردًا.</div><div class="btns"><button class="alt" data-a="close">إغلاق</button></div>';
 else if(rq&&o.req!='approved')h='<h3>طلب الانضمام لـ'+nm+'</h3><div class="note">سيظهر رقمك لصاحب الجروب.</div><div class="btns"><button class="main" data-a="jreq">إرسال الطلب</button><button class="alt" data-a="close">إلغاء</button></div>';
 else h='<h3>الانضمام لـ'+nm+'</h3><div class="note">سيظهر رقمك لصاحب الجروب.</div><div class="btns"><button class="main" data-a="jconf">تأكيد الانضمام</button><button class="alt" data-a="close">إلغاء</button></div>';
 $('sh').innerHTML=h;$('md').classList.add('show');GSI=null}
function gsheet(id){GSI=id;GD=null;$('md').classList.add('show');if(GV[id]&&GV[id].ok)grender(GV[id]);else $('sh').innerHTML='<div class="note">جارٍ التحميل...</div>';gdraw(id);clearInterval(GST);GST=setInterval(function(){if(!$('md').classList.contains('show')||GSI!=id){clearInterval(GST);return}if(!document.hidden&&GV[id]&&GV[id].status=='open'&&!(GD&&GD.id==id&&GD.dirty)&&!window.__K)gdraw(id)},8000)}
function gdraw(id){gview(id).then(function(d){if(GSI!=id)return;grender(d)})}
var GD=null;
function gdraft(d){if(!GD||GD.id!=d.id||!GD.dirty)GD={id:d.id,name:d.name,type:d.type,mode:d.mode,dirty:0};return GD}
function grender(d){var id=GSI;
 if(GSI!=id||!$('md').classList.contains('show'))return;
 if(!d||!d.ok){$('sh').innerHTML='<h3>الجروب غير متاح</h3><div class="note">الجروب غير موجود أو انتهى.</div><div class="btns"><button class="alt" data-a="close">إغلاق</button></div>';return}
 var o=d.status=='open',h='<button class="sx" data-a="close" aria-label="إغلاق">×</button><h3>'+esc(d.name)+'</h3><div class="note" style="margin:0 0 8px">'+esc(d.restaurant)+' · '+(d.isOwner?'أنت صاحب الجروب':'صاحب الجروب: '+esc(d.owner))+' · '+(o?'':d.status=='completed'?'اكتمل الطلب':d.status=='cancelled'?'تم إلغاء الجروب':d.status=='ended'?'انتهت كل الطلبات':'انتهى الوقت')+'</div>';
 if(d.isOwner&&o){if(d.requests&&d.requests.length)h+='<div class="card"><h2>طلبات الانضمام ('+d.requests.length+')</h2>'+d.requests.map(function(q){return '<div class="rq"><div>'+esc(q.name)+'</div><div class="rb"><button class="ap" data-a="gapp" data-rid="'+q.rid+'">قبول</button><button class="dc" data-a="gdec" data-rid="'+q.rid+'">رفض</button></div></div>'}).join('')+'</div>';
 if(d.isOwner&&o){var D=gdraft(d);h+='<div class="card"><h2>الجروب</h2><input id="gnn" class="nmf" maxlength="40" value="'+esc(D.name)+'" aria-label="اسم الجروب">'+seg(D.type,SEG)+(D.type=='public'?'<div class="seg sm2">'+[['open','انضمام مفتوح'],['request','انضمام بطلب']].map(function(x){return '<div data-gm="'+x[0]+'"'+(D.mode==x[0]?' class="on"':'')+'>'+x[1]+'</div>'}).join('')+'</div>':'')+'<button class="main gap" data-a="gapply"'+(D.dirty?'':' disabled')+'>تطبيق التغيير</button><div class="link">'+glink(d.id)+'</div><div class="btns"><button class="main" data-a="copy">نسخ الرابط</button><button class="alt" data-a="share">مشاركة</button></div></div>'}}
 if(d.members){h+='<div class="card"><h2>'+(d.isOwner?'الطلبات':'الأعضاء')+' ('+d.members.length+')</h2>'+d.members.map(function(m){return '<div class="mem"><div>'+esc(d.isOwner?m.full:m.name)+(m.mine?' <span class="me2">أنت</span>':'')+(d.isOwner?'<small>'+m.count+' صنف · '+m.total+' جنيه</small>':'')+(d.isOwner&&m.phone?'<small class="mph">'+esc(m.phone)+'</small>':'')+(d.isOwner&&m.items&&m.items.length?'<div style="margin-top:4px;font-size:13px;color:#5b3a29">'+m.items.map(function(i){return esc(i.n)+' × '+i.q}).join('<br>')+'</div>':'')+'</div><div class="kw">'+(d.isOwner?'<span class="tag'+(m.st=='p'?'':' o')+'">'+(m.st=='p'?'قيد الطلب':'استُلم')+'</span>':'')+(d.isOwner&&o&&!m.mine&&m.st=='p'&&m.oid?'<button class="kick" data-a="kick" data-oid="'+m.oid+'">إخراج</button>':'')+'</div></div>'}).join('')+'</div>'}
 else h+='<div class="note">'+pplTxt(d.n)+' في الجروب.</div>';
 h+='<div class="btns">'+(d.isOwner&&o?'<button class="main" data-a="done">إتمام الطلبات</button><button class="alt" data-a="cancel">إلغاء الجروب</button>':(d.isOwner&&d.status=='completed'?'<button class="main" data-a="reopen">إعادة فتح الجروب</button>':'')+'<button class="alt" data-a="close">إغلاق</button>')+'</div>';
 $('sh').innerHTML=h}
$('sh').addEventListener('input',function(e){if(e.target.id=='gnn'&&GD&&GD.id==GSI){GD.name=e.target.value.slice(0,40);GD.dirty=1;var b=$('sh').querySelector('.gap');if(b)b.disabled=false}});
$('sh').addEventListener('click',function(e){
 var t=e.target.closest('[data-ty]');if(t&&GSI&&GD&&GD.id==GSI){GD.type=t.dataset.ty;GD.dirty=1;grender(GV[GSI]);return}
 var gm=e.target.closest('[data-gm]');if(gm&&GSI&&GD&&GD.id==GSI){GD.mode=gm.dataset.gm;GD.dirty=1;grender(GV[GSI]);return}
 var ct=e.target.closest('[data-ct]');if(ct&&window.__C){window.__C.type=ct.dataset.ct;cdraw();return}
 var cm=e.target.closest('[data-cm]');if(cm&&window.__C){window.__C.mode=cm.dataset.cm;cdraw();return}
 var a=e.target.closest('[data-a]');if(!a)return;var k=a.dataset.a,id=GSI;
 if(k=='close'){$('md').classList.remove('show');GD=null;window.__K=null}
 else if(k=='kick'){var mm=((GV[id]||{}).members||[]).filter(function(x){return x.oid==a.dataset.oid})[0];if(!mm)return;window.__K={oid:mm.oid};$('sh').innerHTML='<h3>إخراج '+esc(mm.full)+' من الجروب؟</h3><div class="note">سيُلغى طلب '+esc(mm.full)+' ('+mm.count+' صنف · '+mm.total+' جنيه) وسيظهر له أنه أُخرج من الجروب.</div><div class="btns"><button class="dng" data-a="kconf">تأكيد الإخراج</button><button class="alt" data-a="kback">رجوع</button></div>'}
 else if(k=='kback'){window.__K=null;grender(GV[id])}
 else if(k=='kconf'&&window.__K){var oid=window.__K.oid;a.disabled=true;gpost({a:'gkick',g:id,oid:oid}).then(function(d){if(!d||!d.ok)throw 0;window.__K=null;return gdraw(id)}).then(function(){loadGroups(false,true)}).catch(function(){window.__K=null;gdraw(id)})}
 else if(k=='gapply'&&GD&&GD.id==id){var Q=GD;a.disabled=true;a.textContent='جارٍ الحفظ...';gpost({a:'gset',g:id,gname:(Q.name||'').trim().slice(0,40)||GV[id].name,type:Q.type,gmode:Q.mode}).then(function(d){if(!d||!d.ok)throw 0;GD=null;return gdraw(id)}).then(function(){loadGroups(false,true)}).catch(function(){a.disabled=false;a.textContent='تطبيق التغيير'})}
 else if(k=='cstart'){var C=window.__C,nm=$('gnm').value.trim().slice(0,40)||defName(),md=C.type=='public'?C.mode:'open',p=pendingOf(cur);
  if(p&&!p.g){a.disabled=true;gpost({a:'gcreate',restaurant:R[cur].name,type:C.type,gname:nm,gmode:md}).then(function(d){if(!d||!d.ok)throw 0;return loadOrders(false)}).then(function(){var p2=pendingOf(cur);refresh();if(p2&&p2.g)gsheet(p2.g);else $('md').classList.remove('show')}).catch(function(){a.disabled=false;status('تعذّر إنشاء الجروب، جرّب مرة أخرى.',true)})}
  else{GN[cur]={name:nm,type:C.type,mode:md};$('md').classList.remove('show');gbox()}}
 else if(k=='lconf'){var L=window.__L;a.disabled=true;gpost({a:'gleave',g:L.g}).then(function(d){if(!d||!d.ok)throw 0;if(L.rid)jset(L.rid,null);$('md').classList.remove('show');window.__G=null;return loadOrders(false)}).then(function(){reconcile();refresh();loadGroups(false,true)}).catch(function(){a.disabled=false;$('md').classList.remove('show')})}
 else if(k=='jconf'){var J=window.__J;jset(J.rid,{id:J.id,owner:J.owner,name:J.name});$('md').classList.remove('show');go('rest',J.rid)}
 else if(k=='jreq'){if(!needId())return;var J=window.__J;a.disabled=true;gpost({a:'greq',g:J.id}).then(function(d){if(!d||!d.ok)throw 0;J.req=d.req||'pending';jsheet(J);loadGroups(false,true)}).catch(function(){a.disabled=false})}
 else if(k=='jcan'){var J=window.__J;a.disabled=true;gpost({a:'greqcancel',g:J.id}).then(function(){$('md').classList.remove('show');loadGroups(false,true)}).catch(function(){a.disabled=false})}
 else if(k=='gapp'||k=='gdec'){a.disabled=true;gpost({a:'gdecide',g:id,rid:a.dataset.rid,d:k=='gapp'?'approve':'decline'}).then(function(){return gdraw(id)}).catch(function(){a.disabled=false})}
 else if(k=='copy'||k=='share'){var u=glink(id),v=GV[id];
  if(k=='share'&&navigator.share){navigator.share({title:'جروب '+v.restaurant,text:'انضم لطلب جماعي من '+v.restaurant,url:u}).catch(function(){});return}
  var done=function(){a.textContent='تم النسخ'};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(done,function(){prompt('انسخ الرابط',u)});else prompt('انسخ الرابط',u)}
 else if(k=='done'){if(!confirm('إتمام الطلبات؟ لن ينضم أحد بعد ذلك.'))return;a.disabled=true;gpost({a:'gcomplete',g:id}).then(function(d){if(!d||!d.ok)throw 0;gdraw(id);loadOrders(false).then(refresh)}).catch(function(){a.disabled=false})}
 else if(k=='reopen'){if(!confirm('إعادة فتح الجروب؟ سيتمكن الأعضاء من التعديل والإلغاء، ويمكن الانضمام من جديد.'))return;a.disabled=true;gpost({a:'greopen',g:id}).then(function(d){if(!d||!d.ok)throw 0;gdraw(id);loadOrders(false).then(refresh)}).catch(function(){a.disabled=false})}
 else if(k=='cancel'){if(!confirm('إلغاء الجروب؟ تبقى الطلبات نفسها كما هي.'))return;a.disabled=true;gpost({a:'gcancel',g:id}).then(function(d){if(!d||!d.ok)throw 0;gdraw(id);loadOrders(false).then(refresh)}).catch(function(){a.disabled=false})}
 else if(k=='save'){var l=document.createElement('a');l.href=window.__gimg;l.download='group-order.png';document.body.appendChild(l);l.click();l.remove()}
 else if(k=='sharei'){fetch(window.__gimg).then(function(r){return r.blob()}).then(function(bl){var f=new File([bl],'group-order.png',{type:'image/png'});navigator.share({files:[f]}).catch(function(){})})}
});
function gimg(d){
 var W=1080,pd=48,ff='"Noto Naskh Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif',c=document.createElement('canvas'),x=c.getContext('2d');
 function wrap(t,w,f){x.font=f;var ws=t.split(' '),ln=[],cu='';ws.forEach(function(s){var tt=cu?cu+' '+s:s;if(x.measureText(tt).width>w&&cu){ln.push(cu);cu=s}else cu=tt});if(cu)ln.push(cu);return ln}
 var fi='28px '+ff,M=d.members.map(function(m){var tx=(m.items||[]).map(function(i){return i.n+(i.q>1?' × '+i.q:'')}).join('، ');return{m:m,ln:wrap(tx,W-2*pd,fi)}}),tot=0;
 var H=190;M.forEach(function(o){H+=70+o.ln.length*42+48+22;tot+=o.m.total});H+=110;
 c.width=W;c.height=H;x.direction='rtl';x.fillStyle='#fffaf0';x.fillRect(0,0,W,H);x.fillStyle='#5b3a29';x.fillRect(0,0,W,14);
 x.textBaseline='alphabetic';x.textAlign='center';x.fillStyle='#5b3a29';x.font='bold 46px '+ff;x.fillText(d.name,W/2,86);
 x.font='26px '+ff;x.fillStyle='#8a7766';var dt=new Date().toLocaleDateString('en-GB',{timeZone:'Africa/Cairo'});x.fillText(d.restaurant+' · '+dt+' · '+pplTxt(M.length),W/2,130);
 var y=170;
 M.forEach(function(o){x.strokeStyle='#e3d6bd';x.lineWidth=2;x.beginPath();x.moveTo(pd,y);x.lineTo(W-pd,y);x.stroke();y+=52;
  x.textAlign='right';x.direction='rtl';x.fillStyle='#5b3a29';x.font='bold 34px '+ff;x.fillText(o.m.full||o.m.name,W-pd,y);
  x.textAlign='left';x.direction='ltr';x.fillStyle='#4d6844';x.font='bold 32px Arial,sans-serif';x.fillText(o.m.phone||'',pd,y);
  x.direction='rtl';x.textAlign='right';x.fillStyle='#6d5546';x.font=fi;y+=14;o.ln.forEach(function(l){y+=42;x.fillText(l,W-pd,y)});
  y+=40;x.fillStyle='#9a6a2c';x.font='bold 28px '+ff;x.fillText(o.m.total+' جنيه',W-pd,y);y+=22});
 x.strokeStyle='#5b3a29';x.lineWidth=4;x.beginPath();x.moveTo(pd,y);x.lineTo(W-pd,y);x.stroke();y+=62;
 x.textAlign='right';x.fillStyle='#5b3a29';x.font='bold 38px '+ff;x.fillText('الإجمالي',W-pd,y);x.textAlign='left';x.direction='ltr';x.fillText(tot+' جنيه',pd,y);
 window.__gimg=c.toDataURL('image/png');
 var w=$('gimgw');if(!w)return;
 w.outerHTML='<img src="'+window.__gimg+'" alt="" style="width:100%;border:1px solid var(--line);border-radius:10px"><div class="btns"><button class="main" data-a="save">حفظ الصورة</button>'+(navigator.canShare?'<button class="alt" data-a="sharei">مشاركة</button>':'')+'</div><div class="note">إن لم ينجح الحفظ، اضغط مطولًا على الصورة.</div>'}
var LKS='<svg width="14" height="14" viewBox="0 0 24 24" fill="#9a6a2c" aria-label="بطلب"><path d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1zm2 0h6V8a3 3 0 00-6 0z"/></svg>';
var MYG=0;function isMine(g){return g.mine||(g.people||[]).some(function(q){return q.mine})}
function mygCount(){var a=(window.__G||[]).filter(function(g){return g.id&&isMine(g)}),c=a.length,e=$('dl4n');if(e){e.textContent=c;e.style.display=c?'':'none'}}
function drawGroups(G){var n=0,h='';window.__G=G=(G||[]).filter(function(g){return g.id});mygCount();var FULL=G;window.__PRE=window.__PRE||{};G.filter(isMine).slice(0,6).forEach(function(g){if(!GV[g.id]&&!window.__PRE[g.id]){window.__PRE[g.id]=1;gview(g.id).catch(function(){window.__PRE[g.id]=0})}});
  if(MYG){$('gt').textContent='جروباتي';var m=G.filter(isMine);$('gs').textContent=m.length?('عدد جروباتك: '+m.length):'';G=m}else{$('gt').textContent='الطلبات الجماعية';$('gs').textContent='جروبات عامة يجري الطلب منها الآن'}
  var inRest=cur&&!$('v-rest').classList.contains('hide'),p=inRest?pendingOf(cur):null;
  if(!MYG&&inRest&&!(p&&p.g)&&!jget(cur))h+='<div class="pc st" data-start="1"><div class="t"><b>'+(p?'حوّل طلبك لجروب':'ابدأ جروب جديد')+'</b></div><span class="gj">+</span></div>';
  G.sort(function(a,b){var x=inRest&&a.restaurant==R[cur].name?0:1,y=inRest&&b.restaurant==R[cur].name?0:1;return x-y});
  G.forEach(function(g){if(!g.done)n++;var mine=g.mine||g.people.some(function(q){return q.mine}),rid=Object.keys(R).filter(function(k){return R[k].name==g.restaurant})[0],rq=g.mode=='request',bt,cl='gj',dis='';
   if(g.done){h+='<div class="pc"><div class="t"><b>'+esc(g.name)+'</b><small>'+esc(g.restaurant)+' · '+esc(g.owner)+' · '+pplTxt(g.people.length)+'</small></div><span class="dn">اكتمل الطلب</span>'+(mine?'<button class="gj" data-view="'+g.id+'">عرض</button>':'')+'</div>';return}
   if(mine)bt='';else if(!rq||g.req=='approved')bt='انضمام';else if(g.req=='pending'){bt='قيد المراجعة';cl+=' w'}else if(g.req=='declined'){bt='مرفوض';cl+=' w';dis=' disabled'}else bt='انضمام';
   h+='<div class="pc"><div class="t"><b>'+esc(g.name)+'</b><small>'+esc(g.restaurant)+' · '+esc(g.owner)+' · '+pplTxt(g.people.length)+'</small></div>'+(rq&&!mine&&g.req!='approved'?LKS:'')+(mine?'<div class="bb"><button class="out" data-leave="'+g.id+'" data-r="'+(rid||'')+'" data-n="'+esc(g.name)+'" data-own="'+(g.mine?1:0)+'" data-nx="'+esc(((g.people.filter(function(q){return !q.mine})[0])||{}).name||'')+'">خروج</button><button class="gj" data-view="'+g.id+'">عرض</button></div>':'')+(!mine&&rid?'<button class="'+cl+'"'+dis+' data-gid="'+g.id+'" data-r="'+rid+'" data-o="'+esc(g.owner)+'" data-n="'+esc(g.name)+'" data-m="'+g.mode+'" data-q="'+(g.req||'')+'" data-mine="'+(mine?1:0)+'">'+bt+'</button>':'')+'</div>'});
  $('gl').innerHTML=h||'<div class="note">'+(MYG?'لا توجد لديك جروبات بعد.':'لا توجد جروبات عامة الآن.')+'</div>';
  var cnt=FULL.filter(function(g){return !g.done}).length;$('gc').textContent=cnt;$('gc').classList.toggle('hide',!cnt)}
function gopen(o){if(!o)MYG=0;$('gp').classList.toggle('show',o);$('ov').classList.toggle('show',o);if(o){drawGroups(window.__G||[]);loadGroups(true)}}
function loadGroups(show,quiet){
 var u=API+'?group=1&phone='+encodeURIComponent(phone()),got=!!window.__G;
 if(!got&&!quiet)try{var c=JSON.parse(ls('rest.grp')||'null');if(c&&c.t&&Array.isArray(c.g)){window.__G=c.g;PUB=c.g;drawGroups(c.g);got=true}}catch(e){}
 if(show&&!got)$('gl').innerHTML='<div class="sk"></div><div class="sk"></div>';
 var ctl=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},20000);
 return fetch(u,ctl?{signal:ctl.signal}:{}).then(function(r){return r.json()}).then(function(d){
  clearTimeout(tm);if(!d||!d.ok)throw 0;var G=(d.groups||[]).filter(function(g){return g.id}),j=JSON.stringify(G);ls('rest.grp',JSON.stringify({t:Date.now(),g:G}));PUB=G;
  if(j!==window.__gj||show){window.__gj=j;drawGroups(G);try{if(cur)gbox()}catch(e){}}}).catch(function(){clearTimeout(tm);if(show&&!window.__G)$('gl').innerHTML='<div class="note">تعذّر التحميل. أعد المحاولة بعد قليل.</div>'})}
$('gb').onclick=function(){if($('md').classList.contains('show')){$('md').classList.remove('show');GSI=null;gopen(false);go('home');return}MYG=0;gopen(true)};$('gx').onclick=function(){gopen(false)};
$('ov').addEventListener('click',function(){gopen(false)});
$('gl').addEventListener('click',function(e){
 if(e.target.closest('[data-start]')){startSheet();return}
 var lv=e.target.closest('[data-leave]');if(lv){gopen(false);lsheet({g:lv.dataset.leave,rid:lv.dataset.r,name:lv.dataset.n,own:lv.dataset.own=='1',nx:lv.dataset.nx});return}
 var vw=e.target.closest('[data-view]');if(vw){gopen(false);gsheet(vw.dataset.view);return}
 var b=e.target.closest('[data-gid]');if(!b||b.disabled)return;ident();
 gopen(false);go('rest',b.dataset.r);jsheet({id:b.dataset.gid,rid:b.dataset.r,owner:b.dataset.o,name:b.dataset.n,mode:b.dataset.m,req:b.dataset.q||null})});
loadGroups(false);
window.__gt=0;var gBusy=false;function gPoll(){if(document.hidden)return;if(cur&&editId&&!$('v-rest').classList.contains('hide'))loadOrders(false).then(reconcile);if(cur&&!$('v-rest').classList.contains('hide')){var p=pendingOf(cur);if(p&&p.g)gview(p.g).then(function(){gbox()})}if(gBusy)return;var op=$('gp').classList.contains('show');if(!op&&(++window.__gt%6)!=0)return;gBusy=true;loadGroups(false,true).then(function(){gBusy=false},function(){gBusy=false})}
setInterval(gPoll,5000);document.addEventListener('visibilitychange',function(){if(!document.hidden)gPoll()});

$('pnl').onclick=function(){$('mb').click();document.querySelectorAll('.mi').forEach(function(x){x.classList.remove('open')});$('mi2').classList.add('open');setTimeout(function(){var e=$('sgt');if(e){e.scrollIntoView({block:'center'});e.focus()}},350)};
$('sgb').onclick=function(){var s=$('sgs'),x=$('sgt').value.trim();if(!x){s.textContent='اكتب اقتراحك أولًا.';s.className='status show err';return}
 $('sgb').disabled=true;
 fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({a:'suggest',text:x,name:$('nm').value.trim(),phone:phone()})}).then(function(r){return r.json()}).then(function(d){
  if(!d||!d.ok)throw 0;$('sgt').value='';s.textContent='وصل اقتراحك، شكرًا لك.';s.className='status show'}).catch(function(){s.textContent='تعذّر الإرسال، جرّب مرة أخرى.';s.className='status show err'}).then(function(){$('sgb').disabled=false})};
function needReg(){return !(VN($('nm').value)&&VP(phone()))}
$('wgo').onclick=function(){var s=$('wst'),n=$('wn').value.trim(),p=normPhone($('wp').value);var bn=!VN(n),bp=!VP(p);s.className='status';ferr('wne',bn);ferr('wpe',bp);if(bn||bp)return;$('nm').value=n;$('ph').value=p;ident();$('wel').classList.remove('show');if(VP(phone()))loadOrders(false).then(function(){updTag();if(cur)refresh()})};
if(needReg())$('wel').classList.add('show');

(function(){
var TS=[
 {s:'',t:'أهلًا بك في «تطلب إيه»! الفكرة أننا نجمع كل من يطلبون من المطعم نفسه معًا، لنوفّر في رسوم التوصيل ولتجد من تطلب معه'},
 {s:'#rq',t:'ابحث هنا عن أي مطعم أو أكلة'},
 {s:'#rl',t:'اختر المطعم الذي تريد الطلب منه'},
 {s:'#bar',t:'أضف ما تحب، ويظهر الإجمالي هنا بالأسفل'},
 {s:'#gob',t:'عند الانتهاء اضغط «أرسل الطلب»'},
 {s:'#gb',t:'هنا ترى من يطلبون الآن'},
 {s:'#myo',t:'من «طلباتي» ترى طلباتك، ويمكنك تعديل طلبك أو إلغاؤه'}
];
var el=[],cd=null,cur=-1,onEnd=null;
function mk(c){var d=document.createElement('div');d.className=c;document.body.appendChild(d);el.push(d);return d}
function clear(){el.forEach(function(d){d.remove()});el=[];cd=null}
function showTourStep(i){
 cur=i;document.body.classList.add('tlk');var st=TS[i],cn=!st.s,t=cn?document.body:document.querySelector(st.s);if(!t)return next();if(st.s=='#rq')t=t.closest('.card')||t;
 var r=cn?{left:0,top:0,width:0,height:0}:t.getBoundingClientRect(),W=document.documentElement.clientWidth,H=innerHeight,p=6;if(r.height>H*0.5){r={left:r.left,top:r.top,width:r.width,height:Math.min(r.height,H*0.5)}}
 var x=Math.max(7,r.left-p),y=Math.max(7,r.top-p),w=Math.min(r.width+2*p,W-7-x),h=r.height+2*p;if(cn){x=W/2;y=H/2;w=0;h=0}
 if(!el.length){for(var k=0;k<4;k++)mk('tbk');mk('thl');cd=mk('tcd')}
 var b=el,ps=[[0,0,W,y],[0,y+h,W,H-y-h],[0,y,x,h],[x+w,y,W-x-w,h]];
 for(var k=0;k<4;k++){var s=b[k].style;s.left=ps[k][0]+'px';s.top=ps[k][1]+'px';s.width=Math.max(0,ps[k][2])+'px';s.height=Math.max(0,ps[k][3])+'px'}
 var hl=b[4].style;hl.display=cn?'none':'';hl.left=x+'px';hl.top=y+'px';hl.width=w+'px';hl.height=h+'px';
 var last=i==TS.length-1;
 cd.innerHTML='<i class="ta"></i><div class="tt">'+st.t+'</div><div class="tr"><button class="tn" id="tnx">'+(last?'حسنًا':'التالي')+'</button><span class="tp" dir="ltr">'+(i+1)+' / '+TS.length+'</span><button class="ts" id="tsk">تخطي</button></div>';
 var below=(y+h)<H-190;if(cn)below=true;cd.style.transform='';cd.style.top=below?(y+h+16)+'px':'auto';cd.style.bottom=below?'auto':(H-y+16)+'px';if(cn){cd.style.top='50%';cd.style.bottom='auto';cd.style.transform='translateY(-50%)'}
 var a=cd.querySelector('.ta');a.className='ta '+(below?'up':'dn');var cr=cd.getBoundingClientRect();
 var ax=Math.min(Math.max(x+w/2-cr.left-8,18),cr.width-34);a.style.left=ax+'px';if(cn)a.style.display='none';
 document.getElementById('tnx').onclick=next;document.getElementById('tsk').onclick=end;
}
function next(){if(cur+1>=TS.length)return end();if(window.TOURPRE)window.TOURPRE(cur+1);setTimeout(function(){showTourStep(cur+1)},60)}
function end(){clear();cur=-1;document.body.classList.remove('tlk');try{localStorage.setItem('rest.tour','1')}catch(e){}if(window.TOUR_END)window.TOUR_END()}
window.TOUR={start:function(i){if(window.TOURPRE)window.TOURPRE(i||0);setTimeout(function(){showTourStep(i||0)},60)},end:end};
})();


var TR=RESTS[0].id,pv=0;
window.TOURPRE=function(i){if(i==3||i==4){if(!pv){openRest(TR);pv=1}}else{if(pv||$('v-home').classList.contains('hide')){go('home');pv=0}}window.scrollTo(0,0)};
function tstart(i){if(OPEN)return;pv=0;TOUR.start(i||0)}
window.TOUR_END=function(){pv=0;go('home');setTimeout(function(){window.pushOpen&&pushOpen()},700)};
var dl3=document.createElement('div');dl3.className='mi';dl3.innerHTML='<div class="mh" id="dl3"><span class="ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg></span><span>شرح التطبيق</span></div>';
$('dl2').parentNode.parentNode.insertBefore(dl3,$('dl2').parentNode.nextSibling);
$('dl3').onclick=function(){dopen(false);if(OPEN){location.href='../?tour=1'}else{tstart(0)}};
function maybeTour(){if(OPEN||needReg()||$('wel').classList.contains('show'))return;if(/[?&]tour=1/.test(location.search)){history.replaceState(null,'',location.pathname);setTimeout(function(){tstart(0)},500);return}if(ls('rest.tour')===null&&!TOUR_ON){TOUR_ON=1;setTimeout(function(){tstart(0)},900)}}
var TOUR_ON=0;
try{new MutationObserver(function(){if(!$('wel').classList.contains('show'))maybeTour()}).observe($('wel'),{attributes:true,attributeFilter:['class']})}catch(e){}
maybeTour();


/* ---------- push ---------- */
var FBC={apiKey:'AIzaSyAtz1DfA0x9s_6yo7-8RPeJ6xQCHR-iphM',authDomain:'tatlob-eh.firebaseapp.com',projectId:'tatlob-eh',storageBucket:'tatlob-eh.firebasestorage.app',messagingSenderId:'709756570861',appId:'1:709756570861:web:8e2bc0d66c2191aa4690e4'},VAPID='BJfyqYsCrwsSyf_-xlw_5CGhfzpAQa_W_Oeh2BXo0v7SsO-mo7Sli_Z50koy_E0MxAcMmYznJWvcS2KEKihMuC0',PQ=0;
function pushOK(){return 'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window}
function ldjs(u){return new Promise(function(a,b){var s=document.createElement('script');s.src=u;s.onload=a;s.onerror=b;document.head.appendChild(s)})}
function pushReg(){
 if(!pushOK()||Notification.permission!='granted')return Promise.resolve();
 var p=phone();if(!VP(p))return Promise.resolve();
 return ldjs('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js').then(function(){return ldjs('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js')}).then(function(){
  if(!firebase.apps.length)firebase.initializeApp(FBC);
  return navigator.serviceWorker.register('/tatlob-eh/firebase-messaging-sw.js',{scope:'/tatlob-eh/'})
 }).then(function(reg){return navigator.serviceWorker.ready.then(function(){return firebase.messaging().getToken({vapidKey:VAPID,serviceWorkerRegistration:reg})})}).then(function(tk){
  if(!tk)return;var k='rest.pt.'+p;if(ls(k)==tk)return;
  return api('POST',{a:'ptok',phone:p,token:tk}).then(function(r){if(r&&r.ok)ls(k,tk)})
 }).catch(function(){});
}
function pushAsk(){
 if(!pushOK()||!PQ)return;PQ=0;
 if(Notification.permission!='default'||ls('rest.pq2'))return;
 $('pm').classList.add('show');
}
function pushRow(){try{$('pnr').style.display=(pushOK()&&Notification.permission=='default')?'flex':'none'}catch(e){}}
$('pnr').addEventListener('click',function(){$('pm').classList.add('show')});
pushRow();
$('pmn').addEventListener('click',function(){ls('rest.pq2','1');$('pm').classList.remove('show')});
$('pmy').addEventListener('click',function(){ls('rest.pq2','1');$('pm').classList.remove('show');try{Notification.requestPermission().then(function(r){pushRow();if(r=='granted')pushReg()})}catch(e){}});
try{new MutationObserver(function(){if(!$('md').classList.contains('show'))pushAsk()}).observe($('md'),{attributes:true,attributeFilter:['class']})}catch(e){}
function pushOpen(){try{if(!pushOK()||Notification.permission!='default'||ls('rest.pq2'))return;if(ls('rest.tour')===null||needReg())return;if($('wel').classList.contains('show')||$('md').classList.contains('show')||document.body.classList.contains('tlk'))return;$('pm').classList.add('show')}catch(e){}}
setTimeout(pushOpen,1800);
try{new MutationObserver(function(){if(!$('wel').classList.contains('show'))setTimeout(pushOpen,900)}).observe($('wel'),{attributes:true,attributeFilter:['class']})}catch(e){}
setTimeout(pushReg,2500);

