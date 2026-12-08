/* Two counterpropagating plane waves and a local linear bead-trap model. */
(() => {
  'use strict';
  const soundSpeed = 340; // m/s
  const duration = 3;
  const sampleRate = 60;
  const amplitude = 0.8; // mm
  const omega0 = 2 * Math.PI * 2.5; // rad/s, illustrative mechanical trap
  const state = {damping:1, time:0, started:false};
  let dispose = () => {};

  const copy = {
    zh:{
      oscTitle:'擾動一顆小球', oscPrompt:'把中央的小球向上移 0.8 mm 再放手。切換阻尼，觀察小球來回振動的幅度如何變小。',
      damping:'阻尼', dampingAria:'振動衰減率', light:'弱', medium:'中', strong:'強',
      release:'移開並放手', again:'重新放手', pause:'暫停', resume:'繼續', end:'記錄完成',
      chartTitle:'小球的位移', chartText:'零線是平衡位置。曲線在零線上方時，小球在平衡位置上方。', time:'時間（s）', displacement:'向上位移（mm）',
      model:'小球振動模型', oscNote:'圖中把波節當作平衡位置。示範採用線性回復力、與速度成正比的阻力，以及 2.5 Hz 的無阻尼固有頻率。超音波頻率和小球來回振動的頻率不同。每秒記錄 60 點，共 3 秒。',
      export:'用這組數據做擬合', exportHelp:'完成 3 秒記錄即可將曲線送到資料分析。', exported:'已將模擬數據送往資料分析。', noFit:'這個頁面尚未載入資料分析。', finished:'已記錄 3 秒的小球位移。', 
      plotAria:'向上位移隨時間變化的圖，零線是平衡位置。'
    },
    en:{
      oscTitle:'Disturb one bead', oscPrompt:'Move the center bead 0.8 mm upward and release it. Try another damping setting. How quickly do the swings shrink?',
      damping:'Damping', dampingAria:'Amplitude decay rate', light:'Low', medium:'Medium', strong:'High',
      release:'Displace and release', again:'Release again', pause:'Pause', resume:'Resume', end:'Recording complete',
      chartTitle:'Bead displacement', chartText:'The zero line marks equilibrium. The bead is above equilibrium whenever the trace lies above that line.', time:'Time (s)', displacement:'Upward displacement (mm)',
      model:'Bead-motion model', oscNote:'The bead’s equilibrium is drawn at the node. This example uses a linear restoring force, drag proportional to speed, and an undamped natural frequency of 2.5 Hz. The bead oscillates much more slowly than the sound wave. The record contains 60 samples per second for 3 seconds.',
      export:'Fit these data', exportHelp:'Complete the 3-second run to send the trace to data analysis.', exported:'Simulation data sent to analysis.', noFit:'Data analysis has not loaded in this page.', finished:'Three seconds of bead displacement recorded.',
      plotAria:'Upward displacement versus time. The zero line marks equilibrium.'
    }
  };

  // x(0) = A, dx/dt(0) = 0 for an underdamped oscillator.
  function displacement(t) {
    const beta = state.damping;
    const wd = Math.sqrt(omega0 ** 2 - beta ** 2);
    return amplitude * Math.exp(-beta*t) * (Math.cos(wd*t) + beta/wd * Math.sin(wd*t));
  }
  function series() {
    return Array.from({length:duration*sampleRate+1}, (_, i) => ({t:i/sampleRate, y:displacement(i/sampleRate)}));
  }
  function canvasArea(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const dpi = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(rect.width * dpi);
    const height = Math.round(rect.height * dpi);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.setTransform(width/rect.width, 0, 0, height/rect.height, 0, 0);
    c.clearRect(0,0,rect.width,rect.height);
    c.font = '13px "Microsoft JhengHei", system-ui, sans-serif';
    c.textBaseline = 'middle';
    return {c,w:rect.width,h:rect.height};
  }
  function stroke(c,x1,y1,x2,y2,color,width=1,dash=[]) {
    c.beginPath();
    c.setLineDash(dash);
    c.lineWidth=width;
    c.strokeStyle=color;
    c.moveTo(x1,y1);
    c.lineTo(x2,y2);
    c.stroke();
    c.setLineDash([]);
  }
  function label(c,text,x,y,align='left',color='#495978') {
    c.fillStyle=color; c.textAlign=align; c.fillText(text,x,y);
  }

  function drawPlot(canvas,t) {
    const dc=canvasArea(canvas);
    if (!dc) return;
    const {c,w,h}=dc;
    const x0=43,x1=w-17,y0=32,y1=h-39;
    const xOf=time=>x0+time/duration*(x1-x0);
    const yOf=y=>(y0+y1)/2-y*(y1-y0)/2;
    label(c,t.displacement,7,13);
    for (const y of [-1,-.5,0,.5,1]) {
      stroke(c,x0,yOf(y),x1,yOf(y), y===0?'#667da1':'#d8e1ee', y===0?1.3:1);
      label(c,String(y),x0-7,yOf(y),'right');
    }
    for (let sec=0;sec<=duration;sec++) {
      stroke(c,xOf(sec),y0,xOf(sec),y1,'#d8e1ee');
      label(c,String(sec),xOf(sec),y1+11,'center');
    }
    label(c,t.time,(x0+x1)/2,h-9,'center');
    if (!state.started) return;
    const steps=Math.ceil(state.time*sampleRate);
    c.strokeStyle='#355ac4'; c.lineWidth=2.3; c.beginPath();
    c.moveTo(xOf(0),yOf(displacement(0)));
    for(let n=1;n<=steps;n++){
      const sec=Math.min(n/sampleRate,state.time);
      c.lineTo(xOf(sec),yOf(displacement(sec)));
    }
    c.stroke(); c.beginPath(); c.arc(xOf(state.time),yOf(displacement(state.time)),4.5,0,2*Math.PI);
    c.fillStyle='#c86d25'; c.fill();
  }
  window.mountSim = function mountSim(root,lang) {
    dispose();
    if (!root) return;
    const t=copy[lang] || copy.zh;
    root.innerHTML=`<div class="aw-sim">
      <section class="aws-block" data-node-lab></section>
      <section class="aws-block">
        <div class="aws-intro"><h3>${t.oscTitle}</h3><p>${t.oscPrompt}</p></div>
        <div class="aws-grid aws-osc">
          <div class="aws-controls">
            <div class="aws-control"><div><span class="aws-label">${t.damping}</span><output data-beta></output></div>
              <div class="aws-choice" role="group" aria-label="${t.dampingAria}">
                ${[[.4,t.light],[1,t.medium],[2,t.strong]].map(([v,n])=>`<button type="button" data-damping="${v}">${n}</button>`).join('')}
              </div>
            </div>
            <div class="aws-actions"><button type="button" class="aws-main" data-start></button><button type="button" data-pause></button></div>
            <p class="aws-current" data-current></p>
            <button class="aws-send" type="button" data-export>${t.export}</button><p class="aws-help" data-export-help></p>
            <p class="aws-live" data-notice aria-live="polite"></p>
          </div>
          <figure class="aws-figure"><figcaption>${t.chartTitle}</figcaption>
            <canvas data-plot role="img" aria-label="${t.plotAria}"></canvas><p>${t.chartText}</p>
          </figure>
        </div>
        <details data-osc-details><summary>${t.model}</summary><p>${t.oscNote}</p></details>
      </section>
    </div>`;
    const find=selector=>root.querySelector(selector);
    const panel=find('.aw-sim');
    const plot=find('[data-plot]');
    window.mountNodeLab(find('[data-node-lab]'),lang);
    const start=find('[data-start]'), pause=find('[data-pause]'), send=find('[data-export]');
    let frame=0, running=false, previous=0;
    function paint() { drawPlot(plot,t); }
    function readings() {
      const xpos=state.started?displacement(state.time):0;
      find('[data-current]').textContent=`t = ${state.time.toFixed(2)} s · y = ${Math.abs(xpos)<.005?'0.00':xpos.toFixed(2)} mm`;
    }
    function buttons() {
      start.textContent=state.started?t.again:t.release;
      pause.textContent=running?t.pause:t.resume;
      pause.disabled=!state.started||state.time>=duration;
      send.disabled=state.time<duration;
      find('[data-export-help]').textContent=state.time<duration?t.exportHelp:t.end;
      find('[data-beta]').textContent=state.damping.toFixed(1)+' s⁻¹';
      root.querySelectorAll('[data-damping]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.damping)===state.damping)));
      readings();
    }
    function stop() { running=false; cancelAnimationFrame(frame); frame=0; }
    function tick(now) {
      if (!panel.isConnected || !panel.getClientRects().length || document.hidden) {
        stop(); buttons(); return;
      }
      state.time=Math.min(duration,state.time+Math.max(0,now-previous)/1000);
      previous=now; paint(); readings();
      if (state.time>=duration) {
        stop(); buttons(); find('[data-notice]').textContent=t.finished;
      } else frame=requestAnimationFrame(tick);
    }
    function play() {
      stop();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        state.time=duration; paint(); buttons(); find('[data-notice]').textContent=t.finished; return;
      }
      running=true; previous=performance.now(); buttons(); frame=requestAnimationFrame(tick);
    }
    root.querySelectorAll('[data-damping]').forEach(button=>button.addEventListener('click',()=>{
      if (state.damping===Number(button.dataset.damping)) return;
      state.damping=Number(button.dataset.damping);
      stop(); state.time=0; state.started=false;
      find('[data-notice]').textContent=''; buttons(); paint();
    }));
    start.addEventListener('click',()=>{state.time=0;state.started=true;find('[data-notice]').textContent='';play();});
    pause.addEventListener('click',()=>{if(running){stop();buttons();}else play();});
    send.addEventListener('click',()=>{
      if (state.time<duration) return;
      if (typeof window.acousticUseFitData!=='function'){find('[data-export-help]').textContent=t.noFit;return;}
      window.acousticUseFitData(series(),{source:'simulation'});
      find('[data-notice]').textContent=t.exported;
      location.hash='analysis';
    });
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;
    if(observer){observer.observe(plot);} else window.addEventListener('resize',paint);
    const onHide=()=>{if(document.hidden && running){stop();buttons();}};
    document.addEventListener('visibilitychange',onHide);
    dispose=()=>{
      stop(); if(observer) observer.disconnect(); else window.removeEventListener('resize',paint);
      document.removeEventListener('visibilitychange',onHide);
    };
    buttons();paint();
  };
})();
