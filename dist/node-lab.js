/* Placement lab: positions in mm relative to the middle of the apparatus. */
(() => {
  'use strict';
  const speed = 340;
  const state = { frequency:40, gap:25.5, position:0, placed:[], recorded:false, guides:false };
  // Ideal resonant cavity: pressure antinodes at both emitter faces.
  function tuneGap(requested) {
    const spacing=speed/state.frequency/2;
    const order=Math.max(Math.ceil(12/spacing-1e-9),Math.min(Math.floor(40/spacing+1e-9),Math.round(requested/spacing)));
    state.gap=order*spacing;
  }
  function model() {
    const spacing=speed/state.frequency/2;
    const order=Math.round(state.gap/spacing);
    const nodes=Array.from({length:order},(_,i)=>-state.gap/2+(i+.5)*spacing);
    return {nodes,spacing};
  }
  function measurement() {
    const n=state.placed.length;
    const wavelength=n>0?2*state.gap/n:null;
    return {n,length:state.gap,wavelength,v:n>0?state.frequency*wavelength:null};
  }
  window.mountNodeLab = (root, lang) => {
    const tr = (zh,en) => lang==='en' ? en : zh;
    const find = s => root.querySelector(s);
    let dragging=null, candidate=null;
    const text = {
      ready:tr('從下方拿起一顆小球，拖進聲場後放手，找出能讓它停住的位置。','Pick up a bead below, drag it into the sound field and release it. Explore where it can stay.'),
      reset:tr('聲場已改變，請重新放球並記錄。','The sound field changed. Place the beads again before recording.'),
      empty:tr('已取下所有小球，可以重新操作。','All beads removed. You can start again.'),
      recorded:tr('已記錄本次放球情況，結果如下。','Bead placement recorded. Results are shown below.')
    };
    root.innerHTML = `<div class="aws-intro"><h3>${tr('放上小球，量出聲速','Place beads and measure sound speed')}</h3><p>${tr('設備已架設好。自由嘗試放球的位置，再記錄距離與球數，看看算出的聲速是否接近理論值。','The apparatus is assembled. Explore where beads can levitate, then record their distance and count to compare your sound-speed estimate with theory.')}</p></div>
      <div class="aws-grid">
        <div class="aws-controls">
          <div class="aws-control"><div><label for="aws-frequency">${tr('超音波頻率','Ultrasound frequency')}</label><output data-f></output></div><input id="aws-frequency" type="range" min="30" max="50" step="1" value="${state.frequency}"><div class="aws-limits"><span>30 kHz</span><span>50 kHz</span></div></div>
          <div class="aws-control"><div><label for="aws-gap">${tr('換能器間距 L','Emitter separation L')}</label><output data-gap></output></div><input id="aws-gap" type="range" min="12" max="40" step="any" value="${state.gap}"><div class="aws-limits"><span>12 mm</span><span>40 mm</span></div><p>${tr('間距會自動對齊最近的理想共振位置，實際 L 如上。改變頻率或間距後，請重新放球。','The gap snaps to the nearest ideal resonance; the actual L is shown above. Changing frequency or separation starts a new trial.')}</p></div>
          <div class="nl-placement"><p class="nl-feedback" data-feedback role="status" aria-live="polite"></p><p class="nl-progress" data-progress></p>
          <div class="aws-actions"><button type="button" data-clear>${tr('取下所有小球','Remove all beads')}</button></div></div>
          <div class="aws-actions"><button type="button" class="aws-main" data-record>${tr('記錄間距與小球數量','Record distances and bead count')}</button></div>
          <p class="aws-help">${tr('想好就可以記錄，不需要先放滿。至少放一顆球即可試算。','Record whenever you are ready; you do not need to fill every node. Place at least one bead to calculate an estimate.')}</p>
        </div>
        <figure class="aws-figure"><div class="nl-figure-head"><figcaption>${tr('把小球拖進聲場','Drag beads into the sound field')}</figcaption><label class="nl-guide"><input type="checkbox" data-guides ${state.guides?'checked':''}>${tr('顯示輔助線','Show guides')}</label></div>
          <svg class="nl-stage" viewBox="0 0 360 510" role="img" aria-label="${tr('相向的換能器與下方的小球供應區。拖曳小球到聲場中放手；也可展開鍵盤放球操作。','Opposing emitters and a bead supply below. Drag a bead into the field and release, or expand the keyboard placement controls.')}"><g data-drawing></g></svg>
          <p>${tr('從下方拖曳小球，放手後觀察是否懸浮。小球備量固定，不代表節點數量。','Drag a bead from below and release to see whether it levitates. The fixed supply does not indicate the number of nodes.')}</p>
          <details class="nl-keyboard"><summary>${tr('鍵盤放球','Keyboard placement')}</summary><div class="aws-control"><div><label for="nl-height">${tr('小球高度（中央為 0）','Bead height (center = 0)')}</label><output data-height></output></div><input id="nl-height" type="range" step="0.05" value="${state.position}"></div><div class="aws-actions"><button type="button" class="aws-main" data-place>${tr('放開小球','Release bead')}</button></div></details>
        </figure>
      </div>
      <section class="nl-results" data-results hidden aria-label="${tr('量測結果','Measurement results')}"></section>
      <details><summary>${tr('公式與模擬假設','Formulas and model assumptions')}</summary><p>${tr('L 是兩個換能器相對端面之間的固定距離，N 是你實際放上的小球數。本模擬設定兩端為壓力波腹：兩端到最近節點各為 λ/4，相鄰節點相距 λ/2。放滿時 L = λ/4 + (N − 1)λ/2 + λ/4 = Nλ/2。','L is the fixed distance between the facing emitter surfaces; N is the number of beads you placed. Both ends are pressure antinodes: each end is λ/4 from its nearest node, and neighboring nodes are λ/2 apart. When all nodes are filled, L = λ/4 + (N − 1)λ/2 + λ/4 = Nλ/2.')}</p><p>λ = 2L / N　·　v = fλ</p><p>${tr('以 f（kHz）乘上 λ（mm），數值即為 v（m/s）。此理想模型使用 340 m/s，僅提供符合兩端波腹條件的共振間距，忽略端點修正與量測誤差。少放任何一顆球，L 都不變，試算的波長與聲速會偏大。這個公式不適用於任意間距、任意端點相位的聲場。放球容許約 ±0.25 mm 的操作偏差，成功後球會停在節點中心。實際裝置的小球停在節點附近，還需要足夠的聲輻射力支撐重力。','Multiplying f in kHz by λ in mm gives v in m/s. This ideal model uses 340 m/s and only resonant separations with pressure antinodes at both ends, ignoring end corrections and measurement error. Missing any bead leaves L unchanged and overestimates wavelength and sound speed. This formula does not apply to arbitrary separations or boundary phases. Placement allows about ±0.25 mm of input tolerance, then snaps to the node center. In real apparatus, beads rest near nodes and acoustic radiation force must also support their weight.')}</p></details>`;
    const y = z => 210-z*8;
    function draw(failed=false) {
      const {nodes}=model(), top=y(state.gap/2), bottom=y(-state.gap/2);
      const bead = (z, cls='', color='#ffb248') => `<circle class="${cls}" cx="196" cy="${y(z)}" r="6.5" fill="${color}" stroke="#96511e" stroke-width="1.4"/>`;
      find('[data-drawing]').innerHTML = `
        <rect x="95" y="${top}" width="190" height="${bottom-top}" fill="#e8effa" rx="5"/>
        ${(state.guides?nodes:[]).map(z=>`<line x1="95" x2="285" y1="${y(z)}" y2="${y(z)}" stroke="#7785bb" stroke-dasharray="4 4"/>`).join('')}
        <path d="M78 ${top} h-7 V${bottom} h7" fill="none" stroke="#526783"/>
        <text x="60" y="210" transform="rotate(-90 60 210)" text-anchor="middle">L = ${state.gap.toFixed(2)} mm</text>
        <rect x="95" y="${top-18}" width="190" height="18" rx="4" fill="#223453"/><rect x="95" y="${bottom}" width="190" height="18" rx="4" fill="#223453"/>
        <text x="190" y="${top-27}" text-anchor="middle">${tr('上方換能器','Upper emitter')}</text><text x="190" y="${bottom+38}" text-anchor="middle">${tr('下方換能器','Lower emitter')}</text>
        ${state.placed.map(i=>bead(nodes[i])).join('')}
        <rect x="64" y="425" width="250" height="78" rx="16" fill="#e1e9f5" stroke="#c4d1e5"/>
        <text x="190" y="416" text-anchor="middle">${tr('從這裡拿取小球','Pick up a bead here')}</text>
        ${Array.from({length:12-state.placed.length},(_,i)=>`<circle data-supply="${i}" cx="${108+(i%6)*33}" cy="${447+Math.floor(i/6)*32}" r="14" fill="transparent"/><circle pointer-events="none" cx="${108+(i%6)*33}" cy="${447+Math.floor(i/6)*32}" r="7" fill="#ffb248" stroke="#96511e" stroke-width="1.4"/>`).join('')}
        ${candidate?`<circle class="${failed?'nl-falling':''}" cx="${candidate.x}" cy="${y(state.position)}" r="7" fill="${failed?'#dd7568':'#ffb248'}" stroke="#96511e" stroke-width="1.4"/>`:''}`;

    }
    function position() {
      find('#nl-height').value=state.position;
      find('[data-height]').textContent=state.position.toFixed(2)+' mm';
      find('#nl-height').setAttribute('aria-valuetext',state.position.toFixed(2)+' mm');
      draw();
    }
    function result() {
      const box=find('[data-results]'); box.hidden=!state.recorded;
      if (!state.recorded) {box.innerHTML='';return;}
      const {nodes}=model(), {n,length,wavelength,v}=measurement();
      if(n===0){box.innerHTML=`<h4>${tr('這次的量測紀錄','This measurement')}</h4><p>${tr('已放上','Placed')} ${n} ${tr('顆小球。請至少放上一顆球，再用固定換能器間距 L 與球數 N 試算。','beads. Place at least one bead to estimate wavelength and sound speed using fixed emitter separation L and bead count N.')}</p><p class="nl-warning">${tr('還有節點沒有放到球，請繼續探索。','Some nodes are still empty. Keep exploring.')}</p>`;return;}
      const missing=state.placed.length<nodes.length;
      const fields=[
        [tr('換能器間距 L','Emitter separation L'),state.gap.toFixed(2)+' mm'],
        [tr('小球數量 N','Bead count N'),n],
        [tr('頻率 f','Frequency f'),state.frequency+' kHz']];
      box.innerHTML=`<h4>${tr('這次的量測紀錄','This measurement')}</h4><dl class="nl-record">${fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="nl-calculated"><div><span>${tr('波長 λ','Wavelength λ')}</span><strong>${wavelength.toFixed(2)} <small>mm</small></strong></div><div><span>${tr('聲速 v','Sound speed v')}</span><strong>${v.toFixed(1)} <small>m/s</small></strong></div></div>
        <p class="aws-formula">λ = 2 × ${length.toFixed(2)} ÷ ${n} = ${wavelength.toFixed(2)} mm<br>v = ${state.frequency} × ${wavelength.toFixed(2)} ≈ ${v.toFixed(1)} m/s</p>
        <p>${tr('理論參考值','Theory reference')}: 340 m/s · ${tr('相對差異','Relative difference')}: ${(Math.abs(v-speed)/speed*100).toFixed(1)}%</p>
        <p class="${missing?'nl-warning':''}">${missing?tr('還有節點沒有放到球。你可以補上小球後，再記錄一次。','Some nodes are still empty. Add more beads and record again.'):tr('已找到所有節點，這次結果與理論一致。','You found every node. This result agrees with theory.')}</p>
        <p>${tr('本次計算固定使用換能器間距 L。漏放任何位置的小球都會讓 N 偏小，使波長與聲速的估計偏大。','This calculation uses fixed emitter separation L. Missing a bead anywhere reduces N and overestimates wavelength and sound speed.')}</p>`;
    }
    function refresh(message) {
      const {nodes}=model();
      find('[data-f]').textContent=state.frequency+' kHz'; find('[data-gap]').textContent=state.gap.toFixed(2)+' mm';
      find('#aws-frequency').setAttribute('aria-valuetext',state.frequency+' kHz');find('#aws-gap').setAttribute('aria-valuetext',state.gap.toFixed(2)+' mm');
      find('#nl-height').min=-state.gap/2; find('#nl-height').max=state.gap/2;
      find('[data-progress]').textContent=tr(`已放上 ${state.placed.length} 顆小球`,`Placed ${state.placed.length} beads`);
      find('[data-record]').disabled=false;
      find('[data-place]').disabled=false;
      find('[data-clear]').disabled=state.placed.length===0;
      if(message) find('[data-feedback]').textContent=message;
      position();result();
    }
    for(const [selector,key] of [['#aws-frequency','frequency'],['#aws-gap','gap']]) {
      find(selector).addEventListener('input',e=>{
        state[key]=Number(e.target.value);tuneGap(state.gap);if(key==='frequency')find('#aws-gap').value=state.gap;state.placed=[];state.recorded=false;candidate=null;dragging=null;
        state.position=Math.max(-state.gap/2,Math.min(state.gap/2,state.position));refresh(text.reset);
      });
    }
    find('#nl-height').addEventListener('input',e=>{state.position=Number(e.target.value);candidate={x:196};position();});
    find('[data-guides]').addEventListener('change',e=>{state.guides=e.target.checked;draw();});
    function release(inField=true) {
      const {nodes}=model();
      const i=inField?nodes.findIndex(z=>Math.abs(z-state.position)<=.25000001):-1;
      if(i<0){find('[data-feedback]').textContent=tr('小球掉下去了。換個位置再試一次。','The bead fell. Try another position.');draw(true);candidate=null;return;}
      if(state.placed.includes(i)){find('[data-feedback]').textContent=tr('這裡已經有小球。試試其他位置。','There is already a bead here. Try another position.');candidate=null;draw();return;}
      state.placed.push(i);state.recorded=false;candidate=null;
      refresh(tr('小球懸浮了！你可以繼續探索，或記錄這次量測。','The bead is levitating! Keep exploring or record your measurement.'));
    }
    const svg=find('.nl-stage');
    function localPoint(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
    function moveBead(e){const p=localPoint(e);state.position=(210-p.y)/8;candidate={x:p.x};draw();}
    svg.addEventListener('pointerdown',e=>{
      if(dragging!==null || !e.target.closest('[data-supply]') || (e.pointerType==='mouse'&&e.button!==0))return;
      e.preventDefault();dragging=e.pointerId;svg.setPointerCapture(e.pointerId);moveBead(e);
    });
    svg.addEventListener('pointermove',e=>{if(e.pointerId===dragging){e.preventDefault();moveBead(e);}});
    svg.addEventListener('pointerup',e=>{
      if(e.pointerId!==dragging)return;
      moveBead(e);const inside=candidate.x>=95&&candidate.x<=285&&Math.abs(state.position)<state.gap/2;
      dragging=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);
      release(inside);
    });
    function cancelDrag(e){if(e.pointerId===dragging){dragging=null;candidate=null;draw();}}
    svg.addEventListener('pointercancel',cancelDrag);svg.addEventListener('lostpointercapture',cancelDrag);
    find('[data-place]').addEventListener('click',()=>{candidate={x:196};release(Math.abs(state.position)<state.gap/2);});
    find('[data-clear]').addEventListener('click',()=>{state.placed=[];state.recorded=false;candidate=null;refresh(text.empty);});
    find('[data-record]').addEventListener('click',()=>{
      state.recorded=true;refresh(text.recorded);
    });
    refresh(state.recorded?text.recorded:text.ready);
  };
})();
