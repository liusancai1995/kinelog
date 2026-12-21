// ================= Kine-Log v6 · 应用逻辑 =================
'use strict';
var $ = function(id){ return document.getElementById(id); };
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function sRead(k, d){ try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }
function sWrite(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
function toast(t){ var el=$('toast'); el.textContent=t; el.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(function(){ el.classList.remove('on'); }, 1600); }

// ================= 分类体系 =================
var GEAR = [['none','徒手'],['dumbbell','哑铃·壶铃'],['barbell','杠铃·史密斯'],['machine','固定器械'],['cable','绳索'],['rack','凳·架·TRX'],['small','小工具'],['cardio','有氧器械']];
var GEAR_ZH = {}; GEAR.forEach(function(g){ GEAR_ZH[g[0]] = g[1]; });
var PATTERNS = ['推·水平','推·垂直','拉·水平','拉·垂直','蹲','髋铰链','单腿·弓步','孤立·上肢','孤立·下肢','核心','有氧','热身·拉伸','呼吸'];
var REGIONS = ['上肢','下肢','核心','全身'];
var BODIES = ['胸','背','肩臂','下肢','核心','全身'];
var LEVELS = ['入门','进阶'];
var TYPES = ['力量','有氧','热身·拉伸','呼吸'];
var SRCS = [['photo','早大健身房'],['addon','中高端馆常见'],['rehab','热身/自由重量'],['home','沐上居家课程']];
var MUS = ['chest','front-delt','rear-delt','traps','lats','lowerback','biceps','triceps','serratus','core','glutes','quads','hams','hip','calves'];
var MSHORT = {chest:'胸大肌','front-delt':'三角肌前中束','rear-delt':'三角肌后束',traps:'斜方·菱形',lats:'背阔肌',lowerback:'竖脊肌',biceps:'肱二头',triceps:'肱三头',serratus:'前锯肌',core:'腹肌群',glutes:'臀肌',quads:'股四头',hams:'腘绳肌',hip:'髂腰·内收',calves:'小腿'};
var EQUIP2GEAR = {'固定插片器械':'machine','挂片器械':'machine','龙门架绳索':'cable','杠铃/史密斯':'barbell','哑铃/壶铃':'dumbbell','有氧器械':'cardio','自重/功能性':'none'};
var GEAR2EQUIP = {none:'自重/功能性',dumbbell:'哑铃/壶铃',barbell:'杠铃/史密斯',machine:'固定插片器械',cable:'龙门架绳索',rack:'自重/功能性',small:'自重/功能性',cardio:'有氧器械'};
var BODY_EMOJI = {'胸':'胸','背':'背','肩臂':'肩臂','下肢':'腿','核心':'核心','全身':'全身'};

function regionOf(b){ return (b==='胸'||b==='背'||b==='肩臂') ? '上肢' : (REGIONS.indexOf(b)>=0 ? b : '全身'); }
function typeOf(e){ return e.pat==='有氧' ? '有氧' : (e.pat==='热身·拉伸' ? '热身·拉伸' : (e.pat==='呼吸' ? '呼吸' : '力量')); }
function needsGear(e){ return e.gear !== 'none'; }
var tagOv = sRead('kinelog_tag_overrides', {}) || {};
function applyTags(e){
  var t = TAGS[e.id], o = tagOv[e.id] || {};
  e.gear = o.gear || e.gear || (t ? t[0] : (EQUIP2GEAR[e.equip] || 'none'));
  e.pat = o.pat || e.pat || (t ? t[1] : (e.load==='cardio' ? '有氧' : (e.body==='下肢' ? '孤立·下肢' : (e.body==='核心' ? '核心' : '孤立·上肢'))));
  e.lvl = o.lvl || e.lvl || (t ? t[2] : '入门');
  if (o.body) e.body = o.body;
  if (BODIES.indexOf(e.body) < 0) e.body = '全身';
  e.region = regionOf(e.body); e.type = typeOf(e);
  return e;
}

// ================= 解剖图 & 示范图 =================
function anatSVG(view, p, s, pick, sel){
  var v = view==='back' ? 'back' : 'front', g = '';
  if (pick) MUS.forEach(function(k){ var a=ANAT[k]; if (a && a.v===v) g += '<g class="mz'+(sel&&sel.indexOf(k)>=0?' on':'')+'" onclick="toggleMus(\''+k+'\')"><title>'+MSHORT[k]+'</title>'+a.s+'</g>'; });
  else {
    (s||[]).forEach(function(k){ var a=ANAT[k]; if (a && a.v===v && (p||[]).indexOf(k)<0) g += '<g class="mp2">'+a.s+'</g>'; });
    (p||[]).forEach(function(k){ var a=ANAT[k]; if (a && a.v===v) g += '<g class="mp1">'+a.s+'</g>'; });
  }
  return '<div class="anat"><img src="assets/anatomy/'+v+'.webp" alt="" loading="lazy"><svg viewBox="0 0 200 369">'+g+'</svg></div>';
}
function vidLinks(ex){
  var zh = String(ex.name).split(/[（(&/]/)[0].trim(), en = String(ex.en||'').split(/[(&/]/)[0].trim();
  return '<div class="vids"><a class="btn" target="_blank" rel="noopener" href="https://search.bilibili.com/all?keyword='+encodeURIComponent(zh+' 动作教学')+'">▶ B站搜视频</a>'+(en?'<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query='+encodeURIComponent(en+' exercise how to')+'">▶ YouTube</a>':'')+'</div>';
}
function demoHTML(ex, cls){
  var d = DEMO[ex.id];
  if (!d) return '<div class="nodemo"><span style="font-size:1.6rem">🎞️</span><b>这个动作还没有示范插图</b><span>可以先看下方肌肉图和步骤，或点下面的按钮看视频示范</span></div>';
  var b = 'assets/demo/'+d[0];
  return '<div class="demo '+(cls||'')+'"><img class="f1" src="'+b+'-1.webp" alt="起始姿态"><img class="f2" src="'+b+'-2.webp" alt="发力姿态"><span class="ph ph1">① 起始</span><span class="ph ph2">② 发力</span></div>';
}
function primaryView(ex){ var p=(ex.primary||['core'])[0]; return ANAT[p] ? ANAT[p].v : 'front'; }
var thumbMode = sRead('kinelog_thumb', 'demo');
function thumbHTML(ex){
  var d = DEMO[ex.id];
  if (thumbMode==='demo' && d) return '<div class="thumb"><img src="assets/demo/'+d[0]+'-1.webp" alt="" loading="lazy"></div>';
  return '<div class="thumb">'+anatSVG(primaryView(ex), ex.primary, ex.secondary)+'</div>';
}

// ================= 日期 =================
function pad2(n){ return (n<10?'0':'')+n; }
function todayStr(){ var d=new Date(); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }
function curDate(){ return $('workoutDate').value || todayStr(); }
function dateLabel(s){ var p=s.split('-'), d=new Date(+p[0],+p[1]-1,+p[2]); return (+p[1])+'月'+(+p[2])+'日 周'+'日一二三四五六'[d.getDay()]; }
function pickDate(){ var i=$('workoutDate'); i.max=todayStr(); try { if (i.showPicker) { i.showPicker(); return; } } catch(e){} i.style.pointerEvents='auto'; i.focus(); i.click(); }
function onDateChange(){ var i=$('workoutDate'); if (!i.value || i.value>todayStr()) i.value=todayStr(); renderAll(); if (i.value!==todayStr()) toast('正在补记 '+dateLabel(i.value)); }

// ================= 数据加载 =================
var BASE_LEGACY = ['kinelog_weights','kinelog_logs','kinelog_exercises','kinelog_checked','kinelog_goals','kinelog_view_mode_v4'].some(function(k){ try { return localStorage.getItem(k)!==null; } catch(e){ return false; } });
function parseNote(r){
  var m = /骨骼肌\s*([\d.]+)/.exec(r.note||''); if (m && !r.smm) r.smm = +m[1];
  m = /体脂\s*([\d.]+)\s*%/.exec(r.note||''); if (m && !r.fat) r.fat = +m[1];
  return r;
}
function mergeEx(){
  var sv = sRead('kinelog_exercises', null), wm = {}, cu = [];
  if (Array.isArray(sv)) sv.forEach(function(it){
    if (!it || !it.id) return;
    if (String(it.id).indexOf('custom_')===0) {
      it.brand = it.brand||'自定义'; it.en = it.en||''; it.jp = it.jp||''; it.photo = it.photo||''; it.src = it.src||'rehab'; it.load = it.load||'weighted';
      it.tip = it.tip||''; it.setup = it.setup||''; it.steps = it.steps||''; it.reps = it.reps||'12次×3组';
      it.primary = Array.isArray(it.primary)&&it.primary.length ? it.primary : ['core']; it.secondary = Array.isArray(it.secondary) ? it.secondary : [];
      cu.push(it);
    } else wm[it.id] = it.weight;
  });
  return cu.concat(DEFS.map(function(d){ var o=Object.assign({}, d); if (typeof wm[d.id]==='number') o.weight = wm[d.id]; return o; })).map(applyTags);
}
var exercises = mergeEx();
var EXM = {}; function reindex(){ EXM = {}; exercises.forEach(function(e){ EXM[e.id] = e; }); } reindex();
function exOf(id){ return EXM[id]; }
var profile = sRead('kinelog_profile', null);
var weights = sRead('kinelog_weights', null);
if (!Array.isArray(weights)) { weights = BASE_LEGACY ? INIT_W.map(function(r){ return parseNote(Object.assign({}, r)); }) : []; if (BASE_LEGACY) sWrite('kinelog_weights', weights); }
var logs = sRead('kinelog_logs', []); if (!Array.isArray(logs)) logs = [];
var goals = sRead('kinelog_goals', null); if (!goals && BASE_LEGACY) goals = {start:107, target:82};
var sets = sRead('kinelog_sets', {}) || {};
var plans = sRead('kinelog_plans', null);
if (!Array.isArray(plans)) {
  plans = [
    {id:'A', name:'A日 · 下肢与核心', items:DEFS.filter(function(d){return d.plan==='A';}).map(function(d){return d.id;})},
    {id:'B', name:'B日 · 上肢推拉', items:DEFS.filter(function(d){return d.plan==='B';}).map(function(d){return d.id;})}
  ];
  sWrite('kinelog_plans', plans);
}
var curPlan = sRead('kinelog_cur_plan', plans[0] && plans[0].id);
var F = (function(){
  var d = {need:'all', region:[], gear:[], mus:[], incSec:false, pat:[], lvl:[], type:[], src:[], group:'region'};
  var s = sRead('kinelog_filters_v5', null); if (s && typeof s==='object') Object.keys(d).forEach(function(k){ if (s[k]!==undefined) d[k]=s[k]; });
  return d;
})();
function saveF(){ sWrite('kinelog_filters_v5', F); }

// ================= 导航 =================
var curPage = 'today';
function go(p){
  curPage = p;
  document.querySelectorAll('.page').forEach(function(s){ s.classList.toggle('on', s.id==='pg-'+p); });
  document.querySelectorAll('.nav button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-pg')===p); });
  if (p!=='lib' && addTarget) { addTarget = null; }
  renderPage(p); window.scrollTo(0,0);
}
function renderPage(p){
  if (p==='today') renderToday();
  else if (p==='train') renderTrain();
  else if (p==='lib') { renderLibTop(); renderLibrary(); }
  else if (p==='me') renderMe();
}
function renderAll(){ renderPage(curPage); }
var openStack = [];
function openSheet(id){
  if (id==='filterSheet') renderFilters();
  $('sheetBg').classList.add('on'); $(id).classList.add('on'); if (openStack.indexOf(id)<0) openStack.push(id);
  document.body.style.overflow = 'hidden';
}
function closeSheet(id){
  $(id).classList.remove('on'); openStack = openStack.filter(function(x){ return x!==id; });
  if (!openStack.length) { $('sheetBg').classList.remove('on'); document.body.style.overflow = ''; }
  if (id==='filterSheet' && curPage==='lib') { renderLibTop(); renderLibrary(); }
}
function closeSheets(){
  if (!openStack.length) return;
  var top = openStack[openStack.length-1];
  if (top==='profSheet' && !profile) return;
  closeSheet(top);
  if (top==='exSheet') renderAll();
}

// ================= 今天 =================
function bodySorted(){ return weights.slice().sort(function(a,b){ return a.date.localeCompare(b.date); }); }
function bodyOn(d){ return weights.find(function(w){ return w.date===d; }) || null; }
function latestBody(){ var s=bodySorted(); return s.length ? s[s.length-1] : null; }
function latestWith(k){ var s=bodySorted(); for (var i=s.length-1;i>=0;i--) if (s[i][k]) return s[i]; return null; }
function prevBody(d){ var s=bodySorted().filter(function(r){ return r.date<d && r.weight; }); return s.length ? s[s.length-1] : null; }
function renderToday(){
  var d = curDate(), t = todayStr(), h = new Date().getHours();
  $('dateLbl').textContent = (d===t ? '今天 · ' : '补记 · ') + dateLabel(d);
  $('dateBtn').classList.toggle('back', d!==t);
  var hi = h<5 ? '夜深了' : h<11 ? '早上好' : h<14 ? '中午好' : h<18 ? '下午好' : '晚上好';
  $('hello').textContent = hi + (profile && profile.name ? '，'+profile.name : '');
  var r = bodyOn(d), last = latestBody();
  $('wInput').value = r && r.weight ? r.weight : '';
  $('wInput').placeholder = last ? String(last.weight) : '—';
  var pv = prevBody(d), dl = $('wDelta');
  if (r && r.weight && pv) { var df = +(r.weight - pv.weight).toFixed(1); dl.textContent = (df>0?'+':'')+df+' kg（比 '+pv.date.slice(5)+'）'; dl.className = 'delta '+(df<=0?'down':'up'); }
  else if (goals && goals.target && last) { dl.textContent = '距目标 '+(last.weight-goals.target).toFixed(1)+' kg'; dl.className = 'delta'; }
  else { dl.textContent = ''; }
  drawSpark();
  var ds = sets[d] || [], ids = [];
  ds.forEach(function(s){ if (ids.indexOf(s.i)<0) ids.push(s.i); });
  $('stKcal').textContent = Math.round(dayKcal(d)); $('stSets').textContent = ds.length; $('stEx').textContent = ids.length;
  $('todayCount').textContent = ids.length ? ids.length+' 个动作' : '';
  if (!ids.length) {
    $('todayList').innerHTML = '<div class="card empty">还没有记录。<br>去「训练」按计划练，或在「动作库」找动作，点开后「记一组」即可。<div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="btn pri" onclick="go(\'train\')">打开训练计划</button><button class="btn" onclick="go(\'lib\')">浏览动作库</button></div></div>';
  } else {
    $('todayList').innerHTML = '<div class="list">'+ids.map(function(id){
      var e = exOf(id); if (!e) return ''; var l = setsOf(id, d), c = l.reduce(function(a,s){return a+s.c;},0);
      return '<div class="li" onclick="openEx(\''+id+'\')">'+thumbHTML(e)+'<div class="t"><div class="n">'+esc(e.name)+'</div><div class="s">'+l.map(setShort(e)).join(' · ')+'</div></div><div class="r"><span style="color:var(--kcal)">'+Math.round(c)+' kcal</span><span class="chev">›</span></div></div>';
    }).join('')+'</div>';
  }
  var ex2 = typeof extOn==='function' ? extOn(d) : [];
  if (ex2.length) $('todayList').innerHTML += '<div class="ghead">来自 Apple 健康<span>'+ex2.length+' 次</span></div><div class="list">'+ex2.map(function(w){ return '<div class="li" style="cursor:default"><div class="thumb" style="font-size:1.5rem">⌚</div><div class="t"><div class="n">'+wkName(w.type)+'</div><div class="s">'+(w.time||'')+' · '+wkLine(w)+'</div></div></div>'; }).join('')+'</div>';
  $('finishBtn').style.display = ds.length ? 'block' : 'none';
}
function setShort(e){ return function(s){ return isTimed(e) ? s.m+'分' : ((s.k?s.k+'×':'')+s.r); }; }
function drawSpark(){
  var cv = $('spark'), pts = bodySorted().filter(function(r){ return r.weight; }).slice(-30);
  var W = cv.clientWidth || 300, H = cv.clientHeight || 46, dpr = window.devicePixelRatio||1;
  cv.width = W*dpr; cv.height = H*dpr; var cx = cv.getContext('2d'); cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
  if (pts.length < 2) { cv.style.display = 'none'; return; } cv.style.display = 'block';
  var vs = pts.map(function(r){ return r.weight; }), mn = Math.min.apply(null,vs), mx = Math.max.apply(null,vs); if (mx-mn<1) { mx+=.5; mn-=.5; }
  var col = getComputedStyle(document.documentElement).getPropertyValue('--pri').trim() || '#10b981';
  cx.strokeStyle = col; cx.lineWidth = 2; cx.lineJoin = 'round'; cx.beginPath();
  pts.forEach(function(r,i){ var x = 4+i/(pts.length-1)*(W-8), y = 4+(mx-r.weight)/(mx-mn)*(H-8); if (i) cx.lineTo(x,y); else cx.moveTo(x,y); }); cx.stroke();
}
function upsertBody(r){
  var o = bodyOn(r.date);
  if (o) Object.keys(r).forEach(function(k){ if (r[k]!==null && r[k]!=='' && r[k]!==undefined) o[k] = r[k]; }); else weights.push(r);
  weights.sort(function(a,b){ return a.date.localeCompare(b.date); }); sWrite('kinelog_weights', weights);
}
function quickSaveWeight(){
  var w = parseFloat($('wInput').value);
  if (!(w>20 && w<300)) { toast('请输入体重（kg）'); return; }
  upsertBody({date:curDate(), weight:w}); if (goals && !goals.start) { goals.start = w; sWrite('kinelog_goals', goals); }
  toast('体重已保存'); $('wInput').blur(); renderToday();
}

// ================= 训练计划 =================
var editPlan = false, addTarget = null;
var COURSE_PLANS = COURSE.days.map(function(d){ return {id:'c'+d.d, name:'Day '+d.d+' · '+d.t, short:'Day '+d.d, items:d.items, ro:true}; });
var planGroup = sRead('kinelog_plan_group', 'mine');
function planOf(id){ return plans.find(function(p){ return p.id===id; }) || COURSE_PLANS.find(function(p){ return p.id===id; }); }
var curCourse = sRead('kinelog_cur_course', 'c1');
function setPlanGroup(g){ planGroup = g; editPlan = false; sWrite('kinelog_plan_group', g); renderTrain(); }
function copyCourse(){
  var c = planOf(curCourse); if (!c) return;
  var p = {id:'p'+Date.now(), name:'居家 '+c.name, items:c.items.slice()}; plans.push(p); curPlan = p.id; savePlans();
  planGroup = 'mine'; sWrite('kinelog_plan_group', 'mine'); toast('已复制到「我的计划」，可以随意修改'); renderTrain();
}
function renderCourse(){
  var c = planOf(curCourse) || COURSE_PLANS[0]; curCourse = c.id; sWrite('kinelog_cur_course', curCourse);
  $('planBar').innerHTML = COURSE_PLANS.map(function(p){ return '<button class="chip'+(p.id===curCourse?' on':'')+'" onclick="selCourse(\''+p.id+'\')">'+p.short+'</button>'; }).join('');
  var d = curDate(), items = c.items.map(exOf).filter(Boolean);
  var doneN = items.filter(function(e){ return setsOf(e.id, d).length >= targetSets(e); }).length;
  var html = '<div class="card" style="padding:12px 14px"><div class="row-between"><div><div style="font-weight:800;font-size:1.05rem">'+esc(c.name)+'</div><div class="muted small">'+items.length+' 个动作 · 已完成 '+doneN+'</div></div><button class="btn" style="padding:8px 12px;font-size:.82rem" onclick="copyCourse()">复制到我的计划</button></div>'
    + '<div class="note" style="margin-top:8px">动作顺序按课程视频整理。跟练时建议搭配原视频，这里用来查动作要点和记录组数。</div></div>';
  html += '<div class="list">'+items.map(function(e, i){
    var n = setsOf(e.id, d).length, tg = targetSets(e), done = n>=tg;
    return '<div class="li" onclick="openEx(\''+e.id+'\')"><span class="muted small" style="width:18px;text-align:right;font-weight:700">'+(i+1)+'</span>'+thumbHTML(e)+'<div class="t"><div class="n">'+esc(e.name)+'</div><div class="s">'+GEAR_ZH[e.gear]+' · '+esc(e.reps)+'</div></div><div class="r"><span class="progress'+(done?' done':'')+'">'+(done?'✓ ':'')+n+'/'+tg+'</span><span class="chev">›</span></div></div>';
  }).join('')+'</div>';
  if ((sets[d]||[]).length) html += '<button class="btn pri block" onclick="finishWorkout()">结束训练 · 生成总结</button>';
  $('planBody').innerHTML = html;
}
function selCourse(id){ curCourse = id; renderCourse(); window.scrollTo(0,0); }
function savePlans(){ sWrite('kinelog_plans', plans); sWrite('kinelog_cur_plan', curPlan); }
function targetSets(e){ var m = /[×x*]\s*(\d+)/.exec(e.reps||''); return m ? +m[1] : (isTimed(e) ? 1 : 3); }
function renderTrain(){
  $('planGroupSeg').innerHTML = '<button class="'+(planGroup==='mine'?'on':'')+'" onclick="setPlanGroup(\'mine\')">我的计划</button><button class="'+(planGroup==='course'?'on':'')+'" onclick="setPlanGroup(\'course\')">生活化减脂课程</button>';
  $('editPlanBtn').style.visibility = planGroup==='course' ? 'hidden' : 'visible';
  if (planGroup==='course') { renderCourse(); return; }
  if (!plans.find(function(p){ return p.id===curPlan; }) && plans.length) curPlan = plans[0].id;
  $('planBar').innerHTML = plans.map(function(p){ return '<button class="chip'+(p.id===curPlan?' on':'')+'" onclick="selPlan(\''+p.id+'\')">'+esc(p.name)+'</button>'; }).join('') + '<button class="chip" onclick="newPlan()">＋ 新建</button>';
  $('editPlanBtn').textContent = editPlan ? '完成' : '编辑';
  var p = planOf(curPlan);
  if (!p) { $('planBody').innerHTML = '<div class="card empty">还没有计划，点「＋ 新建」建一个吧。</div>'; return; }
  var d = curDate(), items = p.items.map(exOf).filter(Boolean);
  var doneN = items.filter(function(e){ return setsOf(e.id, d).length >= targetSets(e); }).length;
  var html = '';
  if (editPlan) html += '<div class="card"><div class="formgrid" style="margin:0"><label class="full">计划名称<input class="field" value="'+esc(p.name)+'" onchange="renamePlan(this.value)"></label></div><div class="row-between" style="margin-top:10px"><button class="btn ghost danger" onclick="delPlan()">删除计划</button><button class="btn" onclick="startAdd()">＋ 从动作库添加</button></div></div>';
  else html += '<div class="row-between" style="margin:0 2px 8px"><span class="muted small" style="font-weight:700">'+items.length+' 个动作 · 已完成 '+doneN+'</span>'+(items.length?'':'')+'</div>';
  if (!items.length) html += '<div class="card empty">计划里还没有动作。<br><button class="btn pri" style="margin-top:12px" onclick="startAdd()">从动作库添加</button></div>';
  else html += '<div class="list">'+items.map(function(e, i){
    var n = setsOf(e.id, d).length, tg = targetSets(e), done = n>=tg;
    var right = editPlan
      ? '<div class="ord"><button onclick="event.stopPropagation();movePlanItem('+i+',-1)">↑</button><button onclick="event.stopPropagation();movePlanItem('+i+',1)">↓</button><button onclick="event.stopPropagation();removePlanItem('+i+')" style="color:var(--danger)">✕</button></div>'
      : '<div class="r"><span class="progress'+(done?' done':'')+'">'+(done?'✓ ':'')+n+'/'+tg+' 组</span><span class="chev">›</span></div>';
    return '<div class="li" onclick="openEx(\''+e.id+'\')">'+thumbHTML(e)+'<div class="t"><div class="n">'+esc(e.name)+'</div><div class="s">'+GEAR_ZH[e.gear]+' · '+esc(e.reps)+(e.load==='weighted'&&e.weight?' · 上次 '+e.weight+' kg':'')+'</div></div>'+right+'</div>';
  }).join('')+'</div>';
  if (!editPlan && items.length) html += '<button class="btn block" onclick="startAdd()">＋ 添加动作</button>';
  if (!editPlan && (sets[d]||[]).length) html += '<button class="btn pri block" style="margin-top:10px" onclick="finishWorkout()">结束训练 · 生成总结</button>';
  $('planBody').innerHTML = html;
}
function selPlan(id){ curPlan = id; savePlans(); renderTrain(); }
function toggleEditPlan(){ editPlan = !editPlan; renderTrain(); }
function newPlan(andAdd){
  var n = prompt('新计划的名称', '我的计划 '+(plans.length+1)); if (!n) return;
  var p = {id:'p'+Date.now(), name:n.trim()||'新计划', items:[]}; plans.push(p); curPlan = p.id; savePlans();
  if (andAdd && pickFor) { p.items.push(pickFor); savePlans(); closeSheet('planPicker'); toast('已加入「'+p.name+'」'); return; }
  renderTrain();
}
function renamePlan(v){ var p = planOf(curPlan); if (p && v.trim()) { p.name = v.trim(); savePlans(); renderTrain(); } }
function delPlan(){ var p = planOf(curPlan); if (!p || !confirm('删除计划「'+p.name+'」？已记录的训练不会受影响。')) return; plans = plans.filter(function(x){ return x!==p; }); curPlan = plans[0] ? plans[0].id : null; editPlan = false; savePlans(); renderTrain(); }
function movePlanItem(i, d){ var p = planOf(curPlan), j = i+d; if (!p || j<0 || j>=p.items.length) return; var t = p.items[i]; p.items[i] = p.items[j]; p.items[j] = t; savePlans(); renderTrain(); }
function removePlanItem(i){ var p = planOf(curPlan); if (!p) return; p.items.splice(i,1); savePlans(); renderTrain(); }
function startAdd(){ addTarget = curPlan; editPlan = false; curPage = 'lib'; document.querySelectorAll('.page').forEach(function(s){ s.classList.toggle('on', s.id==='pg-lib'); }); document.querySelectorAll('.nav button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-pg')==='lib'); }); renderLibTop(); renderLibrary(); window.scrollTo(0,0); }
function endAdd(){ addTarget = null; go('train'); }
function toggleInPlan(id){
  var p = planOf(addTarget); if (!p) return; var i = p.items.indexOf(id);
  if (i>=0) p.items.splice(i,1); else p.items.push(id); savePlans(); renderLibTop(); renderLibrary();
}
var pickFor = null;
function openPlanPicker(){
  pickFor = curEx && curEx.id; if (!pickFor) return;
  $('planPickList').innerHTML = '<div class="list">'+plans.map(function(p){ var inP = p.items.indexOf(pickFor)>=0; return '<div class="li" onclick="pickPlan(\''+p.id+'\')"><div class="t"><div class="n">'+esc(p.name)+'</div><div class="s">'+p.items.length+' 个动作</div></div><div class="r">'+(inP?'<span class="done">✓ 已在计划中</span>':'＋')+'</div></div>'; }).join('')+'</div>';
  openSheet('planPicker');
}
function pickPlan(pid){ var p = planOf(pid); if (!p || !pickFor) return; if (p.items.indexOf(pickFor)<0) { p.items.push(pickFor); savePlans(); toast('已加入「'+p.name+'」'); } else toast('已经在「'+p.name+'」里了'); closeSheet('planPicker'); }

// ================= 动作库 =================
var DIMS = {
  need: function(e){ return [needsGear(e)?'equip':'none']; }, region: function(e){ return [e.region]; }, gear: function(e){ return [e.gear]; },
  mus: function(e){ return (e.primary||[]).concat(F.incSec ? (e.secondary||[]) : []); }, pat: function(e){ return [e.pat]; },
  lvl: function(e){ return [e.lvl]; }, type: function(e){ return [e.type]; }, src: function(e){ return [e.src]; }
};
function passDim(e, k){ var v = F[k]; if (k==='need') return v==='all' || DIMS.need(e)[0]===v; if (!v || !v.length) return true; var h = DIMS[k](e); return v.some(function(x){ return h.indexOf(x)>=0; }); }
function passQ(e, q){
  if (!q) return true;
  var ms = (e.primary||[]).concat(e.secondary||[]).map(function(m){ return (MI[m]?MI[m].zh+' '+MI[m].en:m)+' '+(MSHORT[m]||''); }).join(' ');
  var blob = (e.name+' '+e.en+' '+(e.jp||'')+' '+(e.alias||[]).join(' ')+' '+e.brand+' '+e.setup+' '+e.steps+' '+e.body+' '+e.region+' '+GEAR_ZH[e.gear]+' '+e.pat+' '+ms).toLowerCase();
  return q.split(/\s+/).every(function(t){ return blob.indexOf(t)>=0; });
}
function filtered(skip){ var q = ($('searchInput').value||'').trim().toLowerCase(); return exercises.filter(function(e){ if (!passQ(e,q)) return false; for (var k in DIMS) if (k!==skip && !passDim(e,k)) return false; return true; }); }
function facetCount(k, v){ return filtered(k).filter(function(e){ return DIMS[k](e).indexOf(v)>=0; }).length; }
function tog(k, v){ var a = F[k], i = a.indexOf(v); if (i>=0) a.splice(i,1); else a.push(v); saveF(); if ($('filterSheet').classList.contains('on')) renderFilters(); renderLibTop(); renderLibrary(); }
function setNeed(v){ F.need = v; saveF(); renderLibTop(); renderLibrary(); }
function toggleMus(k){ tog('mus', k); }
function setIncSec(b){ F.incSec = b; saveF(); renderFilters(); }
function setGroup(g){ F.group = g; saveF(); renderLibrary(); }
function setThumb(m){ thumbMode = m; sWrite('kinelog_thumb', m); renderFilters(); }
function clearF(){ F.need='all'; ['region','gear','mus','pat','lvl','type','src'].forEach(function(k){ F[k]=[]; }); $('searchInput').value=''; saveF(); renderFilters(); renderLibTop(); renderLibrary(); }
function chipRow(k, list){
  return list.map(function(x){ var v = Array.isArray(x)?x[0]:x, l = Array.isArray(x)?x[1]:x, on = F[k].indexOf(v)>=0, n = facetCount(k, v);
    return '<button class="chip'+(on?' on':'')+(!on&&!n?' zero':'')+'" onclick="tog(\''+k+'\',\''+v+'\')">'+l+'<i>'+n+'</i></button>'; }).join('');
}
function renderFilters(){
  $('fGear').innerHTML = chipRow('gear', GEAR); $('fPat').innerHTML = chipRow('pat', PATTERNS); $('fLvl').innerHTML = chipRow('lvl', LEVELS);
  $('fType').innerHTML = chipRow('type', TYPES); $('fSrc').innerHTML = chipRow('src', SRCS);
  $('fMus').innerHTML = chipRow('mus', MUS.map(function(m){ return [m, MSHORT[m]]; }));
  $('fBody').innerHTML = '<div><small>正面</small>'+anatSVG('front',null,null,true,F.mus)+'</div><div><small>背面</small>'+anatSVG('back',null,null,true,F.mus)+'</div>';
  $('incSec').checked = !!F.incSec;
  document.querySelectorAll('#thumbSeg button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-v')===thumbMode); });
}
function renderLibTop(){
  var nN = filtered('need'), cnt = {all:nN.length, none:nN.filter(function(e){ return !needsGear(e); }).length, equip:nN.filter(needsGear).length};
  $('needSeg').innerHTML = [['all','全部'],['none','无需器械'],['equip','需要器械']].map(function(x){ return '<button class="'+(F.need===x[0]?'on':'')+'" onclick="setNeed(\''+x[0]+'\')">'+x[1]+' '+cnt[x[0]]+'</button>'; }).join('');
  $('regionChips').innerHTML = chipRow('region', REGIONS);
  var lab = {}; GEAR.forEach(function(g){ lab['gear:'+g[0]]=g[1]; }); SRCS.forEach(function(g){ lab['src:'+g[0]]=g[1]; }); MUS.forEach(function(m){ lab['mus:'+m]=MSHORT[m]; });
  var af = [];
  ['gear','mus','pat','lvl','type','src'].forEach(function(k){ F[k].forEach(function(v){ af.push('<button class="afchip" onclick="tog(\''+k+'\',\''+v+'\')">'+(lab[k+':'+v]||v)+' ✕</button>'); }); });
  $('afbar').innerHTML = af.join(''); var b = $('fBadge'); b.style.display = af.length ? 'inline-block' : 'none'; b.textContent = af.length;
  $('groupSel').value = F.group;
  var p = addTarget && planOf(addTarget);
  $('addModeBar').innerHTML = p ? '<div class="addmode"><span>正在往「'+esc(p.name)+'」添加 · 已有 '+p.items.length+' 个</span><button class="btn pri" style="padding:6px 12px" onclick="endAdd()">完成</button></div>' : '';
}
function libRow(e){
  var p = addTarget && planOf(addTarget), right;
  if (p) { var inP = p.items.indexOf(e.id)>=0; right = '<button class="addbtn'+(inP?' in':'')+'" onclick="event.stopPropagation();toggleInPlan(\''+e.id+'\')">'+(inP?'✓':'＋')+'</button>'; }
  else right = '<span class="chev">›</span>';
  var d = DEMO[e.id];
  return '<div class="li" onclick="openEx(\''+e.id+'\')">'+thumbHTML(e)+'<div class="t"><div class="n">'+esc(e.name)+'</div><div class="s">'+GEAR_ZH[e.gear]+' · '+(MSHORT[(e.primary||[])[0]]||e.body)+' · '+e.lvl+(e.days&&e.days.length?' · 居家 Day '+e.days.join('/'):'')+'</div></div><div class="r">'+right+'</div></div>';
}
function renderLibrary(){
  var ls = filtered(null);
  $('libStat').textContent = ls.length+' / '+exercises.length+' 个动作';
  var el = $('libraryList');
  if (!ls.length) { el.innerHTML = '<div class="card empty">没有符合条件的动作，试试减少筛选条件。</div>'; return; }
  var wrap = function(a){ return '<div class="list">'+a.map(libRow).join('')+'</div>'; };
  if (F.group==='none') { el.innerHTML = wrap(ls); return; }
  if (F.group==='day') {
    var DT = {1:'全身训练',2:'腹肩燃脂',3:'腹式呼吸',4:'背部手臂',5:'胸部腹部',6:'腿部腹部',7:'箱式呼吸',8:'心肺+上肢',9:'心肺+下肢',10:'助眠呼吸',11:'心肺+背臂腹',12:'心肺+胸臂腹',13:'心肺+腿臀腹',14:'冰人呼吸',15:'心肺+背臂',16:'心肺+胸臂',17:'箱式呼吸',18:'心肺+上肢',19:'心肺+下肢',20:'全身训练',21:'冰人呼吸'};
    var h = ''; for (var dd=1; dd<=21; dd++) { var g = ls.filter(function(e){ return (e.days||[]).indexOf(dd)>=0; }); if (g.length) h += '<div class="ghead">Day '+dd+' · '+DT[dd]+'<span>'+g.length+'</span></div>'+wrap(g); }
    var rest = ls.filter(function(e){ return !(e.days&&e.days.length); }); if (rest.length) h += '<div class="ghead">健身房动作<span>'+rest.length+'</span></div>'+wrap(rest);
    el.innerHTML = h; return;
  }
  var order, key;
  if (F.group==='gear') { order = GEAR.map(function(g){ return g[0]; }); key = function(e){ return e.gear; }; }
  else if (F.group==='pat') { order = PATTERNS; key = function(e){ return e.pat; }; }
  else if (F.group==='mus') { order = MUS; key = function(e){ return (e.primary||['core'])[0]; }; }
  else { order = BODIES; key = function(e){ return e.body; }; }
  var nm = function(k){ return F.group==='gear' ? GEAR_ZH[k] : (F.group==='mus' ? (MI[k]?MI[k].zh:k) : k); };
  var html = '';
  order.forEach(function(k){ var g = ls.filter(function(e){ return key(e)===k; }); if (g.length) html += '<div class="ghead">'+nm(k)+'<span>'+g.length+'</span></div>'+wrap(g); });
  el.innerHTML = html;
}

// ================= 动作详情 =================
var curEx = null;
function tagLine(e){
  var d = DEMO[e.id];
  return '<span class="tag">'+GEAR_ZH[e.gear]+'</span><span class="tag">'+e.pat+'</span><span class="tag">'+e.body+'</span><span class="tag">'+e.lvl+'</span><span class="tag">建议 '+esc(e.reps)+'</span>'+(e.jp?'<span class="tag">'+esc(e.jp)+'</span>':'')+(e.brand?'<span class="tag">'+esc(e.brand)+'</span>':'')+(e.days&&e.days.length?'<span class="tag">居家课程 Day '+e.days.join('/')+'</span>':'')+(d&&!d[1]?'<span class="tag approx">示范图为近似变式</span>':'');
}
function openEx(id, mk){
  var e = exOf(id); if (!e) return; curEx = e;
  $('exTitle').textContent = e.name; $('exEn').textContent = e.en;
  $('exTags').innerHTML = tagLine(e);
  var d = DEMO[e.id];
  $('exStage').innerHTML = demoHTML(e, 'play') + (d ? '<div class="sctrl"><button data-s="f1" onclick="setSpeed(\'f1\')">① 起始</button><button data-s="f2" onclick="setSpeed(\'f2\')">② 发力</button><button data-s="play" class="on" onclick="setSpeed(\'play\')">▶ 循环</button><button data-s="slow" onclick="setSpeed(\'slow\')">慢速</button></div>' : '');
  $('exVids').innerHTML = vidLinks(e);
  $('exApx').innerHTML = d && !d[1] ? '<div class="apx">示范图是「'+esc(d[2])+'」，发力方式相同，但器械或握法和本动作不同，请以文字步骤为准。</div>' : '';
  $('exF').innerHTML = anatSVG('front', e.primary, e.secondary); $('exB').innerHTML = anatSVG('back', e.primary, e.secondary);
  $('exSteps').innerHTML = (e.setup?'<p><b>准备：</b>'+esc(e.setup)+'</p>':'')+(e.steps?'<p><b>操作：</b>'+esc(e.steps)+'</p>':'')+(e.tip?'<div class="tip">'+esc(e.tip)+'</div>':'');
  var p = e.primary||[], s = e.secondary||[];
  $('exPills').innerHTML = p.map(function(m){ return '<button class="mpill p" data-m="'+m+'" onclick="pickM(\''+m+'\')">主 · '+(MI[m]?MI[m].zh:m)+'</button>'; }).join('') + s.map(function(m){ return '<button class="mpill s" data-m="'+m+'" onclick="pickM(\''+m+'\')">协 · '+(MI[m]?MI[m].zh:m)+'</button>'; }).join('');
  pickM(mk || p[0] || 'core');
  $('exCredit').innerHTML = d ? '示范插图：Everkinetic（Greg Priday），CC BY-SA 4.0 · 解剖底图：Wikimedia Commons / Termininja，CC BY-SA 3.0' : '解剖底图：Wikimedia Commons / Termininja，CC BY-SA 3.0';
  ['edGear','edPat','edBody','edLvl'].forEach(function(k, i){ $(k).innerHTML = opts([GEAR,PATTERNS,BODIES,LEVELS][i], [e.gear,e.pat,e.body,e.lvl][i]); });
  renderLog();
  openSheet('exSheet'); $('exSheet').scrollTop = 0;
}
function setSpeed(sp){
  var dm = document.querySelector('#exStage .demo'); if (!dm) return;
  dm.classList.remove('play','slow','show2');
  if (sp==='play') dm.classList.add('play'); else if (sp==='slow') dm.classList.add('play','slow'); else if (sp==='f2') dm.classList.add('show2');
  document.querySelectorAll('#exStage .sctrl button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-s')===sp); });
}
function pickM(m){
  var i = MI[m] || MI.core;
  $('exMInfo').innerHTML = '<b>'+i.zh+'</b> <span class="muted">'+i.en+'</span><br><b>起点：</b>'+i.o+'<br><b>止点：</b>'+i.i+'<br><b>作用：</b>'+i.a+'<br><b>注意：</b>'+i.c;
  document.querySelectorAll('#exPills .mpill').forEach(function(b){ b.classList.toggle('sel', b.getAttribute('data-m')===m); });
}
function opts(list, cur){ return list.map(function(x){ var v=Array.isArray(x)?x[0]:x, l=Array.isArray(x)?x[1]:x; return '<option value="'+v+'"'+(v===cur?' selected':'')+'>'+l+'</option>'; }).join(''); }
function saveEdit(){
  if (!curEx) return;
  var o = {gear:$('edGear').value, pat:$('edPat').value, body:$('edBody').value, lvl:$('edLvl').value};
  if (String(curEx.id).indexOf('custom_')===0) { Object.assign(curEx, o); curEx.equip = GEAR2EQUIP[o.gear]; saveExercises(); }
  else { tagOv[curEx.id] = o; sWrite('kinelog_tag_overrides', tagOv); }
  Object.assign(curEx, o); applyTags(curEx); $('exTags').innerHTML = tagLine(curEx); toast('分类已更新');
}
function resetEdit(){
  if (!curEx || !tagOv[curEx.id]) return;
  delete tagOv[curEx.id]; sWrite('kinelog_tag_overrides', tagOv);
  var id = curEx.id; exercises = mergeEx(); reindex(); closeSheet('exSheet'); openEx(id); toast('已恢复默认分类');
}
function saveExercises(){ sWrite('kinelog_exercises', exercises.map(function(e){ return String(e.id).indexOf('custom_')===0 ? e : {id:e.id, weight:e.weight}; })); }

// ================= 打卡 & 热量 =================
function ageOf(p){ return p && p.birth ? (new Date().getFullYear() - p.birth) : null; }
function rmrInfo(){
  var b = latestWith('bmr'); if (b) return {v:b.bmr, how:'体成分仪实测（'+b.date+'）'};
  var f = latestWith('fat'), w = latestBody();
  if (f) { var lbm = f.weight*(1-f.fat/100); return {v:370+21.6*lbm, how:'Katch-McArdle 公式（去脂体重 '+lbm.toFixed(1)+' kg）', lbm:lbm}; }
  var a = ageOf(profile);
  if (w && profile && profile.height && a) return {v:10*w.weight+6.25*profile.height-5*a+(profile.sex==='f'?-161:5), how:'Mifflin-St Jeor 公式（体重 / 身高 / 年龄）'};
  if (w) return {v:w.weight*24, how:'按体重粗估（补充身高、出生年或体脂率会更准）'};
  return {v:1600, how:'默认值（请先记录体重）'};
}
var MET_CARDIO = {a10:{m:6.0,h:8.0}, m26:{m:5.0,h:9.0}, m27:{m:5.0,h:7.3}, m28:{m:9.3,h:9.3}, m25:{m:7.5,h:7.5}};
function metOf(ex, s){
  if (ex.id==='a9') { var S=(s&&s.sp||5)*1000/60, G=(s&&s.gr!=null?s.gr:10)/100; return (3.5+0.1*S+1.8*S*G)/3.5; }
  if (MET_CARDIO[ex.id]) return MET_CARDIO[ex.id][s&&s.x==='h'?'h':'m'];
  if (ex.id==='m19') return 9.8;
  if (ex.pat==='有氧') return s&&s.x==='h' ? 8.0 : (ex.lvl==='进阶' ? 7.0 : 5.0);
  if (ex.pat==='呼吸') return 1.3;
  if (ex.pat==='热身·拉伸') return 2.3;
  if (ex.pat==='核心') return ex.gear==='machine'||ex.gear==='cable' ? 3.5 : 2.8;
  if ((ex.gear==='none'||ex.gear==='rack') && ex.pat!=='髋铰链') return 3.0;
  if ((ex.pat==='蹲'||ex.pat==='髋铰链') && (ex.gear==='barbell'||ex.gear==='dumbbell')) return 5.0;
  return 3.5;
}
var REST_SEC = 60, REP_SEC = 4;
function isTimed(ex){ return ex.pat==='有氧' || ex.pat==='呼吸' || /秒|\ds\b|\ds$|分钟|米|min/i.test(ex.reps||''); }
function setMinutes(ex, s){ return isTimed(ex) ? (s.m||1) : ((s.r||10)*REP_SEC + REST_SEC)/60; }
function setKcal(ex, s){ return metOf(ex, s) * rmrInfo().v/1440 * setMinutes(ex, s); }
function dayKcal(d){ return (sets[d]||[]).reduce(function(a,s){ return a+(s.c||0); }, 0); }
function setsOf(id, d){ return (sets[d||curDate()]||[]).filter(function(s){ return s.i===id; }); }
function defReps(ex){ var m = /(\d+)\s*次/.exec(ex.reps||'') || /(\d+)/.exec(ex.reps||''); return m ? +m[1] : 12; }
function defMin(ex){ var m = /(\d+)\s*分钟/.exec(ex.reps||''); if (m) return +m[1]; m = /(\d+)\s*s/.exec(ex.reps||''); return m ? Math.max(0.5, Math.round(+m[1]/60*10)/10) : 1; }
function stepper(id, val, step, label){ return '<label>'+label+'<div class="stepper"><button type="button" onclick="bump(\''+id+'\','+(-step)+')">−</button><input type="number" inputmode="decimal" id="'+id+'" value="'+val+'" step="'+step+'"><button type="button" onclick="bump(\''+id+'\','+step+')">＋</button></div></label>'; }
function bump(id, d){ var el = $(id), v = parseFloat(el.value)||0; el.value = Math.max(0, +(v+d).toFixed(1)); }
function renderLog(){
  var e = curEx; if (!e) return;
  var d = curDate(), list = setsOf(e.id, d), tot = list.reduce(function(a,s){ return a+s.c; }, 0);
  $('logTitle').textContent = (d===todayStr() ? '今日记录' : dateLabel(d)+' 补记');
  $('logSum').innerHTML = list.length ? list.length+' 组 · <b>'+Math.round(tot)+' kcal</b>' : '目标 '+esc(e.reps);
  $('logRows').innerHTML = list.map(function(s, i){
    var t = isTimed(e) ? (s.m+' 分钟'+(s.sp?' · '+s.sp+' km/h · 坡度 '+s.gr+'%':'')+(s.x==='h'?' · 高强度':'')) : ((s.k?s.k+' kg × ':'')+s.r+' 次');
    return '<div class="setrow"><span class="no">'+(i+1)+'</span><span class="v">'+t+'</span><span class="k">'+Math.round(s.c)+' kcal</span><button onclick="delSet('+s.t+')">✕</button></div>';
  }).join('');
  var last = list[list.length-1], inp;
  if (e.id==='a9') inp = stepper('lm', last?last.m:defMin(e), 1, '分钟') + stepper('lsp', last?last.sp:5, 0.5, '速度 km/h') + stepper('lgr', last?last.gr:10, 1, '坡度 %');
  else if (isTimed(e)) inp = stepper('lm', last?last.m:defMin(e), 0.5, '时长（分钟）') + (e.pat==='有氧' ? '<label>强度<select id="lx"><option value="m">中等</option><option value="h"'+(last&&last.x==='h'?' selected':'')+'>高强度</option></select></label>' : '');
  else inp = (e.load==='weighted' ? stepper('lk', last?last.k:e.weight, 2.5, '重量 kg') : '') + stepper('lr', last?last.r:defReps(e), 1, '次数');
  $('logIn').innerHTML = inp + '<button class="btn pri" style="flex:1 0 100%;margin-top:4px" onclick="addSet()">＋ 记一组</button>';
}
function addSet(){
  var e = curEx; if (!e) return;
  var g = function(id){ var el = $(id); return el ? el.value : null; }, s = {i:e.id, t:Date.now()};
  if (isTimed(e)) { s.m = parseFloat(g('lm'))||defMin(e); if (e.id==='a9') { s.sp = parseFloat(g('lsp'))||5; s.gr = parseFloat(g('lgr')); if (isNaN(s.gr)) s.gr = 0; } var x = g('lx'); if (x) s.x = x; }
  else { s.r = parseInt(g('lr'),10)||defReps(e); if (e.load==='weighted') { s.k = parseFloat(g('lk'))||0; if (s.k) { e.weight = s.k; saveExercises(); } } }
  s.c = setKcal(e, s);
  var d = curDate(); (sets[d] = sets[d]||[]).push(s); sWrite('kinelog_sets', sets);
  renderLog(); toast('第 '+setsOf(e.id,d).length+' 组已记录 · '+Math.round(s.c)+' kcal');
  if (!isTimed(e)) startT(REST_SEC);
}
function delSet(t){ var d = curDate(); sets[d] = (sets[d]||[]).filter(function(s){ return s.t!==t; }); sWrite('kinelog_sets', sets); renderLog(); }
var tInt = null, secL = 0;
function startT(s){ clearInterval(tInt); secL = s; updT(); $('restTimer').classList.add('on'); tInt = setInterval(function(){ secL--; updT(); if (secL<=0) { clearInterval(tInt); tInt = null; $('restTimer').textContent = '休息结束 · 开始下一组'; if (navigator.vibrate) navigator.vibrate(200); setTimeout(function(){ if (!tInt) $('restTimer').classList.remove('on'); }, 4000); } }, 1000); }
function updT(){ $('restTimer').textContent = '休息 '+secL+'s · 点此跳过'; }
function stopTimer(){ clearInterval(tInt); tInt = null; $('restTimer').classList.remove('on'); }

// ================= 训练总结 =================
function doneIds(d){ var ids = []; (sets[d]||[]).forEach(function(s){ if (ids.indexOf(s.i)<0) ids.push(s.i); }); return ids; }
function buildSummary(){
  var d = curDate(), done = doneIds(d).map(exOf).filter(Boolean);
  var ps = [], ss = [], vol = 0, kc = 0, ns = 0;
  done.forEach(function(e){ (e.primary||[]).forEach(function(m){ if (ps.indexOf(m)<0) ps.push(m); }); });
  done.forEach(function(e){ (e.secondary||[]).forEach(function(m){ if (ps.indexOf(m)<0 && ss.indexOf(m)<0) ss.push(m); }); });
  $('sumF').innerHTML = anatSVG('front', ps, ss); $('sumB').innerHTML = anatSVG('back', ps, ss);
  var b = bodyOn(d), hr = $('avgHeartRate').value;
  var ls = ['【Kine-Log 训练总结 · '+d+(profile&&profile.name?' · '+profile.name:'')+'】'];
  if (b && b.weight) ls.push('• 体重：'+b.weight+' kg'+(goals&&goals.target?'（距目标 '+(b.weight-goals.target).toFixed(1)+' kg）':''));
  if (hr) ls.push('• 平均心率：'+hr+' bpm');
  var det = done.map(function(e, i){
    var l = setsOf(e.id, d), c = l.reduce(function(a,s){ return a+s.c; }, 0); kc += c; ns += l.length;
    l.forEach(function(s){ if (s.k && s.r) vol += s.k*s.r; });
    return '  '+(i+1)+'. '+e.name+'：'+l.map(setShort(e)).join(' / ')+'（'+Math.round(c)+' kcal）';
  });
  ls.push('• 完成 '+done.length+' 个动作 · '+ns+' 组 ｜ 训练容量 '+Math.round(vol)+' kg ｜ 估算消耗 '+Math.round(kc)+' kcal','• 明细：');
  ls = ls.concat(det);
  ls.push('• 主练肌群：'+ps.map(function(m){ return MI[m]?MI[m].zh:m; }).join('、'));
  $('summaryText').value = ls.join('\n');
}
function finishWorkout(){ if (!doneIds(curDate()).length) { toast('今天还没有记录'); return; } buildSummary(); openSheet('summarySheet'); }
function copySave(){
  var t = $('summaryText').value, d = curDate(), b = bodyOn(d);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(function(){});
  logs = logs.filter(function(l){ return l.date!==d; }); logs.unshift({date:d, weight:b?b.weight:null, kcal:Math.round(dayKcal(d)), text:t}); sWrite('kinelog_logs', logs);
  closeSheet('summarySheet'); toast('已复制并存档'); renderAll();
}

// ================= 档案 / 体成分 =================
function openProfile(first){
  var p = profile || {};
  $('pfTitle').textContent = first ? '欢迎使用 Kine-Log' : '编辑个人档案';
  $('pfFirst').style.display = first ? 'block' : 'none'; $('pfCancel').style.display = first ? 'none' : 'inline-block';
  $('pfName').value = p.name||''; $('pfSex').value = p.sex||'m'; $('pfBirth').value = p.birth||''; $('pfHeight').value = p.height||'';
  $('pfGoal').value = goals && goals.target ? goals.target : '';
  $('pfWeightRow').style.display = first ? 'flex' : 'none';
  openSheet('profSheet');
}
function saveProfile(){
  var n = $('pfName').value.trim(); if (!n) { toast('请输入你的名字'); return; }
  profile = {name:n, sex:$('pfSex').value, birth:parseInt($('pfBirth').value,10)||null, height:parseFloat($('pfHeight').value)||null};
  sWrite('kinelog_profile', profile);
  var w = parseFloat($('pfWeight').value); if (w>20 && w<300) upsertBody({date:todayStr(), weight:w, note:'建档'});
  var g = parseFloat($('pfGoal').value); if (g>20 && g<300) { goals = {start:(goals&&goals.start)||(latestBody()?latestBody().weight:g), target:g}; sWrite('kinelog_goals', goals); }
  closeSheet('profSheet'); renderAll();
}
var BODY_F = [['weight','体重','kg'],['fat','体脂率','%'],['smm','骨骼肌','kg'],['fatkg','体脂肪','kg'],['visc','内脏脂肪','级'],['bmr','基础代谢','kcal'],['waist','腰围','cm']];
function openBody(date){
  var d = date || curDate(), r = bodyOn(d) || {};
  $('bdDate').value = d; BODY_F.forEach(function(f){ $('bd_'+f[0]).value = r[f[0]] || ''; }); $('bdNote').value = r.note || '';
  openSheet('bodySheet');
}
function saveBody(){
  var d = $('bdDate').value || todayStr(), r = {date:d};
  BODY_F.forEach(function(f){ var v = parseFloat($('bd_'+f[0]).value); if (!isNaN(v) && v>0) r[f[0]] = v; });
  if (!r.weight && !(bodyOn(d)||{}).weight) { toast('体重为必填'); return; }
  var n = $('bdNote').value.trim(); if (n) r.note = n;
  upsertBody(r); closeSheet('bodySheet'); toast('已保存'); renderAll();
}
function delBody(d){ if (!confirm('删除 '+d+' 的记录？')) return; weights = weights.filter(function(w){ return w.date!==d; }); sWrite('kinelog_weights', weights); renderMe(); }
function loadV4Preset(){
  if (!confirm('载入旧版预置的 2019–2024 年 InBody 记录？（仅供原作者恢复自己的数据）')) return;
  INIT_W.forEach(function(r){ if (!bodyOn(r.date)) weights.push(parseNote(Object.assign({}, r))); });
  weights.sort(function(a,b){ return a.date.localeCompare(b.date); }); sWrite('kinelog_weights', weights); renderMe();
}
function openGoal(){ $('startWeightInput').value = goals&&goals.start||''; $('targetWeightInput').value = goals&&goals.target||''; openSheet('goalSheet'); }
function saveGoal(){ goals = {start:parseFloat($('startWeightInput').value)||null, target:parseFloat($('targetWeightInput').value)||null}; sWrite('kinelog_goals', goals); closeSheet('goalSheet'); renderAll(); }
var chartMetric = 'weight';
function setMetric(m){ chartMetric = m; document.querySelectorAll('#metricSeg button').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-m')===m); }); drawChart(); }
function kv(l, v, s){ return '<div class="kv"><small>'+l+'</small><b>'+v+'</b>'+(s?'<span>'+s+'</span>':'')+'</div>'; }
function renderMe(){
  var p = profile || {}, a = ageOf(p), last = latestBody(), f = latestWith('fat'), sm = latestWith('smm'), rm = rmrInfo();
  $('avatar').textContent = (p.name||'?').slice(0,1); $('meName').textContent = p.name || '未建档';
  $('meSub').textContent = [p.sex==='f'?'女':'男', a?a+' 岁':'', p.height?p.height+' cm':''].filter(Boolean).join(' · ');
  var bmi = last && p.height ? (last.weight/Math.pow(p.height/100,2)).toFixed(1) : '—';
  $('meStats').innerHTML = kv('体重', last?last.weight+' kg':'—', last?last.date:'') + kv('BMI', bmi, p.height?'':'需身高') + kv('体脂率', f?f.fat+' %':'—', f?f.date:'') + kv('骨骼肌', sm?sm.smm+' kg':'—', sm?sm.date:'')
    + kv('去脂体重', rm.lbm?rm.lbm.toFixed(1)+' kg':'—', rm.lbm?'由体脂率推算':'需体脂率') + kv('静息代谢', Math.round(rm.v), 'kcal / 天') + kv('目标', goals&&goals.target?goals.target+' kg':'—', goals&&goals.target&&last?'还差 '+(last.weight-goals.target).toFixed(1)+' kg':'') + kv('今日消耗', Math.round(dayKcal(todayStr())), 'kcal（训练）');
  $('rmrNote').textContent = '静息代谢算法：'+rm.how+'。训练热量 = 动作强度（MET）× 静息代谢 × 时长。';
  var rows = bodySorted().slice().reverse().map(function(r){
    var c = BODY_F.slice(1).filter(function(x){ return r[x[0]]; }).map(function(x){ return x[1]+' '+r[x[0]]+x[2]; }).join(' · ');
    return '<div class="bodyrow"><div class="row-between"><b>'+r.date+' · '+r.weight+' kg</b><span><button class="linkbtn" onclick="openBody(\''+r.date+'\')">编辑</button><button class="linkbtn" style="color:var(--danger)" onclick="delBody(\''+r.date+'\')">删除</button></span></div>'+(c||r.note?'<div class="small muted">'+c+(r.note?(c?' · ':'')+esc(r.note):'')+'</div>':'')+'</div>';
  }).join('');
  $('bodyList').innerHTML = rows || '<div class="empty">还没有记录。在「今天」输入体重点保存即可。</div>';
  $('historyList').innerHTML = logs.length ? logs.map(function(l){ return '<div class="bodyrow"><b>'+l.date+(l.weight?' · '+l.weight+' kg':'')+(l.kcal?' · '+l.kcal+' kcal':'')+'</b><pre>'+esc(l.text)+'</pre></div>'; }).join('') : '<div class="empty">练完点「结束训练」即可存档。</div>';
  drawChart(); if (typeof renderExt==='function') renderExt();
}
function cssv(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function drawChart(){
  var cv = $('weightChart'); if (!cv || !cv.offsetParent) return;
  var cx = cv.getContext('2d'), dpr = window.devicePixelRatio||1, W = cv.clientWidth||600, H = cv.clientHeight||200;
  cv.width = W*dpr; cv.height = H*dpr; cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
  var unit = {weight:'kg', fat:'%', smm:'kg'}[chartMetric], pts = bodySorted().filter(function(r){ return r[chartMetric]; });
  var gt = chartMetric==='weight' && goals && goals.target ? goals.target : null, mut = cssv('--muted'), line = cssv('--line');
  $('goalSummary').textContent = gt ? '目标 '+gt+' kg' : '';
  cx.font = '11px -apple-system,sans-serif';
  if (!pts.length) { cx.fillStyle = mut; cx.fillText('暂无数据', W/2-24, H/2); return; }
  var vs = pts.map(function(r){ return r[chartMetric]; }).concat(gt?[gt]:[]), mn = Math.min.apply(null,vs), mx = Math.max.apply(null,vs), pd = Math.max(1,(mx-mn)*.12); mn -= pd; mx += pd;
  var pL=34,pR=10,pT=12,pB=22, t0 = new Date(pts[0].date).getTime(), span = Math.max(1, new Date(pts[pts.length-1].date).getTime()-t0);
  var X = function(r){ return pts.length===1 ? (pL+W-pR)/2 : pL+(new Date(r.date).getTime()-t0)/span*(W-pL-pR); }, Y = function(v){ return pT+(mx-v)/(mx-mn)*(H-pT-pB); };
  cx.strokeStyle = line; cx.fillStyle = mut; cx.lineWidth = 1;
  for (var i=0;i<=3;i++){ var v = mn+(mx-mn)*i/3, y = Y(v); cx.beginPath(); cx.moveTo(pL,y); cx.lineTo(W-pR,y); cx.stroke(); cx.fillText(v.toFixed(chartMetric==='weight'?0:1), 2, y+4); }
  if (gt) { var ty = Y(gt); cx.strokeStyle = cssv('--pri'); cx.setLineDash([4,4]); cx.beginPath(); cx.moveTo(pL,ty); cx.lineTo(W-pR,ty); cx.stroke(); cx.setLineDash([]); cx.fillStyle = cssv('--pri'); cx.fillText('目标 '+gt, pL+4, ty-4); }
  var col = {weight:cssv('--acc'), fat:cssv('--warn'), smm:'#8b5cf6'}[chartMetric];
  cx.strokeStyle = col; cx.lineWidth = 2.2; cx.lineJoin = 'round'; cx.beginPath();
  pts.forEach(function(r,i){ var x = X(r), y = Y(r[chartMetric]); if (i) cx.lineTo(x,y); else cx.moveTo(x,y); }); cx.stroke();
  var step = Math.ceil(pts.length/7);
  pts.forEach(function(r,i){ var x = X(r), y = Y(r[chartMetric]); cx.fillStyle = col; cx.beginPath(); cx.arc(x,y,3,0,7); cx.fill();
    if (i%step===0 || i===pts.length-1) { cx.fillStyle = cssv('--text'); cx.fillText(String(r[chartMetric]), x-10, y-7); cx.fillStyle = mut; cx.fillText(r.date.slice(2,7), x-12, H-5); } });
}
function parseW(txt, nt){ var r = /(20\d{2}[-/]\d{1,2}[-/]\d{1,2})[^\d\r\n]{1,20}(\d{2,3}(?:\.\d{1,2})?)/g, m, n = 0; while ((m = r.exec(txt))!==null) { var w = parseFloat(m[2]); if (w>30 && w<250) { var p = m[1].replace(/\//g,'-').split('-'); upsertBody({date:p[0]+'-'+pad2(+p[1])+'-'+pad2(+p[2]), weight:w, note:nt}); n++; } } return n; }
function handleImport(ev){ var f = ev.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function(e){ var n = parseW(String(e.target.result||''), '导入'); $('importStatus').textContent = '已从「'+f.name+'」导入 '+n+' 条体重记录'; renderMe(); }; rd.readAsText(f); }
function pasteImport(){ var t = prompt('粘贴体重记录（每行如：2026-12-19 82.5）：'); if (!t) return; var n = parseW(t, '粘贴'); $('importStatus').textContent = '已导入 '+n+' 条体重记录'; renderMe(); }
function exportBackup(){ var b = new Blob([JSON.stringify({profile:profile, plans:plans, exercises:exercises.filter(function(e){ return String(e.id).indexOf('custom_')===0; }), weights:exercises.map(function(e){ return {id:e.id, weight:e.weight}; }), bodyHistory:weights, sets:sets, workoutLogs:logs, goals:goals, tagOverrides:tagOv}, null, 2)], {type:'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'kinelog_backup_'+(profile&&profile.name?profile.name+'_':'')+todayStr()+'.json'; a.click(); }

// ================= 自定义动作 =================
function openAdd(){
  $('newExGear').innerHTML = opts(GEAR, 'machine'); $('newExPat').innerHTML = opts(PATTERNS, '孤立·下肢'); $('newExBody').innerHTML = opts(BODIES, '下肢'); $('newExLvl').innerHTML = opts(LEVELS, '入门');
  $('newExMus').innerHTML = MUS.map(function(m){ return '<label><input type="checkbox" value="'+m+'">'+MSHORT[m]+'</label>'; }).join('');
  openSheet('addSheet');
}
function saveNewEx(){
  var n = $('newExName').value.trim(); if (!n) { toast('请填写动作名称'); return; }
  var gear = $('newExGear').value, pat = $('newExPat').value, ld = gear==='cardio'||pat==='有氧' ? 'cardio' : ((gear==='none'||gear==='small'||gear==='rack') ? 'bodyweight' : 'weighted');
  var mus = Array.prototype.map.call(document.querySelectorAll('#newExMus input:checked'), function(i){ return i.value; });
  var ex = {id:'custom_'+Date.now(), plan:'LIB', src:'rehab', load:ld, name:n, en:$('newExEn').value.trim(), jp:'', brand:'自定义', equip:GEAR2EQUIP[gear], gear:gear, pat:pat, lvl:$('newExLvl').value, body:$('newExBody').value,
    view:'front', primary:mus.length?mus:['core'], secondary:[], weight:ld==='weighted'?20:0, reps:'12次×3组', setup:$('newExSetup').value.trim(), steps:$('newExTip').value.trim(), tip:'', photo:''};
  exercises.unshift(applyTags(ex)); reindex(); saveExercises();
  ['newExName','newExEn','newExSetup','newExTip'].forEach(function(i){ $(i).value = ''; });
  closeSheet('addSheet'); toast('已添加「'+n+'」'); renderAll();
}

// ================= 启动 =================
$('workoutDate').value = todayStr();
document.addEventListener('keydown', function(e){ if (e.key==='Escape') closeSheets(); if (e.key==='Enter' && document.activeElement===$('wInput')) quickSaveWeight(); });
window.addEventListener('resize', function(){ if (curPage==='me') drawChart(); if (curPage==='today') drawSpark(); });
var lastToday = todayStr();
document.addEventListener('visibilitychange', function(){ if (document.hidden) return; var t = todayStr(); if (t!==lastToday) { if ($('workoutDate').value===lastToday) $('workoutDate').value = t; lastToday = t; renderAll(); } });
if ('serviceWorker' in navigator) window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });
renderAll();
if (!profile) openProfile(true);
