(() => {
  'use strict';
  const tau = 2 * Math.PI;
  const sourceUrl = 'https://sites.google.com/gms.ndhu.edu.tw/iots/semester-ii/2-9-acoustic-levitation';
  let host, english = false, statusCode = '', importing = false, generation = 0;
  let state;
  let draft = { text:'', table:null, x:0, y:1, time:'s', unit:'cm', direction:'up', fps:30 };
  const tr = (zh,en) => english ? en : zh;
  const $ = sel => host.querySelector('[data-fit="'+sel+'"]');
  const number = (v,n=5) => String(Number(v.toPrecision(n)));
  const safe = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const median = a => { const v=a.slice().sort((x,y)=>x-y), i=Math.floor(v.length/2);return v.length%2 ? v[i] : (v[i-1]+v[i])/2; };
  const names = ['A','freq','beta','phase','eq'];
  const paramInfo = () => [
    [tr('初始振幅','Initial amplitude'),'A','mm'],[tr('振動頻率','Oscillation frequency'),'f','Hz'],
    [tr('衰減率','Decay rate'),'β','s⁻¹'],[tr('初相位','Initial phase'),'φ','°'],[tr('平衡位置','Equilibrium position'),'zₑ','mm']
  ];
  const msg = code => ({
    few:tr('至少需要 6 個不同時間的數值點。','Supply at least six numeric points at distinct times.'),
    flat:tr('位置幾乎沒有變化，這段資料無法估計振動頻率。','The position is effectively constant, so this segment cannot identify a frequency.'),
    notbl:tr('找不到兩個資料欄。請貼上逗號、定位字元或分號分隔的資料。','Two columns are needed. Paste comma-, tab-, or semicolon-separated data.'),
    same:tr('請分別選擇時間欄和位置欄。','Choose different columns for time and position.'),
    fps:tr('請填寫拍攝時的實際格率，例如 30 或 60。','Enter the frame rate used for recording, such as 30 or 60.'),
    frame:tr('影格編號應為非負整數。請確認所選欄位或切換為秒。','Frame indices must be non-negative integers. Check the column or select seconds.'),
    dup:tr('兩筆以上資料具有相同時間。請保留每格一個球心，再重新匯入。','Some times repeat. Keep one ball position per frame and import again.'),
    large:tr('請裁出振動片段，最多可匯入 12,000 筆或 2 MB。','Trim to the oscillation segment. The limit is 12,000 rows or 2 MB.'),
    fail:tr('無法讀取檔案，請改用貼上資料。','The file could not be read. Try pasting its contents.'),
    done:tr('已估計參數。請沿著各個波峰檢查擬合效果。','Parameters estimated. Check how the curve follows successive peaks.'),
    imported:tr('資料已載入，請調整參數或點選自動擬合。','Data loaded. Adjust the parameters or select Auto fit.'),
    len:tr('時間跨度太短或數值範圍過大，請檢查單位。','Check the units. The time span is too short or the numerical range is too large.'),
    fitting:tr('正在估計參數…','Estimating parameters…')
  }[code] || '');

  function signal(t,p) {
    return p.eq+p.A*Math.exp(-p.beta*t)*Math.cos(tau*p.freq*t+p.phase*Math.PI/180);
  }
  function setupPoints(points, source, massUg=null, excluded=0) {
    if(points.length>12000) throw Error('large');
    if(points.length<6) throw Error('few');
    const clean=points.map(p=>({t:p.t,y:p.y})).sort((a,b)=>a.t-b.t);
    const start=clean[0].t;
    for(let i=0;i<clean.length;i++){
      clean[i].t-=start;
      if(!Number.isFinite(clean[i].y) || !Number.isFinite(clean[i].t)) throw Error('len');
      if(i && clean[i].t===clean[i-1].t) throw Error('dup');
    }
    const ys=clean.map(p=>p.y),lo=Math.min(...ys),hi=Math.max(...ys),span=clean[clean.length-1].t;
    const delta=median(clean.slice(1).map((p,i)=>p.t-clean[i].t));
    if(!(span>1e-10) || span>1e12 || Math.max(Math.abs(lo),Math.abs(hi))>1e12 || !Number.isFinite(delta)) throw Error('len');
    const half=Math.max((hi-lo)/2,.001), center=(hi+lo)/2;
    const eq=ys.slice(-Math.max(2,Math.ceil(ys.length*.1))).reduce((x,y)=>x+y,0)/Math.max(2,Math.ceil(ys.length*.1));
    state={ points:clean, source, massUg:Number.isFinite(massUg)&&massUg>0?massUg:null, excluded, span,delta,lo,hi,
      params:{ A:Math.max(half,Math.abs(ys[0]-eq)),freq:Math.min(2/span,.42/delta),beta:1/span,phase:ys[0]>=eq?0:180,eq },
      limits:[[0,half*4],[.02/span,Math.max(.04/span,.49/delta)],[0,15/span],[-180,180],[center-3*half,center+3*half]] };
    generation++;
  }
  function loadDemo() {
    const model={A:1.65,freq:6.2,beta:3.1,phase:14,eq:.16};
    const points=Array.from({length:91},(_,i)=>({t:i/100,y:signal(i/100,model)+.025*Math.sin(i*2.4)+.012*Math.cos(i*1.69)}));
    setupPoints(points,'demo',130);state.params={A:1.5,freq:5.9,beta:2.55,phase:8,eq:.18};
    statusCode='';
  }

  // At a trial frequency and decay, cosine, sine and equilibrium are linear coefficients.
  function solveAt(points,beta,freq) {
    let cu=0,cv=0,cy=0,uu=0,vv=0,uv=0,uy=0,vy=0,yy=0;
    const ref=points[0].y;
    for(const p of points) {
      const e=Math.exp(-beta*p.t),a=tau*freq*p.t;
      const u=e*Math.cos(a),v=e*Math.sin(a),y=p.y-ref;
      cu+=u;cv+=v;cy+=y;uu+=u*u;vv+=v*v;uv+=u*v;uy+=u*y;vy+=v*y;yy+=y*y;
    }
    const n=points.length;
    uu-=cu*cu/n;vv-=cv*cv/n;uv-=cu*cv/n;uy-=cu*cy/n;vy-=cv*cy/n;yy-=cy*cy/n;
    const det=uu*vv-uv*uv;
    if(det<=1e-12*Math.max(1,uu*vv)) return null;
    const pc=(uy*vv-vy*uv)/det,ps=(vy*uu-uy*uv)/det;
    return {error:Math.max(0,yy-pc*uy-ps*vy)/n, params:{A:Math.hypot(pc,ps),freq,beta,phase:Math.atan2(-ps,pc)*180/Math.PI,eq:ref+(cy-pc*cu-ps*cv)/n}};
  }
  function estimate(s) {
    if(s.hi-s.lo<=1e-10*Math.max(1,Math.abs(s.hi))) throw Error('flat');
    const src=s.points,n=src.length,keep=Math.min(400,n);
    const sample=n===keep?src:Array.from({length:keep},(_,i)=>{
      if(i===0) return src[0]; if(i===keep-1) return src[n-1];
      return src[Math.round((i+.31*Math.sin(i*2.39996))*(n-1)/(keep-1))];
    });
    const f0=.08/s.span,f1=.495/s.delta;
    const steps=Math.max(32,Math.min(1300,Math.ceil((f1-f0)*s.span*5)));
    let best=null;
    function attempt(data,b,f) {
      if(b<0 || f<f0 || f>f1) return;
      const guess=solveAt(data,b,f);
      if(guess && (!best || guess.error<best.error)) best=guess;
    }
    for(const scale of [0,.6,1.8,4,8,14,24])
      for(let i=0;i<=steps;i++) attempt(sample,scale/s.span,f0+(f1-f0)*i/steps);
    if(!best) throw Error('len');
    best=solveAt(src,best.params.beta,best.params.freq);
    let df=(f1-f0)/steps,db=3/s.span;
    for(let i=0;i<36;i++) {
      const p=best.params;
      for(const d of [-1,0,1]) for(const f of [-1,0,1]) if(d||f) attempt(src,p.beta+d*db,p.freq+f*df);
      if(p===best.params) {df/=2;db/=2;}
      if(df<1e-6/s.span && db<1e-5/s.span) break;
    }
    return best.params;
  }

  function csvFields(line,sep) {
    if(sep===' ') return line.trim().split(/\s+/);
    const fields=[];let value='',quoted=false;
    for(let i=0;i<line.length;i++) {
      const ch=line[i];
      if(ch==='"') {
        if(quoted && line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;
      } else if(ch===sep && !quoted) { fields.push(value.trim());value=''; }
      else value+=ch;
    }
    fields.push(value.trim());return fields;
  }
  function tableFromText(text) {
    if(text.length>2e6) throw Error('large');
    const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).filter(l=>l.trim() && !l.trim().startsWith('#'));
    if(lines.length<2) throw Error('notbl');
    if(lines.length>12001) throw Error('large');
    const line=lines[0];
    const sep=line.includes('\t')?'\t':line.includes(';')?';':line.includes(',')?',':' ';
    const rows=lines.map(l=>csvFields(l,sep));
    const num=str=>{
      if(str===undefined || !String(str).trim()) return NaN;
      let val=String(str).trim();if(sep===';') val=val.replace(',','.');
      return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(val)?Number(val):NaN;
    };
    // A numeric first row may include other non-numeric metadata columns.
    const header=rows[0].filter(v=>Number.isFinite(num(v))).length<2;
    const labels=header?rows.shift():Array.from({length:rows[0].length},(_,i)=>String(i+1));
    if(labels.length<2) throw Error('notbl');
    return {rows,labels,num};
  }
  function infer(table) {
    const labels=table.labels.map(s=>s.toLowerCase().trim());
    let x=labels.findIndex(s=>/(time|frame|slice|時間|影格|^t($|[^a-z]))/.test(s));
    let y=labels.findIndex(s=>/(position|displacement|centroid.?y|位置|位移|^y($|[^a-z])|^z($|[^a-z]))/.test(s));
    if(x<0) x=0;if(y<0 || y===x) y=x===0?1:0;
    const frame=/frame|slice|影格/.test(labels[x]);
    const unit=/(?:mm|毫米|公釐)/.test(labels[y])?'mm':/\(m\)|\[m\]|_m$/.test(labels[y])?'m':'cm';
    return {x,y,time:frame?'frame':/ms|毫秒/.test(labels[x])?'ms':'s',unit,direction:frame?'down':'up'};
  }
  function importRows(d) {
    if(d.x===d.y) throw Error('same');
    if(d.time==='frame' && (!Number.isFinite(+d.fps)|| +d.fps<=0)) throw Error('fps');
    const scale={mm:1,cm:10,m:1000}[d.unit];
    const ts=d.time==='frame'?1/d.fps:d.time==='ms'?.001:1;
    const points=[];let skipped=0;
    for(const row of d.table.rows) {
      const t=d.table.num(row[d.x]),y=d.table.num(row[d.y]);
      if(!Number.isFinite(t) || !Number.isFinite(y)) {skipped++;continue;}
      if(d.time==='frame' && (!Number.isInteger(t)||t<0)) throw Error('frame');
      points.push({t:t*ts,y:y*scale});
    }
    if(d.direction==='down' && points.length) {
      const end=points.reduce((a,b)=>a.t>b.t?a:b).y;
      points.forEach(p=>{p.y=end-p.y;});
    }
    setupPoints(points,'import',null,skipped);
  }
  function handoff(points,options={}) {
    if(!Array.isArray(points) || points.some(p=>!p||!Number.isFinite(p.t)||!Number.isFinite(p.y))) throw Error('Invalid time/position data');
    setupPoints(points,options.source==='simulation'?'simulation':'experiment',options.massUg);
    statusCode='imported';importing=false;
    if(host && host.isConnected) render();
    return true;
  }
  window.acousticUseFitData=handoff;

  function button(id,label,accent=false) {
    return '<button type="button" class="ft-button'+(accent?' ft-primary':'')+'" data-cmd="'+id+'">'+label+'</button>';
  }
  function option(value,label,selected) {
    return '<option value="'+safe(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+safe(label)+'</option>';
  }
  function selectField(label,id,items,selected) {
    return '<label class="ft-field">'+label+'<select data-key="'+id+'">'+items.map(([v,l])=>option(v,l,selected)).join('')+'</select></label>';
  }
  function importer() {
    if(!importing) return '';
    const table=draft.table, cols=table?table.labels.map((l,i)=>[i,(i+1)+' · '+l]):[];
    let mapping='';
    if(table) {
      mapping='<div class="ft-fields">'+
        selectField(tr('時間欄','Time column'),'x',cols,draft.x)+selectField(tr('位置欄','Position column'),'y',cols,draft.y)+
        selectField(tr('時間格式','Time format'),'time',[['s',tr('秒（s）','Seconds (s)')],['ms',tr('毫秒（ms）','Milliseconds (ms)')],['frame',tr('影格編號','Frame index')]],draft.time)+
        selectField(tr('原始長度單位','Source length unit'),'unit',[['cm','cm'],['mm','mm'],['m','m']],draft.unit)+
        selectField(tr('位置方向','Position convention'),'direction',[['up',tr('向上為正，保留原點','Up positive, keep origin')],['down',tr('影像 Y 向下，末點歸零','Image Y down, zero at last sample')]],draft.direction)+
        (draft.time==='frame'?'<label class="ft-field">'+tr('實際錄影格率（fps）','Recording frame rate (fps)')+'<input type="number" min="0.01" step="any" data-key="fps" value="'+safe(draft.fps)+'"></label>':'')+'</div>'+
        '<p class="ft-hint">'+tr('首筆時間設為 0。原始影格以（格號 − 起始格號）÷ fps 換算秒；影像 Y 向下時，位移取末格 Y 減去各格 Y。','The first time is set to zero. Frame indices use (frame − first frame) ÷ fps. For downward image Y, displacement is final Y minus current Y.')+'</p>'+button('apply',tr('套用資料','Apply data'),true);
    }
    return '<section class="ft-import" aria-label="'+tr('匯入資料','Import data')+'"><div class="ft-importhead"><h3>'+tr('匯入位置資料','Import position data')+'</h3>'+button('close',tr('關閉','Close'))+'</div><p>'+tr('選 CSV、TSV 或貼上試算表資料。可使用課程的「時間、位置」兩欄，也可使用逐格追蹤的原始欄位。','Open a CSV or TSV, or paste cells from a spreadsheet. Use prepared time and position columns or raw tracked frame coordinates.')+'</p><label class="ft-file">'+tr('從裝置選取檔案','Choose a file')+'<input data-fit="file" type="file" accept=".csv,.tsv,.txt,text/plain,text/csv"></label><label class="ft-field"><span>'+tr('貼上資料','Paste data')+'</span><textarea data-fit="paste" rows="4" spellcheck="false" placeholder="time_s,z_cm&#10;0,0.16&#10;0.01,0.13"></textarea></label><div class="ft-buttons">'+button('read',tr('讀取欄位','Read columns'))+'</div>'+mapping+'<div data-fit="importmsg" class="ft-msg" role="status"></div></section>';
  }
  function sourceLabel() {
    return ({demo:tr('示範資料（合成）','Demo data (synthetic)'),experiment:tr('影片追蹤資料','Video tracking data'),simulation:tr('模擬資料','Simulation data'),import:tr('匯入資料','Imported data')})[state.source];
  }
  function controls() {
    return names.map((key,i)=>{
      const [name,symbol,unit]=paramInfo()[i],v=state.params[key];
      const [lo,hi]=state.limits[i];
      return '<div class="ft-param"><div class="ft-paramtop"><label for="fit-n-'+key+'">'+name+' <i>'+symbol+'</i></label><span><input type="number" id="fit-n-'+key+'" data-num="'+key+'" step="any" value="'+number(v,7)+'" '+(i<3?'min="'+(i===1?'0.000000000001':'0')+'"':'')+'><span class="ft-unit">'+unit+'</span></span></div><input type="range" data-slider="'+key+'" aria-label="'+name+' ('+unit+')" min="'+Math.min(lo,v)+'" max="'+Math.max(hi,v)+'" step="any" value="'+v+'"></div>';
    }).join('');
  }
  function render() {
    if(!host) return;
    host.classList.add('ac-fit');
    host.innerHTML='<div class="ft-tools"><div class="ft-source"><b>'+sourceLabel()+'</b><span>'+state.points.length+' '+tr('個位置點','position samples')+' · '+number(state.span,4)+' s'+(state.excluded?' · '+tr('略過 ','Skipped ')+state.excluded+tr(' 筆非數值列',' nonnumeric rows'):'')+'</span></div><div class="ft-buttons">'+button('import',tr('匯入資料','Import data'))+button('demo',tr('使用示範資料','Use demo data'))+'</div></div>'+
      importer()+'<div class="ft-grid"><div class="ft-plotcol"><section class="ft-plotbox"><div class="ft-plothead"><h3>'+tr('位置隨時間的變化','Position over time')+'</h3><div class="ft-legend"><span><i class="ft-dot"></i>'+tr('資料點','Samples')+'</span><span><i class="ft-line"></i>'+tr('擬合曲線','Model')+'</span></div></div><svg class="ft-chart" data-fit="chart" role="img" aria-label="'+tr('量測位置與阻尼振盪曲線','Position samples and fitted damped oscillation')+'"></svg></section>'+
      '<div class="ft-readings"><div><span>'+tr('均方根誤差','Root mean square error')+'</span><strong data-fit="rmse"></strong></div><div><span>'+tr('振動週期','Oscillation period')+'</span><strong data-fit="period"></strong></div><div><span>'+tr('有效彈性係數','Effective stiffness')+'</span><strong data-fit="stiffness"></strong></div></div>'+
      '<details class="ft-details"><summary>'+tr('模型、球質量與計算方法','Model, bead mass and calculations')+'</summary><p><b>z(t) = zₑ + A e<sup>−βt</sup> cos(2πft + φ)</b></p><p>'+tr('小球在穩定位置附近振動，聲場提供回復力，空氣阻力讓振幅漸小。A 是起始振幅包絡，f 是小球的振動頻率；發射器的超音波頻率要另看。φ 以度數輸入，網站會換為弧度。','Near equilibrium, the sound field provides a restoring force and drag reduces the amplitude. A is the initial amplitude envelope and f is the bead’s oscillation frequency. The transducer drive has its own ultrasound frequency. Phase is entered in degrees and converted to radians.')+'</p><label class="ft-field ft-mass">'+tr('球質量 m（µg）','Bead mass m (µg)')+'<input type="number" data-fit="mass" step="any" min="0" placeholder="'+tr('填入實測值','Measured mass')+'" value="'+(state.massUg===null?'':state.massUg)+'"></label><p>'+tr('時間 t 從首筆起算，位置統一用 mm。模型符合 m z″ + b z′ + k(z − zₑ) = 0，其中 b = 2mβ，k = m[(2πf)² + β²]。計算 k 時將 µg 換成 kg。固定的重力與浮力納入平衡位置 zₑ。','Time starts at the first sample and positions use mm. The model obeys m z″ + b z′ + k(z − zₑ) = 0, with b = 2mβ and k = m[(2πf)² + β²]. Mass is converted from µg to kg for k. The equilibrium position includes constant gravity and buoyancy.')+'</p><p>'+tr('原課程把速度與位置項寫在等號右邊，所以原碼的 b = −2mβ、a = −k。單靠位置曲線能估計 b/m 和 a/m，不能分別求出質量與係數。要換算 k 與阻力係數，需另行量得球質量；重力和其他常力也無法在這一條曲線中分開。','The course code places the velocity and position terms on the right, so its signed coefficients are b = −2mβ and a = −k. Position data identify ratios b/m and a/m. Computing stiffness and drag separately requires an independently measured mass. Gravity and other constant forces cannot be separated by this curve alone.')+'</p><p data-fit="drag"></p><p>'+tr('自動擬合會搜尋頻率與衰減率，並用最小平方法求振幅、相位與平衡位置。波峰少於一個完整週期或拍攝格率過低時，可能有其他曲線同樣接近資料。','Auto fit searches frequency and decay, solving the other parameters by least squares. With less than a full cycle or a low recording frame rate, other curves may fit similarly well.')+'</p><a href="'+sourceUrl+'/programming-codes" target="_blank" rel="noopener">'+tr('原課程振動模型','Original course model')+'</a> · <a href="'+sourceUrl+'/method/data-analysis" target="_blank" rel="noopener">'+tr('原課程資料處理','Original data preparation')+'</a></details></div>'+
      '<aside class="ft-control"><h3>'+tr('調整擬合參數','Adjust model parameters')+'</h3><p class="ft-hint">'+tr('先對齊相鄰波峰，再調整振幅縮小的速度。誤差越小，整體越接近資料點。','Align neighboring peaks, then adjust how fast they shrink. A smaller error indicates a closer overall fit.')+'</p>'+controls()+'<div class="ft-buttons">'+button('auto',tr('自動擬合','Auto fit'),true)+button('download',tr('匯出擬合 CSV','Export fit CSV'))+'</div><div data-fit="message" class="ft-msg" role="status"></div></aside></div>';
    if(importing) $('paste').value=draft.text;
    $('message').textContent=msg(statusCode);
    updateChart();
    host.onclick=handler;host.oninput=onInput;host.onchange=onChange;
  }
  function tick(v) {
    if(Math.abs(v)<1e-10) return '0';
    return number(v,3);
  }
  function tickStep(range) {
    const rough=range/4,base=10**Math.floor(Math.log10(rough)),ratio=rough/base;
    const factor=ratio<1.45?1:ratio<2.25?2:ratio<3.6?2.5:ratio<7.1?5:10;
    return factor*base;
  }
  function updateChart() {
    const p=state.params,points=state.points,svg=$('chart');
    const w=Math.max(295,svg.clientWidth||550),h=Math.max(240,Math.min(350,w*.57)),l=54,r=13,top=24,bottom=42;
    const xmax=state.span;
    const count=Math.min(2600,Math.max(260,Math.ceil(p.freq*xmax*20)));
    const curve=Array.from({length:count+1},(_,i)=>{const t=xmax*i/count;return {t,y:signal(t,p)};});
    let y0=state.lo,y1=state.hi;
    for(const d of curve){y0=Math.min(y0,d.y);y1=Math.max(y1,d.y);}
    const pad=Math.max((y1-y0)*.06,1e-5);y0-=pad;y1+=pad;
    const stepY=tickStep(y1-y0),stepX=tickStep(xmax);
    y0=Math.floor(y0/stepY)*stepY;y1=Math.ceil(y1/stepY)*stepY;
    const x=t=>l+(w-l-r)*t/xmax,y=z=>h-bottom-(h-top-bottom)*(z-y0)/(y1-y0);
    let markup='<title>'+tr('位置對時間的曲線','Position against time')+'</title><rect width="'+w+'" height="'+h+'" fill="white"/>';
    for(let i=0;i<=Math.round((y1-y0)/stepY);i++) {
      const v=y0+i*stepY,py=y(v);
      markup+='<path class="ft-gridline" d="M'+l+' '+py+'H'+(w-r)+'"/><text class="ft-tick" x="'+(l-7)+'" y="'+(py+4)+'" text-anchor="end">'+tick(v)+'</text>';
    }
    for(let i=0;i<=Math.floor(xmax/stepX+1e-8);i++) {
      const t=i*stepX,px=x(t);
      markup+='<path class="ft-gridline" d="M'+px+' '+top+'V'+(h-bottom)+'"/><text class="ft-tick" text-anchor="middle" x="'+px+'" y="'+(h-bottom+17)+'">'+tick(t)+'</text>';
    }
    markup+='<text class="ft-axis" x="5" y="15">'+tr('位置','Position')+' (mm)</text><text class="ft-axis" text-anchor="middle" x="'+((l+w-r)/2)+'" y="'+(h-3)+'">'+tr('時間','Time')+' (s)</text>';
    const line=curve.map((d,i)=>(i?'L':'M')+x(d.t).toFixed(2)+' '+y(d.y).toFixed(2)).join('');
    markup+='<path d="'+line+'" fill="none" class="ft-model"/>';
    // Preserve extrema in each horizontal bucket for dense datasets.
    const buckets=new Map();
    for(const d of points) {
      const k=Math.floor(x(d.t));
      if(!buckets.has(k)) buckets.set(k,[d,d]);
      else {const a=buckets.get(k);if(d.y<a[0].y) a[0]=d;if(d.y>a[1].y) a[1]=d;}
    }
    for(const pair of buckets.values()) for(const d of new Set(pair))
      markup+='<circle class="ft-sample" cx="'+x(d.t).toFixed(2)+'" cy="'+y(d.y).toFixed(2)+'" r="'+(points.length>500?1.6:2.65)+'"/>';
    svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML=markup;
    const rmse=Math.sqrt(points.reduce((sum,d)=>sum+(d.y-signal(d.t,p))**2,0)/points.length);
    $('rmse').textContent=number(rmse,4)+' mm';$('period').textContent=number(1/p.freq,4)+' s';
    const k=state.massUg===null?null:state.massUg*1e-9*((tau*p.freq)**2+p.beta**2);
    $('stiffness').textContent=k===null?tr('需填球質量','Add bead mass'):number(k,4)+' N/m';
    $('drag').textContent=k===null?'':tr('換算原碼的係數','Signed coefficients in the course convention')+'  ·  a = '+number(-k,4)+' N/m,  b = '+number(-2*state.massUg*1e-9*p.beta,4)+' N·s/m';
  }
  function setParam(key,value,fromSlider) {
    if(value==='') return;
    const val=Number(value);
    if(!Number.isFinite(val) || Math.abs(val)>1e12 || (key==='freq' && val<=0) || (['beta','A'].includes(key) && val<0)) return;
    state.params[key]=val;statusCode='';$('message').textContent='';
    const slider=host.querySelector('[data-slider="'+key+'"]'), field=host.querySelector('[data-num="'+key+'"]');
    if(fromSlider) field.value=number(val,7);
    else {slider.min=Math.min(Number(slider.min),val);slider.max=Math.max(Number(slider.max),val);slider.value=val;}
    updateChart();
  }
  function readText() {
    try {
      const table=tableFromText(draft.text);
      draft={...draft,...infer(table),table};
      render();$('importmsg').textContent=tr('請確認欄位及單位，再套用。','Check columns and units before applying.');
    } catch(e) {draft.table=null;render();$('importmsg').textContent=msg(e.message);}
  }
  function exportFit() {
    const rows=['time_s,observed_mm,fitted_mm,residual_mm'];
    for(const {t,y} of state.points){const v=signal(t,state.params);rows.push([t,y,v,y-v].map(n=>number(n,10)).join(','));}
    const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='levitation-fit.csv';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  function handler(e) {
    const b=e.target.closest('[data-cmd]');if(!b || !host.contains(b)) return;
    switch(b.dataset.cmd) {
      case 'import': importing=true;render();$('paste').focus();break;
      case 'close': importing=false;render();break;
      case 'demo': importing=false;loadDemo();render();break;
      case 'read': readText();break;
      case 'apply':
        try{importRows(draft);importing=false;statusCode='imported';render();}
        catch(err){$('importmsg').textContent=msg(err.message);}
        break;
      case 'download': exportFit();break;
      case 'auto': {
        const token=generation;statusCode='fitting';$('message').textContent=msg(statusCode);b.disabled=true;
        setTimeout(()=>{
          if(token!==generation) return;
          try{state.params=estimate(state);statusCode='done';}catch(err){statusCode=err.message;}
          if(host && host.isConnected) render();
        },30);break;
      }
    }
  }
  function onInput(e) {
    const el=e.target;
    if(el.dataset.slider) setParam(el.dataset.slider,el.value,true);
    else if(el.dataset.num) setParam(el.dataset.num,el.value,false);
    else if(el===$('mass')) {
      const mass=Number(el.value);state.massUg=Number.isFinite(mass)&&mass>0&&mass<1e16?mass:null;updateChart();
    } else if(el===$('paste')) {
      draft.text=el.value;
      if(draft.table) { draft.table=null;const pos=el.selectionStart;render();$('paste').focus();$('paste').setSelectionRange(pos,pos); }
    } else if(el.dataset.key==='fps') draft.fps=el.value;
  }
  async function onChange(e) {
    const el=e.target;
    if(el===$('file') && el.files[0]) {
      const file=el.files[0];if(file.size>2e6){$('importmsg').textContent=msg('large');return;}
      const h=host;
      try {const text=await file.text();if(h!==host || !importing || !host.isConnected) return;draft.text=text;readText();}
      catch {if($('importmsg')) $('importmsg').textContent=msg('fail');}
    } else if(el.dataset.key) {
      const k=el.dataset.key;draft[k]=['x','y'].includes(k)?Number(el.value):el.value;
      if(k==='time') render();
    } else if(el.dataset.num) el.value=number(state.params[el.dataset.num],7);
  }
  let observer;
  window.mountFit=(root,lang)=>{
    if(!root) return;
    if(observer) observer.disconnect();
    host=root;english=/^en\b/i.test(lang||'');
    if(!state) loadDemo();
    render();
    if(typeof ResizeObserver==='function') {
      let old=0;
      observer=new ResizeObserver(()=>{
        const w=host.clientWidth;
        if(w>0 && Math.abs(w-old)>1 && $('chart')) {old=w;updateChart();}
      });
      observer.observe(host);
    }
  };
})();
