(() => {
  const select = document.querySelector.bind(document);
  const names = ['principles','simulation','practice','analysis'];
  let previousRoute, selectedAnswer = null;
  let lang = 'zh';
  try { if (localStorage.getItem('acoustic-lab-lang') === 'en') lang = 'en'; } catch {}
  const linkedLanguage = new URLSearchParams(location.search).get('lang');
  if (linkedLanguage) lang = linkedLanguage === 'en' ? 'en' : 'zh';
  const msg = (zh,en) => lang === 'en' ? en : zh;

  function translate() {
    select('#language').value = lang;
    document.documentElement.lang = msg('zh-Hant','en');
    document.title = msg('聲懸浮實驗室｜東華普物實驗 2-9', 'Acoustic Levitation Lab | NDHU Physics 2-9');
    for (const el of document.querySelectorAll('[data-en]')) {
      el.dataset.zh ??= el.textContent;
      el.textContent = msg(el.dataset.zh, el.dataset.en);
    }
    for (const el of document.querySelectorAll('[data-en-label], [data-en-alt]')) {
      const key = el.hasAttribute('data-en-alt') ? 'alt' : 'aria-label';
      el.dataset.zhAttribute ??= el.getAttribute(key);
      el.setAttribute(key, msg(el.dataset.zhAttribute, el.dataset.enAlt || el.dataset.enLabel));
    }
    showAnswer();
    soundSpeed();
  }
  function showAnswer() {
    if (selectedAnswer === null) return;
    for (const btn of document.querySelectorAll('[data-answer]'))
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.answer) === selectedAnswer));
    select('#quiz-note').textContent = selectedAnswer === 1 ?
      msg('對！偏離平衡位置時，回復力把球拉回；空氣阻力使每次晃動的幅度變小。','Yes. A restoring force draws the bead back toward equilibrium. Air resistance makes each swing smaller.') :
      msg('想想看：球偏離平衡位置時有力把它拉回，空氣阻力又會帶走能量。再選一次，或到模擬中輕推小球。','A restoring force draws the bead back, and air resistance removes energy. Try another answer or perturb the simulated bead.');
  }
  select('#quiz-options').addEventListener('click',e=>{
    const btn=e.target.closest('[data-answer]'); if (!btn) return;
    selectedAnswer=Number(btn.dataset.answer); showAnswer();
  });
  function soundSpeed() {
    const length=select('#node-length').valueAsNumber, n=select('#node-spans').valueAsNumber, f=select('#node-frequency').valueAsNumber;
    const valid=length>0 && Number.isInteger(n) && n>=1 && f>0;
    const speed = 2*length/n*f;
    select('#speed-result').textContent=valid ?
      msg('節距 '+(length/n).toFixed(2)+' mm，聲速約 '+speed.toFixed(1)+' m/s。與課程參考值 340 m/s 相差 '+(Math.abs(speed-340)/340*100).toFixed(1)+'%。',
          'Node spacing '+(length/n).toFixed(2)+' mm. Estimated sound speed '+speed.toFixed(1)+' m/s, a '+(Math.abs(speed-340)/340*100).toFixed(1)+'% difference from 340 m/s.') :
      msg('填入實測距離和間隔數，就能用「2 × 節距 × 頻率」求聲速。','Enter the measured distance and number of intervals to calculate 2 × node spacing × frequency.');
  }
  document.querySelector('.measure-fields').addEventListener('input',soundSpeed);

  function hero() {
    const canvas=select('#hero-plot'), g=canvas.getContext('2d');
    if (!g) return;
    const W=880,H=410;
    const left=154,right=726,mid=205,span=right-left;
    g.clearRect(0,0,W,H);
    g.strokeStyle='rgba(157,193,221,0.1)'; g.lineWidth=1;
    for (let i=30;i<W-16;i+=32){g.beginPath();g.moveTo(i,55);g.lineTo(i,354);g.stroke();}
    for (let j=65;j<354;j+=32){g.beginPath();g.moveTo(30,j);g.lineTo(W-32,j);g.stroke();}
    g.strokeStyle='rgba(186,210,231,.36)';g.setLineDash([5,8]);g.beginPath();g.moveTo(52,mid);g.lineTo(W-52,mid);g.stroke();g.setLineDash([]);
    for(let i=0;i<=4;i++){
      const x=left+span*i/4;g.strokeStyle='rgba(144,187,214,.28)';g.setLineDash([4,5]);g.beginPath();g.moveTo(x,93);g.lineTo(x,306);g.stroke();g.setLineDash([]);
    }
    for(let a=-12;a<=12;a++) {
      const amp=a/12;g.strokeStyle=Math.abs(a)===12?'#ffc789':'rgba(237,181,129,'+(0.09+Math.abs(amp)*.12)+')';g.lineWidth=Math.abs(a)===12?3.4:1.3;
      g.beginPath();for(let i=0;i<=300;i++){const u=i/300, x=left+u*span,y=mid-Math.sin(u*4*Math.PI)*amp*71;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();
    }
    function emitter(x,dir) {
      g.save();g.translate(x,mid);g.scale(dir,1);
      let metal=g.createLinearGradient(0,-56,0,56);metal.addColorStop(0,'#93a7af');metal.addColorStop(.16,'#d6e2e4');metal.addColorStop(.36,'#778e9b');metal.addColorStop(.64,'#374e64');metal.addColorStop(.95,'#293e52');metal.addColorStop(1,'#a5b8c2');
      g.fillStyle='#172a3d';g.fillRect(-83,-41,65,81);g.fillStyle=metal;g.fillRect(-67,-50,59,100);g.beginPath();g.ellipse(-65,0,8,50,0,0,Math.PI*2);g.fill();
      g.fillStyle='#b6c8ce';g.beginPath();g.ellipse(-8,0,14,50,0,0,Math.PI*2);g.fill();g.fillStyle='#283c50';g.beginPath();g.ellipse(-8,0,10,44,0,0,Math.PI*2);g.fill();
      g.strokeStyle='#72909e';g.lineWidth=1.5;for(let j=-34;j<=34;j+=7){g.beginPath();g.moveTo(-13,j);g.lineTo(-3,j);g.stroke();}g.restore();
    }
    emitter(left,1);emitter(right,-1);
    const glow=g.createRadialGradient(440,mid,0,440,mid,30);glow.addColorStop(0,'#f7c28265');glow.addColorStop(1,'#f7c28200');g.fillStyle=glow;g.beginPath();g.arc(440,mid,30,0,Math.PI*2);g.fill();
    const ball=g.createRadialGradient(436,mid-4,1,440,mid,12);ball.addColorStop(0,'#fff8dd');ball.addColorStop(.58,'#ffd39a');ball.addColorStop(1,'#b77c43');g.fillStyle=ball;g.beginPath();g.arc(440,mid,11,0,Math.PI*2);g.fill();
    g.strokeStyle='#a9c7d9';g.lineWidth=1.4;g.beginPath();g.moveTo(447,mid-12);g.lineTo(480,118);g.lineTo(517,118);g.stroke();
    g.fillStyle='#e8f1f7';g.font='21px "Microsoft JhengHei", Arial, sans-serif';g.textAlign='left';g.fillText(msg('懸浮小球','Levitated bead'),525,123);
    g.strokeStyle='#a9c7d9';g.beginPath();g.moveTo(440,307);g.lineTo(583,307);g.moveTo(440,300);g.lineTo(440,314);g.moveTo(583,300);g.lineTo(583,314);g.stroke();
    g.textAlign='center';g.font='21px Consolas, monospace';g.fillStyle='#bfccd8';g.fillText('λ/2',511,337);
  }
  function route(changeLanguage=false) {
    const hash=location.hash.slice(1), active=names.includes(hash)?hash:'principles';
    const changed=active!==previousRoute;
    if(changed && previousRoute==='simulation') window.mountSim?.(null);
    if(changed && previousRoute==='practice') window.unmountMeasurement?.();
    for(const name of names) select('#'+name).hidden=name!==active;
    for(const a of document.querySelectorAll('[data-route]')) {
      if(a.dataset.route===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    if(changed||changeLanguage) {
      if(active==='practice'){window.mountArduino?.(select('#arduino-tool'),lang);window.mountMeasurement(select('#measure-tool'),lang);}
      if(active==='simulation')window.mountSim?.(select('#sim-tool'),lang);
      if(active==='analysis')window.mountFit?.(select('#fit-tool'),lang);
      previousRoute=active;
    }
    if(hash==='ideas' && !changeLanguage) select('#ideas').scrollIntoView();
    else if(changed)window.scrollTo(0,0);
  }
  select('#language').addEventListener('change',e=>{
    lang=e.target.value;try{localStorage.setItem('acoustic-lab-lang',lang);}catch{}
    const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',lang);history.replaceState(null,'',url);}
    translate();hero();route(true);
  });
  window.addEventListener('hashchange',()=>route());
  translate();hero();route();
})();
