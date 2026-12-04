/* Portfolio editor: local drafts and portable HTML export. No credentials required. */
(() => {
  'use strict';
  const main = document.querySelector('main');
  const header = document.querySelector('header');
  if (!main || !header) return;
  const KEY = 'jaemin-portfolio-editor-v1:' + location.pathname;
  const originURL = 'https://gd-jm.github.io/game-portfolio-netmarble-neo/';
  let active = false, selected = null, past = [], future = [], timer, restored = false;
  const custom = document.createElement('style'); custom.id = 'portfolio-custom-css';
  const existing = document.getElementById(custom.id);
  if (!existing) document.head.append(custom);
  const customStyle = existing || custom;
  const initial = snapshot();
  const baseline = hash(JSON.stringify(initial));
  const css = document.createElement('style'); css.dataset.editorUi = '';
  css.textContent = `
  #pe-launch{position:fixed;left:18px;bottom:18px;z-index:1000;border:1px solid #777;background:#242427;color:#fff;padding:11px 18px;border-radius:8px;font:700 14px SUIT,sans-serif;cursor:pointer;box-shadow:0 3px 20px #0005}
  #pe-panel{position:fixed;right:0;top:0;bottom:0;width:370px;max-width:94vw;z-index:1001;background:#f5f6f8;color:#18202a;border-left:1px solid #aab2bd;box-shadow:-8px 0 32px #0004;font:14px/1.55 SUIT,'Malgun Gothic',sans-serif;overflow:auto;padding:20px;text-align:left;word-break:keep-all}
  #pe-panel[hidden]{display:none}#pe-panel *{box-sizing:border-box}#pe-panel h2{font-size:22px;margin:0}#pe-panel h3{font-size:16px;margin:18px 0 8px}#pe-panel p{font-size:13px;margin:8px 0;color:#455466}#pe-panel label{display:block;margin:12px 0 4px;font-size:13px;font-weight:700}
  #pe-panel input,#pe-panel textarea,#pe-panel select{display:block;width:100%;border:1px solid #b0bac5;background:#fff;color:#18202a;padding:9px;border-radius:4px;font:14px/1.5 SUIT,sans-serif}#pe-panel textarea{min-height:82px;resize:vertical}#pe-panel .pe-code{font:12px/1.6 Consolas,monospace;min-height:160px;word-break:break-all}
  #pe-panel button{border:1px solid #a5b0be;background:#fff;color:#18202a;padding:8px 11px;border-radius:4px;font:700 13px/1.4 SUIT,sans-serif;cursor:pointer}#pe-panel button:hover{background:#e4eaf1}#pe-panel button:disabled{opacity:.45;cursor:default}#pe-panel .pe-primary{background:#245d91;color:white;border-color:#245d91}#pe-panel .pe-danger{color:#a32a21}#pe-panel .pe-row{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}#pe-panel .pe-row>*{flex:1;min-width:65px}#pe-panel details{border-top:1px solid #cbd2da;padding:12px 0}#pe-panel summary{cursor:pointer;font-weight:700}#pe-panel #pe-status{padding:9px;background:#e6edf5;border-radius:4px;overflow-wrap:anywhere}#pe-panel #pe-selected{font-weight:700;overflow-wrap:anywhere}#pe-panel small{display:block;color:#536174;margin-top:5px}#pe-panel :focus-visible,#pe-launch:focus-visible{outline:3px solid #327dbb;outline-offset:2px}
  html.pe-editing{scroll-padding-right:390px}html.pe-editing body{padding-right:370px}html.pe-editing main *,html.pe-editing header *{cursor:crosshair!important}html.pe-editing [data-pe-selected]{outline:3px solid #49a7ff!important;outline-offset:3px}
  @media(max-width:800px){html.pe-editing body{padding-right:0;padding-bottom:48vh}#pe-panel{top:auto;height:46vh;width:100%;max-width:100%;border-left:0;border-top:1px solid #aab2bd}#pe-launch{bottom:auto;top:64px;left:8px}}
  @media print{#pe-panel,#pe-launch{display:none!important}html.pe-editing body{padding:0}}`;
  document.head.append(css);
  const launch = document.createElement('button'); launch.id = 'pe-launch'; launch.dataset.editorUi = ''; launch.textContent = '페이지 편집'; launch.setAttribute('aria-expanded','false'); launch.setAttribute('aria-controls','pe-panel');
  const panel = document.createElement('aside'); panel.id = 'pe-panel'; panel.dataset.editorUi = ''; panel.hidden = true; panel.setAttribute('aria-label','페이지 편집 도구');
  panel.innerHTML = `<div class="pe-row"><h2>페이지 편집</h2><button id="pe-close">편집 종료</button></div>
    <p>페이지의 글·이미지·카드를 클릭해 선택하세요. 변경은 이 브라우저에만 저장됩니다. 공개 사이트 반영은 HTML 파일을 저장소에 올려야 합니다.</p>
    <p id="pe-status" role="status" aria-live="polite">편집할 부분을 선택하세요.</p>
    <div class="pe-row"><button id="pe-undo">되돌리기</button><button id="pe-redo">다시 실행</button></div>
    <div class="pe-row"><button id="pe-export" class="pe-primary">HTML 다운로드</button><button id="pe-backup">편집 백업</button></div>
    <label>백업 불러오기<input id="pe-import" type="file" accept="application/json,.json"></label>
    <button id="pe-draft" hidden>이전 편집본 불러오기</button>
    <h3>선택한 요소</h3><p id="pe-selected">선택 없음</p>
    <div class="pe-row"><button id="pe-parent">부모 선택</button><button id="pe-card">카드 선택</button><button id="pe-main">본문 전체 선택</button></div>
    <label>텍스트<textarea id="pe-text"></textarea></label><small>적용하면 선택 요소 안의 줄바꿈을 유지한 일반 텍스트로 바뀝니다. 글자 일부만 바꾸려면 해당 문장을 선택하세요.</small><button id="pe-text-apply">텍스트 적용</button>
    <details open><summary>링크와 이미지</summary>
    <label>링크 주소<input id="pe-link" type="text" placeholder="https://… 또는 p/…"></label><label><input id="pe-newtab" type="checkbox" style="display:inline;width:auto"> 새 탭에서 열기</label><button id="pe-link-apply">링크 적용</button>
    <label>이미지 주소<input id="pe-image" type="text" placeholder="assets/… 또는 https://…"></label><label>이미지 설명<input id="pe-alt" type="text"></label><button id="pe-image-apply">이미지 적용</button>
    <label>내 컴퓨터 이미지<input id="pe-upload" type="file" accept="image/*"></label><small>선택한 이미지 또는 카드 배경에 적용합니다. 파일은 HTML에 포함됩니다.</small></details>
    <details><summary>글꼴·색·간격</summary>
    <label>글자 크기<input id="pe-fontsize" placeholder="예: 24px, 1.2rem"></label><label>글자 색<input id="pe-color" placeholder="예: #ffffff"></label><label>배경색<input id="pe-bg" placeholder="예: #18181b"></label><label>글꼴<input id="pe-font" placeholder="예: SUIT, sans-serif"></label><label>굵기<input id="pe-weight" placeholder="예: 400, 700"></label><label>줄 간격<input id="pe-line" placeholder="예: 1.7"></label><label>안쪽 여백<input id="pe-padding" placeholder="예: 24px"></label><label>바깥 여백<input id="pe-margin" placeholder="예: 0 0 20px"></label><button id="pe-style-apply">스타일 적용</button><small>빈 칸은 해당 요소의 직접 지정 스타일을 해제합니다.</small></details>
    <details><summary>순서·복제·숨기기</summary><div class="pe-row"><button id="pe-prev">앞으로 이동</button><button id="pe-next">뒤로 이동</button></div><div class="pe-row"><button id="pe-clone">복제</button><button id="pe-hide">숨기기</button><button id="pe-delete" class="pe-danger">삭제</button></div><label>숨긴 요소<select id="pe-hidden"></select></label><button id="pe-show">선택 요소 다시 표시</button></details>
    <details><summary>HTML / CSS 직접 편집</summary><p>선택 요소의 HTML을 바꿀 수 있습니다. 본문 전체를 선택하면 프로젝트 추가나 섹션 구조도 편집할 수 있습니다. 잘못 바꾼 경우 되돌리기를 누르세요.</p><label>선택 요소 HTML<textarea id="pe-html" class="pe-code" spellcheck="false"></textarea></label><button id="pe-html-apply">HTML 적용</button><label>추가 CSS<textarea id="pe-css" class="pe-code" spellcheck="false"></textarea></label><button id="pe-css-apply">CSS 적용</button></details>
    <details><summary>편집 초기화</summary><p>현재 브라우저의 편집 내용을 지우고 원본으로 돌아갑니다. 먼저 백업을 받을 수 있습니다.</p><button id="pe-reset" class="pe-danger">모든 편집 초기화</button></details>`;
  document.body.append(launch,panel);
  const $ = id => panel.querySelector('#pe-' + id);
  const say = text => { $('status').textContent = text; };
  function hash(s){let n=0;for(let i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))|0;return String(n);}
  function clean(node){const clone=node.cloneNode(true);clone.removeAttribute('data-pe-selected');clone.querySelectorAll('[data-pe-selected]').forEach(n=>n.removeAttribute('data-pe-selected'));return clone;}
  function snapshot(){return {main:clean(main).outerHTML,header:clean(header).outerHTML,css:customStyle.textContent};}
  function restore(s){
    const parsed=new DOMParser().parseFromString(s.main+s.header,'text/html');
    const m=parsed.querySelector('main'),h=parsed.querySelector('header');
    if(!m||!h)throw new Error('본문과 상단 메뉴가 없는 백업입니다.');
    selected=null;
    for(const [target,source] of [[main,m],[header,h]]){[...target.attributes].forEach(a=>target.removeAttribute(a.name));[...source.attributes].forEach(a=>target.setAttribute(a.name,a.value));target.innerHTML=source.innerHTML;}
    customStyle.textContent=s.css||'';
    restored = true;
    refresh();
  }
  function remember(){past.push(snapshot());if(past.length>40)past.shift();future=[];}
  function persist(){clearTimeout(timer);timer=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({version:1,baseline,state:snapshot()}));say('이 브라우저에 저장했습니다. 공개 사이트 반영은 HTML 업로드가 필요합니다.');}catch(e){say('브라우저 저장 공간이 부족하거나 저장이 차단됐습니다. HTML 또는 편집 백업을 다운로드하세요.');}},180);}
  function change(fn){remember();try{fn();refresh();persist();}catch(e){restore(past.pop());say('적용하지 못했습니다: '+e.message);}}
  function select(el){if(!el||!((main===el||main.contains(el))||(header===el||header.contains(el))))return;if(selected)selected.removeAttribute('data-pe-selected');selected=el;selected.setAttribute('data-pe-selected','');refresh();}
  function link(){return selected&&(selected.closest('a')||selected.querySelector('a'));}
  function imageTarget(){if(!selected)return null;return selected.closest('img,video')||selected.querySelector('img')||selected.closest('[style*="--bg-img"]')||selected.querySelector('[style*="--bg-img"]')||selected;}
  function refresh(){
    $('undo').disabled=!past.length;$('redo').disabled=!future.length;
    $('css').value=customStyle.textContent;
    $('selected').textContent=selected?selected.tagName.toLowerCase()+(selected.id?' #'+selected.id:'')+' · '+(selected.textContent||selected.getAttribute('alt')||'').trim().slice(0,65):'선택 없음';
    $('text').value=selected?selected.innerText||selected.textContent:'';
    $('html').value=selected?clean(selected).outerHTML:'';
    const a=link();$('link').value=a?a.getAttribute('href')||'':'';$('newtab').checked=!!a&&a.target==='_blank';
    const im=imageTarget();$('image').value=im?(im.tagName==='IMG'||im.tagName==='VIDEO'?im.getAttribute('src')||'':(im.style.getPropertyValue('--bg-img')||im.style.backgroundImage).replace(/^url\(["']?|["']?\)$/g,'')):'';$('alt').value=im?im.getAttribute('alt')||'':'';
    for(const [id,prop] of Object.entries({fontsize:'fontSize',color:'color',bg:'backgroundColor',font:'fontFamily',weight:'fontWeight',line:'lineHeight',padding:'padding',margin:'margin'}))$(id).value=selected?selected.style[prop]:'';
    const hidden=[...document.querySelectorAll('main [data-pe-hidden],header [data-pe-hidden],main .h-card[style*="display:none"]')];
    $('hidden').replaceChildren(...hidden.map((el,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(el.textContent||el.getAttribute('alt')||el.tagName).trim().slice(0,55);return o;}));
    $('hidden')._elements=hidden;
  }
  function toggle(on){active=on;document.documentElement.classList.toggle('pe-editing',on);panel.hidden=!on;launch.textContent=on?'편집 중':'페이지 편집';launch.setAttribute('aria-expanded',String(on));if(!on&&selected){selected.removeAttribute('data-pe-selected');selected=null;}if(on)refresh();}
  launch.onclick=()=>toggle(!active);$('close').onclick=()=>{toggle(false);launch.focus();};
  document.addEventListener('click',e=>{if(!active||panel.contains(e.target)||launch.contains(e.target))return;if(main.contains(e.target)||header.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();select(e.target);}},true);
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){toggle(false);launch.focus();}});
  /* Restored draft nodes need their own controls; the original DOM listeners belong to the original nodes. */
  document.addEventListener('click',e=>{
    if(!restored||active)return;
    const theme=e.target.closest('[data-theme-toggle]');
    if(theme&&header.contains(theme)){
      const next=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
      document.documentElement.setAttribute('data-theme',next);theme.textContent=next==='dark'?'밝게':'어둡게';
      try{localStorage.setItem('jaemin-portfolio-theme',next);}catch(err){}
    }
    const im=e.target.closest('img.zoom');
    if(im&&main.contains(im)){
      let lb=document.querySelector('.v-lb');
      if(!lb){lb=document.createElement('div');lb.className='v-lb';lb.setAttribute('role','dialog');lb.setAttribute('aria-label','그림 크게 보기');lb.innerHTML='<img alt="">';document.body.append(lb);lb.onclick=()=>lb.classList.remove('on');document.addEventListener('keydown',ev=>{if(ev.key==='Escape')lb.classList.remove('on');});}
      const image=lb.querySelector('img');image.src=im.currentSrc||im.src;image.alt=im.alt;lb.classList.add('on');
    }
  });
  document.addEventListener('keydown',e=>{if(restored&&!active&&e.key==='Enter'&&e.target.matches('main img.zoom')){e.preventDefault();e.target.click();}});
  $('parent').onclick=()=>selected&&select(selected.parentElement);$('card').onclick=()=>selected&&select(selected.closest('.h-feature,.h-card,li')||selected);$('main').onclick=()=>select(main);
  $('text-apply').onclick=()=>{if(!selected)return;const val=$('text').value;if(selected.children.length&&!confirm('선택한 요소 안의 이미지·링크·서식을 일반 텍스트로 바꿉니다. 계속할까요?'))return;change(()=>{selected.replaceChildren(...val.split('\n').flatMap((t,i)=>i?[document.createElement('br'),document.createTextNode(t)]:[document.createTextNode(t)]));});};
  $('link-apply').onclick=()=>{const a=link();if(!a){say('링크가 있는 글이나 카드를 선택하세요. 새 링크는 HTML 편집에서 추가할 수 있습니다.');return;}const val=$('link').value.trim();if(/^javascript:/i.test(val)){say('일반 웹 주소 또는 파일 경로를 입력하세요.');return;}change(()=>{a.setAttribute('href',val);if($('newtab').checked){a.target='_blank';a.rel='noopener noreferrer';}else{a.removeAttribute('target');a.removeAttribute('rel');}});};
  function setImage(url){const im=imageTarget();if(!im)return;change(()=>{if(im.tagName==='IMG'||im.tagName==='VIDEO'){im.setAttribute('src',url);if(im.tagName==='IMG')im.alt=$('alt').value;}else im.style.setProperty('--bg-img','url('+JSON.stringify(url)+')');});}
  $('image-apply').onclick=()=>setImage($('image').value.trim());$('upload').onchange=e=>{const f=e.target.files[0];if(!f||!selected)return;const reader=new FileReader();reader.onload=()=>setImage(reader.result);reader.onerror=()=>say('이미지를 읽지 못했습니다.');reader.readAsDataURL(f);};
  $('style-apply').onclick=()=>selected&&change(()=>{for(const [id,prop] of Object.entries({fontsize:'fontSize',color:'color',bg:'backgroundColor',font:'fontFamily',weight:'fontWeight',line:'lineHeight',padding:'padding',margin:'margin'}))selected.style[prop]=$(id).value.trim();});
  $('prev').onclick=()=>selected&&selected!==main&&selected!==header&&change(()=>{const prev=selected.previousElementSibling;if(prev)prev.before(selected);});
  $('next').onclick=()=>selected&&selected!==main&&selected!==header&&change(()=>{const next=selected.nextElementSibling;if(next)next.after(selected);});
  $('clone').onclick=()=>selected&&selected!==main&&selected!==header&&change(()=>{const copy=clean(selected);copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));selected.after(copy);select(copy);});
  $('hide').onclick=()=>selected&&selected!==main&&selected!==header&&change(()=>{selected.dataset.peHidden=selected.style.cssText;selected.style.setProperty('display','none','important');selected.removeAttribute('data-pe-selected');selected=null;});
  $('show').onclick=()=>{const el=$('hidden')._elements[Number($('hidden').value)];if(el)change(()=>{if(el.hasAttribute('data-pe-hidden')){el.style.cssText=el.dataset.peHidden;delete el.dataset.peHidden;}else el.style.removeProperty('display');select(el);});};
  $('delete').onclick=()=>selected&&selected!==main&&selected!==header&&confirm('선택한 요소를 삭제할까요? 되돌리기로 복원할 수 있습니다.')&&change(()=>{selected.remove();selected=null;});
  $('html-apply').onclick=()=>{if(!selected)return;const template=document.createElement('template');template.innerHTML=$('html').value.trim();const node=template.content.firstElementChild;if(!node||template.content.children.length!==1){say('선택 요소 하나를 감싸는 HTML로 입력하세요.');return;}if((selected===main&&node.tagName!=='MAIN')||(selected===header&&node.tagName!=='HEADER')){say('본문은 main, 메뉴는 header 태그를 유지하세요.');return;}change(()=>{if(selected===main||selected===header){[...selected.attributes].forEach(a=>selected.removeAttribute(a.name));[...node.attributes].forEach(a=>selected.setAttribute(a.name,a.value));selected.innerHTML=node.innerHTML;select(selected);}else{const old=selected;old.replaceWith(node);selected=null;select(node);}});};
  $('css-apply').onclick=()=>change(()=>{customStyle.textContent=$('css').value;});
  $('undo').onclick=()=>{if(past.length){future.push(snapshot());restore(past.pop());persist();}};$('redo').onclick=()=>{if(future.length){past.push(snapshot());restore(future.pop());persist();}};
  function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
  $('backup').onclick=()=>download('portfolio-edit-backup.json',JSON.stringify({version:1,baseline,state:snapshot()},null,2),'application/json');
  $('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const data=JSON.parse(await file.text());if(data.version!==1||!data.state)throw new Error('지원하지 않는 백업 형식입니다.');change(()=>restore(data.state));}catch(err){say('불러오지 못했습니다: '+err.message);}e.target.value='';};
  $('export').onclick=()=>{const clone=clean(document.documentElement);clone.classList.remove('pe-editing');clone.querySelectorAll('[data-editor-ui]').forEach(n=>n.remove());if(!clone.querySelector('base')){const base=document.createElement('base');base.href=originURL;clone.querySelector('head').prepend(base);}download('index.html','<!DOCTYPE html>\n'+clone.outerHTML,'text/html;charset=utf-8');say('index.html을 다운로드했습니다. 미리 확인한 뒤 저장소의 index.html을 교체하면 공개 사이트에 반영됩니다.');};
  $('reset').onclick=()=>{if(confirm('이 브라우저의 모든 편집을 초기화할까요?')){change(()=>restore(initial));try{localStorage.removeItem(KEY);}catch(e){}clearTimeout(timer);say('원본으로 되돌렸습니다.');}};
  try{const draft=JSON.parse(localStorage.getItem(KEY)||'null');if(draft&&draft.state){if(draft.baseline===baseline){restore(draft.state);}else{$('draft').hidden=false;$('draft').onclick=()=>{if(confirm('공개 원본이 이전 편집 이후 변경되었습니다. 이전 편집본으로 덮어 불러올까요?')){change(()=>restore(draft.state));$('draft').hidden=true;}};say('공개 원본이 바뀌었습니다. 필요하면 이전 편집본을 불러올 수 있습니다.');}}}catch(e){say('브라우저 저장 내용을 불러오지 못했습니다. 백업 파일을 사용할 수 있습니다.');}
  refresh();
})();

