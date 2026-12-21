// ================= Apple 健康导出文件导入（在本机解析，不上传） =================
'use strict';
var extWorkouts = sRead('kinelog_ext_workouts', []); if (!Array.isArray(extWorkouts)) extWorkouts = [];
var WK_ZH = {Running:'跑步',Walking:'步行',Cycling:'骑行',Hiking:'徒步',Swimming:'游泳',Elliptical:'椭圆机',Rowing:'划船',StairClimbing:'爬楼',Stairs:'爬楼梯',
  TraditionalStrengthTraining:'力量训练',FunctionalStrengthTraining:'功能性力量',HighIntensityIntervalTraining:'HIIT',CoreTraining:'核心训练',CrossTraining:'交叉训练',
  MixedCardio:'混合有氧',Yoga:'瑜伽',Pilates:'普拉提',Flexibility:'柔韧训练',Cooldown:'放松整理',Dance:'舞蹈',SocialDance:'舞蹈',JumpRope:'跳绳',Boxing:'拳击',
  Kickboxing:'搏击',MartialArts:'武术',Badminton:'羽毛球',Tennis:'网球',TableTennis:'乒乓球',Basketball:'篮球',Soccer:'足球',Climbing:'攀岩',Skiing:'滑雪',
  DownhillSkiing:'滑雪',Snowboarding:'单板滑雪',MindAndBody:'身心训练',Golf:'高尔夫',Other:'其他运动'};
function wkName(t){ return WK_ZH[t] || t.replace(/([a-z])([A-Z])/g,'$1 $2'); }
function attr(tag, n){ var m = new RegExp('\\s'+n+'="([^"]*)"').exec(tag); return m ? m[1] : null; }

function makeHealthParser(){
  var buf = '', st = {mass:{}, fat:{}, wk:[], records:0};
  function rec(tag){
    var t = attr(tag,'type'); if (!t) return;
    if (t==='HKQuantityTypeIdentifierBodyMass' || t==='HKQuantityTypeIdentifierBodyFatPercentage') {
      var d = (attr(tag,'startDate')||'').slice(0,10), v = parseFloat(attr(tag,'value')), u = attr(tag,'unit')||'';
      if (!d || isNaN(v)) return; st.records++;
      if (t==='HKQuantityTypeIdentifierBodyMass') { if (/lb/.test(u)) v = v*0.45359237; st.mass[d] = +v.toFixed(1); }
      else { if (v <= 1) v = v*100; st.fat[d] = +v.toFixed(1); }
    }
  }
  function workout(block){
    var head = /^<Workout\b[^>]*>/.exec(block); head = head ? head[0] : block;
    var type = (attr(head,'workoutActivityType')||'HKWorkoutActivityTypeOther').replace('HKWorkoutActivityType','');
    var start = attr(head,'startDate')||''; if (!start) return;
    var dur = parseFloat(attr(head,'duration'))||0, du = attr(head,'durationUnit')||'min'; if (du==='s') dur /= 60; if (du==='hr'||du==='h') dur *= 60;
    var km = parseFloat(attr(head,'totalDistance')), ku = attr(head,'totalDistanceUnit')||'km';
    var kc = parseFloat(attr(head,'totalEnergyBurned')), cu = attr(head,'totalEnergyBurnedUnit')||'kcal';
    var re = /<WorkoutStatistics\b[^>]*>/g, m;
    while ((m = re.exec(block))) {
      var ty = attr(m[0],'type')||'', sum = parseFloat(attr(m[0],'sum')), un = attr(m[0],'unit')||'';
      if (isNaN(sum)) continue;
      if (/ActiveEnergyBurned/.test(ty) && isNaN(kc)) { kc = sum; cu = un; }
      if (/Distance(WalkingRunning|Cycling|Swimming|DownhillSnowSports)/.test(ty) && isNaN(km)) { km = sum; ku = un; }
    }
    if (!isNaN(km)) { if (ku==='mi') km *= 1.609344; else if (ku==='m') km /= 1000; }
    if (!isNaN(kc) && /kJ/i.test(cu)) kc /= 4.184;
    st.wk.push({date:start.slice(0,10), time:start.slice(11,16), type:type, min:Math.round(dur), km:isNaN(km)?null:+km.toFixed(2), kcal:isNaN(kc)?null:Math.round(kc), src:(attr(head,'sourceName')||'').slice(0,40), key:start+'|'+type});
  }
  function scan(final){
    var i = 0, out = 0, r = buf.indexOf('<Record '), w = buf.indexOf('<Workout ');
    for (;;) {
      if (r >= 0 && r < i) r = buf.indexOf('<Record ', i);
      if (w >= 0 && w < i) w = buf.indexOf('<Workout ', i);
      if (r < 0 && w < 0) break;
      if (w >= 0 && (r < 0 || w < r)) {
        var gt = buf.indexOf('>', w); if (gt < 0) break;
        var selfClose = buf.charAt(gt-1) === '/', end;
        if (selfClose) end = gt+1; else { var c = buf.indexOf('</Workout>', gt); if (c < 0) break; end = c+10; }
        workout(buf.slice(w, end)); i = out = end;
      } else {
        var g2 = buf.indexOf('>', r); if (g2 < 0) break;
        rec(buf.slice(r, g2+1)); i = out = g2+1;
      }
    }
    buf = final ? '' : buf.slice(out);
    if (buf.length > 4000000) buf = buf.slice(-200000);
  }
  return {
    push: function(t){ buf += t; if (buf.length > 400000) scan(false); },
    end: function(){ scan(true); return st; }
  };
}
function loadScript(src){ return new Promise(function(res, rej){ if (window.fflate) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function(){ rej(new Error('解压组件加载失败，请联网后重试')); }; document.head.appendChild(s); }); }
function healthStatus(t){ var el = $('healthStatus'); if (el) el.innerHTML = t; }
function pump(file, onChunk){
  var reader = file.stream().getReader(), read = 0;
  return (function next(){ return reader.read().then(function(r){
    if (r.done) return; read += r.value.length;
    healthStatus('正在读取… '+Math.min(99, Math.round(read/file.size*100))+'%');
    onChunk(r.value); return new Promise(function(z){ setTimeout(z, 0); }).then(next);
  }); })();
}
function importHealth(ev){
  var file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
  var parser = makeHealthParser(), dec = new TextDecoder('utf-8');
  healthStatus('准备读取「'+esc(file.name)+'」…');
  var job;
  if (/\.zip$/i.test(file.name)) {
    job = loadScript('js/vendor/fflate.min.js').then(function(){
      return new Promise(function(res, rej){
        var uz = new fflate.Unzip(), found = false, done = false;
        uz.register(fflate.UnzipInflate);
        uz.onfile = function(f){
          if (found || !/(^|\/)export\.xml$/i.test(f.name)) return;
          found = true;
          f.ondata = function(err, chunk, fin){ if (err) { rej(err); return; } parser.push(dec.decode(chunk, {stream:!fin})); if (fin) { done = true; res(); } };
          f.start();
        };
        pump(file, function(c){ uz.push(c); }).then(function(){ uz.push(new Uint8Array(0), true); setTimeout(function(){ if (!done) rej(new Error(found ? '压缩包没能完整解压' : '压缩包里没有找到 export.xml')); }, 300); }).catch(rej);
      });
    });
  } else {
    job = pump(file, function(c){ parser.push(dec.decode(c, {stream:true})); }).then(function(){ parser.push(dec.decode()); });
  }
  job.then(function(){ applyHealth(parser.end()); }).catch(function(e){
    healthStatus('<span style="color:var(--danger)">导入失败：'+esc(e.message||e)+'</span><br>可以先在 iPhone「文件」App 里点一下压缩包解压，再选择里面的 <b>export.xml</b>。');
  });
}
function applyHealth(st){
  var addW = 0, addF = 0;
  Object.keys(st.mass).forEach(function(d){ var o = bodyOn(d); if (!o) { weights.push({date:d, weight:st.mass[d], note:'Apple 健康'}); addW++; } });
  Object.keys(st.fat).forEach(function(d){ var o = bodyOn(d); if (o && !o.fat) { o.fat = st.fat[d]; addF++; } });
  weights.sort(function(a,b){ return a.date.localeCompare(b.date); }); sWrite('kinelog_weights', weights);
  var have = {}; extWorkouts.forEach(function(w){ have[w.key] = 1; }); var addK = 0;
  st.wk.forEach(function(w){ if (!have[w.key]) { extWorkouts.push(w); have[w.key] = 1; addK++; } });
  extWorkouts.sort(function(a,b){ return (b.date+b.time).localeCompare(a.date+a.time); }); sWrite('kinelog_ext_workouts', extWorkouts);
  healthStatus('✅ 导入完成：新增体重 <b>'+addW+'</b> 天、体脂率 <b>'+addF+'</b> 条、运动记录 <b>'+addK+'</b> 次'+(st.wk.length-addK>0?'（另有 '+(st.wk.length-addK)+' 次之前已导入）':'')+'。已有的手动记录不会被覆盖。');
  toast('Apple 健康数据已导入'); renderMe();
}
function extOn(d){ return extWorkouts.filter(function(w){ return w.date===d; }); }
function wkLine(w){ return [w.min?w.min+' 分钟':'', w.km?w.km+' km':'', w.kcal?w.kcal+' kcal':''].filter(Boolean).join(' · '); }
function renderExt(){
  var el = $('extList'); if (!el) return;
  if (!extWorkouts.length) { el.innerHTML = '<div class="note">还没有导入。导入后，Apple Watch / iPhone 记录的跑步、骑行、力量训练等会显示在这里，也会出现在「今天」页。</div>'; return; }
  var now = new Date(), ym = now.getFullYear()+'-'+pad2(now.getMonth()+1), mon = extWorkouts.filter(function(w){ return w.date.slice(0,7)===ym; });
  var sum = function(a,k){ return a.reduce(function(s,w){ return s+(w[k]||0); }, 0); };
  var runKm = sum(mon.filter(function(w){ return w.type==='Running'; }), 'km');
  el.innerHTML = '<div class="grid2" style="margin-bottom:10px">'+kv('本月运动', mon.length+' 次', '')+kv('本月时长', Math.round(sum(mon,'min'))+' 分钟', '')+kv('本月跑步', runKm.toFixed(1)+' km', '')+kv('本月消耗', Math.round(sum(mon,'kcal'))+' kcal', '活动能量')+'</div>'
    + extWorkouts.slice(0, 30).map(function(w){ return '<div class="bodyrow"><div class="row-between"><b>'+wkName(w.type)+'</b><span class="small muted">'+w.date+' '+(w.time||'')+'</span></div><div class="small muted">'+wkLine(w)+(w.src?' · '+esc(w.src):'')+'</div></div>'; }).join('')
    + (extWorkouts.length>30 ? '<div class="note" style="margin-top:6px">只显示最近 30 次，共 '+extWorkouts.length+' 次。</div>' : '');
}
