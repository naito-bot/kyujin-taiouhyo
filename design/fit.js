// 入力量に合わせて文字の大きさを調整し、A4をちょうど埋める（本番でも同じ考え方）
(function(){
  var c=document.querySelector('.content'), p=document.querySelector('.page'), f=document.querySelector('.ft');
  var avail=p.clientHeight-parseFloat(getComputedStyle(p).paddingTop)-parseFloat(getComputedStyle(p).paddingBottom)-(f?f.offsetHeight+8:0);
  var lo=8, hi=14;
  for(var i=0;i<18;i++){var m=(lo+hi)/2; document.body.style.fontSize=m+'pt'; if(c.scrollHeight<=avail) lo=m; else hi=m;}
  document.body.style.fontSize=lo+'pt';
  var gap=avail-c.scrollHeight; if(gap>0){ var g=c.querySelectorAll('.grow'); g.forEach(function(e){ e.style.paddingBottom=(gap/g.length)+'px'; }); }
})();
