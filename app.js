(function(){
"use strict";
var CFG=window.PK_CONFIG||{},Z=window.ZJ,L=Z.LEAGUES;
var DIVN={D:'D-1Gの部',S:'S-1Gの部'},DIVSH={D:'D-1G',S:'S-1G'},DIVNOTE={D:'小学3〜6年生女子・32チーム・8リーグ',S:'シニア女子・20チーム・5リーグ'};
var COURTS=['A','B','C','D'],LKEYS=Object.keys(L),LK={D:LKEYS.filter(function(k){return L[k].div==='D'}),S:LKEYS.filter(function(k){return L[k].div==='S'})};
var EVENT_DAY=new Date(2026,11,13);
var P='zj13';

/* ---------- 試合データ ---------- */
var NO={},CODE={};
LKEYS.forEach(function(k){L[k].t.forEach(function(n,i){var o={n:n,k:k,i:i+1,code:k+(i+1),no:L[k].no+i};NO[o.no]=o;CODE[o.code]=o})});
var PM=[];
Z.SLOTS.forEach(function(sl,si){COURTS.forEach(function(c,ci){var p=sl[ci+1];if(!p)return;var a=NO[p[0]],b=NO[p[1]];
  PM.push({key:'p'+(si+1)+c,kind:'pre',row:si+1,court:c,time:sl[0],ca:a.code,cb:b.code,a:a.n,b:b.n,lg:a.k,div:L[a.k].div})})});
var TD={};Z.TOUR.forEach(function(t){t.c=t.id[0];TD[t.id]=t});
var NPRE=Z.SLOTS.length,NROW=27;
function fr(n){return Z.FROM[n]||''}
var REG=[['東北','#2F80ED',['宮城','福島','東北']],['関東','#E0457B',['茨城','栃木','埼玉','千葉','東京','神奈川','関東']],['北信越','#0E9F8E',['新潟','富山','石川','福井','長野','北信越']],['東海','#E8730C',['岐阜','静岡','愛知','三重','東海']],['関西','#8E44AD',['京都','大阪','兵庫','和歌山','関西']],['中国','#D64545',['鳥取','島根','岡山','広島','山口','中国']],['四国','#5E9E1E',['徳島','四国']],['九州','#8B5A2B',['長崎','鹿児島','沖縄','九州']],['推薦','#5B6B85',['協会推薦']]];
function pfShort(p){return p.replace(/ブロック/,'').replace(/^(.+?)(県|府|都)$/,'$1').replace('協会推薦','推薦')}
function pfColor(p){for(var i=0;i<REG.length;i++)for(var k=0;k<REG[i][2].length;k++)if(p.indexOf(REG[i][2][k])===0)return REG[i][1];return '#5B6B85'}
function pfc(n){var p=fr(n);return p?'<i class="pfc" style="--c:'+pfColor(p)+'">'+esc(pfShort(p))+'</i>':''}
function nmCls(n){var l=est(n,1);return l>11?' xl':l>8.6?' lg':''}
function teamDiv(n){for(var k in L)if(L[k].t.indexOf(n)>=0)return L[k].div;return ''}

/* ---------- 状態 ---------- */
var state={scores:{},adj:{},draw:{},ig:[]},sb=null,cred=null,loaded=false,online=false,loadError='',VIS=null,lastSync='';
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
try{cred=JSON.parse(ls(P+'-cred')||'null')}catch(e){cred=null}
var tab=ss(P+'-tab')||'top',ldiv=ls(P+'-ldiv')||'D',tdiv=ls(P+'-tdiv')||'D',pick=ls(P+'-team')||'',sdiv=ls(P+'-sdiv')||'',ecourt=ss(P+'-ec')||'',efil=ss(P+'-efil')||'all';
if(pick&&!teamDiv(pick))pick='';
function isAdmin(){return !!cred}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function sc(k){var v=state.scores[k];return v&&typeof v.a==='number'&&typeof v.b==='number'?v:null}
function parseW(o){if(o&&typeof o.w==='string'&&o.w.indexOf('|')>0){var p=o.w.split('|');o.w=p[0];o.fa=+p[1];o.fb=+p[2]}return o}
function winA(v){if(!v)return null;if(v.fa!=null&&v.fb!=null&&v.fa!==v.fb)return v.fa>v.fb;return v.a>v.b?true:v.b>v.a?false:(v.w==='a'?true:v.w==='b'?false:null)}
/* 3セットマッチ（準決勝・決勝）：t{ID}s1〜s3 */
function setV(id){var sets=[1,2,3].map(function(i){return sc('t'+id+'s'+i)}),wa=0,wb=0;
  sets.forEach(function(v){var aw=winA(v);if(aw===true)wa++;else if(aw===false)wb++});
  if(!sets[0])return null;return {a:wa,b:wb,sets:sets,done:wa>=2||wb>=2}}
function tv(d){if(d.sets){var f=setV(d.id);return f&&f.done?{a:f.a,b:f.b,sets:f.sets,set:true}:null}return sc('t'+d.id)}

/* ---------- 計算 ---------- */
function compute(){
  var st={},h2h={},cnt={},fin={};
  LKEYS.forEach(function(k){cnt[k]=0;fin[k]=0;L[k].t.forEach(function(n,i){st[k+(i+1)]={code:k+(i+1),n:n,lg:k,div:L[k].div,no:L[k].no+i,p:0,w:0,l:0,d:0,pts:0,inn:0,opp:0}})});
  var played={D:0,S:0},total={D:0,S:0};
  PM.forEach(function(m){cnt[m.lg]++;total[m.div]++;var v=sc(m.key);if(!v)return;fin[m.lg]++;played[m.div]++;
    var a=st[m.ca],b=st[m.cb];a.p++;b.p++;a.inn+=v.a;a.opp+=v.b;b.inn+=v.b;b.opp+=v.a;
    if(v.a>v.b){a.w++;b.l++}else if(v.b>v.a){b.w++;a.l++}else{a.d++;b.d++}
    h2h[m.ca+'|'+m.cb]=[v.a,v.b];h2h[m.cb+'|'+m.ca]=[v.b,v.a]});
  Object.keys(st).forEach(function(k){var r=st[k];r.pts=r.w*2+r.d});
  function hh(x,y){var r=h2h[x.code+'|'+y.code];return r&&r[0]!==r[1]?(r[0]>r[1]?-1:1):0}
  function cmp(x,y){return (y.pts-x.pts)||(y.inn-x.inn)||hh(x,y)||(x.opp-y.opp)}
  var lg={},ldone={};
  LKEYS.forEach(function(k){
    var arr=L[k].t.map(function(_,i){return st[k+(i+1)]});
    arr.sort(function(x,y){return cmp(x,y)||((+state.adj[y.code]||0)-(+state.adj[x.code]||0))||(x.no-y.no)});
    arr.forEach(function(r,i){r.rank=i+1;r.tied=r.p>0&&arr.some(function(o){return o!==r&&!cmp(o,r)&&!((+state.adj[o.code]||0)-(+state.adj[r.code]||0))})});
    ldone[k]=cnt[k]>0&&fin[k]===cnt[k];lg[k]=arr});
  /* ワイルドカード：S-1G各リーグ3位の上位2チーム（勝点→味方内野→相手内野） */
  var wcl=LK.S.map(function(k){return lg[k][2]}),wcAll=LK.S.every(function(k){return ldone[k]});
  wcl.sort(function(x,y){return (y.pts-x.pts)||(y.inn-x.inn)||(x.opp-y.opp)||((+state.adj['wc'+y.code]||0)-(+state.adj['wc'+x.code]||0))});
  wcl.forEach(function(r,i){r.wcRank=i+1;r.wcTied=wcAll&&wcl.some(function(o){return o!==r&&o.pts===r.pts&&o.inn===r.inn&&o.opp===r.opp&&!((+state.adj['wc'+o.code]||0)-(+state.adj['wc'+r.code]||0))})});
  if(wcAll)wcl.slice(0,2).forEach(function(r){r.wc=true});
  var T={};
  function seedTeam(code){
    var m=/^([A-M])@(\d)$/.exec(code);if(m)return ldone[m[1]]?lg[m[1]][+m[2]-1].n:null;
    m=/^T(\d+)$/.exec(code);if(m){var k=state.draw[code];return k&&ldone[k]?lg[k][0].n:null}
    m=/^WC([12])$/.exec(code);if(m)return wcAll?wcl[+m[1]-1].n:null;
    m=/^W:(\w+)$/.exec(code);if(m){var t=T[m[1]];return t&&t.win||null}
    return null}
  Z.TOUR.forEach(function(d){var o={id:d.id,d:d,a:seedTeam(d.a),b:seedTeam(d.b),v:tv(d)};
    if(o.a&&o.b&&o.v){var aw=winA(o.v);if(aw!==null){o.aw=aw;o.win=aw?o.a:o.b;o.lose=aw?o.b:o.a}}
    if(d.sets){o.sv=setV(d.id)}
    T[d.id]=o});
  var FIN={};
  ['D','S'].forEach(function(dv){var R=T[Z.ROOT[dv]],sf=[TD[Z.ROOT[dv]].a,TD[Z.ROOT[dv]].b].map(function(c){return T[c.slice(2)]});
    var qf=[];sf.forEach(function(s){[s.d.a,s.d.b].forEach(function(c){qf.push(T[c.slice(2)])})});
    FIN[dv]={win:R.win||null,run:R.lose||null,third:sf.map(function(s){return s.lose||null}),best8:qf.map(function(q){return q.lose||null}),done:!!R.win}});
  return {st:st,lg:lg,ldone:ldone,wcl:wcl,wcAll:wcAll,T:T,FIN:FIN,played:played,total:total,h2h:h2h};
}
function seedLabel(code,short){
  if(!code)return '';var m=/^([A-M])@(\d)$/.exec(code);if(m)return m[1]+'リーグ'+m[2]+'位';
  m=/^T(\d+)$/.exec(code);if(m){var k=state.draw[code];return k?k+'リーグ1位':(short?'抽選 '+code:'1位抽選枠 '+code)}
  m=/^WC([12])$/.exec(code);if(m)return 'ワイルドカード'+(m[1]==='1'?'①':'②');
  m=/^W:(\w+)$/.exec(code);if(m)return m[1]+'の勝者';return code}
function tourMatches(C){return Z.TOUR.map(function(d){var t=C.T[d.id];return {key:'t'+d.id,kind:'tour',id:d.id,row:d.row,court:d.c,time:Z.TTIME[d.row]||'',a:t.a,b:t.b,pa:seedLabel(d.a),pb:seedLabel(d.b),div:d.div,r:d.r,sets:!!d.sets,t:t}})}
function teamStatus(C,n){var dv=teamDiv(n),F=C.FIN[dv];
  if(F.win===n)return '優勝';if(F.run===n)return '準優勝';if(F.third.indexOf(n)>=0)return '第3位';if(F.best8.indexOf(n)>=0)return 'ベスト8';
  var r=null;Object.keys(C.st).forEach(function(k){if(C.st[k].n===n)r=C.st[k]});
  var inT=Z.TOUR.some(function(d){var t=C.T[d.id];return d.div===dv&&(t.a===n||t.b===n)});
  if(inT){var alive=true;Z.TOUR.forEach(function(d){var t=C.T[d.id];if(t.lose===n)alive=false});return alive?'決勝トーナメント進出':'決勝トーナメント'}
  if(r&&C.ldone[r.lg])return r.lg+'リーグ'+r.rank+'位';return r?r.lg+'リーグ（予選中）':''}

/* ---------- 部品 ---------- */
var ICON={
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>',
  top:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M9 17h6"/></svg>',
  sched:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7.5 4v16M12 4v16M16.5 4v16M3 9h18"/></svg>',
  league:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M3 14.5h18M9 4v16"/></svg>',
  tour:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h5v5H3M3 14h5v5H3M8 7.5h3v9H8M11 12h4"/><path d="M15 9h6v6h-6z"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></svg>',
  entry:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',
  menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>',
  reload:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/></svg>'
};
var SUBT=['info','past','support','sns'];
var CC={A:'#F15A24',B:'#2453B8',C:'#F59E1B',D:'#1E9BD7'};
function seg(id,cur,items){return '<div class="seg" role="group">'+items.map(function(x){return '<button type="button" data-seg="'+id+'" data-v="'+x[0]+'" class="s-'+(x[0]||'all')+'" aria-pressed="'+(cur===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'}
function teamOpts(lbl){return '<option value="">'+(lbl||'チームを選ぶ')+'</option>'+['D','S'].map(function(d){return '<optgroup label="'+DIVN[d]+'">'+LK[d].map(function(k){return L[k].t.map(function(n){return '<option value="'+esc(n)+'"'+(pick===n?' selected':'')+'>'+esc(n)+'（'+esc(fr(n))+'）</option>'}).join('')}).join('')+'</optgroup>'}).join('')}
function daysLeft(){var now=new Date(),t=new Date(now.getFullYear(),now.getMonth(),now.getDate());return Math.round((EVENT_DAY-t)/864e5)}
function countChip(){var n=daysLeft();if(n>0)return '<span class="count">大会まで あと<b>'+n+'</b>日</span>';if(n===0)return '<span class="count live"><i></i>本日開催・速報中</span>';return '<span class="count">ご声援ありがとうございました</span>'}
function sparks(){var h='';for(var i=0;i<18;i++)h+='<i class="spark" style="left:'+(3+i*5.4).toFixed(1)+'%;--t:'+(2.4+(i%5)*.55).toFixed(2)+'s;--dl:-'+(i*.41).toFixed(2)+'s;--dx:'+((i%3-1)*22)+'px"></i>';return h}
function vMark(v,side){return v&&!v.set&&v.a===v.b&&winA(v)===(side==='a')?'<span class="vp">V</span>':''}
function scoreTxt(v,side){if(!v)return '–';if(v.set)return v[side];if(v.a===v.b&&v.fa!=null)return '<s>'+v[side]+'</s>'+(side==='a'?v.fa:v.fb);return v[side]}
function setLine(sets){return sets.map(function(x,i){if(!x)return '';var tie=x.a===x.b&&x.fa!=null;return '<span><em>第'+(i+1)+'S</em>'+(tie?'<s>'+x.a+'-'+x.b+'</s>'+x.fa+'-'+x.fb+'<i>V</i>':x.a+'-'+x.b)+'</span>'}).join('')}

/* ---------- 試合カード ---------- */
function matchCard(m,opt){
  opt=opt||{};var v=null,aw=null,sv=null;
  if(m.kind==='pre'){v=sc(m.key);aw=v?(v.a>v.b?true:v.b>v.a?false:null):null}
  else{v=m.t.v;aw=m.t.aw===undefined?null:m.t.aw;sv=m.t.sv}
  var hl=pick&&(m.a===pick||m.b===pick);
  function row(n,ph,side){var w=aw===(side==='a');
    return '<div class="mr'+(w?' w':'')+(pick&&n===pick?' me':'')+'"><span class="tn'+(n?'':' ph')+'">'+(n?pfc(n)+'<span class="nm">'+esc(n)+'</span>':esc(ph||'未確定'))+'</span><b class="sc">'+(v?scoreTxt(v,side):(sv&&!sv.done?'<small>'+sv[side]+'</small>':'–'))+'</b>'+(v?vMark(v,side):'')+'</div>'}
  var tag=m.kind==='pre'?m.lg+'リーグ':esc(m.r)+(m.sets?'・3セット':'');
  var live=!v&&m.a&&m.b&&sv&&sv.sets.some(Boolean);
  return '<div class="mc '+m.div+(hl?' hl':'')+(opt.now?' now':'')+'"><div class="mh">'+(opt.court?'<i class="cb" style="--cc:'+CC[m.court]+'">'+m.court+'</i>':'')+'<span class="dv '+m.div+'">'+DIVSH[m.div]+'</span><span class="tg">'+tag+(m.kind==='tour'?'<small>'+m.id+'</small>':'')+'</span>'+(opt.time&&m.time?'<span class="tm">'+m.time+'</span>':'')+(opt.now?'<span class="pill">次</span>':'')+(live?'<span class="pill lv">セット進行中</span>':'')+'</div>'+
    row(m.a,m.pa,'a')+row(m.b,m.pb,'b')+
    (m.kind==='pre'&&v&&v.a===v.b?'<div class="mx">引き分け</div>':'')+
    (m.kind==='tour'&&v&&!v.set&&v.a===v.b&&v.fa!=null?'<div class="mx">時間終了 '+v.a+'-'+v.b+' → Vポイント → '+v.fa+'-'+v.fb+'</div>':'')+
    (sv?'<div class="sets">'+setLine(sv.sets)+'</div>':'')+'</div>';
}
function nextKeys(all){var n={};COURTS.forEach(function(c){for(var i=0;i<all.length;i++){var m=all[i];if(m.court!==c)continue;var done=m.kind==='pre'?!!sc(m.key):!!m.t.v;if(!done){n[m.key]=1;break}}});return n}

/* ---------- トップ ---------- */
function hero(){
  return '<section class="hero">'+sparks()+'<div class="hero-in"><img class="lg" src="img/logo.webp" alt="ALL-JAPAN GIRLS DODGEBALL CHAMPIONSHIPS 2026 KANSAI" width="1000" height="789">'+
   '<p class="ed">第13回</p><h1>全日本女子総合<br>ドッジボール選手権</h1><p class="when"><b>2026.12.13</b> SUN<span>｜</span>滋賀ダイハツアリーナ</p>'+countChip()+
   '<button type="button" class="btn share" data-share>'+ICON.share+'このページをシェア</button></div></section>';
}
function champCard(C,d){var F=C.FIN[d];
  var sp='';for(var i=0;i<8;i++)sp+='<i style="left:'+(6+i*12)+'%;top:'+(i%2?16:72)+'%;animation-delay:-'+(i*.37).toFixed(2)+'s"></i>';
  return '<div class="champ '+d+'"><h3><span class="dv '+d+'">'+DIVN[d]+'</span>'+(F.done?'<span class="fix">確定</span>':'')+'</h3>'+
   '<div class="win"><div class="tw">'+sp+'</div><div class="wl"><span class="cr">👑</span><small>優勝</small></div><div class="wr">'+(F.win?pfc(F.win):'')+'<b>'+(F.win?esc(F.win):'<span class="ph">決勝戦のあとに表示</span>')+'</b>'+'</div></div>'+
   '<ol class="places"><li class="p2"><span class="pl"><i class="md">2</i>準優勝</span><span>'+(F.run?pfc(F.run)+'<span class="pn2">'+esc(F.run)+'</span>':'<span class="ph">未確定</span>')+'</span></li>'+
   F.third.map(function(n){return '<li class="p3"><span class="pl"><i class="md">3</i>第3位</span><span>'+(n?pfc(n)+'<span class="pn2">'+esc(n)+'</span>':'<span class="ph">未確定</span>')+'</span></li>'}).join('')+'</ol>'+
   (F.best8.some(Boolean)?'<p class="best8">ベスト8：'+F.best8.filter(Boolean).map(function(n){return '<b>'+esc(n)+'</b>'}).join('・')+'</p>':'')+'</div>'}
function liveBoard(C){
  var all=PM.concat(tourMatches(C)).sort(function(a,b){return a.row-b.row||(a.court<b.court?-1:1)}),nx=nextKeys(all);
  var list=COURTS.map(function(c){return all.filter(function(m){return nx[m.key]&&m.court===c})[0]||null});
  var doneN=C.played.D+C.played.S,totalN=C.total.D+C.total.S;
  var tdone=Z.TOUR.filter(function(d){return C.T[d.id].win}).length;
  if(!list.some(Boolean)&&tdone===Z.TOUR.length)return '';
  return '<div class="card live-b"><h2>各コート試合結果速報</h2><p class="note">A〜Dコートで進行中・次に行う試合です。予選 '+doneN+' / '+totalN+' 試合、決勝トーナメント '+tdone+' / '+Z.TOUR.length+' 試合が終了。</p><div class="lb">'+
   list.map(function(m,i){var c=COURTS[i];if(!m)return '<div class="mc empty"><div class="mh"><i class="cb" style="--cc:'+CC[c]+'">'+c+'</i>このコートの試合は終了</div></div>';return matchCard(m,{court:true,time:true})}).join('')+'</div></div>'}
function viewTop(C){
  var h=hero();
  h+=liveBoard(C);
  h+='<div class="champs">'+champCard(C,'D')+champCard(C,'S')+'</div>';
  h+='<div class="card"><h2>チームで探す</h2><select id="pick" class="sel" aria-label="チームを選ぶ">'+teamOpts()+'</select>'+(pick?teamCard(C,pick):'<p class="note">チームを選ぶと、予選リーグの成績と、そのチームの全試合（コート・時刻・結果）をまとめて表示します。選んだチームは他のページでも光ります。</p>')+'</div>';
  return h;
}
function teamCard(C,n){
  var r=null;Object.keys(C.st).forEach(function(k){if(C.st[k].n===n)r=C.st[k]});if(!r)return '';
  var ms=PM.filter(function(m){return m.a===n||m.b===n}).concat(tourMatches(C).filter(function(m){return m.a===n||m.b===n}));
  var h='<div class="teamcard"><div class="rec"><span>代表<b>'+pfc(n)+'</b></span><span>現在<b>'+esc(teamStatus(C,n))+'</b></span><span>'+r.lg+'リーグ<b>'+(r.p?r.rank+'位':'–')+'</b></span><span>勝点<b>'+r.pts+'</b></span><span>'+r.w+'勝'+r.d+'分'+r.l+'敗<b>'+r.inn+'</b><small>内野計</small></span></div>';
  h+='<div class="mlist">'+ms.map(function(m){return '<div class="tw-i"><p class="tw-h"><b>'+m.court+'コート</b> '+(m.time||'')+(m.kind==='pre'?'・第'+m.row+'試合':'')+'</p>'+matchCard(m)+'</div>'}).join('')+'</div></div>';
  return h;
}

/* ---------- 進行（4コート） ---------- */
function cell(m,nx){
  var cb='<i class="cb" style="--cc:'+CC[m?m.court:'A']+'">'+(m?m.court:'')+'</i>';
  if(!m)return '<div class="sc-cell empty">—</div>';
  var dim=(sdiv&&m.div!==sdiv);
  return '<div class="sc-cell'+(dim?' dim':'')+'">'+matchCard(m,{court:true,now:nx[m.key]})+'</div>';
}
function viewSched(C){
  var tm=tourMatches(C),all=PM.concat(tm).sort(function(a,b){return a.row-b.row||(a.court<b.court?-1:1)}),nx=nextKeys(all);
  var h='<div class="vh"><h2>試合進行（4コート）</h2><p class="note">A・B・C・Dの4コートで同時に進行します。予選リーグと準々決勝までは5分1セットマッチ、準決勝・決勝は5分3セットマッチ（2セット先取）。数字は試合終了時の内野人数です。当日の進行状況により時刻が変わることがあります。</p>'+
   seg('sdiv',sdiv,[['','すべて'],['D','D-1G'],['S','S-1G']])+'<select id="pick" class="sel" aria-label="チームを選んで光らせる">'+teamOpts('チームを選んで試合を光らせる')+'</select></div>';
  h+='<div class="sc-grid"><div class="sc-corner">時刻</div>'+COURTS.map(function(c){return '<div class="sc-court" style="--cc:'+CC[c]+'">'+c+'コート</div>'}).join('');
  for(var n=1;n<=NROW;n++){
    var row=all.filter(function(m){return m.row===n});if(!row.length)continue;
    if(n===1)h+='<div class="sc-sep"><span>9:00 開会式</span>予選リーグ</div>';
    if(n===21)h+='<div class="sc-sep"><span>13:17 予選リーグ終了</span>昼休憩・D-1G／S-1G 各リーグ1位チームの抽選会 → 決勝トーナメント</div>';
    if(n===26)h+='<div class="sc-sep"><span>15:20</span>準決勝（5分3セットマッチ）</div>';
    if(n===27)h+='<div class="sc-sep"><span>15:50</span>決勝（5分3セットマッチ）</div>';
    var tt=n<=NPRE?Z.SLOTS[n-1][0]:Z.TTIME[n],ball=n<=NPRE?Z.BALL[n-1]:Z.TBALL[n];
    var by={};row.forEach(function(m){by[m.court]=m});
    var show=!pick||row.some(function(m){return m.a===pick||m.b===pick});
    h+='<div class="sc-slot'+(show?'':' far')+'"><div class="sc-no"><b>'+tt+'</b><small>'+(n<=NPRE?'予選'+n:'決勝T')+'</small><small class="ball">'+ball+'</small></div>'+COURTS.map(function(c){return cell(by[c]||null,nx)}).join('')+'</div>';
  }
  h+='<div class="sc-sep end"><span>16:30</span>閉会式　→　17:00 閉会式終了・選手解散</div></div>';
  return h;
}

/* ---------- 予選リーグ ---------- */
function adjBtn(code){var a=+state.adj[code]||0;return '<span class="adj"><button type="button" class="mini" data-adj="'+code+'" data-d="0.1">上にする</button>'+(a?'<button type="button" class="mini" data-adj="'+code+'" data-d="0">戻す</button>':'')+'</span>'}
function viewLeague(C){
  var d=ldiv,nums='①②③④';
  var h='<div class="vh"><h2>予選リーグ</h2>'+seg('ldiv',d,[['D','D-1Gの部'],['S','S-1Gの部']])+'<p class="note">'+DIVN[d]+'（'+DIVNOTE[d]+'）　'+C.played[d]+' / '+C.total[d]+' 試合終了。勝ち2点・引き分け1点・負け0点。勝点が同じときは ①味方内野人数の合計が多い ②直接対決の勝者 ③相手内野人数の合計が少ない の順で決めます。<b>各リーグ上位2チーム</b>が決勝トーナメントへ'+(d==='S'?'。さらに<b>各リーグ3位のうち上位2チーム</b>がワイルドカードで進出':'')+'。</p></div><div class="grid2">';
  LK[d].forEach(function(k){
    var arr=C.lg[k],ts=L[k].t,dn=C.ldone[k];
    h+='<div class="card lgc '+d+'"><h3><span class="lgk">'+k+'</span>リーグ'+(dn?'<span class="fix">確定</span>':'')+'</h3><div class="tbl-wrap"><table class="st"><colgroup><col style="width:30px"><col><col style="width:24px"><col style="width:24px"><col style="width:24px"><col style="width:34px"><col style="width:32px"><col style="width:34px"></colgroup><thead><tr><th>順位</th><th class="name">チーム</th><th>勝</th><th>分</th><th>負</th><th>勝点</th><th>内野</th><th>相手<br>内野</th></tr></thead><tbody>'+
     arr.map(function(r){var on=r.p>0;return '<tr class="'+(dn&&r.rank<=2?'adv':'')+(dn&&r.wc?' wcr':'')+(pick===r.n?' hl':'')+'"><td class="rk'+(on&&r.rank===1?' rk1':'')+'">'+(on?r.rank:'–')+'</td><td class="name"><div class="n2">'+pfc(r.n)+(r.wc?'<span class="tag">WC</span>':'')+(r.tied?'<span class="tie">同点・本部判断</span>':'')+(isAdmin()&&r.tied?adjBtn(r.code):'')+'</div><div class="n1"><span class="lnm'+nmCls(r.n)+'">'+esc(r.n)+'</span></div></td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td><b>'+r.pts+'</b></td><td>'+r.inn+'</td><td>'+r.opp+'</td></tr>'}).join('')+'</tbody></table></div>';
    h+='<div class="tbl-wrap"><table class="mxt"><colgroup><col><col style="width:15%"><col style="width:15%"><col style="width:15%"><col style="width:15%"></colgroup><thead><tr><th class="name">対戦</th>'+ts.map(function(_,i){return '<th>'+nums[i]+'</th>'}).join('')+'</tr></thead><tbody>'+
     ts.map(function(a,i){var ca=k+(i+1);return '<tr><td class="name"><span class="no">'+nums[i]+'</span><span class="lnm'+nmCls(a)+'">'+esc(a)+'</span></td>'+ts.map(function(_,j){var cb=k+(j+1);if(i===j)return '<td class="diag"></td>';var v=C.h2h[ca+'|'+cb];
       if(!v){var m=PM.filter(function(x){return (x.ca===ca&&x.cb===cb)||(x.ca===cb&&x.cb===ca)})[0];return '<td><small class="pend">'+(m?m.time:'')+'</small></td>'}
       return '<td><span class="'+(v[0]>v[1]?'o':v[0]<v[1]?'x':'d')+'">'+(v[0]>v[1]?'〇':v[0]<v[1]?'×':'△')+'</span><small>'+v[0]+'-'+v[1]+'</small></td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div></div>';
  });
  h+='</div>';
  if(d==='S'){h+='<div class="card S"><h3>ワイルドカード（各リーグ3位の比較）'+(C.wcAll?'<span class="fix">確定</span>':'')+'</h3><p class="note">勝点 → 味方内野人数の合計 → 相手内野人数の合計（少ない方）の順。上位2チームが決勝トーナメントへ（W①・W②）。'+(C.wcAll?'':'S-1Gの全リーグが終わると確定します。')+'</p><div class="tbl-wrap"><table><colgroup><col style="width:12%"><col><col style="width:14%"><col style="width:14%"><col style="width:14%"></colgroup><thead><tr><th>順</th><th class="name">チーム</th><th>勝点</th><th>内野</th><th>相手内野</th></tr></thead><tbody>'+
    C.wcl.map(function(r,i){return '<tr class="'+(r.wc?'wcr':'')+(pick===r.n?' hl':'')+'"><td class="rk">'+(r.p?i+1:'–')+'</td><td class="name"><div class="n2">'+pfc(r.n)+(r.wc?'<span class="tag">W'+(i===0?'①':'②')+'</span>':'')+(r.wcTied?'<span class="tie">同点・本部判断</span>':'')+(isAdmin()&&r.wcTied?adjBtn('wc'+r.code):'')+'<small class="wl">'+r.lg+'リーグ'+(C.ldone[r.lg]?'3位':'3位（暫定）')+'</small></div><div class="n1"><span class="lnm'+nmCls(r.n)+'">'+esc(r.n)+'</span></div></td><td>'+r.pts+'</td><td>'+r.inn+'</td><td>'+r.opp+'</td></tr>'}).join('')+'</tbody></table></div></div>'}
  return h;
}

/* ---------- トーナメント表（SVG） ---------- */
function est(s,z){var l=0;String(s).split('').forEach(function(c){l+=c.charCodeAt(0)>255?z*1.02:(/[A-Z0-9]/.test(c)?z*0.66:z*0.56)});return l}
function fitText(x,y,t,z,maxw,cls,anchor){var s=z;while(s>5.5&&est(t,s)>maxw)s-=0.25;return '<text x="'+x+'" y="'+y+'" font-size="'+s+'"'+(anchor?' text-anchor="'+anchor+'"':'')+(cls?' class="'+cls+'"':'')+'>'+esc(t)+'</text>'}
function line(p,k){var col=k==='win'||k==='reach'?'var(--path-win)':'var(--path-none)';return '<polyline'+(k==='win'?' class="glow"':'')+' points="'+p+'" fill="none" stroke="'+col+'" stroke-width="'+(k==='win'?4.2:k==='reach'?3.4:1.7)+'" stroke-linejoin="round" stroke-linecap="round"/>'}
function stag(x,y,v){return '<rect class="scbg" x="'+(x-10)+'" y="'+(y-11)+'" width="20" height="14" rx="3"/><text x="'+x+'" y="'+y+'" font-size="10" text-anchor="middle" class="sct">'+v+'</text>'}
function bracket(C,d){
  var T=C.T,root=Z.ROOT[d];
  function build(code){var m=/^W:(\w+)$/.exec(code);if(m){var x=TD[m[1]];return {id:m[1],k:[build(x.a),build(x.b)]}}return {seed:code}}
  var tree={id:root,k:[build(TD[root].a),build(TD[root].b)]},leaves=[];
  (function walk(n){if(n.seed)leaves.push(n);else n.k.forEach(walk)})(tree);
  var RORD=['1回戦','準々決勝','準決勝','決勝'];
  var W=470,boxW=146,champW=86,colW=(W-boxW-champW-26)/4,gap=37,top=12;
  leaves.forEach(function(l,i){l.y=top+18+i*gap});
  (function pos(n){if(n.seed){n.x=boxW;return}n.k.forEach(pos);n.y=(n.k[0].y+n.k[1].y)/2;n.x=boxW+(RORD.indexOf(TD[n.id].r)+1)*colW})(tree);
  var h='';
  (function draw(n){if(n.seed)return;var t=T[n.id],dd=TD[n.id];
    n.k.forEach(function(kid,i){var side=i===0?'a':'b',k=null;if(t.aw!==undefined)k=((side==='a')===t.aw)?'win':'lose';
      h+=line(kid.x+','+kid.y+' '+n.x+','+kid.y+' '+n.x+','+n.y,null);
      if(k==='win')h+=line(kid.x+','+kid.y+' '+n.x+','+kid.y+' '+n.x+','+n.y,'win');else if(k==='lose')h+=line(kid.x+','+kid.y+' '+n.x+','+kid.y,'reach');
      if(t.v){h+=stag(n.x-13,kid.y-3,t.v.set?t.v[side]:(t.v.a===t.v.b&&t.v.fa!=null?(side==='a'?t.v.fa:t.v.fb):t.v[side]));if(!t.v.set&&t.v.a===t.v.b&&winA(t.v)===(side==='a'))h+='<text x="'+(n.x-26)+'" y="'+(kid.y-4)+'" font-size="9" text-anchor="end" class="vtx">'+t.v[side]+'→V</text>'}
      else if(t.sv&&!t.sv.done)h+=stag(n.x-13,kid.y-3,t.sv[side]);
      draw(kid)});
    h+='<text x="'+(n.x+4)+'" y="'+(n.y+12)+'" font-size="8.5" class="sub">'+n.id+(dd.sets?'・3S':'')+'</text>';
    if(t.sv&&n!==tree)t.sv.sets.forEach(function(st,i){if(st)h+='<text x="'+(n.x+4)+'" y="'+(n.y+23+i*10)+'" font-size="8" class="setx">'+(i+1)+') '+st.a+'-'+st.b+(st.a===st.b&&st.fa!=null?'→'+st.fa+'-'+st.fb+'V':'')+'</text>'})})(tree);
  var rt=T[root];
  h+=line(tree.x+','+tree.y+' '+(W-champW-2)+','+tree.y,rt.win?'win':null);
  leaves.forEach(function(l){var nm=null;
    var m=/^([A-M])@(\d)$/.exec(l.seed);if(m&&C.ldone[m[1]])nm=C.lg[m[1]][+m[2]-1].n;
    m=/^T\d+$/.exec(l.seed);if(m){var k=state.draw[l.seed];if(k&&C.ldone[k])nm=C.lg[k][0].n}
    m=/^WC([12])$/.exec(l.seed);if(m&&C.wcAll)nm=C.wcl[+m[1]-1].n;
    var me=pick&&nm===pick;
    h+='<rect class="box'+(nm?' on':'')+(rt.win&&rt.win===nm?' won':'')+(me?' me':'')+'" x="2" y="'+(l.y-15)+'" width="'+(boxW-4)+'" height="30" rx="7"/>'+
      fitText(9,l.y-4,seedLabel(l.seed)+(nm?'・'+fr(nm):''),8,boxW-14,'sub')+fitText(9,l.y+10,nm||'未確定',nm?11:9.5,boxW-16,nm?'tn':'sub')});
  var cy=tree.y;
  h+='<rect class="champ" x="'+(W-champW)+'" y="'+(cy-22)+'" width="'+champW+'" height="44" rx="9"/><text x="'+(W-champW/2)+'" y="'+(cy-7)+'" font-size="9.5" text-anchor="middle" class="champtx">👑 優勝</text>'+fitText(W-champW/2,cy+11,rt.win||'—',11.5,champW-8,'champtx','middle');
  h+='<rect class="runner" x="'+(W-champW)+'" y="'+(cy+28)+'" width="'+champW+'" height="40" rx="9"/><text x="'+(W-champW/2)+'" y="'+(cy+42)+'" font-size="9" text-anchor="middle" class="runtx">準優勝</text>'+fitText(W-champW/2,cy+59,rt.lose||'—',11,champW-8,'runtx','middle');
  var fs=rt.sv;if(fs){h+='<text x="'+(W-champW/2)+'" y="'+(cy+82)+'" font-size="8.5" text-anchor="middle" class="sub">決勝のセット</text>';fs.sets.forEach(function(st,i){if(st)h+='<text x="'+(W-champW/2)+'" y="'+(cy+95+i*11)+'" font-size="9.5" text-anchor="middle" class="setx">'+(i+1)+') '+st.a+'-'+st.b+(st.a===st.b&&st.fa!=null?'→'+st.fa+'-'+st.fb+'V':'')+'</text>'})}
  var hgt=Math.max(top+18+(leaves.length-1)*gap+26,cy+130);
  var defs='<defs><linearGradient id="gch'+d+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB25B"/><stop offset=".55" stop-color="#F15A24"/><stop offset="1" stop-color="#B8380F"/></linearGradient></defs>';
  h=h.replace(/class="champ"/g,'fill="url(#gch'+d+')" class="champ"');
  return '<div class="bk-wrap"><svg class="bk" viewBox="0 0 '+W+' '+hgt+'" role="img" aria-label="'+DIVN[d]+'の決勝トーナメント表">'+defs+h+'</svg></div>';
}
function viewTour(C){
  var d=tdiv,F=C.FIN[d];
  var h='<div class="vh"><h2>決勝トーナメント</h2>'+seg('tdiv',d,[['D','D-1Gの部'],['S','S-1Gの部']])+'<p class="note">'+(d==='D'?'各リーグ1位（8チーム）と2位（8チーム）の16チーム。1位チームの枠（T1〜T15）は予選終了後の抽選で決まります。':'各リーグ1位・2位の10チームとワイルドカード2チームの12チーム。1位チームの枠（T101〜T112）は予選終了後の抽選で決まります。')+'準々決勝までは5分1セットマッチ、準決勝・決勝は5分3セットマッチ（2セット先取）。3位決定戦はなく、準決勝で負けた2チームが第3位です。表の数字は内野人数（3セットマッチは取ったセット数）。</p>'+
   '<div class="legend"><span><i style="background:var(--path-win)"></i>勝ち上がり</span><span><span class="vp">V</span> Vポイントで決着</span></div></div>';
  h+=champCard(C,d);
  h+='<div class="card"><h3><span class="dv '+d+'">'+DIVN[d]+'</span>トーナメント表</h3>'+bracket(C,d)+'</div>';
  var tm=tourMatches(C).filter(function(m){return m.div===d});
  ['1回戦','準々決勝','準決勝','決勝'].forEach(function(r){var list=tm.filter(function(m){return m.r===r});if(!list.length)return;
    h+='<p class="round">'+r+'<small>'+list[0].time+'〜</small></p><div class="mlist">'+list.map(function(m){return matchCard(m,{court:true,time:true})}).join('')+'</div>'});
  return h;
}

/* ---------- 要項 ---------- */
function viewInfo(){
  function ul(a){return '<ul class="rules">'+a.map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul>'}
  return '<div class="card"><h2>大会概要</h2><dl class="info"><dt>大会名</dt><dd>第13回全日本女子総合ドッジボール選手権</dd><dt>期日</dt><dd>2026年12月13日（日）9:00〜17:15<br><span class="note">チーム受付 8:20〜8:35</span></dd><dt>会場</dt><dd>滋賀ダイハツアリーナ<br><span class="note">〒520-2164 滋賀県大津市上田上中野町779番地</span><br><a href="https://www.google.com/maps/search/?api=1&query=%E6%BB%8B%E8%B3%80%E3%83%80%E3%82%A4%E3%83%8F%E3%83%84%E3%82%A2%E3%83%AA%E3%83%BC%E3%83%8A" target="_blank" rel="noopener">Googleマップで開く ↗</a></dd><dt>主催</dt><dd>一般財団法人日本ドッジボール協会</dd><dt>後援・協力</dt><dd><button type="button" class="inl" data-tab="support">ご後援・ご協力の皆様 ›</button></dd><dt>出場</dt><dd>D-1Gの部 32チーム／S-1Gの部 20チーム</dd></dl></div>'+
  '<div class="card"><h2>当日の流れ</h2><ol class="flow">'+[['8:20','開場・チーム受付開始',''],['8:35','受付終了・監督会議（Dコート）','一般入場開始'],['9:00','開会式',''],['9:30','予選リーグ開始','A〜Dの4コート'],['13:17','予選リーグ終了','D-1G／S-1G 各リーグ1位チームの抽選会'],['14:15','決勝トーナメント開始',''],['15:20','準決勝','5分3セットマッチ'],['15:50','決勝','5分3セットマッチ'],['16:30','閉会式',''],['17:00','閉会式終了・選手解散','']].map(function(r){return '<li><b>'+r[0]+'</b><span>'+r[1]+(r[2]?'<small>'+r[2]+'</small>':'')+'</span></li>'}).join('')+'</ol></div>'+
  '<div class="card"><h2>競技方法</h2>'+ul(['試合は予選リーグを経て、決勝トーナメント方式で行う。','予選は勝ち点制（勝ち2点・引き分け1点・負け0点）。各リーグ上位2チームが決勝トーナメントへ進出する。','勝ち点の合計が同じ場合は ①各試合終了時の味方内野人数合計が多いチーム ②直接対決の勝者 ③各試合終了時の相手内野人数合計が少ないチーム の順で決める。一部の順位が確定した場合は、残る同順位チームについて①から③を再適用する。それでも決まらない場合は決定戦を行う（決勝トーナメントに進出するチームが決定しない場合のみ）。','S-1Gの部はワイルドカード制を適用（各リーグ3位の上位2チーム）。勝ち点の合計が同じ場合は ア 味方内野人数合計が多い イ 相手内野人数合計が少ない ウ 決定戦 の順。','試合はすべてランニングタイム制。予選リーグと決勝トーナメント準々決勝までは5分間1セットマッチ、準決勝・決勝は5分間3セットマッチ。','3位決定戦は実施しない（同3位）。','D-1Gの部は日本ドッジボール協会公式ルール、S-1Gの部は公式ルールを基にした「2026年度版シニアカテゴリーレギュレーション」に則って運営する。','コートはD-1G・S-1Gともに内野10m・外野3mの小学生オフィシャルサイズの全面カラーコート。','使用球：D-1G ミカサ 公認試合球（MGJDB-L）／モルテン 公認試合球（D3C5000-L）、S-1G ミカサ 公認試合球（DB-350B-YLB）／モルテン 公認試合球（D3C5000-YC）'])+'</div>'+
  '<div class="card"><h2>出場資格</h2><dl class="info"><dt>D-1Gの部</dt><dd>小学3〜6年生女子で構成され、所属都道府県協会により締め切り日までに推薦を受けたチーム（3年生単独チームは不可）。</dd><dt>S-1Gの部</dt><dd>各シニアチャンピオンシップ女子の部から推薦される2チーム（基本枠）と、本大会開催ブロック・エントリー数の多い予選大会からの追加枠。</dd></dl></div>'+
  '<div class="card"><h2>出場チーム</h2>'+['D','S'].map(function(d){return '<h3 class="tb-h"><span class="dv '+d+'">'+DIVN[d]+'</span>'+(d==='D'?'32':'20')+'チーム</h3><div class="teams">'+LK[d].map(function(k){return '<div class="tl"><span class="lgk">'+k+'</span>'+L[k].t.map(function(n,i){return '<span class="tm"><small>'+(L[k].no+i)+'</small>'+pfc(n)+'<span class="nm">'+esc(n)+'</span></span>'}).join('')+'</div>'}).join('')+'</div>'}).join('')+'</div>';
}


/* ---------- 過去大会（日本ドッジボール協会の大会ページより） ---------- */
var PAST=[{"n": 12, "d": "2025年12月7日（日）", "v": "滋賀ダイハツアリーナ", "D": {"w": ["TFG BM マジック", "愛知県"], "r": ["Fillies", "静岡県"], "t": [["CROWD PEGASUS", "群馬県"], ["SAITAMA×STELLA", "埼玉県"]]}, "S": {"w": ["岡田なでしこJAPAN", "関西ブロック"], "r": ["RESPECT CREW", "関東ブロック"], "t": [["FACELESS", "関西ブロック"], ["くノ一", "九州ブロック"]]}}, {"n": 11, "d": "2024年12月1日（日）", "v": "滋賀ダイハツアリーナ", "D": {"w": ["Fillies", "静岡県"], "r": ["トキめきマイガール", "新潟県"], "t": [["横須賀飛球倶楽部姫", "愛知県"], ["西京ガールズ", "山口県"]]}, "S": {"w": ["の〜てんき", "東海ブロック"], "r": ["おんてんばぁーる。", "東海ブロック"], "t": [["DaMonde", "東海ブロック"], ["くノ一", "九州ブロック"]]}}, {"n": 10, "d": "2023年12月3日（日）", "v": "いしかわ総合スポーツセンター", "D": {"w": ["Fillies", "静岡県"], "r": ["Little Amaterasu", "島根県"], "t": [["EMPRESS", "茨城県"], ["SUPER PEACH かぐや姫", "長崎県"]]}, "S": {"w": ["のーてんき", "東海ブロック"], "r": ["岡田なでしこJAPAN", "関西ブロック"], "t": [["OVER DRIVE", "関東ブロック"], ["Reboot", "関東ブロック"]]}}, {"n": 9, "d": "2022年12月11日（日）", "v": "アダストリアみとアリーナ", "D": {"w": ["Fillies", "静岡県"], "r": ["Kanagawa jewels", "神奈川県"], "t": [["empress", "茨城県"], ["ツイスト", "愛知県"]]}, "S": {"w": ["MITO GS girl's", "関東ブロック"], "r": ["HOLICK", "四国ブロック"], "t": [["阿波club蓮", "四国ブロック"], ["くノ一", "九州ブロック"]]}}, {"n": 8, "d": "2021年11月28日（日）", "v": "アダストリアみとアリーナ", "D": {"w": ["ぷちのーてんき", "愛知県"], "r": ["はかた☆あまっ娘", "福岡県"], "t": [["Kyoto Princess", "京都府"], ["下原ニュースターズG", "福岡県"]]}, "S": {"w": ["Mito GS girls", "関東ブロック"], "r": ["HOLICK", "東海ブロック"], "t": [["OVER DRIVE", "関東ブロック"], ["ぷりきゅあ？", "関西ブロック"]]}}, {"n": 7, "d": "2020年12月13日（日）", "v": "アダストリアみとアリーナ", "D": {"w": ["平成BLUEtree", "愛知県"], "r": ["uniTy", "徳島県"], "t": [["東名パワ－パフガ－ルズ", "愛知県"], ["SHIGA FIRE SPIRITS", "滋賀県"]]}, "S": {"w": ["Mito GS girls", "関東ブロック"], "r": ["HOLICK", "東海ブロック"], "t": [["SP-girls", "関東ブロック"], ["POWERPUFF L", "東海ブロック"]]}}, {"n": 6, "d": "2019年12月1日（日）", "v": "スカイホール豊田", "D": {"w": ["MITO Girls D・B", "茨城県"], "r": ["ぷちのーてんき", "愛知県"], "t": [["三河ぼてこTMガールズ", "愛知県"], ["7Dream", "鹿児島県"]]}, "S": {"w": ["OVER DRIVE", "関東ブロック"], "r": ["くノ一", "九州ブロック"], "t": [["SP-girls", "関東ブロック"], ["POWERPUFF G", "東海ブロック"]]}}, {"n": 5, "d": "2018年12月16日（日）", "v": "北九州市立総合体育館", "D": {"w": ["MITO Girls D・B", "茨城県"], "r": ["ヨコスカDCK", "愛知県"], "t": [["レッドスターズ福岡Ver.G", "福岡県"], ["LUPINUS", "福岡県"]]}, "S": {"w": ["のーてんき", "東海ブロック"], "r": ["HOLICK", "東海ブロック"], "t": [["Potential", "関東ブロック"], ["BUCKS", "関西ブロック"]]}}, {"n": 4, "d": "2017年12月9日（土）〜10日（日）", "v": "草薙総合運動場このはなアリーナ", "D": {"w": ["レッドスターズ福岡Ver.G", "福岡県"], "r": ["ヨコスカDCK", "愛知県"], "t": [["MITO GIRLS D･B", "茨城県"], ["東名パワーパフガールズ", "愛知県"]]}, "S": {"w": ["のーてんき", "東海ブロック"], "r": ["OVER DRIVE", "関東ブロック"], "t": [["SP‐girls", "関東ブロック"], ["POWERPUFFＬ‐SENIOR", "東海ブロック"]]}}, {"n": 3, "d": "2016年12月10日（土）〜11日（日）", "v": "ヤマト市民体育館前橋", "D": {"w": ["FAN-ANGELS", "福岡県"], "r": ["MITO GIRLS D・B", "茨城県"], "t": [["Onazuka・Sea・Eight", "東京都"], ["東名パワ－パフガ－ルズ", "愛知県"]]}, "S": {"w": ["のーてんき", "東海ブロック"], "r": ["SP-girls", "関東ブロック"], "t": [["OVER DRIVE", "関東ブロック"], ["DIM☆Regina", "九州ブロック"]]}}, {"n": 2, "d": "2015年12月12日（土）〜13日（日）", "v": "岐阜メモリアルセンター で愛ドーム", "D": {"w": ["MITO GIRLS D・B", "茨城県"], "r": ["T-girls", "愛知県"], "t": [["KENOHホワイトエンジェルス", "新潟県"], ["一色SDBC女戦士", "愛知県"]]}, "S": {"w": ["のーてんき", "東海ブロック"], "r": ["千葉チェるシー", "関東ブロック"], "t": [["OVER DRIVE", "関東ブロック"], ["Safari", "東海ブロック"]]}}, {"n": 1, "d": "2014年12月21日（日）", "v": "国立オリンピック記念青少年総合センター", "D": {"w": ["Fillies", "静岡県"], "r": ["板東ビクトリー女組", "徳島県"], "t": [["KENOHホワイトエンジェルス", "新潟県"], ["東京桜ＳＷeet.Ｖ", "東京都"]]}, "S": {"w": ["OVER DRIVE", "関東ブロック"], "r": ["G'z", "九州ブロック"], "t": [["BUCKS", "関西ブロック"]], "f": [["HOLICK", "東海ブロック"]]}}];
var JDBA_PAST='https://dodgeball.or.jp/tournament/zennihon-sogo-joshi/';
function pastNo(n){return (n<10?'0':'')+n}
function chipP(p){return '<i class="pfc" style="--c:'+pfColor(p)+'">'+esc(pfShort(p))+'</i>'}
function pastRow(lb,cls,arr){return '<div class="prw '+cls+'"><span class="plb">'+lb+'</span><div class="pnm">'+arr.map(function(t){return '<div class="n1 pn1">'+chipP(t[1])+'<span>'+esc(t[0])+'</span></div>'}).join('')+'</div></div>'}
function viewPast(){
  var h='<div class="vh"><h2>過去大会</h2><p class="note">第1回（2014年）から第12回（2025年）までの歴代の優勝・準優勝・3位です。各大会の詳しい結果は、日本ドッジボール協会の大会ページでご覧いただけます。</p></div>';
  h+='<div class="past">'+PAST.map(function(p){
    function blk(d){var x=p[d];return '<div class="pb '+d+'"><span class="dv '+d+'">'+DIVN[d]+'</span>'+pastRow('優勝','g',[x.w])+pastRow('準優勝','s',[x.r])+pastRow('3位','b',x.t)+(x.f?pastRow('4位','b',x.f):'')+'</div>'}
    return '<article class="pc"><header><span class="pn">第'+p.n+'回</span><div><b>'+esc(p.d)+'</b><small>'+esc(p.v)+'</small></div></header>'+blk('D')+blk('S')+'<a class="pl" href="'+JDBA_PAST+pastNo(p.n)+'-zennihon-sogo-joshi/" target="_blank" rel="noopener">第'+p.n+'回の結果（日本ドッジボール協会）↗</a></article>'}).join('')+'</div>';
  h+='<p class="note">出典：<a href="'+JDBA_PAST+'" target="_blank" rel="noopener">一般財団法人日本ドッジボール協会「全日本女子総合ドッジボール選手権」</a></p>';
  return h;
}

/* ---------- ご後援・ご協力 ---------- */
var SUPPORT={
  host:['一般財団法人日本ドッジボール協会'],
  gov:['スポーツ庁','公益財団法人日本スポーツ協会','公益財団法人日本レクリエーション協会','滋賀県','大津市'],
  coop:['ミズノ株式会社','株式会社ミカサ','株式会社モルテン','株式会社共同写真企画','株式会社プロフォートサニー','株式会社フィス','株式会社ヨコブリシ','ヤマダイ株式会社','株式会社東横イン','滋賀ダイハツ販売株式会社','株式会社南洋軒','株式会社Re･Shine','公益財団法人ＳＧＨ文化スポーツ振興財団'],
  grant:['公益財団法人スポーツ安全協会　スポーツ普及奨励助成事業','公益財団法人ミズノスポーツ振興財団　助成事業']
};
function viewSupport(){
  function list(a,cls){return '<ul class="sp-list '+(cls||'')+'">'+a.map(function(n){return '<li>'+esc(n)+'</li>'}).join('')+'</ul>'}
  return '<div class="vh"><h2>ご後援・ご協力</h2></div><div class="card thanks"><p>本大会は、関係省庁・スポーツ団体・開催地の自治体の皆様のご後援、ならびに企業・団体の皆様のご協力とご支援のもと開催いたします。ご理解とご協力をいただいた皆様に、心より御礼申し上げます。</p></div>'+
   '<div class="card"><h3>主催</h3>'+list(SUPPORT.host,'big')+'</div>'+
   '<div class="card"><h3>ご後援<small>関係省庁・スポーツ団体・開催地自治体</small></h3>'+list(SUPPORT.gov,'big')+'</div>'+
   '<div class="card"><h3>ご協力<small>企業・団体の皆様（五十音順ではありません）</small></h3>'+list(SUPPORT.coop,'grid')+'</div>'+
   '<div class="card"><h3>ご助成</h3>'+list(SUPPORT.grant)+'</div>';
}

/* ---------- 公式SNS（日本ドッジボール協会） ---------- */
var IG_USER='japan_dodgeball';
function igUrl(u){var m=/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)/.exec(u||'');return m?'https://www.instagram.com/'+m[1]+'/'+m[2]+'/':null}
function viewSns(){
  var posts=(state.ig||[]).map(igUrl).filter(Boolean);
  var h='<div class="vh"><h2>日本ドッジボール協会 公式SNS</h2><p class="note">大会の最新情報は、日本ドッジボール協会の公式SNSでも発信されています。</p></div>';
  h+='<div class="card sns"><div class="sns-acc"><span class="sns-ic">'+MI.sns+'</span><div><b>@'+IG_USER+'</b><small>一般財団法人日本ドッジボール協会</small></div><a class="btn ig" href="https://www.instagram.com/'+IG_USER+'/" target="_blank" rel="noopener">Instagramで見る ↗</a></div>'+
   '<div class="sns-sub"><a href="https://www.youtube.com/@jdbaofficialchannel4922" target="_blank" rel="noopener">YouTube ↗</a><a href="https://www.facebook.com/japandodgeball" target="_blank" rel="noopener">Facebook ↗</a></div></div>';
  if(posts.length){h+='<div class="igs">'+posts.map(function(u){return '<blockquote class="instagram-media" data-instgrm-permalink="'+u+'?utm_source=ig_embed" data-instgrm-version="14" style="margin:0;max-width:540px;width:100%;min-width:0"><a href="'+u+'" target="_blank" rel="noopener">Instagramの投稿を見る</a></blockquote>'}).join('')+'</div>'}
  else h+='<div class="card soon"><h3>大会に関する投稿は、ここに順次掲載します</h3><p class="note">最新の投稿は上の「Instagramで見る」からご覧いただけます。</p></div>';
  return h;
}
function igProcess(){if(tab!=='sns'||!(state.ig||[]).length)return;if(window.instgrm&&window.instgrm.Embeds){window.instgrm.Embeds.process();return}if(document.getElementById('igjs'))return;var s=document.createElement('script');s.id='igjs';s.async=true;s.src='https://www.instagram.com/embed.js';document.body.appendChild(s)}
function igCard(){var list=state.ig||[];return '<details class="card drawcard igcard"><summary><h2>Instagram投稿の掲載</h2><span class="ds">'+list.length+'件</span></summary><p class="note">日本ドッジボール協会のInstagramで大会の投稿があったら、その投稿のURL（投稿の「…」→「リンクをコピー」）を貼り付けて「追加」を押してください。「公式SNS」のページに新しい順で表示されます。</p><div class="igadd"><input id="igurl" type="url" placeholder="https://www.instagram.com/p/xxxxxxx/" autocomplete="off"><button type="button" class="btn primary" data-igadd>追加</button></div>'+(list.length?'<ol class="iglist">'+list.map(function(u,i){return '<li><a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(u)+'</a><button type="button" class="mini" data-igdel="'+i+'">削除</button></li>'}).join('')+'</ol>':'')+'</details>'}

/* ---------- MENU ---------- */
var MI={
 teams:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 18.5a4 4 0 0 1 6.5-3"/></svg>',
 sns:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></svg>',
 info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 16h6"/></svg>',
 support:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9.5 11.5l2 2 3.5-4"/></svg>',
 past:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6"/></svg>'
};
var MENU=[['info','GUIDE','大会要項','日程・会場・競技方法・出場チーム'],['support','PARTNERS','ご後援・ご協力','ご支援いただいている皆様'],['@https://dodge-portal.vercel.app/special/joshi-sogo','QUALIFIERS','ブロック・地方予選結果','各都道府県・ブロックの代表決定大会'],['past','ARCHIVE','過去大会','第1回〜第12回の歴代成績']];
function viewMenu(){
  return '<div class="mhead2"><span>MENU</span></div><nav class="mb">'+MENU.map(function(m,i){var ext=m[0].charAt(0)==='@',tg=ext?'a':'button',at=ext?'href="'+m[0].slice(1)+'" target="_blank" rel="noopener"':'type="button" data-tab="'+m[0]+'"';
    return '<'+tg+' '+at+' class="mbi '+(i%2?'b':'o')+'" style="--d:'+(i*70)+'ms"><span class="mb-en" aria-hidden="true">'+m[1]+'</span><span class="mb-ic">'+(ext?MI.teams:MI[m[0]])+'</span><span class="mb-t"><b>'+m[2]+'</b><small>'+m[3]+'</small></span><span class="mb-go" aria-hidden="true">'+(ext?'↗':'▶')+'</span></'+tg+'>'}).join('')+'</nav>';
}


/* ---------- 管理者 ---------- */
function allMatches(C){var out=PM.slice();tourMatches(C).forEach(function(m){if(!m.sets){out.push(m);return}
  var s1=sc(m.key+'s1'),s2=sc(m.key+'s2'),need3=!!(s1&&s2&&winA(s1)!==null&&winA(s2)!==null&&winA(s1)!==winA(s2));
  [1,2,3].forEach(function(i){var x={};for(var q in m)x[q]=m[q];x.key=m.key+'s'+i;x.set=i;x.rr=m.r+' 第'+i+'セット';x.off=i===3&&!need3&&!sc(x.key);out.push(x)})});
  return out.sort(function(a,b){return a.row-b.row||(a.court<b.court?-1:1)||((a.set||0)-(b.set||0))})}
function viewLogin(){return '<div class="card"><h2>管理者ログイン</h2><p class="note">本部で結果を入力する方だけが使います。</p><form id="login" class="lform"><div class="field"><label for="lid">ID</label><input id="lid" type="text" autocomplete="username" required></div><div class="field"><label for="lpw">パスワード</label><input id="lpw" type="password" autocomplete="current-password" required></div><button class="btn primary" type="submit">ログイン</button></form></div>'}
var MOBILE=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches),drafts={};
var MAXN=19;
function cellVal(m,s){var d=drafts[m.key];if(d&&d[s]!==undefined)return d[s];var v=sc(m.key);return v&&v[s]!=null?String(v[s]):''}
function rowState(m){var d=drafts[m.key],v=sc(m.key);if(d){var ks=['a','b','fa','fb'],ch=ks.some(function(s){return d[s]!==undefined&&d[s]!==(v&&v[s]!=null?String(v[s]):'')});if(ch)return 'dirty'}return v?'saved':'empty'}
function drawCard(C){
  function sel(d){var opts=LK[d],used={};Z.TSLOT[d].forEach(function(t){if(state.draw[t])used[state.draw[t]]=(used[state.draw[t]]||0)+1});
    return '<div class="drw"><h3><span class="dv '+d+'">'+DIVN[d]+'</span>1位チームの抽選結果</h3><div class="drw-g">'+Z.TSLOT[d].map(function(t){var cur=state.draw[t]||'';return '<label class="drw-i'+(cur&&used[cur]>1?' dup':'')+'"><span>'+t+'</span><select data-draw="'+t+'"><option value="">未入力</option>'+opts.map(function(k){var nm=C.ldone[k]?C.lg[k][0].n:'';return '<option value="'+k+'"'+(cur===k?' selected':'')+'>'+k+'リーグ1位'+(nm?'（'+esc(nm)+'）':'')+'</option>'}).join('')+'</select></label>'}).join('')+'</div></div>'}
  var allDone=LKEYS.every(function(k){return C.ldone[k]}),open=allDone&&!Z.TSLOT.D.concat(Z.TSLOT.S).every(function(t){return state.draw[t]});
  return '<details class="card drawcard"'+(open?' open':'')+'><summary><h2>決勝トーナメントの抽選</h2><span class="ds">'+(Object.keys(state.draw).length?'入力済み '+Object.keys(state.draw).length+' / 13':'未入力')+'</span></summary><p class="note">13:17の予選終了後の抽選会の結果を入れて「抽選結果を保存」を押してください。保存すると、トーナメント表と試合進行に反映されます。</p>'+sel('D')+sel('S')+'<button type="button" class="btn primary" data-savedraw>抽選結果を保存</button></details>'}
function wideEntry(){return !MOBILE&&window.innerWidth>=1100}
function numIn(m,k,s,ok,lbl,cls){return '<input class="num'+(cls||'')+'" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-'+s+'" data-k="'+k+'" data-s="'+s+'" value="'+cellVal(m,s)+'"'+(ok?'':' disabled')+' aria-label="'+esc(lbl)+'">'}
function entryCard(m){var ok=!!(m.a&&m.b)&&!m.off,st=rowState(m),k=m.key,tie=m.kind==='tour'&&ok&&cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b');
  return '<div class="er ec '+st+' '+m.div+'" data-row="'+k+'" data-court="'+m.court+'"><div class="ec-h"><b>'+(m.time||'')+'</b><span class="dv '+m.div+'">'+(m.kind==='pre'?m.lg+'リーグ':m.id+' '+esc(m.rr||m.r))+'</span><button type="button" class="sv" data-save="'+k+'" tabindex="-1"'+(ok?'':' disabled')+'>'+(st==='saved'?'保存済み':'保存')+'</button>'+(sc(k)?'<button type="button" class="del" data-del="'+k+'" tabindex="-1">消す</button>':'')+'</div>'+
   '<div class="ec-r"><span class="ec-n">'+(ok?esc(m.a):'<span class="ph">'+(m.off?'第3セットは1-1のときだけ':esc(m.pa||'未確定'))+'</span>')+'</span>'+numIn(m,k,'a',ok,(m.a||'左のチーム')+'の内野人数')+'</div>'+
   '<div class="ec-r"><span class="ec-n">'+(ok?esc(m.b):'<span class="ph">'+esc(m.off?'':(m.pb||'未確定'))+'</span>')+'</span>'+numIn(m,k,'b',ok,(m.b||'右のチーム')+'の内野人数')+'</div>'+
   (m.kind==='tour'?'<div class="vin ec-v'+(tie?' on':'')+'"><span class="vl">'+(tie?'同点→V':'同点のとき')+'</span>'+numIn(m,k,'fa',tie,'Vポイント後の上のチームの数字',' vnum')+'<b>−</b>'+numIn(m,k,'fb',tie,'Vポイント後の下のチームの数字',' vnum')+'</div>':'')+'</div>'}
function entryLine(m){var ok=!!(m.a&&m.b)&&!m.off,st=rowState(m),k=m.key,tie=m.kind==='tour'&&ok&&cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b');
  return '<div class="er e5b '+st+' '+m.div+'" data-row="'+k+'" data-court="'+m.court+'"><span class="t"><b>'+(m.time||'')+'</b><i>'+(m.kind==='pre'?m.lg:m.id+(m.set?'-'+m.set+'S':''))+'</i></span>'+
   '<span class="n r">'+(ok?esc(m.a):'<em>'+(m.off?'第3S(1-1時)':esc(m.pa||'未確定'))+'</em>')+'</span>'+
   '<span class="io">'+numIn(m,k,'a',ok,(m.a||'左')+'の内野人数')+'<b>−</b>'+numIn(m,k,'b',ok,(m.b||'右')+'の内野人数')+'</span>'+
   '<span class="n">'+(ok?esc(m.b):'<em>'+esc(m.off?'':(m.pb||'未確定'))+'</em>')+'</span>'+
   (m.kind==='tour'?'<span class="vin e5v'+(tie?' on':'')+'">'+numIn(m,k,'fa',tie,'Vポイント後の左',' vnum')+numIn(m,k,'fb',tie,'Vポイント後の右',' vnum')+'<i class="vl" hidden></i></span>':'<span class="na">引分可</span>')+
   '<span class="op"><button type="button" class="sv" data-save="'+k+'" tabindex="-1"'+(ok?'':' disabled')+'>'+(st==='saved'?'済':'保存')+'</button>'+(sc(k)?'<button type="button" class="del" data-del="'+k+'" tabindex="-1">消</button>':'')+'</span></div>'}
function viewHidden(){return hero()+'<div class="card hidden-c"><div class="hc-ic">⏳</div><h2>ただいま結果を集計しております</h2><p>正確な結果をお届けするため、試合結果の表示を一時的に止めています。<br>まもなく再開しますので、しばらくお待ちください。</p><p class="note">大会要項・過去大会などは、下の「MENU」からご覧いただけます。</p></div>'}
function hideCard(){return '<div class="card hidecard'+(state.hide?' on':'')+'"><div class="hd-row"><div><h2>一般の方への結果表示</h2><p class="note">'+(state.hide?'<b>現在：止めています。</b>一般の方には「ただいま結果を集計しております」の画面が出ています。管理者には今までどおりすべて表示されます。':'<b>現在：表示中。</b>結果に間違いがあったときなどは「表示を止める」を押すと、一般の方には「集計しております」の画面だけが出ます。')+'</p></div><button type="button" class="btn '+(state.hide?'primary':'')+'" data-hide="'+(state.hide?'0':'1')+'">'+(state.hide?'表示を再開する':'表示を止める')+'</button></div></div>'}
function viewEntry(C){
  var ms=allMatches(C),need=ms.filter(function(m){return !m.off}),n=need.filter(function(m){return sc(m.key)}).length;
  var list=need.filter(function(m){return (!ecourt||m.court===ecourt)&&(efil==='pre'?m.kind==='pre':efil==='tour'?m.kind==='tour':efil==='todo'?!sc(m.key):true)});
  var h='<div class="card"><h2>結果の入力</h2><div class="progress"><b style="width:'+(n/need.length*100).toFixed(1)+'%"></b></div><p class="note">入力済み '+n+' / '+need.length+'。数字は試合終了時の内野人数です。準決勝・決勝はセットごとに入力します（第3セットは1-1のときだけ）。決勝トーナメントで同点のときは、Vポイント後の最終の数字も入れてください。'+(MOBILE?'<b>数字を2つ打つと自動で保存</b>され、次の試合に進みます。':'テンキーで <b>左の数字 → 右の数字 → Enter</b> で保存して次の試合へ進みます（2〜9と0は自動で右の欄へ。10以上は「1」に続けてもう1桁）。↑↓キーで移動できます。')+'</p>'+
   seg('ec',ecourt,[['','全コート'],['A','A'],['B','B'],['C','C'],['D','D']])+seg('efil',efil,[['all','すべて'],['pre','予選'],['tour','決勝T'],['todo','未入力だけ']])+'</div>';
  if(wideEntry()&&!ecourt){
    var rowsN=[];list.forEach(function(m){if(rowsN.indexOf(m.row)<0)rowsN.push(m.row)});
    var hd='<span>試合</span><span>チーム（左）</span><span class="c">内野人数</span><span>チーム（右）</span><span class="c">V後</span><span></span>';
    h+='<div class="e5"><div class="e5top"><div class="e5r e5c">'+COURTS.map(function(c){var ls=list.filter(function(m){return m.court===c});return '<div style="--cc:'+CC[c]+'">'+c+'コート<small>'+ls.filter(function(m){return sc(m.key)}).length+'/'+ls.length+'</small></div>'}).join('')+'</div><div class="e5r e5h">'+COURTS.map(function(){return '<div class="e5b">'+hd+'</div>'}).join('')+'</div></div>';
    var prevSec='';
    rowsN.forEach(function(r){var rm=list.filter(function(m){return m.row===r});var sec=r<=NPRE?'予選リーグ':'決勝トーナメント';
      if(sec!==prevSec){h+='<p class="e5s">'+sec+'</p>';prevSec=sec}
      var n=0;COURTS.forEach(function(c){n=Math.max(n,rm.filter(function(m){return m.court===c}).length)});
      for(var i=0;i<n;i++)h+='<div class="e5r">'+COURTS.map(function(c){var m=rm.filter(function(x){return x.court===c})[i];return m?entryLine(m):'<div class="e5b e5x"></div>'}).join('')+'</div>'});
    h+='</div>';return h}
  if(!wideEntry()){var pv='';h+='<div class="ecl">'+list.map(function(m){var sec=m.kind==='pre'?'予選リーグ':'決勝トーナメント',x='';if(sec!==pv){x='<p class="e4s">'+sec+'</p>';pv=sec}return x+entryCard(m)}).join('')+'</div>';return h}
  h+='<div class="etbl-wrap"><table class="etbl"><colgroup><col class="c1"><col><col class="c3"><col class="c4"><col class="c3"><col><col class="c7"><col class="c8"></colgroup><thead><tr><th>試合</th><th class="r">チーム（左）</th><th colspan="3">内野人数</th><th>チーム（右）</th><th>Vポイント後</th><th></th></tr></thead><tbody>';
  var prev='';
  list.forEach(function(m){
    var sec=m.kind==='pre'?'予選リーグ':'決勝トーナメント';if(sec!==prev){h+='<tr class="sec"><td colspan="8">'+sec+'</td></tr>';prev=sec}
    var ok=!!(m.a&&m.b)&&!m.off,st=rowState(m),k=m.key;
    var tie=m.kind==='tour'&&ok&&cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b');
    h+='<tr class="er '+st+'" data-row="'+k+'"><td class="c-no"><i class="cb" style="--cc:'+CC[m.court]+'">'+m.court+'</i><b>'+(m.time||'')+'</b><span class="dv '+m.div+'">'+(m.kind==='pre'?m.lg+'リーグ':m.id+' '+esc(m.rr||m.r))+'</span></td>'+
     '<td class="c-tm r">'+(ok?esc(m.a):'<span class="ph">'+(m.off?'第3セットは1-1のときだけ':esc(m.pa||'未確定'))+'</span>')+'</td>'+
     '<td class="c-in"><input class="num" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-a" data-k="'+k+'" data-s="a" value="'+cellVal(m,'a')+'"'+(ok?'':' disabled')+' aria-label="'+esc(m.a||'左のチーム')+'の内野人数"></td><td class="c-dash">−</td>'+
     '<td class="c-in"><input class="num" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-b" data-k="'+k+'" data-s="b" value="'+cellVal(m,'b')+'"'+(ok?'':' disabled')+' aria-label="'+esc(m.b||'右のチーム')+'の内野人数"></td>'+
     '<td class="c-tm">'+(ok?esc(m.b):'<span class="ph">'+esc(m.off?'':(m.pb||'未確定'))+'</span>')+'</td>'+
     '<td class="c-v">'+(m.kind==='tour'?'<div class="vin'+(tie?' on':'')+'"><input class="num vnum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-fa" data-k="'+k+'" data-s="fa" value="'+cellVal(m,'fa')+'"'+(tie?'':' disabled')+' aria-label="Vポイント後の左の数字"><b>−</b><input class="num vnum" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" id="in-'+k+'-fb" data-k="'+k+'" data-s="fb" value="'+cellVal(m,'fb')+'"'+(tie?'':' disabled')+' aria-label="Vポイント後の右の数字"><span class="vl">'+(tie?'同点→V':'同点のとき')+'</span></div>':'<span class="na">引き分けあり</span>')+'</td>'+
     '<td class="c-op"><button type="button" class="sv" data-save="'+k+'" tabindex="-1"'+(ok?'':' disabled')+'>'+(st==='saved'?'保存済み':'保存')+'</button>'+(sc(k)?'<button type="button" class="del" data-del="'+k+'" tabindex="-1">消す</button>':'')+'</td></tr>';
  });
  h+='</tbody></table></div>';
  return h;
}
function erows(){return [].slice.call(document.querySelectorAll('.er'))}
function findM(k){return allMatches(compute()).filter(function(m){return m.key===k})[0]}
function focusNext(k){var rows=erows(),i=-1;var cur=document.querySelector('.er[data-row="'+k+'"]'),cc=cur&&cur.getAttribute('data-court');if(cc)rows=rows.filter(function(r){return r.getAttribute('data-court')===cc});rows.forEach(function(r,j){if(r.getAttribute('data-row')===k)i=j});
  for(var j=i+1;j<rows.length;j++){var inp=rows[j].querySelector('input.num:not([disabled])');if(inp){inp.focus();inp.select();var r=inp.getBoundingClientRect();if(r.top<140||r.bottom>window.innerHeight-120)inp.scrollIntoView({block:'center'});return}}}
function saveRow(k,goNext){
  if(busy)return;var m=findM(k);if(!m||!m.a||!m.b)return;
  var as=cellVal(m,'a'),bs=cellVal(m,'b');
  if(!/^\d{1,2}$/.test(as)||!/^\d{1,2}$/.test(bs)){toast('数字を2つとも入れてください');return}
  var a=+as,b=+bs;if(a>MAXN||b>MAXN){toast('0〜'+MAXN+'の数字を入れてください');return}
  var w=null;
  if(m.kind==='tour'&&a===b){var fas=cellVal(m,'fa'),fbs=cellVal(m,'fb');if(!/^\d{1,2}$/.test(fas)||!/^\d{1,2}$/.test(fbs)||fas===fbs){toast('同点です。Vポイント後の最終の数字を入れてください（同じ数字は不可）');var fi=document.getElementById('in-'+k+'-fa');if(fi){fi.focus();fi.select()}return}w=(+fas>+fbs?'a':'b')+'|'+(+fas)+'|'+(+fbs)}
  once(rpc(P+'_save_result',{p_key:k,p_a:a,p_b:b,p_w:w}).then(function(r){if(r.error)throw r.error;state.scores[k]=parseW({a:a,b:b,w:w});delete drafts[k];render();
    toast('保存しました：'+m.a+' '+a+' - '+b+' '+m.b);if(goNext)focusNext(k)}).catch(werr));
}

/* ---------- シェア ---------- */
var TITLE='第13回 全日本女子総合ドッジボール選手権 速報',SHARE_TXT='第13回全日本女子総合ドッジボール選手権（12/13・滋賀ダイハツアリーナ）の速報ページです';
function pageUrl(){return location.origin+location.pathname}
function openShare(){var u=pageUrl();
  if(navigator.share&&MOBILE){navigator.share({title:TITLE,text:SHARE_TXT,url:u}).catch(function(){});return}
  closeShare();var el=document.createElement('div');el.className='sh-layer';
  el.innerHTML='<div class="sh-box" role="dialog" aria-label="このページをシェア"><button type="button" class="sh-x" data-shclose aria-label="閉じる">✕</button><h2>このページをシェア</h2><p>選手・保護者・応援の方にも送ってください。</p><div class="sh-qr" id="sh-qr"></div><div class="sh-url">'+esc(u)+'</div><div class="sh-acts"><a class="sh-line" href="https://line.me/R/share?text='+encodeURIComponent(SHARE_TXT+'\n'+u)+'" target="_blank" rel="noopener">LINEで送る</a><button type="button" class="sh-copy" data-copy>リンクをコピー</button></div></div>';
  document.body.appendChild(el);
  try{if(window.qrcode){var q=qrcode(0,'M');q.addData(u);q.make();document.getElementById('sh-qr').innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true})}}catch(e){}}
function closeShare(){var o=document.querySelector('.sh-layer');if(o)o.remove()}
function copyUrl(){var u=pageUrl();function ok(){toast('リンクをコピーしました')}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(ok,fb)}else fb();
  function fb(){var t=document.createElement('textarea');t.value=u;document.body.appendChild(t);t.select();try{document.execCommand('copy');ok()}catch(e){toast(u)}t.remove()}}

/* ---------- 画面 ---------- */
var toastT=null;
function toast(t){var el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){el.hidden=true},2600)}
function render(){
  var C;try{C=compute()}catch(e){console.error(e);return}
  if(tab==='entry'&&!isAdmin())tab='login';
  var th=document.documentElement.getAttribute('data-theme');
  var HID=state.hide&&!isAdmin()&&['top','sched','league','tour'].indexOf(tab)>=0;
  var body=HID?viewHidden():tab==='sched'?viewSched(C):tab==='league'?viewLeague(C):tab==='tour'?viewTour(C):tab==='info'?viewInfo():tab==='menu'?viewMenu():tab==='past'?viewPast():tab==='sns'?viewSns():tab==='support'?viewSupport():tab==='entry'?hideCard()+viewEntry(C)+drawCard(C)+igCard():tab==='login'?viewLogin():viewTop(C);
  var tabs=[['top','速報',ICON.top],['sched','進行',ICON.sched],['league','予選',ICON.league],['tour','トーナメント',ICON.tour],['menu','MENU',ICON.menu]];
  if(isAdmin())tabs.push(['entry','入力',ICON.entry]);
  var y=window.scrollY,ae=document.activeElement,aid=ae&&ae.id&&/^in-/.test(ae.id)?ae.id:null;
  document.body.classList.toggle('wide',tab==='sched'||tab==='entry');
  document.getElementById('app').innerHTML=
   '<header class="top"><div class="wrap"><button type="button" class="hlg" data-tab="top" aria-label="速報（トップ）へ戻る"><img src="img/logo.webp" alt="" width="1000" height="789"></button><div class="tt"><b>第13回 全日本女子総合<span class="xs">ドッジボール選手権</span></b><span><i class="live'+(online?' on':'')+'"></i>'+(online?'LIVE':'速報')+(lastSync?'<em class="sync">'+lastSync+'更新</em>':'')+(VIS?'<b class="vis">👀 '+Number(VIS.total).toLocaleString('ja-JP')+'</b>':'')+'</span></div>'+
   '<button type="button" class="hbtn hig" data-tab="sns" aria-label="日本ドッジボール協会の公式SNS">'+MI.sns+'</button><button type="button" class="hbtn" data-share aria-label="このページをシェア">'+ICON.share+'</button>'+
   '<div class="themesw" role="group" aria-label="表示モード"><button type="button" data-th="light" aria-label="ライトモード" aria-pressed="'+(th!=='dark')+'">'+ICON.sun+'</button><button type="button" data-th="dark" aria-label="ダークモード" aria-pressed="'+(th==='dark')+'">'+ICON.moon+'</button></div></div></header>'+
   (isAdmin()?'<div class="adminbar"><div class="wrap"><span>管理者としてログイン中'+(state.hide?'（一般の方への結果表示：停止中）':'')+'</span><a class="guide-l" href="guide/kanri-guide.pdf" target="_blank" rel="noopener">📘 管理者ガイド</a><button type="button" id="logout">ログアウト</button></div></div>':'')+
   '<main><div class="wrap">'+(SUBT.indexOf(tab)>=0?'<button type="button" class="back" data-tab="menu">‹ MENUへ戻る</button>':'')+(loadError?'<div class="alert">'+esc(loadError)+'</div>':'')+body+'</div></main>'+
   '<footer><div class="wrap"><span class="credit">主催：一般財団法人日本ドッジボール協会</span>'+(isAdmin()?'':'<button type="button" class="linkbtn" data-tab="login">管理者ログイン</button>')+'</div></footer>'+
   '<nav class="bottomnav" aria-label="メニュー"><div class="in">'+tabs.map(function(t){return '<button type="button" data-tab="'+t[0]+'"'+(tab===t[0]||(t[0]==='menu'&&SUBT.indexOf(tab)>=0)?' aria-current="page"':'')+'>'+t[2]+'<span>'+t[1]+'</span></button>'}).join('')+'</div></nav>';
  fitNames();igProcess();
  window.scrollTo(0,y);
  if(aid){var ne=document.getElementById(aid);if(ne&&!ne.disabled)ne.focus({preventScroll:true})}
}

function fitNames(){[].forEach.call(document.querySelectorAll('.n1,table.mxt td.name,.win .wr b,.places li>span:last-child,.mt-t,.e5b .n'),function(el){el.style.fontSize='';var s=parseFloat(getComputedStyle(el).fontSize),g=0,mn=el.classList.contains('n')?6:8;while(el.scrollWidth>el.clientWidth+1&&s>mn&&g++<40){s-=.25;el.style.fontSize=s+'px'}})}
var rzT=null,lastWide=null;window.addEventListener('resize',function(){clearTimeout(rzT);rzT=setTimeout(function(){fitNames();if(tab==='entry'&&lastWide!==wideEntry()){lastWide=wideEntry();render()}},150)});
/* ---------- 通信 ---------- */
function stamp(){var d=new Date();lastSync=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
function loadAll(){if(!sb)return Promise.resolve(false);
  return Promise.all([sb.from(P+'_results').select('key,a,b,w,updated_at'),rpc(P+'_data',{})]).then(function(r){
    if(r[0].error)throw r[0].error;var s={};(r[0].data||[]).forEach(function(x){s[x.key]=parseW({a:x.a,b:x.b,w:x.w})});state.scores=s;
    var d=r[1]&&!r[1].error&&r[1].data||{};state.adj=d.adj||{};state.hide=!!d.hide;state.ig=d.ig||[];var dr=d.draw||{};
    if(loaded&&!Object.keys(state.draw).length&&Object.keys(dr).length&&!isAdmin())toast('🎉 決勝トーナメントの組み合わせが決まりました！');
    state.draw=dr;loaded=true;loadError='';stamp();if(tab!=='login'&&!(tab==='entry'&&Object.keys(drafts).length))render();return true;
  }).catch(function(e){console.error(e);loadError=loaded?'':'結果の読み込みに失敗しました。電波の良い場所で右上の更新ボタンを押してください。';render();return false})}
var tmr=null;function later(){clearTimeout(tmr);tmr=setTimeout(loadAll,400)}
function subscribe(){try{sb.channel(P+'-live').on('postgres_changes',{event:'*',schema:'public',table:P+'_results'},later).subscribe(function(s){online=s==='SUBSCRIBED';render()})}catch(e){}}
function rpc(fn,a){var o={p_id:cred&&cred.id,p_pw:cred&&cred.pw};for(var k in a)o[k]=a[k];return sb.rpc(fn,o)}
var busy=false;function once(p){busy=true;return p.then(function(){busy=false},function(){busy=false})}
function werr(e){console.error(e);toast('保存できませんでした。電波を確認してもう一度押してください')}

/* ---------- 操作 ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-th]');if(t){var v=t.getAttribute('data-th');document.documentElement.setAttribute('data-theme',v);ls(P+'-theme',v);if(window.zjBg)window.zjBg(v);render();return}
  t=e.target.closest('[data-tab]');if(t){tab=t.getAttribute('data-tab');ss(P+'-tab',tab==='login'?'top':tab);render();window.scrollTo(0,0);if(tab==='entry')focusFirst();return}
  t=e.target.closest('[data-seg]');if(t){var k=t.getAttribute('data-seg'),v2=t.getAttribute('data-v');
    if(k==='ldiv'){ldiv=v2;ls(P+'-ldiv',v2)}else if(k==='tdiv'){tdiv=v2;ls(P+'-tdiv',v2)}else if(k==='sdiv'){sdiv=v2;ls(P+'-sdiv',v2)}else if(k==='ec'){ecourt=v2;ss(P+'-ec',v2)}else if(k==='efil'){efil=v2;ss(P+'-efil',v2)}
    render();if(k==='ec'||k==='efil')focusFirst();return}
  var rb=e.target.closest('#refresh');if(rb){rb.classList.add('spin');loadAll().then(function(ok){setTimeout(function(){var b=document.getElementById('refresh');if(b)b.classList.remove('spin')},500);toast(ok?'最新の結果を表示しています（'+lastSync+'）':'読み込めませんでした。電波を確認してもう一度押してください')});return}
  if(e.target.closest('#logout')){cred=null;ls(P+'-cred',null);tab='top';render();toast('ログアウトしました');return}
  if(e.target.closest('[data-share]')){openShare();return}
  if(e.target.closest('[data-shclose]')||e.target.classList.contains('sh-layer')){closeShare();return}
  if(e.target.closest('[data-copy]')){copyUrl();return}
  if(!isAdmin()||busy)return;
  t=e.target.closest('[data-save]');if(t){saveRow(t.getAttribute('data-save'),true);return}
  t=e.target.closest('[data-del]');if(t){var dk=t.getAttribute('data-del'),dm=findM(dk);if(!window.confirm((dm&&dm.a||'')+' × '+(dm&&dm.b||'')+' の結果を消しますか？'))return;once(rpc(P+'_delete_result',{p_key:dk}).then(function(r){if(r.error)throw r.error;delete state.scores[dk];delete drafts[dk];render();toast('結果を消しました')}).catch(werr));return}
  t=e.target.closest('[data-adj]');if(t){var code=t.getAttribute('data-adj'),adj={};for(var q in state.adj)adj[q]=state.adj[q];var dd=+t.getAttribute('data-d');if(dd)adj[code]=(+adj[code]||0)+dd;else delete adj[code];
    once(rpc(P+'_save_adj',{p_adj:adj}).then(function(r){if(r.error)throw r.error;state.adj=adj;render();toast('順位を調整しました')}).catch(werr));return}
  t=e.target.closest('[data-hide]');if(t){var hv=t.getAttribute('data-hide')==='1';if(hv&&!window.confirm('一般の方への結果表示を止めますか？（「集計しております」の画面になります）'))return;
    once(rpc(P+'_set_hide',{p_hide:hv}).then(function(r){if(r.error)throw r.error;state.hide=hv;render();toast(hv?'一般の方への表示を止めました':'一般の方への表示を再開しました')}).catch(werr));return}
  if(e.target.closest('[data-igadd]')){var inp=document.getElementById('igurl'),u=igUrl(inp&&inp.value);if(!u){toast('Instagramの投稿のURLを貼り付けてください');return}var nl=[u].concat((state.ig||[]).filter(function(x){return igUrl(x)!==u}));
    once(rpc(P+'_save_ig',{p_ig:nl}).then(function(r){if(r.error)throw r.error;state.ig=nl;render();toast('投稿を追加しました')}).catch(werr));return}
  t=e.target.closest('[data-igdel]');if(t){var ix=+t.getAttribute('data-igdel'),nl2=(state.ig||[]).filter(function(_,i){return i!==ix});if(!window.confirm('この投稿を掲載から外しますか？'))return;
    once(rpc(P+'_save_ig',{p_ig:nl2}).then(function(r){if(r.error)throw r.error;state.ig=nl2;render();toast('掲載から外しました')}).catch(werr));return}
  if(e.target.closest('[data-savedraw]')){var dr={},bad=false;['D','S'].forEach(function(d){var seen={};Z.TSLOT[d].forEach(function(ts){var s=document.querySelector('select[data-draw="'+ts+'"]');var v=s&&s.value;if(v){if(seen[v])bad=true;seen[v]=1;dr[ts]=v}})});
    if(bad){toast('同じリーグが2つの枠に入っています。確認してください');return}
    once(rpc(P+'_save_draw',{p_draw:dr}).then(function(r){if(r.error)throw r.error;state.draw=dr;render();toast('抽選結果を保存しました')}).catch(werr));return}
});
document.addEventListener('change',function(e){
  if(e.target.id==='pick'){pick=e.target.value;ls(P+'-team',pick);if(pick){ldiv=tdiv=teamDiv(pick)}render();return}
  if(e.target.getAttribute&&e.target.getAttribute('data-draw')){var g=e.target.closest('.drw'),vals={};[].forEach.call(g.querySelectorAll('select'),function(s){if(s.value)vals[s.value]=(vals[s.value]||0)+1});[].forEach.call(g.querySelectorAll('select'),function(s){s.parentNode.classList.toggle('dup',!!s.value&&vals[s.value]>1)})}
});
function markRow(k){var tr=document.querySelector('.er[data-row="'+k+'"]');var m=findM(k);if(!tr||!m)return;var st=rowState(m);tr.classList.remove('saved','dirty','empty');tr.classList.add(st);var b=tr.querySelector('.sv');if(b)b.textContent=tr.classList.contains('e5b')?(st==='saved'?'済':'保存'):(st==='saved'?'保存済み':'保存');
  var fa=document.getElementById('in-'+k+'-fa');if(fa){var tie=cellVal(m,'a')!==''&&cellVal(m,'a')===cellVal(m,'b');fa.disabled=!tie;document.getElementById('in-'+k+'-fb').disabled=!tie;var box=fa.parentNode;box.classList.toggle('on',tie);box.querySelector('.vl').textContent=tie?'同点→V':'同点のとき'}}
document.addEventListener('input',function(e){var t=e.target;if(!t.classList||!t.classList.contains('num'))return;var v=t.value.replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248)}).replace(/\D/g,'').slice(0,2);if(v!==t.value)t.value=v;var k=t.getAttribute('data-k'),sd=t.getAttribute('data-s');drafts[k]=drafts[k]||{};drafts[k][sd]=v;markRow(k);
  var full=v!==''&&(v.length===2||v==='0'||(+v)>=2);if(!full)return;
  if(sd==='a'){var nb=document.getElementById('in-'+k+'-b');if(nb){nb.focus();nb.select()}return}
  if(sd==='fa'){var nfb=document.getElementById('in-'+k+'-fb');if(nfb){nfb.focus();nfb.select()}return}
  var m0=findM(k);
  if(sd==='b'&&m0&&m0.kind==='tour'&&cellVal(m0,'a')===v){var f0=document.getElementById('in-'+k+'-fa');if(f0&&!f0.disabled){f0.focus();f0.select();return}}
  if(MOBILE){if(cellVal(m0,'a')===''){var na=document.getElementById('in-'+k+'-a');if(na)na.focus();return}focusNext(k);saveRow(k,false)}});
document.addEventListener('keydown',function(e){var t=e.target;if(e.isComposing||!t.getAttribute||!t.getAttribute('data-k'))return;var k=t.getAttribute('data-k'),sd=t.getAttribute('data-s');
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();moveRow(k,sd,e.key==='ArrowDown'?1:-1);return}
  if(e.key!=='Enter')return;e.preventDefault();
  if(sd==='a'){var nb=document.getElementById('in-'+k+'-b');if(nb){nb.focus();nb.select()}return}
  if(sd==='fa'){var nfb2=document.getElementById('in-'+k+'-fb');if(nfb2){nfb2.focus();nfb2.select()}return}
  var m=findM(k);if(sd==='b'){if(cellVal(m,'a')===''){var na=document.getElementById('in-'+k+'-a');if(na)na.focus();return}if(cellVal(m,'b')==='')return;
    if(m.kind==='tour'&&cellVal(m,'a')===cellVal(m,'b')){var f1=document.getElementById('in-'+k+'-fa');if(f1&&!f1.disabled){f1.focus();f1.select();return}}}
  saveRow(k,true)});
function moveRow(k,sd,d){var rows=erows(),i=-1;var cur=document.querySelector('.er[data-row="'+k+'"]'),cc=cur&&cur.getAttribute('data-court');if(cc)rows=rows.filter(function(r){return r.getAttribute('data-court')===cc});rows.forEach(function(r,j){if(r.getAttribute('data-row')===k)i=j});
  for(var j=i+d;j>=0&&j<rows.length;j+=d){var inp=rows[j].querySelector('input.num[data-s="'+(sd==='fa'||sd==='fb'?'a':sd)+'"]:not([disabled])');if(inp){inp.focus();inp.select();inp.scrollIntoView({block:'nearest'});return}}}
function focusFirst(){if(MOBILE)return;var rows=document.querySelectorAll('.er.empty,.er.dirty');for(var i=0;i<rows.length;i++){var inp=rows[i].querySelector('input.num:not([disabled])');if(inp){inp.focus();inp.select();inp.scrollIntoView({block:'center'});return}}}
document.addEventListener('focusin',function(e){if(e.target.classList&&e.target.classList.contains('num'))e.target.select()});
document.addEventListener('submit',function(e){
  if(e.target.id!=='login')return;e.preventDefault();
  var id=document.getElementById('lid').value.trim(),pw=document.getElementById('lpw').value;
  if(!sb){toast('接続の準備ができていません');return}
  sb.rpc(P+'_login',{p_id:id,p_pw:pw}).then(function(r){
    if(r.error||!r.data){toast('IDかパスワードが違います');return}
    cred={id:id,pw:pw};ls(P+'-cred',JSON.stringify(cred));tab='entry';ss(P+'-tab','entry');render();loadAll();window.scrollTo(0,0);focusFirst();toast('ログインしました')},function(){toast('ログインできませんでした。電波を確認してください')});
});

/* ---------- 起動 ---------- */
render();
if(!CFG.SUPABASE_URL||!window.supabase){loadError='接続の準備ができていません。';render()}
else{
  sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:false}});
  var fresh=!ss(P+'-visited');sb.rpc(P+'_hit',{p_inc:fresh}).then(function(r){if(r&&!r.error&&r.data){if(fresh)ss(P+'-visited','1');VIS=r.data;render()}},function(){});
  loadAll();subscribe();
  document.addEventListener('visibilitychange',function(){if(!document.hidden)loadAll()});
  setInterval(function(){if(!document.hidden)loadAll()},30000);
}
})();
