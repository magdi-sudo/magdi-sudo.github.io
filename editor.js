// نافذة تعديل محتوى الموقع. تُحمَّل عند الطلب فقط.
let on=false;
export function startEditor(A){
  if(on)return; on=true;
  const {$,$$,esc,tr,store,toast}=A, copy=x=>JSON.parse(JSON.stringify(x));
  let c=copy(A.get()), past=[], next=[], tab='img', sec=0, open=-1, timer=0, lastKey='', writing=Promise.resolve();

  const css=document.createElement('style');css.textContent=`
  :root{--dock:0px;--sheet:0px}
  @media(min-width:1000px){body.editing{--dock:420px}} @media(max-width:999px){body.editing{--sheet:54vh}}
  body.editing{padding-left:var(--dock);padding-bottom:var(--sheet)} body.editing .hero .txt{padding-inline-start:24px}
  body.editing [data-id],body.editing .extra,body.editing .pj,body.editing [data-img]{cursor:pointer}
  body.editing [data-id]:hover,body.editing .extra:hover,body.editing .pj:hover,body.editing [data-img]:hover{outline:2px dashed #5bb8ff;outline-offset:4px}
  body.editing .sel{outline:3px solid #5bb8ff!important;outline-offset:4px}
  body.editing [data-off]{opacity:.35;text-decoration:line-through}
  #ed{position:fixed;z-index:30;inset-block:0;left:0;width:420px;background:#fff;color:#10212e;color-scheme:light;display:flex;flex-direction:column;font:16px/1.6 Plex,Tahoma,sans-serif;border-right:1px solid #b8c5ce}
  @media(max-width:999px){#ed{inset-block:auto 0;inset-inline:0;width:auto;height:54vh;border:0;border-top:2px solid #10212e}}
  #ed *{letter-spacing:0} #ed header{background:none;color:inherit;padding:12px 18px;display:flex;align-items:center;gap:10px;border-bottom:1px solid #d5dee5}
  #ed header div{margin-inline-end:auto} #ed header b{font:600 1.1rem Alexandria,sans-serif;display:block} #ed small{color:#46596a;font-size:14px}
  #ed button{min-height:44px;padding:8px 14px;border:1px solid #9fb0bc;border-radius:6px;font-size:15px;font-weight:600;color:#10212e}
  #ed button:hover{background:#e6eef4} #ed button:disabled{opacity:.4;cursor:default} #ed button.pri{background:#10212e;color:#fff;border-color:#10212e}#ed button.pri:hover{background:#28465c}
  #ed button.red{color:#a61b1b;border-color:#d79a9a}
  #ed .tabs{display:flex;border-bottom:1px solid #d5dee5} #ed .tabs button{flex:1;border:0;border-radius:0;border-bottom:3px solid transparent;font-weight:400} #ed .tabs [aria-selected=true]{border-color:#0f6fb5;font-weight:600}
  #ed .body{flex:1;overflow:auto;padding:16px 18px 30px;overscroll-behavior:contain}
  #ed label{display:block;font-weight:400;font-size:14px;color:#46596a} #ed input,#ed textarea,#ed select{font-size:16px;padding:9px 11px;border:1px solid #8a9aa7;border-radius:6px;color:#10212e;margin-bottom:8px;line-height:1.6} #ed textarea{min-height:0;field-sizing:content;resize:vertical}
  #ed :focus-visible{outline:3px solid #5bb8ff;outline-offset:1px}
  #ed .it{padding:14px 0;border-bottom:1px solid #d5dee5} #ed .it.off{opacity:.55} #ed .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center} #ed .row button{min-height:40px;padding:6px 11px;font-size:14px;font-weight:400}
  #ed .it h4{font:600 1rem/1.5 Alexandria,sans-serif;margin-bottom:8px}
  #ed .bar{display:flex;gap:6px;padding:10px 14px;border-top:1px solid #d5dee5} #ed .bar .pri{flex:1}
  #ed .sw{display:flex;gap:10px;margin:8px 0 24px} #ed .sw button{width:44px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #8a9aa7} #ed .sw [aria-pressed=true]{box-shadow:0 0 0 3px #10212e}
  #ed .th{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px} #ed .th figure{position:relative;margin:0} #ed .th img{width:116px;height:87px;object-fit:cover;border-radius:4px} #ed .up{display:inline-flex;align-items:center;min-height:44px;padding:8px 16px;background:#17232e;color:#fff;border-radius:6px;font-size:15px;font-weight:600;cursor:pointer} #ed .up:focus-within{outline:3px solid #5bb8ff} #ed .up input{position:absolute;opacity:0;width:1px;height:1px;padding:0;margin:0}
  #ed .hint{color:#46596a;margin-bottom:12px}`;
  document.head.append(css);
  const ed=document.createElement('aside');ed.id='ed';ed.dir='rtl';ed.lang='ar';ed.setAttribute('aria-label','نافذة تعديل الموقع');
  ed.innerHTML=`<header><div><b>تعديل الموقع</b><small id="ed-st" role="status"></small></div><button type="button" id="ed-x">إغلاق</button></header>
  <div class="tabs" role="tablist"><button type="button" role="tab" data-t="img">الصور</button><button type="button" role="tab" data-t="text">النصوص</button><button type="button" role="tab" data-t="proj">المشاريع</button><button type="button" role="tab" data-t="set">التواصل</button></div>
  <div class="body"></div>
  <div class="bar"><button type="button" id="ed-u">تراجع</button><button type="button" id="ed-r">إعادة</button><button type="button" id="ed-l"></button><button type="button" class="pri" id="ed-d">تنزيل ملف النشر</button></div>`;
  document.body.append(ed);const B=ed.querySelector('.body'),E=q=>ed.querySelector(q);

  /* ---- الحفظ ---- */
  const st=m=>E('#ed-st').textContent=m, where=()=>store.kind==='db'?'كل التعديلات محفوظة':'محفوظ على هذا المتصفح فقط';
  const save=()=>{clearTimeout(timer);st('جارٍ الحفظ…');timer=setTimeout(flush,600)};
  const flush=()=>{clearTimeout(timer);timer=0;const x=copy(c);writing=writing.then(async()=>{try{if(store.kind==='db')await store.doc.set(x);else localStorage.setItem(A.DRAFT,JSON.stringify(x));if(!timer)st(where())}catch{st('لم يتم الحفظ. أبقِ النافذة مفتوحة وعدّل مرة أخرى للمحاولة.')}});return writing};
  addEventListener('pagehide',()=>timer&&flush());
  const change=(key,fn)=>{if(key!==lastKey||!key){past.push(copy(c));if(past.length>80)past.shift()}lastKey=key;next=[];fn(c);A.set(c);mark();btns();save()};
  const btns=()=>{E('#ed-u').disabled=!past.length;E('#ed-r').disabled=!next.length;E('#ed-l').textContent=A.isAr()?'EN':'ع';E('#ed-l').setAttribute('aria-label',A.isAr()?'عرض النسخة الإنجليزية':'عرض النسخة العربية')};
  const jump=(from,to)=>{if(!from.length)return;to.push(copy(c));c=from.pop();lastKey='';A.set(c);draw();save()};

  /* ---- الأقسام ---- */
  const secs=[['القائمة العلوية',$('#nav')],['المقدمة',$('.txt')],['الأرقام الرئيسية',$('dl')],...$$('main section').map(x=>[null,x]),['أسفل الصفحة',$('footer')]].map(([n,el])=>{const T=tr.filter(t=>el.contains(t.e));return{el,T,name:()=>n||A.text(T[0]).ar}}).filter(x=>x.T.length);
  secs.forEach(s=>s.T=s.T.filter(t=>!(s.el.id==='projects'&&!t.e.closest('h2'))));
  let sel=null;
  const mark=()=>{$$('.sel').forEach(e=>e.classList.remove('sel'));if(!sel)return;const e=sel.x?document.querySelector(`[data-x="${sel.x}"]`):tr.find(t=>t.id===sel.id)?.e;e?.classList.add('sel')};
  const go=el=>el.scrollIntoView({block:el.offsetHeight>innerHeight*1.5?'start':'center',behavior:'smooth'});
  const pair=(k,x)=>`<label>عربي<textarea rows="1" dir="auto" data-f="ar" data-k="${k}">${esc(x.ar)}</textarea></label><label>English<textarea rows="1" dir="ltr" data-f="en" data-k="${k}">${esc(x.en)}</textarea></label>`;

  const F=[['arTitle','اسم المشروع'],['enTitle','Project name'],['arPlace','الموقع'],['enPlace','Location'],['arMeta','نطاق العمل'],['enMeta','Scope'],['arDesc','الوصف'],['enDesc','Description'],['arBullets','المهام، كل مهمة في سطر'],['enBullets','Tasks, one per line']];
  const COL=[['#143a5e','كحلي'],['#0b5563','بترولي'],['#1f4d3a','أخضر داكن'],['#6b1f2e','عنابي'],['#2f3a44','رمادي داكن']];
  const CF=[['p1','الجوال المباشر'],['m1','البريد المباشر'],['li','رابط LinkedIn'],['p2','جوال الشركة'],['m2','بريد الشركة']];
  const draw=()=>{
    ed.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
    if(tab==='img'){const im=c.images||{},up=(k,n,m)=>`<label class="up">${n}<input type="file" accept="image/jpeg,image/png,image/webp" data-up="${k}"${m?' multiple':''}></label>`,
      one=(k,h,n)=>`<div class="it"><h4>${h}</h4><p class="hint">${n}</p>${im[k]?`<div class="th"><figure><img src="${esc(A.imgUrl(im[k]))}" alt=""></figure></div>`:''}<div class="row">${up(k,im[k]?'تغيير الصورة':'رفع صورة')}${im[k]?`<button type="button" class="red" data-a="idel" data-k="${k}">إزالة</button>`:''}</div></div>`;
      B.innerHTML=(store.assets?'':'<p class="hint"><b>رفع الصور متاح من المعاينة داخل Claude فقط.</b></p>')+one('portrait','صورتك الشخصية','صورة رسمية بالطول، تظهر بجوار اسمك.')+one('cover','صورة الواجهة','صورة عرضية من موقع أو مشروع، بدل الرسم التوضيحي.')
      +'<h4 style="margin-top:22px">صور المشاريع</h4><p class="hint">حتى 4 صور لكل مشروع. تأكد من موافقة المالك أو الشركة على النشر.</p>'
      +A.projects().map((p,i)=>{const P=p.photos||[];return`<div class="it"><h4>${esc(p.arTitle||p.enTitle)}</h4>${P.length?`<div class="th">${P.map((v,n)=>`<figure><img src="${esc(A.imgUrl(v))}" alt=""><button type="button" class="red" data-a="phdel" data-i="${i}" data-k="${n}" style="display:block;width:100%;margin-top:4px">إزالة</button></figure>`).join('')}</div>`:''}${P.length<4?`<div class="row">${up('p'+i,'إضافة صور',1)}</div>`:''}</div>`}).join('')}
    if(tab==='text'){const s=secs[sec],u=s.el.querySelector('[data-list]');
      B.innerHTML=`<p class="hint">اضغط على أي نص في الصفحة، أو اختر القسم من هنا.</p><label>القسم<select id="ed-s">${secs.map((x,i)=>`<option value="${i}"${i===sec?' selected':''}>${esc(x.name())}</option>`).join('')}</select></label>`
      +s.T.map(t=>{const h=c.hidden?.[t.id],m=c.texts?.[t.id];return`<div class="it${h?' off':''}" data-it="${t.id}">${pair(t.id,A.text(t))}<div class="row"><button type="button" data-a="hide" data-k="${t.id}">${h?'إظهار':'إخفاء'}</button>${m?`<button type="button" data-a="orig" data-k="${t.id}">استرجاع النص الأصلي</button>`:''}</div></div>`}).join('')
      +(u?(c.extra?.[u.dataset.list]||[]).map(x=>`<div class="it" data-it="${x.id}">${pair('x:'+x.id,x)}<div class="row"><button type="button" class="red" data-a="xdel" data-k="${x.id}">حذف البند</button></div></div>`).join('')+`<p class="row" style="margin-top:14px"><button type="button" data-a="xadd">إضافة بند</button></p>`:'')}
    if(tab==='proj'){const P=A.projects();
      B.innerHTML=`<p class="row" style="margin-bottom:6px"><button type="button" class="pri" data-a="padd">إضافة مشروع</button></p>`+P.map((p,i)=>`<div class="it${p.hidden?' off':''}"><h4>${esc(p.arTitle)||'مشروع بدون اسم'}</h4>`
      +(i===open?F.map(([k,n])=>`<label>${n}<textarea rows="1" dir="${k[0]==='a'?'auto':'ltr'}" data-p="${i}" data-pk="${k}">${esc(Array.isArray(p[k])?p[k].join('\n'):p[k])}</textarea></label>`).join('')+`<label>التصنيف<select data-p="${i}" data-pk="region">${Object.entries(A.regions).slice(1).map(([k,v])=>`<option value="${k}"${k===p.region?' selected':''}>${v[0]}</option>`).join('')}</select></label>`:'')
      +`<div class="row"><button type="button" data-a="popen" data-i="${i}">${i===open?'تم':'تعديل'}</button><button type="button" data-a="phide" data-i="${i}">${p.hidden?'إظهار':'إخفاء'}</button><button type="button" data-a="pup" data-i="${i}"${i?'':' disabled'}>لأعلى</button><button type="button" data-a="pdown" data-i="${i}"${i<P.length-1?'':' disabled'}>لأسفل</button><button type="button" class="red" data-a="pdel" data-i="${i}">حذف</button></div></div>`).join('')}
    if(tab==='set'){const k=A.contact();
      B.innerHTML=`<h4>اللون الرئيسي</h4><div class="sw">${COL.map(([h,n])=>`<button type="button" data-a="col" data-k="${h}" style="background:${h}" aria-label="${n}" title="${n}" aria-pressed="${(c.accent||COL[0][0])===h}"></button>`).join('')}</div><h4>بيانات التواصل</h4>${CF.map(([f,n])=>`<label>${n}<input dir="ltr" data-cf="${f}" value="${esc(k[f])}"></label>`).join('')}<p class="hint">أزرار الواتساب والاتصال تتغير تلقائياً مع الرقم.</p><p class="row"><button type="button" class="red" data-a="wipe">حذف كل التعديلات</button></p>`}
    mark();btns()};

  /* ---- الأحداث ---- */
  const own=x=>x.projects||(x.projects=copy(A.projects()));
  B.addEventListener('input',e=>{const t=e.target,d=t.dataset,v=t.value;
    if(d.f)change('t'+d.k+d.f,x=>{if(d.k.startsWith('x:')){for(const l of Object.values(x.extra||{}))for(const q of l)if(q.id===d.k.slice(2))q[d.f]=v}else{x.texts??={};x.texts[d.k]={...A.text(tr.find(q=>q.id===d.k)),[d.f]:v}}});
    if(d.pk)change('p'+d.p+d.pk,x=>{own(x)[d.p][d.pk]=d.pk.endsWith('Bullets')?v.split('\n').map(y=>y.trim()).filter(Boolean):v});
    if(d.cf)change('c'+d.cf,x=>{x.contact={...x.contact,[d.cf]:v.trim()}})});
  // تصغير الصورة قبل الرفع ثم حفظ معرّفها
  const shrink=async f=>{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2000/Math.max(b.width,b.height)),v=document.createElement('canvas');v.width=Math.round(b.width*k);v.height=Math.round(b.height*k);const g=v.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,v.width,v.height);g.drawImage(b,0,0,v.width,v.height);return new Promise(r=>v.toBlob(r,'image/jpeg',.86))};
  B.addEventListener('change',async e=>{const k=e.target.dataset.up;if(!k)return;const fs=[...e.target.files];if(!fs.length)return;
    if(!store.assets){toast('افتح المعاينة داخل Claude لرفع الصور');return}
    const pi=/^p\d+$/.test(k)?+k.slice(1):-1,pid=pi>=0?A.projects()[pi].id:null,room=pi>=0?4-(A.projects()[pi].photos||[]).length:1;let n=0;
    for(const f of fs.slice(0,room)){st(`جارٍ رفع الصورة ${n+1} من ${Math.min(fs.length,room)}…`);
      try{const r=await store.assets.upload(await shrink(f),{type:'image/jpeg'});lastKey='';
        change('',x=>{if(pid){const p=own(x).find(q=>q.id===pid);if(p)p.photos=[...(p.photos||[]),r.id].slice(0,4)}else x.images={...x.images,[k]:r.id}});n++}
      catch(z){toast(z?.code==='too_large'?'الصورة كبيرة جداً':z?.code==='quota_or_state'?'مساحة الصور امتلأت':'لم تُرفع الصورة. جرّب صورة JPG أو PNG.')}}
    if(!n)st(where());const top=B.scrollTop;draw();B.scrollTop=top;if(fs.length>room)toast('الحد الأقصى 4 صور لكل مشروع')});
  B.addEventListener('focusin',e=>{const it=e.target.closest('[data-it]');if(!it)return;const id=it.dataset.it;sel=tr.some(t=>t.id===id)?{id}:{x:id};mark()});
  B.addEventListener('change',e=>{if(e.target.id==='ed-s'){sec=+e.target.value;sel=null;draw();B.scrollTop=0;go(secs[sec].el)}});
  let armed=0;
  B.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,k}=b.dataset,i=+b.dataset.i;lastKey='';
    if(a==='wipe'&&Date.now()-armed>5000){armed=Date.now();b.textContent='اضغط مرة أخرى لتأكيد الحذف';return}
    if(a==='popen'){open=open===i?-1:i;draw();return}
    const top=B.scrollTop;let nid;
    change('',x=>{
      if(a==='hide'){x.hidden??={};x.hidden[k]?delete x.hidden[k]:x.hidden[k]=true}
      if(a==='orig')delete x.texts[k];
      if(a==='xadd'){const l=secs[sec].el.querySelector('[data-list]').dataset.list;x.extra??={};(x.extra[l]??=[]).push({id:nid='x'+Date.now(),ar:'بند جديد',en:'New item'})}
      if(a==='xdel')for(const l in x.extra)x.extra[l]=x.extra[l].filter(q=>q.id!==k);
      if(a==='idel')delete x.images[k];
      if(a==='phdel')own(x)[i].photos.splice(+k,1);
      if(a==='col')x.accent=k;
      if(a==='wipe')for(const q in x)delete x[q];
      if(a[0]==='p'&&a!=='phdel'){const P=own(x);
        if(a==='padd'){P.unshift({id:'p'+Date.now(),region:'riyadh',arTitle:'مشروع جديد',enTitle:'New project',arPlace:'الرياض',enPlace:'Riyadh',arMeta:'',enMeta:'',arDesc:'',enDesc:'',arBullets:[],enBullets:[]});open=0}
        if(a==='phide')P[i].hidden=!P[i].hidden;
        if(a==='pup'||a==='pdown'){const j=i+(a==='pup'?-1:1);[P[i],P[j]]=[P[j],P[i]];open=-1}
        if(a==='pdel'){P.splice(i,1);open=-1;toast('حُذف المشروع. يمكنك الضغط على تراجع.')}}});
    if(nid)sel={x:nid};draw();B.scrollTop=top;if(nid)B.querySelector(`[data-it="${nid}"] textarea`).select()});
  E('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;sel=null;draw();B.scrollTop=0;if(tab==='img')go($('#top'));if(tab==='proj')go($('#projects'));if(tab==='set')go($('#contact'))};
  E('#ed-u').onclick=()=>jump(past,next);E('#ed-r').onclick=()=>jump(next,past);
  E('#ed-l').onclick=()=>{A.setLang(!A.isAr());mark();btns()};
  E('#ed-d').onclick=async()=>{const s=JSON.stringify(c,null,2);
    try{if(window.claude?.use){const d=await claude.use('downloads');if(!d)throw 0;await d.save({filename:'content.json',data:s})}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download='content.json';a.click()}
      toast(c.images||A.projects().some(p=>p.photos?.length)?'الملف لا يشمل الصور. اطلب من Claude تجهيز نسخة النشر.':'ارفع content.json على GitHub مكان الملف الموجود')}catch{toast('لم يتم تنزيل الملف')}};
  // الضغط على نص داخل الصفحة يفتح خانته
  const pick=e=>{if(ed.contains(e.target)||e.target.closest('#lang,#toast'))return;
    if(e.target.closest('[data-img],.ph img')){e.preventDefault();tab='img';draw();const q=e.target.closest('.pj');B.querySelector(q?`[data-up="p${q.dataset.p}"]`:`[data-up="${e.target.dataset.img}"]`)?.closest('.it').scrollIntoView();return}
    const pr=e.target.closest('#list [data-p]');if(pr){e.preventDefault();e.stopPropagation();tab='proj';open=+pr.dataset.p;draw();B.querySelector(`[data-p="${open}"]`)?.focus();return}
    const cd=e.target.closest('[data-c^="t:"]');if(cd){tab='set';draw();B.querySelector(`[data-cf="${cd.dataset.c.slice(2)}"]`).focus();return}
    const x=e.target.closest('[data-id],[data-x]');if(!x)return;
    if(!x.closest('#nav'))e.preventDefault();e.stopPropagation();
    const i=secs.findIndex(s=>s.el.contains(x));if(i<0)return;tab='text';sec=i;sel=x.dataset.x?{x:x.dataset.x}:{id:x.dataset.id};draw();
    const f=B.querySelector(`[data-it="${sel.x||sel.id}"] textarea[data-f=${A.isAr()?'ar':'en'}]`);f?.scrollIntoView({block:'center'});f?.focus({preventScroll:true})};
  document.addEventListener('click',pick,true);
  E('#ed-x').onclick=async()=>{if(timer)flush();await writing;document.removeEventListener('click',pick,true);document.body.classList.remove('editing');$$('.sel').forEach(e=>e.classList.remove('sel'));ed.remove();css.remove();on=false;$('#edit').hidden=false};
  document.body.classList.add('editing');st(where());draw();
}
