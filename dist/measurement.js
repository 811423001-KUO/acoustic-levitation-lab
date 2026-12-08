(() => {
  'use strict';
  const clips=new Map();
  let active=null, root=null, en=false;
  const tr=(zh,english)=>en?english:zh;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const find=key=>root?.querySelector('[data-mm="'+key+'"]');
  const title=(zh,english)=>esc(tr(zh,english));
  const button=(key,zh,english)=>`<button type="button" data-mm="${key}">${title(zh,english)}</button>`;
  function track() {
    if(!active.tracks.has(active.fps)) active.tracks.set(active.fps,{frame:0,points:new Map()});
    return active.tracks.get(active.fps);
  }
  const lastFrame=()=>Math.max(0,Math.round(active.duration*active.fps)-1);
  const targetTime=()=>Math.min((track().frame+.5)/active.fps,Math.max(0,active.duration-.00001));
  const ordered=()=>Array.from(track().points,([frame,p])=>({frame,...p})).sort((a,b)=>a.frame-b.frame);
  function rows() {
    if(!active.cal) return [];
    const all=ordered();
    if(!all.length) return [];
    const finalY=all[all.length-1].y;
    return all.map(p=>({frame:p.frame,t:(p.frame-all[0].frame)/active.fps,y:(finalY-p.y)*active.cal.scale}));
  }
  const fileId=file=>JSON.stringify([file.name,file.size,file.lastModified,file.type]);
  function validVideo(clip) {return Number.isFinite(clip.video.duration)&&clip.video.duration>0&&clip.video.videoWidth>0&&clip.video.videoHeight>0;}
  function load(file) {
    if(!file) return;
    const id=fileId(file);
    if(clips.has(id)) {activate(clips.get(id));return;}
    const video=document.createElement('video');
    video.muted=true; video.playsInline=true; video.preload='auto';
    const clip={id,file,url:URL.createObjectURL(file),video,fps:30,fpsMode:'30',tracks:new Map(),duration:0,ready:false,displayed:-1,
      cal:null,draft:[],length:'',calibrating:true,error:false,reading:false};
    clips.set(id,clip);active=clip;render();
    video.addEventListener('error',()=>{clip.error=true;clip.ready=false;if(active===clip)render();});
    video.addEventListener('loadedmetadata',()=>{
      if(!validVideo(clip)){clip.error=true;if(active===clip)render();return;}
      clip.duration=video.duration;
      if(active===clip){render();seek(track().frame);}
    });
    const refresh=()=>{if(active===clip && clip.duration && !clip.error) settle();};
    video.addEventListener('loadeddata',refresh);
    video.addEventListener('seeked',refresh);
    video.src=clip.url; video.load();
  }
  function activate(clip) {
    if(active) active.video.pause();
    active=clip;render();
    if(active.duration && !active.error)seek(track().frame);
  }
  function settle(){
    if(!active || !active.duration || active.error) return;
    const v=active.video;
    // Clicking remains disabled until the requested midpoint belongs to the decoded frame.
    if(v.readyState<2 || v.seeking || Math.abs(v.currentTime-targetTime())>Math.min(.03,.24/active.fps)) return;
    active.ready=true;active.displayed=track().frame;
    update();
  }
  function seek(index){
    if(!active?.duration || active.error || !Number.isFinite(index))return;
    const current=track();
    current.frame=Math.min(lastFrame(),Math.max(0,Math.round(index)));
    active.ready=false; active.displayed=-1;
    const target=targetTime(), v=active.video;
    update();
    if(v.readyState>=2 && !v.seeking && Math.abs(v.currentTime-target)<1e-6){settle();return;}
    try{v.currentTime=target;}catch{active.error=true;render();}
  }
  function setFps(value,mode){
    if(!active)return;
    if(!Number.isFinite(value) || value<1 || value>2000) {
      const field=find('custom-fps');
      field?.setCustomValidity(tr('請填入 1 到 2000 之間的實際每秒格數。','Enter the actual frame rate from 1 to 2000 fps.'));field?.reportValidity();return;
    }
    active.fpsMode=mode;active.fps=value;active.ready=false;render();seek(track().frame);
  }
  function draw() {
    const canvas=find('canvas');
    if(!canvas || !active?.duration)return;
    const v=active.video, factor=Math.min(1,1600/Math.max(v.videoWidth,v.videoHeight));
    const w=Math.max(1,Math.round(v.videoWidth*factor)),h=Math.max(1,Math.round(v.videoHeight*factor));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const c=canvas.getContext('2d');
    if(!c)return;
    c.setTransform(1,0,0,1,0,0);c.fillStyle='#192b40';c.fillRect(0,0,w,h);
    if(!active.ready || active.displayed!==track().frame || v.readyState<2 || v.seeking)return;
    c.drawImage(v,0,0,w,h);
    const sx=w/v.videoWidth,sy=h/v.videoHeight,mark=Math.max(4,Math.min(w,h)/75);
    const reference=active.calibrating?active.draft:active.cal?.points;
    function cross(p,color) {
      const x=p.x*sx,y=p.y*sy;
      for(const [ink,line] of [['#1a2739',4],[color,2]]) {
        c.strokeStyle=ink;c.lineWidth=Math.max(.8,mark/6)*line;
        c.beginPath();c.arc(x,y,mark,0,2*Math.PI);c.stroke();
        c.beginPath();c.moveTo(x-mark*1.5,y);c.lineTo(x-mark*.5,y);c.moveTo(x+mark*.5,y);c.lineTo(x+mark*1.5,y);
        c.moveTo(x,y-mark*1.5);c.lineTo(x,y-mark*.5);c.moveTo(x,y+mark*.5);c.lineTo(x,y+mark*1.5);c.stroke();
      }
    }
    if(reference?.length===2){
      c.beginPath();c.moveTo(reference[0].x*sx,reference[0].y*sy);c.lineTo(reference[1].x*sx,reference[1].y*sy);
      c.strokeStyle='#4de1db';c.lineWidth=Math.max(2,mark/3);c.stroke();
    }
    reference?.forEach(p=>cross(p,'#81fff1'));
    const bead=track().points.get(track().frame);
    if(bead) cross(bead,'#ffbc48');
  }
  function point(event) {
    if(!active?.ready || active.video.seeking || active.displayed!==track().frame)return;
    const canvas=find('canvas'), box=canvas.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const u=(event.clientX-box.left)/box.width,v=(event.clientY-box.top)/box.height;
    if(u<0||u>1||v<0||v>1)return;
    const p={x:u*active.video.videoWidth,y:v*active.video.videoHeight};
    if(active.calibrating) {
      if(active.draft.length>=2)active.draft=[];
      active.draft.push(p);update();return;
    }
    if(!active.cal)return;
    track().points.set(track().frame,p);
    if(track().frame<lastFrame()) seek(track().frame+1); else update();
  }
  function commitScale() {
    if(!active?.calibrating || active.draft.length!==2)return;
    const val=Number(active.length),[a,b]=active.draft,pixels=Math.hypot(a.x-b.x,a.y-b.y);
    if(!(val>0 && Number.isFinite(val) && pixels>=2))return;
    active.cal={points:[a,b],mm:val,scale:val/pixels};active.calibrating=false;
    render();update();
  }
  function update(){
    if(!root?.isConnected || !active?.duration || !find('canvas'))return;
    const current=track(), frame=current.frame;
    const actual=active.ready && active.displayed===frame && !active.video.seeking;
    const pts=ordered(), cal=active.calibrating;
    find('slider').max=lastFrame();find('slider').value=frame;
    find('slider').setAttribute('aria-valuetext',tr(`第 ${frame} 格`,`Frame ${frame}`));
    find('frame').textContent=tr(`第 ${frame} / ${lastFrame()} 格 · ${(frame/active.fps).toFixed(3)} s`,`Frame ${frame} / ${lastFrame()} · ${(frame/active.fps).toFixed(3)} s`);
    for(const key of ['back','back10']) find(key).disabled=frame===0;
    for(const key of ['next','next10']) find(key).disabled=frame===lastFrame();
    const message= !actual?tr('正在讀取此格，請稍候。','Loading this frame…'):
      cal?(active.draft.length===0?tr('點第一個尺刻度或螺絲中心。','Click the first ruler mark or screw center.'):
        active.draft.length===1?tr('點第二個刻度或螺絲中心。','Click the second mark or screw center.'):
        tr('已選兩點。填入實際距離，套用校正。','Two points selected. Enter their real distance and apply the scale.')):
      tr('點一下這一格的球心。網站會記下位置，再前進一格。','Click the bead center. The position is recorded and the video advances one frame.');
    find('status').textContent=message;
    const edit=find('marked');
    if(!cal && edit) {
      // Rebuild the list only when the stored points or their reference scale change.
      const values=rows();const currentOptions=values.map(r=>`<option value="${r.frame}">${r.frame} · ${r.t.toFixed(3)} s · ${r.y.toFixed(2)} mm</option>`).join('');
      if(edit.dataset.saved!==currentOptions){edit.innerHTML=`<option value="">${title('選已記錄的影格','Choose a marked frame')}</option>`+currentOptions;edit.dataset.saved=currentOptions;}
      edit.value=current.points.has(frame)?String(frame):'';
      edit.disabled=pts.length===0;
      find('delete').disabled=!actual || !current.points.has(frame);
    }
    if(cal) {
      const [p,q]=active.draft;
      const valid=Number.isFinite(Number(active.length))&&Number(active.length)>0&&p&&q&&Math.hypot(q.x-p.x,q.y-p.y)>=2;
      find('apply').disabled=!valid;
      if(p&&q&&Math.hypot(q.x-p.x,q.y-p.y)<2) find('status').textContent=tr('兩點太近。請重新點兩個相距較遠的刻度。','The marks overlap. Select two farther-apart marks again.');
    }
    const exportReady=!cal && pts.length>=6 && !!active.cal;
    find('csv').disabled=!exportReady;find('fit').disabled=!exportReady;
    const lead=tr(`已記錄 ${pts.length} 個球心`,`${pts.length} bead positions recorded`);
    find('stats').textContent=pts.length?lead+tr(`。起點為第 ${pts[0].frame} 格，零位移取第 ${pts.at(-1).frame} 格。`,`. Time starts at frame ${pts[0].frame}. Zero displacement is at frame ${pts.at(-1).frame}.`):lead;
    draw();
  }
  function csv(){
    if(!active || !active.cal || active.calibrating)return;
    const data=rows();if(data.length<6)return;
    const contents='time_s,displacement_mm\r\n'+data.map(r=>`${r.t.toFixed(8)},${r.y.toFixed(8)}`).join('\r\n')+'\r\n';
    const url=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=active.file.name.replace(/\.[^/.]+$/,'')+'-oscillation.csv';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function render() {
    if(!root?.isConnected) return;
    const clip=active, ok=clip?.duration&&!clip.error;
    root.innerHTML=`<div class="meas-choose">
      <button type="button" data-mm="browse" class="meas-upload">${clip?title('選擇另一部本機影片','Choose another local video'):title('選擇本機實驗影片','Choose a local experiment video')}</button>
      <input type="file" data-mm="file" hidden aria-label="${title('選取這台裝置的實驗影片','Select an experiment video from this device')}" accept="video/*,.mov,.webm,.mp4">
      <p class="meas-help">${title('使用固定格率、原速播放的影片。請勿使用已放慢或加快播放的匯出檔。影片只在此瀏覽器讀取。','Use a constant-frame-rate video at its original speed. A slow-motion or sped-up export changes the timing. The video stays in this browser.')}</p>
      ${clips.size ? `<label class="meas-control">${title('目前影片','Current video')}<select data-mm="clip">${Array.from(clips.values(),(v,i)=>`<option value="${i}" ${v===active?'selected':''}>${esc(v.file.name)}</option>`).join('')}</select></label>`:''}
      </div>
      ${clip&&!ok?`<p class="meas-status" role="status">${clip.error?title('無法讀取影片或影片長度。請以瀏覽器可播放的原速 MP4 或 WebM 重新選取。','This video or its duration could not be read. Choose a compatible MP4 or WebM at its original speed.'):title('讀取影片中…','Loading video…')}</p>`:''}
      ${ok?`<div class="video-layout"><div><div class="video-stage"><canvas data-mm="canvas" style="width:auto;height:auto;max-width:100%;max-height:min(62vh,600px);display:inline-block;border:0;padding:0" role="img" aria-label="${title('影片畫面，可點刻度或球心','Video frame for selecting reference marks and bead centers')}"></canvas></div><p class="meas-status" data-mm="status" role="status"></p></div>
        <div class="meas-controls"><label class="meas-control">${title('影片的實際格率（fps）','Actual frame rate (fps)')}<select data-mm="fps">${[24,25,30,50,60,120,240,'custom'].map(v=>`<option value="${v}" ${String(v)===clip.fpsMode?'selected':''}>${v==='custom'?title('自訂格率','Custom frame rate'):v+' fps'}</option>`).join('')}</select></label>
        ${clip.fpsMode==='custom'?`<label class="meas-control">${title('自訂每秒格數','Frames per second')}<input data-mm="custom-fps" type="number" min="1" max="2000" step="any" value="${clip.fps}"></label>`:''}
        <p class="meas-help">${title('對照拍攝設定填寫。每個格率各自保留取點，切回即可繼續。','Match the recording settings. Marks are kept separately for each frame rate so you can return to them.')}</p>
        <label class="meas-control"><span>${title('找出受擾動的影格','Find the frame showing the disturbance')}</span><span class="meas-numbers" data-mm="frame"></span><input data-mm="slider" class="meas-range" type="range" min="0" step="1"></label>
        <div class="row">${button('back10','退 10 格','Back 10')}${button('back','上一格','Back 1')}${button('next','下一格','Next 1')}${button('next10','進 10 格','Next 10')}</div>
        ${clip.calibrating?`<div class="meas-control"><strong>${title('校正長度','Calibrate length')}</strong>
        <label class="meas-unit">${title('兩刻度或螺絲中心的距離（mm）','Distance between marks or screw centers (mm)')}<input data-mm="length" type="number" min="0.000001" step="any" value="${esc(clip.length)}"></label>
        <div class="row">${button('apply','套用校正','Apply scale')}${button('clear-ref','重點兩端','Remark ends')}${clip.cal?button('cancel','取消重校','Cancel recalibration'):''}</div></div>`:
        `<div class="row"><span>${title('校正長度','Reference length')} ${Number(clip.cal.mm.toPrecision(6))} mm</span>${button('recal','重新校正','Recalibrate')}</div>
        <label class="meas-control">${title('修改球心位置','Edit a marked position')}<select data-mm="marked"></select></label><div class="row">${button('delete','刪除此格的點','Delete this mark')}</div>
        <p class="meas-help">${title('回到已記錄的影格，再點球心即可更正。校正長度改變後，所有位移會一起換算。','Return to a marked frame and click the bead again to correct its position. Recalibration updates every displacement.')}</p>`}
        </div></div>
        <p class="meas-help">${title('從擾動後開始點，直到小球穩定。最後一個影格的球心當作零位移，向上為正；第一個取點是 0 秒。至少記錄 6 個不同影格，盡量涵蓋幾次來回振動。','Mark from the disturbance until the bead settles. The final marked frame sets zero displacement, with upward positive. The first marked frame sets zero time. Mark at least six distinct frames and cover several oscillations.')}</p>
        <p data-mm="stats" class="meas-stats"></p><div class="meas-export">${button('csv','下載 CSV','Download CSV')}${button('fit','使用這組量測做擬合','Fit these measurements')}</div><p data-mm="notice" role="status" class="meas-status"></p>`:''}`;
    find('browse').addEventListener('click',()=>find('file').click());
    find('file').addEventListener('change',e=>load(e.target.files[0]));
    find('clip')?.addEventListener('change',e=>activate(Array.from(clips.values())[Number(e.target.value)]));
    if(!ok)return;
    find('fps').addEventListener('change',e=>setFps(e.target.value==='custom'?active.fps:Number(e.target.value),e.target.value));
    find('custom-fps')?.addEventListener('input',e=>e.target.setCustomValidity(''));
    find('custom-fps')?.addEventListener('change',e=>setFps(e.target.valueAsNumber,'custom'));
    find('slider').addEventListener('input',e=>seek(Number(e.target.value)));
    for(const [key,inc] of [['back10',-10],['back',-1],['next',1],['next10',10]])find(key).addEventListener('click',()=>seek(track().frame+inc));
    find('canvas').addEventListener('click',point);
    if(clip.calibrating) {
      find('length').addEventListener('input',e=>{active.length=e.target.value;update();});
      find('clear-ref').addEventListener('click',()=>{active.draft=[];update();});
      find('apply').addEventListener('click',commitScale);
      find('cancel')?.addEventListener('click',()=>{active.calibrating=false;active.length=String(active.cal.mm);render();});
    }else{
      find('recal').addEventListener('click',()=>{active.calibrating=true;active.draft=[];active.length=String(active.cal.mm);render();});
      find('marked').addEventListener('change',e=>{if(e.target.value!=='')seek(Number(e.target.value));});
      find('delete').addEventListener('click',()=>{if(active.ready&&active.displayed===track().frame){track().points.delete(track().frame);update();}});
    }
    find('csv').addEventListener('click',csv);
    find('fit').addEventListener('click',()=>{
      const data=rows();if(data.length<6 || active.calibrating)return;
      if(typeof window.acousticUseFitData!=='function'){find('notice').textContent=tr('資料分析尚未載入。','Data analysis has not loaded.');return;}
      try{window.acousticUseFitData(data.map(({t,y})=>({t,y})),{source:'experiment'});location.hash='analysis';}
      catch{find('notice').textContent=tr('請檢查時間與位置後重試。','Check the times and positions, then try again.');}
    });
    update();
  }
  window.mountMeasurement=(host,lang)=>{root=host;en=lang==='en';if(!root)return;render();if(active?.duration&&!active.error)seek(track().frame);};
  window.unmountMeasurement=()=>{root=null;};
})();
