/* Uno R3 uploader for the NDHU acoustic levitation activity. */
(() => {
  'use strict';
  const PAGE = 128;
  const LIMIT = 32256;
  const API = 'https://arduino-1-5.onrender.com/api/compile';
  const FQBN = 'arduino:avr:uno';
  const course = window.acousticCourseFirmware;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const origin = 'https://sites.google.com/gms.ndhu.edu.tw/iots/semester-ii/2-9-acoustic-levitation';
  const copy = {
    zh: {
      title:'將程式寫入 Arduino', lead:'USB 接上 Arduino Uno R3，讓兩組輸出腳產生相位相反、接近 40 kHz 的訊號。',
      ready:'課程韌體', board:'Arduino Uno R3 · ATmega328P · 16 MHz', spec:'A0、A2、A4 為一組，A1、A3、A5 為另一組。原課程接線圖使用 A0、A1 作為驅動板的輸入。',
      prepared:'內建版本已編譯完成，可直接寫入。寫入會取代板子現有的程式。', stock:'寫入課程韌體', ino:'下載課程 .ino', hex:'下載課程 .hex',
      edit:'編輯或載入自己的程式', editor:'Arduino 程式碼', restore:'還原課程程式', load:'載入 .ino', cloud:'雲端編譯', flash:'寫入本次編譯結果', download:'下載本次 .hex',
      disclosure:'按「雲端編譯」會將編輯框中的程式傳送至課程夥伴的 Arduino 編譯器（arduino-1-5.onrender.com）。編譯成功後可下載結果或寫入 Uno R3。',
      usb:'桌面版 Chrome 或 Edge 可透過 USB 寫入。關閉其他序列埠監控視窗，再於瀏覽器選擇 Uno 的序列埠。',
      unavailable:'目前環境無法使用 Web Serial。請以桌面版 Chrome 或 Edge 直接開啟 HTTPS 網站，或下載 .ino 並用 Arduino IDE 選 Arduino Uno 上傳。',
      codeSource:'課程原始程式', circuit:'原課程接線圖', details:'程式與接線', timer:'原課程設定 OCR1A = 200。計時器每 201 個時脈切換一次，輸出頻率約 39.80 kHz。',
      compiling:'正在編譯。編譯器初次啟動可能需要約一分鐘。', compiled:'編譯完成，已備妥本次編譯的韌體。', choosing:'請在瀏覽器視窗選擇 Uno R3 的 USB 序列埠。', sync:'正在與 Uno R3 建立連線…',
      writing:'正在寫入', verifying:'正在讀回核對', finished:'已寫入並逐頁核對。Uno R3 即將執行程式。', canceled:'已取消選擇，尚未寫入。', changed:'程式已變更，請重新編譯。', loaded:'已載入程式，可編輯後編譯。',
      compiledFailed:'編譯失敗。', cloudDown:'無法聯絡雲端編譯器。可重試或直接寫入內建課程韌體。', failed:'寫入未完成。', failHint:'請確認板型、USB 線及其他程式的序列埠已關閉，再試一次。',
      timeout:'等待板子回應逾時。', mismatch:'板子回傳的晶片型號與 ATmega328P 不符。', verify:'寫入資料與讀回資料不同。', protocol:'燒錄程式回應格式不正確。', corrupt:'韌體格式、校驗碼或可寫範圍錯誤。', closed:'USB 連線中斷。', syncFail:'無法同步 Uno R3 的 Optiboot。', filesize:'請選用 64 KB 以內的單一 .ino 檔。', empty:'請輸入程式碼。', policy:'目前頁面的 USB 權限受限。請以桌面版 Chrome 或 Edge 在新分頁直接開啟網站。', edited:'編輯版本', defaultName:'課程程式', restoreOk:'已還原課程程式。'
    },
    en: {
      title:'Upload to Arduino', lead:'Connect an Arduino Uno R3 over USB to produce two opposing signals at about 40 kHz.',
      ready:'Course firmware', board:'Arduino Uno R3 · ATmega328P · 16 MHz', spec:'A0, A2 and A4 switch together, opposite to A1, A3 and A5. The course circuit uses A0 and A1 as inputs to the external driver.',
      prepared:'The course build is ready to upload. Uploading replaces the existing sketch on the board.', stock:'Upload course firmware', ino:'Download course .ino', hex:'Download course .hex',
      edit:'Edit or load a sketch', editor:'Arduino sketch', restore:'Restore course sketch', load:'Load .ino', cloud:'Compile in cloud', flash:'Upload compiled sketch', download:'Download compiled .hex',
      disclosure:'Choosing “Compile in cloud” sends the editor contents to the course partner’s Arduino compiler (arduino-1-5.onrender.com). After compilation you can download the firmware or write it to an Uno R3.',
      usb:'Use desktop Chrome or Edge for USB upload. Close any serial monitors, then select the Uno port when your browser asks.',
      unavailable:'Web Serial is unavailable here. Open this HTTPS site directly in desktop Chrome or Edge, or download the .ino and upload it with Arduino Uno selected in Arduino IDE.',
      codeSource:'Original course sketch', circuit:'Original circuit diagram', details:'Sketch and wiring', timer:'The course sets OCR1A to 200. Each output toggles every 201 clock cycles, giving approximately 39.80 kHz.',
      compiling:'Compiling. A cold compiler may take about a minute to start.', compiled:'Compilation complete. The build is ready to download or upload.', choosing:'Select the USB serial port for your Uno R3.', sync:'Synchronizing with the Uno R3…',
      writing:'Writing', verifying:'Verifying', finished:'Upload and readback verified. The Uno R3 will now run the sketch.', canceled:'Port selection canceled. No write took place.', changed:'Sketch changed. Compile again to use these edits.', loaded:'Sketch loaded. You can edit or compile it.',
      compiledFailed:'Compilation failed.', cloudDown:'The cloud compiler could not be reached. Retry or use the built-in course firmware.', failed:'Upload incomplete.', failHint:'Check the board, USB connection and any open serial monitors before retrying.',
      timeout:'The board did not respond in time.', mismatch:'The board did not report an ATmega328P chip.', verify:'Flash readback differs from the programmed data.', protocol:'The bootloader returned an unexpected response.', corrupt:'Invalid firmware format, checksum or application address.', closed:'The USB port disconnected.', syncFail:'Could not synchronize with the Uno R3 Optiboot bootloader.', filesize:'Choose one .ino file up to 64 KB.', empty:'Enter a sketch first.', policy:'This page cannot access USB. Open the site directly in a new desktop Chrome or Edge tab.', edited:'Edited sketch', defaultName:'Course sketch', restoreOk:'Course sketch restored.'
    }
  };

  // Validate the complete Intel HEX before requesting a USB port.
  function parseHex(source) {
    if (typeof source !== 'string' || source.length > 160000) throw new Error('corrupt');
    const flash = new Uint8Array(LIMIT).fill(255);
    const used = new Uint8Array(LIMIT);
    let top = 0, base = 0, end = false;
    for (const raw of source.trim().split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (end || !/^:(?:[a-f0-9]{2}){5,260}$/i.test(line)) throw new Error('corrupt');
      const data = Array.from(line.slice(1).match(/../g), pair => parseInt(pair,16));
      const [length, hi, lo, type] = data;
      const address = hi*256+lo;
      if (length+5 !== data.length || (data.reduce((a,b)=>a+b,0) & 255)) throw new Error('corrupt');
      if (type === 0) {
        const start = base + address;
        if (start+length > LIMIT) throw new Error('corrupt');
        for (let i=0;i<length;i++) {
          if (used[start+i]) throw new Error('corrupt');
          used[start+i]=1;
          flash[start+i]=data[4+i];
        }
        top=Math.max(top,start+length);
      } else if (type === 1 && length === 0 && address === 0) {
        end=true;
      } else if ((type === 2 || type === 4) && length === 2 && address === 0) {
        base=(data[4]*256+data[5]) * (type===2 ? 16 : 65536);
      } else if (!((type===3 || type===5) && length===4 && address===0)) {
        throw new Error('corrupt');
      }
    }
    if (!end || !top || !used[0] || !used[1]) throw new Error('corrupt');
    return flash.slice(0,Math.ceil(top/PAGE)*PAGE);
  }

  async function upload(port, firmware, progress) {
    const bytes = parseHex(firmware);
    await port.open({baudRate:115200, dataBits:8, stopBits:1, parity:'none', flowControl:'none', bufferSize:4096});
    let reader, writer, pumping;
    let buffer=[], terminated=false, signal=()=>{};
    try {
      reader=port.readable.getReader();
      writer=port.writable.getWriter();
      pumping=(async () => {
        try {
          while (true) {
            const {value,done}=await reader.read();
            if (done) break;
            buffer.push(...value);
            // Drop old serial monitor traffic received before the reset.
            if(buffer.length>8192) buffer=buffer.slice(-4096);
            signal();
          }
        } catch { /* A disconnected serial port wakes the outstanding exchange below. */ }
        finally {terminated=true; signal();}
      })();
      async function exchange(payload, replySize=0, timeout=800) {
        await writer.write(Uint8Array.from([...payload,0x20]));
        const needed=replySize+2;
        const until=Date.now()+timeout;
        while (buffer.length < needed) {
          if(terminated) throw new Error('closed');
          const remain=until-Date.now();
          if(remain<=0) throw new Error('timeout');
          await new Promise(resolve => {
            const timer=setTimeout(resolve,remain);
            signal=()=>{clearTimeout(timer); resolve();};
          });
          signal=()=>{};
        }
        const reply=buffer.splice(0,needed);
        if(reply[0]!==0x14 || reply[needed-1]!==0x10) throw new Error('protocol');
        return reply.slice(1,-1);
      }
      let synced=false;
      for (const wait of [420,120,550]) {
        await port.setSignals({dataTerminalReady:false,requestToSend:false});
        await delay(250);
        await port.setSignals({dataTerminalReady:true,requestToSend:true});
        await delay(wait);
        buffer.length=0;
        try {await exchange([0x30],0,300); synced=true; break;}
        catch(e) {if(terminated) throw e;}
      }
      if(!synced) throw new Error('syncFail');
      await exchange([0x50]);
      const signature=await exchange([0x75],3);
      if(signature.join(',')!=='30,149,15') throw new Error('mismatch');
      const count=bytes.length/PAGE;
      for (const mode of ['writing','verifying']) {
        for(let index=0;index<count;index++) {
          const offset=index*PAGE;
          const word=offset/2;
          const page=bytes.subarray(offset,offset+PAGE);
          await exchange([0x55,word & 255,word >> 8]);
          if(mode==='writing') await exchange([0x64,0,PAGE,0x46,...page]);
          else {
            const reply=await exchange([0x74,0,PAGE,0x46],PAGE);
            if(reply.some((b,i)=>b!==page[i])) throw new Error('verify');
          }
          progress(mode,index+1,count);
        }
      }
      await exchange([0x51]);
    } finally {
      if(reader) {
        try {await reader.cancel();} catch {}
        try {await pumping;} catch {}
        reader.releaseLock();
      }
      if(writer) writer.releaseLock();
      try {await port.close();} catch {}
    }
  }

  const state={lang:'zh',root:null,source:course.source,build:null,busy:false,editorOpen:false,infoOpen:false,status:'',detail:'',name:'',kind:'',editorStatus:false};
  function tr(key){return copy[state.lang][key] || key;}
  function block(tag,className,txt) {
    const el=document.createElement(tag);
    if(className) el.className=className;
    if(txt!==undefined) el.textContent=txt;
    return el;
  }
  function readOnlyControls() {
    const policy=document.permissionsPolicy || document.featurePolicy;
    return !window.isSecureContext || !('serial' in navigator) || (policy && policy.allowsFeature && !policy.allowsFeature('serial'));
  }
  function save(name,content) {
    const url=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}));
    const a=block('a');a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function setStatus(key,detail='',kind='') {
    Object.assign(state,{status:key,detail,kind});
    showStatus();
  }
  function showStatus() {
    const el=state.root?.querySelector('.ard-status');
    if(!el) return;
    el.textContent=state.status ? tr(state.status)+(state.detail?' '+state.detail:'') : '';
    el.dataset.kind=state.kind;el.hidden=!state.status;
  }
  function invalidate(source,name) {
    state.source=source;state.name=name;state.build=null;
    const uploadBtn=state.root.querySelector('[data-role="custom"]');
    const downloadBtn=state.root.querySelector('[data-role="download"]');
    if(uploadBtn) uploadBtn.disabled=true;
    if(downloadBtn) downloadBtn.disabled=true;
  }
  async function compile() {
    if(state.busy) return;
    state.editorStatus=true;
    if(!state.source.trim()) {setStatus('empty','','error');return;}
    if(new Blob([state.source]).size>65536) {setStatus('filesize','','error');return;}
    state.build=null;state.busy=true;setStatus('compiling');render();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),120000);
    try {
      const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal:controller.signal,body:JSON.stringify({code:state.source,fqbn:FQBN,sketchName:'AcousticLevitation'})});
      const result=await response.json().catch(()=>null);
      if(!response.ok || !result || result.ok===false || (result.fqbn && result.fqbn!==FQBN)) {
        const details=(result?.error || result?.logs?.filter?.(x=>x?.level==='error').map(x=>x.line).join('\n') || ('HTTP '+response.status));
        setStatus('compiledFailed',String(details).slice(0,1600),'error');return;
      }
      parseHex(result.hex);
      state.build=result.hex;setStatus('compiled','','good');
    } catch(e) {
      if(e.message==='corrupt') setStatus('compiledFailed',tr('corrupt'),'error');
      else setStatus('cloudDown','','error');
    } finally {clearTimeout(timeout);state.busy=false;render();}
  }
  async function writeFirmware(hex,editorStatus=false) {
    if(state.busy || !hex) return;
    state.editorStatus=editorStatus;
    if(readOnlyControls()) {setStatus('unavailable','','error');return;}
    state.busy=true;setStatus('choosing');render();
    try {
      parseHex(hex);
      // requestPort must run within the original click activation.
      const port=await navigator.serial.requestPort();
      setStatus('sync');
      await upload(port,hex,(stage,n,total)=>setStatus(stage,n+' / '+total));
      setStatus('finished','','good');
    } catch(e) {
      if(e.name==='NotFoundError') setStatus('canceled');
      else if(e.name==='SecurityError') setStatus('policy','','error');
      else setStatus('failed',(copy[state.lang][e.message] || '')+' '+tr('failHint'),'error');
    } finally {state.busy=false;render();}
  }
  function render() {
    const root=state.root;
    if(!root) return;
    const oldFocus=root.contains(document.activeElement)?document.activeElement?.dataset?.role:null;
    const previous=root.querySelector('.ard-code');
    const selection=previous ? [previous.selectionStart,previous.selectionEnd] : null;
    root.replaceChildren();
    const panel=block('section','ard-panel');
    root.append(panel);
    panel.setAttribute('aria-label',tr('title'));
    panel.append(block('p','ard-lead',tr('lead')));
    const stock=block('div','ard-stock');
    panel.append(stock);
    stock.append(block('div','ard-board',tr('board')),block('h3','',tr('ready')),block('p','',tr('prepared')));
    const button=(key,action,style='',disabled=false,role=key)=>{
      const b=block('button','ard-btn '+style,tr(key));b.type='button';b.dataset.role=role;b.disabled=!!(disabled || state.busy);
      b.addEventListener('click',action);return b;
    };
    const row=block('div','ard-row');
    row.append(button('stock',()=>writeFirmware(course.hex),'ard-main',readOnlyControls()),button('ino',()=>save('AcousticLevitation.ino',course.source)),button('hex',()=>save('AcousticLevitation.hex',course.hex)));
    stock.append(row,block('p','ard-usb',tr(readOnlyControls()?'unavailable':'usb')));
    const status=block('p','ard-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');stock.append(status);showStatus();
    const details=block('details','ard-details');details.open=state.editorOpen;
    details.addEventListener('toggle',()=>{if(details.isConnected)state.editorOpen=details.open;});
    const summary=block('summary','',tr('edit'));details.append(summary);panel.append(details);
    const edit=block('div','ard-detail-body');details.append(edit);
    const label=block('label','ard-label',tr('editor'));
    const field=block('textarea','ard-code');field.id='acoustic-arduino-source';field.dataset.role='editor';label.htmlFor=field.id;
    field.spellcheck=false;field.value=state.source;field.readOnly=state.busy;field.wrap='off';
    field.addEventListener('input',()=>{state.editorStatus=true;edit.append(status);invalidate(field.value,'');setStatus('changed');});
    edit.append(label,field);
    const input=block('input');input.type='file';input.accept='.ino';input.hidden=true;
    input.addEventListener('change',async()=>{
      const file=input.files[0];
      if(!file || state.busy) return;
      state.editorStatus=true;edit.append(status);
      if(file.size>65536 || !/\.ino$/i.test(file.name)){setStatus('filesize','','error');return;}
      state.busy=true;
      try {const content=await file.text();invalidate(content,file.name);setStatus('loaded',file.name);}
      catch {setStatus('filesize','','error');}
      finally {state.busy=false;render();}
    });
    const files=block('div','ard-row');
    files.append(button('load',()=>input.click()),button('restore',()=>{state.editorStatus=true;invalidate(course.source,'');setStatus('restoreOk');render();}),input);
    edit.append(files,block('p','ard-disclosure',tr('disclosure')));
    const builds=block('div','ard-row');
    builds.append(button('cloud',compile,'ard-main'),button('flash',()=>writeFirmware(state.build,true),'',!state.build || readOnlyControls(),'custom'),button('download',()=>save('AcousticLevitation-custom.hex',state.build),'',!state.build,'download'));
    edit.append(builds);
    if(state.editorStatus) edit.append(status);
    const info=block('details','ard-details');info.open=state.infoOpen;
    info.addEventListener('toggle',()=>{if(info.isConnected)state.infoOpen=info.open;});
    const inside=block('div','ard-detail-body');
    info.append(block('summary','',tr('details')),inside);
    const links=block('div','ard-row');
    for (const [k,path] of [['codeSource','programming-codes'],['circuit','arduino-circuit']]) {
      const a=block('a','ard-link',tr(k));a.href=origin+'/'+path;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
    }
    const sources=block('a','ard-link',state.lang==='zh'?'韌體原始碼與授權':'Firmware source and licenses');
    sources.href='firmware/firmware-sources.zip';sources.download='firmware-sources.zip';links.append(sources);
    inside.append(block('p','',tr('spec')),block('p','',tr('timer')),links);panel.append(info);
    if(oldFocus) {
      const active=root.querySelector('[data-role="'+oldFocus+'"]');
      if(active && !active.disabled){active.focus({preventScroll:true});if(active===field && selection)field.setSelectionRange(...selection);}
    }
  }
  window.mountArduino=(root,lang='zh')=>{state.root=root;state.lang=lang==='en'?'en':'zh';render();};
})();
