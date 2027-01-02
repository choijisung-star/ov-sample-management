const $=s=>document.querySelector(s);const db=window.supabase?.createClient('https://ejbrxundklybizjsfxrt.supabase.co','sb_publishable_NCZaTtnAWwmZOXOnc27CBw_kThctk7g');let autoRefresh=null,inventoryLayoutObserver=null,inventoryPhotoObserver=null,inventoryPageCartSync=null;let profile=null,session=null,epoch=0,authGeneration=0,loadingUser=null;const pageMemory=new Map();function readPage(id){try{return sessionStorage.getItem("ov-page:"+id)||localStorage.getItem("ov-page:"+id)||pageMemory.get(id)}catch{return pageMemory.get(id)}}function savePage(id,name){pageMemory.set(id,name);try{sessionStorage.setItem("ov-page:"+id,name)}catch{}try{localStorage.setItem("ov-page:"+id,name)}catch{}}const groups={'현황':['대시보드'],'재고 관리':['샘플 관리','소품 관리'],'비주얼 관리':['발매 일정 관리','촬영 가이드 관리','스튜디오 발송·회수','촬영 결과 관리','마케팅 1차 컨펌','디자인 2차 컨펌','수정 요청 관리'],'대여 관리':['일정 관리','내 대여 내역','알림'],'시스템 관리':['팀원 관리','휴지통','백업','설정']};const roles={owner:'최고 관리자',deputy_admin:'부관리자',senior_admin:'재고 관리자',admin:'관리자',member:'일반 팀원'};const roleKey=p=>p?.role==='senior_admin'&&p?.ov_deputy_admin===true?'deputy_admin':p?.role;const canDirectQuantity=()=>profile?.is_active===true&&['owner','deputy_admin'].includes(roleKey(profile));const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const msg=x=>$('#message').textContent=x;function lock(){ov79Reset();autoRefresh=null;inventoryLayoutObserver?.disconnect();inventoryLayoutObserver=null;inventoryPhotoObserver?.disconnect();inventoryPhotoObserver=null;inventoryPageCartSync=null;document.querySelector('#editor')?.remove();profile=null;cart.clear();document.querySelectorAll("dialog").forEach(d=>d.remove());epoch++;$('aside').hidden=true;$('main').hidden=true;$('#login').hidden=false;$('#content').replaceChildren();$('#identity').textContent='';$('#exit').hidden=!session;$('#loginform').hidden=!!session}async function load(s){session=s;lock();const ticket=epoch;if(!s){msg('');return}msg('계정 권한 확인 중…');const {data,error}=await db.from('profiles').select('id,name,role,is_active,ov_deputy_admin').eq('id',s.user.id).single();if(ticket!==epoch)return;if(error||!data?.is_active||!roles[data.role]){msg(error?'계정 정보를 조회하지 못했습니다: '+error.message:'관리자 승인 대기 중입니다.');return}profile=data;$('#login').hidden=true;$('aside').hidden=false;$('main').hidden=false;$('#identity').textContent=data.name+' · '+roles[roleKey(data)];$('#nav').replaceChildren();for(const [g,items] of Object.entries(groups)){if(g==='시스템 관리'&&data.role==='member')continue;const l=document.createElement('label');l.textContent=g;$('#nav').append(l);for(const item of items){if(['팀원 관리','휴지통','백업'].includes(item)&&data.role!=='owner')continue;const b=document.createElement('button');b.textContent=item;if(item==='알림')b.dataset.notificationNav='true';b.onclick=()=>{window.scrollTo(0,0);show(item)};$('#nav').append(b)}}updateNotificationBadge();void ov79Sync();const saved=readPage(data.id);show([...$('#nav').querySelectorAll('button')].some(b=>(b.dataset.notificationNav?'알림':b.textContent)===saved)?saved:'대시보드')}
function table(rows,cols){return '<table><thead><tr>'+cols.map(c=>'<th>'+esc(c[1])+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(c=>'<td>'+esc(r[c[0]])+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}async function show(name){if(!profile)return;if(ov96WorkJump&&ov96WorkJump.page!==name)ov96WorkJump=null;ov79RefreshInventory=null;autoRefresh=null;inventoryLayoutObserver?.disconnect();inventoryLayoutObserver=null;inventoryPhotoObserver?.disconnect();inventoryPhotoObserver=null;inventoryPageCartSync=null;savePage(profile.id,name);const ticket=++epoch;$('main').dataset.ov79Page=name==='대시보드'?'dashboard':'other';$('#title').textContent=name;$('#subtitle').textContent=name==='대시보드'?'샘플·소품 재고 및 대여 현황':name==='일정 관리'?'월별 대여 및 반납 기록':'';$('#subtitle').hidden=!$('#subtitle').textContent;$('#nav').querySelectorAll('button').forEach(b=>{const isCurrent=(b.dataset.notificationNav?'알림':b.textContent)===name;b.classList.toggle('active',isCurrent);if(isCurrent)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});const c=$('#content');c.innerHTML='<div class="panel">조회 중…</div>';try{if(name==='대시보드'){const results=await Promise.all(['sample','prop'].map(t=>db.from('inventory').select('id',{count:'exact',head:true}).eq('item_type',t).is('deleted_at',null)));if(ticket!==epoch)return;if(results.some(r=>r.error))throw Error(results.find(r=>r.error).error.message);c.innerHTML='<div class="cards ov57-dashboard-cards">'+['샘플 등록 항목','소품 등록 항목'].map((v,i)=>`<button type="button" class="card ov57-stat-link" data-dashboard-inventory="${i}"><span>${v}</span><strong>${results[i].count}</strong><small>목록 보기 →</small></button>`).join('')+'<div class="card ov57-open-card"><span>반납 기한 미정</span><div id="open34"></div></div></div><div id="ov43Due" class="panel ov-due-panel"></div><div id="teamCalendar" class="panel"></div>';c.querySelectorAll('[data-dashboard-inventory]').forEach(b=>b.onclick=()=>{window.scrollTo(0,0);show(Number(b.dataset.dashboardInventory)===0?'샘플 관리':'소품 관리')});const dueRefresh=ov56DuePanel(ticket);await Promise.all([open34(ticket),dueRefresh()]);await teamCalendar(ticket,dueRefresh);return}if(['발매 일정 관리','촬영 가이드 관리'].includes(name)){await ov89Page(name,ticket);return}if(name==='스튜디오 발송·회수'){await ov90Page(ticket);return}if(name==='촬영 결과 관리'){await ov91Page(ticket);return}if(name==='마케팅 1차 컨펌'){await ov92Page(ticket);return}if(name==='디자인 2차 컨펌'){await ov92Page(ticket,true);return}if(name==='수정 요청 관리'){await ov130Page(ticket);return}if(['샘플 관리','소품 관리'].includes(name)){await inventoryPage(name,ticket);return}if(name==='내 대여 내역'){await rentalPage(ticket);return}if(name==='일정 관리'){await calendarPage(ticket);return}if(name==='알림'){await notificationPage(ticket);return}if(name==='휴지통'&&profile.role==='owner'){await rentalTrashPage(ticket);return}if(name==='팀원 관리'){await memberPage(ticket);return}if(name==='백업'){await backupPage(ticket);return}c.innerHTML='<div class="panel">이 기능은 아직 연결되지 않았습니다.</div>'}catch(e){if(ticket===epoch)c.innerHTML='<div class="panel">조회 오류: '+esc(e.message)+'</div>'}}
$('#brandHome').onclick=()=>{if(!profile)return;window.scrollTo(0,0);show('대시보드')};
async function logout(){if(!db)return;const {error}=await db.auth.signOut();if(error){alert(error.message);return}session=null;authGeneration++;loadingUser=null;lock();msg('로그아웃되었습니다.')}$('#logout').onclick=logout;$('#exit').onclick=logout;async function signIn(e){e?.preventDefault();if(!db)return;const f=$('#loginform'),b=$('#login-button');if(b.disabled||!f.reportValidity())return;b.disabled=true;msg('로그인 중…');try{const {error}=await db.auth.signInWithPassword({email:$('#login-email').value.trim(),password:$('#login-password').value});if(error)msg('로그인 실패: '+error.message);else f.reset()}catch(e){msg(e.message)}finally{b.disabled=false}};$('#loginform').onsubmit=signIn;$('#login-button').onclick=signIn;if(db)$('#login-button').disabled=false;// V79 — public shop image feed; private inventory never leaves Supabase.
// Feed data is display-only. Existing image columns, drawing and manual order remain authoritative.
const OV79_FEED='https://raw.githubusercontent.com/choijisung-star/ov-sample-management/ov-shop-feed/shop-catalog.json';
const OV79_INTERVAL=300000;
let ov79RefreshInventory=null;
let ov79State={user:null,generation:0,checked:0,feedDate:null,map:new Map(),revision:0,busy:null,error:'',count:0,ambiguous:0,unmatched:0,report:null};
function ov79Reset(){ov79RefreshInventory=null;ov79State={user:null,generation:ov79State.generation+1,checked:0,feedDate:null,map:new Map(),revision:ov79State.revision+1,busy:null,error:'',count:0,ambiguous:0,unmatched:0,report:null};}
function ov79Identity(r){return JSON.stringify([ov58Norm(r.name),ov58Norm(r.color),ov58Norm(r.style_code),ov58Norm(r.color_code)]);}
function ov79Build(rows,products){
 const byKey=new Map(),catalog=ov58CollectShopCatalog(products),groups=new Map(),map=new Map();
 const storeNames=new Set(),inventoryNames=new Set(),report={store:[],inventory:[],sampleTotal:0};
 for(const p of catalog){const i=ov58ShopIdentity(p.title),k=JSON.stringify([i.name,i.color]);storeNames.add(i.name);if(!byKey.has(k))byKey.set(k,[]);byKey.get(k).push(p);}
 for(const r of rows){if(r.item_type!=='sample'||!r.id)continue;const c=ov58Norm(r.color),p=ov58ShopIdentity(r.name),n=p&&p.color===c?p.name:ov58Norm(r.name),k=JSON.stringify([n,c]);inventoryNames.add(n);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);report.sampleTotal++;}
 const decisions=new Map();
 let ambiguous=0,unmatched=0;
 for(const [key,list] of byKey){
  const rs=groups.get(key)||[],styles=new Set(rs.map(r=>ov58Norm(r.style_code)));
  let status='matched',reason='';
  if(list.length!==1){status='ambiguous';reason='동일 상품명·색상의 공식몰 상품이 여러 개';}
  else if(styles.size>1){status='ambiguous';reason='동일 상품명·색상이 여러 품번에 존재';}
  else if(styles.has('')||rs.some(r=>!ov58Norm(r.color))){status='ambiguous';reason='샘플 품번 또는 색상 확인 필요';}
  else if(!rs.length){status='unmatched';reason=inventoryNames.has(JSON.parse(key)[0])?'상품명 일치 · 색상 불일치':'일치하는 샘플 상품명 없음';}
  if(status==='ambiguous')ambiguous++;
  else if(status==='unmatched')unmatched++;
  else for(const r of rs)map.set(String(r.id),{identity:ov79Identity(r),product:list[0]});
  decisions.set(key,{status,reason});
  for(const p of list){const identity=ov58ShopIdentity(p.title);report.store.push({status,reason,name:p.title,color:identity.color,styles:ov80Distinct(rs.map(r=>r.style_code)),options:rs.length,photoCount:p.urls.length,storeIds:[p.id],image:p.urls[0]});}
 }
 for(const [key,rs] of groups){
  const [name,color]=JSON.parse(key),list=byKey.get(key)||[];
  const outcome=decisions.get(key)||{status:'unmatched',reason:!name||!color?'상품명 또는 색상 확인 필요':storeNames.has(name)?'공식몰 상품명 일치 · 색상 불일치':'현재 공식몰 목록에 일치하는 상품명 없음'};
  report.inventory.push({...outcome,name:ov80Distinct(rs.map(r=>r.name)).join(' / ')||'상품명 없음',color:ov80Distinct(rs.map(r=>r.color)).join(' / ')||'색상 없음',styles:ov80Distinct(rs.map(r=>r.style_code)),options:rs.length,photoCount:list.length===1?list[0].urls.length:null,storeIds:list.map(p=>p.id),image:outcome.status==='matched'?list[0]?.urls[0]:null});
 }
 const sort=(a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true})||a.color.localeCompare(b.color,'ko',{numeric:true});
 report.store.sort(sort);report.inventory.sort(sort);
 return {map,count:catalog.length,ambiguous,unmatched,report};
}
function ov80Distinct(values){return [...new Set(values.map(v=>String(v??'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}));}
const OV80_STATUS={matched:'연결 일치',ambiguous:'식별 보류',unmatched:'미연결'};
function ov80Scope(items,mode,term){
 const words=ov58Norm(term).split(/\s+/).filter(Boolean);
 return items.filter(r=>(!mode||r.status===mode)&&words.every(w=>ov58Norm([r.name,r.color,...r.styles,...r.storeIds,r.reason].join(' ')).includes(w)));
}
function ov80WorkbookRows(items,side,checkedAt){
 const title=side==='store'?'공식몰 상품명':'샘플 상품명';
 return [[title,'색상','샘플 품번','샘플 옵션 수','공식몰 상품 번호','공식몰 사진 수','연결 상태','사유','공식몰 확인 시각'],...items.map(r=>[r.name,r.color,r.styles.join(' / '),r.options,r.storeIds.join(' / '),r.photoCount??'',OV80_STATUS[r.status],r.reason,checkedAt])];
}
function ov79AutoEntries(row){
 if(!profile?.is_active||ov79State.user!==profile.id||row?.item_type!=='sample')return [];
 const record=ov79State.map.get(String(row.id));
 if(!record||record.identity!==ov79Identity(row))return [];
 return record.product.urls.map((src,i)=>({id:'auto-'+record.product.id+'-'+i,kind:'official',source:'shop',src,automatic:true}));
}
function ov79DisplayEntries(row){
 const saved=ov58Gallery(row),seen=new Set(saved.filter(e=>e.source==='shop').map(e=>ov58ShopImage(e.src)));
 return [...saved,...ov79AutoEntries(row).filter(e=>!seen.has(e.src)&&seen.add(e.src))];
}
function ov79MapSignature(map){return JSON.stringify([...map.entries()].map(([id,x])=>[id,x.identity,x.product.id,x.product.urls]));}
async function ov79ReadIdentity(current){
 const all=[],seen=new Set();let expected=null;
 for(;;){
  if(!current())throw Error('로그인 상태 변경');
  const offset=all.length,{data,error,count}=await db.from('inventory').select('id,item_type,name,style_code,color_code,color',{count:'exact'}).eq('item_type','sample').is('deleted_at',null).order('id').range(offset,offset+499);
  if(error)throw error;if(!Number.isInteger(count)||count>20000||!Array.isArray(data)||count<offset+data.length||(!data.length&&offset<count)||(expected!==null&&expected!==count))throw Error('샘플 목록이 변경되었습니다.');
  expected=count;
  for(const r of data){if(seen.has(r.id))throw Error('재고 목록이 변경되었습니다.');seen.add(r.id);all.push(r);}
  if(all.length===expected)return all;
 }
}
function ov79Status(){
 const s=ov79State;if(s.busy)return '공식몰 사진 확인 중…';
 if(s.error)return s.feedDate?'자동 연동 확인 실패 · 마지막 목록 유지':'자동 연동 대기 · '+s.error;
 if(!s.feedDate)return '자동 연동 대기';
 const age=Date.now()-Date.parse(s.feedDate);
 return (age>7200000?'공식몰 목록 갱신 지연':'공식몰 사진 자동 연동')+' · '+s.map.size.toLocaleString('ko-KR')+'개 옵션';
}
function ov79UpdateStatus(){for(const el of document.querySelectorAll('[data-ov79-status]')){el.textContent=ov79Status();el.title=ov79State.feedDate?'공식몰 확인: '+new Date(ov79State.feedDate).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):ov79State.error||'';}}
async function ov79Sync(force=false){
 if(!profile?.is_active)return;
 if(ov79State.user!==profile.id){ov79Reset();ov79State.user=profile.id;}
 const s=ov79State;if(s.busy)return s.busy;if(!force&&Date.now()-s.checked<OV79_INTERVAL)return;
 const current=()=>ov79State===s&&profile?.id===s.user&&profile.is_active===true;
 s.checked=Date.now();
 s.busy=(async()=>{
  try{
   const res=await fetch(OV79_FEED,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)});
   if(!res.ok)throw Error(res.status===404?'GitHub 자동 작업 최초 실행 필요':'공식몰 목록 조회 실패 ('+res.status+')');
   const raw=await res.text();if(raw.length>8_000_000)throw Error('공식몰 목록 용량 초과');
   const data=JSON.parse(raw);
   if(data.schema!==1||!Array.isArray(data.products)||!data.products.length||data.products.length>10000||!Number.isFinite(Date.parse(data.checked_at))||Date.parse(data.checked_at)>Date.now()+300000)throw Error('공식몰 목록 형식 오류');
   const rows=await ov79ReadIdentity(current);if(!current())return;
   const next=ov79Build(rows,data.products);if(!next.count)throw Error('검증된 공식몰 상품 없음');
   if(ov79MapSignature(s.map)!==ov79MapSignature(next.map))s.revision++;
   Object.assign(s,next,{feedDate:data.checked_at,error:''});
  }catch(e){if(current())s.error=e.message||'일시적 오류';}
  finally{if(current()){s.busy=null;ov79UpdateStatus();}}
 })();
 ov79UpdateStatus();return s.busy;
}
function ov79OpenSync(refresh){
 if(!profile?.is_active||!admin()||document.querySelector('dialog[open]'))return;
 const user=profile.id,d=document.createElement('dialog');d.className='ov58-import-dialog ov80-sync-dialog';d.setAttribute('aria-labelledby','ov80-sync-title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov80-sync-title">공식몰 이미지 자동 연동</h2><p>공식몰 상품과 샘플 옵션 연결 현황</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov58-import-body ov80-sync-body"><section class="ov80-overview">
 <div class="ov80-overview-head"><div><h3 data-ov79-status></h3><p data-sync-time role="status"></p></div><div class="ov58-import-tools"><button type="button" class="editor-secondary" data-check>최신 목록 확인</button><a target="_blank" rel="noopener noreferrer" href="https://github.com/choijisung-star/ov-sample-management/actions">자동 작업 실행 상태 ↗</a></div></div>
 <div class="ov80-metrics"><div><span>공식몰 상품</span><strong data-metric="store">—</strong></div><div><span>연결된 공식몰 상품</span><strong data-metric="matched">—</strong></div><div><span>연결된 샘플 옵션</span><strong data-metric="options">—</strong></div><div><span>식별 보류 (공식몰)</span><strong data-metric="ambiguous">—</strong></div><div><span>미연결 (공식몰)</span><strong data-metric="unmatched">—</strong></div></div>
 <p class="ov80-help" data-summary></p></section>
 <section class="ov80-report"><div class="ov80-report-head"><div class="ov80-tabs" role="group" aria-label="조회 기준"><button type="button" data-side="store" aria-pressed="true">공식몰 기준</button><button type="button" data-side="inventory" aria-pressed="false">샘플 기준</button></div>
 <button type="button" class="editor-secondary" data-export disabled>엑셀 다운로드</button></div>
 <div class="ov80-report-filter"><input type="search" data-search aria-label="상품 검색" placeholder="상품명 / 품번 / 색상 검색"><select data-filter aria-label="연결 상태"><option value="">전체 상태</option><option value="matched">연결 일치</option><option value="ambiguous">식별 보류</option><option value="unmatched">미연결</option></select><span data-result role="status"></span></div>
 <div class="ov80-table-wrap" tabindex="0" role="region" aria-label="공식몰 연결 목록"><table><thead><tr><th>상품</th><th>샘플 품번</th><th>샘플 옵션</th><th>공식몰 사진</th><th>상태 / 사유</th></tr></thead><tbody data-rows></tbody></table></div>
 <div class="ov80-pagination"><button type="button" class="editor-secondary" data-prev disabled>이전</button><span data-page></span><button type="button" class="editor-secondary" data-next disabled>다음</button></div>
 <p class="ov80-help">상품명·색상이 정확히 일치하는 경우만 연결합니다. 샘플 기준 목록은 상품명·색상 기준으로 묶으며, 미연결은 미발매 또는 미입점 상품일 수도 있습니다.</p></section>
 <section><div class="ov80-overview-head"><div><h3>수동 연결</h3><p>자동으로 연결할 수 없는 상품은 직접 등록할 수 있습니다.</p></div><button type="button" class="editor-secondary" data-manual>수동 사진 연결</button></div></section></div>
 <div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>닫기</button></div></div>`;
 document.body.append(d);d.showModal();
 const $d=selector=>d.querySelector(selector),alive=()=>d.isConnected&&profile?.id===user&&profile.is_active===true&&admin();
 let side='store',page=0,filtered=[],lastReport=null,lastStatus='';
 const pageSize=20,fmt=n=>n.toLocaleString('ko-KR');
 function render(force=false){
  if(!alive())return;
  const s=ov79State,report=s.user===user?s.report:null,stamp=ov79Status()+'|'+s.feedDate+'|'+s.error;
  if(!force&&report===lastReport&&stamp===lastStatus)return;lastReport=report;lastStatus=stamp;
  ov79UpdateStatus();
  $d('[data-sync-time]').textContent=(s.feedDate?'공식몰 목록 확인: '+new Date(s.feedDate).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'첫 번째 목록을 불러오는 중입니다.')+(s.error?' · '+s.error:'');
  const matched=report?.store.filter(r=>r.status==='matched').length;
  const metrics=report?{store:report.store.length,matched,options:s.map.size,ambiguous:report.store.filter(r=>r.status==='ambiguous').length,unmatched:report.store.filter(r=>r.status==='unmatched').length}:{};
  for(const el of d.querySelectorAll('[data-metric]'))el.textContent=report?fmt(metrics[el.dataset.metric]):'—';
  $d('[data-summary]').textContent=report?'전체 샘플 '+fmt(report.sampleTotal)+'개 옵션 중 '+fmt(s.map.size)+'개 연결 일치. 보유 수량 0인 옵션 포함. '+(s.error?'마지막으로 확인된 목록을 표시합니다.':'사진 URL 기준 연결 결과이며, 실제 이미지 로딩 여부와는 별개입니다.'):'공식몰 목록과 샘플 정보를 확인한 뒤 결과를 표시합니다.';
  const items=report?.[side]||[];filtered=ov80Scope(items,$d('[data-filter]').value,$d('[data-search]').value);
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.max(0,Math.min(page,pages-1));
  $d('[data-result]').textContent=report?fmt(filtered.length)+'개 / '+fmt(items.length)+'개':'조회 대기';
  $d('[data-rows]').innerHTML=report&&filtered.length?filtered.slice(page*pageSize,(page+1)*pageSize).map(r=>`<tr><td><div class="ov80-product">${r.image?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(r.image)+'" alt="">':''}<div><strong>${esc(r.name)}</strong><small>${esc(r.color)}</small>${r.storeIds.length===1?'<a target="_blank" rel="noopener noreferrer" href="https://outdoorvoices.co.kr/product/detail.html?product_no='+esc(r.storeIds[0])+'">공식몰 보기 ↗</a>':''}</div></div></td><td>${esc(r.styles.join(' / ')||'—')}</td><td class="ov80-number">${fmt(r.options)}</td><td class="ov80-number">${r.photoCount==null?'—':fmt(r.photoCount)}</td><td><span class="ov80-status-pill" data-status="${r.status}">${OV80_STATUS[r.status]}</span>${r.reason?'<small class="ov80-reason">'+esc(r.reason)+'</small>':''}</td></tr>`).join(''):'<tr><td colspan="5" class="ov80-empty">'+(report?'조건에 맞는 상품이 없습니다.':s.error?'연결 목록 조회 실패. 최신 목록 확인을 눌러 주세요.':'연결 정보를 확인하는 중입니다.')+'</td></tr>';
  for(const img of d.querySelectorAll('[data-rows] img'))img.addEventListener('error',()=>img.remove(),{once:true});
  $d('[data-page]').textContent=(page+1)+' / '+pages;$d('[data-prev]').disabled=page===0;$d('[data-next]').disabled=page+1>=pages;
  $d('[data-export]').disabled=!report||!filtered.length;
  $d('[data-check]').disabled=!!s.busy;
 }
 const close=()=>{clearInterval(timer);d.remove();};d.querySelector('.ov-detail-x').onclick=$d('[data-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 $d('[data-manual]').onclick=()=>{if(alive()){close();ov58OpenShopImport(refresh)}};
 $d('[data-check]').onclick=async()=>{if(!alive())return;const pending=ov79Sync(true);render(true);await pending;render(true);};
 for(const b of d.querySelectorAll('[data-side]'))b.onclick=()=>{side=b.dataset.side;page=0;for(const t of d.querySelectorAll('[data-side]'))t.setAttribute('aria-pressed',String(t===b));render(true);};
 $d('[data-search]').oninput=$d('[data-filter]').onchange=()=>{page=0;render(true);};
 $d('[data-prev]').onclick=()=>{page--;render(true);};$d('[data-next]').onclick=()=>{page++;render(true);};
 $d('[data-export]').onclick=()=>{if(!alive()||!filtered.length)return;const stamp=ov79State.feedDate?new Date(ov79State.feedDate).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'';downloadWorkbook(xWorkbook(ov80WorkbookRows(filtered,side,stamp),'공식몰 이미지 연동',{freezeHeader:true,filter:true,columnWidths:[44,18,25,14,22,14,16,45,25]}),'OV-공식몰-이미지연동-'+(side==='store'?'공식몰':'샘플')+'.xlsx');};
 const timer=setInterval(()=>{if(!alive()){clearInterval(timer);return;}render();},1000);
 render(true);void ov79Sync().then(()=>render(true));render(true);
}
setInterval(()=>{if(!document.hidden&&profile)void ov79Sync();},OV79_INTERVAL);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&profile)void ov79Sync();});


if(!db){msg('연결 라이브러리를 불러오지 못했습니다. 새로고침해 주세요.')}else{db.auth.onAuthStateChange((event,s)=>{
 // Supabase can emit SIGNED_IN again on window focus. Never rebuild the UI for the same account.
 const id=s?.user?.id;
 if(id&&(profile?.id===id||loadingUser===id)){session=s;return}
 if(!id&&event!=='SIGNED_OUT'&&event!=='INITIAL_SESSION')return;
 const generation=++authGeneration;
 session=s;loadingUser=id||null;
 if(!id){lock();msg('');return}
 setTimeout(async()=>{if(generation!==authGeneration)return;try{await load(session)}catch(e){if(generation===authGeneration)msg('계정 확인 오류: '+e.message)}finally{if(generation===authGeneration)loadingUser=null}},0);
})}

const admin=()=>['owner','senior_admin','admin'].includes(profile?.role);
const fields=[['name','상품명'],['season','시즌'],['style_code','상품코드'],['sku','SKU'],['barcode','바코드'],['color','색상'],['color_code','색상코드'],['size','사이즈'],['category','상품 카테고리'],['release_date','발매일자'],['location','보관 위치'],['notes','비고']];
let imageUploadBusy=0, imageDragUntil=0;
// V58 — image lifecycle, external catalogue photos, and persistent thumbnail order.
// The old image_url column remains the independent schematic source.
const OV58_KIND=Object.freeze({model:'모델컷',product:'제품컷',official:'공식몰 컷 (미분류)',drawing:'도식화'});
const OV58_PRIORITY=Object.freeze({model:0,product:1,official:2,drawing:3});
const OV58_IMAGE_COLS='id,item_type,name,style_code,color_code,color,size,image_url,image_gallery,image_order';
const OV58_FILE_TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const OV58_MAX_IMAGES=30;
function ov58Text(v){return String(v??'').trim();}
function ov58ShopImage(value){
 try{
  const url=new URL(ov58Text(value),'https://outdoorvoices.co.kr/');
  const cdn=url.hostname==='ecimg.cafe24img.com'&&/^\/[^/]+\/layerov\/web\/product\//i.test(url.pathname);
  const own=['outdoorvoices.co.kr','www.outdoorvoices.co.kr'].includes(url.hostname)&&/^\/web\/product\//i.test(url.pathname);
  if(url.protocol!=='https:'||url.username||url.password||url.port||(!cdn&&!own)||! /\.(jpe?g|png|webp)$/i.test(url.pathname))return null;
  url.hash='';return url.href;
 }catch{return null}
}
function ov58EntryValid(e){return !!e&&typeof e.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(e.id)&&e.id!=='drawing'&&['model','product','official'].includes(e.kind)&&typeof e.src==='string'&&e.src.length<=2048&&(e.source==='shop'?!!ov58ShopImage(e.src):e.source==='upload'&&/^[a-zA-Z0-9_./-]+$/.test(e.src)&&!e.src.includes('..'));}
function ov58Gallery(row){const seen=new Set();return (Array.isArray(row?.image_gallery)?row.image_gallery:[]).filter(e=>ov58EntryValid(e)&&!seen.has(e.id)&&seen.add(e.id)).slice(0,OV58_MAX_IMAGES).map(e=>({...e}));}
function ov58Ordered(row,extra=ov79DisplayEntries(row)){
 const list=[...extra,...(row?.image_url?[{id:'drawing',kind:'drawing',source:'upload',src:row.image_url}]:[])].sort((a,b)=>OV58_PRIORITY[a.kind]-OV58_PRIORITY[b.kind]);
 if(!Array.isArray(row?.image_order))return list;
 const rank=new Map(row.image_order.map((id,i)=>[id,i]));
 return list.sort((a,b)=>(rank.get(a.id)??99999)-(rank.get(b.id)??99999));
}
async function ov58Resolve(entry){
 if(entry.source==='local')return entry.src;
 if(entry.source==='shop')return ov58ShopImage(entry.src);
 if(typeof entry.src!=='string'||!entry.src)return null;
 const {data,error}=await db.storage.from('product-images').createSignedUrl(entry.src,300);
 return error?null:data?.signedUrl||null;
}
async function ov58MakeImage(entry,alt){
 const src=await ov58Resolve(entry);if(!src)return null;
 return new Promise(resolve=>{
  const img=document.createElement('img');img.alt=alt;img.referrerPolicy='no-referrer';img.decoding='async';
  let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(value)};
  const timer=setTimeout(()=>finish(null),10000);img.onload=()=>finish(img);img.onerror=()=>finish(null);img.src=src;
 });
}
async function ov58Paint(node,row,current=()=>node.isConnected,entries=ov58Ordered(row),onPaint=null){
 if(!current())return null;
 const placeholder=document.createElement('span');placeholder.textContent=entries.length?'이미지 불러오는 중…':'이미지 없음';node.replaceChildren(placeholder);
 for(const entry of entries){
  if(!current())return null;
  try{const img=await ov58MakeImage(entry,(row.name||'상품')+' '+OV58_KIND[entry.kind]);
   if(!current())return null;if(!img)continue;node.replaceChildren(img);node.dataset.imageKind=entry.kind;onPaint?.(entry,img);return entry;
  }catch{}
 }
 if(current()&&entries.length)placeholder.textContent='이미지 조회 불가';return null;
}
function ov58FileOK(file){return !!file&&Object.hasOwn(OV58_FILE_TYPES,file.type)&&file.size>0&&file.size<=5242880;}
function ov58Id(){return crypto.randomUUID();}
function ov58SameColor(a,b){const c=ov58Norm(a.color_code||a.color);return !!c&&c===ov58Norm(b.color_code||b.color);}
async function ov58Upload(file){
 if(!ov58FileOK(file))throw Error('JPG, PNG, WEBP 5MB 이하 이미지만 등록할 수 있습니다.');
 const path=ov58Id()+'.'+OV58_FILE_TYPES[file.type];
 const {error}=await db.storage.from('product-images').upload(path,file,{contentType:file.type});
 if(error)throw error;return path;
}
function ov58ImageQuery(row,payload){
 let q=db.from('inventory').update(payload).eq('id',row.id).is('deleted_at',null);
 // Do not overwrite another administrator's image edit.
 for(const field of ['image_url','image_gallery','image_order','item_type','style_code','color_code','color']){
  const old=row[field];q=old==null?q.is(field,null):q.eq(field,field==='image_gallery'?JSON.stringify(old):field==='image_order'?'{'+old.map(v=>JSON.stringify(String(v))).join(',')+'}':old);
 }
 return q.select('id').maybeSingle();
}
// V59 — copy saved image links and their display order to matching size variants.
function ov59SameVariantGroup(source,target){
 if(source?.item_type!=='sample'||target?.item_type!=='sample'||!ov58Text(source.style_code)||source.style_code!==target.style_code)return false;
 const a=ov58Norm(source.color_code),b=ov58Norm(target.color_code);
 if(a||b)return !!a&&a===b;
 const ac=ov58Norm(source.color),bc=ov58Norm(target.color);
 return !!ac&&ac===bc;
}
function ov59TransferTargets(source,rows){
 return rows.filter(r=>r.id!==source.id&&ov59SameVariantGroup(source,r));
}
function ov59ImageKey(e){return e.source+'\u0000'+(e.source==='shop'?ov58ShopImage(e.src):e.src);}
function ov59Canonical(value){return JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);}
function ov59State(row){return ov59Canonical([row.image_url??null,row.image_gallery??null,row.image_order??null,row.item_type??null,row.style_code??null,row.color_code??null,row.color??null]);}
function ov59PlanTransfer(source,target,makeId=ov58Id){
 if(!ov59SameVariantGroup(source,target)||source.id===target.id)return {reason:'품번 또는 색상 불일치'};
 const src=ov58Gallery(source),existing=ov58Gallery(target);
 if(target.image_gallery!=null&&(!Array.isArray(target.image_gallery)||existing.length!==target.image_gallery.length))return {reason:'기존 이미지 데이터 확인 필요'};
 if(source.image_gallery!=null&&(!Array.isArray(source.image_gallery)||src.length!==source.image_gallery.length))return {reason:'원본 이미지 데이터 확인 필요'};
 if(!src.length&&!source.image_url)return {reason:'복사할 이미지 없음'};
 const ids=new Set(existing.map(e=>e.id)),byKey=new Map();
 for(const e of existing){const key=ov59ImageKey(e);if(!byKey.has(key))byKey.set(key,e);}
 const sourceMap=new Map(),preferred=[],preferredIds=new Set();
 for(const e of ov58Ordered(source,src)){
  if(e.id==='drawing')continue;
  const key=ov59ImageKey(e);let found=byKey.get(key);
  if(found){if(!preferredIds.has(found.id))found.kind=e.kind;}
  else{
   if(existing.length>=OV58_MAX_IMAGES)return {reason:'이미지 30장 한도 초과'};
   let id=e.id;while(ids.has(id))id=makeId();
   found={id,kind:e.kind,source:e.source,src:e.src};ids.add(id);existing.push(found);byKey.set(key,found);
  }
  sourceMap.set(e.id,found.id);
  if(!preferredIds.has(found.id)){preferred.push(found);preferredIds.add(found.id);}
 }
 // Keep every target-only image. Never replace a target's original schematic.
 const extras=existing.filter(e=>!preferredIds.has(e.id));
 const gallery=[...preferred,...extras],drawing=target.image_url||source.image_url||null;
 let order=null;
 if(Array.isArray(source.image_order)){
  const ranked=[],seen=new Set();const add=id=>{if(id&&!seen.has(id)){seen.add(id);ranked.push(id);}};
  for(const e of ov58Ordered(source,src))add(e.id==='drawing'?(drawing?'drawing':null):sourceMap.get(e.id));
  // Preserve relative order of destination-only images, including its own diagram if needed.
  for(const e of ov58Ordered(target,ov58Gallery(target)))if(e.id==='drawing'?!!drawing:ids.has(e.id))add(e.id);
  for(const e of gallery)add(e.id);
  if(drawing)add('drawing');
  if(ranked.length)order=ranked;
 }
 const payload={image_url:drawing,image_gallery:gallery.length?gallery:null,image_order:order};
 const changed=ov59Canonical([payload.image_url,payload.image_gallery,payload.image_order])!==ov59Canonical([target.image_url??null,target.image_gallery??null,target.image_order??null]);
 return {payload,changed};
}
function ov59ImageFilter(q,mode){
 if(mode==='none')return q.is('image_url',null).or('image_gallery.is.null,image_gallery.eq.[]');
 if(mode==='drawing_only')return q.not('image_url','is',null).or('image_gallery.is.null,image_gallery.eq.[]');
 if(mode==='drawing')return q.not('image_url','is',null);
 if(['model','product','official'].includes(mode))return q.filter('image_gallery','cs',JSON.stringify([{kind:mode}]));
 return q;
}

// V60 — image production checklist, grouped by style and colour rather than SKU.
const OV60_STAGES=Object.freeze(['none','drawing','official','product','model']);
const OV60_LABELS=Object.freeze({none:'이미지 미등록',drawing:'도식화 단계',official:'공식몰 미분류 단계',product:'제품컷 단계',model:'모델컷 단계'});
const OV60_COLS=OV58_IMAGE_COLS+',season,category,quantity,release_date,sku,barcode';
const OV60_PAGE_SIZE=25;
function ov60ImageState(row){
 const kinds=new Set(ov58Gallery(row).map(e=>e.kind));
 if(row.image_url)kinds.add('drawing');
 const stage=[...OV60_STAGES].reverse().find(k=>kinds.has(k))||'none';
 return {kinds,stage};
}
function ov60GroupKey(r){
 const style=ov58Text(r.style_code),code=ov58Norm(r.color_code),color=ov58Norm(r.color);
 // Do not group uncertain identities or code-less colours together with coded colours.
 return style&&(code||color)?JSON.stringify([style,code?'code':'name',code||color]):JSON.stringify(['unidentified',String(r.id)]);
}
function ov60Distinct(values){return [...new Set(values.map(ov58Text).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true}));}
function ov60GroupRows(rows){
 const groups=new Map();
 for(const r of rows){
  if(r?.item_type!=='sample'||!r.id)continue;
  const key=ov60GroupKey(r);
  if(!groups.has(key))groups.set(key,{key,options:[]});
  groups.get(key).options.push({row:r,...ov60ImageState(r)});
 }
 const result=[];
 for(const g of groups.values()){
  const sizes=['XXXS','XXS','XS','S','M','L','XL','XXL','XXXL','OS','FREE'];
  const rank=v=>{const i=sizes.indexOf(ov58Norm(v));return i<0?sizes.length:i};
  g.options.sort((a,b)=>rank(a.row.size)-rank(b.row.size)||String(a.row.size??'').localeCompare(String(b.row.size??''),'ko',{numeric:true})||String(a.row.id).localeCompare(String(b.row.id)));
  g.counts={drawing:0,official:0,product:0,model:0};
  for(const option of g.options)for(const k of option.kinds)if(Object.hasOwn(g.counts,k))g.counts[k]++;
  g.stage=[...OV60_STAGES].reverse().find(k=>g.counts[k]>0)||'none';
  g.total=g.options.length;g.registered=g.options.filter(o=>o.stage!=='none').length;
  g.stageCount=g.stage==='none'?0:g.options.filter(o=>o.stage===g.stage).length;
  g.partial=g.stage!=='none'&&g.stageCount<g.total;
  g.best=g.options.find(o=>o.stage===g.stage)?.row||g.options[0].row;
  g.names=ov60Distinct(g.options.map(o=>o.row.name));
  g.seasons=ov60Distinct(g.options.map(o=>o.row.season));
  g.categories=ov60Distinct(g.options.map(o=>o.row.category));
  g.colors=ov60Distinct(g.options.map(o=>o.row.color));
  g.dates=ov60Distinct(g.options.map(o=>o.row.release_date));
  g.sizes=ov60Distinct(g.options.map(o=>o.row.size));
  g.quantity=g.options.reduce((sum,o)=>sum+(Number(o.row.quantity)||0),0);
  g.noImage=g.options.filter(o=>o.stage==='none');
  g.behind=g.stage==='none'?[]:g.options.filter(o=>o.stage!==g.stage);
  g.unknown=!ov58Text(g.best.style_code)||(!ov58Text(g.best.color_code)&&!ov58Text(g.best.color));
  g.search=ov58Norm(g.options.flatMap(o=>[o.row.name,o.row.style_code,o.row.color,o.row.color_code,o.row.size,o.row.sku,o.row.barcode]).filter(Boolean).join(' '));
  result.push(g);
 }
 return result.sort((a,b)=>String(a.best.style_code??'').localeCompare(String(b.best.style_code??''),'ko',{numeric:true})||a.colors.join('/').localeCompare(b.colors.join('/'),'ko',{numeric:true})||a.key.localeCompare(b.key));
}
function ov60Scope(groups,filters){
 const terms=ov58Norm(filters.search).split(/\s+/).filter(Boolean);
 return groups.filter(g=>{
  if(terms.some(t=>!g.search.includes(t)))return false;
  if(filters.season==='__empty'&&g.seasons.length)return false;
  if(filters.season&&filters.season!=='__empty'&&/^__year\d{2}$/.test(filters.season)&&!ov58Norm(g.best.style_code).startsWith('OVC'+filters.season.slice(-2)))return false;
  if(filters.season&&filters.season!=='__empty'&&!/^__year\d{2}$/.test(filters.season)&&!g.seasons.includes(filters.season))return false;
  if(filters.category==='__empty'&&g.categories.length)return false;
  if(filters.category&&filters.category!=='__empty'&&!g.categories.includes(filters.category))return false;
  if(filters.stock==='yes'&&g.quantity<=0)return false;
  if(filters.stock==='no'&&g.quantity!==0)return false;
  return true;
 });
}
function ov60StageScope(groups,stage,task){
 return groups.filter(g=>(!stage||g.stage===stage)&&(
  !task||
  task==='partial'&&g.partial||
  task==='official'&&g.counts.official>0||
  task==='need_product'&&g.counts.product===0||
  task==='need_model'&&g.counts.model===0||
  task==='unknown'&&g.unknown
 ));
}
function ov60Tasks(g){
 const tasks=[];
 if(g.stage==='none')tasks.push('도식화 등록 필요');
 if(g.stage==='drawing')tasks.push('제품컷 등록 필요');
 if(g.stage==='product')tasks.push('모델컷 등록 필요');
 if(g.counts.official)tasks.push('공식몰 컷 종류 확인');
 if(g.partial)tasks.push('옵션별 이미지 단계 불일치');
 if(g.unknown)tasks.push('품번·색상 정보 확인');
 return tasks.join(' / ')||'모델컷 보유';
}
function ov60OptionText(o){return (o.row.size||'사이즈 미등록')+' ('+OV60_LABELS[o.stage]+')';}
function ov60WorkbookRows(groups){
 return [['상품명','품번','색상코드','색상','시즌','카테고리','발매일자','사이즈','총 보유 수량','옵션 수','이미지 보유 옵션','도식화 보유 옵션','제품컷 보유 옵션','모델컷 보유 옵션','공식몰 미분류 옵션','최고 등록 단계','해당 단계 옵션 수','이미지 미등록 옵션','최고 단계 미도달 옵션','작업 필요 사항'],
 ...groups.map(g=>[g.names.join(' / '),g.best.style_code||'',g.best.color_code||'',g.colors.join(' / '),g.seasons.join(' / '),g.categories.join(' / '),g.dates.join(' / '),g.sizes.join(', '),g.quantity,g.total,g.registered,g.counts.drawing,g.counts.product,g.counts.model,g.counts.official,OV60_LABELS[g.stage],g.stageCount,g.noImage.map(ov60OptionText).join(', '),g.behind.map(ov60OptionText).join(', '),ov60Tasks(g)])];
}
async function ov60ReadRows(current,progress=()=>{}){
 const all=[],seen=new Set();let expected=null;
 for(;;){
  if(!current())return null;
  const {data,error,count}=await db.from('inventory').select(OV60_COLS,{count:'exact'}).eq('item_type','sample').is('deleted_at',null).order('id',{ascending:true}).range(all.length,all.length+249);
  if(!current())return null;if(error)throw error;
  if(!Array.isArray(data)||!Number.isInteger(count)||count<0||count>20000)throw Error('상품 개수를 확인할 수 없거나 20,000건 한도를 초과했습니다.');
  if(expected===null)expected=count;
  if(count!==expected||all.length+data.length>count||(!data.length&&all.length<count))throw Error('조회 중 목록이 바뀌었습니다. 다시 조회해주세요.');
  for(const r of data){if(!r?.id||seen.has(r.id)||r.item_type!=='sample')throw Error('상품 조회 정보가 일치하지 않습니다.');seen.add(r.id);all.push(r);}
  progress(all.length,expected);
  if(all.length===expected)return all;
 }
}
// V65 — shared season strip. All is unfiltered; hidden season values remain in inventory.
const OV65_SEASONS=Object.freeze(['','25SS','25FW','26SS','26FW','27SS','27FW']);
function ov65SeasonTabs(){
 return '<div class="ov65-season-tabs" role="group" aria-label="시즌 필터">'+OV65_SEASONS.map(season=>'<button type="button" data-ov65-season="'+season+'" aria-pressed="'+String(!season)+'">'+(season||'전체')+'</button>').join('')+'</div>';
}
function ov65BindSeasonTabs(node,onChange){
 let value='';
 const buttons=[...node.querySelectorAll('[data-ov65-season]')];
 function set(next,notify=false){
  if(!OV65_SEASONS.includes(next))return;
  const changed=value!==next;value=next;
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.ov65Season===next));
  if(changed&&notify)return onChange(next);
 }
 for(const button of buttons)button.onclick=()=>set(button.dataset.ov65Season,true);
 return {get value(){return value},set};
}
async function ov60OpenWorklist(refresh){
 if(!profile?.is_active||!admin()||document.querySelector('dialog[open]'))return;
 const ticket=epoch,user=profile.id,d=document.createElement('dialog');d.className='ov60-worklist';d.setAttribute('aria-labelledby','ov60Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov60Title">이미지 작업 현황</h2><p>품번·색상별 이미지 등록 단계와 사이즈 누락 현황</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov60-body">
  <div class="ov60-controls">
   ${ov65SeasonTabs()}
   <div class="ov60-filter-row"><input type="search" data-search placeholder="상품명 · 품번 · 색상 · SKU 검색" aria-label="상품 검색"><select data-category aria-label="상품 카테고리"><option value="">전체 카테고리</option></select><select data-stock aria-label="총 보유 수량"><option value="">전체 재고 (0 포함)</option><option value="yes">보유 상품만</option><option value="no">보유 수량 0만</option></select><button type="button" class="editor-secondary" data-reset>초기화</button></div>
   <div class="ov60-stats" data-stats aria-label="등록 단계별 상품 수"></div>
   <div class="ov60-task-row"><label>작업 상태 <select data-task><option value="">전체 작업</option><option value="partial">옵션별 이미지 단계 불일치</option><option value="official">공식몰 미분류 컷 있음</option><option value="need_product">제품컷 없음</option><option value="need_model">모델컷 없음</option><option value="unknown">품번·색상 정보 확인</option></select></label><span data-count role="status"></span><button type="button" class="editor-secondary" data-reload>새로고침</button></div>
  </div>
  <div class="ov60-table-wrap" tabindex="0" role="region" aria-label="이미지 작업 목록"><table class="ov60-table"><thead><tr><th>상품 / 색상</th><th>등록 단계</th><th>옵션 등록</th><th>이미지 종류별 보유 옵션</th><th>작업 필요 사항</th><th>관리</th></tr></thead><tbody data-list></tbody></table><p data-empty class="ov60-empty">조회 중…</p></div>
  <div class="ov60-pages"><button type="button" class="editor-secondary" data-prev>이전</button><span data-page></span><button type="button" class="editor-secondary" data-next>다음</button></div>
 </div>
 <div class="ov-detail-footer"><p data-status role="status" aria-live="polite"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>닫기</button><button type="button" class="primary" data-export disabled>현재 작업 목록 엑셀 다운로드</button></div></div>`;
 document.body.append(d);d.showModal();
 const el=s=>d.querySelector(s),alive=()=>d.isConnected&&epoch===ticket&&profile?.id===user&&profile.is_active===true&&admin();
 const refs={search:el('[data-search]'),category:el('[data-category]'),stock:el('[data-stock]'),task:el('[data-task]'),stats:el('[data-stats]'),list:el('[data-list]'),empty:el('[data-empty]'),count:el('[data-count]'),page:el('[data-page]'),prev:el('[data-prev]'),next:el('[data-next]'),status:el('[data-status]'),export:el('[data-export]'),reload:el('[data-reload]')};
 let groups=[],visible=[],stage='',page=0,busy=false,ready=false,version=0;
 const seasonTabs=ov65BindSeasonTabs(el('.ov65-season-tabs'),()=>{page=0;render()});
 function status(message,error=false){refs.status.textContent=message;refs.status.classList.toggle('is-error',error);}
 function close(){version++;d.remove();}
 el('[data-close]').onclick=el('.ov-detail-x').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function filters(){return {search:refs.search.value,season:seasonTabs.value,category:refs.category.value,stock:refs.stock.value};}
 function setOptions(){
  const prevCat=refs.category.value;
  refs.category.replaceChildren(new Option('전체 카테고리',''));
  for(const v of ov60Distinct(groups.flatMap(g=>g.categories)))refs.category.add(new Option(v,v));
  refs.category.add(new Option('카테고리 미분류','__empty'));
  if([...refs.category.options].some(o=>o.value===prevCat))refs.category.value=prevCat;
 }
 function chooseStage(next){stage=next;page=0;render();}
 function render(){
  if(!alive()||!ready||!d.open)return;
  const scoped=ov60Scope(groups,filters());visible=ov60StageScope(scoped,stage,refs.task.value);
  page=Math.min(page,Math.max(0,Math.ceil(visible.length/OV60_PAGE_SIZE)-1));
  refs.stats.replaceChildren();
  for(const kind of ['',...OV60_STAGES]){
   const amount=kind?scoped.filter(g=>g.stage===kind).length:scoped.length,button=document.createElement('button');
   button.type='button';button.className='ov60-stat ov60-'+(kind||'all');button.setAttribute('aria-pressed',String(stage===kind));
   const label=document.createElement('span');label.textContent=kind?OV60_LABELS[kind]:'전체 상품';const n=document.createElement('strong');n.textContent=amount.toLocaleString('ko-KR');button.append(label,n);button.onclick=()=>chooseStage(kind);refs.stats.append(button);
  }
  const optionCount=visible.reduce((sum,g)=>sum+g.total,0);
  refs.count.textContent=visible.length.toLocaleString('ko-KR')+'개 품번·색상 · '+optionCount.toLocaleString('ko-KR')+'개 옵션';
  refs.list.replaceChildren();refs.empty.hidden=visible.length>0;refs.empty.textContent='조건에 해당하는 작업 대상이 없습니다.';
  refs.page.textContent=(page+1)+' / '+Math.max(1,Math.ceil(visible.length/OV60_PAGE_SIZE));
  refs.prev.disabled=page===0;refs.next.disabled=(page+1)*OV60_PAGE_SIZE>=visible.length;refs.export.disabled=visible.length===0;
  const token=++version;
  for(const g of visible.slice(page*OV60_PAGE_SIZE,(page+1)*OV60_PAGE_SIZE)){
   const tr=document.createElement('tr'),item=document.createElement('td'),product=document.createElement('div');product.className='ov60-item';
   const photo=document.createElement('button');photo.type='button';photo.className='ov60-thumb ov62-worklist-photo';photo.setAttribute('aria-label',(g.best.name||'상품')+' 상품 정보 보기');photo.onclick=async()=>{if(!alive()||!d.open||busy||photo.disabled||!ov62CanOpen(d,[...document.querySelectorAll('dialog[open]')]))return;photo.disabled=true;try{const {data,error}=await db.from('inventory').select('*').eq('id',g.best.id).is('deleted_at',null).maybeSingle();if(!alive()||!d.open||!photo.isConnected)return;if(error||!data)throw Error(error?.message||'상품을 찾을 수 없습니다.');editItem(data.item_type,data,async()=>{try{await refresh();}finally{if(alive()&&d.open)await load();}},{parent:d,trigger:photo});}catch(e){if(alive())status('상품 조회 실패: '+e.message,true);}finally{photo.disabled=false;}};product.append(photo);
   const info=document.createElement('div');const name=document.createElement('strong');name.textContent=g.names.join(' / ')||'상품명 미등록';const code=document.createElement('small');code.textContent=[g.best.style_code||'품번 미등록',g.best.color_code,g.colors.join(' / ')].filter(Boolean).join(' · ');const season=document.createElement('small');season.textContent=[g.seasons.join(' / '),g.quantity+'개 보유'].filter(Boolean).join(' · ');info.append(name,code,season);product.append(info);item.append(product);
   const stageCell=document.createElement('td'),badge=document.createElement('span');badge.className='ov60-badge ov60-'+g.stage;badge.textContent=OV60_LABELS[g.stage];stageCell.append(badge);
   const coverage=document.createElement('td'),coverageStrong=document.createElement('strong');coverageStrong.textContent=g.registered+' / '+g.total;const bar=document.createElement('div');bar.className='ov60-meter';const fill=document.createElement('div');fill.style.width=(g.registered/g.total*100)+'%';bar.append(fill);const caption=document.createElement('small');caption.textContent=g.stage==='none'?'등록된 이미지 없음':'최고 단계 '+g.stageCount+' / '+g.total;coverage.append(coverageStrong,bar,caption);
   const parts=document.createElement('td');parts.className='ov60-parts';
   for(const [k,label] of [['drawing','도식화'],['product','제품컷'],['model','모델컷'],['official','미분류']]){const part=document.createElement('span');part.textContent=label+' '+g.counts[k]+'/'+g.total;part.className=g.counts[k]===0?'is-missing':g.counts[k]===g.total?'is-full':'is-partial';parts.append(part);}
   const task=document.createElement('td'),taskText=document.createElement('span');taskText.textContent=ov60Tasks(g);task.append(taskText);if(g.behind.length){const behind=document.createElement('small');behind.textContent='확인: '+g.behind.map(o=>o.row.size||'미등록').join(', ');task.append(behind);}
   const management=document.createElement('td'),select=document.createElement('select');
   select.setAttribute('aria-label','이미지 관리할 사이즈');
   for(const option of g.options){const opt=new Option(ov60OptionText(option),option.row.id);select.add(opt);}
   select.value=g.best.id;const manage=document.createElement('button');manage.type='button';manage.className='editor-secondary';manage.textContent='이미지 관리';
   manage.onclick=async()=>{
    const row=g.options.find(o=>o.row.id===select.value)?.row;if(!row||!alive()||!d.open||busy)return;
    d.close();version++;
    try{
     await ov58OpenGallery(row,refresh,[],async changed=>{
      if(!alive())return;
      if(!d.open)d.showModal();
      if(changed)await load();else render();
     });
    }catch(e){if(alive()&&!d.open){d.showModal();status('이미지 관리 조회 실패: '+e.message,true);render();}}
   };
   management.append(select,manage);tr.append(item,stageCell,coverage,parts,task,management);refs.list.append(tr);
   void ov58Paint(photo,g.best,()=>alive()&&d.open&&token===version&&photo.isConnected);
  }
 }
 async function load(){
  if(!alive()||busy)return;busy=true;ready=false;refs.reload.disabled=true;refs.export.disabled=true;
  refs.stats.replaceChildren();refs.list.replaceChildren();refs.prev.disabled=refs.next.disabled=true;refs.empty.hidden=false;refs.empty.textContent='조회 중…';refs.count.textContent='';refs.page.textContent='';status('상품 이미지 등록 현황 조회 중…');version++;
  try{
   const rows=await ov60ReadRows(alive,(done,total)=>{if(alive())status('상품 조회 '+done.toLocaleString('ko-KR')+' / '+total.toLocaleString('ko-KR')+'개 옵션');});
   if(!rows||!alive())return;groups=ov60GroupRows(rows);setOptions();ready=true;render();status('품번·색상별 최고 등록 단계를 기준으로 집계합니다. 이미지 종류별 숫자는 옵션 수입니다.');
  }catch(e){if(alive()){refs.empty.textContent='조회 실패';status('현황 조회 실패: '+(e.message||String(e)),true)}}
  finally{busy=false;if(alive())refs.reload.disabled=false;}
 }
 for(const input of [refs.search,refs.category,refs.stock,refs.task])input.oninput=()=>{page=0;render();};
 el('[data-reset]').onclick=()=>{stage='';page=0;seasonTabs.set('');for(const input of [refs.search,refs.category,refs.stock,refs.task])input.value='';render()};
 refs.prev.onclick=()=>{if(page>0){page--;render();el('.ov60-table-wrap').scrollTop=0}};
 refs.next.onclick=()=>{if((page+1)*OV60_PAGE_SIZE<visible.length){page++;render();el('.ov60-table-wrap').scrollTop=0}};
 refs.reload.onclick=load;
 refs.export.onclick=()=>{
  if(!alive()||busy||!ready||!visible.length)return;
  try{downloadWorkbook(xWorkbook(ov60WorkbookRows(visible),'이미지 작업 현황',{columnWidths:[46,20,12,20,14,14,16,24,15,12,18,18,18,18,20,24,18,42,46,52],freezeHeader:true,filter:true}),'OV-이미지-작업현황-'+today()+'.xlsx');status(visible.length.toLocaleString('ko-KR')+'개 품번·색상 엑셀 다운로드 시작');}
  catch(e){status('엑셀 다운로드 실패: '+(e.message||String(e)),true);}
 };
 await load();
}

// V62 — read-only photo viewer, independent of the image editor.
const OV62_ZOOMS=[100,150,200,250,300];
function ov62StepZoom(value,delta){const i=OV62_ZOOMS.indexOf(value);return OV62_ZOOMS[Math.max(0,Math.min(OV62_ZOOMS.length-1,(i<0?0:i)+delta))];}
function ov62CanOpen(parent,dialogs){return parent?parent.open&&parent.isConnected&&dialogs.at(-1)===parent:dialogs.length===0;}
async function ov62OpenViewer(row,refresh,{parent=null,trigger=null,initialId=null}={}){
 if(!profile?.is_active||!row?.id||!ov62CanOpen(parent,[...document.querySelectorAll('dialog[open]')]))return;
 const user=profile.id,ticket=epoch,canManage=!parent&&admin();
 const d=document.createElement('dialog');d.className='ov62-viewer';d.setAttribute('aria-labelledby','ov62Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov62Title">상품 이미지 보기</h2><p data-product-name>${esc(row.name||'상품명 미등록')}</p><p class="ov62-identity" data-product-code>${esc([row.style_code,row.color_code||row.color,row.size].filter(Boolean).join(' · '))}</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov62-body"><div class="ov62-toolbar"><div class="ov62-current"><strong data-kind>이미지 조회 중…</strong><span data-counter>— / —</span></div><div class="ov62-zoom"><button type="button" class="editor-secondary" data-zoom-out aria-label="축소" disabled>−</button><button type="button" class="editor-secondary" data-fit aria-label="화면에 맞춤" disabled>100%</button><button type="button" class="editor-secondary" data-zoom-in aria-label="확대" disabled>+</button></div></div>
 <div class="ov62-stage-wrap"><div class="ov62-stage" data-stage tabindex="0" aria-label="확대 이미지 보기 영역"><div class="ov62-canvas" data-canvas><span>이미지 조회 중…</span></div></div><button type="button" class="ov62-arrow ov62-prev" data-prev aria-label="이전 이미지" disabled>‹</button><button type="button" class="ov62-arrow ov62-next" data-next aria-label="다음 이미지" disabled>›</button></div>
 <div class="ov62-strip" data-strip role="group" aria-label="이미지 선택"></div></div>
 <div class="ov-detail-footer"><p role="status" data-status aria-live="polite">사진을 불러오는 중입니다.</p><div class="ov-detail-actions">${canManage?'<button type="button" class="editor-secondary" data-manage disabled>이미지 관리</button>':''}<button type="button" class="primary" data-close>닫기</button></div></div>`;
 document.body.append(d);d.showModal();
 const get=s=>d.querySelector(s),stage=get('[data-stage]'),canvas=get('[data-canvas]'),strip=get('[data-strip]'),status=get('[data-status]'),prev=get('[data-prev]'),next=get('[data-next]'),minus=get('[data-zoom-out]'),plus=get('[data-zoom-in]'),fit=get('[data-fit]'),manage=get('[data-manage]');
 const alive=()=>d.isConnected&&d.open&&epoch===ticket&&profile?.id===user&&profile.is_active===true&&(!parent||parent.open&&parent.isConnected);
 let latest=null,entries=[],index=0,zoom=100,revision=0,loaded=false,observer=null,pan=null;
 const thumbnails=[],cache=new Map();
 function close(restore=true){
  revision++;observer?.disconnect();cache.clear();pan=null;
  if(d.open)d.close();d.remove();
  if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});
 }
 get('.ov-detail-x').onclick=get('[data-close]').onclick=()=>close();
 d.oncancel=e=>{e.preventDefault();close()};
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function setZoom(value){
  if(!OV62_ZOOMS.includes(value))return;
  const old=zoom,x=stage.clientWidth?(stage.scrollLeft+stage.clientWidth/2)/Math.max(stage.scrollWidth,1):0.5,y=stage.clientHeight?(stage.scrollTop+stage.clientHeight/2)/Math.max(stage.scrollHeight,1):0.5;
  zoom=value;canvas.style.width=zoom+'%';canvas.style.height=zoom+'%';stage.classList.toggle('is-zoomed',zoom>100);
  // Keep the same point near the centre during zoom. The native scroll area allows inspecting the full image.
  if(zoom===100){stage.scrollLeft=0;stage.scrollTop=0;}
  else{stage.scrollLeft=stage.scrollWidth*(old===100?.5:x)-stage.clientWidth/2;stage.scrollTop=stage.scrollHeight*(old===100?.5:y)-stage.clientHeight/2;}
  fit.textContent=zoom+'%';fit.disabled=!loaded;minus.disabled=!loaded||zoom===100;plus.disabled=!loaded||zoom===OV62_ZOOMS.at(-1);
 }
 function fetchImage(entry){
  if(!cache.has(entry.id)){
   const promise=Promise.resolve().then(()=>ov58MakeImage(entry,(latest?.name||row.name||'상품')+' '+OV58_KIND[entry.kind])).catch(()=>null);
   cache.set(entry.id,promise);promise.then(img=>{if(!img&&cache.get(entry.id)===promise)cache.delete(entry.id)});
  }
  return cache.get(entry.id);
 }
 async function fillThumb(button,entry){
  if(!alive()||!button.isConnected)return;
  const img=await fetchImage(entry);if(!alive()||!button.isConnected)return;
  const pic=button.querySelector('.ov62-mini-picture');if(img)pic.replaceChildren(img.cloneNode(false));else pic.textContent='조회 불가';
 }
 function renderStrip(){
  observer?.disconnect();strip.replaceChildren();thumbnails.length=0;
  if(!entries.length)return;
  // Only visible thumbnails are fetched; the main photo and thumbnails share one in-memory request.
  if(typeof IntersectionObserver==='function')observer=new IntersectionObserver(list=>{
   if(!alive()){observer?.disconnect();return;}
   for(const hit of list)if(hit.isIntersecting){observer.unobserve(hit.target);const i=Number(hit.target.dataset.photoIndex);void fillThumb(hit.target,entries[i]);}
  },{root:strip,rootMargin:'0px 100px',threshold:0.01});
  entries.forEach((entry,i)=>{
   const b=document.createElement('button');b.type='button';b.className='ov62-mini';b.dataset.photoIndex=String(i);b.setAttribute('aria-label',(i+1)+'번째 '+OV58_KIND[entry.kind]+' 보기');b.setAttribute('aria-pressed','false');
   const pic=document.createElement('span');pic.className='ov62-mini-picture';pic.textContent='이미지';
   const label=document.createElement('small');label.textContent=OV58_KIND[entry.kind];b.append(pic,label);b.onclick=()=>void select(i);strip.append(b);thumbnails.push(b);if(observer)observer.observe(b);else void fillThumb(b,entry);
  });
 }
 async function select(i){
  if(!alive()||i<0||i>=entries.length)return;
  const token=++revision;index=i;loaded=false;setZoom(100);
  const entry=entries[i];get('[data-kind]').textContent=(i===0?'대표 · ':'')+OV58_KIND[entry.kind];get('[data-counter]').textContent=(i+1)+' / '+entries.length;prev.disabled=i===0;next.disabled=i===entries.length-1;
  thumbnails.forEach((b,k)=>{b.classList.toggle('is-active',i===k);b.setAttribute('aria-pressed',String(i===k));});
  thumbnails[i]?.scrollIntoView({block:'nearest',inline:'nearest'});
  const placeholder=document.createElement('span');placeholder.textContent='이미지 불러오는 중…';canvas.replaceChildren(placeholder);say('이미지 조회 중…');
  const img=await fetchImage(entry);if(!alive()||token!==revision)return;
  if(!img){
   const message=document.createElement('div');message.className='ov62-image-error';const p=document.createElement('p');p.textContent='이미지를 불러오지 못했습니다.';const retry=document.createElement('button');retry.className='editor-secondary';retry.type='button';retry.textContent='다시 불러오기';retry.onclick=()=>{cache.delete(entry.id);void select(index)};message.append(p,retry);canvas.replaceChildren(message);say('이 이미지는 조회할 수 없습니다. 다른 이미지를 선택하거나 다시 시도해주세요.',true);return;
  }
  const copy=img.cloneNode(false);copy.draggable=false;canvas.replaceChildren(copy);loaded=true;setZoom(100);say('확대 + / − · ← → 이미지 이동');
 }
 prev.onclick=()=>void select(index-1);next.onclick=()=>void select(index+1);
 minus.onclick=()=>{if(loaded)setZoom(ov62StepZoom(zoom,-1))};plus.onclick=()=>{if(loaded)setZoom(ov62StepZoom(zoom,1))};fit.onclick=()=>{if(loaded)setZoom(100)};
 // Zoomed desktop drag-to-pan; touch devices retain native scroll gestures.
 stage.onpointerdown=e=>{if(!loaded||zoom===100||e.pointerType!=='mouse'||e.button!==0)return;pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};stage.setPointerCapture(e.pointerId);stage.classList.add('is-panning');e.preventDefault();};
 stage.onpointermove=e=>{if(pan?.id!==e.pointerId)return;stage.scrollLeft=pan.left+pan.x-e.clientX;stage.scrollTop=pan.top+pan.y-e.clientY;};
 function endPan(e){if(pan?.id!==e.pointerId)return;pan=null;stage.classList.remove('is-panning');}
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=endPan;
 canvas.ondblclick=()=>{if(loaded)setZoom(zoom===100?200:100)};
 d.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!alive()||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;
  if(e.key==='ArrowLeft'){e.preventDefault();if(!prev.disabled)void select(index-1);}
  else if(e.key==='ArrowRight'){e.preventDefault();if(!next.disabled)void select(index+1);}
  else if(e.key==='+'||e.key==='='){e.preventDefault();if(loaded)setZoom(ov62StepZoom(zoom,1));}
  else if(e.key==='-'){e.preventDefault();if(loaded)setZoom(ov62StepZoom(zoom,-1));}
  else if(e.key==='0'){e.preventDefault();if(loaded)setZoom(100);}
 };
 if(manage)manage.onclick=()=>{if(!latest||!alive()||!admin())return;const item=latest;close(false);void ov58OpenGallery(item,refresh);};
 try{
  const {data,error}=await db.from('inventory').select(OV58_IMAGE_COLS).eq('id',row.id).is('deleted_at',null).maybeSingle();
  if(!alive())return;if(error||!data)throw Error(error?.message||'상품을 찾을 수 없습니다.');
  latest=data;entries=ov58Ordered(data);
  get('[data-product-name]').textContent=data.name||'상품명 미등록';get('[data-product-code]').textContent=[data.style_code,data.color_code||data.color,data.size].filter(Boolean).join(' · ');
  if(manage)manage.disabled=!admin();
  if(!entries.length){get('[data-kind]').textContent='이미지 미등록';get('[data-counter]').textContent='0 / 0';canvas.textContent='등록된 이미지가 없습니다.';say(canManage?'이미지 관리에서 사진을 등록할 수 있습니다.':'등록된 이미지가 없습니다.');return;}
  renderStrip();const start=entries.findIndex(e=>e.id===initialId);await select(start<0?0:start);
 }catch(e){if(alive()){canvas.textContent='상품 이미지 조회 실패';say('조회 실패: '+(e.message||String(e)),true);}}
}

function renderImageDrop(cell,r,refresh,queuePhoto=null){
 const box=document.createElement('button');box.type='button';box.className='ov58-list-thumb';box.setAttribute('aria-label',(r.name||'상품')+(admin()?' 상품 정보 수정':' 상품 정보 보기'));box.title=admin()?'상품 정보 수정':'상품 정보 보기';
 cell.style.minWidth='84px';cell.append(box);
 const caption=document.createElement('small');caption.className='ov58-thumb-label';cell.append(caption);
 const pic=document.createElement('span');pic.className='ov58-list-picture';box.append(pic);
 const entries=ov58Ordered(r);
 caption.textContent=entries.length?(entries[0].automatic?'공식몰 자동':OV58_KIND[entries[0].kind])+(entries.length>1?' +'+(entries.length-1):''):'이미지 미등록';
 const paint=()=>void ov58Paint(pic,r,()=>box.isConnected,entries,entry=>{caption.textContent=(entry.automatic?'공식몰 자동':OV58_KIND[entry.kind])+(entries.length>1?' +'+(entries.length-1):'');});
 if(queuePhoto&&entries.length){pic.textContent='이미지';queuePhoto(box,paint);}else paint();
 box.onclick=()=>{editItem(r.item_type,r,refresh,{trigger:box});};
 if(admin()){
  box.ondragover=e=>{e.preventDefault();imageDragUntil=Date.now()+2500;box.classList.add('is-drop')};
  box.ondragleave=()=>box.classList.remove('is-drop');
  box.ondrop=e=>{e.preventDefault();imageDragUntil=0;box.classList.remove('is-drop');if(!document.querySelector('dialog[open]'))void ov58OpenGallery(r,refresh,Array.from(e.dataTransfer.files));};
 }
}
async function ov58OpenGallery(row,refresh,pending=[],onClosed=null,{parent=null,trigger=null}={}){
 if(!profile?.is_active||!ov62CanOpen(parent,[...document.querySelectorAll('dialog[open]')]))return;
 const user=profile.id,ticket=epoch,canEdit=admin();
 const d=document.createElement('dialog');d.className='ov58-gallery-dialog';d.setAttribute('aria-labelledby','ov58GalleryTitle');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov58GalleryTitle">${canEdit?'상품 이미지 관리':'상품 이미지'}</h2><p>${esc([row.style_code,row.name,row.color,row.size].filter(Boolean).join(' · '))}</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov58-gallery-body"><div class="ov58-gallery-main"><div class="ov58-gallery-large" data-image-preview><span>이미지 조회 중…</span></div><div class="ov58-gallery-current"><strong data-image-title>대표 썸네일</strong><span data-image-counter></span></div><div class="ov58-gallery-arrows"><button type="button" class="editor-secondary" data-img-prev>이전 이미지</button><button type="button" class="editor-secondary" data-img-next>다음 이미지</button></div></div><div class="ov58-gallery-side">
 <div class="ov58-gallery-title"><h3>썸네일 순서</h3>${canEdit?'<button type="button" class="editor-secondary" data-auto>자동 순서로 복원</button>':''}</div>
 <p class="ov58-gallery-hint">자동: 모델컷 → 제품컷 → 공식몰 미분류 컷 → 도식화. 첫 이미지가 대표 썸네일입니다.</p>
 <div data-gallery-list class="ov58-gallery-list"></div>
 ${canEdit&&row.item_type==='sample'?`<section class="ov59-share"><h3>동일 색상 옵션에 적용</h3><label><input type="checkbox" data-share-images disabled> 다른 사이즈에도 이미지와 순서 적용</label><p data-share-summary>동일 품번·색상 옵션 확인 중…</p><div class="ov59-share-sizes" data-share-sizes></div><p class="ov59-share-help">다른 옵션의 도식화와 고유 이미지는 유지합니다. 일치하는 이미지의 종류 및 순서를 반영하고 파일은 중복 업로드하지 않습니다.</p></section>`:''}
 ${canEdit?`<section class="ov58-gallery-add"><h3>이미지 추가</h3><button type="button" class="editor-secondary ov79-use-auto" data-use-auto hidden>자동 연동 사진을 편집 목록에 추가</button><p data-auto-hint hidden>자동 연동 사진을 추가하면 사진 종류와 대표 순서를 직접 지정할 수 있습니다.</p><label>이미지 종류<select data-kind><option value="model">모델컷</option><option value="product" selected>제품컷</option><option value="drawing">도식화</option></select></label><label class="ov58-gallery-drop" data-gallery-drop><span>파일 선택 또는 드래그 앤 드롭</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" data-gallery-files></label><p>JPG, PNG, WEBP · 5MB 이하 / 장</p><div data-pending hidden><span data-pending-count></span><button type="button" class="editor-secondary" data-pending-add>선택한 종류로 추가</button></div><label>공식몰 이미지 주소<input type="url" placeholder="https://ecimg.cafe24img.com/…" data-image-url></label><button type="button" class="editor-secondary" data-add-url>이미지 주소 추가</button></section>`:''}</div></div>
 <div class="ov-detail-footer"><p data-gallery-status role="status" aria-live="polite"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-gallery-close>닫기</button>${canEdit?'<button type="button" class="primary" data-gallery-save disabled>저장하기</button>':''}</div></div>`;
 document.body.append(d);d.showModal();
 const $d=s=>d.querySelector(s),alive=()=>d.isConnected&&d.open&&epoch===ticket&&profile?.id===user&&profile.is_active===true&&(!parent||parent.open&&parent.isConnected);
 let original=null,entries=[],drawing=null,manual=null,selected=null,busy=false,changed=false,didSave=false,revision=0;const objectURLs=new Set(),files=new Map(),urlPending=new Set();let pendingFiles=pending;
 const status=$d('[data-gallery-status]'),save=$d('[data-gallery-save]'),share=$d('[data-share-images]');
 let targets=[];
 function syncSave(){
  if(share){share.disabled=busy||!original||!targets.length||!ordered().length;if(share.disabled&&!busy)share.checked=false;}
  if(save){save.disabled=busy||!original||(!changed&&!share?.checked);save.textContent=share?.checked?'저장 및 일괄 적용':'저장하기';}
 }
 function showTargets(list,problem=''){
  targets=list;
  if(!share)return;
  const summary=$d('[data-share-summary]'),sizes=$d('[data-share-sizes]');sizes.replaceChildren();
  summary.textContent=problem||(list.length?list.length+'개 옵션에 적용 가능 (보유 수량 0 포함)':'같은 품번·색상으로 등록된 다른 옵션이 없습니다.');
  for(const r of list.slice(0,24)){const badge=document.createElement('span');badge.textContent=r.size||'사이즈 미등록';sizes.append(badge);}
  if(list.length>24){const more=document.createElement('span');more.textContent='외 '+(list.length-24)+'개';sizes.append(more);}
  syncSave();
 }
 if(share)share.onchange=syncSave;
 const say=(message,error=false)=>{status.textContent=message;status.classList.toggle('is-error',error)};
 const removeDialog=()=>{if(d.open)d.close();d.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true});};
 const close=()=>{if(busy)return;if((changed||pendingFiles.length)&&!confirm('저장하지 않은 이미지 변경을 취소할까요?'))return;revision++;for(const url of objectURLs)URL.revokeObjectURL(url);removeDialog();if(onClosed)void Promise.resolve(onClosed(didSave,original)).catch(console.error)};
 $d('.ov-detail-x').onclick=$d('[data-gallery-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 const ordered=()=>ov58Ordered({image_url:drawing?.src,image_order:manual},entries).map(e=>e.id==='drawing'?drawing:e);
 function dirty(){changed=true;syncSave();}
 function setOrder(ids){manual=ids;dirty();render();}
 function pick(entry){selected=entry?.id||null;render();}
 function render(){
  if(!alive())return;
  const autoBtn=$d('[data-use-auto]'),autoHint=$d('[data-auto-hint]');if(autoBtn&&original){const seen=new Set(entries.map(e=>e.src));const n=ov79AutoEntries(original).filter(e=>!seen.has(e.src)).length;autoBtn.hidden=!n;autoHint.hidden=!n;autoBtn.disabled=busy||entries.length>=OV58_MAX_IMAGES;autoBtn.textContent='자동 연동 사진 '+n+'장 편집 목록에 추가';}
  const all=ordered();if(!all.some(e=>e.id===selected))selected=all[0]?.id||null;const i=all.findIndex(e=>e.id===selected),entry=all[i];
  const ver=++revision,preview=$d('[data-image-preview]');void ov58Paint(preview,row,()=>alive()&&revision===ver,entry?[entry]:[]);
  $d('[data-image-title]').textContent=entry?(i===0?'대표 썸네일 · ':'')+OV58_KIND[entry.kind]:'이미지 미등록';
  $d('[data-image-counter]').textContent=all.length?(i+1)+' / '+all.length:'0 / 0';
  $d('[data-img-prev]').disabled=i<=0;$d('[data-img-next]').disabled=i<0||i===all.length-1;
  $d('[data-img-prev]').onclick=()=>pick(all[i-1]);$d('[data-img-next]').onclick=()=>pick(all[i+1]);
  const list=$d('[data-gallery-list]');list.replaceChildren();
  if(!all.length){const empty=document.createElement('p');empty.textContent='등록된 이미지가 없습니다.';list.append(empty)}
  all.forEach((image,index)=>{
   const div=document.createElement('div');div.className='ov58-gallery-row'+(selected===image.id?' is-selected':'');
   const thumb=document.createElement('button');thumb.type='button';thumb.className='ov58-gallery-mini';thumb.setAttribute('aria-label',(index+1)+'번째 '+OV58_KIND[image.kind]+' 이미지 보기');thumb.onclick=()=>pick(image);div.append(thumb);
   void ov58Paint(thumb,row,()=>alive()&&thumb.isConnected,[image]);
   const info=document.createElement('div');info.className='ov58-gallery-row-info';const name=document.createElement('strong');name.textContent=(index===0?'대표 · ':'')+OV58_KIND[image.kind];info.append(name);
   const desc=document.createElement('small');desc.textContent=image.source==='shop'?'공식몰 연동':image.source==='local'?'저장 대기':image.file_name&&canEdit?'일괄 등록 · '+image.file_name:'등록 이미지';if(image.file_name&&canEdit)desc.title=image.file_name;info.append(desc);
   if(canEdit&&image.id!=='drawing'){const sel=document.createElement('select');sel.setAttribute('aria-label','이미지 종류 변경');for(const kind of ['model','product','official']){const opt=document.createElement('option');opt.value=kind;opt.textContent=OV58_KIND[kind];opt.selected=image.kind===kind;sel.append(opt)}sel.disabled=busy;sel.onchange=()=>{image.kind=sel.value;dirty();render()};info.append(sel);}
   div.append(info);
   if(canEdit){const actions=document.createElement('div');actions.className='ov58-gallery-row-actions';const control=(label,disabled,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className='editor-secondary';b.disabled=disabled||busy;b.onclick=fn;actions.append(b)};
    const move=delta=>{const ids=all.map(e=>e.id);[ids[index],ids[index+delta]]=[ids[index+delta],ids[index]];setOrder(ids)};
    control('대표',index===0,()=>setOrder([image.id,...all.filter(e=>e.id!==image.id).map(e=>e.id)]));control('↑',index===0,()=>move(-1));control('↓',index===all.length-1,()=>move(1));control('삭제',false,()=>{if(!confirm(OV58_KIND[image.kind]+' 연결을 해제할까요? 원본 파일은 삭제하지 않습니다.'))return;if(image.id==='drawing')drawing=null;else entries=entries.filter(e=>e.id!==image.id);files.delete(image.id);urlPending.delete(image.id);if(manual)manual=manual.filter(id=>id!==image.id);dirty();render()});div.append(actions);
   }
   list.append(div);
  });
  syncSave();
 }
 function addFiles(list,kind){
  if(!canEdit||busy||!original||!Array.isArray(list))return;
  if(list.some(f=>!ov58FileOK(f))){say('JPG, PNG, WEBP 5MB 이하 파일만 선택해주세요.',true);return}
  if(kind==='drawing'&&list.length!==1){say('도식화는 한 장씩 등록해주세요.',true);return}
  if(kind==='drawing'&&drawing&&!confirm('기존 도식화 연결을 교체할까요?'))return;
  if(kind!=='drawing'&&entries.length+list.length>OV58_MAX_IMAGES){say('공식몰·제품·모델컷은 최대 '+OV58_MAX_IMAGES+'장까지 등록할 수 있습니다.',true);return}
  for(const file of list){const src=URL.createObjectURL(file);objectURLs.add(src);const id=kind==='drawing'?'drawing':ov58Id(),entry={id,kind,source:'local',src};files.set(id,file);if(kind==='drawing')drawing=entry;else entries.push(entry);selected=id;}
  pendingFiles=[];if(canEdit)$d('[data-pending]').hidden=true;dirty();say('저장하기를 눌러 적용해주세요.');render();
 }
 if(canEdit){
  const kind=$d('[data-kind]'),input=$d('[data-gallery-files]'),drop=$d('[data-gallery-drop]'),pendingBar=$d('[data-pending]');
  const updatePending=()=>{pendingBar.hidden=!pendingFiles.length;$d('[data-pending-count]').textContent=pendingFiles.length+'개 파일 선택됨 · 종류를 확인하세요.';};
  input.onchange=()=>{pendingFiles=Array.from(input.files);input.value='';updatePending()};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('is-drop')};drop.ondragleave=()=>drop.classList.remove('is-drop');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('is-drop');pendingFiles=Array.from(e.dataTransfer.files);updatePending()};
  $d('[data-pending-add]').onclick=()=>addFiles(pendingFiles,kind.value);updatePending();
  $d('[data-auto]').onclick=()=>{manual=null;dirty();render()};
  $d('[data-use-auto]').onclick=()=>{if(busy||!original)return;const seen=new Set(entries.map(e=>e.src));const next=ov79AutoEntries(original).filter(e=>!seen.has(e.src)&&seen.add(e.src)).slice(0,OV58_MAX_IMAGES-entries.length);if(!next.length)return;for(const e of next)entries.push({id:ov58Id(),kind:e.kind,source:'shop',src:e.src});dirty();say('사진 종류와 순서를 설정한 뒤 저장해주세요.');render();};
  $d('[data-add-url]').onclick=()=>{if(busy||!original)return;const src=ov58ShopImage($d('[data-image-url]').value);if(!src){say('공식몰 상품 이미지 주소를 입력해주세요. 상품 상세 페이지 주소가 아닌 이미지 주소가 필요합니다.',true);return}if(kind.value==='drawing'){say('공식몰 사진은 제품컷 또는 모델컷으로 추가해주세요.',true);return}if(entries.some(e=>e.src===src)){say('이미 연결된 이미지입니다.',true);return}if(entries.length>=OV58_MAX_IMAGES){say('이미지 등록 한도를 초과했습니다.',true);return}
   const id=ov58Id();entries.push({id,kind:kind.value,source:'shop',src});urlPending.add(id);selected=id;$d('[data-image-url]').value='';dirty();say('저장하기를 눌러 적용해주세요.');render();
  };
  save.onclick=async()=>{
   const batch=!!share?.checked;
   if(!alive()||!admin()||busy||!original||(!changed&&!batch))return;
   if(pendingFiles.length){say('선택한 파일의 종류를 확인하고 추가 버튼을 눌러주세요.',true);return}
   if(batch&&!confirm('현재 옵션과 동일 품번·색상의 다른 '+targets.length+'개 옵션에 이미지 종류 및 순서를 적용할까요? 기존 사진과 도식화는 유지됩니다.'))return;
   busy=true;imageUploadBusy++;const controls=[...d.querySelectorAll('button,input,select')];controls.forEach(el=>el.disabled=true);say('이미지 저장 중…');
   let sourceSaved=false,group=[],updated=0,unchanged=0;const failed=[];
   try{
    if(batch){
     const rows=await ovCollectStyleOptions(original.style_code,alive);
     if(!alive()||!rows||!admin())return;
     const latest=rows.find(r=>r.id===original.id);
     if(!latest||ov59State(latest)!==ov59State(original))throw Error('다른 관리자가 현재 상품의 이미지 또는 정보를 수정했습니다. 닫고 다시 조회해주세요.');
     group=ov59TransferTargets(latest,rows);
     if(JSON.stringify(group.map(r=>r.id).sort())!==JSON.stringify(targets.map(r=>r.id).sort())){
      showTargets(group);throw Error('동일 색상 옵션 구성이 변경되었습니다. 적용 대상을 다시 확인해주세요.');
     }
    }
    if(changed){
     const uploaded=new Map();
     for(const [id,file] of files){if(!alive()||!admin())throw Error('로그인 상태가 변경되었습니다.');uploaded.set(id,await ov58Upload(file));}
     const next=entries.map(e=>files.has(e.id)?{...e,source:'upload',src:uploaded.get(e.id)}:e);
     const nextDrawing=files.has('drawing')?uploaded.get('drawing'):drawing?.src||null;
     if(!alive()||!admin())throw Error('로그인 상태가 변경되었습니다.');
     const ids=new Set(next.map(e=>e.id));if(nextDrawing)ids.add('drawing');
     const nextOrder=manual===null?null:ordered().map(e=>e.id).filter(id=>ids.has(id));
     const payload={image_url:nextDrawing,image_gallery:next.length?next:null,image_order:nextOrder?.length?nextOrder:null};
     const {data,error}=await ov58ImageQuery(original,payload);
     if(error)throw error;if(!data)throw Error('다른 관리자가 이미지를 변경했습니다. 닫고 새로고침 후 다시 시도해주세요.');
     original={...original,...payload};sourceSaved=true;didSave=true;
     if(cart.has(original.id))Object.assign(cart.get(original.id),payload);
     entries=ov58Gallery(original);drawing=original.image_url?{id:'drawing',kind:'drawing',source:'upload',src:original.image_url}:null;
     manual=Array.isArray(original.image_order)?[...original.image_order]:null;changed=false;files.clear();urlPending.clear();
     for(const url of objectURLs)URL.revokeObjectURL(url);objectURLs.clear();
    }
    if(batch){
     for(const target of group){
      if(!alive()||!admin()){if(alive())failed.push('권한 변경 · 나머지 옵션 적용 중단');break;}
      say('동일 색상 이미지 적용 중 '+(updated+unchanged+failed.length+1)+' / '+group.length);
      const plan=ov59PlanTransfer(original,target);
      if(plan.reason){failed.push((target.size||'미등록')+' · '+plan.reason);continue}
      if(!plan.changed){unchanged++;continue}
      try{
       const {data,error}=await ov58ImageQuery(target,plan.payload);
       if(error||!data)throw Error(error?.message||'동시 수정됨');
       if(cart.has(target.id))Object.assign(cart.get(target.id),plan.payload);
       updated++;didSave=true;
      }catch(e){failed.push((target.size||'미등록')+' · '+(e.message||'연결 실패'));}
     }
     if(!alive())return;
     share.checked=false;
     say('일괄 적용 완료: 변경 '+updated+'개 · 변경 없음 '+unchanged+'개 · 보류 '+failed.length+'개'+(failed.length?' ('+failed.slice(0,6).join(' / ')+(failed.length>6?' 외 '+(failed.length-6)+'개':'')+')':''),failed.length>0);
     await refresh();
     return;
    }
    changed=false;for(const url of objectURLs)URL.revokeObjectURL(url);removeDialog();try{if(parent&&onClosed)await onClosed(didSave,original);await refresh()}finally{if(!parent&&onClosed)await onClosed(didSave,original)}
   }catch(e){if(alive())say((sourceSaved?'현재 옵션 저장 완료 · 일괄 적용 중 오류: ':'저장 실패: ')+e.message,true)}
   finally{busy=false;imageUploadBusy--;if(alive()){controls.forEach(el=>el.disabled=false);render()}}
  };
 }
 try{
  const {data,error}=await db.from('inventory').select(OV58_IMAGE_COLS).eq('id',row.id).is('deleted_at',null).maybeSingle();
  if(!alive())return;if(error||!data)throw Error(error?.message||'상품을 찾을 수 없습니다.');
  original=data;entries=ov58Gallery(data);drawing=data.image_url?{id:'drawing',kind:'drawing',source:'upload',src:data.image_url}:null;manual=Array.isArray(data.image_order)?[...data.image_order]:null;selected=ordered()[0]?.id;render();
  if(share){
   if(!ov58Text(data.style_code)||(!ov58Text(data.color_code)&&!ov58Text(data.color)))showTargets([],'품번과 색상 정보가 있어야 일괄 적용할 수 있습니다.');
   else try{const options=await ovCollectStyleOptions(data.style_code,alive);if(alive()&&options)showTargets(ov59TransferTargets(data,options));}catch(e){if(alive())showTargets([],'동일 옵션 조회 실패: '+e.message);}
  }
 }catch(e){if(alive())say('이미지 조회 실패: '+e.message,true)}
}
// Catalogue import reads public product cards only. No product/person data leaves the sample system.
function ov58Norm(v){return ov58Text(v).normalize('NFKC').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim().toUpperCase();}
function ov58ShopTitle(v){return ov58Norm(v).replace(/^(?:\[[^\]]*착용[^\]]*\]\s*)+/,'').trim();}
function ov58ShopIdentity(title){const m=ov58ShopTitle(title).match(/^(.*?)\s*\(([^()]+)\)$/);return m&&m[1]&&m[2]?{name:m[1].trim(),color:m[2].trim()}:null;}
function ov58ShopProductId(href){try{const u=new URL(href,'https://outdoorvoices.co.kr/');return ['outdoorvoices.co.kr','www.outdoorvoices.co.kr'].includes(u.hostname)&&u.protocol==='https:'&&u.pathname==='/product/detail.html'&&/^\d+$/.test(u.searchParams.get('product_no')||'')?u.searchParams.get('product_no'):null;}catch{return null}}
function ov58ParseShopHtml(html){
 const doc=new DOMParser().parseFromString(html,'text/html'),result=[];
 for(const anchor of doc.querySelectorAll('a.name[href],.name_wrap a[href]')){
  const id=ov58ShopProductId(anchor.getAttribute('href')),title=ov58Text(anchor.textContent);if(!id||!ov58ShopIdentity(title))continue;
  const card=anchor.closest('.box')||anchor.closest('li');if(!card)continue;
  const urls=[];
  for(const img of card.querySelectorAll('img')){
   for(const attr of ['src','data-src','data-lazy','data-original']){
    const src=ov58ShopImage(img.getAttribute(attr));if(src&&!urls.includes(src))urls.push(src);
   }
  }
  if(urls.length)result.push({id,title,urls:urls.slice(0,OV58_MAX_IMAGES)});
 }
 const canonical=doc.querySelector('meta[property="og:url"]')?.content||doc.querySelector('link[rel="canonical"]')?.href;
 const id=ov58ShopProductId(canonical||'');
 const title=ov58Text(doc.querySelector('meta[property="og:title"]')?.content||'').replace(/\s*[-|]\s*Outdoor Voices\s*$/i,'');
 if(id&&ov58ShopIdentity(title)){
  const urls=[];
  for(const img of doc.querySelectorAll('.s_img img.ThumbImage, .xans-product-additional img.ThumbImage, .xans-product-image img.BigImage')){
   for(const attr of ['src','data-src','data-lazy','data-original']){const src=ov58ShopImage(img.getAttribute(attr));if(src&&!urls.includes(src))urls.push(src);}
  }
  if(urls.length)result.push({id,title,urls:urls.slice(0,OV58_MAX_IMAGES)});
 }
 return result;
}
function ov58CollectShopCatalog(items){
 const products=new Map();for(const item of items){
  if(!/^\d+$/.test(String(item?.id))||!ov58ShopIdentity(item.title)||!Array.isArray(item.urls))continue;
  const id=String(item.id),valid=[...new Set(item.urls.map(ov58ShopImage).filter(Boolean))].slice(0,OV58_MAX_IMAGES);if(!valid.length)continue;
  const old=products.get(id);if(old){if(ov58ShopTitle(old.title)!==ov58ShopTitle(item.title)){old.conflict=true;continue}old.urls=[...new Set([...old.urls,...valid])].slice(0,OV58_MAX_IMAGES);}
  else products.set(id,{id,title:item.title,urls:valid});
 }return [...products.values()].filter(x=>!x.conflict);
}
function ov58ImportPlan(rows,items){
 const byKey=new Map(),catalog=ov58CollectShopCatalog(items);
 for(const p of catalog){const parsed=ov58ShopIdentity(p.title),key=JSON.stringify([parsed.name,parsed.color]);if(!byKey.has(key))byKey.set(key,[]);byKey.get(key).push(p);}
 const invGroups=new Map();
 for(const r of rows){const color=ov58Norm(r.color),parsed=ov58ShopIdentity(r.name),name=parsed&&parsed.color===color?parsed.name:ov58Norm(r.name);const key=JSON.stringify([name,color]);if(!invGroups.has(key))invGroups.set(key,[]);invGroups.get(key).push(r);}
 const plan=[],ambiguous=[],unmatched=[];
 for(const [key,matches] of byKey){
  const variants=invGroups.get(key)||[];
  const styles=new Set(variants.map(v=>ov58Norm(v.style_code)).filter(Boolean));
  // A repeated name/color across different styles could be a different season.
  if(matches.length!==1||styles.size>1||variants.some(v=>!ov58Norm(v.style_code))){ambiguous.push(matches[0].title);continue}
  if(!variants.length){unmatched.push(matches[0].title);continue}
  const product=matches[0];
  for(const variant of variants){const gallery=ov58Gallery(variant),existing=new Set(gallery.map(e=>e.source==='shop'?ov58ShopImage(e.src):e.src));
   const additions=product.urls.filter(src=>!existing.has(src)).slice(0,Math.max(0,OV58_MAX_IMAGES-gallery.length));
   if(additions.length)plan.push({variant,product,additions});
  }
 }
 return {plan,ambiguous,unmatched,catalog};
}
async function ov58ReadInventory(current){
 const all=[],seen=new Set();let expected=null;
 for(;;){if(!current())throw Error('작업이 취소되었습니다.');
  const offset=all.length,{data,error,count}=await db.from('inventory').select(OV58_IMAGE_COLS,{count:'exact'}).eq('item_type','sample').is('deleted_at',null).order('id').range(offset,offset+199);
  if(error)throw error;if(!Array.isArray(data)||!Number.isInteger(count)||count<0)throw Error('재고 조회 결과를 확인할 수 없습니다.');
  if(expected===null)expected=count;if(count!==expected||offset+data.length>expected||(!data.length&&offset<expected))throw Error('재고 목록이 변경되었습니다. 다시 시도해주세요.');
  for(const r of data){if(seen.has(r.id))throw Error('재고 목록이 변경되었습니다.');seen.add(r.id);all.push(r)}
  if(all.length===expected)return all;if(expected>20000)throw Error('재고가 20,000건을 초과합니다.');
 }
}
function ov58ShopListUrl(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['outdoorvoices.co.kr','www.outdoorvoices.co.kr'].includes(u.hostname)&&((u.pathname==='/product/list.html'&&/^\d+$/.test(u.searchParams.get('cate_no')||'')&&(!u.searchParams.has('page')||/^\d+$/.test(u.searchParams.get('page')||'')))||!!ov58ShopProductId(u.href))?u.href:null}catch{return null}}
function ov58OpenShopImport(refresh){
 if(!admin()||!profile?.is_active||document.querySelector('dialog[open]'))return;
 const user=profile.id,ticket=epoch,d=document.createElement('dialog');d.className='ov58-import-dialog';d.setAttribute('aria-labelledby','ov58ImportTitle');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov58ImportTitle">공식몰 사진 연결</h2><p>수동 등록 · 상품명과 색상이 일치하는 옵션에 사진 추가</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div><div class="ov58-import-body"><section><h3>공식몰 상품 주소</h3><p class="ov78-import-note">공식몰 상품의 사진 링크를 기존 샘플에 추가합니다. 재고·가격 자동 연동 기능이 아니며 기존 도식화는 유지됩니다.</p><label>상품 목록 또는 상세 페이지 주소<input data-shop-url value="https://outdoorvoices.co.kr/product/list.html?cate_no=266&amp;page=1"></label><div class="ov58-import-tools"><button type="button" class="editor-secondary" data-fetch>사진 목록 가져오기</button><a data-shop-open href="https://outdoorvoices.co.kr/product/list.html?cate_no=266&amp;page=1" target="_blank" rel="noopener noreferrer">입력 주소 열기 ↗</a></div><details class="ov78-import-fallback" data-import-fallback><summary>직접 가져오기가 안 될 때 · 파일로 등록</summary><div class="ov78-fallback-content"><p>공식몰 상품 목록 또는 상세 페이지를 연 뒤 Ctrl+S로 HTML을 저장하고 선택하세요. 여러 HTML 파일 또는 이미지 목록 JSON을 함께 등록할 수 있습니다.</p><label class="ov58-file-input">HTML / 이미지 목록 JSON <input type="file" multiple accept=".html,.htm,.json" data-import-file></label></div></details></section><section><div class="ov58-import-title"><h3>매칭 미리보기</h3><button type="button" class="editor-secondary" data-preview disabled>샘플 매칭 확인</button></div><p data-import-summary>사진 목록을 가져온 뒤 샘플 매칭을 확인하세요.</p><div class="ov58-import-results" data-import-results></div></section></div><div class="ov-detail-footer"><p data-import-status role="status"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>닫기</button><button type="button" class="primary" data-apply disabled>이미지 연결하기</button></div></div>`;
 document.body.append(d);d.showModal();const get=s=>d.querySelector(s),current=()=>d.isConnected&&ticket===epoch&&profile?.id===user&&profile.is_active&&admin();
 const status=get('[data-import-status]'),summary=get('[data-import-summary]'),results=get('[data-import-results]'),preview=get('[data-preview]'),apply=get('[data-apply]');let catalog=[],planned=null,busy=false;
 const say=(v,error=false)=>{status.textContent=v;status.classList.toggle('is-error',error)};
 const shopUrl=get('[data-shop-url]'),shopOpen=get('[data-shop-open]');
 function syncShopOpen(){const url=ov58ShopListUrl(shopUrl.value);if(url){shopOpen.href=url;shopOpen.removeAttribute('aria-disabled')}else{shopOpen.removeAttribute('href');shopOpen.setAttribute('aria-disabled','true')}}
 shopUrl.oninput=syncShopOpen;syncShopOpen();
 function controls(flag){busy=flag;for(const el of d.querySelectorAll('button,input'))el.disabled=flag;if(!flag){preview.disabled=!catalog.length;apply.disabled=!planned?.plan.length}}
 const close=()=>{if(!busy)d.remove()};get('.ov-detail-x').onclick=get('[data-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function accept(items){catalog=ov58CollectShopCatalog([...catalog,...items]);planned=null;apply.disabled=true;results.replaceChildren();summary.textContent='공식몰 상품 '+catalog.length+'건 · 샘플 매칭 확인을 눌러주세요.';if(!catalog.length){get('[data-import-fallback]').open=true;say('연결할 사진 정보를 찾지 못했습니다. 공식몰 목록·상세 HTML 또는 이미지 목록 JSON을 선택해주세요.',true)}else if(!items.length){get('[data-import-fallback]').open=true;say('이번 페이지에서 추가할 상품 정보를 찾지 못했습니다. 이전에 가져온 목록을 유지합니다.',true)}else say('공식몰 사진 목록을 가져왔습니다. 샘플 매칭 확인을 눌러주세요.');}
 get('[data-fetch]').onclick=async()=>{if(busy||!current())return;const url=ov58ShopListUrl(get('[data-shop-url]').value);if(!url){say('공식몰 상품 목록 또는 상세 주소를 입력해주세요.',true);return}controls(true);say('공식몰 페이지 조회 중…');try{const response=await fetch(url,{mode:'cors',credentials:'omit',redirect:'follow',signal:AbortSignal.timeout(12000)});if(!response.ok||!ov58ShopListUrl(response.url))throw Error('공식몰 페이지를 확인하지 못했습니다.');const html=await response.text();if(html.length>10_000_000)throw Error('페이지 크기가 너무 큽니다.');if(current())accept(ov58ParseShopHtml(html));}catch(e){if(current()){get('[data-import-fallback]').open=true;say('직접 조회가 차단되었습니다. 공식몰 페이지를 HTML로 저장한 뒤 아래에서 선택해주세요.',true)}}finally{if(current())controls(false)}};
 get('[data-import-file]').onchange=async e=>{if(busy||!current())return;const selected=Array.from(e.target.files);if(!selected.length)return;controls(true);try{const items=[];for(const file of selected){if(file.size>10_000_000)throw Error('파일당 10MB 이하만 가능합니다.');const content=await file.text();if(/\.json$/i.test(file.name)){const parsed=JSON.parse(content),data=Array.isArray(parsed)?parsed:parsed.products;if(!Array.isArray(data))throw Error('이미지 목록 JSON 형식이 올바르지 않습니다.');items.push(...data)}else items.push(...ov58ParseShopHtml(content));}if(current())accept(items);}catch(e){if(current())say(e.message,true)}finally{if(current())controls(false)}};
 preview.onclick=async()=>{if(busy||!current())return;controls(true);planned=null;try{say('샘플 재고와 상품명·색상을 비교하는 중…');const rows=await ov58ReadInventory(current);if(!current())return;planned=ov58ImportPlan(rows,catalog);results.replaceChildren();summary.textContent='공식몰 '+planned.catalog.length+'개 상품 · 신규 이미지 연결 대상 '+planned.plan.length+'개 재고 옵션 · 식별 불명 '+planned.ambiguous.length+'개 · 미매칭 '+planned.unmatched.length+'개 상품';
  for(const item of planned.plan.slice(0,120)){const div=document.createElement('div');div.className='ov58-import-row';const info=document.createElement('div');const t=document.createElement('strong');t.textContent=item.variant.name;const sub=document.createElement('small');sub.textContent=[item.variant.style_code,item.variant.color,item.variant.size].filter(Boolean).join(' · ')+' · '+item.additions.length+'장 추가';info.append(t,sub);div.append(info);const thumb=document.createElement('img');thumb.src=item.additions[0];thumb.alt='공식몰 이미지';thumb.referrerPolicy='no-referrer';thumb.loading='lazy';div.prepend(thumb);results.append(div)}
  if(planned.plan.length>120){const p=document.createElement('p');p.textContent='미리보기는 120건까지 표시하며 실제 연결 대상은 위 전체 건수입니다.';results.append(p)}
  if(planned.ambiguous.length){const p=document.createElement('p');p.textContent='식별 불명 (자동 연결 제외): '+planned.ambiguous.slice(0,12).join(' / ');results.append(p)}
  say('공식몰 사진은 우선 미분류 컷으로 추가됩니다. 종류와 대표 순서는 상품 이미지 관리에서 지정할 수 있습니다.');}catch(e){if(current())say('미리보기 실패: '+e.message,true)}finally{if(current())controls(false)}};
 apply.onclick=async()=>{if(busy||!current()||!planned?.plan.length)return;if(!confirm(planned.plan.length+'개 재고 옵션에 공식몰 사진을 추가할까요? 기존 도식화·제품·모델컷과 사용자 지정 순서는 유지됩니다.'))return;controls(true);imageUploadBusy++;let ok=0,fail=0;const target=planned.plan.slice();planned=null;try{for(const item of target){if(!current())break;say('연결 중 '+(ok+fail+1)+' / '+target.length);try{const gallery=ov58Gallery(item.variant);for(const src of item.additions)gallery.push({id:ov58Id(),kind:'official',source:'shop',src});const {data,error}=await ov58ImageQuery(item.variant,{image_gallery:gallery});if(error||!data)throw Error(error?.message||'동시 변경');if(cart.has(item.variant.id))Object.assign(cart.get(item.variant.id),{image_gallery:gallery});ok++;}catch{fail++;}}if(current()){summary.textContent='연결 완료 '+ok+'개 옵션 / 실패 '+fail+'개 옵션';say(fail?'실패 항목은 미리보기 후 다시 시도해주세요.':'기존 이미지는 보존하고 공식몰 컷을 추가했습니다.');await refresh();}}finally{imageUploadBusy--;if(current())controls(false)}};
}

// V61 — filename-based bulk image registration with content-addressed storage.
const OV61_FILE_LIMIT=200;
function ov61Filename(name){
 const clean=ov58Norm(String(name??'').replace(/\.(?:jpe?g|png|webp)$/i,''));
 if(!/\.(?:jpe?g|png|webp)$/i.test(String(name??'')))return null;
 // Style code OVC + two year digits + six style characters. Color is explicit, not inferred from product name or size.
 const m=clean.match(/^(OVC\d{2}[A-Z0-9]{6})[ _-]*([A-Z0-9]{1,12})(?:[ _-]+(MODEL|PRODUCT))?(?:[ _-]+(\d{1,4}))?$/);
 if(!m)return null;
 return {style:m[1],color:m[2],kind:m[3]?.toLowerCase()||null,sequence:m[4]===undefined?0:Number(m[4])};
}
function ov61Key(style,color){return JSON.stringify([ov58Norm(style),ov58Norm(color)]);}
function ov61Index(rows){
 const index=new Map();
 for(const r of rows){
  if(r?.item_type!=='sample'||!r.id||!ov58Text(r.style_code)||!ov58Text(r.color_code))continue;
  const key=ov61Key(r.style_code,r.color_code);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(r);
 }
 return index;
}
async function ov61Digest(file){
 const buf=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
 return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
}
function ov61Path(hash,type){
 if(!/^[a-f0-9]{64}$/.test(hash)||!Object.hasOwn(OV58_FILE_TYPES,type))throw Error('이미지 파일 식별 정보 오류');
 return 'ov61-'+hash+'.'+OV58_FILE_TYPES[type];
}
function ov61PlanVariant(target,items,kind,makeId=ov58Id){
 const gallery=ov58Gallery(target);
 if(target.image_gallery!=null&&(!Array.isArray(target.image_gallery)||gallery.length!==target.image_gallery.length))return {reason:'기존 이미지 정보 확인 필요'};
 const existing=new Map(gallery.map(e=>[ov59ImageKey(e),e])),ids=new Set(gallery.map(e=>e.id)),additions=[],conflicts=[];
 for(const item of items){
  const key=ov59ImageKey({source:'upload',src:item.path}),old=existing.get(key);
  if(old){if(old.kind!==kind)conflicts.push(item.name);continue;}
  existing.set(key,{kind});
  let id='bulk_'+item.hash;while(ids.has(id))id=makeId();ids.add(id);
  additions.push({item,entry:{id,kind,source:'upload',src:item.path,file_name:item.name,sha256:item.hash}});
 }
 if(gallery.length+additions.length>OV58_MAX_IMAGES)return {reason:'이미지 30장 한도 초과'};
 return {additions,conflicts,payload:{image_gallery:[...gallery,...additions.map(a=>a.entry)]}};
}
function ov61BuildPlan(rows,records,kind){
 if(!['model','product'].includes(kind))throw Error('이미지 종류를 선택해주세요.');
 const index=ov61Index(rows),groups=new Map(),issues=[],variants=[];
 let duplicate=0,unchanged=0,conflicts=0,blocked=0;
 for(const record of records){
  const parsed=record.parsed||ov61Filename(record.name);
  if(record.error){issues.push({name:record.name,reason:record.error});continue;}
  if(!parsed||!record.hash||!record.path){issues.push({name:record.name,reason:'파일명 또는 파일 형식 확인 필요'});continue;}
  if(parsed.kind&&parsed.kind!==kind){issues.push({name:record.name,reason:'파일명의 이미지 종류가 선택한 종류와 다릅니다.'});continue;}
  const key=ov61Key(parsed.style,parsed.color),matches=index.get(key)||[];
  if(!matches.length){issues.push({name:record.name,reason:'일치하는 품번·색상코드 없음'});continue;}
  // Normalization is only for lookup; do not combine inconsistent stored style codes.
  if(new Set(matches.map(r=>String(r.style_code))).size!==1){issues.push({name:record.name,reason:'품번 표기 불일치 · 자동 연결 보류'});continue;}
  if(!groups.has(key))groups.set(key,{key,style:parsed.style,color:parsed.color,targets:matches,items:[],paths:new Set(),planned:0,skipped:0,same:0,conflicts:0});
  const group=groups.get(key);
  if(group.paths.has(record.path)){duplicate++;continue;}
  group.paths.add(record.path);group.items.push({...record,parsed});
 }
 for(const group of groups.values()){
  group.items.sort((a,b)=>a.parsed.sequence-b.parsed.sequence||a.name.localeCompare(b.name,'ko',{numeric:true}));
  for(const target of group.targets){
   const p=ov61PlanVariant(target,group.items,kind);
   if(p.reason){blocked++;group.skipped++;issues.push({name:[target.style_code,target.color_code,target.size||'사이즈 미등록'].join(' · '),reason:p.reason});continue;}
   conflicts+=p.conflicts.length;group.conflicts+=p.conflicts.length;
   if(!p.additions.length){unchanged++;group.same++;continue;}
   group.planned++;variants.push({target,...p});
  }
 }
 const uploadFiles=new Map();
 for(const variant of variants)for(const a of variant.additions)if(!uploadFiles.has(a.item.path))uploadFiles.set(a.item.path,a.item);
 return {groups:[...groups.values()],variants,uploadFiles,issues,duplicate,unchanged,conflicts,blocked};
}
async function ov61Upload(item){
 const bucket=db.storage.from('product-images');
 const {error}=await bucket.upload(item.path,item.file,{contentType:item.file.type,upsert:false});
 if(!error)return 'uploaded';
 // A repeat or concurrent upload may have created the same content-addressed object.
 const code=String(error.statusCode??error.status??''),msg=String(error.message||'');
 if(code==='409'||/already exists|duplicate/i.test(msg)){
  const check=await bucket.createSignedUrl(item.path,60);
  if(!check.error&&check.data?.signedUrl)return 'reused';
 }
 throw error;
}
async function ov61OpenBulkPhoto(refresh){
 if(!profile?.is_active||!admin()||document.querySelector('dialog[open]'))return;
 const ticket=epoch,user=profile.id,d=document.createElement('dialog');d.className='ov61-bulk-dialog';d.setAttribute('aria-labelledby','ov61Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov61Title">제품컷·모델컷 일괄 등록</h2><p>품번과 색상코드가 정확히 일치하는 모든 사이즈에 연결</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov61-body">
  <section class="ov61-panel"><h3>파일 선택</h3><div class="ov61-type"><label><input type="radio" name="ov61-kind" value="product" checked> 제품컷</label><label><input type="radio" name="ov61-kind" value="model"> 모델컷</label></div>
   <p class="ov61-hint">파일명에 품번과 색상코드를 넣어주세요. 숫자는 이미지 순서입니다. 예: <b>OVC47ALS101_BLK_01.jpg</b>, <b>OVC47ALS101_BLK_02.jpg</b></p>
   <label class="ov61-drop" data-drop><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-files><span>이미지 파일 선택 또는 드래그 앤 드롭</span><small>JPG · PNG · WEBP / 장당 5MB / 최대 200장</small></label>
   <div class="ov61-selected"><span data-selected>선택된 파일 없음</span><button type="button" class="editor-secondary" data-preview disabled>매칭 미리보기</button></div>
  </section>
  <section class="ov61-panel"><div class="ov61-section-head"><h3>매칭 미리보기</h3><span data-summary>파일을 선택한 뒤 미리보기를 실행하세요.</span></div>
   <div data-preview-table class="ov61-preview-table"></div><div data-issues class="ov61-issues"></div>
  </section>
 </div>
 <div class="ov-detail-footer"><p data-status role="status" aria-live="polite"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>닫기</button><button type="button" class="primary" data-apply disabled>이미지 일괄 등록</button></div></div>`;
 document.body.append(d);d.showModal();const el=s=>d.querySelector(s),current=()=>d.isConnected&&epoch===ticket&&profile?.id===user&&profile.is_active===true&&admin();
 const input=el('[data-files]'),drop=el('[data-drop]'),preview=el('[data-preview]'),apply=el('[data-apply]'),summary=el('[data-summary]'),result=el('[data-preview-table]'),issues=el('[data-issues]'),status=el('[data-status]');
 const selected=el('[data-selected]');let files=[],planned=null,busy=false;
 const kind=()=>d.querySelector('input[name="ov61-kind"]:checked')?.value||'product';
 function say(msg,error=false){status.textContent=msg;status.classList.toggle('is-error',error);}
 function controls(flag){
  busy=flag;for(const c of d.querySelectorAll('button,input'))c.disabled=flag;
  if(!flag){preview.disabled=!files.length;apply.disabled=!planned||!planned.variants.length;}
 }
 function close(){if(!busy)d.remove();}
 el('[data-close]').onclick=el('.ov-detail-x').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function invalidate(){planned=null;apply.disabled=true;result.replaceChildren();issues.replaceChildren();summary.textContent=files.length?'매칭 미리보기를 실행하세요.':'선택된 파일 없음';}
 function choose(list){
  if(busy||!current())return;
  files=Array.from(list);input.value='';invalidate();
  if(files.length>OV61_FILE_LIMIT){files=[];selected.textContent='선택된 파일 없음';preview.disabled=true;say('한 번에 최대 '+OV61_FILE_LIMIT+'장까지 선택해주세요.',true);return;}
  selected.textContent=files.length?files.length.toLocaleString('ko-KR')+'장 선택됨':'선택된 파일 없음';
  preview.disabled=!files.length;say('');
 }
 input.onchange=()=>choose(input.files);
 drop.ondragover=e=>{e.preventDefault();if(!busy)drop.classList.add('is-drop')};drop.ondragleave=()=>drop.classList.remove('is-drop');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('is-drop');choose(e.dataTransfer.files)};
 for(const radio of d.querySelectorAll('input[name="ov61-kind"]'))radio.onchange=()=>{invalidate();say('')};
 function showPlan(plan){
  result.replaceChildren();issues.replaceChildren();
  summary.textContent=plan.groups.length+'개 품번·색상 · '+plan.variants.length+'개 옵션 연결 예정 · '+plan.unchanged+'개 변경 없음 · '+plan.blocked+'개 옵션 보류';
  if(plan.duplicate||plan.conflicts){
   const p=document.createElement('p');p.className='ov61-note';p.textContent='선택 파일 중복 '+plan.duplicate+'장 · 기존 이미지 종류 유지 '+plan.conflicts+'건 (이미 등록된 이미지의 종류는 자동 변경하지 않습니다.)';result.append(p);
  }
  if(plan.groups.length){
   const table=document.createElement('table');table.className='ov61-table';table.innerHTML='<thead><tr><th>품번 · 색상코드</th><th>파일</th><th>대상 사이즈</th><th>연결 예정</th></tr></thead><tbody></tbody>';
   const body=table.querySelector('tbody');
   for(const g of plan.groups){
    const tr=document.createElement('tr'),names=ov60Distinct(g.targets.map(r=>r.size)).join(', ')||'사이즈 미등록';
    tr.innerHTML='<td><strong>'+esc(g.style+' · '+g.color)+'</strong><small>'+esc(g.targets[0]?.name||'')+'</small></td><td><strong>'+g.items.length+'장</strong><small>'+esc(g.items.slice(0,3).map(r=>r.name).join(', '))+(g.items.length>3?' 외 '+(g.items.length-3)+'장':'')+'</small></td><td>'+esc(names)+'<small>'+g.targets.length+'개 옵션 · 재고 0 포함</small></td><td><strong>'+g.planned+'개</strong><small>변경 없음 '+g.same+' · 보류 '+g.skipped+'</small></td>';
    body.append(tr);
   }
   result.append(table);
  }
  if(plan.issues.length){
   const details=document.createElement('details');details.open=true;const heading=document.createElement('summary');heading.textContent='보류 내역 '+plan.issues.length+'건';details.append(heading);
   const list=document.createElement('ul');for(const r of plan.issues.slice(0,200)){const item=document.createElement('li');item.textContent=r.name+' — '+r.reason;list.append(item);}if(plan.issues.length>200){const more=document.createElement('li');more.textContent='외 '+(plan.issues.length-200)+'건';list.append(more);}details.append(list);issues.append(details);
  }
 }
 preview.onclick=async()=>{
  if(!current()||busy||!files.length)return;const selectedKind=kind(),records=[];controls(true);planned=null;result.replaceChildren();issues.replaceChildren();summary.textContent='파일 및 상품 매칭 확인 중…';
  try{
   for(const [i,file] of files.entries()){
    if(!current())return;say('파일 확인 '+(i+1)+' / '+files.length);
    const parsed=ov61Filename(file.name);
    if(!ov58FileOK(file)){records.push({name:file.name,error:'지원 형식이 아니거나 5MB 초과'});continue;}
    if(!parsed){records.push({name:file.name,error:'파일명 형식 불일치'});continue;}
    if(parsed.kind&&parsed.kind!==selectedKind){records.push({name:file.name,error:'파일명의 이미지 종류가 선택한 종류와 다릅니다.'});continue;}
    try{const hash=await ov61Digest(file);records.push({file,name:file.name,parsed,hash,path:ov61Path(hash,file.type)});}
    catch(e){records.push({name:file.name,error:'파일 식별 실패: '+(e.message||String(e))});}
   }
   if(!current())return;
   say('전체 샘플 옵션과 정확히 매칭하는 중…');const rows=await ov58ReadInventory(current);if(!current()||!rows)return;
   planned=ov61BuildPlan(rows,records,selectedKind);planned.kind=selectedKind;showPlan(planned);
   say('미리보기 완료 · 실제 저장은 이미지 일괄 등록을 누른 뒤 진행됩니다.');
  }catch(e){if(current()){summary.textContent='미리보기 실패';say('미리보기 실패: '+(e.message||String(e)),true);}}
  finally{if(current())controls(false);}
 };
 apply.onclick=async()=>{
  if(!current()||busy||!planned?.variants.length)return;
  const plan=planned;
  if(!confirm(OV58_KIND[plan.kind]+' '+plan.uploadFiles.size+'장 / '+plan.variants.length+'개 옵션의 이미지 연결을 진행할까요? 기존 사진과 도식화는 그대로 유지됩니다.'))return;
  controls(true);imageUploadBusy++;planned=null;let uploaded=0,reused=0,success=0,failed=0;const uploads=new Map(),errors=[];
  try{
   // Every file hash is uploaded at most once, even when used by many sizes or colours.
   let n=0;for(const item of plan.uploadFiles.values()){
    if(!current())break;say('이미지 저장 '+(++n)+' / '+plan.uploadFiles.size);
    try{const outcome=await ov61Upload(item);uploads.set(item.path,true);outcome==='reused'?reused++:uploaded++;}
    catch(e){uploads.set(item.path,false);errors.push(item.name+' · 저장 실패: '+(e.message||String(e)));}
   }
   for(const item of plan.variants){
    if(!current())break;say('옵션 연결 '+(success+failed+1)+' / '+plan.variants.length);
    const key=[item.target.style_code,item.target.color_code,item.target.size||'미등록'].join(' · ');
    if(item.additions.some(a=>uploads.get(a.item.path)!==true)){failed++;errors.push(key+' · 관련 이미지 저장 실패');continue;}
    try{
     const {data,error}=await ov58ImageQuery(item.target,item.payload);
     if(error||!data)throw Error(error?.message||'다른 관리자 수정으로 보류');
     if(cart.has(item.target.id))Object.assign(cart.get(item.target.id),item.payload);
     success++;
    }catch(e){failed++;errors.push(key+' · '+(e.message||String(e)));}
   }
   if(current()){
    summary.textContent='연결 완료 '+success+'개 옵션 · 실패 '+failed+'개 옵션 · 신규 파일 '+uploaded+'장 · 기존 파일 재사용 '+reused+'장';
    if(errors.length){const details=document.createElement('details');details.open=true;const title=document.createElement('summary');title.textContent='처리 중 보류 '+errors.length+'건';details.append(title);const list=document.createElement('ul');for(const message of errors.slice(0,200)){const item=document.createElement('li');item.textContent=message;list.append(item);}details.append(list);issues.prepend(details);}
    say(failed?'저장 실패·동시 수정 항목은 다시 미리보기 후 등록할 수 있습니다.':'기존 이미지를 유지하며 일괄 연결했습니다.',failed>0);
    await refresh();
   }
  }catch(e){if(current())say('처리 중 오류: '+(e.message||String(e))+' · 저장된 항목은 유지됩니다. 다시 미리보기해주세요.',true);}
  finally{imageUploadBusy--;if(current())controls(false);}
 };
}

function openBulkImages(refresh){
 if(!admin())return;
 const d=document.createElement('dialog');d.id='bulkImages';d.style.width='min(680px,90vw)';d.innerHTML=`<h2>도식화 이미지 일괄 등록</h2><p>파일명과 상품코드가 일치하는 모든 색상·사이즈에 적용합니다.</p><div class="drop" style="border:2px dashed #2854d7;padding:28px;text-align:center;border-radius:8px">여기에 이미지 여러 장을 드래그하세요<br><input type="file" multiple accept="image/jpeg,image/png,image/webp"></div><label><input type="checkbox" id="bulkReplace"> 기존 이미지도 교체</label><p role="status" id="bulkStatus"></p><pre style="white-space:pre-wrap;max-height:240px;overflow:auto" id="bulkResults"></pre><div class="toolbar"><button id="bulkClose">닫기</button><button class="primary" id="bulkRun" disabled>일괄 등록</button></div>`;
 document.body.append(d);d.showModal();let files=[],busy=false;const drop=d.querySelector('.drop'),input=d.querySelector('input[type=file]'),status=d.querySelector('#bulkStatus'),results=d.querySelector('#bulkResults'),run=d.querySelector('#bulkRun'),close=d.querySelector('#bulkClose'),replace=d.querySelector('#bulkReplace');
 const key=x=>String(x||'').trim().toUpperCase();const code=f=>key(f.name.replace(/\.[^.]+$/,''));const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 function pick(list){if(busy)return;files=Array.from(list);status.textContent=files.length+'개 파일 선택됨';results.textContent=files.map(f=>f.name).join('\n');run.disabled=!files.length;}
 input.onchange=()=>pick(input.files);drop.ondragover=e=>{e.preventDefault();drop.style.background='#dbeafe'};drop.ondragleave=()=>drop.style.background='';drop.ondrop=e=>{e.preventDefault();drop.style.background='';pick(e.dataTransfer.files)};close.onclick=()=>{if(!busy)d.remove()};d.oncancel=e=>{e.preventDefault();if(!busy)d.remove()};
 run.onclick=async()=>{if(busy||!admin())return;busy=true;imageUploadBusy++;run.disabled=close.disabled=input.disabled=replace.disabled=true;results.textContent='';const log=x=>{results.textContent+=x+'\n'};let ok=0,fail=0,skip=0;try{
 const all=[];for(let p=0;;p++){const {data,error}=await db.from('inventory').select('id,style_code,image_url').eq('item_type','sample').is('deleted_at',null).order('id').range(p*200,p*200+199);if(error)throw error;all.push(...data);if(data.length<200)break;}
 const counts=new Map();for(const f of files)counts.set(code(f),(counts.get(code(f))||0)+1);
 for(const [i,f] of files.entries()){status.textContent=`처리 중 ${i+1}/${files.length}`;if(!ext[f.type]||!f.size||f.size>5242880||!code(f)||counts.get(code(f))>1){skip++;log('건너뜀 (형식/크기/중복 파일명): '+f.name);continue}const matches=all.filter(r=>key(r.style_code)===code(f));const targets=matches.filter(r=>replace.checked||!r.image_url);if(!targets.length){skip++;log((matches.length?'기존 이미지 유지: ':'상품코드 미일치: ')+f.name);continue}try{const path=crypto.randomUUID()+'.'+ext[f.type];const {error}=await db.storage.from('product-images').upload(path,f,{contentType:f.type});if(error)throw error;let q=db.from('inventory').update({image_url:path}).in('id',targets.map(r=>r.id)).is('deleted_at',null).eq('item_type','sample');if(!replace.checked)q=q.is('image_url',null);const {data,error:err}=await q.select('id');if(err)throw err;ok+=data.length;log(f.name+' → '+data.length+'개 재고 적용');if(data.length!==targets.length)log('일부 항목 변경 또는 권한 제한으로 제외됨');}catch(e){fail++;log('실패: '+f.name+' — '+e.message)}}
 }catch(e){log('조회 오류: '+e.message)}finally{busy=false;imageUploadBusy--;close.disabled=input.disabled=replace.disabled=false;run.disabled=!files.length;status.textContent=`등록 ${ok}개 재고 / 건너뜀 ${skip}개 파일 / 실패 ${fail}개 파일`;try{await refresh()}catch{}}};
}
// V51: official OV 품번체계 only (복종코드 at positions 7–8).
const OV_STYLE_TYPES=Object.freeze({"AN":["아우터","아노락"],"CT":["아우터","코트"],"DV":["아우터","다운베스트"],"DW":["아우터","다운점퍼"],"FL":["아우터","플리스"],"HZ":["아우터","후드집업"],"JK":["아우터","자켓"],"JP":["아우터","점퍼"],"OT":["아우터","아우터"],"PK":["아우터","패딩"],"ZP":["아우터","집업자켓"],"BL":["상의","블라우스"],"CD":["상의","가디건"],"HD":["상의","후디"],"KN":["상의","니트/스웨터"],"KT":["상의","카라티"],"LS":["상의","롱슬리브티셔츠"],"MT":["상의","맨투맨/스웻"],"NT":["상의","니트/스웨터"],"SH":["상의","셔츠"],"SV":["상의","민소매/슬리브리스"],"SW":["상의","스웻셔츠/맨투맨"],"TS":["상의","티셔츠"],"VT":["상의","베스트"],"CO":["하의","코튼팬츠"],"DL":["하의","오버롤(바지/스커트)"],"DP":["하의","데님팬츠"],"DR":["하의","원피스/드레스"],"DS":["하의","데님스커트"],"FP":["하의","반바지"],"HP":["하의","하프팬츠/반바지"],"PT":["하의","팬츠/레깅스"],"SK":["하의","스커트"],"SL":["하의","슬랙스"],"SP":["하의","스웻팬츠"],"HG":["잡화","헤드기어/모자/비니"],"BN":["잡화","비니"],"BC":["잡화","버킷햇"],"CP":["잡화","모자"],"BG":["잡화","가방"],"TT":["잡화","토트백"],"EB":["잡화","에코백"],"BP":["잡화","백팩"],"WL":["잡화","지갑"],"AC":["잡화","악세서리"],"SO":["잡화","양말"],"GV":["잡화","글로브"],"SC":["잡화","목도리/스카프"],"JW":["잡화","쥬얼리"],"OP":["잡화","수영복"]});
function ovStyleType(styleCode){
 const m=String(styleCode??'').trim().toUpperCase().match(/^OVC[0-9]{2}[A-Z]([A-Z]{2})[0-9]{3}$/);
 const code=m?.[1];if(!code||!Object.hasOwn(OV_STYLE_TYPES,code))return null;
 const [category,label]=OV_STYLE_TYPES[code];return {code,category,label};
}
function ovStyleOptions(category){
 const head='<option value="">전체 복종</option>';
 if(category==='__empty')return head;
 const groups=category?[category]:['아우터','상의','하의','잡화'];
 return head+groups.map(group=>{
   const entries=Object.entries(OV_STYLE_TYPES).filter(([,v])=>v[0]===group);
   return entries.length?'<optgroup label="'+esc(group)+'">'+entries.map(([code,v])=>'<option value="'+code+'">'+esc(v[1])+' ('+code+')</option>').join('')+'</optgroup>':'';
 }).join('');
}
function ovCategoryCell(row,type){
 const subtype=type==='sample'?ovStyleType(row.style_code):null;
 const category=String(row.category??'').trim()||(type==='sample'?'미분류':'');
 return '<td>'+esc(category)+(subtype?'<small class="inventory-subtype" title="'+esc(subtype.category+' · '+subtype.label+' ('+subtype.code+')')+'">'+esc(subtype.label)+' ('+subtype.code+')</small>':'')+'</td>';
}
// V52: one query definition for the inventory list and filtered Excel export.
const OV_INVENTORY_SORTS=Object.freeze({
 name_asc:['name',true],name_desc:['name',false],
 code_asc:['style_code',true],code_desc:['style_code',false],
 qty_desc:['quantity',false],qty_asc:['quantity',true]
});
// V68 — inspect storage locations and filter exact location values without editing inventory.
function ov68LocationFilter(query,location){
 if(location?.kind==='missing')return query.or('location.is.null,location.eq.');
 if(location?.kind==='exact'&&typeof location.value==='string')return query.eq('location',location.value);
 return query;
}
function ov68LocationLabel(location){
 if(!location)return '전체 보관 위치';
 if(location.kind==='missing')return '보관 위치 미등록';
 const value=String(location.value??'');
 if(!value.trim())return '공백만 등록 ('+value.length+'자)';
 return value.trim()===value?value:value.trim()+' (앞뒤 공백 포함)';
}
function ov68SameLocation(a,b){return !a&&!b||!!a&&!!b&&a.kind===b.kind&&a.value===b.value;}
function ov68AggregateLocations(rows){
 const groups=new Map(),total={filter:null,options:0,stocked:0,quantity:0};
 const missing={filter:{kind:'missing'},options:0,stocked:0,quantity:0};
 groups.set(null,missing);
 for(const row of rows){
  const value=row.location===null||row.location===undefined||row.location===''?null:String(row.location);
  if(!groups.has(value))groups.set(value,{filter:{kind:'exact',value},options:0,stocked:0,quantity:0});
  const group=groups.get(value),qty=Number(row.quantity??0);
  if(!Number.isSafeInteger(qty)||qty<0)throw Error('잘못된 재고 수량이 있습니다. 재고 정보를 확인해주세요.');
  for(const record of [group,total]){record.options++;record.stocked+=qty>0?1:0;record.quantity+=qty;}
 }
 const sorted=[...groups.values()].filter(g=>g!==missing).sort((a,b)=>ov68LocationLabel(a.filter).localeCompare(ov68LocationLabel(b.filter),'ko',{numeric:true})||a.filter.value.localeCompare(b.filter.value,'ko'));
 return {total,groups:[missing,...sorted]};
}
async function ov68ReadLocations(type,current,progress){
 const all=[],seen=new Set();let expected=null;
 while(current()){
  const offset=all.length;
  const {data,error,count}=await db.from('inventory').select('id,location,quantity',{count:'exact'}).eq('item_type',type).is('deleted_at',null).order('id',{ascending:true}).range(offset,offset+499);
  if(!current())return null;
  if(error)throw Error(error.message||'보관 위치 조회 실패');
  if(!Array.isArray(data)||!Number.isInteger(count)||count<0)throw Error('재고 조회 응답 오류');
  if(expected===null)expected=count;
  if(expected>20000)throw Error('재고 옵션이 20,000개를 초과합니다.');
  if(count!==expected||offset+data.length>expected||(!data.length&&offset<expected))throw Error('조회 중 재고 목록이 변경되었습니다. 다시 조회해주세요.');
  for(const row of data){if(row.id==null||seen.has(row.id))throw Error('조회 중 재고 목록이 변경되었습니다. 다시 조회해주세요.');seen.add(row.id);all.push(row);}
  progress(all.length,expected);
  if(all.length===expected)return ov68AggregateLocations(all);
 }
 return null;
}
function ov68SearchMatch(group,term){
 const norm=value=>String(value??'').normalize('NFKC').toLocaleLowerCase('ko-KR').trim();
 const words=norm(term).split(/\s+/).filter(Boolean);
 const hay=norm(ov68LocationLabel(group.filter)+' '+(group.filter?.value??''));
 return words.every(word=>hay.includes(word));
}
async function ov68OpenLocations(type,ticket,selected,apply,readFilters){
 if(!profile?.is_active||ticket!==epoch||document.querySelector('dialog[open]'))return;
 const d=document.createElement('dialog'),user=profile.id;
 d.className='ov68-location-dialog';d.setAttribute('aria-labelledby','ov68Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov68Title">보관 위치별 재고</h2><p>${type==='sample'?'샘플':'소품'} 전체 · 보유 수량 0인 옵션 포함</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov68-body"><div class="ov68-summary"><div><span>전체 옵션</span><strong data-location-options>—</strong></div><div><span>총 보유 수량</span><strong data-location-quantity>—</strong></div><div><span>위치 미등록 옵션</span><strong data-location-missing>—</strong></div></div>
 <div class="ov68-toolbar"><input type="search" data-location-search placeholder="보관 위치 검색" aria-label="보관 위치 검색" autocomplete="off"><button type="button" class="editor-secondary" data-location-reload>새로고침</button><button type="button" class="editor-secondary" data-location-all>전체 위치 보기</button></div>
 <p class="ov68-status" data-location-status role="status" aria-live="polite">보관 위치 조회 중…</p><div class="ov68-table-wrap"><table class="ov68-table"><thead><tr><th scope="col">보관 위치</th><th scope="col">전체 옵션</th><th scope="col">보유 옵션</th><th scope="col">총 보유</th><th scope="col">조회</th></tr></thead><tbody data-location-list></tbody></table><p data-location-empty hidden>일치하는 보관 위치가 없습니다.</p></div>
 <p class="ov68-hint">위치를 선택하면 기존 시즌·카테고리·재고 필터를 유지한 채 해당 위치의 상품 목록으로 돌아갑니다.</p></div>
 <div class="ov-detail-footer"><p data-location-current></p><div class="ov-detail-actions">${bulkManager()&&typeof readFilters==='function'?'<button type="button" class="primary" data-ov75-report>위치별 재고 명세</button>':''}<button class="editor-secondary" type="button" data-location-close>닫기</button></div></div>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),list=q('[data-location-list]'),search=q('[data-location-search]'),reload=q('[data-location-reload]'),status=q('[data-location-status]'),empty=q('[data-location-empty]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true;
 let data=null,busy=false;
 q('[data-location-current]').textContent='현재 필터: '+ov68LocationLabel(selected);
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function close(){d.close();d.remove();}
 function choose(filter){if(!alive())return;close();apply(filter);}
 q('.ov-detail-x').onclick=q('[data-location-close]').onclick=close;
 d.oncancel=e=>{e.preventDefault();close()};q('[data-location-all]').onclick=()=>choose(null);
 const report=q('[data-ov75-report]');if(report)report.onclick=()=>{if(!alive()||!bulkManager())return;const filters=readFilters();close();void ov75OpenReport(type,ticket,filters);};
 function render(){
  if(!alive()||!data)return;
  const groups=data.groups.filter(g=>ov68SearchMatch(g,search.value));list.replaceChildren();empty.hidden=groups.length>0;
  for(const group of groups){
   const tr=document.createElement('tr'),active=ov68SameLocation(group.filter,selected);
   tr.className=active?'is-current':'';
   tr.innerHTML=`<td><strong>${esc(ov68LocationLabel(group.filter))}</strong></td><td>${group.options.toLocaleString('ko-KR')}</td><td>${group.stocked.toLocaleString('ko-KR')}</td><td><strong>${group.quantity.toLocaleString('ko-KR')}</strong></td><td><button type="button" class="ov68-choose" aria-pressed="${active}">${active?'선택됨':'상품 보기'}</button></td>`;
   const button=tr.querySelector('button');button.setAttribute('aria-label',ov68LocationLabel(group.filter)+' 상품 보기');button.onclick=()=>choose(group.filter);
   list.append(tr);
  }
  say(groups.length.toLocaleString('ko-KR')+'개 위치 구분 · 전체 '+data.total.options.toLocaleString('ko-KR')+'개 옵션');
 }
 async function load(){
  if(!alive()||busy)return;
  busy=true;data=null;reload.disabled=true;list.replaceChildren();empty.hidden=true;
  for(const selector of ['[data-location-options]','[data-location-quantity]','[data-location-missing]'])q(selector).textContent='—';
  say('보관 위치 조회 중…');
  try{
   data=await ov68ReadLocations(type,alive,(done,count)=>{if(alive())say('재고 조회 '+done.toLocaleString('ko-KR')+' / '+count.toLocaleString('ko-KR')+'개 옵션');});
   if(!alive()||data===null)return;
   q('[data-location-options]').textContent=data.total.options.toLocaleString('ko-KR');
   q('[data-location-quantity]').textContent=data.total.quantity.toLocaleString('ko-KR');
   q('[data-location-missing]').textContent=data.groups[0].options.toLocaleString('ko-KR');
   render();
  }catch(e){if(alive())say('보관 위치 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive())reload.disabled=false;}
 }
 search.oninput=render;reload.onclick=()=>void load();await load();
}

function ovInventoryQuery(type,filters,columns='*'){
 let q=db.from('inventory').select(columns,{count:'exact'}).eq('item_type',type).is('deleted_at',null);
 const {term,missing,imageMode,season,stock,cat,date,subtype,sort,location}=filters;
 if(term)q=q.or(`name.ilike.%${term}%,style_code.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%,location.ilike.%${term}%`);
 q=ov59ImageFilter(q,missing?'none':imageMode);
 if(/^__year(?:45|46|47|48|99)$/.test(season))q=q.ilike('style_code','OVC'+season.slice(-2)+'%');
 else if(season)q=q.eq('season',season);
 if(cat==='__empty')q=q.or('category.is.null,category.eq.');else if(cat)q=q.eq('category',cat);
 if(Object.hasOwn(OV_STYLE_TYPES,subtype)&&(!cat||OV_STYLE_TYPES[subtype][0]===cat))q=q.ilike('style_code','OVC___'+subtype+'___');
 if(date)q=q.eq('release_date',date);
 q=ov68LocationFilter(q,location);
 if(stock==='yes')q=q.gt('quantity',0);if(stock==='no')q=q.eq('quantity',0);
 const [field,ascending]=Object.hasOwn(OV_INVENTORY_SORTS,sort)?OV_INVENTORY_SORTS[sort]:OV_INVENTORY_SORTS.name_asc;
 return q.order(field,{ascending,nullsFirst:false}).order('id',{ascending:true});
}
async function ovCollectInventory(filters,current,onProgress,type='sample',columnsOverride=null){
 const all=[],seen=new Set();let expected=null;
 const columns=columnsOverride||['id',...bulkColumns.map(([key])=>key)].join(',');
 while(current()){
  const offset=all.length;
  const {data,error,count}=await ovInventoryQuery(type,filters,columns).range(offset,offset+499);
  if(!current())return null;
  if(error)throw Error(error.message||'재고를 조회할 수 없습니다.');
  if(!Array.isArray(data)||!Number.isInteger(count)||count<0)throw Error('상품 조회 결과를 확인할 수 없습니다.');
  if(expected===null)expected=count;
  if(count!==expected||offset+data.length>expected||(!data.length&&offset<expected))throw Error('조회 중 재고 목록이 변경되었습니다. 다시 시도해주세요.');
  if(expected>20000)throw Error('검색 결과가 20,000건을 초과합니다. 필터로 범위를 좁혀주세요.');
  for(const row of data){
   if(row.id==null||seen.has(row.id))throw Error('조회 중 재고 목록이 변경되었습니다. 다시 시도해주세요.');
   seen.add(row.id);all.push(row);
  }
  onProgress(all.length,expected);
  if(all.length===expected)return all;
 }
 return null;
}
// V69 — read-only stocktake worksheet; counts are drafts, never inventory updates.
const OV69_MAX_COUNT=1000000,OV69_PAGE=30;
function ov69Count(value){
 if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))return null;
 const n=Number(value);
 return Number.isSafeInteger(n)&&n>=0&&n<=OV69_MAX_COUNT?n:null;
}
function ov69Baseline(row){
 const value=row.quantity;
 if(value===null||value===undefined||value==='')return null;
 const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n:null;
}
function ov69Result(row,record){
 const baseline=ov69Baseline(row);
 const site=record?.site??null,offsite=record?.offsite??null;
 if(baseline===null)return {state:'unknown',total:null,diff:null};
 if(record&&record.baseline!==baseline)return {state:'changed',total:site!==null&&offsite!==null?site+offsite:null,diff:null};
 if(site===null||offsite===null)return {state:'pending',total:null,diff:null};
 const total=site+offsite,diff=total-baseline;
 return {state:diff===0?'match':'diff',total,diff};
}
const OV69_LABELS={unknown:'시스템 수량 확인',changed:'기준 변경 · 재실사',pending:'미확인',match:'일치',diff:'차이 있음'};
function ov69Key(user,type){return 'ov69-stocktake:'+user+':'+type;}
function ov69ReadDraft(user,type){
 const raw=localStorage.getItem(ov69Key(user,type));
 if(raw===null)return new Map();
 const parsed=JSON.parse(raw),result=new Map();
 if(!Array.isArray(parsed)||parsed.length>20000)throw Error('실사 임시 기록 형식 오류');
 for(const item of parsed){
  if(!Array.isArray(item)||item.length!==2||typeof item[0]!=='string'||!item[0]||result.has(item[0]))throw Error('실사 임시 기록 형식 오류');
  const rec=item[1];
  if(!rec||!(rec.baseline===null||Number.isSafeInteger(rec.baseline)&&rec.baseline>=0)||!(rec.site===null||ov69Count(rec.site)===rec.site)||!(rec.offsite===null||ov69Count(rec.offsite)===rec.offsite)||typeof rec.note!=='string'||rec.note.length>200||typeof rec.updated!=='string')throw Error('실사 임시 기록 형식 오류');
  result.set(item[0],rec);
 }
 return result;
}
function ov69Summary(rows,draft){
 const result={total:rows.length,complete:0,diff:0,pending:0,changed:0};
 for(const row of rows){const state=ov69Result(row,draft.get(String(row.id))).state;if(state==='match'||state==='diff')result.complete++;if(state==='diff')result.diff++;if(state==='pending'||state==='unknown')result.pending++;if(state==='changed')result.changed++;}
 return result;
}
function ov69SearchRow(row,query){
 const normalize=v=>String(v??'').normalize('NFKC').toLocaleLowerCase('ko-KR');
 const words=normalize(query).trim().split(/\s+/).filter(Boolean);
 const hay=normalize([row.name,row.style_code,row.sku,row.barcode,row.color,row.color_code,row.size,row.season,row.location].filter(v=>v!==null&&v!==undefined).join(' '));
 return words.every(w=>hay.includes(w));
}
function ov69WorkbookRows(type,rows,draft){
 const headers=['구분','품번','상품명','시즌','색상','색상코드','사이즈','SKU','바코드','보관 위치','시스템 총 보유 (조회)','기록 시 기준 수량','현장 확인','현장 외 확인','실사 합계','차이 (실사-시스템)','확인 상태','실사 메모','기록 시각'];
 return [headers,...rows.map(row=>{
  const r=draft.get(String(row.id)),result=ov69Result(row,r);
  return [type==='sample'?'샘플':'소품',row.style_code??'',row.name??'',row.season??'',row.color??'',row.color_code??'',row.size??'',String(row.sku??''),String(row.barcode??''),row.location??'',ov69Baseline(row)??'',r?.baseline??'',r?.site??'',r?.offsite??'',result.total??'',result.diff??'',OV69_LABELS[result.state],r?.note??'',r?.updated??''];
 })];
}
// V70 — discrepancy follow-up is a local review record, not a stock adjustment.
const OV70_ACTIONS={recount:'재실사 필요',locate:'보관·대여 확인',adjust:'수량 조정 검토',explained:'차이 사유 확인'};
function ov70Review(row,record){
 const v=record?.review;
 if(ov69Result(row,record).state!=='diff'||!v||!Object.hasOwn(OV70_ACTIONS,v.action)||typeof v.note!=='string'||!v.note.trim()||v.note.length>300||typeof v.updated!=='string'||v.baseline!==record.baseline||v.site!==record.site||v.offsite!==record.offsite)return null;
 return v;
}
function ov70ReviewState(row,record){
 return ov69Result(row,record).state==='diff'?(ov70Review(row,record)?.action||'unreviewed'):'';
}
function ov70MatchesState(row,record,state,review){
 const result=ov69Result(row,record);
 const matches=!state||state===result.state||(state==='complete'&&['match','diff'].includes(result.state))||(state==='pending_all'&&['pending','unknown','changed'].includes(result.state));
 return matches&&(!review||ov70ReviewState(row,record)===review);
}
function ov70ReviewSummary(rows,draft){
 const result={short:0,over:0,unreviewed:0,reviewed:0,recheck:0};
 for(const row of rows){
  const rec=draft.get(String(row.id)),r=ov69Result(row,rec);
  if(r.state==='changed'){result.recheck++;continue;}
  if(r.state!=='diff')continue;
  result[r.diff<0?'short':'over']++;
  result[ov70Review(row,rec)?'reviewed':'unreviewed']++;
 }
 return result;
}
function ov70ExceptionRows(rows,draft){
 return rows.filter(row=>['diff','changed'].includes(ov69Result(row,draft.get(String(row.id))).state));
}
function ov70WorkbookRows(type,rows,draft){
 const values=ov69WorkbookRows(type,rows,draft);
 values[0].push('후속 조치','검토 메모','검토 기록 시각');
 rows.forEach((row,i)=>{
  const rec=draft.get(String(row.id)),review=ov70Review(row,rec),state=ov70ReviewState(row,rec);
  values[i+1].push(review?OV70_ACTIONS[review.action]:state==='unreviewed'?'미검토':'',review?.note??'',review?.updated??'');
 });
 return values;
}

// V71 — barcode/SKU stocktake; scans update only the V69 local draft.
function ov71Code(value){
 const code=String(value??'').trim();
 if(!code||code.length>128||/[\u0000-\u001f\u007f]/.test(code))throw Error('바코드 또는 SKU를 1~128자로 입력해주세요.');
 const normalized=code.normalize('NFKC');
 if(normalized.length>128)throw Error('코드가 너무 깁니다.');
 return {code,normalized,sku:normalized.toUpperCase()};
}
function ov71FindCodes(rows,input){
 const {code,normalized,sku}=ov71Code(input);
 return rows.flatMap(row=>{
  const barcode=String(row.barcode??'').trim(),itemSku=String(row.sku??'').trim();
  const matches=[];
  if(barcode&&(barcode===code||barcode.normalize('NFKC')===normalized))matches.push('바코드');
  if(itemSku&&itemSku.normalize('NFKC').toUpperCase()===sku)matches.push('SKU');
  return matches.length?[{row,matches}]:[];
 });
}
function ov71SiteRecord(row,previous,operation,value,updated=new Date().toISOString()){
 const baseline=ov69Baseline(row);
 if(baseline===null)throw Error('시스템 수량을 먼저 확인해주세요.');
 if(previous&&previous.baseline!==baseline)throw Error('기준 수량이 변경되었습니다. 실사표에서 해당 기록을 초기화하고 재실사해주세요.');
 const current=previous?.site??null;
 let site;
 if(operation==='set')site=ov69Count(value);
 else if(operation==='plus')site=(current??0)+1;
 else if(operation==='minus')site=current===null?null:Math.max(0,current-1);
 else throw Error('지원하지 않는 실사 작업입니다.');
 if(site===null||ov69Count(site)===null)throw Error('현장 수량은 0~1,000,000 사이의 정수로 입력해주세요.');
 if(current===site)return previous;
 const next={baseline,site,offsite:previous?.offsite??null,note:previous?.note??'',updated};
 return next; // A change in counts invalidates the V70 discrepancy review.
}
function ov71SameRecord(a,b){
 return JSON.stringify(a??null)===JSON.stringify(b??null);
}

// V72 — portable local stocktake backups, scoped to the same account and inventory type.
const OV72_SCHEMA='ov-stocktake-draft-v1',OV72_MAX_BYTES=16*1024*1024,OV72_MAX_ROWS=20000;
function ov72Date(value){return typeof value==='string'&&value.length<=64&&Number.isFinite(Date.parse(value));}
function ov72CleanRecord(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||!(x.baseline===null||Number.isSafeInteger(x.baseline)&&x.baseline>=0)||!(x.site===null||ov69Count(x.site)===x.site)||!(x.offsite===null||ov69Count(x.offsite)===x.offsite)||typeof x.note!=='string'||x.note.length>200||!ov72Date(x.updated))throw Error('실사 기록 형식이 올바르지 않습니다.');
 const result={baseline:x.baseline,site:x.site,offsite:x.offsite,note:x.note,updated:x.updated};
 if(x.review!==null&&x.review!==undefined){
  const r=x.review;
  if(!r||typeof r!=='object'||!Object.hasOwn(OV70_ACTIONS,r.action)||typeof r.note!=='string'||!r.note.trim()||r.note.length>300||!ov72Date(r.updated)||r.baseline!==x.baseline||r.site!==x.site||r.offsite!==x.offsite||x.baseline===null||x.site===null||x.offsite===null||x.site+x.offsite===x.baseline)throw Error('검토 기록 형식이 올바르지 않습니다.');
  result.review={action:r.action,note:r.note,updated:r.updated,baseline:r.baseline,site:r.site,offsite:r.offsite};
 }
 return result;
}
function ov72CleanEntries(entries){
 if(!Array.isArray(entries)||entries.length>OV72_MAX_ROWS)throw Error('실사 기록은 최대 20,000개 옵션까지 복원할 수 있습니다.');
 const clean=new Map();
 for(const item of entries){
  if(!Array.isArray(item)||item.length!==2||typeof item[0]!=='string'||!item[0]||item[0].length>128||/[\u0000-\u001f\u007f]/.test(item[0])||clean.has(item[0]))throw Error('상품 식별 정보가 중복되었거나 올바르지 않습니다.');
  clean.set(item[0],ov72CleanRecord(item[1]));
 }
 return clean;
}
function ov72Snapshot(map){
 return JSON.stringify([...ov72CleanEntries([...map])].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0));
}
function ov72BuildBackup(user,type,map,now=new Date().toISOString()){
 if(!user||!['sample','prop'].includes(type)||!ov72Date(now))throw Error('실사 백업 정보를 확인할 수 없습니다.');
 return {schema:OV72_SCHEMA,account_id:String(user),item_type:type,exported_at:now,records:[...ov72CleanEntries([...map])]};
}
function ov72ParseBackup(text,user,type){
 let b;try{b=JSON.parse(text);}catch(e){throw Error('실사 백업 JSON 파일을 확인해주세요.');}
 if(!b||b.schema!==OV72_SCHEMA||!ov72Date(b.exported_at))throw Error('지원하는 실사 백업 파일이 아닙니다.');
 if(b.account_id!==String(user))throw Error('현재 로그인 계정에서 만든 백업만 복원할 수 있습니다.');
 if(b.item_type!==type)throw Error('샘플·소품 구분이 다릅니다. 해당 관리 화면에서 복원해주세요.');
 return {exported:b.exported_at,map:ov72CleanEntries(b.records)};
}
function ov72Merge(current,imported,replace=false){
 const next=new Map(current),stats={added:0,same:0,conflicts:0,replaced:0,kept:0};
 for(const [id,rec] of imported){
  const old=current.get(id);
  if(!current.has(id)){next.set(id,rec);stats.added++;}
  else if(JSON.stringify(ov72CleanRecord(old))===JSON.stringify(ov72CleanRecord(rec)))stats.same++;
  else{stats.conflicts++;if(replace){next.set(id,rec);stats.replaced++;}else stats.kept++;}
 }
 if(next.size>OV72_MAX_ROWS)throw Error('합친 기록이 20,000개 옵션을 초과합니다.');
 return {next,stats};
}
function ov72DownloadBackup(payload,type){
 const blob=new Blob([JSON.stringify(payload)],{type:'application/json'});
 if(blob.size>OV72_MAX_BYTES)throw Error('백업 파일이 16MB를 초과합니다.');
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='OV-'+(type==='sample'?'샘플':'소품')+'-실사기록-'+payload.exported_at.replace(/[^0-9]/g,'').slice(0,14)+'Z.json';
 document.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
}

async function ov69OpenAudit(type,ticket,filters){
 if(!bulkManager()||ticket!==epoch||document.querySelector('dialog[open]'))return;
 const user=profile.id,d=document.createElement('dialog');
 d.className='ov69-audit-dialog';d.setAttribute('aria-labelledby','ov69Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov69Title">재고 실사</h2><p>${type==='sample'?'샘플':'소품'} · 현재 검색·필터 범위 · 보유 수량 0 포함</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov69-body"><div class="ov69-overview" role="group" aria-label="실사 상태 바로가기"><button type="button" data-ov70-filter="" aria-pressed="true"><span>실사 대상</span><strong data-audit-total>—</strong></button><button type="button" data-ov70-filter="complete" aria-pressed="false"><span>확인 완료</span><strong data-audit-complete>—</strong></button><button type="button" data-ov70-filter="diff" aria-pressed="false"><span>차이 있음</span><strong data-audit-diff>—</strong></button><button type="button" data-ov70-filter="pending_all" aria-pressed="false"><span>미확인·재실사</span><strong data-audit-pending>—</strong></button></div>
 <div class="ov70-review-summary"><span>부족 <strong data-ov70-short>—</strong>건</span><span>초과 <strong data-ov70-over>—</strong>건</span><span>미검토 <strong data-ov70-unreviewed>—</strong>건</span><span>검토 기록 <strong data-ov70-reviewed>—</strong>건</span><span>기준 변경 <strong data-ov70-recheck>—</strong>건</span></div>
 <div class="ov69-instruction">총 보유 수량에는 대여 중인 상품도 포함됩니다. 현장과 대여·촬영 등 현장 외에서 확인한 수량을 각각 입력하세요. 해당 수량이 없으면 0을 입력하고, 아직 모르면 비워두세요. 두 수량이 확인돼야 차이를 계산합니다.</div>
 <div class="ov69-toolbar"><input type="search" data-audit-search aria-label="실사 대상 검색" placeholder="상품명 / 품번 / 위치 / 바코드 검색"><select data-audit-state aria-label="실사 상태"><option value="">전체 상태</option><option value="complete">확인 완료</option><option value="pending_all">미확인·재실사 전체</option><option value="pending">미확인</option><option value="diff">차이 있음</option><option value="match">일치</option><option value="changed">기준 변경·재실사</option><option value="unknown">시스템 수량 확인</option></select><select data-ov70-review-filter aria-label="후속 조치"><option value="">전체 후속 조치</option><option value="unreviewed">미검토</option>${Object.entries(OV70_ACTIONS).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select><button type="button" class="ov71-open-scan" data-ov71-open disabled>바코드 실사</button><button type="button" class="editor-secondary" data-ov72-open disabled>실사 백업·복원</button><button type="button" class="editor-secondary" data-audit-apply>필터 갱신</button><button type="button" class="editor-secondary" data-audit-reload>재고 다시 조회</button></div>
 <p data-audit-status class="ov69-status" role="status" aria-live="polite">조회 중…</p>
 <div class="ov69-table-wrap" tabindex="0" role="region" aria-label="실사 상품 목록"><table class="ov69-table"><thead><tr><th scope="col">상품 / 옵션 / 위치</th><th scope="col">시스템<br>총 보유</th><th scope="col">현장 확인</th><th scope="col">현장 외 확인</th><th scope="col">차이 / 상태</th><th scope="col">실사 메모</th><th scope="col">후속 조치</th><th scope="col">관리</th></tr></thead><tbody data-audit-list></tbody></table><p data-audit-empty hidden>해당 상품이 없습니다.</p></div>
 <div class="ov69-pagination"><button type="button" class="editor-secondary" data-audit-prev disabled>이전</button><span data-audit-page>—</span><button type="button" class="editor-secondary" data-audit-next disabled>다음</button></div>
 <p class="ov69-local" data-audit-local role="status">실사 기록은 이 계정의 현재 브라우저에 임시 저장됩니다. 시스템 재고는 변경하지 않습니다. 실사표는 재고 업로드 양식이 아닙니다.</p></div>
 <div class="ov-detail-footer"><p data-audit-export-status role="status" aria-live="polite"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-audit-close>닫기</button><button type="button" class="editor-secondary" data-ov70-export disabled>차이·재실사 엑셀</button><button type="button" class="primary" data-audit-export disabled>전체 실사표 엑셀 다운로드</button></div></div>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),list=q('[data-audit-list]'),search=q('[data-audit-search]'),state=q('[data-audit-state]'),status=q('[data-audit-status]'),exporter=q('[data-audit-export]'),reload=q('[data-audit-reload]'),prev=q('[data-audit-prev]'),next=q('[data-audit-next]');
 const alive=()=>d.isConnected&&d.open&&epoch===ticket&&profile?.id===user&&bulkManager();
 let rows=[],visible=[],draft=new Map(),storageOK=true,dirty=false,ready=false,busy=false,page=0;
 const scope={...filters,stock:''};
 const local=q('[data-audit-local]'),exportStatus=q('[data-audit-export-status]'),reviewFilter=q('[data-ov70-review-filter]'),exceptionExport=q('[data-ov70-export]');
 function localWarning(){local.textContent='이 브라우저에 임시 저장할 수 없습니다. 닫기 전에 엑셀로 저장하세요.';local.classList.toggle('is-error',true);}
 try{draft=ov69ReadDraft(user,type);}catch(e){storageOK=false;localWarning();}
 function saveRecord(row,record){
  const key=String(row.id);
  if(record)draft.set(key,record);else draft.delete(key);
  dirty=true;
  if(!storageOK)return;
  try{
   // Merge a single option into the latest browser draft; don't erase other locations.
   const current=ov69ReadDraft(user,type);
   if(record)current.set(key,record);else current.delete(key);
   if(current.size>20000)throw Error('실사 기록이 너무 많습니다.');
   localStorage.setItem(ov69Key(user,type),JSON.stringify([...current]));
   draft=current;
  }catch(e){storageOK=false;localWarning();}
 }
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function close(){
  if(!alive())return;
  if(!storageOK&&dirty&&!confirm('임시 저장되지 않은 실사 기록이 있습니다. 닫으면 이 기록이 사라집니다. 계속할까요?'))return;
  d.close();d.remove();
 }
 q('.ov-detail-x').onclick=q('[data-audit-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function summary(){
  const s=ov69Summary(rows,draft);
  for(const [selector,value] of [['[data-audit-total]',s.total],['[data-audit-complete]',s.complete],['[data-audit-diff]',s.diff],['[data-audit-pending]',s.pending+s.changed]])q(selector).textContent=ready?value.toLocaleString('ko-KR'):'—';
  const reviewSummary=ov70ReviewSummary(rows,draft);
  for(const key of Object.keys(reviewSummary))q('[data-ov70-'+key+']').textContent=ready?reviewSummary[key].toLocaleString('ko-KR'):'—';
  exporter.disabled=busy||!ready||!rows.length;
  q('[data-ov71-open]').disabled=busy||!ready||!rows.length;
  q('[data-ov72-open]').disabled=busy;
  exceptionExport.disabled=busy||!ready||!ov70ExceptionRows(rows,draft).length;
  for(const key of ['', 'complete','diff','pending_all']){const b=q('[data-ov70-filter="'+key+'"]');b.disabled=busy||!ready;b.setAttribute('aria-pressed',String(state.value===key&&!reviewFilter.value));}

 }
 function paintRow(tr,row){
  const result=ov69Result(row,draft.get(String(row.id)));
  const indicator=tr.querySelector('[data-audit-result]'),diff=tr.querySelector('[data-audit-difference]');
  indicator.textContent=OV69_LABELS[result.state];indicator.className='ov69-badge ov69-'+result.state;
  diff.textContent=result.diff===null?'—':(result.diff>0?'+':'')+result.diff;
  tr.classList.toggle('has-diff',result.state==='diff');tr.classList.toggle('has-changed',result.state==='changed');
  tr.querySelector('[data-audit-reset]').disabled=!draft.has(String(row.id));
  const review=ov70Review(row,draft.get(String(row.id))),reviewButton=tr.querySelector('[data-ov70-review]'),reviewLabel=tr.querySelector('[data-ov70-review-label]');
  reviewButton.hidden=result.state!=='diff';reviewButton.textContent=review?'검토 수정':'검토하기';
  reviewLabel.textContent=result.state==='changed'?'재실사 필요':result.state==='diff'?(review?OV70_ACTIONS[review.action]:'미검토'):'—';
  reviewLabel.className='ov70-review-label'+(review?' is-reviewed':'');

 }
 function openAuditBackup(){
  if(!alive()||busy||d.querySelector('dialog.ov72-backup-dialog'))return;
  const child=document.createElement('dialog');child.className='ov72-backup-dialog';child.setAttribute('aria-labelledby','ov72BackupTitle');
  const typeLabel=type==='sample'?'샘플':'소품';
  child.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov72BackupTitle">실사 기록 백업·복원</h2><p>${typeLabel} · 현재 로그인 계정의 전체 임시 기록</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div><div class="ov72-body">
  <section class="ov72-section"><div class="ov72-title"><h3>현재 실사 기록</h3><strong data-ov72-total>—</strong><span>개 옵션</span></div><p>검색·보관 위치 필터와 관계없이 현재 계정의 ${typeLabel} 실사 수량, 메모, 검토 기록을 모두 백업합니다. 다른 PC에서도 같은 계정으로 로그인해 복원할 수 있습니다.</p><button type="button" class="primary" data-ov72-download>백업 파일 저장 (.json)</button><p class="ov72-file-note" data-ov72-backup-note>엑셀 재고 업로드와 다른 실사 전용 파일입니다.</p></section>
  <section class="ov72-section"><h3>기록 복원</h3><p>기존 기록을 기본적으로 유지하며, 백업에서만 있는 옵션을 추가합니다.</p><label class="ov72-file-label">백업 파일 선택<input type="file" data-ov72-file accept=".json,application/json"></label><div class="ov72-preview" data-ov72-preview hidden><p data-ov72-file-info></p><div class="ov72-preview-counts"><div><span>신규 추가</span><strong data-ov72-added>0</strong></div><div><span>동일 기록</span><strong data-ov72-same>0</strong></div><div><span>충돌 기록</span><strong data-ov72-conflicts>0</strong></div></div><p data-ov72-scope></p><label class="ov72-policy">충돌 처리<select data-ov72-policy><option value="keep">기존 기록 유지 (권장)</option><option value="replace">백업 기록으로 교체</option></select></label><p data-ov72-plan></p><button class="primary" type="button" data-ov72-restore disabled>복원 적용</button></div></section>
  <section class="ov72-section ov72-new-round"><h3>새 실사 시작</h3><p>이 계정의 ${typeLabel} 실사 임시 기록을 전부 비우고 새로 시작합니다. 현재 검색 범위 밖의 기록도 포함되며, 다른 상품 구분과 실제 재고·대여 내역은 유지됩니다.</p><button type="button" class="editor-secondary" data-ov72-reset disabled>전체 실사 기록 초기화</button><p data-ov72-reset-hint>현재 기록을 먼저 백업한 다음 초기화할 수 있습니다.</p></section>
  <p data-ov72-status class="ov72-status" role="status" aria-live="polite"></p></div><div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="primary" data-ov72-close>실사표로 돌아가기</button></div></div>`;
  d.append(child);child.showModal();
  const f=s=>child.querySelector(s),file=f('[data-ov72-file]'),preview=f('[data-ov72-preview]'),policy=f('[data-ov72-policy]'),download=f('[data-ov72-download]'),restore=f('[data-ov72-restore]'),reset=f('[data-ov72-reset]'),status=f('[data-ov72-status]');
  let incoming=null,previewFingerprint=null,backedUpFingerprint=null,reading=false,readToken=0;
  const active=()=>alive()&&child.isConnected&&child.open;
  function result(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
  function refreshStored(){
   if(!storageOK)return false;
   try{draft=ov69ReadDraft(user,type);return true;}catch(e){storageOK=false;localWarning();result('현재 임시 기록을 읽을 수 없습니다. 덮어쓰지 않고 중단합니다.',true);return false;}
  }
  function currentFingerprint(){return ov72Snapshot(draft);}
  function hasBackup(){try{return backedUpFingerprint!==null&&backedUpFingerprint===currentFingerprint();}catch(e){return false;}}
  function display(){
   f('[data-ov72-total]').textContent=draft.size.toLocaleString('ko-KR');
   download.disabled=reading||!draft.size;file.disabled=reading||!storageOK;reset.disabled=reading||!draft.size||!storageOK||!hasBackup();
   f('[data-ov72-reset-hint]').textContent=!storageOK?'브라우저 저장을 사용할 수 없어 초기화하지 않습니다.':!draft.size?'초기화할 기록이 없습니다.':hasBackup()?'다운로드된 파일이 정상 보관된 것을 확인한 다음 초기화하세요.':'현재 기록을 먼저 백업한 다음 초기화할 수 있습니다.';
   preview.hidden=!incoming;restore.disabled=true;policy.disabled=reading||!storageOK;
   if(!incoming)return;
   try{
    const {stats}=ov72Merge(draft,incoming.map,policy.value==='replace'),scopeMap=new Map(rows.map(row=>[String(row.id),row]));
    let outOfScope=0,stale=0;
    for(const [id,rec] of incoming.map){const row=scopeMap.get(id);if(!row)outOfScope++;else if(ov69Result(row,rec).state==='changed')stale++;}
    for(const k of ['added','same','conflicts'])f('[data-ov72-'+k+']').textContent=stats[k].toLocaleString('ko-KR');
    f('[data-ov72-file-info]').textContent='백업 시각: '+new Date(incoming.exported).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' · '+incoming.map.size.toLocaleString('ko-KR')+'개 옵션';
    f('[data-ov72-scope]').textContent='현재 조회 범위 밖 '+outOfScope.toLocaleString('ko-KR')+'건 · 수량 기준 변경 '+stale.toLocaleString('ko-KR')+'건. 범위 밖 기록도 복원되며 상품이 조회될 때 확인됩니다.';
    const needsBackup=stats.replaced>0&&!hasBackup();
    f('[data-ov72-plan]').textContent=(stats.added+stats.replaced).toLocaleString('ko-KR')+'건 반영 예정 · '+stats.kept.toLocaleString('ko-KR')+'건 기존 유지'+(needsBackup?' · 기존 기록을 교체하기 전 현재 백업을 저장하세요.':'');
    restore.disabled=reading||!storageOK||(!stats.added&&!stats.replaced)||needsBackup;
    previewFingerprint=currentFingerprint();
   }catch(e){previewFingerprint=null;f('[data-ov72-plan]').textContent=e.message;result(e.message,true);}
  }
  function write(next){
   if(!storageOK)return false;
   try{localStorage.setItem(ov69Key(user,type),JSON.stringify([...next]));draft=next;dirty=true;backedUpFingerprint=null;return true;}
   catch(e){result('브라우저 저장에 실패했습니다. 기존 기록은 유지됩니다: '+(e.message||String(e)),true);return false;}
  }
  download.onclick=()=>{
   if(!active()||reading)return;
   if(storageOK)refreshStored();
   try{
    const payload=ov72BuildBackup(user,type,draft);
    if(!payload.records.length){display();return;}
    ov72DownloadBackup(payload,type);
    backedUpFingerprint=currentFingerprint();
    f('[data-ov72-backup-note]').textContent='백업 다운로드를 요청했습니다. 파일이 다운로드되었는지 확인해주세요.';
    result(payload.records.length.toLocaleString('ko-KR')+'개 옵션 백업 다운로드 요청 완료.');display();
   }catch(e){result('백업 실패: '+e.message,true);display();}
  };
  file.onchange=async()=>{
   if(!active()||!storageOK)return;
   const picked=file.files?.[0],token=++readToken;incoming=null;previewFingerprint=null;policy.value='keep';file.value='';
   if(!picked){display();return;}
   reading=true;display();result('백업 파일을 검사 중…');
   try{
    if(!picked.name.toLowerCase().endsWith('.json')||picked.size>OV72_MAX_BYTES||picked.size<=0)throw Error('16MB 이하의 실사 백업 JSON 파일을 선택해주세요.');
    const raw=await picked.text();if(!active()||token!==readToken)return;
    const parsed=ov72ParseBackup(raw,user,type);
    if(!refreshStored())throw Error('현재 기록을 안전하게 읽을 수 없어 복원하지 않습니다.');
    incoming=parsed;result('백업 파일 검증 완료. 반영 내용을 확인해주세요.');
   }catch(e){if(active()&&token===readToken)result('복원 파일 오류: '+e.message,true);}
   finally{if(active()&&token===readToken){reading=false;display();}}
  };
  policy.onchange=()=>{if(active()&&!reading){refreshStored();display();}};
  restore.onclick=()=>{
   if(!active()||reading||!incoming||!storageOK)return;
   const expected=previewFingerprint;
   if(!refreshStored()){display();return;}
   try{
    if(expected===null||expected!==currentFingerprint()){result('다른 창에서 기록이 변경되었습니다. 새 반영 내용을 확인하고 다시 적용해주세요.',true);display();return;}
    const {next,stats}=ov72Merge(draft,incoming.map,policy.value==='replace');
    if(!stats.added&&!stats.replaced){display();return;}
    if(stats.replaced&&!hasBackup()){result('기존 기록을 교체하기 전 현재 기록을 백업해주세요.',true);display();return;}
    if(!confirm(stats.added+'건 추가, '+stats.replaced+'건 교체할까요? 실제 재고는 변경되지 않습니다.'))return;
    // Re-check after the confirmation dialog, as another tab may have edited records.
    if(!refreshStored()||expected!==currentFingerprint()){result('확인 중 기록이 변경되어 복원하지 않았습니다. 다시 확인해주세요.',true);display();return;}
    if(!write(next))return;
    incoming=null;previewFingerprint=null;policy.value='keep';result('복원 완료: '+stats.added+'건 추가 · '+stats.replaced+'건 교체 · '+stats.kept+'건 유지.');display();applyFilters();
   }catch(e){result('복원 실패: '+e.message,true);display();}
  };
  reset.onclick=()=>{
   if(!active()||reading||!storageOK)return;
   if(!refreshStored()){display();return;}
   try{
    if(!draft.size||!hasBackup()){result('현재 기록이 변경되었거나 백업이 없습니다. 새 백업을 저장해주세요.',true);display();return;}
    const expected=currentFingerprint(),count=draft.size;
    if(!confirm(typeLabel+' 실사 임시 기록 '+count+'개 옵션 전체를 초기화할까요? 백업 파일 보관 여부를 확인해주세요. 실제 재고와 대여 이력은 유지됩니다.'))return;
    if(!refreshStored()||expected!==currentFingerprint()||!hasBackup()){result('확인 중 기록이 변경되어 초기화하지 않았습니다.',true);display();return;}
    if(!write(new Map()))return;
    incoming=null;previewFingerprint=null;policy.value='keep';result('새 실사 시작 준비 완료. '+count+'개 임시 기록만 초기화했습니다.');display();applyFilters();
   }catch(e){result('초기화 실패: '+e.message,true);display();}
  };
  function dismiss(){if(!active())return;readToken++;child.close();child.remove();applyFilters();}
  f('.ov-detail-x').onclick=f('[data-ov72-close]').onclick=dismiss;child.oncancel=e=>{e.preventDefault();e.stopPropagation();dismiss()};
  refreshStored();display();
 }

 function openBarcodeAudit(){
  if(!alive()||busy||!ready||!rows.length||d.querySelector('dialog.ov71-scan-dialog'))return;
  const child=document.createElement('dialog');child.className='ov71-scan-dialog';child.setAttribute('aria-labelledby','ov71ScanTitle');
  child.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov71ScanTitle">바코드 실사</h2><p>${type==='sample'?'샘플':'소품'} · 현재 실사 범위 ${rows.length.toLocaleString('ko-KR')}개 옵션</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
  <div class="ov71-scan-body"><section class="ov71-scan-input"><form data-ov71-lookup><label for="ov71ScanCode">바코드 / SKU</label><div><input id="ov71ScanCode" maxlength="128" placeholder="스캔하거나 직접 입력 후 Enter" autocomplete="off" autocapitalize="off" spellcheck="false" required><button type="submit" class="primary">검색</button></div></form><label class="ov71-auto"><input type="checkbox" data-ov71-auto>연속 실사: 정확히 한 옵션일 때 스캔마다 현장 수량 +1</label><p>키보드 입력 방식 스캐너를 지원합니다. 연속 실사는 기존 현장 수량에 이어서 더합니다. 현재 실사 범위만 검색하며 중복 일치는 직접 선택해야 합니다. 시스템 재고는 변경되지 않습니다.</p></section>
  <p class="ov71-scan-status" data-ov71-status role="status" aria-live="polite">바코드 또는 SKU를 입력해주세요.</p><div data-ov71-matches class="ov71-matches"></div><section class="ov71-selected" data-ov71-selected hidden><div class="ov71-selected-head"><div><strong data-ov71-name></strong><small data-ov71-option></small><small data-ov71-location></small><small data-ov71-codes></small></div><span data-ov71-result class="ov69-badge"></span></div><div class="ov71-stock-grid"><div><span>시스템 총 보유</span><strong data-ov71-baseline>—</strong></div><div class="ov71-current-site"><span>현장 확인</span><strong data-ov71-site>—</strong></div><div><span>현장 외 확인</span><strong data-ov71-offsite>—</strong></div></div><div class="ov71-count-actions"><button type="button" class="editor-secondary" data-ov71-minus>−1</button><button type="button" class="primary" data-ov71-plus>+1</button><form data-ov71-set><label for="ov71ManualCount">현장 수량 직접 입력</label><div><input id="ov71ManualCount" type="number" min="0" max="${OV69_MAX_COUNT}" step="1" inputmode="numeric" required><button type="submit" class="editor-secondary">저장</button></div></form></div><p data-ov71-stale class="ov71-stale" hidden>기준 수량이 변경되었거나 확인할 수 없습니다. 실사표에서 확인 후 재실사해주세요.</p></section>
  <div class="ov71-session"><span>이번 창에서 기록 <strong data-ov71-count>0</strong>건</span><span data-ov71-undo-label></span><button type="button" data-ov71-undo class="editor-secondary" disabled>직전 기록 되돌리기</button></div></div><div class="ov-detail-footer"><p>현장 외 수량 및 기존 비고는 유지됩니다.</p><div class="ov-detail-actions"><button class="primary" type="button" data-ov71-close>실사표로 돌아가기</button></div></div>`;
  d.append(child);child.showModal();
  const f=s=>child.querySelector(s),input=f('#ov71ScanCode'),auto=f('[data-ov71-auto]'),matches=f('[data-ov71-matches]'),status=f('[data-ov71-status]'),selected=f('[data-ov71-selected]'),manual=f('#ov71ManualCount'),minus=f('[data-ov71-minus]'),plus=f('[data-ov71-plus]'),setForm=f('[data-ov71-set]'),undoBtn=f('[data-ov71-undo]');
  let chosen=null,lastUndo=null,actions=0,displayedRecord=null;
  const active=()=>alive()&&child.isConnected&&child.open;
  const showStatus=(message,error=false)=>{status.textContent=message;status.classList.toggle('is-error',error);};
  const focusScan=()=>{if(active())input.focus()};
  function syncDraft(){
   if(!storageOK)return;
   try{draft=ov69ReadDraft(user,type);}catch(e){storageOK=false;localWarning();}
  }
  function manualDirty(){
   return chosen&&!manual.disabled&&(manual.validity?.badInput||String(manual.value)!==String(displayedRecord?.site??''));
  }
  function discardManual(){return !manualDirty()||confirm('직접 입력한 수량을 아직 저장하지 않았습니다. 계속할까요?');}
  function display(){
   displayedRecord=chosen?(draft.get(String(chosen.id))??null):null;
   selected.hidden=!chosen;
   if(chosen){
    const row=chosen,rec=draft.get(String(row.id)),baseline=ov69Baseline(row),result=ov69Result(row,rec),site=rec?.site??null,off=rec?.offsite??null;
    const writable=baseline!==null&&(!rec||rec.baseline===baseline);
    f('[data-ov71-name]').textContent=row.name||'상품명 미등록';
    f('[data-ov71-option]').textContent=[row.style_code,row.season,row.color||row.color_code,row.size].filter(Boolean).join(' · ');
    f('[data-ov71-location]').textContent='보관: '+(row.location||'미등록');
    f('[data-ov71-codes]').textContent='바코드 '+(row.barcode||'—')+' · SKU '+(row.sku||'—');
    const label=f('[data-ov71-result]');label.textContent=OV69_LABELS[result.state];label.className='ov69-badge ov69-'+result.state;
    f('[data-ov71-baseline]').textContent=baseline??'—';f('[data-ov71-site]').textContent=site??'—';f('[data-ov71-offsite]').textContent=off??'—';
    manual.value=site??'';minus.disabled=!writable||site===null||site===0;plus.disabled=!writable||site===OV69_MAX_COUNT;manual.disabled=!writable;setForm.querySelector('button').disabled=!writable;
    f('[data-ov71-stale]').hidden=writable;
   }
   f('[data-ov71-count]').textContent=actions.toLocaleString('ko-KR');undoBtn.disabled=!lastUndo;
   f('[data-ov71-undo-label]').textContent=lastUndo?'직전: '+(lastUndo.row.name||'상품')+' · '+(lastUndo.before?.site??'미확인')+' → '+lastUndo.after.site:'';
  }
  function mutate(operation,value){
   if(!active()||!chosen)return;
   if(operation!=='set'&&!discardManual())return;
   syncDraft();
   const row=chosen,before=draft.get(String(row.id))??null;
   if(operation==='set'&&!ov71SameRecord(before,displayedRecord)){display();showStatus('다른 창에서 실사 기록이 변경되었습니다. 현재 수량을 확인 후 다시 입력해주세요.',true);return;}
   try{
    const after=ov71SiteRecord(row,before,operation,value);
    if(after===before){display();showStatus('현장 수량이 이미 동일합니다.');focusScan();return;}
    saveRecord(row,after);lastUndo={row,before,after};actions++;
    display();showStatus((row.name||'상품')+' · 현장 수량 '+after.site+' 기록 완료'+(storageOK?'':' · 임시 저장 불가, 엑셀로 백업 필요'),!storageOK);focusScan();
   }catch(e){display();showStatus(e.message,true);focusScan();}
  }
  function choose(row){
   syncDraft();chosen=row;matches.replaceChildren();display();showStatus('상품 옵션을 확인했습니다. 현장 수량을 기록해주세요.');focusScan();
  }
  f('[data-ov71-lookup]').onsubmit=e=>{
   e.preventDefault();if(!active())return;
   if(!discardManual())return;
   const raw=input.value;input.value='';chosen=null;matches.replaceChildren();display();
   try{
    const found=ov71FindCodes(rows,raw);
    if(!found.length){showStatus('현재 실사 범위에서 일치하는 바코드·SKU가 없습니다: '+String(raw).slice(0,128),true);focusScan();return;}
    if(found.length===1){choose(found[0].row);if(auto.checked)mutate('plus');else showStatus(found[0].matches.join(' · ')+' 일치 · 상품 확인 후 수량을 기록하세요.');return;}
    syncDraft();showStatus(found.length.toLocaleString('ko-KR')+'개 옵션 일치 · 정확한 상품을 선택하세요. 자동 수량 기록은 하지 않았습니다.',true);
    // A very broad/duplicate code should be corrected rather than guessed.
    if(found.length>100){showStatus('일치하는 옵션이 100개를 초과합니다. 실사 범위를 좁히거나 상품 코드를 확인해주세요.',true);focusScan();return;}
    for(const match of found){
     const row=match.row,button=document.createElement('button');button.type='button';button.className='ov71-match';
     button.innerHTML=`<span><strong>${esc(row.name||'상품명 미등록')}</strong><small>${esc([row.style_code,row.season,row.color||row.color_code,row.size].filter(Boolean).join(' · '))}</small><small>${esc('보관: '+(row.location||'미등록')+' · '+match.matches.join(' / '))}</small><small>바코드 ${esc(row.barcode||'—')} · SKU ${esc(row.sku||'—')}</small></span><span>선택</span>`;
     button.onclick=()=>choose(row);matches.append(button);
    }
    focusScan();
   }catch(e){showStatus(e.message,true);focusScan();}
  };
  minus.onclick=()=>mutate('minus');plus.onclick=()=>mutate('plus');
  setForm.onsubmit=e=>{e.preventDefault();mutate('set',manual.value)};
  undoBtn.onclick=()=>{
   if(!active()||!lastUndo||!discardManual())return;
   syncDraft();const {row,before,after}=lastUndo;
   if(!ov71SameRecord(draft.get(String(row.id)),after)){lastUndo=null;display();showStatus('직전 기록이 다른 곳에서 수정되어 되돌릴 수 없습니다.',true);focusScan();return;}
   saveRecord(row,before);lastUndo=null;actions=Math.max(0,actions-1);display();showStatus((row.name||'상품')+' · 직전 현장 수량 기록을 되돌렸습니다.'+(storageOK?'':' · 임시 저장 불가'),!storageOK);focusScan();
  };
  function dismiss(){
   if(!active())return;
   // A manual number is only committed by pressing Save.
   if(!discardManual())return;
   child.close();child.remove();applyFilters();
  }
  f('.ov-detail-x').onclick=f('[data-ov71-close]').onclick=dismiss;child.oncancel=e=>{e.preventDefault();e.stopPropagation();dismiss()};auto.checked=false;focusScan();
 }

 function openReview(row,tr){
  if(!alive()||busy||d.querySelector('dialog.ov70-review-dialog'))return;
  const key=String(row.id),rec=draft.get(key),r=ov69Result(row,rec);
  if(r.state!=='diff')return;
  const prior=ov70Review(row,rec),child=document.createElement('dialog');
  child.className='ov70-review-dialog';child.setAttribute('aria-labelledby','ov70ReviewTitle');
  child.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov70ReviewTitle">재고 차이 검토</h2><p>${esc(row.name||'상품명 미등록')} · ${esc([row.style_code,row.color||row.color_code,row.size].filter(Boolean).join(' / '))}</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div><div class="ov70-review-body"><div class="ov70-counts"><div><span>시스템 총 보유</span><strong>${ov69Baseline(row)}</strong></div><div><span>실사 합계</span><strong>${r.total}</strong></div><div><span>${r.diff<0?'부족':'초과'}</span><strong class="${r.diff<0?'short':'over'}">${Math.abs(r.diff)}</strong></div></div><label>후속 조치<select data-review-action><option value="">선택</option>${Object.entries(OV70_ACTIONS).map(([v,label])=>`<option value="${v}">${label}</option>`).join('')}</select></label><label>검토 메모<textarea data-review-note rows="3" maxlength="300" placeholder="차이 원인 또는 다음 확인할 내용을 입력하세요."></textarea></label><p>검토 기록만 이 브라우저에 저장합니다. 수량 조정은 기존 재고 수정 권한과 절차를 이용하세요.</p><p data-review-status role="status" aria-live="polite"></p></div><div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-review-remove ${prior?'':'hidden'}>검토 초기화</button><button type="button" class="editor-secondary" data-review-cancel>취소</button><button type="button" class="primary" data-review-save>저장하기</button></div></div>`;
  d.append(child);child.showModal();
  const find=s=>child.querySelector(s),action=find('[data-review-action]'),note=find('[data-review-note]'),reviewStatus=find('[data-review-status]');
  action.value=prior?.action||'';note.value=prior?.note||'';
  function dismiss(force=false){
   if(!force&&(action.value!==(prior?.action||'')||note.value!==(prior?.note||''))&&!confirm('저장하지 않은 검토 내용이 있습니다. 닫을까요?'))return;
   child.close();child.remove();
  }
  function persist(remove=false){
   if(!alive()||!child.open)return;
   if(!remove&&(!Object.hasOwn(OV70_ACTIONS,action.value)||!note.value.trim()||note.value.trim().length>300)){reviewStatus.textContent='후속 조치와 검토 메모를 입력해주세요.';return;}
   if(remove&&!confirm('검토 기록만 초기화할까요? 실사 수량은 유지됩니다.'))return;
   let current=draft.get(key);
   if(storageOK){try{const latest=ov69ReadDraft(user,type);current=latest.get(key);draft=latest;}catch(e){storageOK=false;localWarning();}}
   if(!current||current.updated!==rec.updated||current.baseline!==rec.baseline||current.site!==rec.site||current.offsite!==rec.offsite||JSON.stringify(current.review??null)!==JSON.stringify(rec.review??null)||ov69Result(row,current).state!=='diff'){
    dismiss(true);applyFilters();say('실사 또는 검토 기록이 변경되었습니다. 현재 값을 다시 검토해주세요.',true);return;
   }
   const nextRecord={...current};
   if(remove)delete nextRecord.review;
   else nextRecord.review={action:action.value,note:note.value.trim(),updated:new Date().toISOString(),baseline:current.baseline,site:current.site,offsite:current.offsite};
   saveRecord(row,nextRecord);
   dismiss(true);paintRow(tr,row);summary();say(remove?'검토 기록 초기화 완료.':'검토 기록 저장 완료. 시스템 재고는 변경되지 않았습니다.');
  }
  find('.ov-detail-x').onclick=find('[data-review-cancel]').onclick=()=>dismiss();child.oncancel=e=>{e.preventDefault();e.stopPropagation();dismiss()};
  find('[data-review-save]').onclick=()=>persist();find('[data-review-remove]').onclick=()=>persist(true);
 }
 function render(){
  if(!alive()||!ready)return;
  const pages=Math.max(1,Math.ceil(visible.length/OV69_PAGE));page=Math.max(0,Math.min(page,pages-1));
  list.replaceChildren();q('[data-audit-empty]').hidden=visible.length>0;
  q('[data-audit-page]').textContent=(page+1)+' / '+pages+' · '+visible.length.toLocaleString('ko-KR')+'개 옵션';prev.disabled=page===0;next.disabled=page>=pages-1;
  for(const row of visible.slice(page*OV69_PAGE,(page+1)*OV69_PAGE)){
   const key=String(row.id),record=draft.get(key),baseline=ov69Baseline(row),tr=document.createElement('tr');
   const details=[row.style_code||'품번 미등록',row.season,row.color||row.color_code,row.size].filter(Boolean).join(' · ');
   tr.innerHTML=`<td><strong>${esc(row.name||'상품명 미등록')}</strong><small>${esc(details)}</small><small>${esc('보관: '+(row.location||'미등록'))}</small><small>${esc(row.barcode?'바코드: '+row.barcode:row.sku?'SKU: '+row.sku:'')}</small></td><td><strong class="ov69-stock">${baseline===null?'—':baseline}</strong></td><td><input data-audit-site type="number" min="0" max="${OV69_MAX_COUNT}" step="1" inputmode="numeric" value="${record?.site??''}" aria-label="${esc(row.name||'상품')} 현장 수량" placeholder="—"></td><td><input data-audit-offsite type="number" min="0" max="${OV69_MAX_COUNT}" step="1" inputmode="numeric" value="${record?.offsite??''}" aria-label="${esc(row.name||'상품')} 현장 외 수량" placeholder="—"></td><td><strong data-audit-difference></strong><span data-audit-result></span></td><td><input type="text" data-audit-note maxlength="200" value="${esc(record?.note??'')}" placeholder="메모" aria-label="${esc(row.name||'상품')} 실사 메모"></td><td><small data-ov70-review-label></small><button type="button" class="ov70-review-button" data-ov70-review hidden>검토하기</button></td><td><button type="button" class="ov69-reset" data-audit-reset>초기화</button></td>`;
   const site=tr.querySelector('[data-audit-site]'),off=tr.querySelector('[data-audit-offsite]'),note=tr.querySelector('[data-audit-note]');
   function edited(){
    if(!alive()||busy)return;
    const old=draft.get(key);
    const siteCount=ov69Count(site.value),offCount=ov69Count(off.value),memo=note.value.slice(0,200);
    site.setAttribute('aria-invalid',String(site.value!==''&&siteCount===null));off.setAttribute('aria-invalid',String(off.value!==''&&offCount===null));
    const rec=siteCount===null&&offCount===null&&!memo?null:{baseline:old?old.baseline:baseline,site:siteCount,offsite:offCount,note:memo,updated:new Date().toISOString()};
    if(rec&&old?.review&&rec.site===old.site&&rec.offsite===old.offsite&&rec.baseline===old.baseline)rec.review=old.review;
    saveRecord(row,rec);paintRow(tr,row);summary();
   }
   site.oninput=off.oninput=note.oninput=edited;tr.querySelector('[data-ov70-review]').onclick=()=>openReview(row,tr);
   tr.querySelector('[data-audit-reset]').onclick=()=>{
    if(!alive()||busy||!draft.has(key)||!confirm('이 상품의 실사 기록을 초기화할까요? 시스템 재고는 유지됩니다.'))return;
    site.value=off.value=note.value='';site.setAttribute('aria-invalid','false');off.setAttribute('aria-invalid','false');saveRecord(row,null);paintRow(tr,row);summary();
   };
   list.append(tr);paintRow(tr,row);
  }
  summary();
 }
 function applyFilters(){
  if(!alive()||!ready)return;
  visible=rows.filter(row=>ov69SearchRow(row,search.value)&&ov70MatchesState(row,draft.get(String(row.id)),state.value,reviewFilter.value));
  page=0;render();say('실사 대상 '+rows.length.toLocaleString('ko-KR')+'개 옵션 · 표시 '+visible.length.toLocaleString('ko-KR')+'개');
 }
 async function load(){
  if(!alive()||busy)return;
  ready=false;busy=true;reload.disabled=true;summary();prev.disabled=next.disabled=true;list.replaceChildren();q('[data-audit-empty]').hidden=true;
  say('현재 검색 범위의 재고를 조회 중…');
  try{
   const fresh=await ovCollectInventory(scope,alive,(done,total)=>{if(alive())say('재고 조회 '+done.toLocaleString('ko-KR')+' / '+total.toLocaleString('ko-KR')+'개 옵션');},type);
   if(!alive()||fresh===null)return;
   rows=fresh;ready=true;applyFilters();
  }catch(e){if(alive())say('실사 대상 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive()){reload.disabled=false;summary();}}
 }
 search.oninput=q('[data-audit-apply]').onclick=applyFilters;
 state.onchange=()=>{reviewFilter.value='';applyFilters()};
 reviewFilter.onchange=()=>{if(reviewFilter.value)state.value='diff';applyFilters()};
 for(const key of ['', 'complete','diff','pending_all'])q('[data-ov70-filter="'+key+'"]').onclick=()=>{state.value=key;reviewFilter.value='';applyFilters()};
 reload.onclick=()=>void load();prev.onclick=()=>{if(!busy&&page>0){page--;render();q('.ov69-table-wrap').scrollTop=0}};next.onclick=()=>{if(!busy&&(page+1)*OV69_PAGE<visible.length){page++;render();q('.ov69-table-wrap').scrollTop=0}};
 function exportAudit(exceptions=false){
  if(!alive()||busy||!ready)return;
  const out=exceptions?ov70ExceptionRows(rows,draft):rows;
  if(!out.length)return;
  try{
   downloadWorkbook(xWorkbook(ov70WorkbookRows(type,out,draft),exceptions?'차이·재실사':'재고 실사',{columnWidths:[12,22,40,12,18,14,12,24,24,20,16,16,14,14,14,16,23,40,25,25,45,25],freezeHeader:true,filter:true}),'OV-'+(type==='sample'?'샘플':'소품')+'-'+(exceptions?'차이재실사':'재고실사')+'-'+today()+'.xlsx');
   exportStatus.textContent=(exceptions?'차이·재실사 ':'전체 ')+out.length.toLocaleString('ko-KR')+'개 옵션의 다운로드를 시작했습니다.';
  }catch(e){exportStatus.textContent='엑셀 다운로드 실패: '+(e.message||String(e));}
 }
 exporter.onclick=()=>exportAudit();exceptionExport.onclick=()=>exportAudit(true);q('[data-ov71-open]').onclick=openBarcodeAudit;q('[data-ov72-open]').onclick=openAuditBackup;
 await load();
}

// V53: exact style-code option lookup and staged selection. No database writes.
async function ovCollectStyleOptions(code,current){
 const all=[],seen=new Set();let expected=null;
 while(current()){
  const offset=all.length;
  const {data,error,count}=await db.from('inventory').select('*',{count:'exact'}).eq('item_type','sample').is('deleted_at',null).eq('style_code',code).order('id',{ascending:true}).range(offset,offset+199);
  if(!current())return null;
  if(error)throw Error(error.message||'상품 정보를 조회할 수 없습니다.');
  if(!Array.isArray(data)||!Number.isInteger(count)||count<0)throw Error('상품 조회 결과를 확인할 수 없습니다.');
  if(expected===null)expected=count;
  if(count!==expected||offset+data.length>expected||(!data.length&&offset<expected))throw Error('옵션 목록이 변경되었습니다. 다시 조회해주세요.');
  if(expected>5000)throw Error('동일 품번의 옵션이 5,000건을 초과합니다. 품번 정보를 확인해주세요.');
  for(const row of data){
   if(row.id==null||seen.has(row.id)||row.style_code!==code||row.item_type!=='sample'||row.deleted_at!=null)throw Error('옵션 목록을 확인할 수 없습니다. 다시 조회해주세요.');
   seen.add(row.id);all.push(row);
  }
  if(all.length===expected){
   const collator=new Intl.Collator('ko-KR',{numeric:true,sensitivity:'base'});
   const sizes=['XXXS','XXS','XS','S','M','L','XL','XXL','XXXL','OS','FREE'];
   const sizeRank=value=>{const n=sizes.indexOf(String(value??'').trim().toUpperCase());return n<0?sizes.length:n;};
   return all.sort((a,b)=>collator.compare(a.color??'',b.color??'')||collator.compare(a.color_code??'',b.color_code??'')||sizeRank(a.size)-sizeRank(b.size)||collator.compare(a.size??'',b.size??'')||collator.compare(String(a.id),String(b.id)));
  }
 }
 return null;
}
async function ovStyleAvailability(rows,current){
 const result=new Map();let failed=false;
 for(let i=0;i<rows.length;i+=50){
  if(!current())return null;
  const ids=rows.slice(i,i+50).map(r=>r.id),allowed=new Set(ids);
  try{
   const values=await rpc('get_today_inventory_availability',{p_inventory_ids:ids});
   if(!current())return null;
   if(!Array.isArray(values))throw Error('가용 수량 응답 오류');
   for(const item of values){
    const n=item.available_quantity;
    if(allowed.has(item.inventory_id)&&n!==null&&n!==''&&Number.isInteger(Number(n))&&Number(n)>=0)result.set(item.inventory_id,Number(n));
   }
  }catch(e){if(!current())return null;failed=true;}
  if(ids.some(id=>!result.has(id)))failed=true;
 }
 return {result,failed};
}
function ovStyleBalance(rows,available){
 let total=0,todayTotal=0,known=true;
 for(const row of rows){
  total+=Number(row.quantity)||0;
  if(!available.has(row.id))known=false;else todayTotal+=available.get(row.id);
 }
 return {total,available:known?todayTotal:null};
}
function ovApplyStyleSelection(rows,selected,target){
 for(const row of rows){
  if(!selected.has(row.id)||!(Number(row.quantity)>0)){target.delete(row.id);continue;}
  const old=target.get(row.id);
  target.set(row.id,{...row,wanted:old?.wanted??1,due34:old?.due34,open34:old?.open34});
 }
}
async function ovOpenStyleOptions(item,ticket,refresh,includeZero=false){
 const code=item.style_code;
 if(ticket!==epoch||!profile?.is_active||typeof code!=='string'||!code.trim()||document.querySelector('dialog[open]'))return;
 const d=document.createElement('dialog');d.className='ov-style-dialog';d.id='ovStyleOptions';d.setAttribute('aria-labelledby','ovStyleTitle');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ovStyleTitle">상품 옵션 재고</h2><p>${esc(code)} · ${esc(item.name??'')}</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov-style-body">
  <div class="ov-style-overview"><button type="button" class="ov-style-photo ov62-option-photo" aria-label="품번 대표 이미지 확대 보기" disabled><span>이미지 미등록</span></button><div class="ov-style-overview-text"><div class="ov-style-code">${esc(code)}</div><strong>${esc(item.name??'상품명 미등록')}</strong><p>${esc([item.season,item.category,ovStyleType(code)?.label].filter(Boolean).join(' · ')||'')}</p><dl class="ov-style-stats"><div><dt>등록 옵션</dt><dd data-stat="count">—</dd></div><div><dt>총 보유</dt><dd data-stat="total">—</dd></div><div><dt>오늘 대여 가능</dt><dd data-stat="available">—</dd></div></dl></div></div>
  <section class="ov-style-section"><div class="ov-style-tools"><h3>색상 · 사이즈별 재고</h3><label><input type="checkbox" data-zero ${includeZero?'checked':''}>품절 상품 포함</label><button type="button" class="editor-secondary" data-reload>새로고침</button></div>
  <div class="ov-style-table-scroll"><table><thead><tr><th scope="col">선택</th><th scope="col">색상 / 색상코드</th><th scope="col">사이즈</th><th scope="col">바코드</th><th scope="col">보관 위치</th><th scope="col">총 보유</th><th scope="col">대여 가능</th><th scope="col">선택 수량</th></tr></thead><tbody data-options></tbody></table></div>
  <p class="ov84-detail-duplicates" data-duplicates hidden></p><p class="ov-style-empty" data-empty>옵션 재고 조회 중…</p><p class="ov-style-hint">오늘 기준 가용 수량입니다. 현재 가용 수량이 0개여도 미래 일정의 대여 가능 여부는 신청 화면에서 확인할 수 있습니다.</p></section>
 </div><div class="ov-style-footer"><div><p data-status role="status" aria-live="polite"></p><strong data-selected>선택 0개 옵션</strong></div><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-cancel>닫기</button><button type="button" class="primary" data-apply disabled>대여 목록에 적용</button></div></div>`;
 document.body.append(d);d.showModal();
 const get=s=>d.querySelector(s),current=()=>d.isConnected&&ticket===epoch&&profile?.is_active===true;
 const body=get('[data-options]'),empty=get('[data-empty]'),status=get('[data-status]'),apply=get('[data-apply]'),reload=get('[data-reload]'),zero=get('[data-zero]');
 let rows=[],available=new Map(),selected=new Set(),quantities=new Map(),loaded=false,busy=false,revision=0;
 function close(){revision++;d.remove();}
 get('.ov-detail-x').onclick=close;get('[data-cancel]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 function updateSelection(){
  const invalid=ov84DraftIssue(rows,selected,quantities);
  const count=[...selected].reduce((n,id)=>n+(Number.isSafeInteger(quantities.get(id))&&quantities.get(id)>0?quantities.get(id):0),0);
  get('[data-selected]').textContent='선택 '+selected.size+'개 재고 항목 · '+count+'개'+(invalid?' · 수량 확인 필요':'');
  apply.disabled=busy||!loaded||!rows.length||invalid;
 }
 function render(){
  body.replaceChildren();
  const visible=rows.filter(r=>zero.checked||Number(r.quantity)>0);
  const groups=ov84OptionGroups(rows),duplicates=groups.filter(g=>g.rows.length>1),duplicateRowIds=new Set(duplicates.flatMap(g=>g.rows.map(r=>r.id)));
  const warning=get('[data-duplicates]');warning.hidden=!duplicates.length;warning.textContent=duplicates.length?'동일 색상·사이즈 '+duplicates.length+'종에 여러 재고 항목이 있습니다. 보유 합계는 현재 등록 수량이며, 실제 중복 여부를 확인해주세요. 개별 수량과 대여 이력은 그대로 유지됩니다.':'';
  for(const row of visible){
   const tr=document.createElement('tr');const qty=Number(row.quantity)||0,stock=available.get(row.id);
   tr.classList.toggle('ov-style-soldout',qty<=0);
   tr.innerHTML=`<td></td><td><strong>${esc(row.color||'—')}</strong><small>${esc(row.color_code||'—')}</small></td><td>${esc(row.size||'—')}${duplicateRowIds.has(row.id)?'<small class="ov84-detail-flag">동일 옵션 · '+esc(String(row.id).slice(-8))+'</small>':''}</td><td>${esc(row.barcode||'—')}</td><td>${esc(row.location||'—')}</td><td><strong>${esc(qty)}</strong></td><td><strong class="${stock==null?'ov-style-unknown':stock>0?'ov-style-available':'ov-style-unavailable'}">${stock==null?'조회 불가':esc(stock)}</strong></td><td data-qty></td>`;
   const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.disabled=qty<=0;checkbox.checked=qty>0&&selected.has(row.id);checkbox.setAttribute('aria-label',[row.color||'색상 미등록',row.size||'사이즈 미등록','대여 선택'].join(' '));
   tr.classList.toggle('ov-style-chosen',checkbox.checked);
   const input=document.createElement('input');input.type='number';input.className='ov84-detail-qty';input.min='1';input.max=String(qty);input.step='1';input.setAttribute('aria-label',[row.color||'색상 미등록',row.size||'사이즈 미등록','선택 수량',String(row.id).slice(-8)].join(' '));
   function syncQty(){input.disabled=!checkbox.checked||qty<=0;input.value=checkbox.checked?String(quantities.get(row.id)??''):'';input.setAttribute('aria-invalid',String(checkbox.checked&&(!Number.isSafeInteger(quantities.get(row.id))||quantities.get(row.id)<1||quantities.get(row.id)>qty)));}
   checkbox.onchange=()=>{if(!current()||busy||qty<=0)return;if(checkbox.checked){selected.add(row.id);if(!quantities.has(row.id))quantities.set(row.id,1);}else{selected.delete(row.id);quantities.delete(row.id);}tr.classList.toggle('ov-style-chosen',checkbox.checked);syncQty();updateSelection();};
   input.oninput=()=>{if(!current()||busy||!selected.has(row.id))return;const n=input.value===''?null:Number(input.value);quantities.set(row.id,n);input.setAttribute('aria-invalid',String(!Number.isSafeInteger(n)||n<1||n>qty));updateSelection();};
   syncQty();tr.firstChild.append(checkbox);tr.querySelector('[data-qty]').append(input);body.append(tr);
  }
  empty.hidden=visible.length>0;empty.textContent=rows.length?'보유 수량이 있는 옵션이 없습니다. 품절 상품을 포함해 확인할 수 있습니다.':'등록된 옵션이 없습니다.';
  const balance=ovStyleBalance(rows,available);
  get('[data-stat="count"]').textContent=groups.length.toLocaleString('ko-KR')+'개';
  get('[data-stat="total"]').textContent=balance.total.toLocaleString('ko-KR')+'개';
  get('[data-stat="available"]').textContent=balance.available===null?'조회 불가':balance.available.toLocaleString('ko-KR')+'개';
  updateSelection();
 }
 zero.onchange=()=>{if(loaded&&!busy)render()};
 async function photo(row,version,exact){
  const node=get('.ov-style-photo');node.disabled=false;node.setAttribute('aria-label','선택 상품 정보 보기');node.onclick=()=>{if(current()&&!busy&&version===revision)editItem('sample',exact,async()=>{try{await refresh();}finally{if(current())await load();}},{parent:d,trigger:node});};return ov58Paint(node,row,()=>current()&&version===revision&&node.isConnected);
 }
 async function load(){
  if(!current()||busy)return;
  const version=++revision,alive=()=>current()&&version===revision;
  busy=true;reload.disabled=true;zero.disabled=true;apply.disabled=true;get('.ov-style-photo').disabled=true;status.textContent='';body.replaceChildren();empty.hidden=false;empty.textContent='옵션 재고 조회 중…';
  for(const key of ['count','total','available'])get('[data-stat="'+key+'"]').textContent='—';
  try{
   const next=await ovCollectStyleOptions(code,alive);if(!alive()||next===null)return;
   const stocks=await ovStyleAvailability(next,alive);if(!alive()||stocks===null)return;
   const previous=loaded?selected:new Set(cart.keys()),oldQuantities=loaded?quantities:new Map([...cart].map(([id,r])=>[id,r.wanted]));
   rows=next;available=stocks.result;selected=new Set(rows.filter(r=>Number(r.quantity)>0&&previous.has(r.id)).map(r=>r.id));quantities=new Map([...selected].map(id=>[id,oldQuantities.has(id)?oldQuantities.get(id):1]));loaded=true;
   render();
   if(stocks.failed)status.textContent='일부 가용 수량을 확인하지 못했습니다. 새로고침하거나 대여 신청 화면에서 확인해주세요.';
   const exact=rows.find(r=>r.id===item.id)||item;const same=rows.find(r=>ov58SameColor(r,exact)&&ov58Ordered(r).length);void photo(ov58Ordered(exact).length?exact:same||exact,version,exact);
  }catch(e){if(alive()){loaded=false;rows=[];available=new Map();selected=new Set();quantities=new Map();get('[data-duplicates]').hidden=true;empty.hidden=false;empty.textContent='옵션 재고를 불러오지 못했습니다.';status.textContent=e.message||String(e);}}
  finally{if(alive()){busy=false;reload.disabled=false;zero.disabled=false;updateSelection();}}
 }
 reload.onclick=load;
 apply.onclick=()=>{
  if(!current()||busy||!loaded||ov84DraftIssue(rows,selected,quantities))return;
  ov84ApplyStyleDraft(rows,selected,quantities,cart);updateCartButton();close();Promise.resolve().then(()=>refresh()).catch(console.warn);
 };
 await load();
}
// V63 — optional photo-first inventory layout; both modes use the same filtered option rows and cart.
function ov63ViewMode(value){return value==='gallery'?'gallery':'table';}
function ov63ViewKey(type,user){return 'ov63-inventory-view:'+user+':'+type;}
function ov63ReadView(type,user){try{return ov63ViewMode(localStorage.getItem(ov63ViewKey(type,user)))}catch{return 'table';}}
function ov63SaveView(type,user,mode){try{localStorage.setItem(ov63ViewKey(type,user),ov63ViewMode(mode))}catch{}}
function ov63PhotoLoader(current){
 const jobs=new Map();
 let observer=null;
 if(typeof IntersectionObserver==='function')observer=new IntersectionObserver(entries=>{
  if(!current()){observer.disconnect();jobs.clear();return;}
  for(const entry of entries)if(entry.isIntersecting){
   const job=jobs.get(entry.target);jobs.delete(entry.target);observer.unobserve(entry.target);
   if(job&&entry.target.isConnected&&current())job();
  }
 },{root:null,rootMargin:'200px 0px',threshold:0.01});
 return {queue(node,paint){if(!current())return;if(!observer){Promise.resolve().then(()=>{if(current()&&node.isConnected)paint();});return;}jobs.set(node,paint);observer.observe(node)},disconnect(){observer?.disconnect();jobs.clear()}};
}
function ov63CanPick(row){return Number(row.quantity)>0;}
function ov63SyncPick(node,pick,row){
 const allowed=ov63CanPick(row);
 if(!allowed)cart.delete(row.id);
 pick.disabled=!allowed;pick.checked=allowed&&cart.has(row.id);
 node.classList.toggle('rental-selected',pick.checked);
}
function ov63BindPick(node,row,current){
 const pick=document.createElement('input');pick.type='checkbox';pick.className='rental-pick';pick.setAttribute('aria-label',[row.name||'상품',row.color||row.color_code,row.size,'대여 선택'].filter(Boolean).join(' '));
 ov63SyncPick(node,pick,row);
 pick.onchange=()=>{
  if(!current()||!ov63CanPick(row)){ov63SyncPick(node,pick,row);updateCartButton();return;}
  if(pick.checked){if(!cart.has(row.id))cart.set(row.id,{...row,wanted:1});}
  else cart.delete(row.id);
  ov63SyncPick(node,pick,row);updateCartButton();
 };
 return pick;
}
function ov63StockText(value){return value===null||value===undefined||value===''?'조회 불가':String(value);}
function ov63UpdateOption(node,row,available){
 const el=node.querySelector('.inventory-available strong'),value=ov63StockText(available);
 if(el&&el.textContent!==value)el.textContent=value;
 if(el){el.classList.toggle('ov63-unavailable',value==='0');el.classList.toggle('ov63-unknown',value==='조회 불가');}
 const pick=node.querySelector('.rental-pick');if(pick)ov63SyncPick(node,pick,row);
}
function ov63Card(row,type,available,{refresh,current,ticket,includeZero,queuePhoto}){
 const card=document.createElement('article');card.className='ov63-card';card.dataset.ov63Option=row.id;
 const media=document.createElement('div');media.className='ov63-media';card.append(media);
 renderImageDrop(media,row,refresh,queuePhoto);
 const details=document.createElement('div');details.className='ov63-card-info';card.append(details);
 const codeLine=document.createElement('div');codeLine.className='ov63-code-line';details.append(codeLine);
 const editable=admin();
 const openEdit=()=>{if(current()&&admin()&&!document.querySelector('dialog[open]'))editItem(type,row,refresh)};
 function titleNode(value,cls){
  const el=document.createElement(editable?'button':'span');el.className=cls+(editable?' product-name-edit':'');el.textContent=value;
  if(editable){el.type='button';el.setAttribute('aria-label',value+' 상품 정보 수정');el.title='상품 정보 수정';el.onclick=openEdit;}
  return el;
 }
 codeLine.append(titleNode(row.style_code||'품번 미등록','ov63-code'));
 if(row.season){const season=document.createElement('span');season.className='ov63-season';season.textContent=row.season;codeLine.append(season);}
 const title=titleNode(row.name||'상품명 미등록','ov63-name');details.append(title);
 const option=document.createElement('p');option.className='ov63-option';option.textContent=[row.color||row.color_code||'색상 미등록',row.color&&row.color_code&&row.color!==row.color_code?row.color_code:null,row.size||'사이즈 미등록'].filter(Boolean).join(' · ');details.append(option);
 const location=document.createElement('p');location.className='ov63-location';location.textContent=[row.category,row.location?'보관 '+row.location:null].filter(Boolean).join(' · ');if(location.textContent)details.append(location);
 const stock=document.createElement('div');stock.className='ov63-stock';
 const a=document.createElement('div');a.className='inventory-available';const al=document.createElement('span');al.textContent='현재 대여 가능';const av=document.createElement('strong');a.append(al,av);
 const total=document.createElement('div');const tl=document.createElement('span');tl.textContent='총 보유';const tv=document.createElement('strong');tv.textContent=String(row.quantity??'—');total.append(tl,tv);stock.append(a,total);details.append(stock);
 const controls=document.createElement('div');controls.className='ov63-card-actions';card.append(controls);
 const label=document.createElement('label');label.className='ov63-card-select';const pick=ov63BindPick(card,row,current);const selectText=document.createElement('span');selectText.textContent=ov63CanPick(row)?'대여 선택':'품절';label.append(pick,selectText);controls.append(label);
 if(type==='sample'&&typeof row.style_code==='string'&&row.style_code.trim()){
  const options=document.createElement('button');options.type='button';options.className='ov-style-options-button';options.textContent='옵션 재고';options.setAttribute('aria-label',row.style_code+' 옵션 재고 보기');
  options.onclick=()=>{if(current())void ovOpenStyleOptions(row,ticket,refresh,includeZero());};controls.append(options);
 }
 ov63UpdateOption(card,row,available);
 return card;
}

// V82 — group exact sample style codes before page slicing. Inventory IDs remain the rental units.
const OV82_PAGE=30;
function ov82StyleKey(row){return typeof row.style_code==='string'&&row.style_code.trim()?JSON.stringify(['style',row.style_code]):JSON.stringify(['row',String(row.id)]);}
function ov82GroupRows(rows,sort){
 const map=new Map();
 for(const row of rows){
  const key=ov82StyleKey(row);
  if(!map.has(key))map.set(key,{key,rows:[],total:0});
  const g=map.get(key);g.rows.push(row);g.total+=Number(row.quantity)||0;
 }
 const groups=[...map.values()];
 if(sort==='qty_asc'||sort==='qty_desc')groups.sort((a,b)=>(a.total-b.total)*(sort==='qty_asc'?1:-1));
 return groups;
}
// Hydrate visible inventory rows only. Restore their planned display order after querying by ID.
async function ov87HydrateOptions(selected,type,filters,current){
 const found=new Map();
 for(let i=0;i<selected.length;i+=100){
  if(!current())return null;
  const subset=selected.slice(i,i+100),ids=subset.map(r=>r.id),expected=new Map(subset.map(r=>[r.id,r]));
  const {data,error}=await ovInventoryQuery(type,filters).in('id',ids).range(0,99);
  if(!current())return null;
  if(error)throw Error(error.message||'상품 옵션 조회 실패');
  if(!Array.isArray(data)||data.length!==subset.length)throw Error('조회 중 상품 옵션이 변경되었습니다. 다시 조회해주세요.');
  for(const row of data){
   const old=expected.get(row.id);
   if(!old||found.has(row.id)||row.item_type!==type||ov82StyleKey(row)!==ov82StyleKey(old)||ov82ColorKey(row)!==ov82ColorKey(old)||String(row.size??'')!==String(old.size??'')||Number(row.quantity)!==Number(old.quantity)||row.name!==old.name)throw Error('조회 중 상품 옵션이 변경되었습니다. 다시 조회해주세요.');
   found.set(row.id,row);
  }
 }
 return found;
}
async function ov82ReadPage(filters,page,current){
 // Only fetch the lightweight index for all matching options; hydrate the visible styles.
 const index=await ovCollectInventory(filters,current,()=>{},'sample','id,style_code,name,quantity,color,color_code,size');
 if(index===null||!current())return null;
 const all=ov82GroupRows(index,filters.sort),count=all.length;
 page=Math.max(0,Math.min(page,Math.ceil(count/OV82_PAGE)-1));
 const groups=all.slice(page*OV82_PAGE,(page+1)*OV82_PAGE),selected=groups.flatMap(g=>g.rows);
 const found=await ov87HydrateOptions(selected,'sample',filters,current);
 if(found===null||!current())return null;
 for(const group of groups)group.rows=group.rows.map(r=>found.get(r.id));
 return {groups,data:groups.flatMap(g=>g.rows),count,totalOptions:ov84OptionGroups(index).length,page};
}
const OV82_SIZES=['XXXS','XXS','XS','S','M','L','XL','XXL','XXXL','OS','FREE'];
const ov82Compare=new Intl.Collator('ko-KR',{numeric:true,sensitivity:'base'});
function ov82SizeRank(value){const n=OV82_SIZES.indexOf(String(value??'').trim().toUpperCase());return n<0?OV82_SIZES.length:n;}
function ov82ColorKey(row){
 const code=String(row.color_code??'').trim().toUpperCase();
 const name=String(row.color??'').trim().toUpperCase();
 // A conflicting color name never borrows another color's photographs.
 return JSON.stringify([code,name]);
}
function ov82ColorOptions(rows){
 const colors=new Map();
 for(const row of rows){
  const key=ov82ColorKey(row);
  if(!colors.has(key))colors.set(key,{key,label:[row.color||row.color_code||'색상 미등록',row.color&&row.color_code&&row.color!==row.color_code?row.color_code:null].filter(Boolean).join(' · '),rows:[]});
  colors.get(key).rows.push(row);
 }
 for(const color of colors.values())color.rows.sort((a,b)=>ov82SizeRank(a.size)-ov82SizeRank(b.size)||ov82Compare.compare(a.size??'',b.size??'')||ov82Compare.compare(String(a.id),String(b.id)));
 return [...colors.values()].sort((a,b)=>ov82Compare.compare(a.label,b.label)||ov82Compare.compare(a.key,b.key));
}
// V87 — table uses the same style/color/size order as the grouped gallery, before pagination.
const OV87_TABLE_TARGET=50;
function ov87OrderedStyles(rows,sort){
 return ov82GroupRows(rows,sort).map(group=>({key:group.key,colors:ov82ColorOptions(group.rows)}));
}
function ov87OrderedRows(rows,sort){
 return ov87OrderedStyles(rows,sort).flatMap(group=>group.colors.flatMap(color=>color.rows));
}
function ov87TablePages(rows,sort,target=OV87_TABLE_TARGET){
 const pages=[];let page=[];
 const flush=()=>{if(page.length){pages.push(page);page=[];}};
 const add=block=>{if(page.length&&page.length+block.length>target)flush();page.push(...block);if(page.length>=target)flush();};
 // Prefer to keep a complete style together. Only split an unusually large style at color boundaries.
 // A single color's size rows never span pages, even if there are more than 50 registered rows.
 for(const group of ov87OrderedStyles(rows,sort)){
  const ordered=group.colors.flatMap(color=>color.rows);
  if(ordered.length<=target)add(ordered);
  else{
   flush();
   for(const color of group.colors)add(color.rows);
  }
 }
 flush();
 return pages;
}
async function ov87ReadTablePage(type,filters,page,current){
 const index=await ovCollectInventory(filters,current,()=>{},type,'id,style_code,name,quantity,color,color_code,size');
 if(index===null||!current())return null;
 const pages=ov87TablePages(index,filters.sort),pageCount=Math.max(1,pages.length);
 page=Math.max(0,Math.min(page,pageCount-1));
 const selected=pages[page]||[];
 const found=await ov87HydrateOptions(selected,type,filters,current);
 if(found===null||!current())return null;
 return {data:selected.map(row=>found.get(row.id)),count:index.length,pageCount,page};
}
function ov82Preferred(rows,available,size){
 const same=size==null?[]:rows.filter(r=>String(r.size??'')===String(size));
 const pool=same.length?same:rows;
 return pool.find(r=>(available.get(r.id)||0)>0&&ov63CanPick(r))||pool.find(ov63CanPick)||pool[0];
}
function ov82SizeLabel(row,others){
 const size=row.size||'사이즈 미등록',duplicates=others.filter(r=>String(r.size??'')===String(row.size??''));
 if(duplicates.length<=1)return size;
 const detail=[row.location,row.barcode||row.sku].filter(Boolean).join(' · ');
 return size+' · '+(detail?detail+' · ':'')+(duplicates.findIndex(r=>r.id===row.id)+1)+'번';
}
// V84 — collapse duplicate registered rows into one visible color/size option.
// No inventory, barcode, quantity, or historical rental row is merged or deleted.
function ov84OptionKey(row){
 const size=ov73Key(row.size),color=ov82ColorKey(row);
 if(!ov73Text(row.style_code)||!size||!(ov73Text(row.color_code)||ov73Text(row.color)))return JSON.stringify(['row',String(row.id)]);
 return JSON.stringify(['option',row.style_code,color,size]);
}
function ov84OptionGroups(rows){
 const grouped=new Map();
 for(const row of rows){
  const key=ov84OptionKey(row);
  if(!grouped.has(key))grouped.set(key,{key,size:ov73Text(row.size)||'사이즈 미등록',rows:[]});
  grouped.get(key).rows.push(row);
 }
 return [...grouped.values()];
}
function ov84GroupEligible(group){return group.rows.some(ov63CanPick);}
function ov84GroupPicked(group,target){return group.rows.some(r=>ov63CanPick(r)&&target.has(r.id));}
function ov84SetGroups(groups,checked,target,available){
 for(const group of groups){
  if(!checked){for(const row of group.rows)target.delete(row.id);continue;}
  if(!ov84GroupEligible(group)||ov84GroupPicked(group,target))continue;
  const row=ov82Preferred(group.rows.filter(ov63CanPick),available);
  if(row)target.set(row.id,{...row,wanted:1});
 }
}
function ov84GroupStock(group,available){
 if(!ov84GroupEligible(group))return '품절';
 const n=ovStyleBalance(group.rows,available).available;
 return n===null?'조회 불가':'오늘 '+n+'개';
}
function ov84DraftIssue(rows,selected,quantities){
 const byId=new Map(rows.map(row=>[row.id,row]));
 for(const id of selected){
  const row=byId.get(id),n=quantities.get(id);
  if(!row||ov73Quantity(row)===null||!Number.isSafeInteger(n)||n<1||n>Number(row.quantity))return true;
 }
 return false;
}
function ov84ApplyStyleDraft(rows,selected,quantities,target){
 if(ov84DraftIssue(rows,selected,quantities))throw Error('대여 수량을 1개 이상, 보유 수량 이내로 확인해주세요.');
 for(const row of rows){
  if(!selected.has(row.id)||!ov63CanPick(row)){target.delete(row.id);continue;}
  const old=target.get(row.id);target.set(row.id,{...row,wanted:quantities.get(row.id),due34:old?.due34,open34:old?.open34});
 }
}

function ov82StyleCard(group,availableMap,{refresh,current,ticket,includeZero,queuePhoto,styleSelection}){
 const card=document.createElement('article');card.className='ov63-card ov82-card ov83-card ov84-card';card.dataset.ov82Style=group.key;
 const rows=group.rows,colors=ov82ColorOptions(rows),optionGroups=ov84OptionGroups(rows),duplicateGroups=optionGroups.filter(g=>g.rows.length>1);
 let available=availableMap;
 let selected=rows.find(r=>r.id===styleSelection.get(group.key))||ov82Preferred(colors.flatMap(c=>c.rows),available);
 let activeColor=colors.find(c=>c.key===ov82ColorKey(selected));
 const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
 const media=el('div','ov63-media'),details=el('div','ov63-card-info');card.append(media,details);
 const codeLine=el('div','ov63-code-line');details.append(codeLine);
 const editable=admin();
 function titleNode(cls){
  const n=el(editable?'button':'span',cls+(editable?' product-name-edit':''));
  if(editable){
   n.type='button';n.title='미리보기 중인 색상·사이즈 상품 정보 수정';
   n.onclick=()=>{if(current()&&admin()&&!document.querySelector('dialog[open]'))editItem('sample',selected,refresh);};
  }
  return n;
 }
 const code=titleNode('ov63-code'),season=el('span','ov63-season'),name=titleNode('ov63-name');codeLine.append(code,season);details.append(name);
 const summary=el('p','ov82-summary');details.append(summary);
 if(duplicateGroups.length){const warning=el('p','ov84-duplicate-note','동일 옵션 재고 '+duplicateGroups.length+'종 확인 필요');warning.title='동일 색상·사이즈에 여러 재고 항목이 등록되어 있습니다. 전체 옵션 재고에서 상세 확인할 수 있습니다.';details.append(warning);}
 const colorField=el('label','ov82-field'),colorSelect=el('select','ov82-select');
 colorSelect.setAttribute('aria-label','색상');colorField.append(el('span','','색상'),colorSelect);details.append(colorField);
 const colorNodes=new Map();
 for(const color of colors){const option=el('option','',color.label);option.value=color.key;colorSelect.append(option);colorNodes.set(color.key,option);}
 const sizeSection=el('section','ov83-size-section'),sizeHead=el('div','ov83-size-head'),sizeTitle=el('span','','사이즈별 대여 선택');
 const allLabel=el('label','ov83-all-label'),allPick=el('input','ov83-all-pick');allPick.type='checkbox';allPick.setAttribute('aria-label','현재 색상의 표시된 옵션 전체 선택');
 allLabel.append(allPick,el('span','','색상 전체'));sizeHead.append(sizeTitle,allLabel);
 const sizeGrid=el('div','ov83-size-grid');sizeGrid.setAttribute('role','group');sizeGrid.setAttribute('aria-label','사이즈별 대여 선택과 재고');
 sizeSection.append(sizeHead,sizeGrid);details.append(sizeSection);
 const location=el('p','ov63-location');details.append(location);
 const currentOption=el('p','ov83-preview-option');details.append(currentOption);
 const stock=el('div','ov63-stock'),a=el('div','inventory-available'),total=el('div',''),av=el('strong',''),tv=el('strong','');
 a.append(el('span','','오늘 대여 가능'),av);total.append(el('span','','선택 옵션 보유'),tv);stock.append(a,total);details.append(stock);
 const controls=el('div','ov63-card-actions'),pickedSummary=el('span','ov83-picked');pickedSummary.setAttribute('aria-live','polite');controls.append(pickedSummary);card.append(controls);
 if(typeof selected.style_code==='string'&&selected.style_code.trim()){
  const options=el('button','ov-style-options-button','전체 옵션 재고');options.type='button';options.setAttribute('aria-label',selected.style_code+' 전체 옵션 재고 보기');
  options.onclick=()=>{if(current())void ovOpenStyleOptions(selected,ticket,refresh,includeZero());};controls.append(options);
 }
 let tiles=new Map();
 function sync(nextMap){
  if(nextMap)available=nextMap;
  const picked=optionGroups.filter(g=>ov84GroupPicked(g,cart));
  const count=picked.length;
  const wanted=rows.reduce((n,r)=>{const q=cart.get(r.id)?.wanted;return n+(ov63CanPick(r)&&Number.isSafeInteger(q)&&q>0?q:0);},0);
  card.classList.toggle('rental-selected',count>0);
  pickedSummary.textContent=count?'선택 '+count+'옵션 · '+wanted+'개':'선택 없음';
  pickedSummary.classList.toggle('is-picked',count>0);
  for(const color of colors){
   const n=ov84OptionGroups(color.rows).filter(g=>ov84GroupPicked(g,cart)).length;
   const label=color.label+(n?' (선택 '+n+')':'');
   const option=colorNodes.get(color.key);if(option.textContent!==label)option.textContent=label;
  }
  const eligible=ov84OptionGroups(activeColor.rows).filter(ov84GroupEligible),selectedCount=eligible.filter(g=>ov84GroupPicked(g,cart)).length;
  allPick.disabled=!eligible.length;allPick.checked=!!eligible.length&&selectedCount===eligible.length;allPick.indeterminate=selectedCount>0&&selectedCount<eligible.length;
  for(const {group:option,tile,preview,pick,status} of tiles.values()){
   const allowed=ov84GroupEligible(option),chosen=ov84GroupPicked(option,cart),active=option.rows.some(r=>r.id===selected.id);
   pick.disabled=!allowed;pick.checked=chosen;tile.classList.toggle('is-picked',chosen);tile.classList.toggle('is-active',active);
   preview.setAttribute('aria-pressed',String(active));status.textContent=ov84GroupStock(option,available);
   const balance=ovStyleBalance(option.rows,available);
   status.classList.toggle('is-muted',!allowed||balance.available===null||balance.available===0);
  }
  const active=optionGroups.find(g=>g.rows.some(r=>r.id===selected.id));
  const balance=ovStyleBalance(active.rows,available),value=ov63StockText(balance.available);av.textContent=value;
  av.classList.toggle('ov63-unavailable',value==='0');av.classList.toggle('ov63-unknown',value==='조회 불가');
  tv.textContent=String(balance.total);
  summary.textContent=colors.length+'색상 · '+optionGroups.length+'옵션 · 보유 '+ovStyleBalance(rows,available).total+'개';
 }
 function renderSizes(){
  tiles=new Map();sizeGrid.replaceChildren();
  for(const option of ov84OptionGroups(activeColor.rows)){
   const tile=el('div','ov83-size-tile'),preview=el('button','ov83-size-preview'),size=el('strong','',option.size),status=el('small','ov83-size-stock');
   preview.type='button';preview.title=option.size+' 옵션 미리보기';preview.setAttribute('aria-label',activeColor.label+' '+option.size+' 옵션 미리보기 및 재고');preview.append(size,status);
   if(option.rows.length>1){const note=el('small','ov84-size-note','재고 '+option.rows.length+'건');note.title='동일 색상·사이즈 재고 항목 확인 필요';preview.append(note);}
   const pickLabel=el('label','ov83-size-check'),pick=el('input','rental-pick ov83-size-pick');pick.type='checkbox';
   pick.setAttribute('aria-label',activeColor.label+' '+option.size+' 대여 목록 선택');pickLabel.title='대여 목록 선택 (사이즈당 1개 기본 선택)';pickLabel.append(pick);tile.append(preview,pickLabel);sizeGrid.append(tile);
   tiles.set(option.key,{group:option,tile,preview,pick,status});
   preview.onclick=()=>{if(current()&&!option.rows.some(r=>r.id===selected.id)){selected=ov82Preferred(option.rows,available);showRow();}};
   pick.onchange=()=>{
    if(!current()||!ov84GroupEligible(option)){sync();return;}
    ov84SetGroups([option],pick.checked,cart,available);
    sync();updateCartButton();
   };
  }
 }
 function showRow(initial=false){
  styleSelection.set(group.key,selected.id);
  code.textContent=selected.style_code||'품번 미등록';season.textContent=selected.season||'';name.textContent=selected.name||'상품명 미등록';
  if(editable)for(const title of [code,name])title.setAttribute('aria-label',title.textContent+' '+[selected.color,selected.size].filter(Boolean).join(' ')+' 상품 정보 수정');
  colorSelect.value=activeColor.key;
  location.textContent=[selected.category,selected.location?'보관 '+selected.location:null].filter(Boolean).join(' · ');location.hidden=!location.textContent;
  currentOption.textContent='현재 보기 · '+activeColor.label+' / '+(ov73Text(selected.size)||'사이즈 미등록');
  media.replaceChildren();
  const shown=selected;
  if(initial)Promise.resolve().then(()=>{if(card.isConnected&&current()&&selected===shown)renderImageDrop(media,shown,refresh,queuePhoto);});
  else renderImageDrop(media,shown,refresh);
  sync();
 }
 colorSelect.onchange=()=>{
  if(!current())return;
  const next=colors.find(c=>c.key===colorSelect.value);if(!next)return;
  activeColor=next;selected=ov82Preferred(next.rows,available,selected.size);renderSizes();showRow();
 };
 allPick.onchange=()=>{
  if(!current()){sync();return;}
  // Applies only to visible options of the selected color; other colors and filters remain untouched.
  ov84SetGroups(ov84OptionGroups(activeColor.rows),allPick.checked,cart,available);sync();updateCartButton();
 };
 card.ov82Sync=sync;
 renderSizes();showRow(true);return card;
}

// V67 — exact barcode/SKU/style lookup across inventory types; selection only, no rental mutation.
const OV67_FIELDS=Object.freeze(['barcode','sku','style_code']);
const OV67_LIMIT=100;
function ov67Codes(input){
 const raw=String(input??'').trim();
 if(!raw||raw.length>128||/[\u0000-\u001f\u007f]/.test(raw))throw Error('바코드, SKU 또는 품번을 1~128자로 입력해주세요.');
 const normalized=raw.normalize('NFKC');
 if(normalized.length>128)throw Error('코드가 너무 깁니다.');
 return [...new Set([raw,normalized,normalized.toUpperCase()])];
}
async function ov67ReadCode(input,current){
 const codes=ov67Codes(input),matches=new Map();
 const results=await Promise.all(OV67_FIELDS.flatMap(field=>codes.map(async code=>{
  const result=await db.from('inventory').select('*').in('item_type',['sample','prop']).is('deleted_at',null).eq(field,code).order('id',{ascending:true}).limit(OV67_LIMIT+1);
  return {field,code,...result};
 })));
 if(!current())return null;
 for(const {field,code,data,error} of results){
  if(error)throw Error(error.message||'상품 코드 조회 실패');
  if(!Array.isArray(data))throw Error('상품 조회 결과를 확인할 수 없습니다.');
  if(data.length>OV67_LIMIT)throw Error('일치하는 옵션이 너무 많습니다. SKU 또는 바코드를 입력해주세요.');
  for(const row of data){
   if(!row.id||row.deleted_at!=null||!['sample','prop'].includes(row.item_type)||String(row[field]??'')!==code)throw Error('상품 식별 정보 오류');
   if(!matches.has(row.id))matches.set(row.id,{row,fields:new Set()});
   matches.get(row.id).fields.add(field);
  }
 }
 if(matches.size>OV67_LIMIT)throw Error('일치하는 옵션이 너무 많습니다. SKU 또는 바코드를 입력해주세요.');
 return [...matches.values()].sort((a,b)=>{
  const rank=m=>m.fields.has('barcode')?0:m.fields.has('sku')?1:2;
  return rank(a)-rank(b)||String(a.row.style_code??'').localeCompare(String(b.row.style_code??''),'ko',{numeric:true})||String(a.row.color??'').localeCompare(String(b.row.color??''),'ko')||String(a.row.size??'').localeCompare(String(b.row.size??''),'ko',{numeric:true})||String(a.row.id).localeCompare(String(b.row.id));
 });
}
function ov67CanSelect(row){const qty=Number(row?.quantity);return Number.isSafeInteger(qty)&&qty>0;}
function ov67Add(row,target){
 if(target.has(row.id)||!ov67CanSelect(row))return false;
 target.set(row.id,{...row,wanted:1});return true;
}
async function ov67OpenCodeSearch(refresh){
 if(!profile?.is_active||document.querySelector('dialog[open]'))return;
 const ticket=epoch,user=profile.id,d=document.createElement('dialog');
 d.className='ov67-code-dialog';d.setAttribute('aria-labelledby','ov67Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov67Title">상품 코드 빠른 검색</h2><p>샘플 · 소품 통합 검색</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov67-body"><div class="ov67-search-box"><form data-lookup-form><label for="ov67Code">바코드 / SKU / 품번</label><div class="ov67-search-row"><input id="ov67Code" type="search" maxlength="128" placeholder="코드를 입력하거나 스캔 후 Enter" autocomplete="off" autocapitalize="off" spellcheck="false" autofocus required><button class="primary" type="submit">검색</button></div></form>
 <label class="ov67-auto"><input type="checkbox" data-auto>정확히 1개 일치하면 대여 선택에 바로 추가</label><p class="ov67-hint">키보드 입력 방식 바코드 스캐너를 사용할 수 있습니다. 대여 신청 전에는 재고가 변경되지 않습니다.</p></div>
 <p data-result-label class="ov67-result-label" role="status" aria-live="polite">코드를 입력해주세요.</p><div data-results class="ov67-results"></div></div>
 <div class="ov-detail-footer"><p data-selection role="status" aria-live="polite"></p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>닫기</button><button type="button" class="primary" data-picks>선택 목록 보기</button></div></div>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),input=q('#ov67Code'),form=q('[data-lookup-form]'),out=q('[data-results]'),label=q('[data-result-label]'),auto=q('[data-auto]'),picks=q('[data-picks]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true;
 let seq=0,loader=null,busy=false;
 const kinds={barcode:'바코드',sku:'SKU',style_code:'품번'};
 function status(message,error=false){label.textContent=message;label.classList.toggle('is-error',error);}
 function sync(){q('[data-selection]').textContent='전체 대여 선택 '+cart.size.toLocaleString('ko-KR')+'개 옵션';picks.disabled=!cart.size;}
 function focusScan(){if(alive()){input.focus();input.select();}}
 function close(goNext=false){
  if(!alive())return;
  seq++;loader?.disconnect();d.close();d.remove();updateCartButton();
  if(goNext)void ov64OpenPicks(refresh);
  else Promise.resolve().then(refresh).catch(console.warn);
 }
 q('.ov-detail-x').onclick=q('[data-close]').onclick=()=>close();d.oncancel=e=>{e.preventDefault();close()};picks.onclick=()=>close(true);sync();focusScan();
 async function search(){
  if(!alive())return;
  const value=input.value,token=++seq,current=()=>alive()&&token===seq;
  const autoAdd=auto.checked;
  busy=true;loader?.disconnect();out.replaceChildren();status('상품 코드를 확인 중…');
  try{
   const matches=await ov67ReadCode(value,current);
   if(!current()||matches===null)return;
   if(!matches.length){status('일치하는 상품이 없습니다. 바코드·SKU·품번을 확인해주세요.');return;}
   const avail=await ovStyleAvailability(matches.map(m=>m.row),current);
   if(!current()||avail===null)return;
   let message=matches.length+'개 옵션 일치';
   if(matches.length===1&&autoAdd){
    const row=matches[0].row;
    if(cart.has(row.id))message+=' · 이미 선택한 상품입니다.';
    else if(ov67Add(row,cart)){updateCartButton();message+=' · 대여 선택에 추가했습니다.';}
    else message+=' · 보유 수량 0 또는 재고 확인 필요';
   }else if(matches.length>1)message+=' · 색상과 사이즈를 확인하고 선택해주세요.';
   if(avail.failed)message+=' · 일부 오늘 가용 수량 조회 불가';
   status(message);
   const list=document.createElement('div');list.className='ov67-result-list';out.append(list);
   loader=ov63PhotoLoader(()=>current()&&list.isConnected);
   for(const match of matches){
    const row=match.row,item=document.createElement('article');item.className='ov67-item';item.dataset.id=row.id;
    const location=String(row.location??'').trim(),stock=Number(row.quantity);
    item.innerHTML=`<div class="ov67-photo" aria-label="상품 이미지"></div><div class="ov67-info"><div class="ov67-meta"><span>${esc(row.item_type==='sample'?'샘플':'소품')}</span><span>${esc([...match.fields].map(f=>kinds[f]).join(' · '))} 일치</span></div><strong>${esc(row.name||'상품명 미등록')}</strong><span>${esc([row.style_code,row.season,row.color||row.color_code,row.size].filter(Boolean).join(' · ')||'옵션 미등록')}</span><small>SKU: ${esc(row.sku||'—')} · 바코드: ${esc(row.barcode||'—')}</small><small class="ov67-location">보관 위치: ${esc(location||'미등록')}</small></div><div class="ov67-stock"><div><span>총 보유</span><strong>${Number.isSafeInteger(stock)&&stock>=0?esc(stock):'—'}</strong></div><div><span>오늘 가용</span><strong>${avail.result.has(row.id)?esc(avail.result.get(row.id)):'—'}</strong></div></div><button type="button" class="ov67-select"></button>`;
    const photo=item.querySelector('.ov67-photo'),button=item.querySelector('.ov67-select');
    function renderButton(){
     const chosen=cart.has(row.id),allowed=ov67CanSelect(row);
     button.textContent=chosen?'선택 해제':allowed?'대여 선택':'선택 불가';button.disabled=!chosen&&!allowed;
     button.setAttribute('aria-pressed',String(chosen));button.setAttribute('aria-label',(row.name||'상품')+' '+button.textContent);
     item.classList.toggle('is-selected',chosen);
    }
    renderButton();button.onclick=()=>{
     if(!current()||busy)return;
     if(cart.has(row.id)){cart.delete(row.id);status('선택을 해제했습니다.');}
     else if(ov67Add(row,cart))status('대여 선택에 추가했습니다.');
     updateCartButton();renderButton();sync();focusScan();
    };
    list.append(item);photo.textContent='미등록';
    if(ov58Ordered(row).length)loader.queue(photo,()=>void ov58Paint(photo,row,()=>current()&&photo.isConnected));
   }
   sync();
  }catch(e){if(current())status('검색 실패: '+(e.message||String(e)),true);}
  finally{if(current()){busy=false;if(input.value===value)focusScan();}}
 }
 form.onsubmit=e=>{e.preventDefault();void search()};
}

// V73 — read-only product data quality worklist. Corrections use the existing editor.
const OV73_ISSUES=Object.freeze({
 barcode_dup:['바코드 중복','duplicate'],sku_dup:['SKU 중복','duplicate'],option_dup:['품번·색상코드·사이즈 중복','duplicate'],
 category_wrong:['카테고리 불일치','category'],category_missing:['카테고리 미등록','category'],unknown_code:['품번 체계 확인','category'],
 style_missing:['품번 미등록','missing'],barcode_missing:['바코드 미등록','missing'],sku_missing:['SKU 미등록','missing'],location_missing:['보관 위치 미등록','missing'],name_missing:['상품명 미등록','missing'],season_missing:['시즌 미등록','missing'],color_code_missing:['색상코드 미등록','missing'],size_missing:['사이즈 미등록','missing'],qty_invalid:['보유 수량 확인','missing']
});
const OV73_PAGE=40;
function ov73Text(value){return String(value??'').trim();}
function ov73Key(value){return ov73Text(value).normalize('NFKC').toUpperCase();}
function ov73Quantity(row){
 const value=row.quantity;
 if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))return null;
 const n=Number(value);return Number.isSafeInteger(n)&&n>=0?n:null;
}
function ov73Analyze(type,rows){
 const maps={barcode:new Map(),sku:new Map(),option:new Map()};
 function add(map,key,row){if(!key)return;const prior=map.get(key);if(prior)prior.push(row.id);else map.set(key,[row.id]);}
 function optionKey(row){const values=[row.style_code,row.color_code,row.size].map(ov73Key);return values.every(Boolean)?JSON.stringify(values):'';}
 for(const row of rows){
  add(maps.barcode,ov73Key(row.barcode),row);add(maps.sku,ov73Key(row.sku),row);
  if(type==='sample')add(maps.option,optionKey(row),row);
 }
 return rows.map(row=>{
  const issues=[],expected=type==='sample'?ovStyleType(row.style_code):null;
  function mark(code,detail=''){issues.push({code,detail});}
  for(const key of ['barcode','sku']){
   const val=ov73Key(row[key]),count=maps[key].get(val)?.length||0;
   if(count>1)mark(key+'_dup',ov73Text(row[key])+' · 전체 '+count+'개 옵션');
   if(!val)mark(key+'_missing');
  }
  if(type==='sample'){
   const count=maps.option.get(optionKey(row))?.length||0;
   if(count>1)mark('option_dup',[(row.style_code??''),(row.color_code??''),(row.size??'')].join(' / ')+' · 전체 '+count+'개 옵션');
   if(!ov73Text(row.style_code))mark('style_missing');
   else if(!expected)mark('unknown_code','등록된 OV 품번 체계에서 복종을 확인할 수 없음');
   if(!ov73Text(row.category))mark('category_missing',expected?'품번 기준 '+expected.category+' ('+expected.code+')':'');
   else if(expected&&ov73Text(row.category)!==expected.category)mark('category_wrong',ov73Text(row.category)+' → 품번 기준 '+expected.category+' ('+expected.code+')');
   for(const k of ['season','color_code','size'])if(!ov73Text(row[k]))mark(k+'_missing');
  }
  for(const k of ['name','location'])if(!ov73Text(row[k]))mark(k+'_missing');
  if(ov73Quantity(row)===null)mark('qty_invalid');
  return {row,issues,expected:expected?.category||''};
 });
}
function ov73Scope(entries,includeZero){return entries.filter(e=>includeZero||ov73Quantity(e.row)!==0);}
function ov73Stats(entries){
 const stats={total:entries.length,attention:0,duplicate:0,category:0,missing:0};
 for(const e of entries){
  if(!e.issues.length)continue;
  stats.attention++;
  for(const group of ['duplicate','category','missing'])if(e.issues.some(i=>OV73_ISSUES[i.code][1]===group))stats[group]++;
 }
 return stats;
}
function ov73Matches(entry,group,code,term){
 if(group!=='all'&&!entry.issues.length)return false;
 if(['duplicate','category','missing'].includes(group)&&!entry.issues.some(i=>OV73_ISSUES[i.code][1]===group))return false;
 if(code&&!entry.issues.some(i=>i.code===code))return false;
 const row=entry.row,hay=ov73Key([row.name,row.style_code,row.sku,row.barcode,row.season,row.color,row.color_code,row.size,row.category,row.location,entry.expected,...entry.issues.map(i=>OV73_ISSUES[i.code][0])].join(' '));
 return ov73Key(term).split(/\s+/).filter(Boolean).every(word=>hay.includes(word));
}
function ov73WorkbookRows(type,entries){
 return [['구분','품번','상품명','시즌','색상','색상코드','사이즈','SKU','바코드','현재 카테고리','품번 기준 카테고리','보관 위치','총 보유 수량','점검 항목','상세 확인'],...entries.map(e=>{
  const r=e.row;
  return [type==='sample'?'샘플':'소품',String(r.style_code??''),String(r.name??''),String(r.season??''),String(r.color??''),String(r.color_code??''),String(r.size??''),String(r.sku??''),String(r.barcode??''),String(r.category??''),e.expected,String(r.location??''),ov73Quantity(r)??'',e.issues.map(i=>OV73_ISSUES[i.code][0]).join(' / '),e.issues.filter(i=>i.detail).map(i=>OV73_ISSUES[i.code][0]+': '+i.detail).join('\n')];
 })];
}
async function ov73OpenQuality(type,ticket,refresh){
 if(!admin()||profile?.is_active!==true||ticket!==epoch||document.querySelector('dialog[open]'))return;
 const user=profile.id,d=document.createElement('dialog');d.className='ov73-quality-dialog';d.setAttribute('aria-labelledby','ov73Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov73Title">상품 정보 점검</h2><p>${type==='sample'?'샘플':'소품'} · 전체 활성 상품 · 품번 체계 및 등록 정보 확인</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov73-body"><div class="ov73-stats" role="group" aria-label="점검 항목 바로가기"><button type="button" data-ov73-group="all" aria-pressed="false"><span>전체 옵션</span><strong data-ov73-total>—</strong></button><button type="button" data-ov73-group="attention" aria-pressed="true"><span>확인 필요</span><strong data-ov73-attention>—</strong></button><button type="button" data-ov73-group="duplicate" aria-pressed="false"><span>식별 중복</span><strong data-ov73-duplicate>—</strong></button>${type==='sample'?'<button type="button" data-ov73-group="category" aria-pressed="false"><span>분류 확인</span><strong data-ov73-category>—</strong></button>':''}<button type="button" data-ov73-group="missing" aria-pressed="false"><span>정보 확인</span><strong data-ov73-missing>—</strong></button></div>
 <div class="ov73-toolbar"><input type="search" data-ov73-search placeholder="상품명 / 품번 / 바코드 / SKU / 보관 위치" aria-label="점검 상품 검색" autocomplete="off"><select data-ov73-issue aria-label="점검 항목"><option value="">전체 점검 항목</option>${Object.entries(OV73_ISSUES).filter(([key,v])=>type==='sample'||(!['option_dup','style_missing','season_missing','color_code_missing','size_missing'].includes(key)&&v[1]!=='category')).map(([key,v])=>`<option value="${key}">${v[0]}</option>`).join('')}</select><label class="ov73-zero"><input type="checkbox" data-ov73-zero>품절 상품 포함</label><button type="button" class="editor-secondary" data-ov73-reload>다시 점검</button></div>
 <div class="ov73-hint">중복은 현재 구분의 전체 활성 옵션(보유 0 포함)을 비교합니다. 한 상품에 여러 확인 항목이 있을 수 있으며, 자동 수정하지 않습니다.${type==='sample'?' 카테고리는 상품명이 아닌 등록된 OV 품번 체계로만 확인합니다.':''}</div>
 <p data-ov73-status class="ov73-status" role="status" aria-live="polite">상품 조회 중…</p><div class="ov73-table-wrap" tabindex="0" role="region" aria-label="상품 점검 목록"><table class="ov73-table"><thead><tr><th scope="col">상품 / 옵션</th><th scope="col">바코드 / SKU</th><th scope="col">카테고리 / 위치</th><th scope="col">보유</th><th scope="col">확인할 정보</th><th scope="col">수정</th></tr></thead><tbody data-ov73-list></tbody></table><p data-ov73-empty hidden>조건에 해당하는 상품이 없습니다.</p></div><div class="ov73-pagination"><button type="button" class="editor-secondary" data-ov73-prev disabled>이전</button><span data-ov73-page>—</span><button type="button" class="editor-secondary" data-ov73-next disabled>다음</button></div></div>
 <div class="ov-detail-footer"><p>점검표는 수정용 재고 업로드 양식이 아닙니다.</p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-ov73-close>닫기</button><button type="button" class="primary" data-ov73-export disabled>현재 점검 결과 엑셀</button></div></div>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),list=q('[data-ov73-list]'),search=q('[data-ov73-search]'),issue=q('[data-ov73-issue]'),zero=q('[data-ov73-zero]'),reload=q('[data-ov73-reload]'),status=q('[data-ov73-status]'),exporter=q('[data-ov73-export]'),prev=q('[data-ov73-prev]'),next=q('[data-ov73-next]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true&&admin();
 let entries=[],visible=[],group='attention',page=0,busy=false,editing=false,ready=false;
 const groups=['all','attention','duplicate',...(type==='sample'?['category']:[]),'missing'];
 function say(text,error=false){status.textContent=text;status.classList.toggle('is-error',error);}
 function summary(){
  const stats=ov73Stats(ov73Scope(entries,zero.checked));
  for(const k of ['total','attention','duplicate','category','missing']){const el=q('[data-ov73-'+k+']');if(el)el.textContent=ready?stats[k].toLocaleString('ko-KR'):'—';}
  for(const value of groups){const b=q('[data-ov73-group="'+value+'"]');b.disabled=busy||editing||!ready;b.setAttribute('aria-pressed',String(group===value&&!issue.value));}
  search.disabled=issue.disabled=zero.disabled=busy||editing||!ready;reload.disabled=busy||editing;exporter.disabled=busy||editing||!ready||!visible.length;
 }
 function close(){if(editing)return;d.close();d.remove();}
 q('.ov-detail-x').onclick=q('[data-ov73-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 async function openEditor(entry){
  if(!alive()||busy||editing||document.querySelector('#editor'))return;
  editing=true;summary();say('최신 상품 정보를 조회 중…');
  try{
   const {data,error}=await db.from('inventory').select('*').eq('id',entry.row.id).eq('item_type',type).is('deleted_at',null).maybeSingle();
   if(!alive())return;
   if(error)throw Error(error.message);if(!data||String(data.id)!==String(entry.row.id)||data.item_type!==type||data.deleted_at!=null)throw Error('상품 정보를 확인할 수 없습니다. 다시 점검해주세요.');
   editItem(type,data,async()=>{try{await refresh();}finally{if(alive())await load();}},{parent:d});
   say('상품 정보 수정 후 저장하면 점검 결과를 다시 조회합니다.');
  }catch(e){if(alive())say('상품 조회 실패: '+e.message,true);}
  finally{editing=false;if(alive())summary();}
 }
 function render(){
  if(!alive()||!ready)return;
  const pages=Math.max(1,Math.ceil(visible.length/OV73_PAGE));page=Math.max(0,Math.min(page,pages-1));list.replaceChildren();
  q('[data-ov73-empty]').hidden=visible.length>0;q('[data-ov73-page]').textContent=(page+1)+' / '+pages+' · '+visible.length.toLocaleString('ko-KR')+'개 옵션';prev.disabled=page===0;next.disabled=page>=pages-1;
  for(const entry of visible.slice(page*OV73_PAGE,(page+1)*OV73_PAGE)){
   const r=entry.row,tr=document.createElement('tr');
   const info=[r.style_code,r.season,r.color||r.color_code,r.size].filter(Boolean).join(' · ');
   tr.innerHTML=`<td><strong>${esc(r.name||'상품명 미등록')}</strong><small>${esc(info||'옵션 정보 미등록')}</small></td><td><small>바코드: ${esc(r.barcode||'—')}</small><small>SKU: ${esc(r.sku||'—')}</small></td><td><small>${esc(r.category||'미분류')}</small><small>${esc(r.location||'위치 미등록')}</small></td><td><strong>${ov73Quantity(r)??'—'}</strong></td><td>${entry.issues.length?entry.issues.map(i=>`<div class="ov73-flag"><span class="ov73-chip ov73-${OV73_ISSUES[i.code][1]}">${OV73_ISSUES[i.code][0]}</span>${i.detail?'<small>'+esc(i.detail)+'</small>':''}</div>`).join(''):'<span class="ov73-chip ov73-ok">확인 항목 없음</span>'}</td><td><button type="button" class="ov73-edit">상품 수정</button></td>`;
   tr.querySelector('button').onclick=()=>void openEditor(entry);list.append(tr);
  }
  summary();
 }
 function apply(){
  if(!alive()||!ready)return;
  visible=ov73Scope(entries,zero.checked).filter(e=>ov73Matches(e,group,issue.value,search.value));
  page=0;render();say('전체 활성 '+entries.length.toLocaleString('ko-KR')+'개 옵션 점검 · 현재 '+visible.length.toLocaleString('ko-KR')+'개 표시');
 }
 async function load(){
  if(!alive()||busy)return;busy=true;ready=false;entries=[];visible=[];list.replaceChildren();q('[data-ov73-empty]').hidden=true;prev.disabled=next.disabled=true;summary();
  say('전체 상품 정보를 조회 중…');
  try{
   const all=await ovCollectInventory({stock:'',sort:'name_asc'},alive,(done,total)=>{if(alive())say('상품 조회 '+done.toLocaleString('ko-KR')+' / '+total.toLocaleString('ko-KR'));},type);
   if(!alive()||all===null)return;entries=ov73Analyze(type,all);ready=true;apply();
  }catch(e){if(alive())say('상품 점검 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive())summary();}
 }
 for(const value of groups)q('[data-ov73-group="'+value+'"]').onclick=()=>{group=value;issue.value='';apply();};
 search.oninput=zero.onchange=apply;issue.onchange=()=>{if(issue.value)group='attention';apply();};reload.onclick=()=>void load();
 prev.onclick=()=>{if(!busy&&page>0){page--;render();q('.ov73-table-wrap').scrollTop=0;}};next.onclick=()=>{if(!busy&&(page+1)*OV73_PAGE<visible.length){page++;render();q('.ov73-table-wrap').scrollTop=0;}};
 exporter.onclick=()=>{
  if(!alive()||busy||editing||!ready||!visible.length)return;
  try{downloadWorkbook(xWorkbook(ov73WorkbookRows(type,visible),'상품 정보 점검',{columnWidths:[12,22,42,12,18,14,12,22,22,20,22,24,13,40,60],freezeHeader:true,filter:true}),'OV-'+(type==='sample'?'샘플':'소품')+'-상품정보점검-'+today()+'.xlsx');say(visible.length.toLocaleString('ko-KR')+'개 옵션의 점검표 다운로드를 시작했습니다.');}
  catch(e){say('엑셀 다운로드 실패: '+e.message,true);}
 };
 zero.checked=false;await load();
}

// V74 — print labels from existing unique codes. No writes to inventory or rental data.
const OV74_PATTERNS='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const OV74_MAX_LABELS=240,OV74_PAGE=30,OV74_MAX_COPIES=99;
function ov74Barcode(code){
 if(typeof code!=='string'||!code||code!==code.trim()||!/^[\x20-\x7e]+$/.test(code)||code.length>56)return null;
 // Code 128 B for printable ASCII, C for even numeric codes; don't alter leading zeros.
 const numeric=/^(?:\d\d)+$/.test(code);
 const values=[numeric?105:104,...(numeric?code.match(/../g).map(Number):Array.from(code,c=>c.charCodeAt(0)-32))];
 let sum=values[0];for(let i=1;i<values.length;i++)sum+=values[i]*i;
 values.push(sum%103,106);
 const modules=20+values.reduce((n,v)=>n+[...OV74_PATTERNS[v]].reduce((a,b)=>a+Number(b),0),0);
 // 10-module quiet zones at each side; keep each module at least 0.25 mm at 100%.
 const width=Math.min(83,modules*.36);if(width/modules<.25)return null;
 let x=10;const bars=[];
 for(const v of values){let black=true;for(const span of OV74_PATTERNS[v]){const w=Number(span);if(black)bars.push([x,w]);x+=w;black=!black;}}
 return {values,modules,width,bars};
}
function ov74Key(v){return String(v??'').trim().normalize('NFKC').toUpperCase();}
function ov74Index(rows){
 const index=new Map();
 for(const row of rows)for(const field of ['barcode','sku','style_code']){
  const key=ov74Key(row[field]);if(!key)continue;
  if(!index.has(key))index.set(key,new Set());index.get(key).add(String(row.id));
 }
 return index;
}
function ov74Candidate(row,index){
 const rejected=[];
 for(const field of ['barcode','sku']){
  const code=String(row[field]??'');if(!code.trim())continue;
  if(index.get(ov74Key(code))?.size!==1){rejected.push((field==='barcode'?'바코드':'SKU')+' 중복');continue;}
  const encoded=ov74Barcode(code);
  if(!encoded){rejected.push((field==='barcode'?'바코드':'SKU')+' 인쇄 규격 초과/지원 안 됨');continue;}
  return {field,code,encoded,warning:rejected.join(' · ')};
 }
 return {field:null,code:'',encoded:null,warning:rejected.join(' · ')||'바코드·SKU 미등록'};
}
function ov74Svg(encoded){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+encoded.modules+' 56" width="'+encoded.width.toFixed(2)+'mm" height="15mm" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Code 128"><rect width="'+encoded.modules+'" height="56" fill="white"/><g fill="black">'+encoded.bars.map(([x,w])=>'<rect x="'+x+'" y="0" width="'+w+'" height="56"/>').join('')+'</g></svg>';
}
function ov74Copies(value){if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))return null;const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=OV74_MAX_COPIES?n:null;}
function ov74Total(selected){let n=0;for(const v of selected.values())n+=v.copies;return n;}
function ov74Matches(entry,type,includeZero,onlySelected,selection,term){
 if(entry.row.item_type!==type||(onlySelected?!selection.has(String(entry.row.id)):!includeZero&&ov73Quantity(entry.row)===0))return false;
 const r=entry.row,hay=ov74Key([r.name,r.style_code,r.color,r.color_code,r.size,r.barcode,r.sku,r.location,r.season].join(' '));
 return ov74Key(term).split(/\s+/).filter(Boolean).every(w=>hay.includes(w));
}
function ov74PrintDocument(labels,day){
 const sheets=[];let cards=[];
 for(const {row,candidate,copies} of labels){
  if(!candidate.encoded||!ov74Copies(copies))throw Error('출력할 코드 또는 매수가 올바르지 않습니다.');
  const codeKind=candidate.field==='barcode'?'바코드':'SKU';
  const card='<article class="label"><div class="label-brand">OUTDOOR VOICES <span>'+esc(row.item_type==='sample'?'샘플':'소품')+'</span></div><strong class="label-name">'+esc(row.name||'상품명 미등록')+'</strong><div class="label-info">'+esc([row.style_code,row.color||row.color_code,row.size].filter(Boolean).join(' · ')||'옵션 정보 미등록')+'</div><div class="label-barcode">'+ov74Svg(candidate.encoded)+'</div><div class="label-code">'+codeKind+' · '+esc(candidate.code)+'</div><div class="label-location">'+esc(row.location?'위치 '+row.location:'위치 미등록')+'</div></article>';
  for(let i=0;i<copies;i++){cards.push(card);if(cards.length===12){sheets.push(cards);cards=[];}}
 }
 if(cards.length)sheets.push(cards);if(!sheets.length)throw Error('선택한 라벨이 없습니다.');
 const count=sheets.reduce((n,p)=>n+p.length,0);if(count>OV74_MAX_LABELS)throw Error('한 번에 최대 '+OV74_MAX_LABELS+'장까지 출력할 수 있습니다.');
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>OV 상품 바코드 라벨</title><style>'+
 '@page{size:A4 portrait;margin:8mm}*{box-sizing:border-box}body{margin:0;background:#e9edf2;color:#111;font-family:Arial,"Malgun Gothic",sans-serif}.tools{position:sticky;top:0;z-index:1;background:#fff;border-bottom:1px solid #dce1e8;padding:14px 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}.tools strong{font-size:16px}.tools small{color:#536075}.tools button{background:#2455db;color:#fff;border:0;border-radius:5px;padding:10px 18px;font-weight:bold;cursor:pointer}.tools button.secondary{background:#fff;color:#344054;border:1px solid #cdd3dd}.tools p{margin:0;font-size:13px;color:#536075}.sheet{width:210mm;min-height:297mm;margin:14px auto;padding:8mm;background:#fff;box-shadow:0 2px 12px #0002;display:grid;grid-template-columns:repeat(2,93mm);grid-auto-rows:42mm;column-gap:4mm;row-gap:3mm;align-content:start;justify-content:center}.label{width:93mm;height:42mm;border:.2mm solid #999;padding:2mm 3mm;overflow:hidden;display:flex;flex-direction:column;align-items:center;break-inside:avoid;page-break-inside:avoid}.label-brand{width:100%;font-size:8pt;font-weight:700;letter-spacing:.3pt;display:flex;justify-content:space-between;line-height:3.5mm}.label-brand span{font-weight:400;letter-spacing:0}.label-name{width:100%;font-size:9.5pt;line-height:3.5mm;min-height:3.5mm;max-height:7mm;overflow:hidden;overflow-wrap:anywhere;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.label-info,.label-location{font-size:8pt;line-height:3.5mm;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.label-barcode{display:flex;align-items:center;justify-content:center;height:15.5mm;width:100%;flex:none}.label-barcode svg{display:block;max-width:100%}.label-code{font-size:7pt;font-family:monospace;line-height:3.5mm;max-width:100%;white-space:nowrap}.label-location{line-height:3.5mm}@media print{body{background:white}.tools{display:none!important}.sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none;justify-content:center;break-after:page;page-break-after:always}.sheet:last-child{break-after:auto;page-break-after:auto}.label{border-color:#999}}@media screen and (max-width:800px){body{overflow-x:auto}.tools{min-width:320px}.sheet{margin:8px auto}}</style></head><body>'+
 '<header class="tools"><strong>상품 바코드 라벨 · '+count+'장 / '+sheets.length+'페이지</strong><button type="button" id="ov74Print">인쇄 / PDF 저장</button><button type="button" class="secondary" id="ov74Close">닫기</button><small>'+esc(day)+'</small><p>A4 일반 용지 · 실제 크기(100%) · 머리글/바닥글 해제 · 한 장 시험 인쇄 후 스캔 확인</p></header>'+
 sheets.map(p=>'<section class="sheet">'+p.join('')+'</section>').join('')+'</body></html>';
}
async function ov74ReadAll(current,progress){
 const rows=[];
 for(const type of ['sample','prop']){
  const part=await ovCollectInventory({stock:'',sort:'name_asc'},current,(n,total)=>progress(type,n,total),type);
  if(!current()||part===null)return null;
  rows.push(...part.map(row=>({...row,item_type:type})));
 }
 const ids=new Set();for(const row of rows){const id=String(row.id);if(ids.has(id))throw Error('상품 식별 정보가 중복됩니다. 다시 조회해주세요.');ids.add(id);}
 const index=ov74Index(rows);
 return rows.map(row=>({row,candidate:ov74Candidate(row,index)}));
}
async function ov74OpenLabels(type,ticket){
 if(!admin()||profile?.is_active!==true||ticket!==epoch||document.querySelector('dialog[open]'))return;
 const user=profile.id,d=document.createElement('dialog');d.className='ov74-dialog';d.setAttribute('aria-labelledby','ov74Title');
 d.innerHTML='<div class="ov-detail-header"><div><h2 id="ov74Title">상품 바코드 라벨</h2><p>'+(type==='sample'?'샘플':'소품')+' · 기존 식별 코드로 라벨 출력</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>'+
 '<div class="ov74-body"><section class="ov74-layout"><div><strong>A4 라벨 인쇄</strong><p>93 × 42mm · 2열 × 6행 · 12장/페이지</p><p>바코드 우선, 사용 불가하면 고유 SKU를 사용합니다. 샘플·소품의 바코드·SKU·품번을 함께 비교합니다. 선택은 검색·페이지 이동 후에도 유지됩니다.</p></div></section>'+
 '<div class="ov74-toolbar"><input data-ov74-search type="search" aria-label="라벨 상품 검색" placeholder="상품명 / 품번 / 바코드 / SKU / 위치"><label><input type="checkbox" data-ov74-zero>품절 상품 포함</label><label><input type="checkbox" data-ov74-selected>선택만 보기</label><button type="button" class="editor-secondary" data-ov74-reload>다시 조회</button></div>'+
 '<p class="ov74-status" data-ov74-status role="status" aria-live="polite">상품 코드 조회 중…</p><div class="ov74-table-wrap"><table><thead><tr><th>선택</th><th>상품 / 옵션</th><th>출력 코드</th><th>보유</th><th>출력 매수</th></tr></thead><tbody data-ov74-list></tbody></table><p data-ov74-empty hidden>조건에 해당하는 상품이 없습니다.</p></div>'+
 '<div class="ov74-page"><button type="button" class="editor-secondary" data-ov74-prev disabled>이전</button><span data-ov74-page>—</span><button type="button" class="editor-secondary" data-ov74-next disabled>다음</button></div></div>'+
 '<div class="ov-detail-footer"><p data-ov74-count>선택 0개 · 라벨 0장</p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-ov74-clear disabled>선택 해제</button><button type="button" class="editor-secondary" data-ov74-close>닫기</button><button type="button" class="primary" data-ov74-preview disabled>인쇄 미리보기</button></div></div>';
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),list=q('[data-ov74-list]'),search=q('[data-ov74-search]'),zero=q('[data-ov74-zero]'),only=q('[data-ov74-selected]'),reload=q('[data-ov74-reload]'),status=q('[data-ov74-status]'),preview=q('[data-ov74-preview]'),clear=q('[data-ov74-clear]'),prev=q('[data-ov74-prev]'),next=q('[data-ov74-next]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true&&admin();
 let entries=[],visible=[],page=0,busy=false,ready=false,pendingWindow=null;const selected=new Map();
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function controls(){
  const total=ov74Total(selected);q('[data-ov74-count]').textContent='선택 '+selected.size+'개 옵션 · 라벨 '+total+'장'+(total?' · A4 '+Math.ceil(total/12)+'페이지':'');
  search.disabled=zero.disabled=only.disabled=busy||!ready;reload.disabled=busy;clear.disabled=busy||!selected.size;preview.disabled=busy||!ready||total<1||total>OV74_MAX_LABELS;prev.disabled=busy||page===0;next.disabled=busy||(page+1)*OV74_PAGE>=visible.length;
 }
 function close(){if(pendingWindow&&!pendingWindow.closed)try{pendingWindow.close();}catch{}d.close();d.remove();}
 q('.ov-detail-x').onclick=q('[data-ov74-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close();};
 function render(){
  if(!alive()||!ready)return;
  const pages=Math.max(1,Math.ceil(visible.length/OV74_PAGE));page=Math.max(0,Math.min(page,pages-1));list.replaceChildren();q('[data-ov74-empty]').hidden=visible.length>0;q('[data-ov74-page]').textContent=(page+1)+' / '+pages+' · '+visible.length+'개 옵션';
  for(const entry of visible.slice(page*OV74_PAGE,(page+1)*OV74_PAGE)){
   const {row:r,candidate:c}=entry,id=String(r.id),tr=document.createElement('tr'),chosen=selected.get(id);
   tr.innerHTML='<td><input type="checkbox" aria-label="'+esc((r.name||'상품')+' 라벨 선택')+'" data-ov74-check></td><td><strong>'+esc(r.name||'상품명 미등록')+'</strong><small>'+esc([r.style_code,r.color||r.color_code,r.size,r.location].filter(Boolean).join(' · '))+'</small></td><td>'+(c.field?'<span class="ov74-source">'+(c.field==='barcode'?'바코드':'SKU')+'</span><b>'+esc(c.code)+'</b>':'<span class="ov74-no-code">출력 불가</span>')+(c.warning?'<small class="ov74-warning">'+esc(c.warning)+'</small>':'')+'</td><td>'+esc(ov73Quantity(r)??'—')+'</td><td><input data-ov74-copies aria-label="'+esc((r.name||'상품')+' 라벨 매수')+'" type="number" min="1" max="99" step="1"></td>';
   const check=tr.querySelector('[data-ov74-check]'),copies=tr.querySelector('[data-ov74-copies]');check.checked=!!chosen;check.disabled=!c.encoded||busy;copies.value=String(chosen?.copies||1);copies.disabled=!chosen||busy;
   check.onchange=()=>{
    if(!alive()||busy||!c.encoded)return;
    if(check.checked){
     if(ov74Total(selected)>=OV74_MAX_LABELS){check.checked=false;say('최대 '+OV74_MAX_LABELS+'장까지 선택할 수 있습니다.',true);return;}
     selected.set(id,{entry,copies:1});copies.value='1';copies.disabled=false;
    }else{selected.delete(id);copies.disabled=true;if(only.checked){apply();return;}}
    controls();say('출력할 상품과 매수를 선택해주세요.');
   };
   copies.onchange=()=>{
    if(!alive()||busy||!selected.has(id))return;
    const prior=selected.get(id),n=ov74Copies(copies.value);
    if(n===null||ov74Total(selected)-prior.copies+n>OV74_MAX_LABELS){copies.value=String(prior.copies);say('상품당 1~99장, 전체 '+OV74_MAX_LABELS+'장까지 입력할 수 있습니다.',true);return;}
    selected.set(id,{entry,copies:n});controls();say('출력 매수를 변경했습니다.');
   };list.append(tr);
  }
  controls();
 }
 function apply(){
  if(!alive()||!ready)return;
  visible=entries.filter(e=>ov74Matches(e,type,zero.checked,only.checked,selected,search.value));page=0;render();
  say(visible.length+'개 옵션 · 출력 가능 '+visible.filter(e=>e.candidate.encoded).length+'개');
 }
 async function load(){
  if(!alive()||busy)return;busy=true;ready=false;list.replaceChildren();q('[data-ov74-empty]').hidden=true;controls();say('샘플·소품 전체 식별 코드 조회 중…');
  try{
   const all=await ov74ReadAll(alive,(t,n,total)=>{if(alive())say((t==='sample'?'샘플':'소품')+' 코드 조회 '+n+' / '+total);});
   if(!alive()||all===null)return;entries=all;selected.clear();ready=true;
  }catch(e){if(alive())say('코드 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive()){if(ready)apply();else controls();}}
 }
 search.oninput=zero.onchange=apply;only.onchange=()=>{if(only.checked)search.value='';apply();};
 reload.onclick=()=>{if(!selected.size||confirm('현재 라벨 선택을 해제하고 다시 조회할까요?'))void load();};
 clear.onclick=()=>{selected.clear();if(ready)apply();else controls();};
 prev.onclick=()=>{if(!busy&&page>0){page--;render();q('.ov74-table-wrap').scrollTop=0;}};
 next.onclick=()=>{if(!busy&&(page+1)*OV74_PAGE<visible.length){page++;render();q('.ov74-table-wrap').scrollTop=0;}};
 preview.onclick=async()=>{
  if(!alive()||busy||!ready||!selected.size||ov74Total(selected)>OV74_MAX_LABELS)return;
  const win=window.open('','_blank');if(!win){say('인쇄 미리보기 탭이 차단됐습니다. 팝업을 허용해주세요.',true);return;}
  function write(html){if(win.closed)return;win.document.open();win.document.write(html);win.document.close();}
  try{win.opener=null;write('<!doctype html><html lang="ko"><meta charset="utf-8"><title>라벨 확인 중</title><p>최신 상품 코드를 확인 중입니다…</p></html>');}
  catch(e){try{win.close();}catch{}say('인쇄 탭을 열 수 없습니다.',true);return;}
  pendingWindow=win;busy=true;controls();render();say('인쇄 전 최신 코드 및 중복 여부를 다시 확인 중…');
  try{
   const all=await ov74ReadAll(()=>alive()&&!win.closed,()=>{});
   if(!alive()){if(!win.closed)win.close();return;}if(win.closed||all===null){say('인쇄 미리보기가 닫혔습니다.');return;}
   const fresh=new Map(all.map(e=>[String(e.row.id),e])),labels=[];
   for(const [id,v] of selected){
    const e=fresh.get(id),old=v.entry.candidate;
    if(!e||e.row.item_type!==type||!e.candidate.encoded||e.candidate.field!==old.field||e.candidate.code!==old.code)throw Error('선택한 상품의 식별 코드가 변경되었거나 중복되었습니다. 다시 조회한 후 선택해주세요.');
    labels.push({row:e.row,candidate:e.candidate,copies:v.copies});
   }
   write(ov74PrintDocument(labels,today()));
   win.document.getElementById('ov74Print').onclick=()=>win.print();
   win.document.getElementById('ov74Close').onclick=()=>win.close();
   say('인쇄 미리보기를 열었습니다. 실제 크기(100%)에서 테스트 인쇄 후 사용해주세요.');
  }catch(e){
   if(!win.closed)try{write('<!doctype html><html lang="ko"><meta charset="utf-8"><title>라벨 출력 실패</title><p>'+esc(e.message||String(e))+'</p></html>');}catch{}
   if(alive())say('라벨 출력 실패: '+(e.message||String(e)),true);
  }finally{pendingWindow=null;busy=false;if(alive())render();}
 };
 zero.checked=false;only.checked=false;await load();
}

// V75 — storage location report. Read-only snapshots; never update inventory or rentals.
const OV75_PAGE=35,OV75_AVAIL_MAX=2000,OV75_PRINT_MAX=2000;
function ov75Time(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date());}
function ov75Location(row){
 const v=row.location;
 return v==null||v===''?{kind:'missing'}:{kind:'exact',value:String(v)};
}
function ov75GroupKey(row){return JSON.stringify(ov75Location(row));}
function ov75Search(row,term){
 const norm=v=>String(v??'').normalize('NFKC').toUpperCase().trim();
 const hay=norm([row.name,row.style_code,row.season,row.category,row.color,row.color_code,row.size,row.sku,row.barcode,row.location,ov68LocationLabel(ov75Location(row))].join(' '));
 return norm(term).split(/\s+/).filter(Boolean).every(w=>hay.includes(w));
}
function ov75Group(rows){
 const groups=new Map(),collator=new Intl.Collator('ko-KR',{numeric:true,sensitivity:'base'});
 for(const r of rows){
  const key=ov75GroupKey(r);
  if(!groups.has(key))groups.set(key,{key,location:ov75Location(r),rows:[]});
  groups.get(key).rows.push(r);
 }
 const rank=location=>location.kind==='missing'?2:!location.value.trim()?1:0;
 return [...groups.values()].sort((a,b)=>rank(a.location)-rank(b.location)||collator.compare(ov68LocationLabel(a.location),ov68LocationLabel(b.location))||String(a.location.value??'').localeCompare(String(b.location.value??''),'ko')).map(g=>{
  g.rows.sort((a,b)=>collator.compare(a.style_code??'',b.style_code??'')||collator.compare(a.name??'',b.name??'')||collator.compare(a.color_code??a.color??'',b.color_code??b.color??'')||collator.compare(a.size??'',b.size??'')||collator.compare(String(a.id),String(b.id)));
  return g;
 });
}
function ov75Availability(row,available){
 const qty=ov73Quantity(row),n=available.get(row.id);
 return qty!==null&&Number.isSafeInteger(n)&&n>=0&&n<=qty?n:null;
}
function ov75Totals(rows,available){
 let total=0,known=0,avail=0,availKnown=0,missing=0;
 for(const row of rows){
  const q=ov73Quantity(row),a=ov75Availability(row,available);
  if(q!==null){total+=q;known++;}
  if(a!==null){avail+=a;availKnown++;}
  if(!String(row.location??'').trim())missing++;
 }
 return {options:rows.length,total:known===rows.length&&Number.isSafeInteger(total)?total:null,known,available:availKnown===rows.length&&Number.isSafeInteger(avail)?avail:null,availKnown,missing};
}
function ov75ScopeFilters(mode,original){
 if(mode==='current')return {...original,location:original.location?{...original.location}:null};
 if(!['stock','all','zero'].includes(mode))throw Error('조회 범위를 확인해주세요.');
 return {stock:mode==='stock'?'yes':mode==='zero'?'no':'',sort:'code_asc'};
}
function ov75FilterLabel(filters){
 const labels=[];
 if(filters.season)labels.push('시즌 '+filters.season);
 if(filters.cat)labels.push('카테고리 '+(filters.cat==='__empty'?'미분류':filters.cat));
 if(filters.subtype)labels.push('복종 '+(OV_STYLE_TYPES[filters.subtype]?.[1]||filters.subtype));
 if(filters.date)labels.push('발매 '+filters.date);
 if(filters.term?.trim())labels.push('검색 '+filters.term.trim());
 const imageLabels={none:'이미지 미등록',drawing_only:'도식화만',drawing:'도식화 보유',product:'제품컷 보유',model:'모델컷 보유',official:'공식몰 미분류 컷'};
 if(filters.imageMode)labels.push(imageLabels[filters.imageMode]||filters.imageMode);
 labels.push(filters.stock==='yes'?'보유 상품만':filters.stock==='no'?'보유 수량 0만':'품절 포함');
 if(filters.location)labels.push(ov68LocationLabel(filters.location));
 return labels.join(' · ');
}
function ov75WorkbookRows(type,groups,available,snapshot,availableAt){
 const headers=['구분','위치 구분','보관 위치 (원본)','상품명','품번','시즌','카테고리','색상','색상코드','사이즈','SKU','바코드','총 보유 수량','오늘 대여 가능','가용 조회 상태','재고 조회 완료 (KST)','가용 조회 완료 (KST)'];
 return [headers,...groups.flatMap(g=>g.rows.map(r=>{
  const q=ov73Quantity(r),a=ov75Availability(r,available);
  return [type==='sample'?'샘플':'소품',ov68LocationLabel(g.location),String(r.location??''),String(r.name??''),String(r.style_code??''),String(r.season??''),String(r.category??''),String(r.color??''),String(r.color_code??''),String(r.size??''),String(r.sku??''),String(r.barcode??''),q??'',a??'',a!==null?'조회 완료':availableAt?'조회 불가':'미조회',snapshot,availableAt||''];
 }))];
}
function ov75PrintDocument(type,groups,available,snapshot,availableAt,scope){
 const all=groups.flatMap(g=>g.rows);
 if(!all.length||all.length>OV75_PRINT_MAX)throw Error('인쇄할 상품은 1~'+OV75_PRINT_MAX.toLocaleString('ko-KR')+'개 옵션이어야 합니다.');
 const total=ov75Totals(all,available),n=v=>v===null?'—':v.toLocaleString('ko-KR'),avText=r=>ov75Availability(r,available)??(availableAt?'조회 불가':'미조회');
 const body=groups.map(g=>{
  const t=ov75Totals(g.rows,available);
  return '<tr class="location"><td colspan="7"><strong>'+esc(ov68LocationLabel(g.location))+'</strong> · '+g.rows.length+'개 옵션 · 총 보유 '+n(t.total)+'개 · 오늘 대여 가능 '+(availableAt?n(t.available)+'개':'미조회')+'</td></tr>'+
   g.rows.map(r=>'<tr><td>'+esc(r.style_code||'—')+'</td><td>'+esc(r.name||'상품명 미등록')+'</td><td>'+esc([r.color||r.color_code,r.size].filter(Boolean).join(' / ')||'—')+'</td><td>'+esc(r.sku||'—')+'</td><td>'+esc(r.barcode||'—')+'</td><td class="num">'+esc(ov73Quantity(r)??'—')+'</td><td class="num">'+esc(avText(r))+'</td></tr>').join('');
 }).join('');
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>OV 위치별 재고 명세</title><style>'+
 '@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;background:#edeff3;color:#171717;font-family:Arial,"Malgun Gothic",sans-serif;font-size:10pt}.actions{position:sticky;top:0;background:white;display:flex;gap:8px;align-items:center;padding:12px 20px;border-bottom:1px solid #ddd;z-index:2}.actions button{background:#2455db;color:white;font-weight:700;border:0;padding:10px 16px;border-radius:5px;cursor:pointer}.actions button+button{background:white;color:#344054;border:1px solid #ccc}.report{width:min(1120px,100%);background:white;margin:12px auto;padding:18px;box-shadow:0 2px 8px #0001}h1{margin:0 0 6px;font-size:18pt}p{margin:4px 0;font-size:9pt;line-height:1.4;color:#455065}.summary{display:flex;flex-wrap:wrap;gap:18px;margin:12px 0;font-weight:700}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:9pt}thead{display:table-header-group}th,td{border:1px solid #cdd2da;padding:6px 7px;text-align:left;overflow-wrap:anywhere;vertical-align:top}th{background:#e9edf3;font-weight:700}th:nth-child(1){width:15%}th:nth-child(2){width:30%}th:nth-child(3){width:13%}th:nth-child(4){width:13%}th:nth-child(5){width:15%}th:nth-child(6),th:nth-child(7){width:7%}.num{text-align:center;white-space:normal}.location td{background:#edf3ff;color:#1945a5;font-size:9pt;font-weight:600;break-after:avoid;page-break-after:avoid}tr{break-inside:avoid;page-break-inside:avoid}tr.location{break-after:avoid;page-break-after:avoid}@media print{body{background:white}.actions{display:none!important}.report{width:auto;box-shadow:none;margin:0;padding:0}th,.location td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>'+
 '<div class="actions"><button id="ov75Print">인쇄 / PDF 저장</button><button id="ov75Close">닫기</button><span>A4 가로 · 실제 크기</span></div><main class="report"><h1>보관 위치별 재고 명세 · '+(type==='sample'?'샘플':'소품')+'</h1><p>'+esc(scope)+'</p><p>재고 조회 완료: '+esc(snapshot)+' KST'+(availableAt?' · 가용 조회 완료: '+esc(availableAt)+' KST':' · 오늘 대여 가능 미조회')+'</p><div class="summary"><span>위치 '+groups.length+'개</span><span>옵션 '+all.length+'개</span><span>총 보유 '+n(total.total)+'개</span><span>오늘 대여 가능 '+(availableAt?n(total.available)+'개':'미조회')+'</span></div><p>등록된 보관 위치와 총 보유 수량 기준입니다. 실제 현장 수량과 다를 수 있습니다. 오늘 대여 가능 수량은 조회 시점의 참고 자료이며, 미조회·조회 불가는 0이 아닙니다.</p><table><thead><tr><th>품번</th><th>상품명</th><th>색상 / 사이즈</th><th>SKU</th><th>바코드</th><th>총 보유</th><th>오늘 가용</th></tr></thead><tbody>'+body+'</tbody></table></main></body></html>';
}
async function ov75OpenReport(type,ticket,original){
 if(!bulkManager()||!profile?.is_active||ticket!==epoch||document.querySelector('dialog[open]'))return;
 const user=profile.id,d=document.createElement('dialog');d.className='ov75-dialog';d.setAttribute('aria-labelledby','ov75Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov75Title">보관 위치별 재고 명세</h2><p>${type==='sample'?'샘플':'소품'} · 위치별 실제 등록 정보와 재고 조회</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov75-body"><div class="ov75-toolbar"><select data-ov75-scope aria-label="조회 범위"><option value="current">현재 상품 목록 조건</option><option value="stock">전체 보유 상품</option><option value="all">전체 상품 (품절 포함)</option><option value="zero">품절 상품만</option></select><select data-ov75-location aria-label="보관 위치"><option value="">전체 보관 위치</option></select><input type="search" data-ov75-search aria-label="상품 검색" placeholder="상품명 / 품번 / 색상 / 바코드"><button type="button" data-ov75-reload class="editor-secondary">새로고침</button></div>
 <p data-ov75-scope-label class="ov75-scope-label"></p>
 <div class="ov75-summary"><div><span>보관 위치</span><strong data-ov75-groups>—</strong></div><div><span>상품 옵션</span><strong data-ov75-options>—</strong></div><div><span>총 보유 수량</span><strong data-ov75-total>—</strong></div><div><span>오늘 대여 가능</span><strong data-ov75-availability>미조회</strong></div><div><span>위치 미등록·공백</span><strong data-ov75-missing>—</strong></div></div>
 <div class="ov75-status-row"><p data-ov75-status role="status" aria-live="polite">조회 중…</p><button type="button" class="editor-secondary" data-ov75-check disabled>오늘 가용 수량 조회</button></div>
 <div class="ov75-table-wrap" tabindex="0" role="region" aria-label="위치별 재고 내역"><table><thead><tr><th>보관 위치 / 상품</th><th>품번 / 시즌</th><th>색상 / 사이즈</th><th>SKU / 바코드</th><th>총 보유</th><th>오늘 대여 가능</th></tr></thead><tbody data-ov75-list></tbody></table><p data-ov75-empty hidden>조건에 해당하는 상품이 없습니다.</p></div>
 <div class="ov75-pages"><button type="button" class="editor-secondary" data-ov75-prev disabled>이전</button><span data-ov75-page>—</span><button type="button" class="editor-secondary" data-ov75-next disabled>다음</button></div>
 <p class="ov75-hint">등록된 위치·총 보유 수량입니다. 실제 현장 수량과 다를 수 있습니다. 가용 수량은 최대 2,000개 옵션씩 별도로 조회하며, 미조회·조회 불가는 0이 아닙니다.</p></div>
 <div class="ov-detail-footer"><p data-ov75-snapshot>재고 조회 전</p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-ov75-close>닫기</button><button type="button" class="editor-secondary" data-ov75-print disabled>인쇄 미리보기</button><button type="button" class="primary" data-ov75-export disabled>엑셀 다운로드</button></div></div>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),scope=q('[data-ov75-scope]'),location=q('[data-ov75-location]'),search=q('[data-ov75-search]'),reload=q('[data-ov75-reload]'),check=q('[data-ov75-check]'),list=q('[data-ov75-list]'),status=q('[data-ov75-status]'),print=q('[data-ov75-print]'),exporter=q('[data-ov75-export]'),prev=q('[data-ov75-prev]'),next=q('[data-ov75-next]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true&&bulkManager();
 let entries=[],allGroups=[],visibleGroups=[],visible=[],page=0,available=new Map(),snapshot='',availableAt='',busy=false,ready=false;
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function close(){d.close();d.remove();}
 q('.ov-detail-x').onclick=q('[data-ov75-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close();};
 function caption(){
  const chosen=allGroups.find(g=>g.key===location.value);
  return (scope.value==='current'?'기존 목록 조건: ':'전체 목록 조건: ')+ov75FilterLabel(ov75ScopeFilters(scope.value,original))+(chosen?' · 명세 위치 '+ov68LocationLabel(chosen.location):'')+(search.value.trim()?' · 명세 검색 '+search.value.trim():'');
 }
 function controls(){
  const n=visible.length;scope.disabled=reload.disabled=busy;location.disabled=search.disabled=busy||!ready;
  check.disabled=busy||!ready||!n||n>OV75_AVAIL_MAX;print.disabled=busy||!ready||!n||n>OV75_PRINT_MAX;exporter.disabled=busy||!ready||!n;
  prev.disabled=busy||page===0;next.disabled=busy||(page+1)*OV75_PAGE>=n;
  q('[data-ov75-scope-label]').textContent=caption();
  q('[data-ov75-snapshot]').textContent=snapshot?'재고 '+snapshot+(availableAt?' / 가용 '+availableAt:'')+' (KST)':'재고 조회 전';
 }
 function render(){
  if(!alive()||!ready)return;
  const totals=ov75Totals(visible,available),pages=Math.max(1,Math.ceil(visible.length/OV75_PAGE)),fmt=v=>v===null?'—':v.toLocaleString('ko-KR');
  page=Math.max(0,Math.min(page,pages-1));list.replaceChildren();q('[data-ov75-empty]').hidden=!!visible.length;
  q('[data-ov75-groups]').textContent=fmt(visibleGroups.length);q('[data-ov75-options]').textContent=fmt(totals.options);q('[data-ov75-total]').textContent=fmt(totals.total);q('[data-ov75-availability]').textContent=availableAt?fmt(totals.available):'미조회';q('[data-ov75-missing]').textContent=fmt(totals.missing);
  q('[data-ov75-page]').textContent=(page+1)+' / '+pages+' · '+fmt(visible.length)+'개 옵션';
  const groups=new Map(visibleGroups.map(g=>[g.key,g]));let last=null;
  for(const r of visible.slice(page*OV75_PAGE,(page+1)*OV75_PAGE)){
   const key=ov75GroupKey(r),g=groups.get(key);
   if(key!==last){
    const header=document.createElement('tr'),t=ov75Totals(g.rows,available);header.className='ov75-location-row';
    header.innerHTML='<td colspan="6"><strong>'+esc(ov68LocationLabel(g.location))+'</strong><span>'+fmt(g.rows.length)+'개 옵션 · 총 보유 '+fmt(t.total)+'개'+(availableAt?' · 오늘 대여 가능 '+fmt(t.available)+'개':'')+'</span></td>';list.append(header);last=key;
   }
   const tr=document.createElement('tr'),a=ov75Availability(r,available);
   tr.innerHTML='<td><strong>'+esc(r.name||'상품명 미등록')+'</strong></td><td><strong>'+esc(r.style_code||'—')+'</strong><small>'+esc(r.season||'—')+'</small></td><td>'+esc([r.color||r.color_code,r.size].filter(Boolean).join(' / ')||'—')+'</td><td><small>SKU '+esc(r.sku||'—')+'</small><small>바코드 '+esc(r.barcode||'—')+'</small></td><td class="ov75-num">'+fmt(ov73Quantity(r))+'</td><td class="ov75-num">'+(a!==null?fmt(a):'<span class="ov75-muted">'+(availableAt?'조회 불가':'미조회')+'</span>')+'</td>';list.append(tr);
  }
  controls();
 }
 function apply(){
  if(!alive()||!ready||busy)return;
  available=new Map();availableAt='';
  visibleGroups=ov75Group(entries.filter(r=>(!location.value||ov75GroupKey(r)===location.value)&&ov75Search(r,search.value)));
  visible=visibleGroups.flatMap(g=>g.rows);page=0;render();
  const n=visible.length;
  say(n.toLocaleString('ko-KR')+'개 옵션 · '+visibleGroups.length+'개 위치'+(n>OV75_AVAIL_MAX?' · 가용 조회 및 인쇄는 범위를 2,000개 이하로 좁혀주세요.':''));
 }
 async function load(){
  if(!alive()||busy)return;busy=true;ready=false;entries=[];allGroups=[];visibleGroups=[];visible=[];available=new Map();availableAt='';snapshot='';page=0;list.replaceChildren();location.innerHTML='<option value="">전체 보관 위치</option>';location.value='';search.value='';q('[data-ov75-empty]').hidden=true;
  for(const name of ['groups','options','total','missing'])q('[data-ov75-'+name+']').textContent='—';q('[data-ov75-availability]').textContent='미조회';
  controls();say('재고 조회 중…');
  try{
   const filters=ov75ScopeFilters(scope.value,original);
   const rows=await ovCollectInventory(filters,alive,(n,total)=>{if(alive())say('재고 조회 '+n.toLocaleString('ko-KR')+' / '+total.toLocaleString('ko-KR'));},type);
   if(!alive()||rows===null)return;entries=rows;allGroups=ov75Group(rows);snapshot=ov75Time();
   for(const g of allGroups){const option=document.createElement('option');option.value=g.key;option.textContent=ov68LocationLabel(g.location)+' ('+g.rows.length+')';location.append(option);}
   ready=true;
  }catch(e){if(alive())say('재고 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive()){if(ready)apply();else controls();}}
 }
 scope.onchange=reload.onclick=()=>void load();location.onchange=search.oninput=apply;
 prev.onclick=()=>{if(!busy&&page>0){page--;render();q('.ov75-table-wrap').scrollTop=0;}};
 next.onclick=()=>{if(!busy&&(page+1)*OV75_PAGE<visible.length){page++;render();q('.ov75-table-wrap').scrollTop=0;}};
 check.onclick=async()=>{
  if(!alive()||busy||!ready||!visible.length||visible.length>OV75_AVAIL_MAX)return;
  busy=true;available=new Map();availableAt='';controls();render();say('오늘 대여 가능 수량을 조회하고 있습니다…');
  try{
   const result=await ovStyleAvailability(visible,alive);
   if(!alive()||result===null)return;
   available=result.result;availableAt=ov75Time();
   const known=ov75Totals(visible,available).availKnown;
   say('오늘 가용 수량 '+known+' / '+visible.length+'개 옵션 조회'+(known!==visible.length?' · 일부 조회 불가 (0 아님)':''),known!==visible.length);
  }catch(e){if(alive())say('가용 수량 조회 실패: '+(e.message||String(e)),true);}
  finally{busy=false;if(alive())render();}
 };
 exporter.onclick=()=>{
  if(!alive()||busy||!ready||!visible.length)return;
  try{
   const workbook=xWorkbook(ov75WorkbookRows(type,visibleGroups,available,snapshot,availableAt),'보관 위치별 재고',{columnWidths:[12,26,26,46,22,12,16,20,14,12,22,22,15,17,16,25,25],freezeHeader:true,filter:true});
   downloadWorkbook(workbook,'OV-'+(type==='sample'?'샘플':'소품')+'-위치별재고-'+today()+'.xlsx');say(visible.length+'개 옵션의 엑셀 다운로드를 시작했습니다.');
  }catch(e){say('엑셀 다운로드 실패: '+(e.message||String(e)),true);}
 };
 print.onclick=()=>{
  if(!alive()||busy||!ready||!visible.length||visible.length>OV75_PRINT_MAX)return;
  let win=null;
  try{
   const html=ov75PrintDocument(type,visibleGroups,available,snapshot,availableAt,caption());win=window.open('','_blank');
   if(!win){say('인쇄 미리보기 탭이 차단됐습니다. 팝업을 허용해주세요.',true);return;}
   win.opener=null;win.document.open();win.document.write(html);win.document.close();
   win.document.getElementById('ov75Print').onclick=()=>win.print();win.document.getElementById('ov75Close').onclick=()=>win.close();
   say(visible.length+'개 옵션의 인쇄 미리보기를 열었습니다.');
  }catch(e){if(win&&!win.closed)try{win.close();}catch{}say('인쇄 미리보기 실패: '+(e.message||String(e)),true);}
 };
 scope.value='current';await load();
}

async function inventoryPage(name,ticket){const type=name==='샘플 관리'?'sample':'prop';const c=$('#content');let photoRevision=-1,photoRefreshBusy=false,page=0,seq=0,lastRows=null,pageRows=null,locationFilter=null,viewMode=ov63ReadView(type,profile.id); c.innerHTML=`<div class="panel inventory-panel"><div class="inventory-controls">${ov65SeasonTabs()}<div class="toolbar inventory-search"><input id="search" placeholder="상품명 / 품번 / SKU / 바코드 / 보관 위치 검색"><button type="button" id="ov67CodeSearch" class="ov67-open">코드 빠른 검색</button><select id="imageFilter" title="직접 저장한 이미지 기준 (자동 연결 사진 제외)" class="ov59-image-filter" aria-label="이미지 상태"><option value="">전체 이미지 상태</option><option value="none">이미지 미등록</option><option value="drawing_only">도식화만 등록</option><option value="drawing">도식화 보유</option><option value="product">제품컷 보유</option><option value="model">모델컷 보유</option><option value="official">공식몰 미분류 컷 보유</option></select>${admin()?'<button class="primary" id="add">+ 신규 등록</button>':''}</div><div class="toolbar filters"><select id="categoryFilter" aria-label="상품 카테고리"><option value="">전체 카테고리</option><option>아우터</option><option>상의</option><option>하의</option><option>잡화</option><option value="__empty">미분류</option></select>${type==='sample'?'<select id="subtypeFilter" class="subtype-filter" aria-label="상세 복종"><option value="">전체 복종</option></select><label class="stock-inclusion"><input id="includeSoldOut" type="checkbox">품절 상품 포함</label>':''}<label>발매일자 <input id="releaseFilter" type="date" aria-label="발매일자 검색"></label>${type==='prop'?'<select id="stockFilter" aria-label="총 보유 수량"><option value="yes" selected>총 보유 있음</option><option value="">전체 보유 수량 (0개 포함)</option><option value="no">총 보유 없음</option></select>':''}<div class="ov68-filter"><button type="button" id="ov68LocationFilter" aria-label="보관 위치 필터">전체 보관 위치 ▾</button><button type="button" id="ov68ClearLocation" aria-label="보관 위치 필터 해제" title="보관 위치 필터 해제" hidden>×</button></div><button id="cartButton" class="primary">대여하기</button><button id="ov64SelectionButton" class="ov64-selection-button" type="button">선택 목록 (0)</button>${admin()&&type==='sample'?'<button id="bulkImageButton" class="primary">도식화 일괄 등록</button><button id="bulkPhotoButton" class="ov61-open-button" type="button">제품·모델컷 일괄 등록</button><button id="shopImageButton" class="inventory-control-button" type="button" title="공식몰 상품 사진 자동 연동 상태">공식몰 자동 연동</button><button id="imageWorklistButton" class="ov60-open-button" type="button">이미지 작업 현황</button>':''}${bulkManager()&&type==='sample'?'<button id="bulkInventoryButton" class="primary">엑셀 재고 관리</button>':''}${bulkManager()?'<button id="ov69AuditButton" class="ov69-open" type="button">재고 실사</button>':''}${admin()?'<button id="ov73QualityButton" class="ov73-open" type="button">상품 정보 점검</button><button id="ov74LabelsButton" class="ov74-open" type="button">바코드 라벨 출력</button>':''}</div><div class="inventory-list-tools"><div class="inventory-list-actions"><div class="ov63-view-toggle" role="group" aria-label="상품 목록 보기 방식"><button type="button" id="ov63Table" aria-pressed="false" title="표 보기">표 보기</button><button type="button" id="ov63Gallery" aria-pressed="false" title="갤러리 보기">갤러리 보기</button></div><label class="ov64-page-select"><input type="checkbox" id="ov64SelectPage" disabled><span id="ov64PageSelection">이 페이지 전체 선택</span></label><button id="clearInventoryFilters" type="button" class="inventory-control-button">필터 초기화</button><label class="inventory-sort-label"><span>정렬</span><select id="inventorySort" aria-label="상품 정렬"><option value="name_asc">상품명 가나다순</option><option value="name_desc">상품명 역순</option><option value="code_asc">품번 오름차순</option><option value="code_desc">품번 내림차순</option><option value="qty_desc">품번별 보유 수량 많은순</option><option value="qty_asc">품번별 보유 수량 적은순</option></select></label>${bulkManager()&&type==='sample'?'<button id="exportFilteredInventory" type="button" title="현재 검색·필터에 해당하는 모든 페이지의 상품을 엑셀로 저장">검색 결과 엑셀 다운로드</button><span id="exportInventoryStatus" role="status" aria-live="polite"></span>':''}</div><div class="inventory-pager"><span id="page" role="status"></span><button id="prev" type="button" aria-label="이전 페이지">이전</button><button id="next" type="button" aria-label="다음 페이지">다음</button></div></div></div><div id="rows" class="inventory-list" tabindex="0" role="region" aria-label="상품 목록"></div></div>`;const rows=c.querySelector('#rows'),panel=c.querySelector('.inventory-panel'),controls=c.querySelector('.inventory-controls');
if(type==='sample'){const info=document.createElement('div');info.className='ov79-feed-status';info.setAttribute('data-ov79-status','');controls.append(info);ov79UpdateStatus();void ov79Sync();}
const tableView=c.querySelector('#ov63Table'),galleryView=c.querySelector('#ov63Gallery');
const styleSelection=new Map();let lastGroupedRefresh=0,pageAvailable=new Map();
const viewCurrent=()=>ticket===epoch&&panel.isConnected&&profile?.is_active===true;
const locationButton=c.querySelector('#ov68LocationFilter'),locationClear=c.querySelector('#ov68ClearLocation');
function syncLocation(){
 const label=ov68LocationLabel(locationFilter);
 locationButton.textContent=label+' ▾';locationButton.title=label;locationButton.setAttribute('aria-label','보관 위치 필터: '+label);locationButton.classList.toggle('is-active',!!locationFilter);locationClear.hidden=!locationFilter;
}
function setLocation(filter){if(!viewCurrent())return;locationFilter=filter;syncLocation();return changePage(0);}
locationButton.onclick=()=>ov68OpenLocations(type,ticket,locationFilter,setLocation,readFilters);locationClear.onclick=()=>setLocation(null);syncLocation();

const seasonTabs=ov65BindSeasonTabs(c.querySelector('.ov65-season-tabs'),()=>{if(viewCurrent())return changePage(0)});
const selectPage=c.querySelector('#ov64SelectPage'),pageSelection=c.querySelector('#ov64PageSelection');
function syncPageSelection(){
 if(!viewCurrent())return;
 const grouped=type==='sample'&&viewMode==='gallery';
 const eligible=grouped?ov84OptionGroups(pageRows||[]).filter(ov84GroupEligible):ov64PageEligible(pageRows),selected=eligible.filter(r=>grouped?ov84GroupPicked(r,cart):cart.has(r.id)).length;
 selectPage.disabled=!eligible.length;selectPage.checked=eligible.length>0&&selected===eligible.length;selectPage.indeterminate=selected>0&&selected<eligible.length;
 pageSelection.textContent=(type==='sample'&&viewMode==='gallery'?'이 페이지 옵션 전체 선택':'이 페이지 전체 선택')+(eligible.length?' ('+selected+'/'+eligible.length+')':'');
 if(pageRows)for(const node of rows.querySelectorAll('[data-ov82-style]'))node.ov82Sync?.();
 const byId=new Map((pageRows||[]).map(r=>[String(r.id),r]));
 for(const node of rows.querySelectorAll('[data-ov63-option]')){const row=byId.get(node.dataset.ov63Option),pick=node.querySelector('.rental-pick');if(row&&pick){pick.disabled=!ov63CanPick(row);pick.checked=!pick.disabled&&cart.has(row.id);node.classList.toggle('rental-selected',pick.checked);}}
}
inventoryPageCartSync=syncPageSelection;
selectPage.onchange=()=>{if(!viewCurrent()||!pageRows)return;if(type==='sample'&&viewMode==='gallery')ov84SetGroups(ov84OptionGroups(pageRows),selectPage.checked,cart,pageAvailable);else ov64SetPageSelection(pageRows,selectPage.checked,cart);updateCartButton();};
function setViewUI(){tableView.setAttribute('aria-pressed',String(viewMode==='table'));galleryView.setAttribute('aria-pressed',String(viewMode==='gallery'));rows.classList.toggle('ov63-gallery-list',viewMode==='gallery');rows.setAttribute('aria-label',viewMode==='gallery'?'상품 갤러리':'상품 목록');}
function switchView(mode){if(!viewCurrent()||viewMode===mode)return;viewMode=ov63ViewMode(mode);page=0;ov63SaveView(type,profile.id,viewMode);lastRows=null;inventoryPhotoObserver?.disconnect();inventoryPhotoObserver=null;rows.textContent='조회 중…';setViewUI();rewindList();return refresh();}
tableView.onclick=()=>switchView('table');galleryView.onclick=()=>switchView('gallery');setViewUI();
const sizeControls=()=>{if(panel.isConnected)panel.style.setProperty('--inventory-controls-height',Math.ceil(controls.getBoundingClientRect().height)+'px')};
sizeControls();if(typeof ResizeObserver!=='undefined'){inventoryLayoutObserver?.disconnect();inventoryLayoutObserver=new ResizeObserver(sizeControls);inventoryLayoutObserver.observe(controls)}
const categorySelect=c.querySelector('#categoryFilter'),subtypeSelect=type==='sample'?c.querySelector('#subtypeFilter'):null;
function syncSubtype(){
 if(!subtypeSelect)return;
 const current=subtypeSelect.value,category=categorySelect.value;
 subtypeSelect.innerHTML=ovStyleOptions(category);
 const valid=Object.hasOwn(OV_STYLE_TYPES,current)&&(!category||OV_STYLE_TYPES[current][0]===category);
 subtypeSelect.value=valid?current:'';
 subtypeSelect.disabled=category==='__empty';
}
syncSubtype();
function rewindList(){rows.scrollTop=0;if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:'start',behavior:'auto'})}
function changePage(next){page=next;rewindList();return refresh()}
function resetFilters(){clearTimeout(timer);locationFilter=null;syncLocation();c.querySelector('#search').value='';c.querySelector('#imageFilter').value='';seasonTabs.set('');for(const id of ['categoryFilter','releaseFilter'])c.querySelector('#'+id).value='';c.querySelector('#inventorySort').value='name_asc';if(type==='sample'){c.querySelector('#includeSoldOut').checked=false;subtypeSelect.value='';syncSubtype()}else c.querySelector('#stockFilter').value='yes';return changePage(0)}
function readFilters(){return {
 term:c.querySelector('#search').value.trim().replace(/[(),.%_*\\"]/g,' '),imageMode:c.querySelector('#imageFilter').value,season:seasonTabs.value,
 stock:type==='sample'?(c.querySelector('#includeSoldOut').checked?'':'yes'):c.querySelector('#stockFilter').value,
 cat:categorySelect.value,date:c.querySelector('#releaseFilter').value,subtype:subtypeSelect?.value||'',sort:c.querySelector('#inventorySort').value,location:locationFilter
}}
async function refresh(){
 const n=++seq,mode=viewMode,grouped=type==='sample'&&mode==='gallery',requestCurrent=()=>viewCurrent()&&n===seq;
 pageRows=null;syncPageSelection();
 let data,count,totalOptions,groups,availableMap,pageCount;
 try{
  lastGroupedRefresh=Date.now();
  if(grouped){
   const result=await ov82ReadPage(readFilters(),page,requestCurrent);
   if(!result||!requestCurrent())return;
   ({data,count,totalOptions,groups,page}=result);
   pageCount=Math.max(1,Math.ceil(count/OV82_PAGE));
  }else{
   const result=await ov87ReadTablePage(type,readFilters(),page,requestCurrent);
   if(!result||!requestCurrent())return;
   ({data,count,pageCount,page}=result);
  }
  const availability=await ovStyleAvailability(data,requestCurrent);
  if(!availability||!requestCurrent())return;
  availableMap=availability.result;
 }catch(e){if(requestCurrent()){inventoryPhotoObserver?.disconnect();inventoryPhotoObserver=null;lastRows=null;rows.textContent='상품 조회 오류: '+(e.message||String(e));}return;}
 if(!requestCurrent())return;
 // Preserve existing zero-stock selection rules at the option level.
 if(grouped)for(const r of data)if(!ov63CanPick(r))cart.delete(r.id);
 pageRows=data;pageAvailable=availableMap;
 photoRevision=ov79State.revision;
 const signature=JSON.stringify([mode,data,type==='sample'?photoRevision:0]);
 const existing=[...rows.querySelectorAll(grouped?'[data-ov82-style]':'[data-ov63-option]')];
 const updatePage=()=>{updateCartButton();c.querySelector('#page').textContent=`${page+1} / ${pageCount} · ${grouped?count+'개 상품 · '+totalOptions+'개 옵션':count+'건'}`;c.querySelector('#prev').disabled=page===0;c.querySelector('#next').disabled=page+1>=pageCount;};
 if(signature===lastRows&&data.length){
  if(grouped&&existing.length===groups.length&&existing.every((el,i)=>el.dataset.ov82Style===groups[i].key)){
   existing.forEach(el=>el.ov82Sync(availableMap));updatePage();return;
  }
  if(!grouped&&existing.length===data.length&&existing.every((el,i)=>el.dataset.ov63Option===String(data[i].id))){
   existing.forEach((el,i)=>ov63UpdateOption(el,data[i],availableMap.get(data[i].id)));updatePage();return;
  }
 }
 inventoryPhotoObserver?.disconnect();inventoryPhotoObserver=null;lastRows=signature;
 if(!data.length){rows.innerHTML='<p class="inventory-empty">조건에 해당하는 상품이 없습니다.</p>';updatePage();return;}
 if(mode==='gallery'){
  rows.replaceChildren();const grid=document.createElement('div');grid.className='ov63-grid';rows.append(grid);
  // The observer is tied to the rendered grid, not the refresh counter: stock-only polling must not cancel pending photos.
  const current=()=>viewCurrent()&&viewMode==='gallery'&&grid.isConnected;
  const loader=ov63PhotoLoader(current);inventoryPhotoObserver=loader;
  const options={refresh,current,ticket,includeZero:()=>!!c.querySelector('#includeSoldOut')?.checked,queuePhoto:(el,paint)=>loader.queue(el,paint),styleSelection};
  if(grouped)for(const group of groups)grid.append(ov82StyleCard(group,availableMap,options));
  else for(const r of data)grid.append(ov63Card(r,type,availableMap.get(r.id),options));
 }else{
  rows.innerHTML='<table class="inventory-table"><thead><tr><th class="rental-select-cell" scope="col">대여</th><th>이미지</th>'+fields.filter(f=>f[0]!=='notes').map(f=>`<th>${f[1]}</th>`).join('')+'<th>현재 대여 가능</th><th>총 보유 수량</th></tr></thead><tbody></tbody></table>';
  const body=rows.querySelector('tbody');let previousStyle=null,previousColor=null;
  for(const r of data){
   const tr=document.createElement('tr');tr.dataset.ov63Option=r.id;
   const style=ov82StyleKey(r),color=ov82ColorKey(r);
   if(previousStyle!==null){
    if(previousStyle!==style)tr.classList.add('ov87-style-start');
    else if(previousColor!==color)tr.classList.add('ov87-color-start');
   }
   previousStyle=style;previousColor=color;
   tr.innerHTML='<td class="rental-select-cell"></td><td></td>'+fields.filter(f=>f[0]!=='notes').map(f=>f[0]==='category'?ovCategoryCell(r,type):f[0]==='release_date'&&r.ov95_style_info?.source==='27SS_스타일시트'?'<td>'+esc(r.release_date||r.ov95_style_info.release_period||'미정')+(r.ov95_style_info.release_wave?'<small class="ov95-wave">'+esc(r.ov95_style_info.release_wave+'차')+'</small>':'')+'</td>':['name','style_code'].includes(f[0])&&admin()&&r[f[0]]?`<td><button type="button" class="product-name-edit" title="상품 정보 수정" aria-label="${esc(r[f[0]])} 상품 정보 수정">${esc(r[f[0]])}</button></td>`:`<td>${esc(r[f[0]])}</td>`).join('')+`<td class="inventory-available"><strong>${esc(ov63StockText(availableMap.get(r.id)))}</strong></td><td>${esc(r.quantity)}</td>`;
   body.append(tr);renderImageDrop(tr.children[1],r,refresh);
   const current=()=>viewCurrent()&&viewMode==='table'&&tr.isConnected;tr.firstChild.append(ov63BindPick(tr,r,current));
   if(admin()){const openEdit=()=>{if(current()&&admin()&&!document.querySelector('dialog[open]'))editItem(type,r,refresh);};tr.querySelectorAll('.product-name-edit').forEach(b=>b.onclick=openEdit);}
   if(type==='sample'&&typeof r.style_code==='string'&&r.style_code.trim()){
    const options=document.createElement('button');options.type='button';options.className='ov-style-options-button';options.textContent='옵션 재고';options.setAttribute('aria-label',r.style_code+' 옵션 재고 보기');
    options.onclick=()=>{if(current())void ovOpenStyleOptions(r,ticket,refresh,c.querySelector('#includeSoldOut').checked);};tr.children[2].append(options);
   }
  }
 }
 updatePage();
}
let timer,composing=false;const searchInput=c.querySelector('#search');function queueSearch(){clearTimeout(timer);timer=setTimeout(()=>{if(ticket!==epoch||composing)return;changePage(0)},300)}searchInput.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer)});searchInput.addEventListener('compositionend',()=>{composing=false;queueSearch()});searchInput.oninput=e=>{if(!e.isComposing&&!composing)queueSearch()};c.querySelector('#imageFilter').onchange=()=>changePage(0);c.querySelector('#prev').onclick=()=>changePage(Math.max(0,page-1));c.querySelector('#next').onclick=()=>changePage(page+1);c.querySelector('#clearInventoryFilters').onclick=resetFilters;
c.querySelector('#inventorySort').onchange=()=>changePage(0);
const exportButton=c.querySelector('#exportFilteredInventory'),exportStatus=c.querySelector('#exportInventoryStatus');
if(exportButton)exportButton.onclick=async()=>{
 const current=()=>ticket===epoch&&bulkManager()&&exportButton.isConnected;
 if(!current()||exportButton.disabled)return;
 const filters=readFilters();exportButton.disabled=true;exportStatus.dataset.error='false';exportStatus.textContent='검색 결과 조회 중…';
 try{
  const all=await ovCollectInventory(filters,current,(done,total)=>{exportStatus.textContent='조회 중 '+done.toLocaleString('ko-KR')+' / '+total.toLocaleString('ko-KR')+'건'});
  if(!current()||all===null)return;
  if(!all.length){exportStatus.textContent='다운로드할 상품이 없습니다.';return;}
  const excelRows=[bulkColumns.map(([,label])=>label),...ov87OrderedRows(all,filters.sort).map(row=>bulkColumns.map(([key])=>key==='quantity'?(row[key]??''):String(row[key]??'')))];
  downloadWorkbook(xWorkbook(excelRows,'검색 결과'),'OV-샘플-검색결과-'+today()+'.xlsx');
  exportStatus.textContent=all.length.toLocaleString('ko-KR')+'건 다운로드 시작';
 }catch(e){if(current()){exportStatus.dataset.error='true';exportStatus.textContent='다운로드 오류: '+(e.message||String(e));}}
 finally{if(current())exportButton.disabled=false;}
};
if(admin())c.querySelector('#add').onclick=()=>editItem(type,null,refresh);for(const id of [type==='sample'?'includeSoldOut':'stockFilter','releaseFilter'])c.querySelector('#'+id).onchange=()=>changePage(0);categorySelect.onchange=()=>{syncSubtype();return changePage(0)};if(subtypeSelect)subtypeSelect.onchange=()=>{const code=subtypeSelect.value;if(Object.hasOwn(OV_STYLE_TYPES,code)&&!categorySelect.value){categorySelect.value=OV_STYLE_TYPES[code][0];syncSubtype()}return changePage(0)};c.querySelector('#cartButton').onclick=()=>openCart(refresh);c.querySelector('#ov64SelectionButton').onclick=()=>ov64OpenPicks(refresh);c.querySelector('#ov67CodeSearch').onclick=()=>ov67OpenCodeSearch(refresh);if(c.querySelector('#bulkImageButton'))c.querySelector('#bulkImageButton').onclick=()=>openBulkImages(refresh);if(c.querySelector('#shopImageButton'))c.querySelector('#shopImageButton').onclick=()=>ov79OpenSync(refresh);if(c.querySelector('#bulkInventoryButton'))c.querySelector('#bulkInventoryButton').onclick=()=>openBulkInventory(refresh,ticket);if(c.querySelector('#ov69AuditButton'))c.querySelector('#ov69AuditButton').onclick=()=>ov69OpenAudit(type,ticket,readFilters());if(c.querySelector('#ov73QualityButton'))c.querySelector('#ov73QualityButton').onclick=()=>void ov73OpenQuality(type,ticket,refresh);if(c.querySelector('#ov74LabelsButton'))c.querySelector('#ov74LabelsButton').onclick=()=>void ov74OpenLabels(type,ticket);if(c.querySelector('#bulkPhotoButton'))c.querySelector('#bulkPhotoButton').onclick=()=>ov61OpenBulkPhoto(refresh);if(c.querySelector('#imageWorklistButton'))c.querySelector('#imageWorklistButton').onclick=()=>ov60OpenWorklist(refresh);updateCartButton();await refresh();if(ticket===epoch){autoRefresh=()=>{if(!imageUploadBusy&&Date.now()>imageDragUntil&&(type!=='sample'||Date.now()-lastGroupedRefresh>=30000))return refresh()};
 if(type==='sample')ov79RefreshInventory=async()=>{if(!viewCurrent()||photoRevision===ov79State.revision||photoRefreshBusy||imageUploadBusy||Date.now()<imageDragUntil||document.hidden||document.querySelector('dialog[open]')||document.activeElement?.matches('#content input:not([type=checkbox]), #content select, #content textarea'))return;photoRefreshBusy=true;try{await refresh()}finally{photoRefreshBusy=false;}};
}}
// V81 — show the current product photographs separately from the editable schematic.
// This panel is read-only and uses the same ordering, source validation and photo resolver as the inventory list.
function ov81PhotoEntries(row){return row?ov58Ordered(row).filter(e=>e.kind!=='drawing'):[];}
function ov81PhotoWindow(length,index,size=5){
 const start=Math.max(0,Math.min(index-Math.floor(size/2),length-size));
 return Array.from({length:Math.min(length,size)},(_,i)=>start+i);
}
function ov81PhotoLabel(entry){return entry?.automatic?'공식몰 자동':OV58_KIND[entry?.kind]||'상품 사진';}
function ov81BindEditorPhotos(d,row,refresh,isBusy){
 const panel=d.querySelector('[data-ov81-photos]');if(!panel)return;
 const q=s=>panel.querySelector(s),stage=q('[data-ov81-stage]'),strip=q('[data-ov81-strip]'),prev=q('[data-ov81-prev]'),next=q('[data-ov81-next]'),viewer=q('[data-ov81-viewer]'),label=q('[data-ov81-label]'),count=q('[data-ov81-count]');
 const user=profile?.id,current=()=>d.isConnected&&d.open&&profile?.id===user&&profile?.is_active===true;
 let entries=[],index=0,revision=0,signature='';const cache=new Map();
 function loadImage(entry){
  const key=JSON.stringify([entry.id,entry.src]);
  if(!cache.has(key)){
   const task=Promise.resolve().then(()=>ov58MakeImage(entry,(row?.name||'상품')+' '+ov81PhotoLabel(entry))).catch(()=>null);
   cache.set(key,task);task.then(img=>{if(!img&&cache.get(key)===task)cache.delete(key);});
  }
  return cache.get(key);
 }
 function select(i){
  if(!current())return;
  index=Math.max(0,Math.min(i,entries.length-1));
  const token=++revision,entry=entries[index],active=()=>current()&&token===revision;
  const all=ov58Ordered(row||{});
  prev.disabled=!entry||index===0;next.disabled=!entry||index>=entries.length-1;
  viewer.disabled=!entry;count.textContent=entry?(index+1)+' / '+entries.length:'0 / 0';
  label.textContent=entry?(all[0]?.id===entry.id?'대표 · ':'')+ov81PhotoLabel(entry):'사진 미등록';
  stage.replaceChildren();strip.replaceChildren();strip.hidden=!entry||entries.length===1;
  const empty=document.createElement('span');empty.textContent=entry?'이미지 불러오는 중…':(row?'등록된 모델·제품컷 없음':'상품 저장 후 사진을 등록할 수 있습니다.');stage.append(empty);
  if(!entry)return;
  void loadImage(entry).then(img=>{if(!active())return;if(img)stage.replaceChildren(img.cloneNode(false));else {empty.textContent='이미지 조회 불가';const retry=document.createElement('button');retry.type='button';retry.className='editor-secondary';retry.textContent='다시 불러오기';retry.onclick=()=>select(index);stage.append(retry);}});
  if(entries.length>1)for(const k of ov81PhotoWindow(entries.length,index)){
   const photo=entries[k],b=document.createElement('button');b.type='button';b.className='ov81-thumb';b.setAttribute('aria-label',(k+1)+'번째 '+ov81PhotoLabel(photo));b.setAttribute('aria-pressed',String(k===index));b.textContent=String(k+1);b.onclick=()=>select(k);strip.append(b);
   void loadImage(photo).then(img=>{if(active()&&b.isConnected&&img)b.replaceChildren(img.cloneNode(false));});
  }
 }
 function update(){
  if(!current())return;
  const nextEntries=ov81PhotoEntries(row),nextSig=JSON.stringify([ov58Ordered(row||{})[0]?.id,nextEntries.map(e=>[e.id,e.src,e.kind,e.automatic])]);
  if(signature===nextSig)return;
  const selected=entries[index]?.id;entries=nextEntries;signature=nextSig;
  const ix=entries.findIndex(e=>e.id===selected);select(ix<0?0:ix);
 }
 prev.onclick=()=>select(index-1);next.onclick=()=>select(index+1);
 viewer.onclick=()=>{const entry=entries[index];if(current()&&entry&&row?.id&&!isBusy())void ov62OpenViewer(row,refresh,{parent:d,trigger:viewer,initialId:entry.id});};
 update();
 if(row?.item_type==='sample')void ov79Sync().then(update);
 return update;
}
// V86 — select the exact saved inventory option from its product details; no reservation or stock write.
function ov86SameOption(original,latest){
 return !!latest&&latest.id===original.id&&latest.deleted_at==null&&['item_type','style_code','name','color','color_code','size','sku','barcode'].every(k=>String(latest[k]??'')===String(original[k]??''));
}
function ov86PickQuantity(value,total){
 const text=String(value??'').trim(),qty=Number(text),limit=Number(total);
 return /^\d+$/.test(text)&&Number.isSafeInteger(qty)&&qty>=1&&Number.isSafeInteger(limit)&&limit>=qty?qty:null;
}
function ov86PutPick(target,row,quantity){
 const qty=ov86PickQuantity(quantity,row?.quantity);
 if(!row?.id||qty===null)return false;
 const old=target.get(row.id);
 target.set(row.id,{...old,...row,wanted:qty,due34:old?.due34,open34:old?.open34});
 return true;
}
function ov86BindDetailPick(d,row,alive,isBlocked){
 const panel=d.querySelector('[data-ov86-pick]');if(!panel||!row?.id)return ()=>{};
 const q=s=>panel.querySelector(s),qty=q('[data-ov86-qty]'),add=q('[data-ov86-add]'),remove=q('[data-ov86-remove]'),reload=q('[data-ov86-reload]'),selected=q('[data-ov86-selected]'),available=q('[data-ov86-available]'),total=q('[data-ov86-total]'),status=q('[data-ov86-status]'),note=q('[data-ov86-note]');
 let latest=null,stock=null,loading=false;
 const current=()=>alive()&&ov62CanOpen(d,[...document.querySelectorAll('dialog[open]')]);
 qty.value=String(cart.get(row.id)?.wanted??1);
 const say=(message,error=false)=>{status.textContent=message;status.classList.toggle('ov86-error',error);};
 function sync(){
  if(!alive())return;
  const old=cart.get(row.id),limit=latest?Number(latest.quantity):null;
  const enabled=!isBlocked()&&!loading;
  const valid=latest&&ov86PickQuantity(qty.value,limit)!==null;
  const text=loading?'확인 중':stock===null?'조회 불가':String(stock)+'개';
  available.textContent=text;available.classList.toggle('ov86-zero',!loading&&stock===0);
  total.textContent=loading?'확인 중':latest?String(limit)+'개':'—';
  selected.textContent=old?old.wanted+'개':'미선택';
  selected.classList.toggle('ov86-selected',!!old);
  qty.disabled=!enabled||!latest||limit<1;
  qty.setAttribute('aria-invalid',String(!!latest&&limit>0&&ov86PickQuantity(qty.value,limit)===null));
  add.disabled=!enabled||!valid;
  add.textContent=old?'선택 수량 변경':'대여 목록에 추가';
  remove.disabled=!enabled||!old;
  reload.disabled=!enabled;
  note.textContent=latest&&limit<1?'보유 수량이 없는 상품입니다.':latest&&stock!==null&&stock<limit?'오늘 수량은 참고용이며 다른 대여 기간은 신청 화면에서 확인합니다.':'실제 대여 확정은 신청 화면에서 진행합니다.';
 }
 async function readLatest(){
  const fresh=await ov64ReadPicks([row.id],alive);
  if(!alive()||fresh===null)return null;
  const record=fresh.get(row.id);
  if(!record)throw Error('상품을 찾을 수 없습니다. 목록에서 다시 확인해주세요.');
  if(!ov86SameOption(row,record))throw Error('상품 정보가 변경되었습니다. 창을 닫고 다시 열어주세요.');
  const n=Number(record.quantity);
  if(record.quantity==null||record.quantity===''||!Number.isSafeInteger(n)||n<0)throw Error('총 보유 수량을 확인할 수 없습니다.');
  return record;
 }
 async function load(put=false){
  if(!current()||isBlocked()||loading)return;
  const requested=qty.value;
  loading=true;latest=null;stock=null;say(put?'최신 재고를 확인하고 있습니다…':'현재 재고 조회 중…');sync();
  try{
   const record=await readLatest();if(!record||!alive())return;
   const availability=await ovStyleAvailability([record],alive);
   if(!alive()||availability===null)return;
   latest=record;stock=availability.result.get(row.id)??null;
   if(put){
    if(!current()||isBlocked()){say('상품 정보 창으로 돌아와 다시 선택해주세요.');return;}
    const n=ov86PickQuantity(requested,record.quantity);
    if(n===null){say('대여 수량은 최신 총 보유 수량 이내로 입력해주세요.',true);return;}
    ov86PutPick(cart,record,n);
    qty.value=String(n);
    updateCartButton();
    say('대여 목록에 '+n+'개 담았습니다. 아직 대여 신청 전입니다.');
   }else if(stock===null)say('오늘 대여 가능 수량을 조회하지 못했습니다. 신청 단계에서 다시 확인합니다.',true);
   else say('');
  }catch(e){if(alive()){latest=null;stock=null;say(e.message||'재고 조회 실패. 다시 조회해주세요.',true);}}
  finally{if(alive()){loading=false;sync();}}
 }
 reload.onclick=()=>void load();
 add.onclick=()=>{if(!add.disabled)void load(true);};
 remove.onclick=()=>{
  if(!current()||isBlocked()||loading||!cart.has(row.id))return;
  cart.delete(row.id);qty.value='1';updateCartButton();say('선택 목록에서 제거했습니다.');sync();
 };
 qty.oninput=()=>{if(!loading&&latest)say('');sync();};
 qty.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!add.disabled)add.click();}};
 void load();return sync;
}
// V88 — inspect sibling color/size stock within the existing product detail.
function ov88OptionView(rows,available,activeId,includeZero){
 const visible=rows.filter(r=>includeZero||r.id===activeId||ov73Quantity(r)!==0);
 return ov82ColorOptions(visible).map(color=>({...color,groups:ov84OptionGroups(color.rows).map(group=>{
  const balance=ovStyleBalance(group.rows,available);
  return {...group,total:group.rows.some(r=>ov73Quantity(r)===null)?null:balance.total,available:balance.available};
 })}));
}
function ov88BindSiblingOptions(d,row,alive,isBlocked,switchOption,expanded=false){
 const panel=d.querySelector('[data-ov88-options]');if(!panel)return ()=>{};
 const q=s=>panel.querySelector(s),toggle=q('[data-ov88-toggle]'),body=q('[data-ov88-body]'),color=q('[data-ov88-color]'),include=q('[data-ov88-zero]'),reload=q('[data-ov88-reload]'),list=q('[data-ov88-list]'),summary=q('[data-ov88-summary]'),status=q('[data-ov88-status]');
 let rows=null,available=new Map(),view=[],loading=false,switching=false,activeColor=ov82ColorKey(row),hasError=false;
 const current=()=>alive()&&ov62CanOpen(d,[...document.querySelectorAll('dialog[open]')]);
 function say(message,error=false){status.textContent=message;status.classList.toggle('ov88-error',error);}
 const count=n=>n===null?'조회 불가':n+'개';
 function sync(){
  if(!alive())return;
  const blocked=isBlocked()||loading||switching;
  toggle.disabled=isBlocked()||switching;reload.disabled=blocked;
  color.disabled=blocked||!view.length;include.disabled=blocked||!rows;
  for(const b of list.querySelectorAll('button[data-ov88-open]'))b.disabled=blocked;
 }
 function render(){
  if(!alive())return;
  view=ov88OptionView(rows||[],available,row.id,include.checked);
  if(!view.some(v=>v.key===activeColor))activeColor=view.find(v=>v.rows.some(r=>r.id===row.id))?.key??view[0]?.key??'';
  color.innerHTML=view.map(v=>'<option value="'+esc(v.key)+'">'+esc(v.label)+'</option>').join('');
  color.value=activeColor;
  const selected=view.find(v=>v.key===activeColor);
  summary.textContent=rows?view.length+'색상 · '+view.reduce((n,v)=>n+v.groups.length,0)+'옵션':'';
  list.innerHTML=selected?'<div class="ov88-stock-wrap"><table class="ov88-stock"><thead><tr><th scope="col">사이즈</th><th scope="col">보유</th><th scope="col">오늘 가능</th><th scope="col">상품 상세</th></tr></thead><tbody>'+selected.groups.map(group=>{
   const isCurrent=group.rows.some(r=>r.id===row.id),duplicate=group.rows.length>1;
   const links=group.rows.map((r,i)=>{
    const label=duplicate?'재고 '+(i+1):'상세 보기';
    const detail=duplicate?'<small>'+esc([r.location,r.barcode||r.sku,'보유 '+count(ov73Quantity(r)),'오늘 '+count(available.get(r.id)??null)].filter(Boolean).join(' · '))+'</small>':'';
    return '<div class="ov88-record">'+(r.id===row.id?'<span class="ov88-current">현재 상품</span>':'<button type="button" class="editor-secondary" data-ov88-open="'+esc(r.id)+'">'+esc(label)+'</button>')+detail+'</div>';
   }).join('');
   return '<tr'+(isCurrent?' class="ov88-current-row"':'')+'><th scope="row">'+esc(group.size)+(duplicate?'<small>'+group.rows.length+'개 재고 기록</small>':'')+'</th><td>'+esc(count(group.total))+'</td><td class="ov88-available">'+esc(count(group.available))+'</td><td>'+links+'</td></tr>';
  }).join('')+'</tbody></table></div>':rows?'조회된 옵션이 없습니다.':'';
  sync();
 }
 async function load(){
  if(!current()||isBlocked()||loading||switching)return;
  loading=true;rows=null;available=new Map();view=[];hasError=false;render();say('옵션 재고 조회 중…');
  try{
   const found=await ovCollectStyleOptions(row.style_code,alive);
   if(!alive()||found===null)return;
   const latest=found.find(r=>r.id===row.id);
   if(!ov86SameOption(row,latest))throw Error('현재 상품 정보가 변경되었습니다. 창을 닫고 다시 열어주세요.');
   const stock=await ovStyleAvailability(found,alive);
   if(!alive()||stock===null)return;
   rows=found;available=stock.result;hasError=stock.failed;
   say(hasError?'일부 오늘 대여 가능 수량을 조회하지 못했습니다. 옵션별 보유 수량은 확인할 수 있습니다.':'',hasError);
  }catch(e){if(alive()){rows=null;hasError=true;say(e.message||'옵션 조회 실패. 다시 조회해주세요.',true);}}
  finally{if(alive()){loading=false;render();}}
 }
 function show(open){
  body.hidden=!open;toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'옵션 접기':'전체 옵션 재고';
  if(open&&!rows&&!loading)void load();
 }
 toggle.onclick=()=>{if(current()&&!toggle.disabled)show(body.hidden);};
 reload.onclick=()=>void load();
 color.onchange=()=>{activeColor=color.value;render();};
 include.onchange=()=>render();
 list.onclick=async e=>{
  const b=e.target.closest('button[data-ov88-open]');
  if(!b||b.disabled||!current()||isBlocked()||loading||switching)return;
  const candidate=rows?.find(r=>String(r.id)===b.dataset.ov88Open);
  if(!candidate||candidate.id===row.id)return;
  switching=true;sync();
  try{
   const fresh=await ov64ReadPicks([candidate.id],alive);
   if(!current()||isBlocked()||fresh===null)return;
   const latest=fresh.get(candidate.id);
   if(!ov86SameOption(candidate,latest))throw Error('선택한 옵션 정보가 변경되었습니다. 재고를 새로고침해주세요.');
   switchOption(latest);
  }catch(e){if(alive())say(e.message||'상품 정보 조회 실패',true);}
  finally{if(alive()){switching=false;sync();}}
 };
 if(expanded)show(true);else sync();
 return sync;
}
// V85 — one product detail / editor entry point. The same layout is read-only for members.
// V95: Imported style-level information is separate from physical stock and option SKU.
function ov95StyleSection(row){
 const m=row?.ov95_style_info;if(!m||m.source!=='27SS_스타일시트')return '';
 const fields=[['생산 상태',m.production_status],['스타일시트 SKU',m.style_sku],['발매 차수',m.release_wave?m.release_wave+'차':'미정'],['발매 예정',m.release_period||'미정'],['원단',m.fabric],['착장 사이즈',m.fitting_size]];
 return '<section class="editor-section ov95-style-info"><h3>27SS 스타일시트 정보</h3><div class="editor-grid">'+fields.filter(([,value])=>value).map(([label,value])=>'<div class="editor-field'+(label==='원단'||label==='착장 사이즈'?' editor-wide':'')+'"><span>'+esc(label)+'</span><div class="ov85-read-value">'+esc(value)+'</div></div>').join('')+'</div></section>';
}
function ov95ReleaseLabel(r){return r.release_date||r.release_period||'미정';}
function editItem(type,r,refresh,{parent=null,trigger=null,openOptions=false}={}){
 const canEdit=admin();
 if(!profile?.is_active||(!r&&!canEdit)||!['sample','prop'].includes(type)||!ov62CanOpen(parent,[...document.querySelectorAll('dialog[open]')])||document.querySelector('#editor'))return;
 if(r)r={...r};
 const user=profile.id,ticket=epoch,qtyEditable=canEdit&&(!r||canDirectQuantity()),quickPick=!!r?.id&&!parent;
 const siblingOptions=quickPick&&type==='sample'&&!!String(r.style_code??'').trim();
 const d=document.createElement('dialog');d.id='editor';d.className='product-editor'+(canEdit?'':' ov85-readonly');d.setAttribute('aria-labelledby','editorTitle');
const field=(key,wide=false)=>{const label=fields.find(f=>f[0]===key)[1],value=r?.[key]??'';if(!canEdit)return `<div class="editor-field${wide?' editor-wide':''}"><span>${esc(label)}</span><div class="ov85-read-value">${esc(value||'—')}</div></div>`;let control;if(key==='category'&&type==='sample'){control=`<select name="category"><option value="">미분류</option>${[...new Set(['아우터','상의','하의','잡화',...(r?.category?[r.category]:[])])].map(v=>`<option value="${esc(v)}" ${r?.category===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`}else if(key==='notes'){control=`<textarea name="notes" rows="3" placeholder="기타 참고 사항">${esc(value)}</textarea>`}else{control=`<input name="${key}" ${key==='release_date'?'type="date"':'type="text"'} value="${esc(value)}" ${key==='name'?'required placeholder="한글 또는 영문 상품명"':''}>`}return `<label class="editor-field${wide?' editor-wide':''}"><span>${esc(label)}${key==='name'?'<span class="editor-required"> *</span>':''}</span>${control}</label>`};
d.innerHTML=`<form class="editor-form"><div class="editor-header"><div><h2 id="editorTitle">${r?(canEdit?'상품 정보 수정':'상품 정보'):'신규 상품 등록'}</h2>${r?`<p>${esc([r.style_code||r.name,r.color||r.color_code,r.size].filter(Boolean).join(' · '))}</p>`:''}</div><button type="button" id="editorX" class="editor-x" title="닫기" aria-label="닫기">×</button></div>
<div class="editor-body">
 <div class="ov81-image-column">
  <section class="ov81-photo-panel" data-ov81-photos>
   <div class="ov81-photo-head"><h3>상품 사진</h3><div class="ov85-photo-actions">${canEdit&&r?'<button type="button" class="editor-secondary" data-ov85-manage>이미지 관리</button>':''}<button type="button" class="editor-secondary" data-ov81-viewer disabled>크게 보기 ↗</button></div></div>
   <div class="ov81-photo-stage" data-ov81-stage><span>사진 조회 중…</span></div>
   <div class="ov81-photo-controls"><button type="button" class="editor-secondary" data-ov81-prev aria-label="이전 상품 사진" disabled>‹</button><div class="ov81-photo-meta"><strong data-ov81-label></strong><small data-ov81-count aria-live="polite"></small></div><button type="button" class="editor-secondary" data-ov81-next aria-label="다음 상품 사진" disabled>›</button></div>
   <div class="ov81-photo-strip" data-ov81-strip role="group" aria-label="상품 사진 선택" hidden></div>
  </section>
  <section class="editor-image-panel"><div class="ov81-photo-head"><h3>도식화 원본</h3>${r?'<button type="button" class="editor-secondary" data-ov85-drawing disabled>크게 보기 ↗</button>':''}</div><div class="${canEdit?'drop editor-drop':'ov85-drawing-read'}" ${canEdit?'tabindex="0" aria-label="도식화 이미지 드래그 앤 드롭"':''}><div class="editor-preview"><img id="preview" alt="상품 도식화" hidden><span id="editorImageEmpty">이미지 미등록</span></div>${canEdit?'<p>이미지를 이곳에 드래그하거나 선택하세요.</p><input type="file" accept="image/jpeg,image/png,image/webp" id="photo" hidden><button type="button" class="editor-secondary" id="choosePhoto">이미지 선택</button><small>JPG, PNG, WEBP · 최대 5MB</small>':''}</div>${canEdit&&r?`<label class="editor-remove" data-ov85-remove ${r.image_url?'':'hidden'}><input type="checkbox" id="removePhoto"> 기존 도식화 연결 해제</label>`:''}</section>
 </div>
 <div class="editor-fields">
  ${quickPick?`<section class="editor-section ov86-pick" data-ov86-pick aria-label="선택 상품 대여">
   <div class="ov86-pick-head"><h3>대여 선택 <small>저장된 옵션</small></h3><button type="button" class="editor-secondary" data-ov86-reload>재고 새로고침</button></div>
   <div class="ov86-stock-grid"><div><span>오늘 대여 가능</span><strong data-ov86-available>확인 중</strong></div><div><span>총 보유</span><strong data-ov86-total>—</strong></div><div><span>선택 목록</span><strong data-ov86-selected>미선택</strong></div></div>
   <div class="ov86-pick-actions"><label class="ov86-qty-label"><span>대여 수량</span><input type="text" inputmode="numeric" autocomplete="off" aria-label="대여 선택 수량" data-ov86-qty value="1" disabled></label><button type="button" class="ov86-pick-add" data-ov86-add disabled>대여 목록에 추가</button><button type="button" class="editor-secondary" data-ov86-remove disabled>선택 해제</button></div>
   <p class="ov86-pick-note" data-ov86-note>실제 대여 확정은 신청 화면에서 진행합니다.</p><p class="ov86-pick-status" data-ov86-status role="status" aria-live="polite"></p>
  </section>`:''}
  ${siblingOptions?`<section class="editor-section ov88-options" data-ov88-options aria-label="같은 품번 옵션 재고">
   <div class="ov88-options-head"><h3>같은 품번 옵션 <small data-ov88-summary></small></h3><button type="button" class="editor-secondary" data-ov88-toggle aria-expanded="false">전체 옵션 재고</button></div>
   <div data-ov88-body hidden><div class="ov88-controls"><label class="ov88-color-label"><span>색상</span><select data-ov88-color aria-label="옵션 색상 선택" disabled></select></label><label class="ov88-zero-label"><input type="checkbox" data-ov88-zero> 품절 상품 포함</label><button type="button" class="editor-secondary" data-ov88-reload>새로고침</button></div><div data-ov88-list></div><p data-ov88-status class="ov88-status" role="status" aria-live="polite"></p></div>
  </section>`:''}
  <section class="editor-section"><h3>기본 정보</h3><div class="editor-grid">${field('name',true)}${field('season')}${field('category')}${field('release_date')}${field('style_code')}</div></section>
  <section class="editor-section"><h3>상품 식별 및 옵션</h3><div class="editor-grid">${field('sku')}${field('barcode')}${field('color')}${field('color_code')}${field('size')}${field('location')}${canEdit?`<label class="editor-field editor-wide"><span>총 보유 수량</span><input name="quantity" type="number" min="0" step="1" value="${r?.quantity??0}" max="1000000" ${qtyEditable?'':'disabled'} required>${r?(qtyEditable?'<small>총 보유 수량을 직접 수정할 수 있습니다. 대여 중인 재고의 감소는 제한됩니다.</small>':'<small>직접 수정은 최고 관리자·부관리자만 가능합니다. 재고 관리자는 엑셀 재고 관리를 이용하세요.</small>'):''}</label>`:`<div class="editor-field editor-wide"><span>총 보유 수량</span><div class="ov85-read-value">${esc(r?.quantity??0)}</div></div>`}</div></section>
  ${ov95StyleSection(r)}
  <section class="editor-section"><h3>비고</h3><div class="editor-grid">${field('notes',true)}</div></section>
 </div>
</div><div class="editor-footer"><p id="editStatus" role="status" aria-live="polite"></p><div class="editor-actions"><button type="button" id="closeEdit" class="${canEdit?'editor-secondary':'primary'}">${canEdit?'취소':'닫기'}</button>${canEdit?'<button class="primary">저장하기</button>':''}</div></div></form>`;
 document.body.append(d);d.showModal();
 let file=null,objectUrl=null,busy=false,drawingRevision=0,managing=false;
 const q=sel=>d.querySelector(sel),f=q('form'),status=q('#editStatus'),preview=q('#preview'),empty=q('#editorImageEmpty'),removePhoto=q('#removePhoto'),drawingButton=q('[data-ov85-drawing]'),manage=q('[data-ov85-manage]');
 const alive=()=>d.isConnected&&d.open&&epoch===ticket&&profile?.id===user&&profile?.is_active===true;
 const updatePhotos=ov81BindEditorPhotos(d,r,refresh,()=>busy||managing);
 const syncPick=quickPick?ov86BindDetailPick(d,r,alive,()=>busy||managing):()=>{};
 const initialValues=canEdit?new Map([...fields.map(([key])=>key),'quantity'].map(key=>[key,f.elements[key]?.value])):null;
 const dirty=()=>!!(file||removePhoto?.checked||(initialValues&&[...initialValues].some(([key,value])=>f.elements[key]?.value!==value)));
 const syncSiblings=siblingOptions?ov88BindSiblingOptions(d,r,alive,()=>busy||managing,latest=>{
  if(!alive()||busy||managing)return;
  if(dirty()&&!confirm('저장하지 않은 상품 정보 변경이 있습니다. 변경을 취소하고 다른 옵션을 확인할까요?'))return;
  close();editItem(type,latest,refresh,{parent,trigger,openOptions:true});
 },openOptions):()=>{};
 function close(){drawingRevision++;if(objectUrl)URL.revokeObjectURL(objectUrl);if(d.open)d.close();d.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true});}
 q('#closeEdit').onclick=q('#editorX').onclick=()=>{if(!busy&&!managing)close();};
 d.oncancel=e=>{e.preventDefault();if(!busy&&!managing)close();};
 function syncDrawingButton(){if(drawingButton)drawingButton.disabled=busy||managing||!r?.image_url||!!file||!!removePhoto?.checked;syncPick();syncSiblings();}
 async function syncDrawing(){
  const revision=++drawingRevision;syncDrawingButton();
  if(removePhoto){q('[data-ov85-remove]').hidden=!r?.image_url;}
  if(file||removePhoto?.checked)return;
  preview.removeAttribute('src');preview.hidden=true;empty.hidden=false;empty.textContent=r?.image_url?'이미지 조회 중…':'이미지 미등록';
  if(!r?.image_url)return;
  try{const {data,error}=await db.storage.from('product-images').createSignedUrl(r.image_url,300);
   if(!alive()||revision!==drawingRevision||file||removePhoto?.checked)return;
   if(error||!data?.signedUrl)throw Error('조회 실패');
   preview.src=data.signedUrl;preview.hidden=false;empty.hidden=true;
  }catch(e){if(alive()&&revision===drawingRevision){empty.textContent='이미지 조회 불가';}}
 }
 if(drawingButton)drawingButton.onclick=()=>{if(alive()&&!drawingButton.disabled)void ov62OpenViewer(r,refresh,{parent:d,trigger:drawingButton,initialId:'drawing'});};
 void syncDrawing();
 if(!canEdit){f.onsubmit=e=>e.preventDefault();return;}
 q('#choosePhoto').onclick=()=>{if(!busy&&!managing)q('#photo').click();};
 function pick(x){
  if(!x||busy||managing)return;
  if(!['image/jpeg','image/png','image/webp'].includes(x.type)||x.size>5242880){status.textContent='JPG, PNG, WEBP 5MB 이하만 가능합니다.';return;}
  drawingRevision++;file=x;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(x);preview.src=objectUrl;preview.hidden=false;empty.hidden=true;if(removePhoto)removePhoto.checked=false;status.textContent='';syncDrawingButton();
 }
 q('#photo').onchange=e=>pick(e.target.files[0]);
 const drop=q('.editor-drop');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();pick(e.dataTransfer.files[0]);};
 if(removePhoto)removePhoto.onchange=()=>{if(busy||managing)return;
  if(removePhoto.checked){drawingRevision++;if(file){file=null;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;}preview.hidden=true;empty.hidden=false;empty.textContent='연결 해제 예정';syncDrawingButton();}
  else void syncDrawing();
 };
 if(manage)manage.onclick=()=>{
  if(!alive()||busy||managing||!admin()||!ov62CanOpen(d,[...document.querySelectorAll('dialog[open]')]))return;
  if(file||removePhoto?.checked){status.textContent='도식화 변경을 먼저 저장하거나 취소한 뒤 이미지 관리를 이용해주세요.';return;}
  managing=true;syncDrawingButton();
  void ov58OpenGallery(r,refresh,[],(changed,latest)=>{
   managing=false;if(!alive())return;
   if(changed&&latest&&latest.id===r.id){for(const key of ['image_url','image_gallery','image_order'])r[key]=latest[key];updatePhotos?.();void syncDrawing();}else syncDrawingButton();
   if(changed)status.textContent='이미지 변경이 저장되었습니다.';
  },{parent:d,trigger:manage}).catch(e=>{managing=false;if(alive()){status.textContent='이미지 관리 오류: '+e.message;syncDrawingButton();}});
 };
 f.onsubmit=async e=>{e.preventDefault();if(busy||managing||!alive()||!admin())return;busy=true;syncDrawingButton();if(manage)manage.disabled=true;const button=f.querySelector('.primary');button.disabled=true;d.querySelector('#editorX').disabled=true;d.querySelector('#closeEdit').disabled=true;d.querySelector('#choosePhoto').disabled=true;if(removePhoto)removePhoto.disabled=true;let uploaded=null,committed=false;try{const payload=Object.fromEntries(fields.map(([k])=>[k,f.elements[k].value.trim()||null]));if(!payload.name)throw Error('상품명을 입력하세요.');if(!r||qtyEditable){const qty=Number(f.elements.quantity.value);if(f.elements.quantity.value.trim()===''||!Number.isInteger(qty)||qty<0||qty>1000000)throw Error('총 보유 수량은 0~1,000,000 사이의 정수로 입력하세요.');if(!r){payload.item_type=type;payload.quantity=qty}else if(qty!==Number(r.quantity)){if(!canDirectQuantity())throw Error('총 보유 수량 수정 권한이 없습니다.');payload.quantity=qty;}}
// ERP variants use style/color codes and size. A quantity-only edit does not re-match the product.
 const identityKeys=payload.style_code&&payload.color_code?['style_code','color_code','size']:['name','color','size'];
 const oldValue=k=>String(r?.[k]??'').trim()||null;
 if(!r||identityKeys.some(k=>payload[k]!==oldValue(k))){
let matchQuery=db.from('inventory').select('*').eq('item_type',type).is('deleted_at',null);
for(const key of identityKeys)matchQuery=payload[key]===null?matchQuery.is(key,null):matchQuery.eq(key,payload[key]);
if(r)matchQuery=matchQuery.neq('id',r.id);
const {data:matches,error:matchError}=await matchQuery.limit(2);if(matchError)throw matchError;
if(matches.length>1)throw Error('동일 상품 식별 정보의 기존 재고가 여러 건입니다. 기존 항목을 확인해주세요.');
if(matches.length===1){if(r)throw Error('동일 상품 식별 정보의 다른 재고가 이미 있습니다. 기존 항목을 수정해주세요.');const existing=matches[0];if(confirm('동일 상품 식별 정보의 기존 재고가 있습니다. 신규 등록 대신 기존 상품 수정 화면을 열까요? 기존 수량과 대여 이력은 유지됩니다.')){close();editItem(type,existing,refresh,{parent,trigger});const editor=document.querySelector('#editor');if(editor&&payload.barcode)editor.querySelector('[name=barcode]').value=payload.barcode;}return;}}
if(file){uploaded=crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);const {error}=await db.storage.from('product-images').upload(uploaded,file,{contentType:file.type});if(error){uploaded=null;throw error}payload.image_url=uploaded}else if(d.querySelector('#removePhoto')?.checked)payload.image_url=null;let query=r?db.from('inventory').update(payload).eq('id',r.id):db.from('inventory').insert(payload);if(r){query=query.is('deleted_at',null);if(Object.prototype.hasOwnProperty.call(payload,'quantity'))query=query.eq('quantity',r.quantity);}const {data:saved,error}=await query.select('id').maybeSingle();if(error)throw error;if(!saved)throw Error('상품 또는 수량 정보가 변경되었습니다. 창을 닫고 새로고침 후 다시 수정하세요.');committed=true;close();await refresh()}catch(e){if(uploaded&&!committed)await db.storage.from('product-images').remove([uploaded]);status.textContent='저장 오류: '+e.message}finally{busy=false;button.disabled=false;d.querySelector('#editorX').disabled=false;d.querySelector('#closeEdit').disabled=false;d.querySelector('#choosePhoto').disabled=false;if(removePhoto)removePhoto.disabled=false;if(manage)manage.disabled=false;syncDrawingButton();}}}

const cart=new Map();
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
async function rpc(name,args){const {data,error}=await db.rpc(name,args);if(error)throw Error(error.message);return data}
function updateCartButton(){const b=$('#cartButton');if(b)b.textContent=`대여하기 (${cart.size})`;const picks=$('#ov64SelectionButton');if(picks)picks.textContent=`선택 목록 (${cart.size})`;inventoryPageCartSync?.();}
// V64 — review the in-memory rental selection across filters/pages; no reservation or database write occurs here.
function ov64PageEligible(rows){return [...new Map((rows||[]).filter(r=>r?.id&&ov63CanPick(r)).map(r=>[r.id,r])).values()];}
function ov64SetPageSelection(rows,selected,target){
 let changed=0;
 for(const r of ov64PageEligible(rows)){
  if(selected){if(!target.has(r.id)){target.set(r.id,{...r,wanted:1});changed++;}}
  else if(target.delete(r.id))changed++;
 }
 return changed;
}
function ov64SelectionIssue(row,latest,ready){
 if(!ready)return '재고 확인 전';
 if(!latest)return '현재 조회할 수 없는 상품입니다. 선택에서 제거해주세요.';
 const total=Number(latest.quantity);
 if(!Number.isInteger(total)||total<1)return '총 보유 수량이 없습니다.';
 if(!Number.isInteger(row.wanted)||row.wanted<1)return '대여 수량을 1개 이상 입력해주세요.';
 if(row.wanted>total)return '총 보유 수량을 초과했습니다.';
 return '';
}
async function ov64ReadPicks(ids,current){
 const result=new Map();
 const unique=[...new Set(ids)];
 for(let n=0;n<unique.length;n+=100){
  if(!current())return null;
  const batch=unique.slice(n,n+100),allowed=new Set(batch);
  const {data,error}=await db.from('inventory').select('*').in('id',batch).is('deleted_at',null);
  if(!current())return null;
  if(error)throw Error(error.message||'상품 조회 실패');
  if(!Array.isArray(data))throw Error('재고 조회 응답 오류');
  for(const row of data){
   if(!allowed.has(row.id)||result.has(row.id))throw Error('재고 식별 정보 오류');
   result.set(row.id,row);
  }
 }
 return result;
}
function ov64PickSearch(row,term,type){
 if(type&&row.item_type!==type)return false;
 const query=String(term??'').normalize('NFKC').trim().toUpperCase();
 if(!query)return true;
 const value=[row.name,row.style_code,row.sku,row.barcode,row.color,row.color_code,row.size,row.season,row.location].map(x=>String(x??'').normalize('NFKC').toUpperCase()).join(' ');
 return query.split(/\s+/).every(word=>value.includes(word));
}
function ov64PickWorkbookRows(rows,available){
 const headers=['구분','상품명','품번','시즌','색상','색상코드','사이즈','SKU','바코드','보관 위치','선택 수량','총 보유 수량','오늘 대여 가능'];
 return [headers,...rows.map(r=>[r.item_type==='sample'?'샘플':r.item_type==='prop'?'소품':'기타',r.name,r.style_code,r.season,r.color,r.color_code,r.size,r.sku,r.barcode,r.location,r.wanted,r.quantity,available.has(r.id)?available.get(r.id):'조회 불가'].map((v,i)=>i>=10&&typeof v==='number'?v:String(v??'')))];
}
// V66 — reusable rental preparations. Store only option IDs and requested quantities per account.
// A saved list never creates, updates, or reserves inventory.
const OV66_MAX_LISTS=30,OV66_MAX_ITEMS=2000;
function ov66Key(user){return 'ov66-preparations:'+String(user);}
function ov66Title(value){return String(value??'').trim().normalize('NFKC');}
function ov66ValidId(value){return typeof value==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value);}
function ov66ReadLists(user){
 const raw=localStorage.getItem(ov66Key(user));
 if(raw===null)return [];
 const parsed=JSON.parse(raw),ids=new Set(),names=new Set();
 if(!Array.isArray(parsed)||parsed.length>OV66_MAX_LISTS)throw Error('저장 목록 형식이 올바르지 않습니다.');
 for(const entry of parsed){
  const name=entry&&typeof entry.title==='string'?ov66Title(entry.title):'';
  const key=name.toLowerCase(),itemIds=new Set();
  if(!entry||!ov66ValidId(entry.id)||ids.has(entry.id)||!name||name.length>60||names.has(key)||!Array.isArray(entry.items)||!entry.items.length||entry.items.length>OV66_MAX_ITEMS)throw Error('저장 목록 형식이 올바르지 않습니다.');
  ids.add(entry.id);names.add(key);
  for(const item of entry.items){
   if(!item||!ov66ValidId(item.id)||itemIds.has(item.id)||!Number.isSafeInteger(item.wanted)||item.wanted<1)throw Error('저장 상품 정보가 올바르지 않습니다.');
   itemIds.add(item.id);
  }
 }
 return parsed;
}
function ov66Capture(rows){
 if(!rows.length||rows.length>OV66_MAX_ITEMS)throw Error('목록에는 1~2,000개 옵션을 저장할 수 있습니다.');
 const ids=new Set();
 return rows.map(row=>{
  if(!ov66ValidId(row.id)||ids.has(row.id)||!Number.isSafeInteger(row.wanted)||row.wanted<1)throw Error('상품 또는 선택 수량을 확인해주세요.');
  ids.add(row.id);return {id:row.id,wanted:row.wanted};
 });
}
function ov66MergePlan(items,current,fresh){
 const additions=[];let duplicate=0,missing=0;
 for(const item of items){
  if(current.has(item.id)){duplicate++;continue;}
  const row=fresh.get(item.id);
  if(!row||!['sample','prop'].includes(row.item_type)){missing++;continue;}
  // Dates are not saved: the user must choose the new rental period.
  additions.push({...row,wanted:item.wanted,due34:undefined,open34:false});
 }
 return {additions,duplicate,missing};
}
// V76 — a local picking checklist for the current rental preparation dialog.
// It never changes the cart, stock, or rental records.
const OV76_MAX=2000,OV76_PAGE=25;
function ov76Signature(row){
 return JSON.stringify([row.id,row.item_type,row.name,row.style_code,row.sku,row.barcode,row.color,row.color_code,row.size,row.season,row.category,row.location,row.quantity,row.wanted]);
}
function ov76Count(value,wanted){
 if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))return null;
 const n=Number(value);return Number.isSafeInteger(n)&&n>=0&&n<=wanted?n:null;
}
function ov76Prepared(row,draft){
 const record=draft.get(String(row.id));
 return record&&record.signature===ov76Signature(row)?ov76Count(record.count,row.wanted)??0:0;
}
function ov76SetPrepared(row,draft,value){
 const count=ov76Count(value,row.wanted);if(count===null)throw Error('준비 수량은 0~'+row.wanted+'개로 입력해주세요.');
 const id=String(row.id);
 if(!count)draft.delete(id);else draft.set(id,{signature:ov76Signature(row),count});
 return count;
}
function ov76SyncDraft(rows,latest,draft){
 const valid=new Map();
 for(const row of rows){
  const fresh=latest.get(row.id);
  if(fresh&&!ov64SelectionIssue(row,fresh,true)&&['sample','prop'].includes(fresh.item_type)&&ov73Quantity(fresh)!==null&&Number.isSafeInteger(row.wanted))valid.set(String(row.id),{...fresh,wanted:row.wanted});
 }
 for(const [id,record] of draft){
  const row=valid.get(id);
  if(!row||record.signature!==ov76Signature(row)||ov76Count(record.count,row.wanted)===null)draft.delete(id);
 }
 return valid;
}
function ov76Rows(rows,latest,draft){
 if(!rows.length||rows.length>OV76_MAX)throw Error('피킹 목록에는 1~'+OV76_MAX.toLocaleString('ko-KR')+'개 옵션을 선택해주세요.');
 const valid=ov76SyncDraft(rows,latest,draft);
 if(valid.size!==rows.length)throw Error('선택 상품과 수량을 다시 확인해주세요.');
 return [...valid.values()];
}
function ov76Totals(rows,draft,available){
 let wanted=0,prepared=0,done=0,short=0,unknown=0,missing=0;
 for(const row of rows){
  const n=ov76Prepared(row,draft),a=ov75Availability(row,available);
  wanted+=row.wanted;prepared+=n;done+=n===row.wanted?1:0;short+=a!==null&&a<row.wanted?1:0;unknown+=a===null?1:0;missing+=!String(row.location??'').trim()?1:0;
 }
 return {options:rows.length,wanted,prepared,remaining:wanted-prepared,done,short,unknown,missing};
}
function ov76State(row,draft){
 const count=ov76Prepared(row,draft);return count===row.wanted?'done':count>0?'partial':'pending';
}
function ov76StateLabel(state){return state==='done'?'준비 완료':state==='partial'?'일부 준비':'미준비';}
function ov76Matches(row,draft,available,search,type,state){
 if(type&&row.item_type!==type)return false;
 const actual=ov76State(row,draft),a=ov75Availability(row,available);
 if(state==='todo'&&actual==='done'||state==='done'&&actual!=='done'||state==='short'&&!(a!==null&&a<row.wanted)||state==='missing'&&String(row.location??'').trim())return false;
 return ov75Search(row,search);
}
function ov76WorkbookRows(groups,draft,available,snapshot){
 return [['구분','보관 위치 구분','보관 위치 (원본)','상품명','품번','시즌','색상','색상코드','사이즈','SKU','바코드','선택 수량','준비 수량','남은 준비','오늘 대여 가능','준비 상태','재고 조회 완료 (KST)'],...groups.flatMap(g=>g.rows.map(r=>{
  const count=ov76Prepared(r,draft),a=ov75Availability(r,available);
  return [r.item_type==='sample'?'샘플':'소품',ov68LocationLabel(g.location),String(r.location??''),String(r.name??''),String(r.style_code??''),String(r.season??''),String(r.color??''),String(r.color_code??''),String(r.size??''),String(r.sku??''),String(r.barcode??''),r.wanted,count,r.wanted-count,a??'조회 불가',ov76StateLabel(ov76State(r,draft)),snapshot];
 }))];
}
function ov76PrintDocument(groups,draft,available,snapshot,printedAt){
 const all=groups.flatMap(g=>g.rows);if(!all.length||all.length>OV76_MAX)throw Error('인쇄할 상품은 1~'+OV76_MAX+'개 옵션이어야 합니다.');
 const n=v=>v.toLocaleString('ko-KR'),t=ov76Totals(all,draft,available);
 const body=groups.map(g=>{
  const p=ov76Totals(g.rows,draft,available);
  return '<tr class="location"><td colspan="8"><strong>'+esc(ov68LocationLabel(g.location))+'</strong> · '+n(p.options)+'개 옵션 · 준비 '+n(p.prepared)+' / '+n(p.wanted)+'개 · 남은 '+n(p.remaining)+'개</td></tr>'+
  g.rows.map(r=>{
   const count=ov76Prepared(r,draft),a=ov75Availability(r,available);
   return '<tr><td><small>'+esc(r.item_type==='sample'?'샘플':'소품')+'</small><strong>'+esc(r.style_code||'—')+'</strong></td><td>'+esc(r.name||'상품명 미등록')+'</td><td>'+esc([r.color||r.color_code,r.size].filter(Boolean).join(' / ')||'—')+'</td><td><small>SKU '+esc(r.sku||'—')+'</small><small>바코드 '+esc(r.barcode||'—')+'</small></td><td class="num">'+n(r.wanted)+'</td><td class="num">'+n(count)+'</td><td class="num">'+(a===null?'조회 불가':n(a))+'</td><td class="check"><span class="box'+(count===r.wanted?' done':'')+'">'+(count===r.wanted?'✓':'')+'</span></td></tr>';
  }).join('');
 }).join('');
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>OV 피킹 체크리스트</title><style>'+
 '@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;background:#edeff3;color:#171717;font-family:Arial,"Malgun Gothic",sans-serif;font-size:10pt}.actions{position:sticky;top:0;display:flex;align-items:center;gap:8px;background:#fff;padding:12px 20px;border-bottom:1px solid #ddd;z-index:2}.actions button{background:#2455db;color:#fff;font-weight:700;border:0;padding:10px 16px;border-radius:5px;cursor:pointer}.actions button+button{background:#fff;color:#344054;border:1px solid #ccc}.report{width:min(1140px,100%);margin:12px auto;background:#fff;padding:18px;box-shadow:0 2px 8px #0001}h1{margin:0 0 6px;font-size:18pt}p{margin:4px 0;font-size:9pt;line-height:1.4;color:#455065}.summary{display:flex;gap:20px;flex-wrap:wrap;font-weight:700;margin:12px 0}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:9pt}thead{display:table-header-group}th,td{border:1px solid #cdd2da;padding:6px 7px;text-align:left;overflow-wrap:anywhere;vertical-align:middle}th{background:#e9edf3;font-weight:700}th:nth-child(1){width:15%}th:nth-child(2){width:28%}th:nth-child(3){width:12%}th:nth-child(4){width:19%}th:nth-child(5),th:nth-child(6),th:nth-child(7){width:7%}th:nth-child(8){width:5%}td small,td strong{display:block}td small{font-size:8pt;color:#455065}.num,.check{text-align:center}.box{display:inline-flex;align-items:center;justify-content:center;width:4mm;height:4mm;border:1px solid #666;font-size:10pt}.box.done{color:#2455db;font-weight:700}.location td{background:#edf3ff;color:#1945a5;font-size:9pt;font-weight:600}.location{break-after:avoid;page-break-after:avoid}tr{break-inside:avoid;page-break-inside:avoid}@media print{body{background:white}.actions{display:none!important}.report{width:auto;margin:0;padding:0;box-shadow:none}th,.location td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>'+
 '<div class="actions"><button id="ov76Print">인쇄 / PDF 저장</button><button id="ov76Close">닫기</button><span>A4 가로</span></div><main class="report"><h1>촬영·대여 준비 피킹 체크리스트</h1><p>재고 조회 완료: '+esc(snapshot||'—')+' KST · 출력: '+esc(printedAt)+' KST</p><div class="summary"><span>선택 '+n(t.options)+'개 옵션</span><span>준비 수량 '+n(t.prepared)+' / '+n(t.wanted)+'개</span><span>남은 '+n(t.remaining)+'개</span><span>완료 '+n(t.done)+'개 옵션</span></div><p>준비 수량은 작업 체크용이며 실제 대여 신청 또는 재고 차감이 아닙니다. 오늘 가용은 조회 시점 기준으로, 대여 기간의 재고를 보장하지 않습니다.</p><table><thead><tr><th>구분 / 품번</th><th>상품명</th><th>색상 / 사이즈</th><th>SKU / 바코드</th><th>선택</th><th>준비</th><th>오늘 가용</th><th>체크</th></tr></thead><tbody>'+body+'</tbody></table></main></body></html>';
}
// V77 — keyboard-wedge barcode/SKU picking, scoped to the selected options.
// No scan submits a rental or changes actual inventory.
function ov77PickScan(items,draft,input){
 const matches=ov71FindCodes(items,input);
 if(!matches.length)return {state:'missing'};
 if(matches.length>1)return {state:'duplicate',matches};
 const row=matches[0].row,before=ov76Prepared(row,draft);
 if(before===row.wanted)return {state:'full',row,before};
 const after=ov76SetPrepared(row,draft,before+1);
 return {state:'added',row,before,after,signature:ov76Signature(row)};
}
function ov77UndoPick(items,draft,record){
 if(record?.state!=='added')return null;
 const row=items.find(r=>String(r.id)===String(record.row.id));
 if(!row||ov76Signature(row)!==record.signature||ov76Prepared(row,draft)!==record.after)return null;
 ov76SetPrepared(row,draft,record.before);return row;
}
function ov77PickLabel(row){
 return [row.style_code,row.name,[row.color||row.color_code,row.size].filter(Boolean).join(' / '),row.location?'보관 '+row.location:'위치 미등록'].filter(Boolean).join(' · ')||'상품';
}
function ov76OpenChecklist(parent,parentAlive,rows,latest,available,draft,snapshot,onClose){
 if(!parentAlive()||!parent.open||parent.querySelector('dialog.ov76-checklist[open]'))return;
 const items=ov76Rows(rows,latest,draft),groups=ov75Group(items);
 const d=document.createElement('dialog');d.className='ov76-checklist';d.setAttribute('aria-labelledby','ov76Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov76Title">피킹 체크리스트</h2><p>선택 상품 · 보관 위치 순서로 준비 수량 체크</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov76-body"><div class="ov76-summary"><div><span>완료 옵션</span><strong data-ov76-done>—</strong></div><div><span>준비 수량</span><strong data-ov76-prepared>—</strong></div><div><span>남은 준비 수량</span><strong data-ov76-remaining>—</strong></div><div><span>오늘 가용 부족 옵션</span><strong data-ov76-short>—</strong></div></div>
 <div class="ov76-progress" data-ov76-progress role="progressbar" aria-label="준비 완료 수량" aria-valuemin="0"><i data-ov76-fill></i></div>
 <section class="ov77-scan" aria-label="바코드 피킹"><form data-ov77-form><label for="ov77PickCode">바코드 / SKU 스캔</label><div class="ov77-scan-controls"><input id="ov77PickCode" type="text" placeholder="스캔 또는 직접 입력 후 Enter" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="primary">1개 준비</button><button type="button" class="editor-secondary" data-ov77-undo disabled>직전 스캔 취소</button></div></form><p class="ov77-scan-status" role="status" aria-live="polite" data-ov77-status>선택 목록에서 정확히 일치하는 바코드 또는 SKU만 체크합니다.</p><p class="ov77-scan-note">검색·필터·페이지와 관계없이 선택 목록 전체에서 조회합니다. 중복 코드는 수동으로 확인해주세요.</p></section>
 <div class="ov76-toolbar"><input data-ov76-search type="search" aria-label="피킹 상품 검색" placeholder="상품명 / 품번 / 바코드 / 보관 위치"><select data-ov76-type aria-label="상품 구분"><option value="">샘플·소품 전체</option><option value="sample">샘플</option><option value="prop">소품</option></select><select data-ov76-state aria-label="준비 상태"><option value="">전체 준비 상태</option><option value="todo">남은 준비 상품</option><option value="done">준비 완료</option><option value="short">오늘 가용 부족</option><option value="missing">위치 미등록·공백</option></select><button type="button" class="editor-secondary" data-ov76-reset>전체 체크 초기화</button></div>
 <p class="ov76-status" data-ov76-status role="status" aria-live="polite"></p><div class="ov76-table-wrap" tabindex="0" role="region" aria-label="피킹 상품 목록"><table><thead><tr><th>상품 / 옵션</th><th>오늘 가용</th><th>선택 수량</th><th>준비 수량</th><th>상태</th></tr></thead><tbody data-ov76-list></tbody></table><p data-ov76-empty hidden>조건에 해당하는 상품이 없습니다.</p></div>
 <div class="ov76-pages"><button type="button" class="editor-secondary" data-ov76-prev disabled>이전</button><span data-ov76-page>—</span><button type="button" class="editor-secondary" data-ov76-next disabled>다음</button></div><p class="ov76-hint">체크 기록은 현재 대여 준비 목록 창에서만 유지됩니다. 수량·상품 정보가 변경되면 해당 체크를 초기화합니다. 실제 재고나 대여 신청은 변경하지 않습니다.</p></div>
 <div class="ov-detail-footer"><p data-ov76-time>재고 조회: ${esc(snapshot||'—')} (KST)</p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-ov76-close>준비 목록으로 돌아가기</button><button type="button" class="editor-secondary" data-ov76-print>전체 인쇄</button><button type="button" class="primary" data-ov76-export>전체 체크리스트 엑셀</button></div></div>`;
 parent.append(d);d.showModal();
 const q=s=>d.querySelector(s),list=q('[data-ov76-list]'),search=q('[data-ov76-search]'),type=q('[data-ov76-type]'),state=q('[data-ov76-state]'),reset=q('[data-ov76-reset]'),status=q('[data-ov76-status]'),prev=q('[data-ov76-prev]'),next=q('[data-ov76-next]');
 const alive=()=>parentAlive()&&d.isConnected&&d.open;
 let visible=[],page=0,loader=null,rowViews=new Map(),groupViews=new Map(),lastScan=null;
 const scanForm=q('[data-ov77-form]'),scanInput=q('#ov77PickCode'),undoScan=q('[data-ov77-undo]'),scanStatus=q('[data-ov77-status]');
 function scanSay(message,tone='normal'){scanStatus.textContent=message;scanStatus.dataset.tone=tone;}
 function invalidateScan(row=null){
  if(lastScan&&(!row||String(lastScan.row.id)===String(row.id))){
   lastScan=null;undoScan.disabled=true;scanSay('준비 수량을 직접 변경했습니다. 다음 상품을 스캔할 수 있습니다.');
  }
 }
 function updateAfterScan(row){
  // Preserve the user's filters; a finished item can disappear from the remaining-only list.
  if(state.value==='todo'||state.value==='done')apply(false);
  else{syncRow(row);const g=groups.find(g=>g.key===ov75GroupKey(row));if(g)syncGroup(g);summary();}
 }
 const fmt=n=>n.toLocaleString('ko-KR');
 function say(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function summary(){
  const p=ov76Totals(items,draft,available);
  q('[data-ov76-done]').textContent=fmt(p.done)+' / '+fmt(p.options);
  q('[data-ov76-prepared]').textContent=fmt(p.prepared)+' / '+fmt(p.wanted)+'개';
  q('[data-ov76-remaining]').textContent=fmt(p.remaining)+'개';
  q('[data-ov76-short]').textContent=fmt(p.short)+'개'+(p.unknown?' · 조회 불가 '+fmt(p.unknown):'');
  const progress=q('[data-ov76-progress]');progress.setAttribute('aria-valuemax',String(p.wanted));progress.setAttribute('aria-valuenow',String(p.prepared));q('[data-ov76-fill]').style.width=(p.wanted?p.prepared/p.wanted*100:0)+'%';
  reset.disabled=!p.prepared;
  return p;
 }
 function close(){loader?.disconnect();d.close();d.remove();if(parentAlive())onClose();}
 q('.ov-detail-x').onclick=q('[data-ov76-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close();};
 function syncRow(row){
  const view=rowViews.get(String(row.id));if(!view)return;
  const count=ov76Prepared(row,draft),stateValue=ov76State(row,draft);view.input.value=String(count);view.minus.disabled=count===0;view.plus.disabled=count===row.wanted;
  view.badge.textContent=ov76StateLabel(stateValue);view.badge.className='ov76-chip '+stateValue;
  view.done.textContent=stateValue==='done'?'완료 해제':'준비 완료';view.done.setAttribute('aria-pressed',String(stateValue==='done'));view.tr.classList.toggle('is-done',stateValue==='done');
 }
 function syncGroup(g){
  const view=groupViews.get(g.key);if(!view)return;const p=ov76Totals(g.rows,draft,available);
  view.textContent='위치 전체 '+fmt(p.done)+'/'+fmt(p.options)+'개 옵션 완료 · 준비 '+fmt(p.prepared)+'/'+fmt(p.wanted)+'개';
 }
 function change(row,value){
  if(!alive())return;
  try{
   const before=ov76Prepared(row,draft),after=ov76SetPrepared(row,draft,value);
   if(before!==after)invalidateScan(row);
   updateAfterScan(row);
   say((row.name||'상품')+' · 준비 '+ov76Prepared(row,draft)+' / '+row.wanted+'개');
  }catch(e){syncRow(row);say(e.message,true);}
 }
 function render(){
  if(!alive())return;
  loader?.disconnect();list.replaceChildren();rowViews=new Map();groupViews=new Map();
  const pages=Math.max(1,Math.ceil(visible.length/OV76_PAGE));page=Math.max(0,Math.min(page,pages-1));q('[data-ov76-empty]').hidden=!!visible.length;
  q('[data-ov76-page]').textContent=(page+1)+' / '+pages+' · '+fmt(visible.length)+'개 옵션';prev.disabled=page===0;next.disabled=page>=pages-1;
  loader=ov63PhotoLoader(()=>alive()&&list.isConnected);
  let last=null;
  for(const row of visible.slice(page*OV76_PAGE,(page+1)*OV76_PAGE)){
   const key=ov75GroupKey(row),g=groups.find(g=>g.key===key);
   if(key!==last){
    const tr=document.createElement('tr');tr.className='ov76-location';tr.innerHTML='<td colspan="5"><strong>'+esc(ov68LocationLabel(g.location))+'</strong><span data-ov76-group-progress></span></td>';list.append(tr);groupViews.set(key,tr.querySelector('[data-ov76-group-progress]'));syncGroup(g);last=key;
   }
   const tr=document.createElement('tr'),a=ov75Availability(row,available),label=esc(row.name||'상품');
   tr.innerHTML='<td><div class="ov76-product"><div class="ov76-photo" aria-label="상품 이미지"></div><div><small>'+esc(row.item_type==='sample'?'샘플':'소품')+' · '+esc(row.style_code||'품번 미등록')+'</small><strong>'+esc(row.name||'상품명 미등록')+'</strong><small>'+esc([row.color||row.color_code,row.size].filter(Boolean).join(' / ')||'—')+'</small><small>'+(row.barcode?'바코드 ':'SKU ')+esc(row.barcode||row.sku||'—')+'</small></div></div></td><td class="ov76-num">'+(a===null?'<span class="ov76-muted">조회 불가</span>':fmt(a)+(a<row.wanted?'<small class="ov76-short">부족</small>':''))+'</td><td class="ov76-num">'+fmt(row.wanted)+'</td><td><div class="ov76-step"><button type="button" data-ov76-minus aria-label="'+label+' 준비 수량 감소">−</button><input type="number" min="0" max="'+row.wanted+'" step="1" data-ov76-qty aria-label="'+label+' 준비 수량"><button type="button" data-ov76-plus aria-label="'+label+' 준비 수량 증가">+</button></div></td><td><span data-ov76-badge></span><button type="button" data-ov76-complete class="ov76-complete"></button></td>';
   const input=tr.querySelector('[data-ov76-qty]'),minus=tr.querySelector('[data-ov76-minus]'),plus=tr.querySelector('[data-ov76-plus]'),badge=tr.querySelector('[data-ov76-badge]'),done=tr.querySelector('[data-ov76-complete]');
   rowViews.set(String(row.id),{tr,input,minus,plus,badge,done});list.append(tr);syncRow(row);
   input.onchange=()=>change(row,input.value);minus.onclick=()=>change(row,ov76Prepared(row,draft)-1);plus.onclick=()=>change(row,ov76Prepared(row,draft)+1);done.onclick=()=>change(row,ov76State(row,draft)==='done'?0:row.wanted);
   const pic=tr.querySelector('.ov76-photo');pic.textContent='미등록';
   if(ov58Ordered(row).length)loader.queue(pic,()=>void ov58Paint(pic,row,()=>alive()&&pic.isConnected));
  }
  summary();
 }
 function apply(resetPage=true){
  visible=groups.flatMap(g=>g.rows).filter(r=>ov76Matches(r,draft,available,search.value,type.value,state.value));if(resetPage)page=0;render();
  say(fmt(visible.length)+'개 옵션 표시 / 전체 '+fmt(items.length)+'개');
 }
 search.oninput=type.onchange=state.onchange=()=>apply();
 reset.onclick=()=>{if(!alive()||!draft.size||!confirm('전체 선택 상품의 준비 체크를 초기화할까요? 실제 재고와 대여 선택은 유지됩니다.'))return;draft.clear();invalidateScan();apply();say('준비 체크를 초기화했습니다.');};
 scanForm.onsubmit=e=>{
  e.preventDefault();if(!alive())return;
  if(!scanInput.value.trim()){scanInput.focus({preventScroll:true});return;}
  try{
   const result=ov77PickScan(items,draft,scanInput.value);
   if(result.state==='missing')scanSay('선택 목록에 일치하는 바코드/SKU가 없습니다. 준비 수량은 변경되지 않았습니다.','error');
   else if(result.state==='duplicate')scanSay('선택 목록에 동일 코드가 '+result.matches.length+'개 옵션 있습니다. 색상·사이즈를 확인하고 수동 체크해주세요.','error');
   else if(result.state==='full')scanSay(ov77PickLabel(result.row)+' · 이미 준비 완료 ('+result.before+'/'+result.row.wanted+'개).','warning');
   else{
    lastScan=result;undoScan.disabled=false;updateAfterScan(result.row);
    scanSay(ov77PickLabel(result.row)+' · 준비 '+result.after+' / '+result.row.wanted+'개'+(result.after===result.row.wanted?' · 준비 완료':' · 1개 추가'),'success');
   }
  }catch(e){scanSay(e.message||String(e),'error');}
  finally{scanInput.value='';if(alive())scanInput.focus({preventScroll:true});}
 };
 undoScan.onclick=()=>{
  if(!alive()||!lastScan)return;
  const record=lastScan,row=ov77UndoPick(items,draft,record);lastScan=null;undoScan.disabled=true;
  if(row){updateAfterScan(row);scanSay(ov77PickLabel(row)+' · 직전 스캔 취소 · 준비 '+record.before+' / '+row.wanted+'개','success');}
  else scanSay('준비 수량이 변경되어 직전 스캔을 취소할 수 없습니다. 수동으로 확인해주세요.','warning');
  scanInput.focus({preventScroll:true});
 };
 prev.onclick=()=>{if(alive()&&page>0){page--;render();q('.ov76-table-wrap').scrollTop=0;}};
 next.onclick=()=>{if(alive()&&(page+1)*OV76_PAGE<visible.length){page++;render();q('.ov76-table-wrap').scrollTop=0;}};
 q('[data-ov76-export]').onclick=()=>{
  if(!alive())return;
  try{downloadWorkbook(xWorkbook(ov76WorkbookRows(groups,draft,available,snapshot),'피킹 체크리스트',{columnWidths:[12,24,24,44,22,12,18,14,12,22,22,14,14,14,17,18,25],freezeHeader:true,filter:true}),'OV-피킹체크리스트-'+today()+'.xlsx');say('전체 '+fmt(items.length)+'개 옵션의 체크리스트를 다운로드합니다.');}
  catch(e){say('엑셀 다운로드 실패: '+(e.message||String(e)),true);}
 };
 q('[data-ov76-print]').onclick=()=>{
  if(!alive())return;let win=null;
  try{
   const html=ov76PrintDocument(groups,draft,available,snapshot,ov75Time());win=window.open('','_blank');if(!win){say('팝업이 차단되었습니다. 인쇄 탭을 허용해주세요.',true);return;}
   win.opener=null;win.document.open();win.document.write(html);win.document.close();win.document.getElementById('ov76Print').onclick=()=>win.print();win.document.getElementById('ov76Close').onclick=()=>win.close();say('전체 피킹 체크리스트 인쇄 미리보기를 열었습니다.');
  }catch(e){if(win&&!win.closed)try{win.close();}catch{}say('인쇄 실패: '+(e.message||String(e)),true);}
 };
 state.value='';type.value='';apply();
}

async function ov64OpenPicks(refresh){
 if(!profile?.is_active||document.querySelector('dialog[open]'))return;
 const ticket=epoch,user=profile.id,d=document.createElement('dialog');d.className='ov64-picks-dialog';d.setAttribute('aria-labelledby','ov64Title');
 d.innerHTML=`<div class="ov-detail-header"><div><h2 id="ov64Title">대여 준비 목록</h2><p>샘플·소품 선택 목록 · 실제 대여 신청 전</p></div><button class="ov-detail-x" type="button" aria-label="닫기">×</button></div>
 <div class="ov64-body"><div class="ov64-overview"><div><span>선택 옵션</span><strong data-count>0</strong></div><div><span>선택 수량</span><strong data-total>0</strong></div><div><span>확인 필요</span><strong data-issues>—</strong></div></div>
 <div class="ov64-toolbar"><input type="search" data-search aria-label="선택 상품 검색" placeholder="상품명 / 품번 / 색상 / 사이즈 검색"><select data-type aria-label="상품 구분"><option value="">전체 구분</option><option value="sample">샘플</option><option value="prop">소품</option></select><button type="button" class="editor-secondary" data-reload>재고 새로고침</button><button type="button" class="editor-secondary" data-export disabled>전체 선택 엑셀</button><button type="button" class="ov76-open" data-ov76-open disabled>피킹 체크리스트</button><button type="button" class="ov64-clear" data-clear>전체 선택 해제</button></div>
 <details class="ov66-saved"><summary>저장한 대여 준비 목록 <span data-saved-count>0개</span></summary>
  <div class="ov66-saved-body">
   <div class="ov66-saved-row"><input type="text" data-saved-name maxlength="60" aria-label="새 목록 이름" placeholder="목록 이름 (예: 룩북 촬영)"><button type="button" class="editor-secondary" data-saved-save>현재 선택 저장</button></div>
   <div class="ov66-saved-row"><select data-saved-select aria-label="저장 목록 선택"><option value="">저장한 목록 선택</option></select><button type="button" class="editor-secondary" data-saved-load>선택 목록에 추가</button><button type="button" class="ov64-clear" data-saved-delete>삭제</button></div>
   <p class="ov66-saved-hint">이 계정의 현재 브라우저에 저장됩니다. 이미 선택한 상품은 수량을 유지하며, 대여 일정과 실제 재고는 변경되지 않습니다.</p>
   <p data-saved-status role="status" aria-live="polite"></p>
  </div>
 </details>
 <p data-visible class="ov64-visible"></p>
 <div class="ov64-list" data-list></div>
 <p class="ov64-hint">오늘 가용 수량은 참고용입니다. 대여 일정별 재고는 다음 신청 단계에서 다시 확인합니다.</p></div>
 <div class="ov-detail-footer"><p data-status role="status" aria-live="polite">선택 상품의 최신 정보를 조회합니다.</p><div class="ov-detail-actions"><button type="button" class="editor-secondary" data-close>계속 선택하기</button><button type="button" class="primary" data-next disabled>대여 신청으로 이동</button></div></div>`;
 document.body.append(d);d.showModal();
 const get=s=>d.querySelector(s),list=get('[data-list]'),search=get('[data-search]'),type=get('[data-type]'),reload=get('[data-reload]'),exporter=get('[data-export]'),clear=get('[data-clear]'),next=get('[data-next]'),status=get('[data-status]');
 const alive=()=>d.isConnected&&d.open&&ticket===epoch&&profile?.id===user&&profile.is_active===true;
 let busy=false,ready=false,latest=new Map(),available=new Map(),stockFailed=false,photoLoader=null;
 const picking=get('[data-ov76-open]'),pickDraft=new Map();let pickSnapshot='';
 const savedName=get('[data-saved-name]'),savedSelect=get('[data-saved-select]'),savedSave=get('[data-saved-save]'),savedLoad=get('[data-saved-load]'),savedDelete=get('[data-saved-delete]'),savedStatus=get('[data-saved-status]');
 let savedLists=[],storageOK=true;
 function savedSay(message,error=false){savedStatus.textContent=message;savedStatus.classList.toggle('is-error',error);}
 function syncSaved(){
  savedName.disabled=busy||!storageOK;savedSelect.disabled=busy||!storageOK;
  savedSave.disabled=busy||!storageOK||!ready||!cart.size||[...cart.values()].some(issue)||!ov66Title(savedName.value);
  const selected=storageOK&&savedLists.some(entry=>entry.id===savedSelect.value);
  savedLoad.disabled=busy||!selected;savedDelete.disabled=busy||!selected;
 }
 function readSaved(selected=savedSelect.value){
  try{
   savedLists=ov66ReadLists(user);storageOK=true;
   savedSelect.replaceChildren(new Option('저장한 목록 선택',''));
   for(const entry of savedLists){
    const qty=entry.items.reduce((sum,item)=>sum+item.wanted,0);
    savedSelect.add(new Option(entry.title+' · '+entry.items.length+'종 / '+qty+'개',entry.id));
   }
   savedSelect.value=savedLists.some(entry=>entry.id===selected)?selected:'';
   get('[data-saved-count]').textContent=savedLists.length+'개';
  }catch(e){storageOK=false;savedSay('저장 목록을 읽을 수 없습니다. 브라우저 저장 설정을 확인해주세요.',true);}
  syncSaved();
 }
 savedName.oninput=savedSelect.onchange=syncSaved;
 savedSave.onclick=()=>{
  if(!alive()||savedSave.disabled)return;
  try{
   const title=ov66Title(savedName.value),items=ov66Capture([...cart.values()]);
   if(!title||title.length>60)throw Error('목록 이름을 1~60자로 입력해주세요.');
   const entries=ov66ReadLists(user),existing=entries.find(entry=>ov66Title(entry.title).toLowerCase()===title.toLowerCase());
   if(existing&&!confirm('같은 이름의 저장 목록을 현재 선택으로 덮어쓸까요?'))return;
   if(!existing&&entries.length>=OV66_MAX_LISTS)throw Error('최대 30개 목록을 저장할 수 있습니다. 사용하지 않는 목록을 삭제해주세요.');
   const entry={id:existing?.id||crypto.randomUUID(),title,items};
   const updated=[entry,...entries.filter(e=>e.id!==entry.id)];
   localStorage.setItem(ov66Key(user),JSON.stringify(updated));
   savedName.value='';readSaved(entry.id);savedSay('목록을 저장했습니다.');
  }catch(e){savedSay('저장 실패: '+(e.message||String(e)),true);}
 };
 savedDelete.onclick=()=>{
  if(!alive()||savedDelete.disabled)return;
  try{
   const entries=ov66ReadLists(user),entry=entries.find(e=>e.id===savedSelect.value);
   if(!entry){readSaved();savedSay('이미 삭제된 목록입니다.');return;}
   if(!confirm('“'+entry.title+'” 저장 목록을 삭제할까요? 현재 선택과 실제 대여는 유지됩니다.'))return;
   localStorage.setItem(ov66Key(user),JSON.stringify(entries.filter(e=>e.id!==entry.id)));
   readSaved('');savedSay('저장 목록을 삭제했습니다.');
  }catch(e){savedSay('삭제 실패: '+(e.message||String(e)),true);}
 };
 savedLoad.onclick=async()=>{
  if(!alive()||savedLoad.disabled)return;
  try{
   const entries=ov66ReadLists(user),entry=entries.find(e=>e.id===savedSelect.value);
   if(!entry){readSaved();savedSay('저장 목록을 찾을 수 없습니다.',true);return;}
   busy=true;render();savedSay('저장 상품의 최신 정보를 확인 중…');
   const fresh=await ov64ReadPicks(entry.items.filter(item=>!cart.has(item.id)).map(item=>item.id),alive);
   if(!alive()||fresh===null)return;
   const result=ov66MergePlan(entry.items,cart,fresh);
   for(const row of result.additions)cart.set(row.id,row);
   updateCartButton();
   // Re-check all selected options, including zero/changed stock, before rental application.
   busy=false;await load();
   if(alive())savedSay(result.additions.length+'개 옵션 추가'+(result.duplicate?' · 기존 선택 '+result.duplicate+'개 유지':'')+(result.missing?' · 조회 불가 '+result.missing+'개 제외':''),result.missing>0);
  }catch(e){if(alive())savedSay('불러오기 실패: '+(e.message||String(e)),true);}
  finally{if(alive()){busy=false;render();}}
 };

 function say(msg,error=false){status.textContent=msg;status.classList.toggle('is-error',error);}
 function issue(row){return ov64SelectionIssue(row,latest.get(row.id),ready);}
 function updateSummary(){
  const rows=[...cart.values()],bad=rows.filter(r=>issue(r)).length;
  get('[data-count]').textContent=rows.length.toLocaleString('ko-KR')+'개';
  get('[data-total]').textContent=rows.reduce((n,r)=>n+(Number.isInteger(r.wanted)&&r.wanted>0?r.wanted:0),0).toLocaleString('ko-KR')+'개';
  get('[data-issues]').textContent=ready?bad.toLocaleString('ko-KR')+'개':'—';
  next.disabled=busy||!ready||!rows.length||bad>0;exporter.disabled=next.disabled;
  const checked=ready?ov76SyncDraft(rows,latest,pickDraft):new Map();
  const finished=[...checked.values()].filter(r=>ov76State(r,pickDraft)==='done').length;
  picking.disabled=next.disabled||checked.size!==rows.length||rows.length>OV76_MAX;
  picking.textContent='피킹 체크리스트'+(rows.length?' ('+finished+'/'+rows.length+')':'');
  clear.disabled=busy||!rows.length;reload.disabled=busy;syncSaved();
  if(!busy&&ready&&!rows.length)say('선택한 상품이 없습니다.');
 }
 function render(){
  if(!alive())return;
  photoLoader?.disconnect();list.replaceChildren();
  const visible=[...cart.values()].filter(r=>ov64PickSearch(r,search.value,type.value));
  get('[data-visible]').textContent=visible.length.toLocaleString('ko-KR')+'개 표시 / 전체 '+cart.size.toLocaleString('ko-KR')+'개';
  if(!visible.length){const empty=document.createElement('p');empty.className='ov64-empty';empty.textContent=cart.size?'검색 조건에 해당하는 선택 상품이 없습니다.':'아직 선택한 상품이 없습니다.';list.append(empty);updateSummary();return;}
  const content=document.createElement('div');content.className='ov64-list-items';list.append(content);
  photoLoader=ov63PhotoLoader(()=>alive()&&content.isConnected);
  for(const row of visible){
   const item=document.createElement('article');item.className='ov64-item';item.dataset.id=row.id;
   const fresh=latest.get(row.id);
   item.innerHTML=`<div class="ov64-item-photo" aria-label="상품 이미지"></div><div class="ov64-item-info"><small>${esc(row.item_type==='sample'?'샘플':row.item_type==='prop'?'소품':'상품')} · ${esc(row.style_code||row.sku||'품번 미등록')}</small><strong>${esc(row.name||'상품명 미등록')}</strong><span>${esc([row.color||row.color_code,row.size,row.location?'보관 '+row.location:null].filter(Boolean).join(' · ')||'옵션 미등록')}</span><p data-item-issue></p></div><div class="ov64-item-stock"><div><span>총 보유</span><strong>${ready?fresh?esc(fresh.quantity??'—'):'—':'—'}</strong></div><div><span>오늘 가용</span><strong>${available.has(row.id)?esc(available.get(row.id)):'—'}</strong></div></div><label class="ov64-item-qty"><span>선택 수량</span><input type="number" min="1" step="1" value="${esc(row.wanted??'')}" aria-label="${esc(row.name||'상품')} 선택 수량"></label><button type="button" class="ov64-remove" aria-label="${esc(row.name||'상품')} 선택 해제">제거</button>`;
   const qty=item.querySelector('input'),problem=item.querySelector('[data-item-issue]'),remove=item.querySelector('.ov64-remove');
   const max=Number(fresh?.quantity);
   if(ready&&fresh&&Number.isInteger(max)&&max>=1)qty.max=String(max);
   qty.disabled=busy||!ready||!fresh||!Number.isInteger(max)||max<1;
   remove.disabled=busy;
   function itemStatus(){const msg=issue(row);problem.textContent=msg;problem.hidden=!msg;item.classList.toggle('has-issue',ready&&!!msg);qty.setAttribute('aria-invalid',String(ready&&!!msg));}
   qty.oninput=()=>{if(!alive()||busy||!cart.has(row.id))return;row.wanted=qty.value===''?null:Number(qty.value);itemStatus();updateSummary();};
   remove.onclick=()=>{if(!alive()||busy)return;cart.delete(row.id);latest.delete(row.id);available.delete(row.id);updateCartButton();render();say('선택 상품을 제거했습니다.');};
   content.append(item);itemStatus();
   const pic=item.querySelector('.ov64-item-photo');pic.textContent='이미지';
   if(ov58Ordered(row).length)photoLoader.queue(pic,()=>void ov58Paint(pic,row,()=>alive()&&pic.isConnected));
   else pic.textContent='미등록';
  }
  updateSummary();
 }
 async function load(){
  if(!alive()||busy)return;
  busy=true;ready=false;latest=new Map();available=new Map();stockFailed=false;
  say('선택 상품의 최신 재고를 확인 중…');render();
  try{
   const ids=[...cart.keys()],fresh=await ov64ReadPicks(ids,alive);if(!alive()||!fresh)return;
   const a=await ovStyleAvailability([...fresh.values()],alive);if(!alive()||a===null)return;
   latest=fresh;available=a.result;stockFailed=a.failed;ready=true;pickSnapshot=ov75Time();
   // Keep the chosen quantity and dates; refresh only actual inventory information.
   for(const [id,record] of fresh){const old=cart.get(id);if(old)cart.set(id,{...old,...record,wanted:old.wanted,due34:old.due34,open34:old.open34});}
   say(stockFailed?'최신 보유 수량을 확인했습니다. 일부 오늘 가용 수량은 조회되지 않았습니다.':'최신 재고를 확인했습니다. 상품과 수량을 검토해주세요.',stockFailed);
  }catch(e){if(alive())say('재고 조회 실패: '+(e.message||String(e))+' · 재고 새로고침을 눌러 다시 확인해주세요.',true);}
  finally{if(alive()){busy=false;render();}}
 }
 function close(goNext=false){
  if(!alive()||(goNext&&busy))return;
  photoLoader?.disconnect();d.close();d.remove();updateCartButton();
  if(goNext)openCart(refresh);
  else Promise.resolve().then(()=>refresh()).catch(console.warn);
 }
 get('.ov-detail-x').onclick=get('[data-close]').onclick=()=>close();d.oncancel=e=>{e.preventDefault();close()};
 reload.onclick=()=>void load();search.oninput=type.onchange=render;
 clear.onclick=()=>{if(!alive()||busy||!cart.size||!confirm('선택한 '+cart.size+'개 옵션을 전부 선택 해제할까요? 실제 대여와 재고는 변경되지 않습니다.'))return;cart.clear();latest.clear();available.clear();updateCartButton();render();say('모든 상품 선택을 해제했습니다.');};
 exporter.onclick=()=>{
  if(!alive()||busy||!ready||!cart.size||[...cart.values()].some(issue))return;
  try{downloadWorkbook(xWorkbook(ov64PickWorkbookRows([...cart.values()],available),'대여 준비 목록',{columnWidths:[12,46,22,12,16,14,12,22,24,22,15,15,18],freezeHeader:true,filter:true}),'OV-대여-준비목록-'+today()+'.xlsx');say('전체 선택 목록 엑셀 다운로드를 시작했습니다.');}
  catch(e){say('엑셀 다운로드 실패: '+(e.message||String(e)),true);}
 };
 picking.onclick=()=>{if(!alive()||picking.disabled||busy||!ready)return;try{ov76OpenChecklist(d,alive,[...cart.values()],latest,available,pickDraft,pickSnapshot,updateSummary);}catch(e){say('피킹 목록 열기 실패: '+(e.message||String(e)),true);}};
 next.onclick=()=>{if(!alive()||busy||!ready||!cart.size||[...cart.values()].some(issue))return;close(true);};
 readSaved();await load();
}

// V54: validate each selected option; the existing transactional RPC remains authoritative.
function ovCartItemPayload(row){
 return {inventory_id:row.id,quantity:row.wanted,due_date:row.open34?null:row.due34,is_open_ended:!!row.open34};
}
function ovCartDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const n=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value;
}
function ovCartLocalIssue(row,start){
 const qty=row.wanted;
 if(!Number.isInteger(qty)||qty<1)return '대여 수량을 1개 이상 입력해주세요.';
 if(row.quantity!=null&&Number.isFinite(Number(row.quantity))&&qty>Number(row.quantity))return '총 보유 수량을 초과했습니다. 수량을 확인해주세요.';
 if(!row.open34){
  if(!ovCartDate(row.due34))return '반납 예정일을 입력해주세요.';
  if(row.due34<start)return '반납 예정일은 대여 시작일 이후여야 합니다.';
 }
 return '';
}
async function ovCheckCartItems(rows,start,alive,onResult){
 const outcomes=new Map();
 for(const row of rows){
  if(!alive())return null;
  const issue=ovCartLocalIssue(row,start);
  let result=issue?{state:'issue',message:issue}:null;
  if(!result){
   onResult(row.id,{state:'checking',message:'선택한 기간의 재고를 확인 중입니다.'});
   const payload=ovCartItemPayload(row);
   try{
    await rpc('validate_rental_item_request',{p_inventory_id:payload.inventory_id,p_quantity:payload.quantity,p_start_date:start,p_due_date:payload.due_date,p_is_open_ended:payload.is_open_ended});
    if(!alive())return null;
    result={state:'pass',message:'선택한 수량과 대여 기간을 신청할 수 있습니다.'};
   }catch(e){
    if(!alive())return null;
    result={state:'issue',message:String(e?.message||'재고를 확인하지 못했습니다. 다시 시도해주세요.')};
   }
  }
  outcomes.set(row.id,result);onResult(row.id,result);
 }
 return outcomes;
}
function openCart(refresh){
 if(!profile?.is_active||document.querySelector('dialog[open]'))return;
 if(!cart.size)return alert('상품을 먼저 선택하세요.');
 const ticket=epoch,owner=profile.id,d=document.createElement('dialog');d.className='rental-order ov54-order';d.setAttribute('aria-labelledby','ov54OrderTitle');
 d.innerHTML=`<div class="order-head"><h2 id="ov54OrderTitle">상품별 대여 신청</h2><button type="button" id="closeCart" aria-label="닫기">×</button></div>
 <form novalidate><div class="order-layout"><div class="order-left">
 <section class="order-section"><h3>대여 정보</h3><div class="order-person"><strong>${esc(profile.name)}</strong><span>대여자</span></div>
 <label>대여 목적<input name="purpose" placeholder="촬영, 피팅 등 대여 목적 입력" required></label>
 <label>대여 시작일<input name="start" type="date" min="${today()}" value="${today()}" required></label>
 <label>비고<input name="notes" placeholder="추가 전달 사항 (선택)"></label></section>
 <section class="order-section"><h3>대여 상품 <span id="orderCount"></span></h3>
 <div class="order-bulk"><label>반납 예정일 일괄 설정<input name="bulk" type="date" min="${today()}" value="${today()}"></label><button type="button" id="applyDue">일괄 적용</button></div>
 <div id="cartRows"></div></section></div>
 <div class="order-right"><section class="order-section order-summary"><h3>대여 신청 정보</h3>
 <div class="order-stat"><span>선택 상품</span><b id="summaryCount"></b></div>
 <div class="order-stat"><span>총 대여 수량</span><b id="summaryQty"></b></div>
 <div class="order-stat"><span>반납 예정일 지정</span><b id="summaryFixed"></b></div>
 <div class="order-stat"><span>반납 기한 미정</span><b id="summaryOpen"></b></div>
 <p class="order-note">기한 미정 상품은 반납할 때까지 재고가 확보됩니다.</p>
 <div class="ov54-check-panel"><h4>상품별 가용 수량 확인</h4>
 <div class="ov54-check-stats"><div><span>신청 가능</span><strong data-result-count="pass">0</strong></div><div><span>확인 필요</span><strong data-result-count="issue">0</strong></div><div><span>미확인</span><strong data-result-count="pending">0</strong></div></div>
 <div class="ov54-check-progress"><div data-check-bar></div></div><p data-check-summary>먼저 가용 수량을 확인해주세요.</p>
 <button type="button" class="ov54-focus-issue" data-focus-issue hidden>확인 필요 상품으로 이동</button></div>
 <p role="status" id="cartStatus" aria-live="polite"></p>
 <div data-review-attempt class="ov54-review-attempt" hidden><p>재시도 전에 내 대여 내역에서 실제 신청 여부를 확인해주세요.</p><button type="button" data-open-rental-history>내 대여 내역 확인</button></div>
 <button type="button" id="checkStock">가용 수량 확인</button><button class="primary" id="submitOrder">대여 신청하기</button></section></div></div></form>`;
 document.body.append(d);d.showModal();
 const q=s=>d.querySelector(s),f=q('form'),out=q('#cartRows'),status=q('#cartStatus'),check=q('#checkStock'),submit=q('#submitOrder'),closeButton=q('#closeCart'),results=new Map(),nodes=new Map();
 let busy=false,checking=false,uncertain=false;
 const current=()=>d.isConnected&&ticket===epoch&&profile?.id===owner&&profile?.is_active===true;
 const labels={pending:'미확인',checking:'확인 중',pass:'신청 가능',issue:'확인 필요'};
 function setStatus(message='',kind='neutral'){status.textContent=message;status.dataset.kind=kind;}
 function updateStats(){
  const rows=[...cart.values()],open=rows.filter(r=>r.open34).length;
  for(const [id,val] of Object.entries({orderCount:rows.length+'개',summaryCount:rows.length+'종',summaryQty:rows.reduce((n,r)=>n+(Number.isInteger(r.wanted)&&r.wanted>0?r.wanted:0),0)+'개',summaryFixed:(rows.length-open)+'종',summaryOpen:open+'종'}))q('#'+id).textContent=val;
  const pass=rows.filter(r=>results.get(r.id)?.state==='pass').length,issue=rows.filter(r=>results.get(r.id)?.state==='issue').length,pending=rows.length-pass-issue;
  for(const [key,count] of Object.entries({pass,issue,pending}))q('[data-result-count="'+key+'"]').textContent=count;
  q('[data-check-bar]').style.width=(rows.length?(pass+issue)/rows.length*100:0)+'%';
  q('[data-check-summary]').textContent=!rows.length?'선택한 상품이 없습니다.':checking?'상품별 확인 중 · '+(pass+issue)+' / '+rows.length+'개':issue?'확인 필요 상품의 수량 또는 기간을 확인해주세요.':pending?'선택한 수량과 기간을 확인해주세요.':'모든 상품의 사전 확인이 완료되었습니다.';
  q('[data-focus-issue]').hidden=!issue;
  q('[data-focus-issue]').disabled=busy;
  check.disabled=busy||!rows.length;submit.disabled=busy||!rows.length||uncertain;
  q('[data-review-attempt]').hidden=!uncertain;q('[data-open-rental-history]').disabled=busy;
 }
 function paint(id){
  const node=nodes.get(id);if(!node)return;
  const result=results.get(id)||{state:'pending',message:'수량 및 대여 기간 확인 전입니다.'};
  node.dataset.checkState=result.state;node.querySelector('[data-item-badge]').textContent=labels[result.state];node.querySelector('[data-item-result]').textContent=result.message;
 }
 function setResult(id,result){results.set(id,result);paint(id);updateStats();}
 function invalidate(id){
  if(id===undefined){results.clear();for(const key of nodes.keys())paint(key);}
  else{results.delete(id);paint(id);}
  setStatus();updateStats();
 }
 function syncAvailabilityLocal(){
  const start=f.elements.start.value;
  if(!ovCartDate(start)||start<today())return;
  for(const row of cart.values()){
   const issue=ovCartLocalIssue(row,start);
   if(issue){results.set(row.id,{state:'issue',message:issue});paint(row.id);}
  }
  updateStats();
 }
 function render(){
  out.replaceChildren();nodes.clear();
  if(!cart.size){const empty=document.createElement('p');empty.className='ov54-cart-empty';empty.textContent='선택된 상품이 없습니다. 상품 목록으로 돌아가 선택해주세요.';out.append(empty);}
  for(const r of cart.values()){
   const row=document.createElement('div');row.className='order-item';row.tabIndex=-1;
   const start=f.elements.start.value,max=Number.isInteger(Number(r.quantity))?Math.max(0,Number(r.quantity)):null;
   row.innerHTML=`<div class="order-product"><div class="order-photo">이미지 없음</div><div class="order-product-info"><small>${esc(r.style_code||r.sku||'')}</small><strong>${esc(r.name)}</strong><span>${esc(r.color)} / ${esc(r.size)} · 보유 ${esc(r.quantity)}개</span></div><button type="button" class="order-remove">제거</button></div>
   <div class="order-fields"><label>대여 수량<input type="number" min="1" ${max===null?'':'max="'+max+'"'} step="1" value="${esc(r.wanted??'')}" required></label><label>반납 예정일<input type="date" min="${esc(start)}" value="${esc(r.due34??start)}" required></label><label class="order-open"><input type="checkbox" ${r.open34?'checked':''}> 기한 미정</label></div>
   <div class="ov54-item-result"><span data-item-badge></span><span data-item-result></span></div>`;
   const [qty,date,open]=row.querySelectorAll('input');date.disabled=open.checked;r.due34=date.value;
   qty.oninput=()=>{r.wanted=qty.value===''?null:Number(qty.value);invalidate(r.id);syncAvailabilityLocal();};
   date.oninput=()=>{r.due34=date.value;invalidate(r.id);syncAvailabilityLocal();};
   open.onchange=()=>{r.open34=open.checked;date.disabled=open.checked;invalidate(r.id);syncAvailabilityLocal();};
   row.querySelector('.order-remove').onclick=()=>{cart.delete(r.id);results.delete(r.id);updateCartButton();render();setStatus();};
   out.append(row);nodes.set(r.id,row);paint(r.id);
   void ov58Paint(row.querySelector('.order-photo'),r,()=>current()&&row.isConnected);
  }
  updateStats();
 }
 render();syncAvailabilityLocal();
 f.elements.start.oninput=()=>{invalidate();};
 f.elements.start.onchange=()=>{
  const start=f.elements.start.value;f.elements.bulk.min=start||today();
  if(!f.elements.bulk.value||f.elements.bulk.value<start)f.elements.bulk.value=start;
  invalidate();render();syncAvailabilityLocal();
 };
 f.elements.purpose.oninput=()=>setStatus();f.elements.notes.oninput=()=>setStatus();
 q('#applyDue').onclick=()=>{
  const value=f.elements.bulk.value,start=f.elements.start.value;
  if(!ovCartDate(start)||start<today()){setStatus('대여 시작일을 확인해주세요.','error');f.elements.start.focus();return;}
  if(!ovCartDate(value)||value<start){setStatus('일괄 반납 예정일은 대여 시작일 이후여야 합니다.','error');f.elements.bulk.focus();return;}
  for(const r of cart.values()){r.due34=value;r.open34=false;}
  invalidate();render();syncAvailabilityLocal();setStatus('모든 상품에 반납 예정일을 적용했습니다. 가용 수량을 다시 확인해주세요.');
 };
 q('[data-focus-issue]').onclick=()=>{
  const id=[...cart.keys()].find(k=>results.get(k)?.state==='issue');
  const node=nodes.get(id);if(node){node.scrollIntoView({block:'center',behavior:'smooth'});node.focus({preventScroll:true});}
 };
 function close(){if(!busy){d.remove();Promise.resolve().then(()=>refresh()).catch(console.warn);}}
 closeButton.onclick=close;d.oncancel=e=>{e.preventDefault();close();};
 q('[data-open-rental-history]').onclick=()=>{if(!current()||busy||!uncertain)return;d.remove();show('내 대여 내역');};
 async function run(doSubmit){
  if(!current()||busy||!cart.size||(doSubmit&&uncertain))return;
  const start=f.elements.start.value,purpose=f.elements.purpose.value.trim(),notes=f.elements.notes.value.trim()||null;
  f.elements.start.min=today();
  if(!ovCartDate(start)||start<today()){setStatus('대여 시작일을 오늘 이후로 설정해주세요.','error');f.elements.start.focus();return;}
  if(doSubmit&&!purpose){setStatus('대여 목적을 입력해주세요.','error');f.elements.purpose.focus();return;}
  const rows=[...cart.values()].map(row=>({...row})),controls=[closeButton,...f.querySelectorAll('input,button')],disabled=controls.map(node=>node.disabled);
  busy=true;checking=true;results.clear();for(const id of nodes.keys())paint(id);
  controls.forEach(node=>node.disabled=true);check.textContent='확인 중…';submit.textContent=doSubmit?'확인 중…':'대여 신청하기';setStatus('상품별 가용 수량을 확인하고 있습니다.');updateStats();
  try{
   const outcome=await ovCheckCartItems(rows,start,current,setResult);
   if(!current()||outcome===null)return;
   checking=false;updateStats();
   const issues=[...outcome.values()].filter(x=>x.state!=='pass').length;
   if(issues){setStatus(issues+'개 상품을 확인해주세요. 대여 신청은 아직 실행하지 않았습니다.','error');return;}
   setStatus('모든 상품의 사전 확인이 완료되었습니다.','success');
   if(doSubmit){
    submit.textContent='대여 신청 중…';setStatus('최종 재고를 확인하며 대여 신청 중입니다.');
    try{
     await rpc('create_rental_per_item',{p_purpose:purpose,p_start_date:start,p_items:rows.map(ovCartItemPayload),p_notes:notes});
    }catch(e){
     if(current()){uncertain=true;results.clear();for(const id of nodes.keys())paint(id);updateStats();setStatus('최종 신청 결과를 확인하지 못했습니다. '+String(e?.message||'오류 발생')+' 먼저 내 대여 내역에서 신청 여부를 확인해주세요.','error');}
     return;
    }
    if(!current())return;
    cart.clear();d.remove();show('내 대여 내역');
   }
  }catch(e){if(current()){results.clear();for(const id of nodes.keys())paint(id);setStatus('재고 확인 오류: '+String(e?.message||e),'error');}}
  finally{
   if(current()){
    checking=false;busy=false;controls.forEach((node,i)=>node.disabled=disabled[i]);check.textContent='가용 수량 확인';submit.textContent='대여 신청하기';updateStats();
   }
  }
 }
 check.onclick=()=>run(false);f.onsubmit=e=>{e.preventDefault();void run(true);};
}
const statusNames={approved:'대여 예정',borrowed:'대여 중',partial_return:'부분 반납',returned:'반납 완료',cancelled:'취소'};
const ovLoanStarted=r=>typeof r.start_date==='string'&&r.start_date<=today();
const ovLoanState=r=>r.status==='approved'&&ovLoanStarted(r)?'borrowed':r.status;
const ovLoanActive=r=>['approved','borrowed','partial_return'].includes(r.status)&&ovLoanStarted(r);
// V46 — item-level rental workspace. Returned items never count as outstanding.
const ov46ActiveStates=new Set(['approved','borrowed','partial_return']);
function ov46ItemState(r,i,now){
 if(r.status==='cancelled')return 'cancelled';
 const q=ovDetailNumber(i.quantity),returned=ovDetailNumber(i.returned_quantity);
 if(q===null||returned===null||returned>q)return 'unknown';
 if(q===returned)return 'returned';
 if(!ov46ActiveStates.has(r.status))return 'unknown';
 if(r.start_date>now)return 'reserved';
 if(i.is_open_ended===true)return 'open';
 const due=i.due_date||r.due_date;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(due||''))return 'unknown';
 return due<now?'late':due===now?'today':'active';
}
const ov46States={late:'반납 지연',today:'금일 반납',active:'대여 중',open:'기한 미정',reserved:'대여 예정',returned:'반납 완료',cancelled:'취소',unknown:'상태 확인 필요'};
const ov46Progress=new Set(['late','today','active','open','reserved']);
const ov46Rank={late:0,today:1,active:2,open:3,reserved:4,returned:5,cancelled:6,unknown:7};
function ov46RentalEntries(rentals,now){
 return rentals.flatMap(r=>(r.rental_items||[]).map(i=>({r,i,state:ov46ItemState(r,i,now),due:i.is_open_ended===true?null:i.due_date||r.due_date,remaining:ovDetailNumber(i.quantity)!==null&&ovDetailNumber(i.returned_quantity)!==null&&Number(i.quantity)>=Number(i.returned_quantity)?Number(i.quantity)-Number(i.returned_quantity):null})));
}
// V55: shared date filtering, sort order and workbook rows for personal rental history.
function ov55RangeValid({from='',to=''}={}){
 return (!from||ovCartDate(from))&&(!to||ovCartDate(to))&&(!from||!to||from<=to);
}
function ov55PlusDays(date,days){
 const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
function ov46RentalFilter(entries,tab,filter,term,range={}){
 const terms=term.normalize('NFKC').toLocaleLowerCase('ko-KR').trim().split(/\s+/).filter(Boolean),{field='start',from='',to=''}=range;
 if(!ov55RangeValid(range))return [];
 return entries.filter(e=>{
  if(tab==='progress'&&!ov46Progress.has(e.state)||tab==='returned'&&e.state!=='returned')return false;
  if(tab!=='returned'&&filter!=='all'&&(filter==='open'?!(e.i.is_open_ended===true&&ov46Progress.has(e.state)):e.state!==filter))return false;
  if(from||to){
   const date=field==='due'?e.due:e.r.start_date;
   if(!ovCartDate(date)||(from&&date<from)||(to&&date>to))return false;
  }
  const i=e.i.inventory||{},hay=[i.name,i.style_code,i.sku,i.barcode,i.color,i.size,e.r.purpose,e.r.start_date,e.due,ov46States[e.state]].filter(Boolean).join(' ').normalize('NFKC').toLocaleLowerCase('ko-KR');
  return terms.every(t=>hay.includes(t));
 });
}
function ov55CompareDate(a,b,descending=false){
 const x=ovCartDate(a),y=ovCartDate(b);
 if(!x&&!y)return 0;
 if(!x)return 1;
 if(!y)return -1;
 return descending?b.localeCompare(a):a.localeCompare(b);
}
function ov46GroupEntries(entries,tab,sorting='default'){
 const grouped=new Map();
 for(const e of entries){
  if(!grouped.has(e.r.id))grouped.set(e.r.id,{r:e.r,items:[]});
  grouped.get(e.r.id).items.push(e);
 }
 const groups=[...grouped.values()],id=(a,b)=>String(a.i.id).localeCompare(String(b.i.id)),recent=(a,b)=>String(b.r.created_at||'').localeCompare(String(a.r.created_at||''))||String(a.r.id).localeCompare(String(b.r.id));
 const priority=(a,b)=>ov46Rank[a.state]-ov46Rank[b.state]||ov55CompareDate(a.due,b.due)||id(a,b);
 if(sorting==='due_asc'||sorting==='due_desc'){
  const descending=sorting==='due_desc',byDue=(a,b)=>ov55CompareDate(a.due,b.due,descending)||id(a,b);
  for(const g of groups)g.items.sort(byDue);
  groups.sort((a,b)=>ov55CompareDate(a.items[0].due,b.items[0].due,descending)||recent(a,b));
 }else if(sorting==='start_asc'||sorting==='start_desc'){
  for(const g of groups)if(tab==='progress')g.items.sort(priority);
  groups.sort((a,b)=>ov55CompareDate(a.r.start_date,b.r.start_date,sorting==='start_desc')||recent(a,b));
 }else if(sorting==='recent'){
  for(const g of groups)if(tab==='progress')g.items.sort(priority);
  groups.sort(recent);
 }else if(tab==='progress'){
  for(const g of groups)g.items.sort(priority);
  groups.sort((a,b)=>ov46Rank[a.items[0].state]-ov46Rank[b.items[0].state]||ov55CompareDate(a.items[0].due,b.items[0].due)||recent(a,b));
 }
 return groups;
}
function ov55Outstanding(entries){
 return entries.reduce((total,e)=>total+(ov46Progress.has(e.state)&&Number.isInteger(e.remaining)&&e.remaining>0?e.remaining:0),0);
}
function ov55RentalWorkbookRows(groups){
 const header=['대여 목적','상품명','품번','SKU','바코드','색상','사이즈','대여 시작일','반납 예정일','상태','대여 수량','반납 수량','미반납 수량'];
 return [header,...groups.flatMap(g=>g.items.map(e=>{
  const i=e.i.inventory||{};
  return [g.r.purpose||'',i.name||'',i.style_code||'',i.sku==null?'':String(i.sku),i.barcode==null?'':String(i.barcode),i.color||'',i.size||'',g.r.start_date||'',e.i.is_open_ended===true?'기한 미정':e.due||'',ov46States[e.state]||'상태 확인 필요',ovDetailNumber(e.i.quantity),ovDetailNumber(e.i.returned_quantity),e.state==='cancelled'?null:e.remaining];
 }))];
}
function ov46ReturnPayload(selected,all=false){
 return selected.filter(x=>all||x.pick.checked).map(x=>{
  const quantity=all?x.remaining:Number(x.qty.value);
  if(!Number.isInteger(quantity)||quantity<1||quantity>x.remaining)throw Error('반납 수량을 확인해주세요.');
  return {rental_item_id:x.i.id,quantity};
 });
}
function ov46OpenDueDialog(r,i,ticket,onSaved){
 if(ticket!==epoch||profile?.id!==r.borrower_id||!profile.is_active||!ov46ActiveStates.has(r.status)||i.quantity<=i.returned_quantity)return;
 if(document.querySelector('dialog.ov46-due-editor[open]'))return;
 const d=document.createElement('dialog');d.className='ov-borrower-editor ov-calendar-editor ov46-due-editor';d.setAttribute('aria-labelledby','ov46DueTitle');
 const inv=i.inventory||{},oldDue=i.is_open_ended===true?null:i.due_date||r.due_date;
 d.innerHTML=`<form class="ov-borrower-form">
 <div class="ov-detail-header"><div><h2 id="ov46DueTitle">반납 기한 변경</h2><p>${esc(inv.style_code||'품번 미등록')} · ${esc([inv.color,inv.size].filter(Boolean).join(' / ')||'옵션 미등록')}</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov-borrower-body"><section class="ov-schedule-identification"><div class="ov-schedule-product"><div class="ov-schedule-product-main"><strong>${esc(inv.name||'상품 정보 없음')}</strong><span class="ov-schedule-option">현재 기한: ${esc(oldDue||'기한 미정')}</span></div><div class="ov-schedule-item-qty"><span>미반납<strong>${esc(i.quantity-i.returned_quantity)}개</strong></span></div></div></section>
 <fieldset><legend>새 반납 기한</legend><div class="ov-date-options"><label><input type="checkbox" data-open> 기한 미정</label><label>반납 예정일<input type="date" data-date></label></div></fieldset>
 <p class="ov-borrower-status" role="status" hidden></p></div><div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="ov-borrower-cancel">취소</button><button type="submit" class="ov-detail-close">저장하기</button></div></div></form>`;
 document.body.append(d);d.showModal();
 const open=d.querySelector('[data-open]'),date=d.querySelector('[data-date]'),status=d.querySelector('.ov-borrower-status'),save=d.querySelector('[type=submit]');
 let busy=false;
 open.checked=i.is_open_ended===true;date.min=r.start_date>today()?r.start_date:today();date.value=oldDue||'';
 const sync=()=>{date.disabled=busy||open.checked;date.required=!open.checked;open.disabled=busy;save.disabled=busy};
 const dismiss=()=>{if(!busy)d.remove()};
 open.onchange=sync;sync();d.querySelector('.ov-detail-x').onclick=d.querySelector('.ov-borrower-cancel').onclick=dismiss;d.oncancel=e=>{e.preventDefault();dismiss()};
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(busy||ticket!==epoch||profile?.id!==r.borrower_id||!profile.is_active)return;
  const nextOpen=open.checked,nextDue=nextOpen?null:date.value;
  if(nextOpen===(i.is_open_ended===true)&&nextDue===oldDue){d.remove();return}
  if(!nextOpen&&(!/^\d{4}-\d{2}-\d{2}$/.test(nextDue||'')||nextDue<date.min)){status.textContent='오늘 또는 대여 시작일 이후의 날짜를 선택해주세요.';status.hidden=false;return}
  busy=true;sync();status.textContent='저장 중…';status.hidden=false;
  let converted=false;
  try{
   if(r.rental_mode!=='per_item'){await rpc('convert_legacy_rental',{p_rental_id:r.id});converted=true}
   await rpc('change_rental_item_due_date',{p_rental_item_id:i.id,p_new_due_date:nextDue,p_is_open_ended:nextOpen,p_notes:null});
  }catch(err){if(converted&&ticket===epoch)await onSaved('상품별 대여 방식으로 전환되었습니다.');status.textContent=(converted?'상품별 대여 전환은 완료됐지만 기한 변경은 실패했습니다. ':'')+(err.message||'기한 변경에 실패했습니다.');busy=false;sync();return}
  busy=false;d.remove();if(ticket===epoch)await onSaved('반납 기한을 변경했습니다.');
 };
}
async function rentalPage(ticket){
 const c=$('#content'),user=profile.id;
 c.innerHTML=`<div class="panel ov46-rental-tools">
 <div class="ov46-tabs" role="group" aria-label="대여 내역 구분">
 <button type="button" data-ov46-tab="progress" aria-pressed="true">진행 중 <strong>—</strong></button>
 <button type="button" data-ov46-tab="returned" aria-pressed="false">반납 완료 <strong>—</strong></button>
 <button type="button" data-ov46-tab="all" aria-pressed="false">전체 내역 <strong>—</strong></button>
 </div>
 <div class="ov46-toolbar ov55-main-toolbar"><input type="search" data-ov46-search aria-label="내 대여 상품 검색" placeholder="상품명 / 품번 / 색상 / 대여 목적 검색">
 <select data-ov46-filter aria-label="반납 상태"><option value="all">전체 상태</option><option value="today">금일 반납</option><option value="late">반납 지연</option><option value="open">기한 미정</option><option value="active">대여 중</option><option value="reserved">대여 예정</option><option value="returned" hidden>반납 완료</option><option value="cancelled" hidden>취소</option><option value="unknown" hidden>상태 확인 필요</option></select>
 <select data-ov55-sort aria-label="정렬"><option value="default">기본 정렬</option><option value="recent">신청 최신순</option><option value="start_desc">대여 시작일 최신순</option><option value="start_asc">대여 시작일 오래된순</option><option value="due_asc">반납 예정일 빠른순</option><option value="due_desc">반납 예정일 늦은순</option></select>
 <button type="button" data-ov46-refresh>새로고침</button></div>
 <div class="ov46-toolbar ov55-date-toolbar">
  <label class="ov55-date-field"><span>조회 기준</span><select data-ov55-date-field aria-label="기간 조회 기준"><option value="start">대여 시작일</option><option value="due">반납 예정일</option></select></label>
  <div class="ov55-dates"><label><span>시작일</span><input type="date" data-ov55-from aria-label="조회 시작일"></label><span class="ov55-date-separator" aria-hidden="true">~</span><label><span>종료일</span><input type="date" data-ov55-to aria-label="조회 종료일"></label></div>
  <button type="button" data-ov55-week>7일 이내 반납</button><button type="button" data-ov55-clear>필터 초기화</button>
  <button type="button" data-ov55-export data-ov46-disabled-ok class="ov55-export" disabled>검색 결과 엑셀</button>
 </div>
 <div class="ov46-result"><div class="ov55-result-count"><span data-ov46-count></span><strong data-ov55-outstanding></strong></div><p data-ov55-range-error class="is-error" role="status" hidden></p><p role="status" data-ov46-message hidden></p></div>
 </div><div data-ov46-list class="ov46-rental-list"><p class="panel">대여 내역을 불러오는 중…</p></div>
 <div class="ov46-pager" data-ov46-pager hidden><button type="button" data-ov46-prev data-ov46-disabled-ok>이전</button><span data-ov46-page></span><button type="button" data-ov46-next data-ov46-disabled-ok>다음</button></div>`;
 const root=c.querySelector('.ov46-rental-tools'),list=c.querySelector('[data-ov46-list]'),search=root.querySelector('[data-ov46-search]'),filterSelect=root.querySelector('[data-ov46-filter]'),pager=c.querySelector('[data-ov46-pager]'),message=root.querySelector('[data-ov46-message]');
 let tab='progress',filter='all',page=0,seq=0,busy=false,stale=false,loaded=false,signature='',rows=[],draft=false,exportGroups=[],exportFresh=false;
 const sortSelect=root.querySelector('[data-ov55-sort]'),dateField=root.querySelector('[data-ov55-date-field]'),fromDate=root.querySelector('[data-ov55-from]'),toDate=root.querySelector('[data-ov55-to]'),exportButton=root.querySelector('[data-ov55-export]'),rangeError=root.querySelector('[data-ov55-range-error]');
 const dateRange=()=>({field:dateField.value,from:fromDate.value,to:toDate.value});
 const syncExport=()=>{exportButton.disabled=busy||stale||!loaded||!exportFresh||!exportGroups.length||!ov55RangeValid(dateRange());};
 const pageSize=6,active=()=>ticket===epoch&&profile?.id===user&&profile.is_active===true&&root.isConnected;
 const msg=(text,error=false)=>{if(!active())return;message.hidden=!text;message.textContent=text;message.classList.toggle('is-error',error)};
 function visibleControls(){return [...c.querySelectorAll('button,input,select')]}
 function button(parent,label,kind,action){const b=document.createElement('button');b.type='button';b.className=kind;b.textContent=label;b.onclick=action;parent.append(b);return b}
 async function refresh({background=false,force=false,notice=''}={}){
  if(!active()||busy&&!force||background&&(draft||document.querySelector('dialog[open]')))return false;
  const n=++seq;
  try{
   const fetched=[],seen=new Set();let expected=null;
   for(;;){
    const offset=fetched.length;
    const {data,error,count}=await db.from('rentals').select('id,borrower_id,purpose,start_date,due_date,status,rental_mode,created_at,rental_items(id,rental_id,inventory_id,quantity,returned_quantity,due_date,is_open_ended,inventory(id,name,style_code,sku,barcode,color,size,image_url,image_gallery,image_order))',{count:'exact'})
      .eq('borrower_id',user).is('deleted_at',null).order('created_at',{ascending:false}).order('id').range(offset,offset+99);
    if(!active()||n!==seq)return false;
    if(error)throw Error(error.message);
    if(!Array.isArray(data)||!Number.isInteger(count)||count<0)throw Error('대여 내역 조회 결과를 확인할 수 없습니다.');
    if(expected===null)expected=count;
    if(count!==expected||offset+data.length>expected||(!data.length&&offset<expected))throw Error('조회 중 대여 내역이 변경되었습니다. 다시 조회해주세요.');
    for(const row of data){
     if(!row.id||row.borrower_id!==user||seen.has(row.id))throw Error('대여 내역을 확인할 수 없습니다. 다시 조회해주세요.');
     seen.add(row.id);fetched.push(row);
    }
    if(fetched.length===expected)break;
   }
   if(!active()||n!==seq)return false;
   // A user may have checked a product while a background read was running.
   if(background&&draft)return false;
   const key=JSON.stringify([today(),fetched]),wasStale=stale;stale=false;exportFresh=true;
   if(!loaded||key!==signature||force||wasStale){rows=fetched;signature=key;loaded=true;render()}
   syncExport();
   if(!background||notice)msg(notice);
   return true;
  }catch(err){if(active()&&n===seq){exportFresh=false;msg((notice?notice+' 다만 화면 갱신 실패: ':'조회 실패: ')+err.message,true);if(!loaded)list.innerHTML='<p class="panel">새로고침을 눌러 다시 조회해주세요.</p>';if(notice){stale=true;render()}syncExport()}return false}
 }
 async function perform(fn,notice){
  if(busy||stale||!active())return;busy=true;++seq;
  const controls=visibleControls().map(b=>[b,b.disabled]);controls.forEach(([b])=>b.disabled=true);
  try{if(await fn()===false)return;draft=false;await refresh({force:true,notice})}
  catch(e){msg(e.message||'처리하지 못했습니다.',true)}
  finally{busy=false;controls.forEach(([b,disabled])=>{if(b.isConnected)b.disabled=disabled});if(active())syncExport();}
 }
 async function editNote(r,i,b){
  if(busy||stale||!active()||b.disabled)return;
  busy=true;++seq;b.disabled=true;syncExport();
  try{const info=await rpc('ov42_rental_info',{p_rental_id:r.id});if(!active())return;const item=info?.items?.find(q=>q.rental_item_id===i.id);if(!item?.event_id)throw Error('연결된 일정을 찾을 수 없습니다.');await ovOpenCalendarEditor({id:item.event_id,ticket,noteOnly:true,onSaved:()=>refresh({force:true,notice:'비고를 수정했습니다.'})})}
  catch(err){msg(err.message,true)}finally{busy=false;if(b.isConnected)b.disabled=stale;if(active())syncExport()}
 }
 function openDetail(e){
  if(busy||stale||!active())return;
  const {r,i}=e;
  ovShowRentalDetail({title:r.purpose,borrower:profile.name,start:r.start_date,end:e.due||null,
    state:e.state==='open'?'open':e.state==='late'?'late':e.state==='returned'?'returned':e.state==='cancelled'?'cancelled':e.state==='reserved'?'approved':e.state==='unknown'?'unknown':'borrowed',
    items:[ovDetailItem({...i,rental_item_id:i.id,rental_id:r.id,borrower_id:user,borrower_name:profile.name,start_date:r.start_date})],
    rentalId:r.id,ticket,onChanged:()=>refresh({force:true,notice:'대여 내역을 갱신했습니다.'})});
 }
 function render(){
  if(!active()||!loaded)return;
  draft=false;
  const entries=ov46RentalEntries(rows,today());
  const counts={progress:entries.filter(e=>ov46Progress.has(e.state)).length,returned:entries.filter(e=>e.state==='returned').length,all:entries.length};
  root.querySelectorAll('[data-ov46-tab]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.ov46Tab===tab));b.querySelector('strong').textContent=counts[b.dataset.ov46Tab].toLocaleString('ko-KR')});
  filterSelect.hidden=tab==='returned';filterSelect.querySelectorAll('option').forEach(o=>{if(['returned','cancelled','unknown'].includes(o.value))o.hidden=tab!=='all'});filterSelect.value=filter;
  const range=dateRange(),valid=ov55RangeValid(range),found=ov46RentalFilter(entries,tab,filter,search.value,range),groups=ov46GroupEntries(found,tab,sortSelect.value),pages=Math.max(1,Math.ceil(groups.length/pageSize));
  exportGroups=groups;rangeError.hidden=valid;rangeError.textContent=valid?'':'조회 기간의 시작일은 종료일보다 늦을 수 없습니다.';
  page=Math.min(page,pages-1);root.querySelector('[data-ov46-count]').textContent=`상품 ${found.length.toLocaleString('ko-KR')}건 · 대여 ${groups.length.toLocaleString('ko-KR')}건`;
  root.querySelector('[data-ov55-outstanding]').textContent=valid?`미반납·예약 ${ov55Outstanding(found).toLocaleString('ko-KR')}개`:'';
  syncExport();
  list.replaceChildren();
  if(!groups.length){const empty=document.createElement('p');empty.className='panel ov46-empty';empty.textContent=!valid?'조회 기간을 확인해주세요.':search.value.trim()||filter!=='all'||range.from||range.to?'조건에 맞는 상품이 없습니다.':tab==='progress'?'진행 중인 대여 상품이 없습니다.':tab==='returned'?'반납 완료된 상품이 없습니다.':'대여 내역이 없습니다.';list.append(empty)}
  for(const group of groups.slice(page*pageSize,(page+1)*pageSize)){
   const {r,items}=group,box=document.createElement('section');box.className='panel ov46-loan-card';
   box.innerHTML=`<div class="ov46-loan-header"><div><h2>${esc(r.purpose||'대여 목적 미등록')}</h2><p>대여일 ${esc(r.start_date)} · 상품 ${items.length}건</p></div><div class="ov46-loan-actions"></div></div><div class="ov46-loan-items"></div><div class="ov46-loan-footer" hidden><span data-selected>0개 선택</span><div data-bulk></div></div>`;
   const headActions=box.querySelector('.ov46-loan-actions'),body=box.querySelector('.ov46-loan-items'),footer=box.querySelector('.ov46-loan-footer'),bulk=footer.querySelector('[data-bulk]');
   const pending=(r.rental_items||[]).filter(i=>Number(i.quantity)>Number(i.returned_quantity));
   const coversAll=pending.every(i=>items.some(e=>e.i.id===i.id));
   const selected=[];
   const canManage=()=>!stale&&active();
   const action=(label,fn,notice,kind='ov46-secondary')=>button(headActions,label,kind,()=>perform(fn,notice));
   if(coversAll&&r.status==='approved'&&!ovLoanStarted(r))action('예약 취소',async()=>{if(!confirm('이 대여 건 전체 예약을 취소할까요?'))return false;await rpc('cancel_rental',{p_rental_id:r.id,p_reason:null})},'예약을 취소했습니다.');
   if(coversAll&&r.rental_mode!=='per_item'&&ov46ActiveStates.has(r.status)){
    const date=document.createElement('input');date.type='date';date.setAttribute('aria-label','기존 대여 일괄 연장일');headActions.append(date);
    action('전체 연장',async()=>{if(!date.value||date.value<=r.due_date)throw Error('기존 반납일 이후 날짜를 선택하세요.');await rpc('extend_rental',{p_rental_id:r.id,p_new_due_date:date.value,p_notes:null})},'반납일을 연장했습니다.');
   }
   if(coversAll&&profile.role==='owner'&&!ovLoanActive(r)&&!['borrowed','partial_return'].includes(r.status))action('휴지통 이동',async()=>{if(!confirm('이 대여 내역 전체를 휴지통으로 이동할까요?'))return false;await rpc('trash_rental',{p_rental_id:r.id})},'휴지통으로 이동했습니다.','ov46-secondary ov46-danger');
   for(const e of items){
    const {i,state,remaining}=e,inv=i.inventory||{},row=document.createElement('article');
    const canReturn=Number.isInteger(remaining)&&remaining>0&&ovLoanActive(r);
    row.className='ov46-loan-row';
    row.innerHTML=`<div class="ov46-select"></div><div class="ov46-product"><div class="ov-detail-thumb"><span>이미지 없음</span></div><div><div class="ov46-code ov-detail-code">${esc(inv.style_code||'품번 미등록')}</div><button type="button" class="ov46-name">${esc(inv.name||'상품 정보 없음')}</button><p>${esc([inv.color,inv.size].filter(Boolean).join(' / ')||'옵션 미등록')}</p></div></div><div class="ov46-date"><span class="ov46-state is-${state}">${esc(ov46States[state])}</span><strong>${esc(i.is_open_ended===true?'기한 미정':e.due||'—')}</strong></div><div class="ov46-quantities"><span>대여 <strong>${esc(i.quantity)}</strong></span><span>반납 <strong>${esc(i.returned_quantity)}</strong></span><span>미반납 <strong>${state==='cancelled'||remaining===null?'—':esc(remaining)}</strong></span></div><div class="ov46-item-actions"></div>`;
    row.querySelector('.ov46-name').onclick=()=>openDetail(e);
    if(ov58Ordered(inv).length)void ovDetailLoadImage(row,row,ovDetailItem({...i,inventory:inv}));
    const a=row.querySelector('.ov46-item-actions');
    button(a,'비고 수정','ov46-secondary',ev=>editNote(r,i,ev.currentTarget));
    if(remaining>0&&ov46ActiveStates.has(r.status))button(a,'기한 변경','ov46-secondary',()=>{if(canManage()&&!busy)ov46OpenDueDialog(r,i,ticket,notice=>refresh({force:true,notice}))});
    if(canReturn){
     const pick=document.createElement('input');pick.type='checkbox';pick.setAttribute('aria-label',(inv.style_code||inv.name||'상품')+' 선택 반납');row.querySelector('.ov46-select').append(pick);
     const qty=document.createElement('input');qty.type='number';qty.min='1';qty.max=remaining;qty.step='1';qty.value=remaining;qty.setAttribute('aria-label',(inv.style_code||inv.name||'상품')+' 반납 수량');
     const ret=document.createElement('div');ret.className='ov46-return-controls';ret.append(qty);a.append(ret);
     button(ret,'반납','ov46-primary',()=>perform(async()=>{const n=Number(qty.value);if(!Number.isInteger(n)||n<1||n>remaining)throw Error('반납 수량을 확인해주세요.');if(!confirm((inv.style_code||inv.name||'상품')+' '+n+'개 반납하시겠습니까?'))return false;await rpc('return_rental_item',{p_rental_item_id:i.id,p_quantity:n,p_notes:null})},'반납이 완료되었습니다.'));
     selected.push({i,remaining,pick,qty,row});
    }
    body.append(row);
   }
   if(selected.length){
    footer.hidden=false;
    const chosen=button(bulk,'선택 반납','ov46-primary',()=>perform(async()=>{const items=ov46ReturnPayload(selected);if(!items.length)throw Error('반납할 상품을 선택해주세요.');if(!confirm(`선택한 상품 ${items.length}종, 총 ${items.reduce((sum,x)=>sum+x.quantity,0)}개를 반납할까요?`))return false;await rpc('return_rental_items_bulk',{p_rental_id:r.id,p_items:items,p_return_all:false,p_notes:null})},'선택 상품을 반납했습니다.'));
    chosen.setAttribute('data-ov46-disabled-ok','');
    if(coversAll&&selected.length===pending.length)button(bulk,'전체 반납','ov46-secondary',()=>perform(async()=>{const items=ov46ReturnPayload(selected,true);if(!confirm(`이 대여 건의 미반납 상품 ${items.length}종, 총 ${items.reduce((sum,x)=>sum+x.quantity,0)}개를 모두 반납할까요?`))return false;await rpc('return_rental_items_bulk',{p_rental_id:r.id,p_items:items,p_return_all:false,p_notes:null})},'전체 상품을 반납했습니다.'));
    const sync=()=>{const n=selected.filter(x=>x.pick.checked).length;footer.querySelector('[data-selected]').textContent=`상품 ${n}건 선택`;chosen.disabled=n===0||stale;selected.forEach(x=>x.row.classList.toggle('is-selected',x.pick.checked));draft=[...list.querySelectorAll('input[type=checkbox]')].some(x=>x.checked)||[...list.querySelectorAll('input[type=number]')].some(x=>String(x.max)!==x.value)};
    for(const x of selected){x.pick.onchange=sync;x.qty.oninput=sync}sync();
   }
   if(stale)box.querySelectorAll('button,input').forEach(el=>el.disabled=true);
   list.append(box);
  }
  pager.hidden=pages<=1;c.querySelector('[data-ov46-page]').textContent=`${page+1} / ${pages}`;c.querySelector('[data-ov46-prev]').disabled=page===0;c.querySelector('[data-ov46-next]').disabled=page>=pages-1;
 }
 function changedView(){
  const hadDraft=draft;
  render();
  if(hadDraft)msg('조회 조건을 변경하여 이전 반납 선택이 초기화되었습니다.');
 }
 function resetFilters(){page=0;changedView()}
 root.querySelectorAll('[data-ov46-tab]').forEach(b=>b.onclick=()=>{if(busy)return;tab=b.dataset.ov46Tab;filter='all';resetFilters()});
 search.oninput=()=>{if(!busy)resetFilters()};filterSelect.onchange=()=>{if(!busy){filter=filterSelect.value;resetFilters()}};
 for(const control of [sortSelect,dateField,fromDate,toDate])control.onchange=()=>{if(!busy)resetFilters()};
 root.querySelector('[data-ov55-week]').onclick=()=>{
  if(busy)return;
  const now=today();tab='progress';filter='all';dateField.value='due';fromDate.value=now;toDate.value=ov55PlusDays(now,6);sortSelect.value='due_asc';resetFilters();
 };
 root.querySelector('[data-ov55-clear]').onclick=()=>{
  if(busy)return;
  search.value='';filter='all';sortSelect.value='default';dateField.value='start';fromDate.value='';toDate.value='';resetFilters();
 };
 exportButton.onclick=()=>{
  if(!active()||busy||stale||!loaded||!exportFresh||!exportGroups.length||!ov55RangeValid(dateRange()))return;
  try{
   const data=ov55RentalWorkbookRows(exportGroups);
   downloadWorkbook(xWorkbook(data,'내 대여 내역'),'OV-내-대여-내역-'+today()+'.xlsx');
   msg('검색 결과 '+(data.length-1).toLocaleString('ko-KR')+'개 상품의 엑셀 다운로드를 시작했습니다.');
  }catch(e){msg('다운로드 오류: '+String(e?.message||e),true);}
 };
 c.querySelector('[data-ov46-prev]').onclick=()=>{if(!busy){page=Math.max(0,page-1);changedView()}};c.querySelector('[data-ov46-next]').onclick=()=>{if(!busy){page++;changedView()}};
 root.querySelector('[data-ov46-refresh]').onclick=()=>{if(!busy)void refresh({force:true})};
 await refresh();if(active())autoRefresh=()=>refresh({background:true});
}

const eventNames={rental:'대여',checkout:'대여 처리',return:'반납',partial_return:'부분 반납',extension:'연장',cancel:'취소',stock_in:'입고',storage:'보관'};
// V41: only the owner may edit a schedule note and its linked item's actual due date.
// V44: show the exact inventory identity before changing a schedule, using existing RLS and RPCs.
const ovScheduleInventorySelect='inventory_id,inventory:inventory!calendar_events_inventory_id_fkey(id,name,style_code,color,size)';
function ovScheduleOption(item){
 if(!item)return '—';
 return [item.color,item.size].filter(Boolean).join(' / ')||'옵션 미등록';
}
function ovScheduleProductText(row){
 const item=row.inventory;
 if(!item)return row.rental_id&&!row.inventory_id?'여러 상품 / 상세 확인':'—';
 return [item.style_code||'품번 미등록',ovScheduleOption(item)].join(' · ');
}
async function ovScheduleEditorContext(id,info){
 const {data:row,error}=await db.from('calendar_events')
  .select('id,rental_id,event_type,start_date,end_date,'+ovScheduleInventorySelect+',rental:rentals!calendar_events_rental_id_fkey(borrower_id,start_date,borrower:profiles!rentals_borrower_id_fkey(name))')
  .eq('id',id).is('deleted_at',null).maybeSingle();
 if(error||!row)throw Error(error?.message||'일정 정보를 확인하지 못했습니다.');
 let items=[],errorText='';
 if(row.inventory)items=[{...row.inventory,inventory_id:row.inventory.id}];
 if(row.rental_id&&row.event_type==='rental'){
  try{
   const loan=await rpc('ov42_rental_info',{p_rental_id:row.rental_id});
   if(!loan||!Array.isArray(loan.items))throw Error('대여 정보를 확인하지 못했습니다.');
   const exact=loan.items.filter(q=>row.inventory_id?q.inventory_id===row.inventory_id:q.event_id===id);
   if(exact.length)items=exact;
   else errorText='대여 수량 정보를 확인하지 못했습니다.';
  }catch(e){errorText='대여 수량 정보를 확인하지 못했습니다.';}
 }
 const borrower=row.rental?.borrower_id===profile?.id?profile.name:row.rental?.borrower?.name;
 return {row,items,borrower,errorText};
}
function ovRenderScheduleEditorContext(container,{row,items,borrower,errorText},info){
 const value=v=>esc(v===null||v===undefined||v===''?'—':String(v));
 const quantity=q=>q.quantity==null?'':`<div class="ov-schedule-item-qty"><span>대여 <strong>${value(q.quantity)}개</strong></span><span>미반납 <strong>${value(q.quantity-q.returned_quantity)}개</strong></span></div>`;
 const productRows=items.map(q=>`<div class="ov-schedule-product"><div class="ov-schedule-product-main"><span class="ov-schedule-sku">${value(q.style_code||'품번 미등록')}</span><strong>${value(q.name)}</strong><span class="ov-schedule-option">${value(ovScheduleOption(q))}</span></div>${quantity(q)}</div>`).join('');
 const due=info.is_open_ended===true?'기한 미정':info.due_date||row.end_date;
 container.innerHTML=`<section class="ov-schedule-identification" aria-label="일정 정보">
  <h3>${row.rental_id?'대여 상품 정보':'일정 정보'}</h3>
  ${productRows||'<p class="ov-schedule-missing">연결된 상품 정보가 없습니다.</p>'}
  <dl class="ov-schedule-meta">${row.rental_id?`<div><dt>대여자</dt><dd>${value(borrower||'이름 확인 불가')}</dd></div>`:''}
  <div><dt>${row.rental_id?'대여 시작일':'시작일'}</dt><dd>${value(row.rental?.start_date||row.start_date)}</dd></div>
  <div><dt>${row.rental_id?'현재 반납 기한':'종료일'}</dt><dd>${value(due)}</dd></div></dl>
  ${errorText?`<p class="ov-schedule-missing">${esc(errorText)}</p>`:''}</section>`;
}
async function ovOpenCalendarEditor({id,ticket=epoch,onSaved=()=>{},noteOnly=false}){
 if(ticket!==epoch||!profile?.is_active||!id||document.querySelector('dialog.ov-calendar-editor[open]'))return;
 const d=document.createElement('dialog');d.className='ov-borrower-editor ov-calendar-editor';d.setAttribute('aria-labelledby','ovCalendarEditTitle');
 d.innerHTML=`<form class="ov-borrower-form">
  <div class="ov-detail-header"><div><h2 id="ovCalendarEditTitle">${noteOnly?"비고 수정":"일정 수정"}</h2><p data-event-title>일정 불러오는 중…</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
  <div class="ov-borrower-body">
   <div data-event-product aria-live="polite" class="ov-schedule-context"><p class="ov-schedule-missing">상품 정보를 불러오는 중…</p></div>
   <label for="ovEventNote">비고</label><textarea id="ovEventNote" rows="4" maxlength="4000" disabled placeholder="참고 사항 입력"></textarea>
   <fieldset hidden data-due-group><legend>상품별 반납 기한</legend><div class="ov-date-options"><label for="ovEventOpen"><input id="ovEventOpen" type="checkbox"> 기한 미정</label><label for="ovEventDate">반납 예정일<input id="ovEventDate" type="date"></label></div><p class="ov-borrower-note">반납 기한 변경은 실제 대여 내역과 대시보드에도 적용됩니다.</p></fieldset>
   <p class="ov-borrower-note">비고만 수정할 경우에는 재고와 대여 상태가 유지됩니다.</p>
   <p class="ov-borrower-status" role="status" aria-live="polite" hidden></p>
  </div><div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="ov-borrower-cancel">취소</button><button type="submit" class="ov-detail-close" disabled>저장하기</button></div></div>
 </form>`;
 document.body.append(d);d.showModal();
 const note=d.querySelector('#ovEventNote'),open=d.querySelector('#ovEventOpen'),date=d.querySelector('#ovEventDate'),group=d.querySelector('[data-due-group]'),save=d.querySelector('[type=submit]'),status=d.querySelector('.ov-borrower-status'),x=d.querySelector('.ov-detail-x'),cancel=d.querySelector('.ov-borrower-cancel');
 let info=null,busy=false;
 const active=()=>d.isConnected&&ticket===epoch&&profile?.is_active===true;
 const message=t=>{status.textContent=t;status.hidden=!t};
 const dismiss=()=>{if(!busy)d.remove()};
 const controls=()=>{note.disabled=busy||!info;open.disabled=busy||!info?.can_edit_due;date.disabled=open.disabled||open.checked;save.disabled=busy||!info||!active();};
 x.onclick=cancel.onclick=dismiss;d.oncancel=e=>{e.preventDefault();dismiss()};open.onchange=controls;
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(busy||!info||!active())return;
  const can=!noteOnly&&info.can_edit_due===true,newOpen=can?open.checked:info.is_open_ended,newDate=can?(newOpen?null:date.value||null):info.due_date;
  const changed=can&&(newOpen!==info.is_open_ended||newDate!==(info.due_date??null));
  if(changed&&!newOpen&&(!newDate||newDate<today()||newDate<info.start_date)){message('오늘 이후의 유효한 반납일을 선택해주세요.');return}
  busy=true;controls();message('저장 중…');
  try{await rpc('ov42_edit_event',{p_event_id:id,p_expected_description:info.description??null,p_note:note.value,p_change_due:changed,p_expected_due_date:info.due_date??null,p_expected_open:info.is_open_ended??null,p_new_due_date:newDate??null,p_new_open:newOpen??null});const refresh=active();d.remove();if(refresh)await onSaved()}catch(err){message(err.message||'저장하지 못했습니다.');}finally{busy=false;if(d.isConnected)controls()}
 };
 try{info=await rpc('ov42_event_info',{p_event_id:id});if(!active()){d.remove();return}d.querySelector('[data-event-title]').textContent=info.title;note.value=info.note||'';group.hidden=noteOnly||!info.can_edit_due;open.checked=info.is_open_ended===true;date.value=info.due_date||'';
  const context=d.querySelector('[data-event-product]');
  try{const details=await ovScheduleEditorContext(id,info);if(!active()){d.remove();return}ovRenderScheduleEditorContext(context,details,info)}
  catch(err){context.innerHTML='<p class="ov-schedule-missing" role="status">상품 정보 조회에 실패했습니다. 일정 제목과 대여 상세를 확인한 후 수정해주세요.</p>';}
  if(active())controls();
 }catch(err){d.querySelector('[data-event-product]').textContent='';message(err.message||'일정을 불러오지 못했습니다.')}
}

// V57 — searchable monthly schedule list. All querying remains under existing RLS.
function ov57MonthBounds(month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||'')||!ovCartDate(month+'-01'))return null;
 const first=month+'-01',d=new Date(first+'T00:00:00Z');
 d.setUTCMonth(d.getUTCMonth()+1,0);
 return {first,last:d.toISOString().slice(0,10)};
}
function ov57MoveMonth(month,delta){
 const b=ov57MonthBounds(month);if(!b)return null;
 const d=new Date(b.first+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);
 const next=d.toISOString().slice(0,7);return ov57MonthBounds(next)?next:null;
}
function ov57ScheduleProducts(row,legacy){
 if(row.inventory)return [row.inventory];
 if(row.inventory_id)return [];
 return row.event_type==='rental'&&row.rental_id?legacy.get(row.rental_id)||[]:[];
}
function ov57ScheduleRows(rows,loans,legacy,user){
 return rows.map(r=>{
  const loan=loans.get(r.rental_id),own=loan?.borrower_id===user.id;
  return {...r,products:ov57ScheduleProducts(r,legacy),borrower_id:loan?.borrower_id||null,
   borrower_name:own?user.name||loan?.borrower?.name||'':loan?.borrower?.name||'',own};
 });
}
function ov57ScheduleFilter(rows,{term='',kind='all',scope='all',sort='date_desc'}={}){
 const words=term.normalize('NFKC').toLocaleLowerCase('ko-KR').trim().split(/\s+/).filter(Boolean);
 const found=rows.filter(r=>{
  if(scope==='mine'&&!r.own)return false;
  if(kind!=='all'&&(kind==='return'?!['return','partial_return'].includes(r.event_type):kind==='rental'?!['rental','checkout'].includes(r.event_type):kind==='other'?['rental','checkout','return','partial_return'].includes(r.event_type):kind!==r.event_type))return false;
  const hay=[r.title,r.description,r.borrower_name,eventNames[r.event_type]||r.event_type,r.start_date,r.end_date,...r.products.flatMap(i=>[i.name,i.style_code,i.color,i.size])].filter(Boolean).join(' ').normalize('NFKC').toLocaleLowerCase('ko-KR');
  return words.every(w=>hay.includes(w));
 });
 return found.sort((a,b)=>{
  const date=sort==='date_asc'?a.start_date.localeCompare(b.start_date):b.start_date.localeCompare(a.start_date);
  return date||String(a.id).localeCompare(String(b.id));
 });
}
function ov57CanEditSchedule(row,user){
 return user.is_active===true&&(user.role==='owner'||(row.event_type==='rental'&&row.own===true&&row.borrower_id===user.id));
}
function ov57ScheduleExportRows(rows,user){
 return user.role==='owner'?rows:rows.filter(r=>r.own===true&&r.borrower_id===user.id);
}
function ov57ScheduleWorkbook(rows){
 return [['시작일','종료일','구분','대여자','품번','상품명','색상 / 사이즈','일정','비고'],...rows.map(r=>[
  r.start_date,r.end_date,eventNames[r.event_type]||r.event_type,r.borrower_name||'',r.products.map(i=>i.style_code||'').join(' / '),r.products.map(i=>i.name||'').join(' / '),
  r.products.map(i=>ovScheduleOption(i)).join(' / '),r.title||'',r.description||''
 ])];
}
async function ov57FetchSchedule(month,user,{stillCurrent=()=>true}={}){
 const bounds=ov57MonthBounds(month);if(!bounds)throw Error('조회 월을 확인해주세요.');
 const source=[],seen=new Set();let expected=null;
 for(;;){
  const offset=source.length;
  const {data,error,count}=await db.from('calendar_events').select('id,rental_id,title,event_type,start_date,end_date,description,'+ovScheduleInventorySelect,{count:'exact'}).is('deleted_at',null).lte('start_date',bounds.last).gte('end_date',bounds.first).order('start_date').order('id').range(offset,offset+199);
  if(!stillCurrent())return null;
  if(error)throw Error(error.message);
  if(!Array.isArray(data)||!Number.isInteger(count)||count<0||expected!==null&&count!==expected||offset+data.length>count||(!data.length&&offset<count))throw Error('일정 조회 결과가 변경되었습니다. 다시 조회해주세요.');
  expected=count;
  for(const r of data){
   if(!r.id||seen.has(r.id)||!ovCartDate(r.start_date)||!ovCartDate(r.end_date))throw Error('일정 식별 정보를 확인하지 못했습니다.');
   seen.add(r.id);source.push(r);
  }
  if(source.length===expected)break;
 }
 const ids=[...new Set(source.map(r=>r.rental_id).filter(Boolean))],loans=new Map(),legacy=new Map();
 let incomplete=false;
 // Names are read through the existing rentals/profiles RLS; no new team privileges.
 for(let j=0;j<ids.length;j+=80){
  const part=ids.slice(j,j+80);
  let result=await db.from('rentals').select('id,borrower_id,borrower:profiles!rentals_borrower_id_fkey(name)').is('deleted_at',null).in('id',part);
  if(!stillCurrent())return null;
  if(result.error){
   incomplete=true;
   // Keep the original owner/self edit verification even if the optional name relationship is unavailable.
   let query=db.from('rentals').select('id,borrower_id').is('deleted_at',null).in('id',part);
   if(user.role!=='owner')query=query.eq('borrower_id',user.id);
   result=await query;if(!stillCurrent())return null;
  }
  if(result.error||!Array.isArray(result.data)){incomplete=true;continue;}
  for(const r of result.data)if(part.includes(r.id))loans.set(r.id,r);
 }
 // Legacy aggregate rental events have no inventory_id. Resolve their linked products only
 // when the existing rental/item RLS allows it. Never guess products for return events.
 const old=[...new Set(source.filter(r=>r.event_type==='rental'&&r.rental_id&&!r.inventory_id&&loans.has(r.rental_id)).map(r=>r.rental_id))];
 for(let j=0;j<old.length;j+=40){
  const part=old.slice(j,j+40);
  const result=await db.from('rentals').select('id,rental_items(inventory(id,name,style_code,color,size))').is('deleted_at',null).in('id',part);
  if(!stillCurrent())return null;
  if(result.error||!Array.isArray(result.data)){incomplete=true;continue}
  for(const r of result.data)if(part.includes(r.id))legacy.set(r.id,(r.rental_items||[]).map(i=>i.inventory).filter(Boolean));
 }
 return {rows:ov57ScheduleRows(source,loans,legacy,user),incomplete};
}
async function calendarPage(ticket){
 const c=$('#content'),user=profile.id;
 c.innerHTML=`<section class="panel ov57-schedule">
  <div class="ov57-schedule-head"><h2>월별 일정</h2><div class="ov57-month-tools">
  <button type="button" data-month-prev aria-label="이전 달">‹</button><input type="month" id="eventMonth" aria-label="조회 월" value="${today().slice(0,7)}"><button type="button" data-month-next aria-label="다음 달">›</button><button type="button" data-month-today>이번 달</button><button type="button" id="eventRefresh">새로고침</button></div></div>
  <div class="ov57-schedule-counters" role="group" aria-label="일정 종류">${[['all','전체 일정'],['rental','대여 일정'],['return','반납 기록'],['other','기타 일정']].map(([key,label])=>`<button type="button" data-event-kind="${key}" aria-pressed="${key==='all'}"><span>${label}</span><strong>—</strong></button>`).join('')}</div>
  <div class="ov57-schedule-tools"><input type="search" data-event-search aria-label="일정 검색" placeholder="품번 / 상품명 / 대여자 / 일정 / 비고 검색"><select aria-label="일정 범위" data-event-scope><option value="all">전체 일정</option><option value="mine">내 대여 일정</option></select><select data-event-sort aria-label="정렬"><option value="date_desc">최근 일정순</option><option value="date_asc">오래된 일정순</option></select><button type="button" data-event-reset>초기화</button><button type="button" data-event-export data-ov46-disabled-ok disabled>${profile.role==='owner'?'엑셀 다운로드':'내 일정 엑셀'}</button></div>
  <div class="ov57-schedule-meta"><span data-event-count></span><span data-event-warning></span></div>
  <p id="eventStatus" role="status" hidden></p><div id="events" class="ov57-schedule-table"></div>
  <div class="ov57-schedule-footer"><span>일정 삭제는 실제 대여·재고에 영향을 주지 않습니다.</span><div class="ov57-schedule-pager" hidden><button type="button" data-event-prev data-ov46-disabled-ok>이전</button><span data-event-page></span><button type="button" data-event-next data-ov46-disabled-ok>다음</button></div></div>
 </section>`;
 const root=c.querySelector('.ov57-schedule'),$r=s=>root.querySelector(s),out=$r('#events'),status=$r('#eventStatus'),month=$r('#eventMonth'),search=$r('[data-event-search]'),scope=$r('[data-event-scope]'),sort=$r('[data-event-sort]'),download=$r('[data-event-export]'),pager=$r('.ov57-schedule-pager');
 const active=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true&&root.isConnected;
 const pageSize=25;
 let rows=[],visible=[],kind='all',page=0,sequence=0,busy=false,loading=false,ready=false,loadedMonth='',signature='';
 const tell=(s,error=false)=>{status.textContent=s;status.hidden=!s;status.classList.toggle('is-error',error)};
 function sync(){download.disabled=!ready||busy||loading||!ov57ScheduleExportRows(visible,profile).length;root.querySelectorAll('[data-event-action]').forEach(b=>b.disabled=busy||loading||!ready)}
 function filters(){return {term:search.value,scope:scope.value,sort:sort.value}}
 function change(){page=0;render()}
 function render(){
  if(!active()||!ready)return;
  const f=filters(),base=ov57ScheduleFilter(rows,f);
  for(const b of root.querySelectorAll('[data-event-kind]')){
   b.setAttribute('aria-pressed',String(b.dataset.eventKind===kind));b.querySelector('strong').textContent=ov57ScheduleFilter(base,{kind:b.dataset.eventKind,sort:sort.value}).length.toLocaleString('ko-KR');
  }
  visible=ov57ScheduleFilter(base,{kind,sort:sort.value});const pages=Math.max(1,Math.ceil(visible.length/pageSize));page=Math.min(page,pages-1);
  $r('[data-event-count]').textContent='검색 결과 '+visible.length.toLocaleString('ko-KR')+'건 / 전체 '+rows.length.toLocaleString('ko-KR')+'건';
  out.replaceChildren();
  if(!visible.length){const el=document.createElement('p');el.className='ov57-schedule-empty';el.textContent='조건에 맞는 일정이 없습니다.';out.append(el)}
  else{
   const t=document.createElement('table');t.innerHTML='<thead><tr><th scope="col">일정 기간</th><th scope="col">구분</th><th scope="col">대여자</th><th scope="col">상품 / 옵션</th><th scope="col">일정</th><th scope="col">비고</th><th scope="col">관리</th></tr></thead><tbody></tbody>';
   const body=t.querySelector('tbody');
   for(const r of visible.slice(page*pageSize,(page+1)*pageSize)){
    const tr=document.createElement('tr'),name=eventNames[r.event_type]||r.event_type||'기타',group=['return','partial_return'].includes(r.event_type)?'return':['rental','checkout'].includes(r.event_type)?'rental':'other';
    const products=r.products.length?r.products.map(i=>`<div class="ov57-event-product"><strong>${esc(i.style_code||'품번 미등록')}</strong><span>${esc(i.name||'상품명 미등록')}</span><small>${esc(ovScheduleOption(i))}</small></div>`).join(''):`<span class="ov57-event-fallback">${esc(ovScheduleProductText(r))}</span>`;
    tr.innerHTML=`<td><strong>${esc(r.start_date)}</strong>${r.end_date!==r.start_date?'<span class="ov57-end-date">~ '+esc(r.end_date)+'</span>':''}</td><td><span class="ov57-event-badge is-${group}">${esc(name)}</span></td><td class="ov57-event-borrower">${esc(r.borrower_name||(r.rental_id?'확인 불가':'—'))}</td><td>${products}</td><td class="ov57-event-title">${esc(r.title||'—')}</td><td class="ov57-event-note">${esc(r.description||'—')}</td><td><div class="ov57-event-actions"></div></td>`;
    const a=tr.querySelector('.ov57-event-actions');
    const button=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls;b.setAttribute('data-event-action','');b.onclick=fn;a.append(b)};
    if(ov57CanEditSchedule(r,profile))button('수정','ov-event-edit',()=>{
     if(!active()||busy||loading||!ready||!ov57CanEditSchedule(r,profile))return;
     void ovOpenCalendarEditor({id:r.id,ticket,noteOnly:profile.role!=='owner',onSaved:async()=>{tell('일정을 수정했습니다.');await refresh({notice:'일정을 수정했습니다.'})}});
    });
    if(profile.role==='owner')button('일정 삭제','danger',async()=>{
     if(!active()||busy||loading||!ready||profile.role!=='owner'||!confirm('이 일정만 휴지통으로 이동할까요? 대여 상태와 재고는 유지됩니다.'))return;
     busy=true;++sequence;sync();month.disabled=true;
     let notice='';
     try{await rpc('manage_calendar_trash',{p_event_id:r.id,p_restore:false});notice='일정을 휴지통으로 이동했습니다.'}
     catch(e){if(active())tell('삭제 오류: '+e.message,true)}
     finally{busy=false;month.disabled=false;if(active())sync()}
     if(notice&&active())await refresh({notice});
    });
    if(!a.childElementCount)a.textContent='—';body.append(tr);
   }
   out.append(t);
  }
  pager.hidden=pages<=1;$r('[data-event-page]').textContent=(page+1)+' / '+pages;$r('[data-event-prev]').disabled=page===0;$r('[data-event-next]').disabled=page>=pages-1;sync();
 }
 async function refresh({background=false,notice=''}={}){
  if(!active()||busy||background&&loading)return;
  const m=month.value;if(!ov57MonthBounds(m)){tell('조회 월을 선택해주세요.',true);return}
  const n=++sequence;loading=true;
  if(m!==loadedMonth||!ready){ready=false;visible=[];pager.hidden=true;out.textContent='일정 조회 중…';$r('[data-event-count]').textContent='';$r('[data-event-warning]').textContent='';for(const b of root.querySelectorAll('[data-event-kind]'))b.querySelector('strong').textContent='—'}
  sync();
  try{
   const result=await ov57FetchSchedule(m,profile,{stillCurrent:()=>active()&&n===sequence&&month.value===m&&!busy});
   if(!result||!active()||n!==sequence)return;
   const key=JSON.stringify([m,result]);
   $r('[data-event-warning]').textContent=result.incomplete?'일부 연결 정보는 조회할 수 없습니다.':'';
   if(!ready||signature!==key){rows=result.rows;ready=true;loadedMonth=m;signature=key;render()}
   tell(notice);
  }catch(e){
   if(active()&&n===sequence){ready=false;rows=[];visible=[];signature='';pager.hidden=true;out.textContent='일정 조회 실패. 새로고침해주세요.';$r('[data-event-count]').textContent='';for(const b of root.querySelectorAll('[data-event-kind]'))b.querySelector('strong').textContent='—';tell((notice?notice+' · ':'')+'조회 오류: '+e.message,true)}
  }finally{if(n===sequence){loading=false;if(active())sync()}}
 }
 function setMonth(m){if(!m||busy)return;month.value=m;page=0;void refresh()}
 root.querySelectorAll('[data-event-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.eventKind;change()});
 $r('[data-month-prev]').onclick=()=>setMonth(ov57MoveMonth(month.value,-1));$r('[data-month-next]').onclick=()=>setMonth(ov57MoveMonth(month.value,1));$r('[data-month-today]').onclick=()=>setMonth(today().slice(0,7));
 month.onchange=()=>{if(!ov57MonthBounds(month.value)){month.value=loadedMonth||today().slice(0,7);tell('조회 월을 확인해주세요.',true);return}setMonth(month.value)};$r('#eventRefresh').onclick=()=>refresh();
 search.oninput=change;scope.onchange=change;sort.onchange=change;
 $r('[data-event-reset]').onclick=()=>{search.value='';scope.value='all';sort.value='date_desc';kind='all';change()};
 $r('[data-event-prev]').onclick=()=>{page=Math.max(0,page-1);render()};$r('[data-event-next]').onclick=()=>{page++;render()};
 download.onclick=()=>{if(!active()||!ready||busy||loading)return;const selected=ov57ScheduleExportRows(visible,profile);if(!selected.length)return;try{downloadWorkbook(xWorkbook(ov57ScheduleWorkbook(selected),'일정 관리'),'OV-일정관리-'+loadedMonth+'.xlsx');tell(selected.length+'건의 엑셀 다운로드를 시작했습니다.')}catch(e){tell('다운로드 오류: '+e.message,true)}};
 await refresh();if(active())autoRefresh=()=>refresh({background:true});
}

// V40 — correct the current borrower without changing the original actor.
async function ovOpenBorrowerEditor({rentalId,borrowerId,borrowerName,ticket=epoch,onSaved=()=>{}}){
 if(ticket!==epoch||profile?.role!=='owner'||!rentalId||!borrowerId)return;
 if(document.querySelector('dialog.ov-borrower-editor[open]'))return;
 const d=document.createElement('dialog');d.className='ov-borrower-editor';d.setAttribute('aria-labelledby','ovBorrowerTitle');
 d.innerHTML=`<form class="ov-borrower-form">
  <div class="ov-detail-header"><div><h2 id="ovBorrowerTitle">대여자 변경</h2><p>실제 대여자로 수정</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
  <div class="ov-borrower-body">
   <div class="ov-borrower-current"><span>현재 대여자</span><strong>${esc(borrowerName||'이름 확인 불가')}</strong></div>
   <label for="ovBorrowerSelect">변경할 대여자</label>
   <select id="ovBorrowerSelect" required disabled><option value="">팀원 불러오는 중…</option></select>
   <p class="ov-borrower-note">이 대여 건에 포함된 모든 상품의 실제 대여자가 변경됩니다. 기존 신청 처리자, 대여 기간, 재고 수량은 그대로 유지됩니다.</p>
   <p class="ov-borrower-status" role="status" aria-live="polite" hidden></p>
  </div>
  <div class="ov-detail-footer"><div class="ov-detail-actions"><button type="button" class="ov-borrower-cancel">취소</button><button type="submit" class="ov-detail-close" disabled>변경하기</button></div></div>
 </form>`;
 document.body.append(d);d.showModal();
 const select=d.querySelector('select'),save=d.querySelector('[type=submit]'),x=d.querySelector('.ov-detail-x'),cancel=d.querySelector('.ov-borrower-cancel'),status=d.querySelector('.ov-borrower-status');
 let busy=false,options=[];
 const active=()=>d.isConnected&&ticket===epoch&&profile?.role==='owner';
 const dismiss=()=>{if(!busy)d.remove()};
 const message=t=>{status.textContent=t;status.hidden=!t};
 function controls(){save.disabled=busy||!active()||!select.value||select.value===borrowerId||!options.some(p=>p.id===select.value)}
 x.onclick=cancel.onclick=dismiss;d.oncancel=e=>{e.preventDefault();dismiss()};select.onchange=controls;
 try{
  const rows=await rpc('ov_owner_borrower_options');if(!active())return;
  options=Array.isArray(rows)?rows:[];
  const names=new Map();for(const p of options)names.set(p.name,(names.get(p.name)||0)+1);
  select.replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='팀원 선택';placeholder.disabled=true;placeholder.selected=true;select.append(placeholder);
  for(const p of options){const o=document.createElement('option');o.value=p.id;o.textContent=p.name+' · '+(roles[p.role]||'팀원')+(names.get(p.name)>1?' · '+String(p.id).slice(-6):'')+(p.id===borrowerId?' (현재 대여자)':'');select.append(o)}
  select.disabled=options.length===0;controls();
  if(!options.length)message('활성화된 팀원이 없습니다.');
 }catch(e){if(active()){select.replaceChildren();message('팀원 조회 실패: '+e.message)}}
 d.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(!active()||busy||save.disabled)return;
  const chosen=options.find(p=>p.id===select.value);if(!chosen)return;
  if(!confirm((borrowerName||'현재 대여자')+' → '+chosen.name+'(으)로 대여자를 변경할까요?'))return;
  busy=true;x.disabled=cancel.disabled=select.disabled=true;save.disabled=true;message('저장 중…');
  let result;
  try{result=await rpc('ov_owner_change_rental_borrower',{p_rental_id:rentalId,p_expected_borrower_id:borrowerId,p_new_borrower_id:chosen.id})}
  catch(err){if(active()){message('변경 실패: '+err.message);busy=false;x.disabled=cancel.disabled=select.disabled=false;controls()}return}
  if(!active())return;d.remove();
  try{await onSaved(result)}catch(err){console.warn('대여자 변경 후 화면 갱신 실패',err);alert('대여자 변경은 완료되었습니다. 화면을 새로고침해주세요.')}
 };
}

// V39 — shared calendar / open-ended rental detail dialog (presentation only).
const ovDetailStateNames={...statusNames,late:'반납 지연',open:'기한 미정',return_event:'반납 기록',reservation:'예약',unknown:'상태 확인 필요'};
function ovDetailDate(value){
 const s=String(value||'');
 return /^\d{4}-\d{2}-\d{2}$/.test(s)?s.replace(/-/g,'. '):'—';
}
function ovDetailNumber(value){
 if(value===null||value===undefined||value==='')return null;
 const n=Number(value);return Number.isInteger(n)&&n>=0?n:null;
}
function ovDetailItem(row){
 const inv=row.inventory||{};
 const qty=ovDetailNumber(row.quantity),returned=ovDetailNumber(row.returned_quantity);
 return {rental_id:row.rental_id||null,rental_item_id:row.rental_item_id||null,borrower_id:row.borrower_id||null,inventory_id:row.inventory_id||inv.id||null,name:inv.name||row.item_name||row.name||'상품 정보 없음',
   color:inv.color??row.color,size:inv.size??row.size,style_code:inv.style_code||row.style_code||null,
   image_url:inv.image_url||row.image_url||null,image_gallery:inv.image_gallery??row.image_gallery??null,image_order:inv.image_order??row.image_order??null,borrower:row.borrower_name||null,start:row.start_date||null,
   quantity:qty,returned,remaining:ovDetailNumber(row.remaining_quantity)??(qty!==null&&returned!==null?Math.max(0,qty-returned):null),
   future:row.is_future_reservation===true};
}
function ovDetailBadge(state){
 const key=Object.hasOwn(ovDetailStateNames,state)?state:'unknown';
 return '<span class="ov-detail-badge ov-detail-'+key+'">'+esc(ovDetailStateNames[key])+'</span>';
}
function ovDetailMarkup({title,borrower,start,end,state,items,kind,canTrash,canEditBorrower=false}){
 const isOpen=kind==='open',isReturn=kind==='return';
 const count=items.length;
 const meta=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
 const quantity=(label,n)=>'<div><dt>'+esc(label)+'</dt><dd>'+ (n===null?'—':esc(n)+'<small>개</small>')+'</dd></div>';
 const rows=items.map(i=>`<article class="ov-detail-product">
 <div class="ov-detail-thumb" aria-label="도식화 이미지"><span>이미지 없음</span></div>
 <div class="ov-detail-product-info"><div class="ov-detail-code" ${i.style_code?'':'hidden'}>${esc(i.style_code)}</div><strong>${esc(i.name)}</strong>
 <div class="ov-detail-options">${esc([i.color,i.size].filter(x=>x!==null&&x!==undefined&&x!=='').join(' / ')||'옵션 정보 없음')}</div>
 ${isOpen?`<div class="ov-detail-borrower">${esc(i.borrower||'이름 확인 불가')} · ${esc(ovDetailDate(i.start))} 대여 시작 ${i.future?ovDetailBadge('reservation'):''}</div>`:''}
 </div>
 <dl class="ov-detail-qty">${isOpen?quantity(i.future?'예약 수량':'미반납',i.remaining):isReturn?quantity('반납 수량',i.returned):state==='approved'?quantity('예약 수량',i.quantity):state==='cancelled'?quantity('신청 수량',i.quantity):quantity('대여',i.quantity)+quantity('반납',i.returned)+quantity('미반납',i.remaining)}</dl>
 </article>`).join('');
 return `
 <div class="ov-detail-header"><div><h2 id="ovDetailTitle">${isOpen?'반납 기한 미정':isReturn?'반납 일정 상세':'대여 일정 상세'}</h2><p>${esc(title||'대여 목적 미등록')}</p></div><button type="button" class="ov-detail-x" aria-label="닫기">×</button></div>
 <div class="ov-detail-body">
 <section class="ov-detail-section"><div class="ov-detail-section-head"><h3>${isReturn?'반납 정보':'대여 정보'}</h3>${ovDetailBadge(state)}</div>
 <dl class="ov-detail-summary">${isOpen?meta('상품코드',title||'—')+meta('반납 예정일','기한 미정')+meta('대여 항목',count+'건'):meta('대여자',borrower||'이름 확인 불가')+(isReturn?meta('반납일',ovDetailDate(end||start)):meta('대여 시작일',ovDetailDate(start))+meta('반납 예정일',state==='open'?'기한 미정':ovDetailDate(end)))}</dl>
 </section>
 <section class="ov-detail-section"><div class="ov-detail-section-head"><h3>${isOpen?'기한 미정 상품':isReturn?'반납 상품':'대여 상품'} ${count?'<span>'+count+'</span>':''}</h3></div>
 ${rows||'<p class="ov-detail-empty">이 일정에서 확인할 수 있는 상품 상세 정보가 없습니다.</p>'}</section>
 </div>
 <div class="ov-detail-footer"><p class="ov-detail-error" role="status" hidden></p><div class="ov-detail-actions">${canTrash?'<button type="button" class="ov-detail-trash">휴지통 이동</button>':''}${canEditBorrower?'<button type="button" class="ov-borrower-edit">대여자 변경</button>':''}<button type="button" class="ov-detail-close">닫기</button></div></div>`;
}
// Look up existing imagery only after opening the dialog. The existing RLS
// and signed-URL permissions still apply. Never use a similar product as a substitute.
async function ovDetailLoadImage(dialog,node,item){
 const current=()=>dialog.isConnected&&node.isConnected;
 try{
  if(!current())return;let row=item;
  const codeEl=node.querySelector('.ov-detail-code'),thumb=node.querySelector('.ov-detail-thumb');
  if(item.inventory_id||item.name&&item.name!=='상품 정보 없음'&&item.color&&item.size){
   let q=db.from('inventory').select(OV58_IMAGE_COLS).is('deleted_at',null);
   if(item.inventory_id)q=q.eq('id',item.inventory_id);
   else {q=q.eq('name',item.name).eq('color',item.color).eq('size',item.size);if(item.style_code)q=q.eq('style_code',item.style_code);}
   const {data,error}=await q.limit(2);
   if(!current())return;if(!error&&data?.length===1)row=data[0];
  }
  if(row.style_code&&codeEl){codeEl.textContent=row.style_code;codeEl.hidden=false;}
  if(thumb)await ov58Paint(thumb,row,current);
 }catch(e){/* Retain verified text and the image placeholder. */}
}
function ovShowRentalDetail({title,borrower,start,end,state,items,kind='rental',onTrash=null,borrowerCorrection=null,rentalId=null,onChanged=()=>show('대시보드'),ticket=epoch}){
 if(ticket!==epoch||!profile)return;
 const d=document.createElement('dialog');d.className='ov-calendar-detail';
 d.setAttribute('aria-labelledby','ovDetailTitle');d.innerHTML=ovDetailMarkup({title,borrower,start,end,state,items,kind,canTrash:!!onTrash&&profile?.role==='owner',canEditBorrower:!!borrowerCorrection&&profile?.role==='owner'});
 document.body.append(d);let busy=false;
 const x=d.querySelector('.ov-detail-x'),close=d.querySelector('.ov-detail-close'),trash=d.querySelector('.ov-detail-trash'),error=d.querySelector('.ov-detail-error');
 const dismiss=()=>{if(!busy)d.remove()};
 x.onclick=close.onclick=dismiss;d.oncancel=e=>{e.preventDefault();dismiss()};
 const edit=d.querySelector('.ov-borrower-edit');
 if(edit)edit.onclick=()=>{if(busy||ticket!==epoch||profile?.role!=='owner')return;void ovOpenBorrowerEditor({rentalId:borrowerCorrection.rentalId,borrowerId:borrowerCorrection.borrowerId,borrowerName:borrower,ticket,onSaved:async result=>{d.remove();await borrowerCorrection.onSaved(result)}})};

 if(trash)trash.onclick=async()=>{
  if(busy||ticket!==epoch||profile?.role!=='owner'||!confirm('이 대여 내역을 휴지통으로 이동할까요? 실제 대여 중인 상품은 회수 여부를 확인하세요.'))return;
  busy=true;trash.disabled=x.disabled=close.disabled=true;error.hidden=true;
  try{await onTrash();d.remove()}catch(e){if(d.isConnected){error.textContent=e.message||'휴지통 이동에 실패했습니다.';error.hidden=false}}
  finally{busy=false;trash.disabled=x.disabled=close.disabled=false}
 };
 d.showModal();x.focus();
 for(const [index,node] of [...d.querySelectorAll('.ov-detail-product')].entries())void ovDetailLoadImage(d,node,items[index]);
 if(kind!=='return')void addManageControls();
 async function addManageControls(){
  const nodes=[...d.querySelectorAll('.ov-detail-product')],cache=new Map(),actions=d.querySelector('.ov-detail-actions');
  const active=()=>d.isConnected&&ticket===epoch&&profile?.is_active===true;
  const message=t=>{error.textContent=t;error.hidden=!t};
  const manageable=[];
  for(let index=0;index<items.length;index++){
   const item=items[index],rid=item.rental_id||rentalId;
   if(!rid||!active())continue;
   if(item.borrower_id&&item.borrower_id!==profile.id&&profile.role!=='owner')continue;
   try{
    if(!cache.has(rid))cache.set(rid,await rpc('ov42_rental_info',{p_rental_id:rid}));
    if(!active())return;
    const info=cache.get(rid);if(!info)continue;
    const matches=(info.items||[]).filter(q=>item.rental_item_id?q.rental_item_id===item.rental_item_id:item.inventory_id?q.inventory_id===item.inventory_id:
      q.name===item.name&&String(q.color??'')===String(item.color??'')&&String(q.size??'')===String(item.size??'')&&(!item.style_code||q.style_code===item.style_code));
    if(matches.length!==1){message('상품 항목을 정확하게 확인하지 못했습니다. 내 대여 내역에서 처리해주세요.');continue;}
    const q=matches[0],node=nodes[index],remaining=q.quantity-q.returned_quantity,proxy=info.borrower_id!==profile.id;
    const panel=document.createElement('div');panel.className='ov-detail-manage';
    const note=document.createElement('div');note.className='ov-detail-note';note.textContent='비고: '+(q.note||'없음');panel.append(note);
    if(q.event_id){const editNote=document.createElement('button');editNote.type='button';editNote.className='ov-detail-secondary';editNote.textContent=profile.role==='owner'?'비고·기한 수정':'비고 수정';editNote.onclick=()=>{if(!active()||busy)return;void ovOpenCalendarEditor({id:q.event_id,ticket,noteOnly:profile.role!=='owner',onSaved:async()=>{d.remove();await onChanged()}})};panel.append(editNote)}
    if(info.start_date<=today()&&['approved','borrowed','partial_return'].includes(info.status)&&remaining>0){
     const label=document.createElement('label');label.className='ov-detail-return-qty';label.textContent='반납 수량';
     const qty=document.createElement('input');qty.type='number';qty.min='1';qty.max=String(remaining);qty.step='1';qty.value=String(remaining);qty.setAttribute('aria-label',item.name+' 반납 수량');label.append(qty);panel.append(label);
     const b=document.createElement('button');b.type='button';b.className='ov-detail-return';b.textContent=proxy?'대리 반납':'반납';
     b.onclick=async()=>{if(!active()||busy)return;const n=Number(qty.value);if(!Number.isInteger(n)||n<1||n>remaining){message('반납 수량을 확인해주세요.');return;}
       if(!confirm(item.name+' '+n+'개'+(proxy?' 대리':'')+' 반납하시겠습니까?'))return;
       busy=true;message('반납 처리 중…');const controls=[...d.querySelectorAll('button,input')];controls.forEach(e=>e.disabled=true);
       try{await rpc('return_rental_item',{p_rental_item_id:q.rental_item_id,p_quantity:n,p_notes:null});d.remove();await onChanged()}
       catch(e){if(active())message(e.message||'반납 처리 실패');else alert('반납 처리는 완료되었으나 화면 갱신에 실패했을 수 있습니다. 새로고침해주세요.')}
       finally{busy=false;controls.forEach(e=>e.disabled=false)}
     };
     manageable.push({button:b,panel});
    }
    node.append(panel);
   }catch(e){if(active())message('대여 정보 조회 실패: '+e.message)}
  }
  if(!active())return;
  for(const {button,panel} of manageable){if(items.length===1)actions.insertBefore(button,close);else panel.append(button)}
 }
}


// V56 — outstanding rental worklist, with the same owner/self visibility as V43.
// The backend returns current started loans only; never infer availability from calendar events.
const ov56DueLabels={late:'반납 지연',today:'오늘 반납',soon:'7일 이내',future:'8일 이후',open:'기한 미정',unknown:'기한 확인 필요'};
const ov56DueRank={late:0,today:1,soon:2,future:3,open:4,unknown:5};
function ov56DueState(row,asOf){
 if(row.is_open_ended===true)return 'open';
 if(!ovCartDate(row.due_date))return 'unknown';
 if(row.due_date<asOf)return 'late';
 if(row.due_date===asOf)return 'today';
 return row.due_date<=ov55PlusDays(asOf,7)?'soon':'future';
}
function ov56DueText(r,asOf){
 const state=ov56DueState(r,asOf);
 if(state==='late'){
  const days=(Date.parse(asOf+'T00:00:00Z')-Date.parse(r.due_date+'T00:00:00Z'))/86400000;
  return days+'일 지연';
 }
 return ov56DueLabels[state];
}
function ov56Worklist(result,profile){
 if(!result||!ovCartDate(result.as_of)||!Array.isArray(result.items))throw Error('반납 현황 응답을 확인해주세요.');
 const owner=result.owner===true&&profile.role==='owner',ids=new Set(),rows=[];
 for(const r of result.items){
  if(!owner&&r.borrower_id!==profile.id)continue;
  if(!r.rental_id||!r.rental_item_id||!r.borrower_id||ids.has(r.rental_item_id))throw Error('대여 항목 식별 정보를 확인하지 못했습니다.');
  if(!ovCartDate(r.start_date)||r.start_date>result.as_of||!ov46ActiveStates.has(r.status))throw Error('대여 시작일 또는 상태를 확인하지 못했습니다.');
  const q=ovDetailNumber(r.quantity),ret=ovDetailNumber(r.returned_quantity),rem=ovDetailNumber(r.remaining_quantity);
  if(q===null||ret===null||rem===null||rem<=0||q-ret!==rem)throw Error('대여 수량 정보를 확인하지 못했습니다.');
  ids.add(r.rental_item_id);
  rows.push({...r,quantity:q,returned_quantity:ret,remaining_quantity:rem,dueState:ov56DueState(r,result.as_of)});
 }
 rows.sort((a,b)=>ov56DueRank[a.dueState]-ov56DueRank[b.dueState]||ov55CompareDate(a.due_date,b.due_date)||String(a.borrower_name||'').localeCompare(String(b.borrower_name||''),'ko')||String(a.rental_item_id).localeCompare(String(b.rental_item_id)));
 return {rows,owner,asOf:result.as_of};
}
function ov56WorklistFilter(rows,term='',borrower='',type='all'){
 const words=term.normalize('NFKC').toLocaleLowerCase('ko-KR').trim().split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!borrower||r.borrower_id===borrower)&&(type==='all'||r.item_type===type)&&words.every(w=>[r.name,r.style_code,r.borrower_name,r.purpose,r.color,r.size,r.sku,r.barcode].filter(Boolean).join(' ').normalize('NFKC').toLocaleLowerCase('ko-KR').includes(w)));
}
function ov56WorklistWorkbook(rows,asOf){
 return [['재고 구분','대여자','상품명','품번','색상','사이즈','대여 시작일','반납 예정일','대여 목적','대여 수량','반납 수량','미반납 수량','상태'],...rows.map(r=>[
  r.item_type==='sample'?'샘플':r.item_type==='prop'?'소품':'기타',r.borrower_name||'',r.name||'',r.style_code||'',r.color||'',r.size||'',r.start_date,r.is_open_ended===true?'기한 미정':r.due_date||'',r.purpose||'',r.quantity,r.returned_quantity,r.remaining_quantity,ov56DueText(r,asOf)
 ])];
}
function ov56DuePanel(ticket){
 const root=$('#ov43Due');if(!root)return async()=>{};
 const initialUser=profile.id;
 root.classList.add('ov56-due-panel');
 root.innerHTML=`<div class="ov-due-head"><div><h2>반납 현황</h2><p data-due-scope></p></div><div class="ov-due-tools"><time data-due-date></time><button type="button" data-due-reload>새로고침</button></div></div>
 <div class="ov-due-filters" role="group" aria-label="반납 상태">
 ${[['all','미반납 전체'],['late','반납 지연'],['today','오늘 반납'],['soon','내일~7일'],['future','8일 이후'],['open','기한 미정']].map(([key,label])=>`<button type="button" data-due-filter="${key}" aria-pressed="${key==='all'}"><span>${label}</span><strong>—</strong><small>건</small></button>`).join('')}
 </div>
 <div class="ov56-due-controls"><input type="search" data-due-search placeholder="상품명 / 품번 / 대여자 / 대여 목적 검색" aria-label="반납 상품 검색">
 <select data-due-borrower aria-label="대여자" hidden><option value="">전체 대여자</option></select>
 <select data-due-type aria-label="재고 구분"><option value="all">전체 구분</option><option value="sample">샘플</option><option value="prop">소품</option></select>
 <button type="button" data-due-reset>초기화</button>
 <button type="button" data-due-export data-ov46-disabled-ok disabled>엑셀 다운로드</button></div>
 <div class="ov56-due-result"><span data-due-result></span><strong data-due-quantity></strong></div>
 <p data-due-message role="status" hidden></p><div data-due-list class="ov-due-list"></div>
 <div class="ov-due-pager" hidden><button type="button" data-due-prev>이전</button><span data-due-page></span><button type="button" data-due-next>다음</button></div>`;
 const $r=s=>root.querySelector(s),search=$r('[data-due-search]'),borrower=$r('[data-due-borrower]'),type=$r('[data-due-type]'),message=$r('[data-due-message]'),list=$r('[data-due-list]'),pager=$r('.ov-due-pager'),download=$r('[data-due-export]');
 let rows=[],filter='all',page=0,signature='',sequence=0,loaded=false,owner=false,asOf='',exportRows=[],refreshing=false;
 const size=8,active=()=>root.isConnected&&ticket===epoch&&profile?.id===initialUser&&profile.is_active===true;
 function status(t,error=true){message.textContent=t;message.hidden=!t;message.classList.toggle('is-success',!error)}
 function syncExport(){download.disabled=!loaded||refreshing||!exportRows.length}
 function borrowerOptions(){
  const previous=borrower.value,people=new Map();
  for(const r of rows)people.set(r.borrower_id,r.borrower_name||'이름 미등록');
  const sorted=[...people.entries()].sort((a,b)=>a[1].localeCompare(b[1],'ko')||a[0].localeCompare(b[0]));
  const duplicates=new Map(),number=new Map();for(const [,name] of sorted)duplicates.set(name,(duplicates.get(name)||0)+1);
  borrower.replaceChildren(new Option('전체 대여자',''));
  for(const [id,name] of sorted){const n=(number.get(name)||0)+1;number.set(name,n);borrower.append(new Option(duplicates.get(name)>1?name+' ('+n+')':name,id))}
  // A previously selected borrower who now has no outstanding items stays selected:
  // do not unexpectedly show all other borrowers just because they finished returning.
  if(owner&&previous&&!people.has(previous))borrower.append(new Option('선택한 대여자 (미반납 없음)',previous));
  borrower.hidden=!owner;borrower.value=owner?previous:'';
 }
 function showItem(r){
  if(!active()||!loaded)return;
  const onChanged=async()=>{if(autoRefresh)await autoRefresh();else await refresh()};
  ovShowRentalDetail({title:r.purpose,borrower:r.borrower_name,start:r.start_date,end:r.due_date,
   state:r.dueState==='late'?'late':r.dueState==='open'?'open':r.dueState==='unknown'?'unknown':ovLoanState(r),
   items:[ovDetailItem(r)],rentalId:r.rental_id,ticket,onChanged,
   borrowerCorrection:owner&&r.borrower_id?{rentalId:r.rental_id,borrowerId:r.borrower_id,onSaved:onChanged}:null});
 }
 function render(){
  if(!active()||!loaded)return;
  const scoped=ov56WorklistFilter(rows,search.value,owner?borrower.value:'',type.value),counts={all:scoped.length};
  for(const r of scoped)counts[r.dueState]=(counts[r.dueState]||0)+1;
  for(const b of root.querySelectorAll('[data-due-filter]')){
   b.setAttribute('aria-pressed',String(b.dataset.dueFilter===filter));
   b.querySelector('strong').textContent=(counts[b.dataset.dueFilter]||0).toLocaleString('ko-KR');
  }
  const found=scoped.filter(r=>filter==='all'||r.dueState===filter),pages=Math.max(1,Math.ceil(found.length/size));page=Math.min(page,pages-1);
  exportRows=found;syncExport();
  $r('[data-due-result]').textContent='상품 '+found.length.toLocaleString('ko-KR')+'건';
  $r('[data-due-quantity]').textContent='미반납 '+found.reduce((sum,r)=>sum+r.remaining_quantity,0).toLocaleString('ko-KR')+'개';
  list.replaceChildren();
  if(!found.length){const empty=document.createElement('p');empty.className='ov-due-empty';empty.textContent='조건에 맞는 미반납 상품이 없습니다.';list.append(empty)}
  else{
   const table=document.createElement('table');table.innerHTML='<thead><tr><th scope="col">상품</th><th scope="col">대여자</th><th scope="col">반납 예정일</th><th scope="col">미반납</th><th scope="col">상태</th><th scope="col">처리</th></tr></thead><tbody></tbody>';
   const body=table.querySelector('tbody');
   for(const r of found.slice(page*size,(page+1)*size)){
    const tr=document.createElement('tr'),meta=[r.style_code,r.color,r.size,r.item_type==='sample'?'샘플':r.item_type==='prop'?'소품':''].filter(Boolean).join(' · ');
    tr.innerHTML=`<td><button class="ov-due-name" type="button">${esc(r.name||'상품 정보 없음')}</button><span class="ov-due-meta">${esc(meta)}</span></td><td>${esc(r.borrower_name||'—')}</td><td class="ov-due-date-cell">${esc(r.is_open_ended===true?'기한 미정':r.due_date||'—')}</td><td class="ov-due-qty">${r.remaining_quantity}개</td><td><span class="ov-due-badge is-${r.dueState}">${esc(ov56DueText(r,asOf))}</span></td><td><button type="button" class="ov-due-action">${r.borrower_id===profile.id?'반납':'대리 반납'}</button></td>`;
    tr.querySelectorAll('button').forEach(b=>b.onclick=()=>showItem(r));body.append(tr);
   }
   list.append(table);
  }
  pager.hidden=pages<=1;$r('[data-due-page]').textContent=(page+1)+' / '+pages;
  $r('[data-due-prev]').disabled=page===0;$r('[data-due-next]').disabled=page>=pages-1;
 }
 async function refresh(){
  if(!active()||refreshing)return;
  const n=++sequence;refreshing=true;syncExport();
  try{
   const result=await rpc('ov56_outstanding_items');if(!active()||n!==sequence)return;
   const next=ov56Worklist(result,profile);
   const key=JSON.stringify([next.asOf,next.owner,next.rows]);
   owner=next.owner;asOf=next.asOf;
   $r('[data-due-scope]').textContent=(owner?'팀 전체':'내 대여')+' · 현재 대여 중 (대여 예정 제외)';
   $r('[data-due-date]').textContent=ovDetailDate(asOf);$r('[data-due-date]').dateTime=asOf;
   status('');
   if(!loaded||signature!==key){rows=next.rows;signature=key;loaded=true;borrowerOptions();render()}
  }catch(e){
   if(active()&&n===sequence){
    loaded=false;exportRows=[];rows=[];signature='';pager.hidden=true;
    for(const b of root.querySelectorAll('[data-due-filter]'))b.querySelector('strong').textContent='—';
    $r('[data-due-result]').textContent='';$r('[data-due-quantity]').textContent='';$r('[data-due-date]').textContent='';$r('[data-due-date]').removeAttribute('datetime');
    const missing=/ov56_outstanding_items.*(?:schema cache|function)|Could not find the function.*ov56_outstanding_items/i.test(e.message);
    status(missing?'V56 데이터베이스 업데이트가 필요합니다. 최고 관리자에게 문의해주세요.':'반납 현황 조회 실패: '+e.message);
    list.textContent='새로고침하여 다시 조회해주세요.';
   }
  }finally{refreshing=false;if(active())syncExport()}
 }
 function change(){page=0;render()}
 root.querySelectorAll('[data-due-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.dueFilter;change()});
 search.oninput=change;borrower.onchange=change;type.onchange=change;
 $r('[data-due-reset]').onclick=()=>{search.value='';borrower.value='';type.value='all';filter='all';change()};
 $r('[data-due-prev]').onclick=()=>{page=Math.max(0,page-1);render()};$r('[data-due-next]').onclick=()=>{page++;render()};
 download.onclick=()=>{if(!active()||!loaded||refreshing||!exportRows.length)return;try{downloadWorkbook(xWorkbook(ov56WorklistWorkbook(exportRows,asOf),'반납 현황'),'OV-반납현황-'+asOf+'.xlsx');status(exportRows.length+'개 상품의 엑셀 다운로드를 시작했습니다.',false)}catch(e){status('다운로드 오류: '+e.message)}};
 $r('[data-due-reload]').onclick=refresh;
 list.textContent='반납 현황 조회 중…';
 return refresh;
}

// V45 — display only borrower + short status. Use product-level completion dates.
function ov45CalendarDayRows(result,date,now){
 const returns=result.returns.filter(r=>r.start_date===date);
 const completedIds=new Set(returns.filter(r=>r.status==='returned').map(r=>r.rental_item_id));
 const partialIds=new Set(returns.filter(r=>r.status==='partial_return').map(r=>r.rental_item_id));
 const spans=result.items.filter(r=>r.start_date<=date&&r.display_until>=date&&!completedIds.has(r.rental_item_id)&&!(r.status==='returned'&&partialIds.has(r.rental_item_id)));
 const groups=new Map();
 function add(r,isReturnEvent,label,state){
  const key=JSON.stringify([r.rental_id,r.borrower_id,isReturnEvent,label,state,r.due_date]);
  const item=ovDetailItem(r);
  if(groups.has(key)){groups.get(key).detailItems.push(item);return}
  groups.set(key,{...r,id:r.rental_id,isReturnEvent,calendarLabel:label,calendarState:state,detailItems:[item]});
 }
 for(const r of spans){
  // A completed item can retain its historical rental days, but never its scheduled return day after actual completion.
  if(r.status==='returned'){add(r,false,'대여','borrowed');continue}
  if(partialIds.has(r.rental_item_id)){add(r,false,'부분 반납','partial_return');continue}
  if(r.start_date>now){add(r,false,'대여 예정','approved');continue}
  if(date===r.due_date&&r.due_date===now){add(r,false,'금일 반납','due_today');continue}
  if(r.due_date<now&&date===r.due_date){add(r,false,'반납 지연','late');continue}
  add(r,false,'대여','borrowed');
 }
 for(const r of returns){
  // If some of this item's quantity is still out on the same day, one partial-return badge
  // already exposes the rental and outstanding quantity; don't draw a duplicate return badge.
  if(r.status==='partial_return'&&spans.some(x=>x.rental_item_id===r.rental_item_id))continue;
  add(r,true,r.status==='returned'?'반납 완료':'부분 반납',r.status==='returned'?'returned':'partial_return');
 }
 return [...groups.values()];
}
async function teamCalendar(ticket,dueRefresh=async()=>{}){
 const root=$('#teamCalendar');if(!root)return;
 let month=today().slice(0,7),seq=0;
 root.innerHTML='<div class="cal-head"><h2>팀 전체 대여 일정</h2><div class="toolbar"><button data-prev aria-label="이전 달">‹</button><input type="month" aria-label="조회 월"><button data-next aria-label="다음 달">›</button><button data-today>오늘</button><button data-refresh>새로고침</button></div></div><p class="cal-legend">🔵 대여 예정　🟠 대여　<span class="cal-legend-due">●</span> 금일 반납　🟣 부분 반납　🟢 반납 완료　🔴 반납 지연</p><div class="cal-body" aria-live="polite"></div>';
 const input=root.querySelector('input'),out=root.querySelector('.cal-body');
 function move(n){const [y,m]=month.split('-').map(Number);month=new Date(Date.UTC(y,m-1+n,1)).toISOString().slice(0,7);refresh()}
 root.querySelector('[data-prev]').onclick=()=>move(-1);root.querySelector('[data-next]').onclick=()=>move(1);root.querySelector('[data-today]').onclick=()=>{month=today().slice(0,7);refresh()};root.querySelector('[data-refresh]').onclick=refresh;input.onchange=()=>{if(input.value){month=input.value;refresh()}};
 async function refresh(){const n=++seq;input.value=month;if(!out.hasChildNodes())out.textContent='일정 조회 중…';const [y,m]=month.split('-').map(Number),first=month+'-01',last=month+'-'+new Date(Date.UTC(y,m,0)).getUTCDate();try{
 const result=await rpc('ov45_calendar',{p_start_date:first,p_end_date:last});if(!result||!Array.isArray(result.items)||!Array.isArray(result.returns))throw Error('일정 조회 응답을 확인해주세요.');const now=today();
 if(ticket!==epoch||n!==seq||!root.isConnected)return;
 const grid=document.createElement('div');grid.className='team-cal-grid';for(const day of ['일','월','화','수','목','금','토']){const el=document.createElement('div');el.className='cal-weekday';el.textContent=day;grid.append(el)}
 const start=new Date(Date.UTC(y,m-1,1)).getUTCDay();for(let i=0;i<start;i++){const el=document.createElement('div');el.className='cal-empty';grid.append(el)}
 let count=0;
 for(let d=1;d<=Number(last.slice(-2));d++){
  const date=month+'-'+String(d).padStart(2,'0'),cell=document.createElement('div');
  cell.className='cal-day'+(date===now?' cal-today':'');cell.innerHTML='<strong>'+d+'</strong>';
  for(const r of ov45CalendarDayRows(result,date,now)){
   count++;
   const b=document.createElement('button');b.type='button';b.className='cal-event cal-'+r.calendarState;
   b.textContent=(r.borrower_name||'이름 확인 불가')+' · '+r.calendarLabel;
   b.title=b.textContent;b.setAttribute('aria-label',b.textContent+' 일정 상세');
   const changed=async()=>{await Promise.all([open34(ticket),refresh(),dueRefresh()])};
   b.onclick=()=>ovShowRentalDetail({title:r.purpose,borrower:r.borrower_name,start:r.start_date,end:r.due_date,
    state:r.isReturnEvent?r.status:r.calendarState==='late'?'late':r.status,items:r.detailItems,
    kind:r.isReturnEvent?'return':'rental',rentalId:r.id,onChanged:changed,ticket,
    borrowerCorrection:!r.isReturnEvent&&r.id&&r.borrower_id&&profile?.role==='owner'?{rentalId:r.id,borrowerId:r.borrower_id,onSaved:changed}:null,
    onTrash:!r.isReturnEvent&&profile?.role==='owner'&&r.id&&(r.rental_status==='returned'||r.rental_status==='approved'&&r.start_date>now)?async()=>{await rpc('trash_rental',{p_rental_id:r.id});if(ticket===epoch)await changed()}:null});
   cell.append(b);
  }
  grid.append(cell);
 }
 out.replaceChildren(grid);if(!count){const p=document.createElement('p');p.textContent='이번 달 대여 일정이 없습니다.';out.append(p)}
 }catch(e){if(ticket===epoch&&n===seq)out.textContent=/ov45_calendar.*(?:schema cache|function)|Could not find the function.*ov45_calendar/i.test(e.message)?'달력 조회 기능 업데이트가 필요합니다. 최고 관리자에게 문의해주세요.':'일정 조회 오류: '+e.message}}
 await refresh();if(ticket===epoch)autoRefresh=async()=>{const results=await Promise.all(['sample','prop'].map(t=>db.from('inventory').select('id',{count:'exact',head:true}).eq('item_type',t).is('deleted_at',null)));if(ticket!==epoch)return;if(!results.some(r=>r.error))document.querySelectorAll('#content .cards .card strong').forEach((el,i)=>{if(results[i])el.textContent=results[i].count});await Promise.all([open34(ticket),refresh(),dueRefresh()])};
}
const googleButton=document.querySelector('#google-login');
if(db&&googleButton){googleButton.disabled=false;googleButton.onclick=async()=>{googleButton.disabled=true;msg('Google 로그인 연결 중…');try{const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});if(error)throw error;}catch(e){msg('Google 로그인 실패: '+e.message);googleButton.disabled=false;}};}

async function memberPage(ticket){
 if(profile?.role!=='owner')throw Error('최고 관리자만 접근할 수 있습니다.');
 const c=$('#content');
 c.innerHTML='<div class="panel"><h2>팀원 관리</h2><p>신규 계정 승인 및 팀원 권한을 관리합니다. 최고 관리자 권한은 변경할 수 없습니다.</p><div class="toolbar"><button id="memberRefresh">새로고침</button></div><p id="memberStatus" role="status"></p><div id="memberRows"></div></div>';
 const out=c.querySelector('#memberRows'), status=c.querySelector('#memberStatus'), refreshButton=c.querySelector('#memberRefresh');
 let busy=false;
 async function refresh(){
  if(busy||ticket!==epoch)return;busy=true;refreshButton.disabled=true;out.replaceChildren();status.textContent='조회 중…';
  try{
   let rows=[];
   for(let offset=0;;offset+=200){const {data,error}=await db.from('profiles').select('id,name,role,is_active,ov_deputy_admin,created_at').order('created_at',{ascending:false}).order('id').range(offset,offset+199);if(error)throw error;rows.push(...data);if(data.length<200)break;}
   if(ticket!==epoch)return;
   status.textContent=`전체 ${rows.length}명 · 미활성 ${rows.filter(r=>!r.is_active).length}명`;
   for(const [label,items] of [['승인 대기 / 비활성',rows.filter(r=>!r.is_active)],['활성 팀원',rows.filter(r=>r.is_active)]]){
    const h=document.createElement('h2');h.textContent=label+' ('+items.length+'명)';out.append(h);
    if(!items.length){const p=document.createElement('p');p.textContent='해당 팀원이 없습니다.';out.append(p);continue;}
    const t=document.createElement('table');t.innerHTML='<thead><tr><th>이름</th><th>가입일</th><th>권한</th><th>상태</th><th>관리</th></tr></thead><tbody></tbody>';out.append(t);
    for(const r of items){
     const tr=document.createElement('tr');tr.innerHTML='<td>'+esc(r.name)+'</td><td>'+esc(r.created_at?.slice(0,10))+'</td><td>'+esc(roles[roleKey(r)]||r.role)+'</td><td>'+(r.is_active?'활성':'미활성')+'</td><td></td>';t.querySelector('tbody').append(tr);
     const cell=tr.lastChild;
     const rename=document.createElement('button');rename.textContent='이름 변경';rename.onclick=async()=>{if(busy||ticket!==epoch||profile?.role!=='owner')return;const value=prompt('표시할 실제 이름을 입력하세요.',r.name);if(value===null)return;const name=value.trim();if(!name||name.length>50){alert('이름은 1~50자로 입력해주세요.');return;}if(name===r.name)return;busy=true;out.querySelectorAll('button').forEach(b=>b.disabled=true);refreshButton.disabled=true;try{await rpc('rename_member',{p_user_id:r.id,p_name:name});if(profile?.id===r.id){profile.name=name;$('#identity').textContent=name+' · '+roles[profile.role];}if(ticket===epoch){busy=false;await refresh();}}catch(e){if(ticket===epoch){status.textContent='이름 변경 오류: '+e.message;out.querySelectorAll('button').forEach(b=>b.disabled=false);}}finally{busy=false;refreshButton.disabled=false;}};cell.append(rename);
      if(r.role==='owner'||r.id===profile.id){cell.append(document.createTextNode(' 권한 변경 불가'));continue;}
     const controls=document.createElement('div');controls.className='member-role-controls';cell.append(controls);
     const select=document.createElement('select');select.setAttribute('aria-label',r.name+' 권한');
     for(const role of ['deputy_admin','senior_admin','admin','member']){const option=document.createElement('option');option.value=role;option.textContent=roles[role];select.append(option)}
     select.value=r.is_active&&['deputy_admin','senior_admin','admin','member'].includes(roleKey(r))?roleKey(r):'member';controls.append(select);
     function action(label,role,active){const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{if(busy||ticket!==epoch||profile?.role!=='owner')return;const nextRole=typeof role==='function'?role():role;if(active&&r.is_active&&roleKey(r)===nextRole)return;if(!confirm(r.name+' 계정: '+(active?roles[nextRole]+' '+(r.is_active?'권한 변경':'승인 / 활성화'):'비활성화')+' 하시겠습니까?'))return;busy=true;out.querySelectorAll('button,select').forEach(x=>x.disabled=true);refreshButton.disabled=true;try{await rpc('ov47_manage_member',{p_user_id:r.id,p_role:nextRole,p_is_active:active});if(ticket!==epoch)return;busy=false;await refresh();}catch(e){if(ticket===epoch){status.textContent='처리 오류: '+e.message;out.querySelectorAll('button,select').forEach(x=>x.disabled=false);}}finally{busy=false;refreshButton.disabled=false;}};controls.append(b);}
     if(!r.is_active)action('승인 / 활성화',()=>select.value,true);
     else{action('권한 저장',()=>select.value,true);action('비활성화',roleKey(r),false);}
    }
   }
  }catch(e){if(ticket===epoch)status.textContent='조회 오류: '+e.message;}finally{busy=false;refreshButton.disabled=false;}
 }
 refreshButton.onclick=refresh;await refresh();
}


// Owner-only backup UI. The database RPCs enforce access independently.
async function backupPage(ticket){
 if(profile?.role!=='owner')throw Error('최고 관리자만 접근할 수 있습니다.');
 const userId=profile.id,c=$('#content');
 $('#subtitle').textContent='백업 이력 확인 및 데이터 다운로드';
 c.innerHTML=`<div class="backup-grid">
  <div class="panel backup-card"><span>자동 백업 설정</span><strong>매일 오전 9:00</strong><small>한국 시간 · 자동 백업 30일 보관</small></div>
  <div class="panel backup-card"><span>최근 자동 백업</span><strong id="backupAuto">확인 중…</strong></div>
  <div class="panel backup-card"><span>최근 수동 백업</span><strong id="backupManual">확인 중…</strong></div>
 </div><section class="panel backup-panel"><h2>수동 백업</h2>
 <div class="backup-form"><label>메모 (선택)<input id="backupNotes" maxlength="200" placeholder="예: 재고 일괄 수정 전 백업"></label><button class="primary" id="backupCreate">지금 백업하기</button></div>
 <p class="backup-caption">업무 데이터 9개 테이블을 저장합니다. 이미지 원본 파일, 로그인 인증 계정 및 데이터베이스 구조는 포함되지 않습니다. 이 화면은 백업 및 다운로드만 지원합니다.</p>
 </section><section class="panel backup-panel"><div class="backup-head"><h2>백업 이력</h2><button id="backupRefresh">새로고침</button></div>
 <p role="status" id="backupStatus"></p><div id="backupRows"></div></section>`;
 const out=c.querySelector('#backupRows'),status=c.querySelector('#backupStatus'),notes=c.querySelector('#backupNotes'),create=c.querySelector('#backupCreate'),refresh=c.querySelector('#backupRefresh');
 const current=()=>ticket===epoch&&profile?.id===userId&&profile.role==='owner'&&out.isConnected;
 let busy=false;
 const date=v=>{if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(d)};
 const size=v=>{if(v==null||!Number.isFinite(Number(v)))return '—';const n=Number(v);return n>=1048576?(n/1048576).toFixed(2)+' MB':n>=1024?(n/1024).toFixed(1)+' KB':n+' B'};
 const type=v=>['auto','automatic','daily','scheduled'].includes(String(v).toLowerCase())?'자동':String(v).toLowerCase()==='manual'?'수동':String(v??'—');
 const toggle=v=>{busy=v;create.disabled=v;refresh.disabled=v;out.querySelectorAll('button').forEach(b=>b.disabled=v)};
 async function history(message=''){
  if(!current())return;
  status.textContent=message?message+' · 이력 확인 중…':'이력 조회 중…';
  try{
   let rows=await rpc('get_backup_history',{});if(typeof rows==='string')rows=JSON.parse(rows);if(!Array.isArray(rows))throw Error('백업 이력 응답 형식을 확인해 주세요.');
   if(!current())return;
   rows.sort((a,b)=>String(b.created_at??'').localeCompare(String(a.created_at??'')));
   c.querySelector('#backupAuto').textContent=date(rows.find(r=>type(r.backup_type)==='자동')?.created_at).replace(/^—$/,'기록 없음');
   c.querySelector('#backupManual').textContent=date(rows.find(r=>type(r.backup_type)==='수동')?.created_at).replace(/^—$/,'기록 없음');
   status.textContent=(message?message+' · ':'')+'총 '+rows.length+'건';
   out.replaceChildren();
   if(!rows.length){out.textContent='저장된 백업이 없습니다.';return;}
   const t=document.createElement('table');t.className='backup-table';t.innerHTML='<thead><tr><th>백업명 / 메모</th><th>구분</th><th>백업 날짜 (KST)</th><th>크기</th><th>레코드</th><th>만료 날짜 (KST)</th><th>다운로드</th></tr></thead><tbody></tbody>';out.append(t);
   for(const r of rows){
    const tr=document.createElement('tr');tr.innerHTML='<td><strong>'+esc(r.backup_name||'백업')+'</strong>'+(r.notes?'<small class="backup-row-note">'+esc(r.notes)+'</small>':'')+'</td><td>'+esc(type(r.backup_type))+'</td><td>'+esc(date(r.created_at))+'</td><td>'+esc(size(r.backup_size))+'</td><td>'+esc(r.record_count==null?'—':Number(r.record_count).toLocaleString('ko-KR'))+'</td><td>'+esc(r.expires_at?date(r.expires_at):'정해진 기한 없음')+'</td><td></td>';
    const b=document.createElement('button');b.textContent='JSON 저장';b.disabled=busy;b.onclick=async()=>{
     if(busy||!current())return;toggle(true);status.textContent='백업 다운로드 중…';
     try{
      let payload=await rpc('download_backup',{p_backup_id:r.id});if(typeof payload==='string')payload=JSON.parse(payload);if(!payload||typeof payload!=='object')throw Error('백업 데이터가 비어 있습니다.');if(!current())return;
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(String(r.backup_name||'ov-backup').replace(/[^a-zA-Z0-9가-힣_.-]/g,'_').slice(0,120).replace(/\.json$/i,'')||'ov-backup')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='백업 파일 다운로드를 시작했습니다.';
     }catch(e){if(current())status.textContent='다운로드 오류: '+e.message;}finally{if(current())toggle(false);}
    };tr.lastChild.append(b);t.tBodies[0].append(tr);
   }
  }catch(e){if(current()){c.querySelector('#backupAuto').textContent='조회 실패';c.querySelector('#backupManual').textContent='조회 실패';status.textContent=(message?message+' · ':'')+'이력 조회 오류: '+e.message;}}
 }
 refresh.onclick=async()=>{if(busy||!current())return;toggle(true);try{await history()}finally{if(current())toggle(false)}};
 create.onclick=async()=>{if(busy||!current())return;toggle(true);status.textContent='백업 생성 중…';try{await rpc('create_manual_backup',{p_notes:notes.value.trim()||null});if(!current())return;notes.value='';await history('수동 백업 생성 완료')}catch(e){if(current())status.textContent='백업 생성 오류: '+e.message;}finally{if(current())toggle(false)}};
 toggle(true);try{await history()}finally{if(current())toggle(false)}
}

// Refresh only the active data view; never reload the browser or interrupt open dialogs.
let autoBusy=false;
async function tickAutoRefresh(){if(autoBusy||!profile||!autoRefresh||document.hidden||document.querySelector('dialog[open]')||document.querySelector('#content button:disabled:not(#prev):not(#next):not(#notificationPrev):not(#notificationNext):not(#noticePrev):not(#noticeNext):not(#historyPrev):not(#historyNext):not([data-due-prev]):not([data-due-next]):not([data-ov46-disabled-ok])')||document.activeElement?.matches('#content input:not([type=checkbox]), #content select, #content textarea'))return;autoBusy=true;try{await autoRefresh()}catch(e){console.warn('자동 갱신 실패',e)}finally{autoBusy=false}}
setInterval(tickAutoRefresh,10000);
setInterval(()=>{if(ov79RefreshInventory)void ov79RefreshInventory().catch(console.warn);},10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickAutoRefresh()});

async function updateNotificationBadge(){
 const user=profile?.id;if(!user)return;
 const {count,error}=await db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user).eq('is_read',false);
 if(error||profile?.id!==user)return;
 const b=document.querySelector('[data-notification-nav]');if(b)b.textContent=count?'알림 ('+count+')':'알림';
}
async function notificationPage(ticket){
 const c=$('#content'),user=profile.id;
 const active=()=>ticket===epoch&&profile?.id===user;
 const labels={rental_created:'대여 신청',rental_checkout:'대여 처리',rental_returned:'반납',rental_bulk_returned:'일괄 반납',rental_cancelled:'대여 취소',rental_extended:'기한 연장',rental_item_due_date_changed:'반납 기한 변경',rental_mode_converted:'대여 방식 변경',rental_restored:'대여 복구',rental_borrower_changed:'대여자 변경'};
 const date=t=>t?new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'';
 c.innerHTML=`
 <div class="ov-alarm">
  <div class="ov-alarm-top"><span>재고 공지와 대여 활동을 확인하세요.</span><button type="button" id="notificationReload" class="ov-alarm-btn">새로고침</button></div>
  <section class="panel ov-alarm-panel">
   <div class="ov-alarm-head"><h2>재고 변경 공지</h2><span>최신 공지</span></div>
   <p class="ov-alarm-status" id="noticeStatus" role="status">불러오는 중…</p>
   <div id="noticeLatest"></div>
   <div id="noticeArchive" hidden>
    <h3>이전 재고 변경 이력</h3><div id="noticeOlder"></div>
    <div class="ov-alarm-pages" id="noticePages"><button id="noticePrev" type="button">이전</button><span id="noticePage"></span><button id="noticeNext" type="button">다음</button></div>
   </div>
  </section>
  <section class="panel ov-alarm-panel">
   <div class="ov-alarm-head"><h2 id="rentalHistoryTitle">${profile.role==='owner'?'팀 전체 샘플 대여 히스토리':'내 샘플 대여 히스토리'}</h2><span>최신순</span></div>
   <p class="ov-alarm-status" id="historyStatus" role="status">불러오는 중…</p>
   <div id="historyRows"></div><div class="ov-alarm-pages" id="historyPages"><button id="historyPrev" type="button">이전</button><span id="historyPage"></span><button id="historyNext" type="button">다음</button></div>
  </section>
  <section class="panel ov-alarm-panel">
   <div class="ov-alarm-head"><h2>내 알림</h2><button id="notificationRead" type="button" class="ov-alarm-btn">전체 읽음 처리</button></div>
   <label class="ov-alarm-check"><input type="checkbox" id="notificationUnread">읽지 않은 알림만</label>
   <p class="ov-alarm-status" id="notificationStatus" role="status">불러오는 중…</p>
   <div id="notificationRows"></div><div class="ov-alarm-pages" id="notificationPages"><button id="notificationPrev" type="button">이전</button><span id="notificationPage"></span><button id="notificationNext" type="button">다음</button></div>
  </section>
 </div>`;
 const el=id=>c.querySelector('#'+id), empty=t=>'<div class="ov-alarm-empty">'+esc(t)+'</div>';
 const cache=new Map();function render(id,html){if(cache.get(id)!==html){el(id).innerHTML=html;cache.set(id,html)}}
 const state={notice:0,history:0,notification:0}, seq={notice:0,history:0,notification:0};
 let reading=false,refreshing=false;
 const status=(id,t)=>{el(id).textContent=t;el(id).hidden=!t};
 function pager(key,more,count){
  el(key+'Prev').disabled=state[key]===0;el(key+'Next').disabled=!more;
  el(key+'Page').textContent=count==null?(state[key]+1)+' 페이지':(state[key]+1)+' / '+Math.max(1,Math.ceil(count/30));
  el(key+'Pages').hidden=state[key]===0&&!more;
 }
 function noticeCard(n,pinned){
  const changed=Number(n.inserted||0)+Number(n.updated||0);
  return `<article class="ov-notice-card ${pinned?'is-pinned':''}">
    <div class="ov-notice-info"><div class="ov-notice-meta">${pinned?'<span class="ov-notice-pin">고정 공지</span>':''}<time>${esc(date(n.created_at))}</time></div>
    <strong>샘플 재고 일괄 업데이트 완료</strong><div class="ov-notice-by">${esc(n.actor_name||'이름 미등록')} · ${esc(roles[n.actor_role]||'관리자')}</div></div>
    <div class="ov-notice-count"><div><span>신규 등록</span><b>${esc(n.inserted||0)}</b></div><div><span>변경</span><b>${esc(n.updated||0)}</b></div><div><span>총 반영</span><b>${esc(changed)}</b></div></div>
  </article>`;
 }
 async function notices(){
  const n=++seq.notice;
  try{
   const data=await rpc('ov_get_sample_inventory_notices',{p_offset:state.notice*20,p_limit:20});
   if(!active()||n!==seq.notice)return;
   const owner=data.owner===true;el('noticeArchive').hidden=!owner;
   render('noticeLatest',data.latest?noticeCard(data.latest,true):empty('아직 재고 일괄 변경 공지가 없습니다.'));
   if(!owner){render('noticeOlder','');state.notice=0;return status('noticeStatus','')}
   if(state.notice>0&&!data.older.length){state.notice=0;return notices()}
   render('noticeOlder',data.older.length?data.older.map(r=>noticeCard(r,false)).join(''):empty('이전 재고 변경 내역이 없습니다.'));
   pager('notice',data.has_more);status('noticeStatus','');
  }catch(e){if(active()&&n===seq.notice){el('noticeArchive').hidden=true;render('noticeOlder','');render('noticeLatest','');status('noticeStatus','재고 공지 조회 오류: '+e.message)}}
 }
 function historyTable(rows,owner){
  if(!rows.length)return empty('표시할 샘플 대여 이력이 없습니다.');
  return '<div class="ov-alarm-table"><table><thead><tr><th>발생 일시</th><th>활동</th><th>대여자</th>'+(owner?'<th>처리자</th>':'')+'<th>상품</th></tr></thead><tbody>'+rows.map(r=>{
   const returned=r.action==='rental_returned'||r.action==='rental_bulk_returned';
   const details=r.borrower_change?(r.borrower_change.before||'이름 미등록')+' → '+(r.borrower_change.after||'이름 미등록'):r.is_open_ended===true?'기한 미정':r.due_date?'반납 예정일 '+r.due_date:'';
   const items=(r.items||[]).map(i=>'<div class="ov-alarm-product"><strong>'+esc(i.style_code||i.name||'상품')+'</strong>'+(i.style_code&&i.name?'<span>'+esc(i.name)+'</span>':'')+'<small>'+esc([i.color,i.size,i.quantity!=null?(returned?'반납 ':'대여 ')+i.quantity+'개':''].filter(Boolean).join(' · '))+'</small></div>').join('');
   return '<tr><td class="ov-alarm-date">'+esc(date(r.created_at))+'</td><td><span class="ov-activity '+(returned?'is-return':'')+'">'+esc(labels[r.action]||'대여 활동')+'</span>'+(details?'<small class="ov-alarm-detail">'+esc(details)+'</small>':'')+'</td><td><div class="ov-history-borrower">'+esc(r.borrower_name)+(owner&&r.rental_id&&r.borrower_id?'<button type="button" class="ov-history-borrower-edit" data-rental-id="'+esc(r.rental_id)+'" data-borrower-id="'+esc(r.borrower_id)+'" data-borrower-name="'+esc(r.borrower_name)+'" aria-label="'+esc(r.borrower_name)+' 대여자 변경">변경</button>':'')+'</div></td>'+(owner?'<td>'+esc(r.actor_name)+'</td>':'')+'<td>'+items+'</td></tr>';
  }).join('')+'</tbody></table></div>';
 }
 async function history(){
  const n=++seq.history;
  try{
   const data=await rpc('ov_get_sample_rental_history',{p_offset:state.history*30,p_limit:30});
   if(!active()||n!==seq.history)return;
   el('rentalHistoryTitle').textContent=data.owner?'팀 전체 샘플 대여 히스토리':'내 샘플 대여 히스토리';
   if(state.history>0&&!data.rows.length){state.history=0;return history()}
   render('historyRows',historyTable(data.rows,data.owner===true));pager('history',data.has_more);status('historyStatus','');
  }catch(e){if(active()&&n===seq.history){render('historyRows','');status('historyStatus','대여 이력 조회 오류: '+e.message);el('historyPages').hidden=true}}
 }
 async function personal(){
  if(reading)return;const n=++seq.notification;
  try{
   let q=db.from('notifications').select('id,title,message,is_read,created_at',{count:'exact'}).eq('user_id',user);
   if(el('notificationUnread').checked)q=q.eq('is_read',false);
   const {data,error,count}=await q.order('created_at',{ascending:false}).order('id').range(state.notification*30,state.notification*30+29);
   if(!active()||n!==seq.notification)return;if(error)throw Error(error.message);
   if(state.notification>0&&!data.length){state.notification=0;return personal()}
   render('notificationRows',data.length?'<div class="ov-alarm-table"><table><thead><tr><th>상태</th><th>제목</th><th>내용</th><th>발생 일시</th></tr></thead><tbody>'+data.map(r=>'<tr><td><span class="ov-activity '+(r.is_read?'is-read':'')+'">'+(r.is_read?'읽음':'새 알림')+'</span></td><td><strong>'+esc(r.title)+'</strong></td><td>'+esc(r.message)+'</td><td class="ov-alarm-date">'+esc(date(r.created_at))+'</td></tr>').join('')+'</tbody></table></div>':empty('표시할 알림이 없습니다.'));
   pager('notification',(state.notification+1)*30<count,count);status('notificationStatus','');await updateNotificationBadge();
  }catch(e){if(active()&&n===seq.notification)status('notificationStatus','알림 조회 오류: '+e.message)}
 }
 async function refresh(){if(!active()||refreshing)return;refreshing=true;try{await Promise.all([notices(),history(),personal()])}finally{refreshing=false}}
 for(const [key,fetcher] of [['notice',notices],['history',history],['notification',personal]]){
  el(key+'Prev').onclick=()=>{if(state[key]>0){state[key]--;fetcher()}};
  el(key+'Next').onclick=()=>{state[key]++;fetcher()};
  el(key+'Pages').hidden=true;
 }
 el('historyRows').onclick=e=>{
  const b=e.target.closest('.ov-history-borrower-edit');
  if(!b||!active()||profile?.role!=='owner')return;
  void ovOpenBorrowerEditor({rentalId:b.dataset.rentalId,borrowerId:b.dataset.borrowerId,borrowerName:b.dataset.borrowerName,ticket,onSaved:async result=>{state.history=0;await history()}});
 };
 el('notificationReload').onclick=refresh;
 el('notificationUnread').onchange=()=>{state.notification=0;personal()};
 el('notificationRead').onclick=async()=>{
  if(reading||!active())return;reading=true;el('notificationRead').disabled=true;++seq.notification;
  try{await rpc('mark_all_notifications_read')}catch(e){if(active())status('notificationStatus','읽음 처리 오류: '+e.message);return}
  finally{reading=false;if(active())el('notificationRead').disabled=false}
  if(active()){state.notification=0;await personal()}
 };
 await refresh();if(active())autoRefresh=refresh;
}
setInterval(()=>{if(profile&&!document.hidden)updateNotificationBadge().catch(console.warn)},10000);

async function rentalTrashPage(ticket){
 if(profile?.role!=='owner')return;
 const c=$('#content');c.innerHTML=`<div class="panel ov-trash"><h2>대여 · 일정 휴지통</h2><p>최고 관리자 전용 · 복구 시 재고를 다시 확인합니다. 영구 삭제는 되돌릴 수 없습니다.</p><div class="toolbar trash-tools"><button id="trashReload">새로고침</button><label><input type="checkbox" id="trashAll">전체 선택</label><button id="trashRestore" class="primary">선택 복구</button><button id="trashPurge" class="danger">선택 영구 삭제</button><button id="trashEmpty" class="danger">휴지통 비우기</button></div><p id="trashCount"></p><p id="trashStatus" role="status" aria-live="polite"></p><div id="trashRows"></div></div>`;
 const q=x=>c.querySelector(x),out=q('#trashRows'),status=q('#trashStatus'),all=q('#trashAll');let busy=false,rows=[],selected=new Set();
 const key=r=>r.type+':'+r.id;
 function controls(){all.checked=rows.length>0&&selected.size===rows.length;all.indeterminate=selected.size>0&&selected.size<rows.length;all.disabled=busy||!rows.length;q('#trashReload').disabled=busy;q('#trashRestore').disabled=q('#trashPurge').disabled=busy||!selected.size;q('#trashEmpty').disabled=busy||!rows.length;q('#trashCount').textContent=`전체 ${rows.length}건 · 선택 ${selected.size}건`;out.querySelectorAll('input,button').forEach(b=>b.disabled=busy)}
 function render(){out.replaceChildren();for(const r of rows){const box=document.createElement('div');box.className='trash-row trash-entry';const pick=document.createElement('input');pick.type='checkbox';pick.checked=selected.has(key(r));pick.setAttribute('aria-label',(r.purpose||r.title||'항목')+' 선택');pick.onchange=()=>{if(pick.checked)selected.add(key(r));else selected.delete(key(r));controls()};const info=document.createElement('div');info.className='trash-info';info.innerHTML=`<span class="trash-tag">${r.type==='rental'?'대여':'일정'}</span> <strong>${esc(r.purpose||r.title||'제목 없음')}</strong><p>${r.type==='rental'?esc(r.borrower_name||'이름 확인 불가')+' · '+esc(statusNames[ovLoanState(r)]||r.status):esc(eventNames[r.event_type]||r.event_type)} · ${esc(r.start_date)} ~ ${esc(r.due_date||r.end_date)}</p><p>삭제자: ${esc(r.deleted_by_name||'확인 불가')} · 삭제일: ${esc(new Date(r.deleted_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))}</p>`;const actions=document.createElement('div');actions.className='toolbar';for(const [label,action] of [['복구','restore'],['영구 삭제','purge']]){const b=document.createElement('button');b.textContent=label;if(action==='purge')b.className='danger';b.onclick=()=>act(action,[r]);actions.append(b)}box.append(pick,info,actions);out.append(box)}if(!rows.length)out.textContent='삭제된 대여 및 일정이 없습니다.';controls()}
 async function refresh(){if(busy||ticket!==epoch)return;busy=true;controls();try{const data=await rpc('get_owner_trash');if(ticket!==epoch)return;rows=[...(data.rentals||[]).map(r=>({...r,type:'rental'})),...(data.calendar_events||[]).map(r=>({...r,type:'calendar_event'}))].sort((a,b)=>String(b.deleted_at).localeCompare(String(a.deleted_at)));selected=new Set([...selected].filter(k=>rows.some(r=>key(r)===k)));render()}catch(e){if(ticket===epoch)status.textContent='조회 오류: '+e.message}finally{busy=false;if(ticket===epoch)controls()}}
 async function act(action,items){if(busy||ticket!==epoch||profile?.role!=='owner'||!items.length)return;const label=action==='restore'?'복구':action==='empty'?'휴지통 비우기':'영구 삭제';if(!confirm(`${items.length}건 ${label}을 진행할까요?`))return;if(action!=='restore'&&prompt('복구할 수 없습니다. 계속하려면 영구삭제 를 입력하세요.')!=='영구삭제')return;busy=true;controls();let result;try{result=action==='empty'?await rpc('empty_owner_trash',{p_confirm:true}):await rpc('manage_trash_bulk',{p_items:items.map(r=>({type:r.type,id:r.id})),p_action:action});if(ticket!==epoch)return;status.textContent=`${label}: 성공 ${result.success}건 / 실패 ${result.failed}건`+(result.errors||[]).map(e=>'\n'+(items.find(r=>r.id===e.id&&r.type===e.type)?.purpose||items.find(r=>r.id===e.id&&r.type===e.type)?.title||e.id||'항목')+': '+e.message).join('');selected.clear()}catch(e){if(ticket===epoch)status.textContent=label+' 오류: '+e.message}finally{busy=false;if(ticket===epoch){controls();await refresh();updateNotificationBadge().catch(console.warn)}}}
 all.onchange=()=>{selected=new Set(all.checked?rows.map(key):[]);render()};q('#trashReload').onclick=()=>{status.textContent='';refresh()};q('#trashRestore').onclick=()=>act('restore',rows.filter(r=>selected.has(key(r))));q('#trashPurge').onclick=()=>act('purge',rows.filter(r=>selected.has(key(r))));q('#trashEmpty').onclick=()=>act('empty',rows);await refresh();
}

async function open34(ticket){
 const root=$('#open34');if(!root)return;
 try{
  const rows=await rpc('ov42_open_items');if(ticket!==epoch||!root.isConnected)return;
  const groups=new Map();for(const r of rows){const key=r.style_code||r.name;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
  root.replaceChildren();if(!groups.size){root.textContent='기한 미정 상품 없음';return}
  for(const [key,items] of groups){const b=document.createElement('button');b.type='button';b.className='ov-open-detail-link';b.textContent=key;b.title=key+' · '+items.length+'개 대여 항목';b.onclick=()=>ovShowRentalDetail({title:key,state:'open',items:items.map(ovDetailItem),kind:'open',onChanged:async()=>{if(autoRefresh)await autoRefresh();else await open34(ticket)},ticket});root.append(b)}
 }catch(e){if(ticket===epoch)root.textContent='조회 오류: '+e.message}
}

// V37: workbook management. XLSX is read/written locally; no third-party upload service.
const bulkManager=()=>profile?.is_active===true&&['owner','senior_admin'].includes(profile.role);
const bulkColumns=[...fields,['quantity','총 보유 수량']];
const bulkAliases={
 name:['상품명','제품명','품명','name'],season:['시즌','season'],
 style_code:['상품코드','품번','스타일코드','제품코드','style_code'],sku:['sku'],
 barcode:['바코드','barcode'],color:['색상','컬러','color'],color_code:['색상코드','컬러코드','color_code'],
 size:['사이즈','size'],category:['상품 카테고리','카테고리','category'],
 release_date:['발매일자','발매일','release_date'],location:['보관 위치','보관장소','location'],notes:['비고','메모','notes'],
 quantity:['총 보유 수량','보유 수량','재고 수량','수량','quantity']
};
const xEnc=new TextEncoder(), xDec=new TextDecoder('utf-8',{fatal:true});
const xXml=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const xCrcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function xCRC(a){let c=0xffffffff;for(const v of a)c=xCrcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function xJoin(arr){const out=new Uint8Array(arr.reduce((s,a)=>s+a.length,0));let n=0;for(const a of arr){out.set(a,n);n+=a.length}return out;}
function xZipStore(files){
 const local=[],central=[];let offset=0;
 for(const [name,source] of Object.entries(files)){
  const n=xEnc.encode(name),data=xEnc.encode(source),crc=xCRC(data),lh=new Uint8Array(30),ch=new Uint8Array(46),l=new DataView(lh.buffer),c=new DataView(ch.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,0x21,true);l.setUint32(14,crc,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,n.length,true);
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,n.length,true);c.setUint32(42,offset,true);
  local.push(lh,n,data);central.push(ch,n);offset+=lh.length+n.length+data.length;
 }
 const cd=xJoin(central),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,Object.keys(files).length,true);e.setUint16(10,Object.keys(files).length,true);e.setUint32(12,cd.length,true);e.setUint32(16,offset,true);
 return xJoin([...local,cd,end]);
}
function xLetter(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
function xWorkbook(rows,sheetName='샘플 재고',options={}){
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const cells=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  if(v==null||v==='')return '';const r=xLetter(j)+(i+1);
  return typeof v==='number'&&Number.isFinite(v)?'<c r="'+r+'"><v>'+v+'</v></c>':'<c r="'+r+'" t="inlineStr"><is><t xml:space="preserve">'+xXml(v)+'</t></is></c>';
 }).join('')+'</row>').join('');
 const maxCols=Math.max(2,rows.reduce((n,r)=>Math.max(n,r.length),0));
 const widths=Array.isArray(options.columnWidths)?options.columnWidths:null;
 const cols=widths?widths.slice(0,maxCols).map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.max(8,Math.min(80,Number(w)||19))+'" customWidth="1"/>').join(''):'<col min="1" max="1" width="45" customWidth="1"/><col min="2" max="'+maxCols+'" width="19" customWidth="1"/>';
 const view=options.freezeHeader?'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>':'';
 const filter=options.filter&&rows.length?'<autoFilter ref="A1:'+xLetter(maxCols-1)+rows.length+'"/>':'';
 return xZipStore({
 '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':xml+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':xml+'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="'+xXml(sheetName)+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':xml+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':xml+'<worksheet xmlns="'+main+'">'+view+'<cols>'+cols+'</cols><sheetData>'+cells+'</sheetData>'+filter+'</worksheet>'
 });
}
async function xZipRead(buffer){
 const bytes=new Uint8Array(buffer),v=new DataView(buffer);const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);let end=-1;
 if(bytes.length<22)throw Error('올바른 XLSX 파일이 아닙니다.');
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break;}}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('지원하지 않는 XLSX 압축 형식입니다.');
 let pos=u32(end+16),entries=u16(end+10),cdSize=u32(end+12);if(entries>2000||pos+cdSize>end)throw Error('XLSX 파일 구조를 확인해주세요.');
 const map=new Map();
 for(let i=0;i<entries;i++){
  if(pos+46>end||u32(pos)!==0x02014b50)throw Error('손상된 XLSX 파일입니다.');
  const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),packed=u32(pos+20),size=u32(pos+24),nl=u16(pos+28),xl=u16(pos+30),cl=u16(pos+32),offset=u32(pos+42);
  if(pos+46+nl+xl+cl>end)throw Error('손상된 XLSX 파일입니다.');
  const name=xDec.decode(bytes.subarray(pos+46,pos+46+nl));if(map.has(name))throw Error('중복 XLSX 파일 항목입니다.');map.set(name,{flags,method,crc,packed,size,offset});pos+=46+nl+xl+cl;
 }
 let total=0;
 return {has:name=>map.has(name),read:async name=>{
  const m=map.get(name);if(!m)throw Error('엑셀 내부 파일을 찾을 수 없습니다: '+name);
  if(m.flags&1||![0,8].includes(m.method)||m.size>16000000||total+m.size>32000000)throw Error('암호화되었거나 너무 큰 XLSX 파일입니다.');
  const o=m.offset;if(o+30>bytes.length||u32(o)!==0x04034b50)throw Error('손상된 XLSX 파일입니다.');
  const p=o+30+u16(o+26)+u16(o+28);if(p+m.packed>bytes.length)throw Error('손상된 XLSX 파일입니다.');
  const packed=bytes.subarray(p,p+m.packed);let raw;
  if(m.method===0){raw=packed}else{
   if(typeof DecompressionStream!=='function')throw Error('이 브라우저는 XLSX 읽기를 지원하지 않습니다. CSV UTF-8로 저장해 주세요.');
   let stream;try{stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('이 브라우저에서는 XLSX 대신 CSV UTF-8을 사용해주세요.')}
   const reader=stream.getReader(),chunks=[];let count=0;for(;;){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>m.size||count>16000000){await reader.cancel();throw Error('XLSX 압축 해제 크기가 너무 큽니다.')}chunks.push(value)}raw=xJoin(chunks);
  }
  if(raw.length!==m.size||xCRC(raw)!==m.crc)throw Error('XLSX 파일 무결성 오류입니다.');
  total+=raw.length;return xDec.decode(raw);
 }};
}
function xParseXml(source){if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('지원하지 않는 XLSX XML 형식입니다.');const doc=new DOMParser().parseFromString(source,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('엑셀 XML 데이터에 오류가 있습니다.');return doc;}
const xElements=(node,tag)=>Array.from(node.getElementsByTagNameNS('*',tag));
const xText=(node,tag)=>xElements(node,tag)[0]?.textContent??'';
async function xReadWorkbook(buffer){
 const z=await xZipRead(buffer),wb=xParseXml(await z.read('xl/workbook.xml')),rels=xParseXml(await z.read('xl/_rels/workbook.xml.rels'));
 const first=xElements(wb,'sheet')[0];if(!first)throw Error('엑셀에 시트가 없습니다.');
 const rid=first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||first.getAttribute('r:id');
 const link=xElements(rels,'Relationship').find(r=>r.getAttribute('Id')===rid);if(!link||link.getAttribute('TargetMode')==='External')throw Error('첫 번째 시트를 읽을 수 없습니다.');
 const target=link.getAttribute('Target');if(!target||target.includes('..')||target.includes('\\')||target.includes(':'))throw Error('지원하지 않는 엑셀 시트 경로입니다.');
 const path=target.startsWith('/')?target.slice(1):'xl/'+target;
 const doc=xParseXml(await z.read(path)),strings=z.has('xl/sharedStrings.xml')?xElements(xParseXml(await z.read('xl/sharedStrings.xml')),'si').map(si=>xElements(si,'t').map(x=>x.textContent).join('')):[];
 const date1904=['1','true'].includes(xElements(wb,'workbookPr')[0]?.getAttribute('date1904'));
 const rows=[];
 for(const row of xElements(doc,'row')){
  const out=[];let next=0;
  for(const cell of xElements(row,'c')){
   const ref=cell.getAttribute('r')||'',prefix=/^[A-Z]+/i.exec(ref)?.[0],column=prefix?[...prefix.toUpperCase()].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1:next;next=column+1;
   const t=cell.getAttribute('t'),value=xText(cell,'v'),formula=xElements(cell,'f').length>0;
   if(formula)throw Error('수식이 포함된 셀이 있습니다. 엑셀에서 값으로 붙여넣기 후 다시 업로드해주세요.');
   if(t==='e')throw Error('엑셀에 오류 값이 포함되어 있습니다.');
   let actual=t==='inlineStr'?xElements(cell,'t').map(n=>n.textContent).join(''):t==='s'?strings[Number(value)]:value;
   if(t==='s'&&(actual===undefined||value===''))throw Error('손상된 엑셀 공유 문자열입니다.');
   if(actual===''||actual==null)continue;if(column>=64)throw Error('64열을 초과하는 엑셀은 지원하지 않습니다. 다운로드한 양식을 사용해주세요.');
   // Preserve raw numeric text, including barcodes stored as text.
   out[column]={text:String(actual),numeric:(t==null||t==='n')};
  }
  if(out.some(c=>c?.text.trim()))rows.push({cells:out,line:Number(row.getAttribute('r'))||rows.length+1});
  if(rows.length>2001)throw Error('한 번에 2,000개 상품까지 업로드할 수 있습니다.');
 }
 return {rows,date1904};
}
function xReadCsv(buffer){
 let txt;try{txt=xDec.decode(new Uint8Array(buffer))}catch{txt=new TextDecoder('euc-kr',{fatal:true}).decode(new Uint8Array(buffer))}
 txt=txt.replace(/^\ufeff/,'');const rows=[];let row=[],val='',quoted=false,closed=false,line=1,start=1;
 function cell(){row.push({text:val,numeric:false});val='';closed=false;}
 function end(){cell();if(row.some(c=>c.text.trim()))rows.push({cells:row,line:start});row=[];line++;start=line;if(rows.length>2001)throw Error('한 번에 2,000개 상품까지 업로드할 수 있습니다.')}
 for(let i=0;i<txt.length;i++){const c=txt[i];if(quoted){if(c==='"'){if(txt[i+1]==='"'){val+='"';i++}else{quoted=false;closed=true}}else{val+=c;if(c==='\n')line++}continue}
  if(c===',' ){cell();if(row.length>64)throw Error('CSV 열 수가 너무 많습니다.');continue}
  if(c==='\r'||c==='\n'){if(c==='\r'&&txt[i+1]==='\n')i++;end();continue}
  if(closed)throw Error('CSV 따옴표 형식을 확인해주세요.');
  if(c==='"'){if(val!=='')throw Error('CSV 따옴표 형식을 확인해주세요.');quoted=true}else val+=c;
 }
 if(quoted)throw Error('CSV 따옴표가 닫히지 않았습니다.');if(row.length||val||closed)end();return {rows,date1904:false};
}
const xHeader=s=>String(s??'').toLowerCase().replace(/[\s_\-]/g,'');
function xDate(cell,date1904){const s=cell.text.trim();if(!s)return '';let d;
 if(cell.numeric&&/^\d+(?:\.0+)?$/.test(s)){const n=Number(s);if(n<0||(!date1904&&n===60))throw Error('유효하지 않은 엑셀 날짜입니다.');d=new Date(Date.UTC(date1904?1904:1899,date1904?0:11,date1904?1:31)+(date1904?n:n>60?n-1:n)*86400000)}
 else{const m=/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})\.?$/.exec(s);if(!m)throw Error('발매일자는 YYYY-MM-DD 형식으로 입력해주세요.');d=new Date(Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])));if(d.getUTCFullYear()!==Number(m[1])||d.getUTCMonth()+1!==Number(m[2])||d.getUTCDate()!==Number(m[3]))throw Error('유효하지 않은 발매일자입니다.')}
 if(!Number.isFinite(d.getTime())||d.getUTCFullYear()<1900||d.getUTCFullYear()>9999)throw Error('발매일자의 범위를 확인해주세요.');return d.toISOString().slice(0,10);
}
async function parseInventoryWorkbook(file){
 if(!file||file.size>12*1024*1024)throw Error('12MB 이하의 XLSX 또는 CSV 파일을 선택해주세요.');
 const buffer=await file.arrayBuffer(),parsed=/\.xlsx$/i.test(file.name)?await xReadWorkbook(buffer):/\.csv$/i.test(file.name)?xReadCsv(buffer):null;
 if(!parsed)throw Error('XLSX 또는 CSV 파일을 선택해주세요.');
 const [header,...data]=parsed.rows;if(!header||!data.length)throw Error('엑셀에 상품 데이터가 없습니다.');
 const map=new Map(),aliases=new Map(Object.entries(bulkAliases).flatMap(([k,vs])=>vs.map(v=>[xHeader(v),k])));
 header.cells.forEach((v,i)=>{const k=aliases.get(xHeader(v?.text));if(k){if(map.has(k))throw Error('중복 열 제목: '+v.text);map.set(k,i)}});
 for(const key of ['name','color','size','quantity'])if(!map.has(key))throw Error('필수 열이 없습니다: '+bulkColumns.find(c=>c[0]===key)[1]+' (재고 엑셀 양식을 사용해주세요.)');
 const sourceLines=[];
 const rows=data.map(({cells,line})=>{
  const obj={};sourceLines.push(line);
  for(const [k,i] of map){const cell=cells[i]||{text:'',numeric:false};let s=cell.text.trim();
   if(k==='quantity'){if(!/^\d+$/.test(s)||Number(s)>1000000)throw Error(line+'행: 총 보유 수량을 0~1,000,000 정수로 입력해주세요.');obj[k]=Number(s);}
   else if(k==='release_date'&&s){try{obj[k]=xDate(cell,parsed.date1904)}catch(e){throw Error(line+'행: '+e.message)}}
   else {if(['barcode','sku','style_code'].includes(k)&&cell.numeric&&(!/^\d+$/.test(s)||s.length>15))throw Error(line+'행: 상품코드/SKU/바코드를 엑셀 텍스트 서식으로 입력해주세요.');if(s.length>(k==='notes'?5000:500))throw Error(line+'행: '+k+' 값이 너무 깁니다.');obj[k]=s;}
  }
  if(!obj.name)throw Error(line+'행: 상품명이 비어 있습니다.');return obj;
 });
 if(xEnc.encode(JSON.stringify(rows)).length>4000000)throw Error('업로드 데이터가 너무 큽니다. 여러 파일로 나누어 주세요.');
 return {rows,sourceLines};
}
function downloadWorkbook(bytes,name){const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
async function openBulkInventory(refresh,ticket){
 if(!bulkManager()||ticket!==epoch||document.querySelector('#bulkInventory'))return;
 const d=document.createElement('dialog');d.id='bulkInventory';d.className='bulk-inventory';d.setAttribute('aria-labelledby','bulkInventoryTitle');
 d.innerHTML=`<div class="editor-header"><div><h2 id="bulkInventoryTitle">엑셀 재고 관리</h2><p>샘플 재고 · 기존 상품 및 대여 이력 유지</p></div><button type="button" class="editor-x" data-close aria-label="닫기">×</button></div>
 <div class="bulk-body"><section class="bulk-block"><h3>재고 엑셀 다운로드</h3><p>현재 전체 상품을 수정용 양식으로 다운로드할 수 있습니다. 보유 수량 0인 상품도 포함됩니다.</p><div class="toolbar"><button class="editor-secondary" data-export>전체 재고 다운로드 (.xlsx)</button><button class="editor-secondary" data-template>빈 양식 다운로드</button></div></section>
 <section class="bulk-block"><h3>수정 파일 업로드</h3><p>첫 번째 시트의 상품명·색상·사이즈로 기존 상품을 찾습니다. 파일에 없는 상품, 기존 이미지, 대여 이력은 유지됩니다. 선택 항목의 빈칸은 기존 값을 유지합니다. 신규 상품은 미리보기에서 확인할 수 있습니다.</p><input type="file" id="bulkFile" accept=".xlsx,.csv" hidden><div class="toolbar"><button class="editor-secondary" data-pick>엑셀 파일 선택</button><span id="bulkFilename">선택된 파일 없음</span><button class="editor-secondary" data-preview disabled>다시 미리보기</button></div><p class="bulk-help">XLSX 또는 CSV · 최대 2,000행 · 진행 중인 대여/예약이 있는 상품의 수량 감소 불가</p></section>
 <section class="bulk-block" id="bulkResults" hidden><h3>적용 전 확인</h3><div id="bulkSummary" class="bulk-summary"></div><div class="toolbar"><label><input type="checkbox" id="bulkChangesOnly" checked> 변경·오류만 보기</label></div><div id="bulkRows" class="bulk-rows"></div></section></div>
 <div class="editor-footer"><p id="bulkStatus" role="status" aria-live="polite"></p><div class="editor-actions"><button type="button" class="editor-secondary" data-close>닫기</button><button type="button" class="primary" data-apply disabled>재고 적용</button></div></div>`;
 document.body.append(d);d.showModal();
 const $d=s=>d.querySelector(s),status=$d('#bulkStatus'),apply=$d('[data-apply]'),preview=$d('[data-preview]'),fileInput=$d('#bulkFile'),results=$d('#bulkResults');
 let busy=false,rows=null,sourceLines=[],plan=null;
 const current=()=>d.isConnected&&ticket===epoch&&bulkManager();
 function controls(){for(const b of d.querySelectorAll('button'))b.disabled=busy;fileInput.disabled=busy;preview.disabled=busy||!rows;apply.disabled=busy||!plan||plan.errors>0||(!plan.inserted&&!plan.updated);}
 const setBusy=v=>{busy=v;controls()};const close=()=>{if(!busy)d.remove()};d.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);d.oncancel=e=>{e.preventDefault();close()};
 function render(){if(!plan)return;results.hidden=false;$d('#bulkSummary').innerHTML=[['신규',plan.inserted],['변경',plan.updated],['유지',plan.unchanged],['오류',plan.errors]].map(([label,n])=>`<div><span>${label}</span><strong>${esc(n)}</strong></div>`).join('');
 const labels=Object.fromEntries(bulkColumns),state={insert:'신규',update:'변경',unchanged:'유지',error:'오류'},visible=plan.rows.filter(r=>!$d('#bulkChangesOnly').checked||r.status!=='unchanged');
 $d('#bulkRows').innerHTML=visible.length?'<table><thead><tr><th>엑셀 행</th><th>상품명 / 옵션</th><th>상태</th><th>보유 수량</th><th>변경 내용 / 오류</th></tr></thead><tbody>'+visible.map(r=>{
 const before=r.before||{},after=r.after||{},changes=bulkColumns.filter(([k])=>k!=='quantity'&&String(before[k]??'')!==String(after[k]??'')).map(([k])=>esc(labels[k])+': '+esc(before[k]??'—')+' → '+esc(after[k]??'—')).join('<br>');
 return '<tr><td>'+esc(sourceLines[r.row-1]??r.row)+'</td><td><strong>'+esc(r.name)+'</strong><br>'+esc(r.color||'—')+' / '+esc(r.size||'—')+'</td><td><span class="bulk-tag bulk-'+esc(r.status)+'">'+esc(state[r.status])+'</span></td><td>'+esc(before.quantity??'—')+' → '+esc(after.quantity??'—')+'</td><td>'+ (r.error?esc(r.error):changes||'—')+'</td></tr>';
 }).join('')+'</tbody></table>':'변경되거나 오류가 있는 상품이 없습니다.';controls();}
 $d('#bulkChangesOnly').onchange=render;
 async function getPreview(){if(!rows||!current())return;plan=null;results.hidden=true;setBusy(true);status.textContent='변경 내역 미리보기 중…';try{const data=await rpc('ov_bulk_sample_inventory',{p_rows:rows,p_apply:false,p_expected:null});if(!current())return;if(!data||!Array.isArray(data.rows)||typeof data.token!=='string')throw Error('미리보기 응답을 확인할 수 없습니다.');plan=data;render();status.textContent=data.errors?'오류 행을 수정해서 다시 업로드해주세요. 실제 재고는 변경되지 않았습니다.':'미리보기 완료. 적용 버튼을 누르기 전에는 재고가 변경되지 않습니다.';}catch(e){if(current())status.textContent='미리보기 오류: '+e.message;}finally{if(current())setBusy(false)}}
 $d('[data-pick]').onclick=()=>fileInput.click();
 fileInput.onchange=async()=>{const file=fileInput.files[0];fileInput.value='';if(!file||busy)return;rows=null;plan=null;sourceLines=[];results.hidden=true;$d('#bulkFilename').textContent=file.name;setBusy(true);status.textContent='파일 읽는 중…';try{const read=await parseInventoryWorkbook(file);if(!current())return;rows=read.rows;sourceLines=read.sourceLines;await getPreview()}catch(e){if(current())status.textContent='파일 오류: '+e.message}finally{if(current())setBusy(false)}};
 preview.onclick=()=>{if(!busy)getPreview()};
 $d('[data-template]').onclick=()=>{if(!current())return;downloadWorkbook(xWorkbook([bulkColumns.map(c=>c[1])]),'OV-샘플재고-양식.xlsx')};
 $d('[data-export]').onclick=async()=>{if(busy||!current())return;setBusy(true);status.textContent='전체 재고를 조회하는 중…';try{const all=[];for(let page=0;;page++){const {data,error}=await db.from('inventory').select(bulkColumns.map(c=>c[0]).join(',')).eq('item_type','sample').is('deleted_at',null).order('name').order('id').range(page*500,page*500+499);if(error)throw error;all.push(...data);if(data.length<500)break;if(!current())return;}if(!current())return;downloadWorkbook(xWorkbook([bulkColumns.map(c=>c[1]),...all.map(r=>bulkColumns.map(([k])=>k==='quantity'?Number(r[k]):String(r[k]??'')))]),'OV-샘플재고-'+today()+'.xlsx');status.textContent='전체 '+all.length+'건의 엑셀 다운로드를 시작했습니다.'+(all.length>2000?' 업로드 시 2,000행씩 나누어 주세요.':'');}catch(e){if(current())status.textContent='다운로드 오류: '+e.message;}finally{if(current())setBusy(false)}};
 apply.onclick=async()=>{if(busy||!current()||!plan||plan.errors||(!plan.inserted&&!plan.updated))return;if(!confirm('신규 '+plan.inserted+'건, 수정 '+plan.updated+'건을 실제 샘플 재고에 적용할까요? 파일에 없는 상품은 유지됩니다.'))return;const token=plan.token;setBusy(true);status.textContent='재고 적용 중…';try{const result=await rpc('ov_bulk_sample_inventory',{p_rows:rows,p_apply:true,p_expected:token});if(!current())return;if(result?.applied!==true)throw Error('적용 결과를 확인할 수 없습니다. 재고를 확인해주세요.');plan=null;rows=null;results.hidden=true;status.textContent='적용 완료 · 신규 '+result.inserted+'건 / 수정 '+result.updated+'건. 기존 대여 이력과 이미지는 유지됩니다.';await refresh();}catch(e){if(current()){plan=null;status.textContent='적용 결과 확인 필요: '+e.message+' 다시 미리보기 후 진행해주세요.';}}finally{if(current())setBusy(false)}};
 controls();
}

// V89 — release plans and shooting guides, isolated from physical inventory and rental writes.
const OV89_BUCKET='ov89-guide-images';
const ov89Season=()=>{const d=today();return d.slice(2,4)+(Number(d.slice(5,7))<=6?'SS':'FW');};
const ov89Text=x=>String(x??'').trim();
// V94 — release seasons must be selectable before stock arrives. OV codes 45/46/47
// represent 2025/26/27, S=SS and F=FW. Explicitly assigned seasons stay intact.
function ov94CodeSeason(style){
 const m=ov89Text(style).toUpperCase().match(/^OVC(4[5-9])([SF])[A-Z]{2}[0-9]{3}$/);
 return m?String(Number(m[1])-20).padStart(2,'0')+(m[2]==='S'?'SS':'FW'):'';
}
function ov94CatalogSeason(row){
 const raw=ov89Text(row.season).toUpperCase(),inferred=ov94CodeSeason(row.style_code);
 if(/^\d{2}(SS|FW)$/.test(raw))return raw;
 if(inferred&&(!raw||raw===inferred.slice(0,2)+(inferred.endsWith('SS')?'S':'F')))return inferred;
 return '';
}
function ov94UpcomingSeason(date=today()){
 const y=Number(date.slice(2,4)),m=Number(date.slice(5,7));
 return String(m>=10?y+1:y).padStart(2,'0')+(m>=10||m<5?'SS':'FW');
}
function ov94ReleaseSeasons(extra=[]){
 const values=[...OV65_SEASONS,ov89Season(),ov94UpcomingSeason(),...extra].map(x=>ov89Text(x).toUpperCase()).filter(x=>/^\d{2}(SS|FW)$/.test(x));
 return [...new Set(values)].sort((a,b)=>Number(a.slice(0,2))-Number(b.slice(0,2))||(a.endsWith('SS')?0:1)-(b.endsWith('SS')?0:1));
}
const ov89Key=r=>JSON.stringify([ov89Text(r.season).toUpperCase(),ov89Text(r.style_code),r.color_key??(ov89Text(r.color_code)?'code:'+ov89Text(r.color_code).toUpperCase():'name:'+ov89Text(r.color).toUpperCase())]);
function ov89Catalog(rows){
 const map=new Map();
 for(const r of rows){
  const season=ov94CatalogSeason(r),style_code=ov89Text(r.style_code),color_code=ov89Text(r.color_code),color=ov89Text(r.color);
  if(r.item_type!=='sample'||!/^\d{2}(SS|FW)$/.test(season)||!style_code||(!color_code&&!color))continue;
  const color_key=color_code?'code:'+color_code.toUpperCase():'name:'+color.toUpperCase();
  const key=ov89Key({season,style_code,color_key});
  if(!map.has(key))map.set(key,{key,season,style_code,color_key,color_code,color,name:ov89Text(r.name),rows:[],total:0});
  const g=map.get(key);g.rows.push(r);const n=ov73Quantity(r);g.total=g.total===null||n===null?null:g.total+n;
 }
 return [...map.values()].sort((a,b)=>ov82Compare.compare(a.style_code,b.style_code)||ov82Compare.compare(a.color_key,b.color_key));
}
// V120: Guide identification uses the exact catalog season/style/color group, shared across sizes.
// Prefer existing technical drawings, then the group's saved/official photo order. No cross-color fallback.
function ov120GuideImages(group){
 const rows=Array.isArray(group?.rows)?group.rows:[],seen=new Set(),out=[];
 const add=e=>{if(!e?.src||seen.has(e.source+'\0'+e.src))return;seen.add(e.source+'\0'+e.src);out.push(e)};
 for(const row of rows)if(typeof row.image_url==='string'&&row.image_url.trim())add({id:'drawing',kind:'drawing',source:'upload',src:row.image_url});
 for(const row of rows)for(const entry of ov58Ordered(row))if(entry.kind!=='drawing')add(entry);
 return out;
}
function ov120GuideThumbHTML(row,index,hasImage){
 return '<button type="button" class="ov96-thumb ov120-guide-thumb" data-edit="'+esc(row.id)+'" '+(hasImage?'data-guide-thumb="'+index+'" ':'')+'aria-label="'+esc(row.style_code+' '+(row.color_code||row.color||'')+' 촬영 가이드 열기')+'" title="촬영 가이드 열기"><span>'+(hasImage?'이미지 로딩 중':'이미지 없음')+'</span></button>';
}
async function ov89Read(current){
 const out=[],seen=new Set();let expected=null;
 while(current()){
  const {data,error,count}=await db.from('ov89_release').select('*',{count:'exact'}).order('id').range(out.length,out.length+249);
  if(!current())return null;if(error)throw Error(error.message);
  if(!Array.isArray(data)||!Number.isSafeInteger(count)||count>20000||count<0||(expected!==null&&count!==expected)||out.length+data.length>count||(!data.length&&out.length<count))throw Error('발매 목록이 변경되었거나 조회 한도를 초과했습니다. 새로고침해주세요.');
  expected=count;for(const r of data){if(!r.id||seen.has(r.id))throw Error('발매 목록 조회 오류');seen.add(r.id);out.push(r)}
  if(out.length===count)return out;
 }
 return null;
}
// V96: release waves are 1–4. Historical waves remain readable and editable in place.
const ov96Waves=(extra=[])=>[1,2,3,4,...[...new Set(extra.map(Number).filter(n=>Number.isInteger(n)&&n>4&&n<=20))].sort((a,b)=>a-b)];
const ov89Waves=(n,extra=[])=>ov96Waves([n,...extra]).map(w=>'<option value="'+w+'" '+(n===w?'selected':'')+'>'+w+'차'+(w>4?' (기존)':'')+'</option>').join('');
const OV96_STAGE={all:'전체',ready:'촬영 준비',shooting:'촬영 진행 중',shot:'촬영 완료 전체',missing:'촬영 완료 · 결과 미등록',marketing:'마케팅 확인 대기',design:'디자인 확인 대기',changes:'추가 수정 요청',final:'최종 컨펌 완료',unknown:'확인 필요'};
const OV96_INTERNAL={all:'전체',none:'미지정',working:'촬영본 내부 보정 중',done:'촬영본 내부 보정 완료',check:'재확인 필요'};
const OV96_SHOOT={auto:'자동 추적',shooting:'촬영 진행 중',shot:'촬영 완료 · 결과 미등록',marketing:'촬영 완료 · 마케팅 확인 대기',design:'디자인 추가 컨펌 필요',changes:'추가 수정 요청',confirmed:'기존 컨펌 완료 (수동 기록)'};
let ov96WorkJump=null;
function ov96TakeJump(page){const jump=ov96WorkJump;ov96WorkJump=null;return jump?.page===page?jump:null}
async function ov96Paged(name,args,wrapped,current){
 const result=new Map();
 for(let offset=0;offset<=20000;offset+=30){
  if(!current())return null;
  const response=await rpc(name,{...args,p_offset:offset});
  if(!current())return null;
  const rows=wrapped?response?.rows:response;
  if(!Array.isArray(rows)||rows.length>31)throw Error('진행 현황 응답 오류: '+name);
  for(const row of rows.slice(0,30)){
   if(!row.release_id||result.has(String(row.release_id)))throw Error('진행 현황 중복 또는 식별 오류: '+name);
   result.set(String(row.release_id),row);
  }
  if(rows.length<=30)return result;
 }
 throw Error('진행 현황 조회 한도를 초과했습니다.');
}
async function ov96ReadProgress(season,current){
 const args={p_season:season,p_wave:0,p_search:''};
 const jobs=[ov96Paged('ov91_products',args,false,current),ov96Paged('ov92_worklist',{...args,p_state:'all'},true,current),ov96Paged('ov93_worklist',{...args,p_state:'all'},true,current)];
 const parts=await Promise.allSettled(jobs);
 if(!current())return null;
 if(parts.some(x=>x.status!=='fulfilled'||!x.value))throw Error(parts.filter(x=>x.status==='rejected').map(x=>x.reason?.message||'진행 현황 오류').join(' / ')||'진행 현황 조회 중단');
 return {shooting:parts[0].value,marketing:parts[1].value,design:parts[2].value};
}
function ov96Stage(row,progress){
 const id=String(row.id),manual=OV96_SHOOT[row.ov96_shoot_status]?row.ov96_shoot_status:'auto';
 const result=progress?.shooting.get(id),m=progress?.marketing.get(id),d=progress?.design.get(id);
 const revision=Number(result?.revision||0),actual=Number.isSafeInteger(revision)&&revision>0;
 const value=(key,detail='',shot=false,rev=null,route=null,manualStatus=false)=>({key,detail,shot,rev,route,manualStatus});
 if(!progress)return value('unknown','현황 조회 필요');
 if(!actual){
  if(m||d||!Number.isSafeInteger(revision)||revision<0)return value('unknown','촬영본 연결 확인 필요');
  if(manual==='shot')return value('missing','수동 기록 · 촬영 결과 미등록',true,null,'촬영 결과 관리',true);
  if(manual==='marketing')return value('marketing','수동 기록 · 마케팅 확인 대기',true,null,'촬영 결과 관리',true);
  if(manual==='design')return value('design','수동 기록 · 디자인 추가 확인 필요',true,null,'촬영 결과 관리',true);
  if(manual==='changes')return value('changes','수동 기록 · 추가 수정 요청',true,null,'촬영 결과 관리',true);
  if(manual==='confirmed')return value('final','기존 컨펌 완료 · 수동 기록',true,null,'촬영 결과 관리',true);
  if(manual==='shooting')return value('shooting','수동 기록 · 촬영 진행 중',false,null,result?'촬영 결과 관리':'스튜디오 발송·회수',true);
  if(result)return value('shooting','스튜디오 발송 · 결과 등록 대기',false,null,'촬영 결과 관리');
  return value('ready','발송 전',false,null,'스튜디오 발송·회수');
 }
 const shotLabel=ov91Round(revision);
 if(!m||Number(m.revision)!==revision)return value('unknown','마케팅 검수 연결 확인',true,revision);
 if(m.state==='changes')return value('changes','마케팅 추가 수정 요청',true,revision,'마케팅 1차 컨펌');
 if(m.state==='pending')return value('marketing',shotLabel,true,revision,'마케팅 1차 컨펌');
 if(m.state!=='approved'||!d||Number(d.revision)!==revision)return value('unknown','디자인 검수 연결 확인',true,revision);
 if(d.state==='changes')return value('changes','디자인 추가 수정 요청',true,revision,'디자인 2차 컨펌');
 if(d.state==='pending')return value('design',shotLabel,true,revision,'디자인 2차 컨펌');
 if(d.state==='approved')return value('final',shotLabel,true,revision,'디자인 2차 컨펌');
 return value('unknown','컨펌 상태 확인 필요',true,revision);
}
function ov96Internal(row,stage){
 const state=row.ov96_internal_status;
 if(!['working','done'].includes(state))return 'none';
 // The historical note is preserved, but a new revision requires rechecking it.
 if(stage.key==='unknown')return 'check';
 const previous=row.ov96_internal_revision==null?null:Number(row.ov96_internal_revision);
 return previous===stage.rev?state:'check';
}
const ov96StageMatch=(stage,filter)=>filter==='all'||(filter==='shot'?stage.shot:stage.key===filter);
const ov96StatusTag=(key,label)=>'<span class="ov96-tag ov96-'+key+'">'+esc(label)+'</span>';

function ov89Download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function ov89Dialog(title,html,closeFn){
 const d=document.createElement('dialog');d.className='ov89-dialog';
 d.innerHTML='<div class="ov89-dialog-head"><h2>'+esc(title)+'</h2><button type="button" data-close aria-label="닫기">×</button></div><div class="ov89-dialog-body">'+html+'</div>';
 document.body.append(d);d.showModal();
 let busy=false;
 const close=()=>{if(busy)return;d.close();d.remove();closeFn?.()};
 d.querySelector('[data-close]').onclick=close;d.oncancel=e=>{e.preventDefault();close()};
 return {d,close,setBusy:b=>{busy=b;d.querySelector('[data-close]').disabled=b},q:s=>d.querySelector(s)};
}
// V102: image-readiness is derived, never a write or an actual release authorization.
const OV103_EXTRA={none:'해당 없음',requested:'추가 촬영 요청',shooting:'추가 촬영 진행 중',done:'추가 촬영 완료'};
const OV102_READY={all:'전체',todo:'미완료 전체',ready:'이미지 준비 완료',shooting:'촬영 진행 중',reshoot:'추가 촬영',action:'진행 필요',verify:'수정 반영 확인',manual:'수동 컨펌 완료',unknown:'현황 확인 필요'};
// Additional shooting is not a retouch request or a review approval.
// The revision when work was requested is retained until a new shooting round begins.
function ov103Extra(row,stage){
 const status=row.ov103_extra_status,base=row.ov103_extra_base_revision;
 if(!Object.hasOwn(OV103_EXTRA,status)||!Number.isSafeInteger(base)||base<0)return {supported:false,status:'none',active:false,registered:false,label:'추가 촬영 확인 필요'};
 const registered=Number.isSafeInteger(stage.rev)&&stage.rev>base;
 const active=!registered&&(status==='requested'||status==='shooting'||status==='done');
 return {supported:true,status,base,active,registered,label:status!=='none'&&registered?'추가 촬영본 등록 완료':status==='done'&&!registered?'추가 촬영 완료 · 결과 등록 대기':OV103_EXTRA[status]};
}
function ov103ExtraPayload(row,stage,next){
 const old=ov103Extra(row,stage);
 if(!old.supported||!Object.hasOwn(OV103_EXTRA,next))throw Error('V103 추가 촬영 상태를 확인해주세요.');
 if(next===old.status&&!(next==='requested'&&old.registered))return {};
 if(next==='done'&&old.status==='none')throw Error('먼저 추가 촬영 요청 또는 진행 중으로 등록해주세요.');
 return {ov103_extra_status:next,ov103_extra_base_revision:next==='none'?0:old.status==='none'||old.registered?(stage.rev||0):old.base};
}
function ov103StageMatch(row,stage,filter){
 const extra=ov103Extra(row,stage);
 if(extra.active)return filter==='all'||filter==='reshoot';
 if(filter==='reshoot')return false;
 return ov96StageMatch(stage,filter);
}
function ov103ExtraRoute(row,stage,progress){
 return stage.rev||progress?.shooting?.has(String(row.id))?'촬영 결과 관리':'스튜디오 발송·회수';
}
const ov102TeamRoute=team=>team==='design'?'디자인 2차 컨펌':'마케팅 1차 컨펌';
function ov102Verification(row,stage,progress,verification,team){
 const review=progress?.[team]?.get(String(row.id));
 if(!stage.rev||!review||Number(review.revision)!==stage.rev)return 'unknown';
 const value=verification?.[team]?.get(String(row.id));
 if(!value||Number(value.revision)!==stage.rev)return 'unknown';
 return ov101Status(value);
}
function ov102Readiness(row,stage,work,internal,progress,correctionWork,verification){
 const val=(key,next,route=null,team=null,focusVerification=false)=>({key,next,route,team,focusVerification});
 const extra=ov103Extra(row,stage);
 if(extra.active){
  if(extra.status==='done')return val('reshoot',extra.label,ov103ExtraRoute(row,stage,progress));
  return val('reshoot',extra.label+(extra.registered?' · 신규 결과 등록됨, 촬영 종료 체크 필요':''),'track');
 }
 if(stage.key==='unknown')return val('unknown','진행 현황 조회 필요','track');
 if(stage.key==='final'&&!extra.supported)return val('unknown','V103 추가 촬영 상태 확인 필요','track');
 if(stage.manualStatus&&stage.key==='final')return val('manual','기존 기록 · 실제 검수 승인 미등록','track');
 if(stage.key==='final'){
  if(!correctionWork)return val('unknown','보정 작업 현황 조회 필요','track');
  const group=correctionWork.get(String(row.id));
  const openInternal=[group?.marketing,group?.design].find(x=>x?.status==='internal');
  if(openInternal)return val('verify','내부 보정 종료 확인',ov102TeamRoute(openInternal.team),openInternal.team);
  if(internal==='working'||internal==='check')return val('verify','촬영본 내부 보정 상태 재확인','track');
  const checks=['marketing','design'].map(team=>({team,key:ov102Verification(row,stage,progress,verification,team)}));
  const needs=checks.filter(x=>['partial','not_applied','pending'].includes(x.key));
  if(needs.length)return val('verify',needs.map(x=>(x.team==='marketing'?'마케팅':'디자인')+' '+OV101_LABELS[x.key]).join(' / '),ov102TeamRoute(needs[0].team),needs[0].team,true);
  const unknown=checks.find(x=>x.key==='unknown');
  if(unknown)return val('unknown','이전 요청 반영 현황 확인',ov102TeamRoute(unknown.team),unknown.team,true);
  if(checks.every(x=>['none','applied'].includes(x.key)))return val('ready','최신 컨펌 · 최근 이전 요청 반영 확인');
  return val('unknown','반영 현황 확인 필요','track');
 }
 if(work.current?.status==='internal')return val('action','촬영본 내부 보정 진행',ov102TeamRoute(work.current.team),work.current.team);
 if(['received','internal_done'].includes(work.current?.status))return val('action','수정 결과 등록 후 재검수','촬영 결과 관리');
 if(work.current?.status==='studio')return val('action','스튜디오 수정본 수령 확인',ov102TeamRoute(work.current.team),work.current.team);
 if(internal==='working')return val('action','촬영본 내부 보정 진행','track');
 if(stage.manualStatus&&stage.key!=='shooting')return val('action','촬영 결과 등록 · 검수 연결','촬영 결과 관리');
 if(stage.key==='ready')return val('action','샘플 발송 준비','스튜디오 발송·회수');
 if(stage.key==='shooting')return val('shooting',stage.detail==='스튜디오 발송 · 결과 등록 대기'?'촬영본 등록 대기':'촬영 진행 · 결과 등록',ov103ExtraRoute(row,stage,progress));
 if(stage.key==='missing')return val('action','촬영 결과 등록','촬영 결과 관리');
 if(stage.key==='marketing')return val('action','마케팅 1차 컨펌','마케팅 1차 컨펌','marketing');
 if(stage.key==='design')return val('action','디자인 2차 컨펌','디자인 2차 컨펌','design');
 if(stage.key==='changes')return val('action',correctionWork?'보정 작업 지정 · 진행':'보정 작업 현황 확인',stage.route||'track');
 return val('unknown','진행 현황 확인 필요','track');
}
function ov102Match(value,key){return key==='all'||(key==='todo'?value.key!=='ready':value.key===key)}
function ov102Deadline(row,date=today()){
 const raw=row.release_date;
 if(typeof raw!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(raw))return null;
 const t=Date.parse(raw+'T00:00:00Z'),now=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(t)||!Number.isFinite(now)||new Date(t).toISOString().slice(0,10)!==raw)return null;
 const days=Math.round((t-now)/86400000);
 return {days,label:days===0?'오늘 발매 예정':days<0?'예정일 '+(-days)+'일 경과':'D-'+days};
}
// V104 — scoped multi-product progress editing (never changes review approvals).
const OV104_MAX=300;
// V115 — manual detail-page production status, never an approval or a release authorization.
const OV115_DETAIL={none:'미체크',ready:'웹디 전달 준비',external:'웹디 상세페이지 제작 요청',review:'상세페이지 시안 검수',changes:'상세페이지 수정 요청',internal:'상세페이지 내부 작업 중',done:'상세페이지 제작 완료'};
const OV115_ACTIONS={detail_ready:'웹디 전달 준비',detail_external:'웹디 상세페이지 제작 요청',detail_review:'상세페이지 시안 수령 · 검수 중',detail_changes:'웹디 상세페이지 수정 요청',detail_internal:'상세페이지 내부 작업 중',detail_done:'상세페이지 최종 제작 완료',detail_none:'상세페이지 미체크'};
const ov115DetailKey=r=>Object.hasOwn(OV115_DETAIL,r?.ov115_detail_status)?r.ov115_detail_status:'unknown';
const ov115DetailLabel=r=>OV115_DETAIL[ov115DetailKey(r)]||'확인 필요';
// V118: same season/wave/search population for both overview tracks.
function ov118DetailSummary(rows){
 const counts=Object.fromEntries([...Object.keys(OV115_DETAIL),'unknown'].map(k=>[k,0]));
 for(const r of rows)counts[ov115DetailKey(r)]++;
 const total=rows.length,known=total-counts.unknown;
 return {counts,total,known,done:counts.done,percent:total?Math.round(counts.done*100/total):0,available:!total||known>0};
}
// V119 — contextual web-production shortcuts for exactly the current selection / filtered scope.
function ov119WebQuick(rows){
 const keys=new Set(rows.map(ov115DetailKey));
 if(!keys.size)return [];
 // 미체크와 전달 준비는 동일한 웹디 제작 요청 단계로 일괄 이동 가능.
 if([...keys].every(k=>['none','ready'].includes(k)))return [{action:'detail_external',count:rows.filter(r=>ov115DetailPlan(r,'detail_external').kind==='change').length}].filter(x=>x.count>0);
 if([...keys].every(k=>['external','changes','internal'].includes(k)))return [{action:'detail_review',count:rows.filter(r=>ov115DetailPlan(r,'detail_review').kind==='change').length}].filter(x=>x.count>0);
 if(keys.size!==1)return [];
 const key=[...keys][0];
 const actions={external:['detail_review'],review:['detail_done','detail_changes'],changes:['detail_review'],internal:['detail_review']}[key]||[];
 return actions.map(action=>({action,count:rows.filter(r=>ov115DetailPlan(r,action).kind==='change').length})).filter(x=>x.count>0);
}
// V128: a read-only queue derived from the existing status; no approval or dispatch writes.
const OV128_HANDOFF={handoff:'웹디 전달 대상',manual_handoff:'기존 컨펌 기록 · 미전달'};
function ov128HandoffKind(row,readiness,stage,work,internal,availability){
 if(!availability.base||!['none','working','done'].includes(row.ov96_internal_status)||!['none','ready'].includes(ov115DetailKey(row))||!row.id||!row.updated_at||!stage||stage.key!=='final'||work?.current||!['none','done'].includes(internal))return null;
 const extra=ov103Extra(row,stage);if(!extra.supported||extra.active)return null;
 if(stage.manualStatus&&readiness?.key==='manual'&&!work?.previous)return 'manual_handoff';
 if(availability.verified&&!stage.manualStatus&&readiness?.key==='ready'&&Number.isSafeInteger(stage.rev)&&stage.rev>0)return 'handoff';
 return null;
}
function ov128HandoffSummary(rows,kind){
 const counts={handoff:0,manual_handoff:0};
 for(const row of rows){const k=kind(row);if(Object.hasOwn(counts,k))counts[k]++}
 return counts;
}
function ov128DetailMatches(row,filter,kind){
 return filter==='all'||(Object.hasOwn(OV128_HANDOFF,filter)?kind(row)===filter:ov115DetailKey(row)===filter);
}
function ov115DetailCell(r,write){
 const key=ov115DetailKey(r),label=ov115DetailLabel(r),cls='ov115-tag '+key;
 if(write&&key!=='unknown')return '<button type="button" class="'+cls+'" data-detail-status="'+esc(r.id)+'" title="상세페이지 상태 변경" aria-label="'+esc(r.style_code+' '+r.color_code+' 상세페이지 '+label+' · 변경')+'">'+esc(label)+' <span aria-hidden="true">▾</span></button>';
 return '<span class="'+cls+'"'+(key==='unknown'?' title="V115 SQL 적용 및 새로고침 필요"':'')+'>'+esc(label)+'</span>';
}
function ov115DetailPlan(row,action){
 const current=ov115DetailKey(row),next=action.slice(7);
 const plan=(kind,reason,payload={})=>({row,old:ov115DetailLabel(row),kind,reason,payload,detailOnly:true,revision:0});
 if(!Object.hasOwn(OV115_ACTIONS,action)||!Object.hasOwn(OV115_DETAIL,next))return plan('skip','지원하지 않는 작업');
 if(!row.id||!row.updated_at||current==='unknown')return plan('skip','V115 SQL 적용 및 최신 목록 확인 필요');
 if(current===next)return plan('skip','이미 같은 상태');
 return plan('change','',{ov115_detail_status:next});
}
const OV105_GROUPS={
 '스튜디오 촬영·컨펌 수동 기록':{auto:'자동 추적',shooting:'촬영 진행 중',shot:'촬영 완료 · 결과 미등록',marketing:'촬영 완료 · 마케팅 확인 대기',design:'디자인 확인 대기',changes:'추가 수정 요청',confirmed:'기존 컨펌 완료 (수동 기록)'},
 '추가 촬영':{extra_requested:'추가 촬영 요청',extra_shooting:'추가 촬영 진행 중',extra_done:'추가 촬영 완료'},
 '촬영본 내부 보정':{internal_working:'촬영본 내부 보정 중',internal_done:'촬영본 내부 보정 완료',internal_none:'촬영본 내부 보정 미지정'},
 '웹디 · 상세페이지 제작':OV115_ACTIONS
};
const OV104_ACTIONS=Object.assign({},...Object.values(OV105_GROUPS));
function ov104BatchPlan(row,stage,action,work=null,internal=null){
 if(Object.hasOwn(OV115_ACTIONS,action))return ov115DetailPlan(row,action);
 const extra=ov103Extra(row,stage),old=action.startsWith('internal_')?(OV96_INTERNAL[internal]||'확인 필요'):extra.active?extra.label:OV96_STAGE[stage.key]||'확인 필요';
 const plan=(kind,reason,payload={})=>({row,revision:stage.rev||0,old,kind,reason,payload});
 if(!Object.hasOwn(OV104_ACTIONS,action))return plan('skip','지원하지 않는 작업');
 if(!row.id||!row.updated_at||stage.key==='unknown'||!Object.hasOwn(row,'ov96_shoot_status')||!extra.supported)return plan('skip','최신 상태 확인 필요');
 if(Object.hasOwn(OV105_GROUPS['스튜디오 촬영·컨펌 수동 기록'],action)){
  if(stage.rev||extra.active)return plan('skip','실제 촬영본 또는 추가 촬영 이력은 별도 관리');
  if(row.ov96_shoot_status===action)return plan('skip','이미 같은 상태');
  return plan('change','', {ov96_shoot_status:action});
 }
 if(action.startsWith('internal_')){
  if(!work||work.current||work.previous||!Object.hasOwn(row,'ov96_internal_status'))return plan('skip','연결된 보정 작업에서 수정하거나 현황 확인 필요');
  const next=action.slice(9),revision=next==='none'?null:stage.rev;
  if(row.ov96_internal_status===next&&row.ov96_internal_revision===revision)return plan('skip','이미 같은 상태');
  return plan('change','',{ov96_internal_status:next,ov96_internal_revision:revision});
 }
 const next=action.slice(6);
 if(extra.status===next&&!(next==='requested'&&extra.registered))return plan('skip','이미 같은 상태');
 if(next==='requested'&&extra.active)return plan('skip','진행 중인 추가 촬영은 개별 수정');
 if(next==='shooting'&&extra.status==='done'&&extra.active)return plan('skip','결과 등록 대기 상품은 개별 수정');
 if(next==='done'&&!['requested','shooting'].includes(extra.status))return plan('skip','추가 촬영 요청·진행 기록 없음');
 try{
  const payload=ov103ExtraPayload(row,stage,next);
  return Object.keys(payload).length?plan('change','',payload):plan('skip','이미 같은 상태');
 }catch(e){return plan('skip',e.message||'상태 확인 필요')}
}
async function ov104ApplyBatch(plans,{latest,save,alive,onProgress}){
 const results=plans.map(p=>({kind:p.kind==='change'?'waiting':'skip',reason:p.reason})),jobs=plans.map((p,i)=>({p,i})).filter(x=>x.p.kind==='change');
 let cursor=0,finished=0;
 async function worker(){
  while(alive()&&cursor<jobs.length){
   const {p,i}=jobs[cursor++];
   try{
    if(!p.detailOnly){
     const revision=await latest(p.row);
     if(!alive()){results[i]={kind:'stopped',reason:'화면 이동으로 중단'};continue}
     if(revision!==p.revision)throw Error('촬영본 변경 · 새로고침 후 다시 시도');
    }
    if(!alive()){results[i]={kind:'stopped',reason:'화면 이동으로 중단'};continue}
    const saved=await save(p.row,p.payload);
    if(!saved||Object.entries(p.payload).some(([key,value])=>saved[key]!==value))throw Error('서버 저장 결과 확인 필요');
    results[i]={kind:'success',reason:'저장 완료'};
   }catch(e){results[i]={kind:'failed',reason:e.message||'저장 결과 확인 필요'}}
   finally{finished++;if(alive())onProgress?.(finished,jobs.length)}
  }
 }
 await Promise.all(Array.from({length:Math.min(jobs.length,3)},()=>worker()));
 for(const r of results)if(r.kind==='waiting'){r.kind='stopped';r.reason='저장하지 않음'}
 return results;
}
// V105 — one primary workflow, underlying specialist filters remain optional.
const OV105_STATUS={all:'전체',prep:'촬영 준비',shooting:'스튜디오 촬영 중',reshoot:'추가 촬영',result:'촬영본 등록 대기',marketing:'마케팅 컨펌',design:'디자인 컨펌',correction:'촬영본 보정',ready:'촬영본 컨펌 완료',unknown:'확인 필요'};
function ov107Bucket(row,stage,work,internal){
 const extra=ov103Extra(row,stage);
 if(!extra.supported||stage.key==='unknown')return 'unknown';
 if(extra.active&&!extra.registered)return 'reshoot';
 if(internal==='working'||work.current||stage.key==='changes')return 'correction';
 return ({ready:'prep',missing:'result',marketing:'marketing',design:'design',shooting:'shooting',final:'ready'})[stage.key]||'unknown';
}
const ov105Match=(bucket,filter)=>filter==='all'||bucket===filter;
const ov107Quick={prep:'shooting',shooting:'shot',result:'marketing',marketing:'design',design:'confirmed',reshoot:'extra_done'};
// V122: guide status is derived from the guide itself, never the product thumbnail or a manual checkbox.
const OV122_GUIDE_STATES={all:'전체',empty:'미작성',reference:'참고 이미지만',written:'문구 작성 완료'};
function ov122GuideState(row){
 if(ov89Text(row?.guide))return 'written';
 return Array.isArray(row?.images)&&row.images.some(path=>typeof path==='string'&&path.trim())?'reference':'empty';
}
function ov122GuideSummary(rows){
 const counts={all:rows.length,empty:0,reference:0,written:0};
 for(const row of rows)counts[ov122GuideState(row)]++;
 return counts;
}
function ov122GuideTabs(rows,filter,loaded){
 const counts=ov122GuideSummary(rows);
 return Object.entries(OV122_GUIDE_STATES).map(([key,label])=>'<button type="button" data-guide-tab="'+key+'" aria-pressed="'+String(filter===key)+'"><span>'+esc(label)+'</span><strong>'+(loaded?counts[key]:'—')+'</strong></button>').join('');
}
// V113: shared shooting instructions without overwriting product-specific text or reference images.
function ov113GuidePlan(rows,text,mode){
 const guide=String(text??'').replace(/\r\n?/g,'\n').trim();
 const valid=guide.length>0&&guide.length<=4000&&['blank','append'].includes(mode);
 return rows.map(row=>{
  const original=String(row.guide??'');
  const previous=original.replace(/\r\n?/g,'\n').trim();
  const skip=reason=>({row,kind:'skip',reason,guide:original});
  if(!valid)return skip('공통 요청사항을 입력해주세요.');
  if(!row.id||!row.updated_at)return skip('최신 데이터 확인 필요');
  if(mode==='blank'&&previous)return skip('기존 문구 유지');
  if(('\n'+previous+'\n').includes('\n'+guide+'\n'))return skip('동일 문구 등록됨');
  const next=previous?original+(original.endsWith('\n\n')?'':original.endsWith('\n')?'\n':'\n\n')+guide:guide;
  if(next.length>4000)return skip('4,000자 초과 · 개별 수정 필요');
  return {row,kind:'change',reason:'',guide:next};
 });
}
async function ov113ApplyGuides(plans,{save,alive,progress=()=>{}}){
 const results=plans.map(p=>({kind:p.kind==='change'?'waiting':'skip',reason:p.reason}));
 const jobs=plans.map((p,i)=>({p,i})).filter(x=>x.p.kind==='change');
 let cursor=0,done=0;
 async function worker(){
  while(alive()&&cursor<jobs.length){
   const {p,i}=jobs[cursor++];
   try{
    const saved=await save(p.row,{guide:p.guide});
    if(!saved||saved.guide!==p.guide)throw Error('서버 저장 결과 확인 필요');
    results[i]={kind:'success',reason:'저장 완료'};
   }catch(e){results[i]={kind:'failed',reason:e.message||'저장 결과 확인 필요'}}
   finally{done++;if(alive())progress(done,jobs.length)}
  }
 }
 await Promise.all(Array.from({length:Math.min(3,jobs.length)},worker));
 return results.map(x=>x.kind==='waiting'?{kind:'stopped',reason:'미실행'}:x);
}
function ov113OpenGuides({picked,scopeLabel,selectionLabel='선택',current,save,refresh,selectionResult}){
 const {d,q,close,setBusy}=ov89Dialog('공통 촬영 가이드 일괄 등록','<div class="ov113-context"><strong>'+esc(scopeLabel)+'</strong><span>'+esc(selectionLabel)+' '+picked.length+'개 품번·컬러</span></div><label class="ov89-field">공통 촬영 요청사항<textarea data-guide-text rows="5" maxlength="4000" placeholder="예: 정면·후면, 로고 및 봉제 디테일 / 실물 컬러 기준으로 보정"></textarea></label><div class="ov113-mode"><label><input type="radio" name="ov113-mode" value="blank" checked> 가이드 문구가 비어 있는 상품만</label><label><input type="radio" name="ov113-mode" value="append"> 기존 개별 가이드 뒤에 추가</label></div><p class="ov89-help">참고 이미지 및 기존 개별 문구는 삭제하지 않습니다. 같은 문구는 중복 등록하지 않습니다.</p><div class="ov104-preview" data-preview></div><p data-msg role="status" aria-live="polite"></p><div class="ov89-dialog-footer ov104-footer"><button type="button" data-cancel>닫기</button><button type="button" class="primary" data-save disabled>일괄 등록</button></div>');
 d.classList.add('ov104-dialog','ov113-dialog');
 const alive=()=>current()&&d.isConnected;
 let working=false,finished=false,plans=[];
 const labels={change:'등록 예정',skip:'유지 / 제외',success:'등록 완료',failed:'재확인 필요',stopped:'미실행'};
 const mode=()=>q('input[name="ov113-mode"]:checked').value;
 function preview(results=null){
  if(!alive())return;
  const raw=q('[data-guide-text]').value;
  if(!results)plans=ov113GuidePlan(picked,raw,mode());
  const count=plans.filter(p=>p.kind==='change').length;
  q('[data-preview]').innerHTML='<div class="ov104-preview-summary"><strong>'+count+'개 등록 대상</strong><span>'+(plans.length-count)+'개 유지 / 제외</span></div><div class="ov104-preview-scroll"><table class="ov89-table ov113-table"><thead><tr><th>상품 / 품번·컬러</th><th>기존 문구</th><th>적용 후</th><th>처리</th></tr></thead><tbody>'+plans.map((p,i)=>{
   const r=p.row,res=results?.[i],kind=res?.kind||p.kind,reason=res?.reason||p.reason;
   return '<tr><td><strong>'+esc(r.name)+'</strong><small>'+esc(r.style_code+' · '+(r.color_code||r.color||''))+'</small></td><td><div class="ov113-text">'+esc(r.guide||'미작성')+'</div></td><td><div class="ov113-text">'+esc(p.guide||'미작성')+'</div></td><td><span class="ov104-result '+esc(kind)+'">'+esc(labels[kind])+'</span>'+(reason?'<small>'+esc(reason)+'</small>':'')+'</td></tr>';
  }).join('')+'</tbody></table></div>';
  q('[data-save]').disabled=working||finished||!count;
  q('[data-save]').textContent=count?count+'개 일괄 등록':'일괄 등록';
 }
 q('[data-guide-text]').oninput=()=>{if(!working&&!finished)preview()};
 d.querySelectorAll('input[name="ov113-mode"]').forEach(e=>e.onchange=()=>{if(!working&&!finished)preview()});
 q('[data-cancel]').onclick=()=>{if(!working)close()};
 q('[data-save]').onclick=async()=>{
  if(!alive()||working||finished||!plans.some(p=>p.kind==='change'))return;
  working=true;setBusy(true);d.querySelectorAll('button,input,textarea').forEach(e=>e.disabled=true);
  const n=plans.filter(p=>p.kind==='change').length;
  q('[data-msg]').textContent='등록 중 0 / '+n+'개';
  try{
   const results=await ov113ApplyGuides(plans,{save,alive,progress:(i,total)=>{q('[data-msg]').textContent='등록 중 '+i+' / '+total+'개'}});
   if(!alive())return;
   finished=true;preview(results);
   const ok=results.filter(x=>x.kind==='success').length,failed=results.filter(x=>['failed','stopped'].includes(x.kind)).length;
   q('[data-msg]').textContent='등록 완료 '+ok+'개 · 유지 / 제외 '+(plans.length-ok-failed)+'개 · 재확인 필요 '+failed+'개'+(failed?' · 실패 항목은 새로고침 후 재시도해주세요.':ok>100?' · PDF는 100개 이하로 나눠 다운로드해주세요.':ok?' · 닫은 뒤 선택 가이드 PDF를 다운로드할 수 있습니다.':'');
   q('[data-msg]').classList.toggle('ov89-error',failed>0);
   selectionResult(plans.filter((p,i)=>failed?['failed','stopped'].includes(results[i].kind):results[i].kind==='success').map(p=>p.row.id),failed);
   await refresh();
  }catch(e){if(alive()){finished=true;q('[data-msg]').textContent='등록 결과 확인 필요: '+e.message+' · 새로고침 후 확인해주세요.';q('[data-msg]').classList.add('ov89-error');await refresh()}}
  finally{if(alive()){working=false;setBusy(false);q('[data-save]').disabled=true;q('[data-cancel]').disabled=false;q('[data-cancel]').textContent='결과 확인 및 닫기'}}
 };
 preview();
}

// V114: edit only the selected release schedule fields (never approval, stock or dispatch history).
function ov114ValidDate(date){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
 if(date.slice(0,4)==='0000')return false;
 const time=Date.parse(date+'T00:00:00Z');
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date;
}
function ov114SchedulePlan(rows,{wave='',dateMode='keep',date=''}={}){
 const nextWave=wave===''?null:Number(wave);
 const valid=(nextWave===null||['1','2','3','4'].includes(String(wave)))&&['keep','set','clear'].includes(dateMode)&&(dateMode!=='set'||ov114ValidDate(date));
 return rows.map(row=>{
  const skip=reason=>({row,kind:'skip',reason,payload:{}});
  if(!valid)return skip('변경할 차수와 날짜를 확인해주세요.');
  if(!row.id||!row.updated_at)return skip('최신 정보 확인 필요');
  const patch={};
  if(nextWave!==null&&Number(row.wave)!==nextWave)patch.wave=nextWave;
  if(dateMode!=='keep'){
   const nextDate=dateMode==='clear'?null:date;
   if((row.release_date||null)!==nextDate)patch.release_date=nextDate;
  }
  if(!Object.keys(patch).length)return skip('변경 사항 없음');
  return {row,kind:'change',reason:'',payload:patch};
 });
}
async function ov114ApplySchedule(plans,{save,alive,progress=()=>{}}){
 const results=plans.map(p=>({kind:p.kind==='change'?'waiting':'skip',reason:p.reason}));
 const jobs=plans.map((p,i)=>({p,i})).filter(x=>x.p.kind==='change');
 let cursor=0,finished=0;
 async function worker(){
  while(alive()&&cursor<jobs.length){
   const {p,i}=jobs[cursor++];
   try{
    const saved=await save(p.row,p.payload);
    if(!saved||Object.entries(p.payload).some(([key,value])=>saved[key]!==value))throw Error('서버 저장 결과 확인 필요');
    results[i]={kind:'success',reason:'저장 완료'};
   }catch(e){results[i]={kind:'failed',reason:e.message||'저장 결과 확인 필요'}}
   finally{finished++;if(alive())progress(finished,jobs.length)}
  }
 }
 await Promise.all(Array.from({length:Math.min(3,jobs.length)},worker));
 return results.map(x=>x.kind==='waiting'?{kind:'stopped',reason:'미실행'}:x);
}
function ov114ScheduleDisplay(r){
 return '<strong>'+esc(r.wave)+'차 · '+esc(ov95ReleaseLabel(r))+'</strong>'+(r.release_period&&r.release_date?'<small>기존 스타일시트: '+esc(r.release_period)+'</small>':!r.release_date&&r.release_period?'<small>스타일시트 주차 · 확정일 미지정</small>':'');
}
function ov114OpenSchedule({picked,scopeLabel,current,save,refresh,selectionResult}){
 const {d,q,close,setBusy}=ov89Dialog('발매 일정 일괄 변경',
  '<div class="ov113-context"><strong>'+esc(scopeLabel)+'</strong><span>'+picked.length+'개 품번·컬러 선택</span></div>'+
  '<div class="ov114-controls"><label class="ov89-field">발매 차수<select data-schedule-wave><option value="">기존 차수 유지</option>'+[1,2,3,4].map(n=>'<option value="'+n+'">'+n+'차 발매</option>').join('')+'</select></label>'+
  '<label class="ov89-field">발매 예정일<select data-schedule-mode><option value="keep">기존 예정일 유지</option><option value="set">새 날짜 지정</option><option value="clear">확정일 지우기</option></select></label>'+
  '<label class="ov89-field">새 날짜<input type="date" data-schedule-date disabled></label></div>'+
  '<p class="ov89-help">변경한 항목만 저장합니다. 스타일시트 원래 발매 주차, 촬영·컨펌·보정 및 스튜디오 발송 이력은 유지됩니다. 확정일을 지우면 스타일시트 주차가 표시됩니다.</p>'+
  '<div data-preview class="ov104-preview"></div><p data-msg role="status" aria-live="polite"></p><div class="ov89-dialog-footer ov104-footer"><button type="button" data-cancel>닫기</button><button type="button" class="primary" data-save disabled>일괄 변경</button></div>');
 d.classList.add('ov104-dialog','ov114-dialog');
 const alive=()=>current()&&d.isConnected;
 const choices=()=>({wave:q('[data-schedule-wave]').value,dateMode:q('[data-schedule-mode]').value,date:q('[data-schedule-date]').value});
 const labels={change:'변경 예정',skip:'유지 / 제외',success:'저장 완료',failed:'재확인 필요',stopped:'미실행'};
 let working=false,finished=false,plans=[];
 function preview(results=null){
  if(!alive())return;
  const values=choices();
  if(!results)plans=ov114SchedulePlan(picked,values);
  const count=plans.filter(p=>p.kind==='change').length;
  q('[data-schedule-date]').disabled=working||finished||values.dateMode!=='set';
  q('[data-preview]').innerHTML='<div class="ov104-preview-summary"><strong>'+count+'개 변경 대상</strong><span>'+(plans.length-count)+'개 유지 / 제외</span></div>'+
   '<div class="ov104-preview-scroll"><table class="ov89-table ov114-preview-table"><thead><tr><th>상품 / 품번·컬러</th><th>현재 발매 일정</th><th>변경 후 일정</th><th>처리</th></tr></thead><tbody>'+plans.map((p,i)=>{
    const r=p.row,res=results?.[i],kind=res?.kind||p.kind,reason=res?.reason||p.reason;
    const after={...r,...p.payload};
    return '<tr><td><strong>'+esc(r.name)+'</strong><small>'+esc(r.style_code+' · '+(r.color_code||r.color||''))+'</small></td><td>'+ov114ScheduleDisplay(r)+'</td><td>'+ov114ScheduleDisplay(after)+(p.kind==='change'&&p.payload.wave&&!Object.hasOwn(p.payload,'release_date')?'<small>예정일 유지</small>':'')+'</td><td><span class="ov104-result '+esc(kind)+'">'+esc(labels[kind])+'</span>'+(reason?'<small>'+esc(reason)+'</small>':'')+'</td></tr>';
   }).join('')+'</tbody></table></div>';
  q('[data-save]').disabled=working||finished||!count;
  q('[data-save]').textContent=count?count+'개 변경 저장':'일괄 변경';
 }
 for(const selector of ['[data-schedule-wave]','[data-schedule-mode]','[data-schedule-date]']){
  q(selector).addEventListener('input',()=>{if(!working&&!finished)preview()});
  q(selector).addEventListener('change',()=>{if(!working&&!finished)preview()});
 }
 q('[data-cancel]').onclick=()=>{if(!working)close()};
 q('[data-save]').onclick=async()=>{
  if(!alive()||working||finished||!plans.some(p=>p.kind==='change'))return;
  const values=choices();
  // Recalculate using the controls before saving. Never infer a missing date.
  plans=ov114SchedulePlan(picked,values);
  const n=plans.filter(p=>p.kind==='change').length;if(!n){preview();return}
  working=true;setBusy(true);d.querySelectorAll('button,input,select').forEach(e=>e.disabled=true);
  q('[data-msg]').textContent='저장 중 0 / '+n+'개';
  try{
   const results=await ov114ApplySchedule(plans,{save,alive,progress:(i,total)=>{q('[data-msg]').textContent='저장 중 '+i+' / '+total+'개'}});
   if(!alive())return;
   finished=true;preview(results);
   const ok=results.filter(x=>x.kind==='success').length,failed=results.filter(x=>['failed','stopped'].includes(x.kind)).length,skipped=results.filter(x=>x.kind==='skip').length;
   const ids=plans.filter((p,i)=>failed?['failed','stopped'].includes(results[i].kind):results[i].kind==='success').map(p=>p.row.id);
   // Move to the destination tab only when all attempted changes succeeded.
   const moved=ok>0&&!failed&&values.wave&&plans.every((p,i)=>results[i].kind==='success'||(results[i].kind==='skip'&&Number(p.row.wave)===Number(values.wave)))?Number(values.wave):null;
   q('[data-msg]').textContent='저장 완료 '+ok+'개 · 유지 / 제외 '+skipped+'개 · 재확인 필요 '+failed+'개'+(failed?' · 실패 항목은 최신 목록에서 다시 확인해주세요.':moved?' · '+moved+'차 발매 목록으로 이동합니다.':'');
   q('[data-msg]').classList.toggle('ov89-error',failed>0);
   selectionResult(ids,moved);
   await refresh();
  }catch(e){if(alive()){finished=true;q('[data-msg]').textContent='저장 결과 확인 필요: '+e.message+' · 새로고침 후 확인해주세요.';q('[data-msg]').classList.add('ov89-error')}}
  finally{if(alive()){working=false;setBusy(false);q('[data-save]').disabled=true;q('[data-cancel]').disabled=false;q('[data-cancel]').textContent='결과 확인 및 닫기'}}
 };
 preview();
}

// V129 — classify already-reviewed detail-page drafts in a single manual batch.
const OV129_DECISIONS={hold:'검수 유지',done:'제작 완료',changes:'수정 요청',internal:'내부 작업 중'};
function ov129ReviewTargets(rows){
 const seen=new Set(),duplicate=new Set();
 for(const r of rows){const id=String(r.id||'');if(seen.has(id))duplicate.add(id);seen.add(id)}
 return rows.filter(r=>r.id&&r.updated_at&&!duplicate.has(String(r.id))&&ov115DetailKey(r)==='review');
}
function ov129Match(row,term){return [row.name,row.style_code,row.color_code,row.color,row.season].join(' ').toUpperCase().includes(String(term||'').trim().toUpperCase())}
function ov129MixedPlan(rows,decisions){
 const eligible=new Set(ov129ReviewTargets(rows).map(r=>String(r.id)));
 return rows.map(row=>{
  const decision=decisions.get(String(row.id))||'hold';
  const skip=reason=>({row,decision,kind:'skip',reason,payload:{},detailOnly:true,revision:0});
  if(!eligible.has(String(row.id)))return skip('최신 시안 검수 상태 확인 필요');
  if(!Object.hasOwn(OV129_DECISIONS,decision)||decision==='hold')return skip('기존 검수 상태 유지');
  return {...ov115DetailPlan(row,'detail_'+decision),decision};
 });
}
function ov129OpenReview({targets,scopeLabel,selectionLabel,excluded,current,save,refresh,setParentBusy,selectionResult}){
 if(!current()||!targets.length||targets.length>OV104_MAX)return;
 const rows=ov129ReviewTargets(targets).map(r=>({...r}));if(!rows.length)return;
 const decisions=new Map(),labels={success:'저장 완료',failed:'재확인 필요',stopped:'미실행',skip:'검수 유지'};
 const {d,q,close,setBusy}=ov89Dialog('상세페이지 시안 일괄 검수',
  '<div class="ov113-context"><strong>'+esc(scopeLabel)+'</strong><span>'+esc(selectionLabel)+' · 시안 검수 '+rows.length+'개'+(excluded?' · 다른 상태 '+excluded+'개 제외':'')+'</span></div>'+
  '<p class="ov89-help">실제로 확인한 시안만 제작 완료 또는 수정 요청으로 지정하세요. 상세페이지 상태만 기록하며 촬영·컨펌 및 파일은 변경하지 않습니다.</p>'+
  '<div class="ov129-controls"><input data-mixed-search type="search" aria-label="검수 상품 검색" placeholder="상품명 / 품번 / 컬러 검색"><div class="ov129-actions"><button type="button" data-mixed-bulk="done">전체 제작 완료</button><button type="button" data-mixed-bulk="changes">전체 수정 요청</button><button type="button" data-mixed-bulk="internal">전체 내부 작업</button><button type="button" data-mixed-bulk="hold">초기화</button></div></div>'+
  '<div data-mixed-summary class="ov129-summary" aria-live="polite"></div><div class="ov104-preview-scroll ov129-scroll" data-mixed-list></div>'+
  '<p data-mixed-msg role="status" aria-live="polite"></p><div class="ov89-dialog-footer ov104-footer"><button type="button" data-mixed-close>취소</button><button type="button" class="primary" data-mixed-save disabled>변경 저장</button></div>');
 d.classList.add('ov104-dialog','ov129-dialog');
 const alive=()=>current()&&d.isConnected,matched=()=>rows.filter(r=>ov129Match(r,q('[data-mixed-search]').value));
 let working=false,finished=false,output=null;
 function summary(){
  const counts=Object.fromEntries(Object.keys(OV129_DECISIONS).map(k=>[k,0]));
  for(const r of rows){const key=decisions.get(String(r.id))||'hold';counts[key]++}
  const changes=rows.length-counts.hold;
  q('[data-mixed-summary]').innerHTML=Object.entries(OV129_DECISIONS).map(([k,label])=>'<span class="ov129-count '+k+'">'+esc(label)+' <strong>'+counts[k]+'</strong></span>').join('')+'<small>표시 '+matched().length+' / 전체 '+rows.length+'개</small>';
  q('[data-mixed-save]').textContent=changes+'개 변경 저장';
  q('[data-mixed-save]').disabled=working||finished||changes===0;
  const partial=!!q('[data-mixed-search]').value.trim();
  for(const btn of d.querySelectorAll('[data-mixed-bulk]')){
   const key=btn.dataset.mixedBulk;btn.disabled=working||finished||!matched().length;
   btn.textContent=(partial?'검색 결과 ':'전체 ')+(key==='hold'?'초기화':key==='internal'?'내부 작업':OV129_DECISIONS[key]);
  }
 }
 function render(){
  if(!alive())return;
  const visible=matched();
  q('[data-mixed-list]').innerHTML=visible.length?'<table class="ov89-table ov129-table"><thead><tr><th>상품 / 품번·컬러</th><th>발매</th><th>변경할 상태</th>'+(finished?'<th>처리 결과</th>':'')+'</tr></thead><tbody>'+visible.map(r=>{
   const id=String(r.id),key=decisions.get(id)||'hold',res=output?.get(id);
   return '<tr><td><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+' · '+esc([r.color_code,r.color].filter(Boolean).join(' '))+'</small></td><td>'+esc(r.season)+' '+esc(r.wave)+'차</td><td><select data-mixed-id="'+esc(id)+'" class="ov129-choice '+key+'" aria-label="'+esc(r.style_code+' '+r.color_code+' 상태')+'" '+(working||finished?'disabled':'')+'>'+Object.entries(OV129_DECISIONS).map(([k,label])=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></td>'+(finished?'<td><span class="ov104-result '+esc(res?.kind||'unknown')+'">'+esc(labels[res?.kind]||'결과 확인 필요')+'</span>'+(res?.kind==='failed'||res?.kind==='stopped'?'<small>'+esc(res.reason)+'</small>':'')+'</td>':'')+'</tr>';
  }).join('')+'</tbody></table>':'<div class="ov89-empty">검색 결과가 없습니다.</div>';
  summary();
 }
 q('[data-mixed-search]').oninput=()=>{if(!working)render()};
 q('[data-mixed-list]').onchange=e=>{
  if(!alive()||working||finished)return;
  const id=e.target.dataset.mixedId,key=e.target.value;
  if(!rows.some(r=>String(r.id)===id)||!Object.hasOwn(OV129_DECISIONS,key))return;
  if(key==='hold')decisions.delete(id);else decisions.set(id,key);
  e.target.className='ov129-choice '+key;summary();
 };
 d.querySelectorAll('[data-mixed-bulk]').forEach(btn=>btn.onclick=()=>{
  if(!alive()||working||finished)return;
  const k=btn.dataset.mixedBulk;if(!Object.hasOwn(OV129_DECISIONS,k))return;
  for(const r of matched()){const id=String(r.id);if(k==='hold')decisions.delete(id);else decisions.set(id,k)}
  render();
 });
 q('[data-mixed-close]').onclick=()=>{if(!working)close()};
 q('[data-mixed-save]').onclick=async()=>{
  if(!alive()||working||finished)return;
  const plans=ov129MixedPlan(rows,decisions),n=plans.filter(p=>p.kind==='change').length;if(!n)return;
  working=true;setBusy(true);setParentBusy(true);d.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
  q('[data-mixed-msg]').textContent='저장 중 0 / '+n+'개';
  try{
   const results=await ov104ApplyBatch(plans,{save,alive,onProgress:(i,total)=>{if(alive())q('[data-mixed-msg]').textContent='저장 중 '+i+' / '+total+'개'}});
   if(!alive())return;
   output=new Map(plans.map((p,i)=>[String(p.row.id),results[i]]));finished=true;
   const ok=results.filter(x=>x.kind==='success').length,failed=results.filter(x=>['failed','stopped'].includes(x.kind)).length;
   selectionResult(plans.filter((p,i)=>['failed','stopped'].includes(results[i].kind)).map(p=>p.row.id));
   q('[data-mixed-search]').value='';render();
   q('[data-mixed-msg]').textContent='저장 완료 '+ok+'개 · 검수 유지 '+(plans.length-n)+'개 · 재확인 필요 '+failed+'개'+(failed?' · 실패 항목은 새로고침 후 다시 확인해주세요.':'');
   q('[data-mixed-msg]').classList.toggle('ov89-error',failed>0);
   await refresh();
  }catch(e){if(alive()){finished=true;q('[data-mixed-msg]').textContent='저장 결과 확인 필요: '+e.message+' · 목록을 새로고침해주세요.';q('[data-mixed-msg]').classList.add('ov89-error');await refresh()}}
  finally{if(alive()){working=false;setBusy(false);setParentBusy(false);q('[data-mixed-search]').disabled=false;q('[data-mixed-close]').disabled=false;q('[data-mixed-close]').textContent='결과 확인 및 닫기';q('[data-mixed-save]').disabled=true;summary()}}
 };
 render();
}

async function ov89Page(name,ticket){
 const c=$('#content'),guideMode=name==='촬영 가이드 관리',user=profile.id,write=admin()||profile.role==='deputy_admin',current=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true;
 let records=[],catalog=[],season=ov94UpcomingSeason(),wave=1,selected=new Set(),busy=false,loadSeq=0,filter='',initial=true,loaded=false,progress=null,stageFilter='all',internalFilter='all',correctionFilter='all',correctionWork=null,verification={marketing:null,design:null},statusFilter='all',dateSort='style',page=0,thumbObserver=null,guideFilter='all',detailStatusFilter='all';
 const prefKey='ov89-release-filter:'+user;try{const p=JSON.parse(sessionStorage.getItem(prefKey)||'null');if(p&&p.seasonVersion===94&&/^\d{2}(SS|FW)$/.test(p.season)&&Number.isInteger(p.wave)&&p.wave>=(guideMode?1:0)&&p.wave<=20){season=p.season;wave=p.wave;initial=false}}catch{}

 if(!current())return;
 c.innerHTML='<section class="panel ov89-page '+(!guideMode?'ov96-page':'')+'"><div class="ov89-toolbar"><div><label>시즌 <select data-season></select></label>'+(guideMode?'<label>발매 차수 <select data-wave>'+ov89Waves(wave)+'</select></label>':'<select data-wave hidden aria-hidden="true"></select>')+'</div><div><button data-refresh>새로고침</button>'+(write&&!guideMode?'<button class="primary" data-add>발매 상품 추가</button>':'')+(guideMode?'<label class="ov121-pdf-format">PDF 형식 <select data-pdf-mode aria-label="촬영 가이드 PDF 형식"><option value="compact">간편 (2개씩)</option><option value="detail">상세 (1개씩)</option></select></label><button class="primary" data-pdf disabled>가이드 PDF 다운로드</button>':'')+'</div></div>'+(!guideMode?'<div class="ov96-wave-tabs" data-wave-tabs aria-label="발매 차수"></div><section class="ov105-workflow"><div class="ov105-overview"><div class="ov118-overview-main"><div class="ov118-track"><h2>촬영 컨펌 완료</h2><div data-overview class="ov105-overview-count"></div><div class="ov105-overview-progress"><div class="ov105-progress-track" role="progressbar" aria-label="촬영 컨펌 완료율" data-overview-progress><div data-overview-fill></div></div><span data-overview-percent></span></div></div><div class="ov118-track ov118-web-track"><h2>상세페이지 제작 완료</h2><div data-web-overview class="ov105-overview-count"></div><div class="ov105-overview-progress"><div class="ov105-progress-track" role="progressbar" aria-label="상세페이지 제작 완료율" data-web-progress><div data-web-fill></div></div><span data-web-percent></span></div></div><div class="ov128-handoff" data-handoff aria-label="웹디 전달 대상"></div><div class="ov118-web-summary" data-web-summary aria-label="웹디 상세페이지 상태"></div></div><button type="button" data-report class="ov105-export">엑셀 다운로드</button></div><nav class="ov105-tabs" data-status-tabs aria-label="발매 진행 상태"></nav><details class="ov105-detail-filters"><summary>상세 필터 <span data-active-filters></span></summary><div class="ov105-filter-grid"><div data-stats></div><div data-internal-filters></div><div data-correction-filters></div><button type="button" data-filter-reset>초기화</button></div></details></section>':'')+'<div class="ov89-search"><input data-search type="search" placeholder="상품명 / 품번 / 색상 검색">'+(!guideMode?'<label class="ov115-filter">웹디·상세페이지 <select data-detail-filter aria-label="웹디 상세페이지 제작 상태"><option value="all">전체</option></select></label><label class="ov102-sort">정렬 <select data-date-sort><option value="style">품번·컬러순</option><option value="date">발매 예정일순</option></select></label>':'')+'<span data-count></span></div>'+(guideMode?'<nav class="ov122-guide-tabs" data-guide-tabs aria-label="촬영 가이드 작성 상태"></nav>':'')+(guideMode&&write?'<div class="ov104-bar ov113-guide-bar"><div class="ov104-selection"><strong data-guide-count>0개 선택</strong></div><div class="ov104-buttons"><button type="button" data-guide-all>검색 결과 전체 선택</button><button type="button" data-guide-clear>선택 해제</button><button type="button" class="primary" data-guide-bulk>공통 가이드 일괄 등록</button></div></div>':'')+(!guideMode&&write?'<div class="ov104-bar"><div class="ov104-selection"><strong data-bulk-count>0개 선택</strong><small>품번·컬러 기준 · 최대 300개</small></div><div class="ov104-buttons"><button type="button" data-bulk-all>현재 목록 전체 선택</button><button type="button" data-bulk-clear>선택 해제</button><button type="button" data-schedule-bulk disabled>발매 일정 일괄 변경</button><button type="button" data-review-list hidden></button><button type="button" data-quick-next hidden></button><button type="button" class="ov119-web-action" data-web-action hidden></button><button type="button" class="ov119-web-action" data-web-alternate hidden></button><button type="button" class="ov119-web-action" data-web-review hidden></button><button type="button" class="primary" data-bulk-open>진행 상태 일괄 변경</button></div></div>':'')+'<p data-status role="status" aria-live="polite"></p><div class="ov89-table-wrap" data-results></div></section>';
 const q=s=>c.querySelector(s),say=(v,error=false)=>{if(current()){q('[data-status]').textContent=v;q('[data-status]').classList.toggle('ov89-error',error)}};
 const lookup=()=>new Map(catalog.map(g=>[g.key,g]));
 const baseScope=()=>records.filter(r=>r.season===season&&(wave===0&&!guideMode||Number(r.wave)===wave)&&[r.name,r.style_code,r.color,r.color_code].join(' ').toUpperCase().includes(filter.toUpperCase())).sort((a,b)=>(!guideMode&&dateSort==='date'?String(a.release_date||'9999-12-31').localeCompare(String(b.release_date||'9999-12-31')):0)||ov82Compare.compare(a.style_code,b.style_code)||ov82Compare.compare(a.color_key,b.color_key));
 const currentStage=r=>ov96Stage(r,progress);
 const workFor=r=>ov98ReleaseWork(r,progress,correctionWork);
 const internalFor=r=>ov98InternalState(r,currentStage(r),workFor(r));
 const correctionFor=r=>{const w=workFor(r);return w.current?.status||(currentStage(r).key==='changes'?'unassigned':w.previous?'history':'none')};
 const readinessFor=r=>ov102Readiness(r,currentStage(r),workFor(r),internalFor(r),progress,correctionWork,verification);
 const bucketFor=r=>ov107Bucket(r,currentStage(r),workFor(r),internalFor(r));
 const handoffAvailability=()=>({base:loaded&&!!progress&&!!correctionWork,verified:loaded&&!!progress&&!!correctionWork&&!!verification.marketing&&!!verification.design});
 const handoffKind=r=>ov128HandoffKind(r,readinessFor(r),currentStage(r),workFor(r),internalFor(r),handoffAvailability());
 const scope=()=>baseScope().filter(r=>guideMode?(guideFilter==='all'||ov122GuideState(r)===guideFilter):(ov105Match(bucketFor(r),statusFilter)&&ov103StageMatch(r,currentStage(r),stageFilter)&&(internalFilter==='all'||internalFor(r)===internalFilter)&&(correctionFilter==='all'||correctionFor(r)===correctionFilter)&&ov128DetailMatches(r,detailStatusFilter,handoffKind)));
 function sync(){
  if(!current())return;
  for(const e of c.querySelectorAll('button,input,select'))e.disabled=busy;
  if(!guideMode){
   const avail=handoffAvailability();
   for(const button of q('[data-handoff]').querySelectorAll('[data-handoff-key]'))button.disabled=busy||!(button.dataset.handoffKey==='handoff'?avail.verified:avail.base);
  }
  if(write&&!guideMode){
   q('[data-add]').disabled=busy||!loaded;
   const rows=scope(),visible=rows.slice(page*30,page*30+30),count=rows.filter(r=>selected.has(r.id)).length;
   q('[data-bulk-count]').textContent=count+'개 선택';
   q('[data-bulk-all]').disabled=busy||!loaded||!rows.length||rows.length>OV104_MAX||count===rows.length;
   q('[data-bulk-all]').title=rows.length>OV104_MAX?'300개 이하로 필터를 좁혀주세요.':'현재 필터 결과 전체 선택';
   q('[data-bulk-clear]').disabled=busy||!count;
   q('[data-schedule-bulk]').disabled=busy||!loaded||!count||count>OV104_MAX;
   q('[data-schedule-bulk]').textContent=count?count+'개 발매 일정 변경':'발매 일정 일괄 변경';
   const targetCount=count||rows.length;
   q('[data-bulk-open]').disabled=busy||!loaded||!targetCount||targetCount>OV104_MAX||(!progress&&!rows.some(r=>ov115DetailKey(r)!=='unknown'));
   q('[data-bulk-open]').textContent=(count?'선택 ':'현재 목록 ')+targetCount+'개 상태 변경';
   const action=ov107Quick[statusFilter],targets=count?rows.filter(r=>selected.has(r.id)):rows;
   const quick=q('[data-quick-next]');const eligible=action?targets.filter(r=>ov104BatchPlan(r,currentStage(r),action,correctionWork?workFor(r):null,internalFor(r)).kind==='change').length:0;
   quick.hidden=!eligible;quick.disabled=busy||!loaded||!progress||targetCount>OV104_MAX||!eligible;quick.textContent=eligible+'개 '+(OV104_ACTIONS[action]||'')+' 처리'+(action?.startsWith('extra_')?'':' (수동)');
   const webQuick=ov119WebQuick(targets),webKnown=targets.some(r=>ov115DetailKey(r)!=='unknown'&&r.id&&r.updated_at);
   const webAction=q('[data-web-action]'),webAlternate=q('[data-web-alternate]');
   const webScope=count?'선택 ':'현재 목록 ';
   const webEnabled=!busy&&loaded&&targetCount>0&&targetCount<=OV104_MAX&&webKnown;
   webAction.hidden=!webKnown;webAction.disabled=!webEnabled;
   webAction.dataset.action=webQuick[0]?.action||'';
   webAction.textContent=webQuick[0]?webScope+webQuick[0].count+'개 · '+OV115_ACTIONS[webQuick[0].action]:webScope+targetCount+'개 · 웹디 상태 변경';
   webAction.title='촬영·컨펌 기록은 유지하고 상세페이지 상태만 변경';
   webAlternate.hidden=!webQuick[1];webAlternate.disabled=!webEnabled||!webQuick[1];
   webAlternate.dataset.action=webQuick[1]?.action||'';
   webAlternate.textContent=webQuick[1]?webScope+webQuick[1].count+'개 · '+OV115_ACTIONS[webQuick[1].action]:'';
   const mixed=ov129ReviewTargets(targets),mixedBtn=q('[data-web-review]'),pureReview=mixed.length>0&&mixed.length===targets.length;
   mixedBtn.hidden=!mixed.length;mixedBtn.disabled=busy||!loaded||!mixed.length||mixed.length>OV104_MAX;
   mixedBtn.textContent=webScope+mixed.length+'개 · 시안 일괄 검수';
   mixedBtn.title='시안 검수 상태의 상품만 적용 · 제작 완료, 수정 요청, 내부 작업을 함께 저장';
   if(pureReview){webAction.hidden=true;webAlternate.hidden=true}
   const reviewList=q('[data-review-list]');reviewList.hidden=!['marketing','design'].includes(statusFilter)||!wave||wave>4;reviewList.disabled=busy;reviewList.textContent=(statusFilter==='design'?'디자인':'마케팅')+' 일괄 컨펌 열기';
   const all=q('[data-bulk-page]');if(all){all.checked=visible.length>0&&visible.every(r=>selected.has(r.id));all.indeterminate=!all.checked&&visible.some(r=>selected.has(r.id));}
  }
  if(guideMode){
   const v=scope(),n=v.filter(r=>selected.has(r.id)).length;
   const exportScope=ov121GuideTargets(v,selected),exportN=exportScope.rows.length;
   q('[data-pdf]').disabled=busy||!loaded||!exportN;
   q('[data-pdf]').textContent=(exportScope.selected?'선택 ':'현재 목록 ')+exportN+'개 PDF 다운로드';
   q('[data-pdf]').title=exportN>100?'한 번에 100개 이하로 선택 또는 검색해주세요.':'현재 선택 또는 검색 결과를 PDF로 다운로드';
   const all=q('[data-select-all]');if(all){all.checked=v.length>0&&n===v.length;all.indeterminate=n>0&&n!==v.length;}
   if(write){
    q('[data-guide-count]').textContent=n+'개 선택';
    q('[data-guide-all]').disabled=busy||!loaded||!v.length||n===v.length||v.length>OV104_MAX;
    q('[data-guide-clear]').disabled=busy||!n;
    q('[data-guide-bulk]').disabled=busy||!loaded||!exportN||exportN>OV104_MAX;
    q('[data-guide-bulk]').textContent=(exportScope.selected?'선택 ':'현재 목록 ')+exportN+'개 공통 가이드 등록';
    q('[data-guide-bulk]').title=exportN>OV104_MAX?'300개 이하로 선택 또는 검색해주세요.':'기본값은 가이드 문구가 없는 상품만 등록합니다.';
   }
  }
  if(!guideMode){const correctionSelect=q('[data-correction-select]');if(correctionSelect)correctionSelect.disabled=busy||!correctionWork;q('[data-report]').disabled=busy||!loaded||!scope().length;const prev=q('[data-page-prev]'),next=q('[data-page-next]');if(prev)prev.disabled=busy||page===0;if(next)next.disabled=busy||(page+1)*30>=scope().length;}
  q('[data-count]').textContent=scope().length+'개 품번·컬러'+(guideMode?' · '+scope().filter(r=>selected.has(r.id)).length+'개 선택':'');
 }
 function render(){
  if(!current())return;
  if(loaded)try{sessionStorage.setItem(prefKey,JSON.stringify({season,wave,seasonVersion:94}))}catch{}
  const seasons=ov94ReleaseSeasons([season,...records.map(r=>r.season),...catalog.map(g=>g.season)]);
  q('[data-season]').innerHTML=seasons.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join('');q('[data-season]').value=season;
  const historical=records.filter(r=>r.season===season&&Number(r.wave)>4).map(r=>Number(r.wave));
  if(wave>4&&!historical.includes(wave))wave=1;
  q('[data-wave]').innerHTML=(!guideMode?'<option value="0">전체 차수</option>':'')+ov89Waves(wave,historical);q('[data-wave]').value=String(wave);
  if(!guideMode){renderRelease();sync();return}
  q('[data-guide-tabs]').innerHTML=ov122GuideTabs(baseScope(),guideFilter,loaded);
  const rows=scope(),by=lookup(),seasonCount=catalog.filter(g=>g.season===season).length;
  const visibleIds=new Set(rows.map(r=>r.id));selected=new Set([...selected].filter(id=>visibleIds.has(id)));
  if(thumbObserver){thumbObserver.disconnect();thumbObserver=null}
  const imageEntries=rows.map(r=>ov120GuideImages(by.get(ov89Key(r))));
  q('[data-results]').innerHTML=rows.length?'<table class="ov89-table ov120-guide-table"><thead><tr>'+(guideMode?'<th><input type="checkbox" data-select-all aria-label="검색 결과 전체 선택"></th>':'')+'<th>상품명 / 품번</th><th>컬러</th><th>발매일</th><th>보유 수량</th><th>가이드</th><th>관리</th></tr></thead><tbody>'+rows.map((r,i)=>{
   const g=by.get(ov89Key(r)),guideState=ov122GuideState(r);return '<tr'+(guideMode&&selected.has(r.id)?' class="ov113-selected"':'')+'>'+ (guideMode?'<td><input type="checkbox" aria-label="'+esc(r.name+' '+r.color_code)+' 선택" data-pick="'+esc(r.id)+'" '+(selected.has(r.id)?'checked':'')+'></td>':'')+'<td><div class="ov96-product">'+ov120GuideThumbHTML(r,i,imageEntries[i].length>0)+'<div><strong>'+esc(r.name)+'</strong><small>'+esc(r.style_code)+'</small></div></div></td><td>'+esc([r.color_code,r.color].filter(Boolean).join(' · '))+'</td><td>'+esc(ov95ReleaseLabel(r))+'</td><td>'+(!g||g.total===null?'확인 필요':g.total+'개')+'</td><td><span class="ov89-tag ov122-guide-tag '+guideState+'">'+esc(OV122_GUIDE_STATES[guideState])+'</span>'+(guideMode&&r.guide?'<small class="ov89-guide-preview">'+esc(r.guide)+'</small>':'')+'</td><td><button data-edit="'+esc(r.id)+'">'+(guideMode?(write?'가이드 수정':'가이드 보기'):(write?'일정 수정':'보기'))+'</button>'+(!guideMode&&write&&guideState==='empty'?' <button data-delete="'+esc(r.id)+'" class="ov89-delete">제외</button>':'')+'</td></tr>';
  }).join('')+'</tbody></table>':'<div class="ov89-empty">'+(!loaded?'발매 목록을 불러오지 못했습니다. 새로고침해주세요.':baseScope().length||filter? '현재 검색·작성 상태 조건에 해당하는 상품이 없습니다.':esc(season)+' '+wave+'차 발매에 등록된 상품이 없습니다.'+(!guideMode&&write?(seasonCount?' <br>ERP·샘플 목록에 '+seasonCount+'개 품번·컬러가 있습니다. 발매 상품 추가에서 선택해주세요.':' <br>이 시즌으로 등록된 상품이 없습니다. ERP 상품의 품번과 시즌을 확인해주세요.'):' <br>발매 일정 관리에서 해당 차수에 상품을 등록하면 표시됩니다.'))+'</div>';
  const paintGuideThumb=node=>{
   const i=Number(node.dataset.guideThumb),row=rows[i],entries=imageEntries[i];
   if(!row||!entries?.length||!current()||!node.isConnected)return;
   void ov58Paint(node,row,()=>current()&&node.isConnected,entries);
  };
  const thumbs=q('[data-results]').querySelectorAll('[data-guide-thumb]');
  if(typeof IntersectionObserver==='function'){
   const observer=new IntersectionObserver(items=>{for(const item of items)if(item.isIntersecting){observer.unobserve(item.target);paintGuideThumb(item.target)}},{rootMargin:'120px'});
   thumbObserver=observer;thumbs.forEach(node=>observer.observe(node));
  }else thumbs.forEach(paintGuideThumb);
  sync();
 }
 function renderRelease(){
  const waveRows=records.filter(r=>r.season===season),waves=[0,...ov96Waves(waveRows.map(r=>r.wave))];
  q('[data-wave-tabs]').innerHTML=waves.map(w=>'<button type="button" data-wave-tab="'+w+'" aria-pressed="'+(w===wave)+'"><span>'+(w?w+'차'+(w>4?' (기존)':''):'전체 차수')+'</span><strong>'+waveRows.filter(r=>!w||Number(r.wave)===w).length+'</strong></button>').join('');
  const base=baseScope(),stages=base.map(r=>({r,stage:currentStage(r)})),stagesCount=k=>stages.filter(x=>ov103StageMatch(x.r,x.stage,k)).length;
  const readiness=base.map(readinessFor),buckets=base.map(bucketFor),total=base.length,ready=buckets.filter(k=>k==='ready').length,percent=total?Math.round(ready*100/total):0;
  const shotAvailable=loaded&&!!progress;
  q('[data-overview]').innerHTML=shotAvailable?'<strong>'+ready+'</strong><span> / '+total+'개</span>':'<span>현황 조회 필요</span>';
  const detailSummary=ov118DetailSummary(base),detailCounts=detailSummary.counts,webAvailable=loaded&&detailSummary.available;
  q('[data-web-overview]').innerHTML=webAvailable?'<strong>'+detailSummary.done+'</strong><span> / '+total+'개</span>':'<span>현황 조회 필요</span>';
  const webTrack=q('[data-web-progress]');
  webTrack.setAttribute('aria-valuemin','0');webTrack.setAttribute('aria-valuemax','100');
  if(webAvailable){webTrack.setAttribute('aria-valuenow',String(detailSummary.percent));webTrack.setAttribute('aria-valuetext',detailSummary.done+' / '+total+'개'+(detailCounts.unknown?' · '+detailCounts.unknown+'개 확인 필요':''))}
  else{webTrack.removeAttribute('aria-valuenow');webTrack.setAttribute('aria-valuetext','현황 조회 필요')}
  q('[data-web-fill]').style.width=(webAvailable?detailSummary.percent:0)+'%';
  q('[data-web-percent]').textContent=webAvailable?detailSummary.percent+'%':'—';
  q('[data-web-summary]').innerHTML=loaded?[
   ['external','웹디 상세페이지 제작 요청'],['review','시안 검수'],['changes','수정 요청'],['done','제작 완료'],['none','미체크'],...(detailCounts.ready?[['ready','전달 준비']]:[]),...(detailCounts.internal?[['internal','내부 작업 중']]:[]),...(detailCounts.unknown?[['unknown','확인 필요']]:[])
  ].filter(([k])=>webAvailable||k==='unknown').map(([k,name])=>'<button type="button" data-web-filter="'+k+'" aria-pressed="'+(detailStatusFilter===k)+'"><span>'+esc(name)+'</span><strong>'+detailCounts[k]+'</strong></button>').join(''):'';

  const handoffCounts=ov128HandoffSummary(base,handoffKind),avail=handoffAvailability();
  q('[data-handoff]').innerHTML=Object.entries(OV128_HANDOFF).filter(([k])=>k==='handoff'||handoffCounts[k]||detailStatusFilter===k).map(([k,label])=>{
   const enabled=k==='handoff'?avail.verified:avail.base;
   const hint=k==='handoff'?'최신 촬영본 컨펌 및 이전 수정 반영 확인 완료 · 웹디 제작 요청 전':'기존 수동 컨펌 기록 · 실제 촬영본 검수 승인 미등록';
   return '<button type="button" data-handoff-key="'+k+'" aria-pressed="'+(detailStatusFilter===k)+'" title="'+esc(hint)+'" '+(!enabled||busy?'disabled':'')+'><span>'+esc(label)+'</span><strong>'+(enabled?handoffCounts[k]:'—')+'</strong></button>';
  }).join('');
  const detailOptions={all:'전체',...OV128_HANDOFF,...OV115_DETAIL,...(detailCounts.unknown?{unknown:'확인 필요'}:{})};
  if(!Object.hasOwn(detailOptions,detailStatusFilter))detailStatusFilter='all';
  q('[data-detail-filter]').innerHTML=Object.entries(detailOptions).map(([k,label])=>'<option value="'+k+'">'+esc(label)+' ('+(k==='all'?base.length:Object.hasOwn(OV128_HANDOFF,k)?((k==='handoff'?avail.verified:avail.base)?handoffCounts[k]:'조회 필요'):detailCounts[k])+')</option>').join('');
  q('[data-detail-filter]').value=detailStatusFilter;
  q('[data-overview-fill]').style.width=(shotAvailable?percent:0)+'%';const shotTrack=q('[data-overview-progress]');shotTrack.setAttribute('aria-valuemin','0');shotTrack.setAttribute('aria-valuemax','100');if(shotAvailable){shotTrack.setAttribute('aria-valuenow',String(percent));shotTrack.setAttribute('aria-valuetext',ready+' / '+total+'개')}else{shotTrack.removeAttribute('aria-valuenow');shotTrack.setAttribute('aria-valuetext','현황 조회 필요')}q('[data-overview-percent]').textContent=shotAvailable?percent+'%':'—';
  q('[data-status-tabs]').innerHTML=Object.entries(OV105_STATUS).map(([k,label])=>'<button type="button" data-status-tab="'+k+'" aria-pressed="'+(statusFilter===k)+'"><span>'+esc(label)+'</span><strong>'+(loaded?buckets.filter(b=>ov105Match(b,k)).length:'—')+'</strong></button>').join('');
  const stageLabels={...OV96_STAGE,reshoot:'추가 촬영'},labels={all:'전체',unassigned:'보정 작업 미등록',...OV98_STATUS,history:'이전 작업 이력'};
  const dropdown=(name,label,options,selected,count,enabled=true)=>'<label>'+esc(label)+'<select data-'+name+' '+(!enabled?'disabled':'')+'>'+Object.entries(options).map(([k,v])=>'<option value="'+k+'" '+(selected===k?'selected':'')+'>'+esc(v)+(k==='all'?'':' ('+count(k)+')')+'</option>').join('')+'</select></label>';
  q('[data-stats]').innerHTML=dropdown('stage-select','촬영·컨펌 상세',stageLabels,stageFilter,stagesCount);
  q('[data-internal-filters]').innerHTML=dropdown('internal-select','촬영본 내부 보정',OV96_INTERNAL,internalFilter,k=>stages.filter(x=>internalFor(x.r)===k).length);
  q('[data-correction-filters]').innerHTML=dropdown('correction-select','보정 작업',labels,correctionFilter,k=>base.filter(r=>correctionFor(r)===k).length,!!correctionWork);
  const active=[stageFilter,internalFilter,correctionFilter].filter(k=>k!=='all').length;
  q('[data-active-filters]').textContent=active?active+'개 적용':'';
  const rows=scope(),by=lookup(),pages=Math.max(1,Math.ceil(rows.length/30));page=Math.max(0,Math.min(page,pages-1));
  if(write){const ids=new Set(rows.map(r=>r.id));selected=new Set([...selected].filter(id=>ids.has(id)))}
  const visible=rows.slice(page*30,page*30+30),done=r=>!!(ov89Text(r.guide)||(r.images||[]).length);
  if(thumbObserver){thumbObserver.disconnect();thumbObserver=null}
  q('[data-results]').innerHTML=rows.length?'<table class="ov89-table ov96-table"><thead><tr>'+(write?'<th class="ov104-check"><input type="checkbox" data-bulk-page aria-label="현재 페이지 전체 선택"></th>':'')+'<th class="ov100-progress-col">진행 체크</th><th>상품명 / 품번</th><th>컬러</th><th>발매</th><th>보유</th><th>스튜디오 촬영·컨펌</th><th class="ov115-detail-col">웹디 / 상세페이지</th><th>다음 업무 / 상세</th><th>관리</th></tr></thead><tbody>'+visible.map((r,i)=>{
   const g=by.get(ov89Key(r)),stage=currentStage(r),work=workFor(r),internal=internalFor(r),thumb=g?.rows.find(x=>x.image_url),readiness=readinessFor(r),deadline=ov102Deadline(r),extra=ov103Extra(r,stage);
   const shotText=extra.active?extra.label:stage.shot?'촬영 완료':stage.key==='shooting'?'촬영 진행 중':stage.key==='unknown'?'확인 필요':'촬영 준비';
   const shotKey=extra.active?'reshoot':stage.shot?'final':stage.key==='shooting'?'shooting':stage.key==='unknown'?'unknown':'ready';
   const bucket=bucketFor(r),isFinal=bucket==='ready',handoff=handoffKind(r);
   const safeDelete=!!correctionWork&&extra.supported&&extra.status==='none'&&!done(r)&&stage.key==='ready'&&internal==='none'&&!r.ov96_work_note&&!work.current&&!work.previous&&['none','unknown'].includes(ov115DetailKey(r));
   return '<tr'+(write&&selected.has(r.id)?' class="ov104-selected"':'')+'>'+(write?'<td class="ov104-check"><input type="checkbox" data-bulk-pick="'+esc(r.id)+'" aria-label="'+esc(r.style_code+' '+r.color_code)+' 선택" '+(selected.has(r.id)?'checked':'')+'></td>':'')+'<td class="ov100-progress-col"><button type="button" class="ov100-progress-btn '+(isFinal?'is-final':'')+'" data-track="'+esc(r.id)+'" aria-label="'+esc(r.style_code+' '+r.color_code+' 진행 현황')+'"><span aria-hidden="true">'+(isFinal?'☑':'☐')+'</span> '+(write?'진행 체크':'현황 보기')+'</button></td><td><div class="ov96-product"><div class="ov96-thumb" '+(thumb?'data-thumb="'+i+'"':'')+'><span>이미지 없음</span></div><div><strong>'+esc(r.name)+'</strong><small>'+esc(r.style_code)+'</small></div></div></td><td>'+esc([r.color_code,r.color].filter(Boolean).join(' · '))+'</td><td><strong class="ov96-date">'+esc(ov95ReleaseLabel(r))+'</strong><small>'+esc(r.wave)+'차 발매</small>'+(deadline&&deadline.days<=7&&!isFinal?'<small class="ov102-deadline">'+esc(deadline.label)+'</small>':'')+'</td><td>'+(!g||g.total===null?'확인 필요':g.total+'개')+'</td><td>'+ov96StatusTag(isFinal?'final':bucket==='correction'?'changes':bucket==='prep'?'ready':bucket,OV105_STATUS[bucket])+(stage.manualStatus?'<small>수동 기록 · 검수 이력 별도</small>':'')+(stage.rev?'<small>'+esc(ov91Round(stage.rev))+'</small>':'')+(extra.active&&!extra.registered?'<small>'+esc(extra.label)+'</small>':'')+(internal==='working'||internal==='done'?'<small>'+esc(OV96_INTERNAL[internal])+'</small>':internal==='check'?'<small>이전 내부 수정 기록</small>':'')+'</td><td class="ov115-detail-col">'+ov115DetailCell(r,write)+'</td><td class="ov102-next-cell">'+(isFinal?'<small>'+esc(handoff==='handoff'?'웹디 상세페이지 제작 요청':handoff==='manual_handoff'?'기존 컨펌 기록 · 웹디 전달 확인':'촬영 컨펌 완료')+'</small>':(work.current?'<div class="ov98-release-tag">'+ov98Tag(work.current)+'</div>':'')+'<small>'+esc(readiness.next)+'</small>'+(readiness.route?'<button type="button" data-ov102-next="'+esc(r.id)+'">'+esc(readiness.route==='track'?'현황 보기':readiness.route)+' ↗</button>':''))+(isFinal&&['partial','not_applied'].some(key=>['marketing','design'].some(team=>ov102Verification(r,stage,progress,verification,team)===key))?'<small class="ov89-error">이전 반영 기록에 부분·미반영 항목 있음</small>':'')+(r.ov96_work_note?'<small class="ov96-detail-text" title="'+esc(r.ov96_work_note)+'">'+esc(r.ov96_work_note)+'</small>':'')+'</td><td><div class="ov96-actions"><button data-edit="'+esc(r.id)+'">'+(write?'일정 수정':'일정 보기')+'</button>'+(write&&safeDelete?'<button data-delete="'+esc(r.id)+'" class="ov89-delete">제외</button>':'')+'</div></td></tr>';
  }).join('')+'</tbody></table><div class="ov96-pagination"><span>'+rows.length+'개 중 '+(page*30+1)+'–'+Math.min(rows.length,(page+1)*30)+'개</span><button data-page-prev '+(!page?'disabled':'')+'>이전</button><strong>'+(page+1)+' / '+pages+'</strong><button data-page-next '+(page+1>=pages?'disabled':'')+'>다음</button></div>':'<div class="ov89-empty">'+(!loaded?'발매 목록을 불러오지 못했습니다.':waveRows.length?'선택한 조건의 상품이 없습니다.':'이 시즌의 발매 상품이 없습니다.')+'</div>';
  const loadThumb=async node=>{
   if(!current()||!node.isConnected)return;
   const row=visible[Number(node.dataset.thumb)],path=by.get(ov89Key(row))?.rows.find(x=>x.image_url)?.image_url;
   if(!path)return;
   try{const url=await ov58Resolve({source:'upload',src:path});if(!url||!current()||!node.isConnected)return;const img=document.createElement('img');img.alt='상품 도식화';img.loading='lazy';img.decoding='async';img.onerror=()=>{if(img.isConnected)node.textContent='이미지 없음'};img.src=url;node.replaceChildren(img)}catch{}
  };
  if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);void loadThumb(e.target)}});thumbObserver=observer;q('[data-results]').querySelectorAll('[data-thumb]').forEach(node=>observer.observe(node));}else q('[data-results]').querySelectorAll('[data-thumb]').forEach(node=>void loadThumb(node));
 }
 function addBulkRows(rows){
  if(new Set([...selected,...rows.map(r=>r.id)]).size>OV104_MAX){say('한 번에 최대 '+OV104_MAX+'개까지 선택할 수 있습니다. 필터를 좁혀주세요.',true);return false}
  for(const r of rows)selected.add(r.id);return true;
 }
 function openBulk(initialAction='',onlyRow=null,detailMode=false){
  if(!current()||busy||!write||guideMode||!loaded)return;
  const scoped=scope(),chosen=onlyRow?[onlyRow]:scoped.filter(r=>selected.has(r.id)),picked=chosen.length?chosen:scoped;
  if(!picked.length||picked.length>OV104_MAX||(!progress&&!picked.some(r=>ov115DetailKey(r)!=='unknown')))return;
  const webOnly=!!onlyRow||detailMode;
  if(webOnly&&!picked.some(r=>ov115DetailKey(r)!=='unknown'))return;
  const {d,q:el,close,setBusy}=ov89Dialog(webOnly?'웹디 상세페이지 상태 변경':'진행 상태 일괄 변경','<div class="ov104-dialog-main"><div class="ov104-dialog-controls"><label>변경할 상태<select data-bulk-action><option value="">상태를 선택하세요</option>'+Object.entries(webOnly?{'웹디 · 상세페이지 제작':OV115_ACTIONS}:OV105_GROUPS).map(([group,items])=>'<optgroup label="'+esc(group)+'">'+Object.entries(items).map(([k,label])=>'<option value="'+k+'">'+esc(label)+'</option>').join('')+'</optgroup>').join('')+'</select></label><strong>'+esc(season)+' '+(wave?wave+'차':'전체 차수')+' · '+(chosen.length?'선택':'현재 목록')+' '+picked.length+'개</strong></div><p class="ov89-help">'+(webOnly?'상세페이지 상태만 변경합니다. 촬영·컨펌 기록과 재고는 그대로 유지됩니다.':'스튜디오: 촬영 자료 전달·제품 촬영·보정. 웹디: 촬영본 확정 및 내부 보정 후 상세페이지 제작 요청. 각 상태는 독립적으로 기록하며 컨펌·재고를 자동 변경하지 않습니다.')+'</p><div data-bulk-preview class="ov104-preview"></div><p data-bulk-msg role="status" aria-live="polite"></p><div class="ov89-dialog-footer ov104-footer"><button data-bulk-close>닫기</button><button class="primary" data-bulk-save disabled>변경 저장</button></div></div>');
  d.classList.add('ov104-dialog');
  const alive=()=>current()&&d.isConnected;
  let working=false,finished=false,plans=[];
  const resultLabel={change:'변경 예정',skip:'제외',success:'저장 완료',failed:'재확인 필요',stopped:'미실행',waiting:'대기'};
  function preview(results=null){
   if(!alive())return;
   const action=el('[data-bulk-action]').value;
   if(!results)plans=picked.map(r=>webOnly?ov115DetailPlan(r,action):ov104BatchPlan(r,currentStage(r),action,correctionWork?workFor(r):null,internalFor(r)));
   const n=plans.filter(p=>p.kind==='change').length;
   const list=plans.map((p,i)=>{const r=p.row,res=results?.[i],kind=res?.kind||p.kind,reason=res?.reason||p.reason||'';
    return '<tr><td><strong>'+esc(r.name)+'</strong><small>'+esc(r.style_code+' · '+(r.color_code||r.color||'')+' · '+r.season+' '+r.wave+'차')+'</small></td><td>'+esc(p.old)+'</td><td>'+esc(OV104_ACTIONS[action]||'—')+'</td><td><span class="ov104-result '+kind+'">'+esc(resultLabel[kind])+'</span>'+(reason?'<small>'+esc(reason)+'</small>':'')+'</td></tr>';
   }).join('');
   el('[data-bulk-preview]').innerHTML=(!action&&!results?'<p>변경할 상태를 선택하면 대상 상품별 변경 가능 여부를 확인할 수 있습니다.</p>':'<div class="ov104-preview-summary"><strong>'+n+'개 변경 대상</strong><span>'+ (plans.length-n)+'개 제외</span></div><div class="ov104-preview-scroll"><table class="ov89-table"><thead><tr><th>상품 / 품번·컬러</th><th>현재 상태</th><th>변경 상태</th><th>처리</th></tr></thead><tbody>'+list+'</tbody></table></div>');
   el('[data-bulk-save]').disabled=working||finished||!action||!n;
   if(!results&&!working&&!finished){el('[data-bulk-save]').textContent=n?n+'개 변경 저장':'변경 저장';el('[data-bulk-msg]').textContent=''}
  }
  el('[data-bulk-action]').onchange=()=>{if(!working&&!finished)preview()};
  el('[data-bulk-close]').onclick=()=>{if(!working)close()};
  el('[data-bulk-save]').onclick=async()=>{
   if(working||finished||!alive()||!write||!plans.some(p=>p.kind==='change'))return;
   working=true;setBusy(true);busy=true;sync();el('[data-bulk-action]').disabled=true;el('[data-bulk-save]').disabled=true;el('[data-bulk-close]').disabled=true;
   const n=plans.filter(p=>p.kind==='change').length;el('[data-bulk-msg]').textContent='저장 중 0 / '+n+'개';
   try{
    const results=await ov104ApplyBatch(plans,{
     alive,save:saveUpdate,
     latest:async r=>{const {data,error}=await db.from('ov91_result').select('revision').eq('release_id',r.id).order('revision',{ascending:false}).limit(1);if(error)throw Error(error.message);if(!Array.isArray(data)||data.length>1||!Number.isSafeInteger(Number(data[0]?.revision||0)))throw Error('최신 촬영본 조회 실패');return Number(data[0]?.revision||0)},
     onProgress:(done,total)=>{el('[data-bulk-msg]').textContent='저장 중 '+done+' / '+total+'개'}
    });
    if(!alive())return;
    const success=results.filter(x=>x.kind==='success').length,failed=results.filter(x=>x.kind==='failed'||x.kind==='stopped').length,skipped=results.filter(x=>x.kind==='skip').length;
    if(!onlyRow)selected=new Set(plans.filter((p,i)=>['failed','stopped'].includes(results[i].kind)).map(p=>p.row.id));
    finished=true;preview(results);
    el('[data-bulk-msg]').textContent='저장 완료 '+success+'개 · 제외 '+skipped+'개 · 재확인 필요 '+failed+'개'+(failed?' · 실패 항목은 목록을 새로고침한 후 다시 확인해주세요.':'');
    if(failed)el('[data-bulk-msg]').classList.add('ov89-error');
    await reload();
   }catch(e){if(alive()){finished=true;el('[data-bulk-msg]').textContent='작업 중 오류: '+(e.message||'저장 결과 확인 필요')+' · 이미 저장된 상품이 있을 수 있으니 새로고침해주세요.';el('[data-bulk-msg]').classList.add('ov89-error');await reload()}}
   finally{if(alive()){working=false;setBusy(false);busy=false;sync();el('[data-bulk-close]').disabled=false;el('[data-bulk-save]').disabled=true;el('[data-bulk-close]').textContent='결과 확인 및 닫기'}}
  };
  if(typeof initialAction==='string'&&Object.hasOwn(webOnly?OV115_ACTIONS:OV104_ACTIONS,initialAction))el('[data-bulk-action]').value=initialAction;
  preview();
 }
 function openTrack(record){
  if(!current()||busy)return;
  const stage=currentStage(record),work=workFor(record),internal=internalFor(record),linked=!!(work.current||work.previous),supported=Object.hasOwn(record,'ov96_internal_status'),canSave=write&&supported&&!!progress&&stage.key!=='unknown';
  const canShoot=canSave&&stage.rev===null;
  const extra=ov103Extra(record,stage),canExtra=canSave&&extra.supported;
  const extraRoute=ov103ExtraRoute(record,stage,progress);
  const extraChoices=Object.entries(OV103_EXTRA).map(([v,label])=>'<option value="'+v+'" '+(v===extra.status?'selected':'')+' '+(v==='done'&&extra.status==='none'?'disabled':'')+'>'+esc(label)+'</option>').join('');
  const storedShoot=OV96_SHOOT[record.ov96_shoot_status]?record.ov96_shoot_status:'auto';
  const storedInternal=linked?(['working','done'].includes(internal)?internal:'none'):['working','done'].includes(record.ov96_internal_status)?record.ov96_internal_status:'none';
  const choices=Object.entries(OV96_SHOOT).map(([v,label])=>'<option value="'+v+'" '+(storedShoot===v?'selected':'')+'>'+esc(label)+'</option>').join('');
  const {d,q:el,close,setBusy}=ov89Dialog('촬영·컨펌 진행 현황','<div class="ov89-detail"><strong>'+esc(record.name)+'</strong><small>'+esc([record.style_code,record.color_code,record.color].filter(Boolean).join(' · '))+' / '+esc(record.season)+' '+record.wave+'차 발매</small></div><div class="ov96-track-summary">'+ov96StatusTag(stage.key,OV96_STAGE[stage.key])+'<span>'+esc(stage.detail)+'</span></div><div class="ov89-form-grid"><label>스튜디오 촬영 진행 (수동)<select data-shoot '+(!canShoot?'disabled':'')+'>'+choices+'</select></label><label>촬영본 내부 보정<select data-internal-state '+(!canSave||linked?'disabled':'')+'>'+Object.entries(OV96_INTERNAL).filter(([v])=>['none','working','done'].includes(v)).map(([v,label])=>'<option value="'+v+'" '+(storedInternal===v?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label></div><section class="ov103-extra-panel"><label>추가 촬영 <select data-extra-status '+(!canExtra?'disabled':'')+'>'+extraChoices+'</select></label><small>'+(!extra.supported?'V103 SQL 적용 후 사용 가능합니다.':extra.active?esc(extra.label)+(extra.registered?' · 요청 이후 새 촬영본이 등록되었습니다.':' · 신규 촬영본 등록 전까지 이미지 준비 완료에서 제외됩니다.'):'기존 컨펌 이력을 유지하면서 추가 촬영을 별도 관리합니다.')+'</small></section>'+(linked?'<p class="ov98-callout">보정 작업 이력이 연결되어 있습니다. 내부 수정 상태는 검수 상세의 보정 작업 관리에서 변경해주세요. '+ov98Tag(work.current||work.previous)+'</p>':'')+'<p class="ov89-help">촬영본 등록 후 컨펌 상태는 실제 검수 기록에서 자동 반영됩니다. 기존 PPT·외부 컨펌 기록은 촬영본 등록 전 수동 체크로 분류할 수 있습니다. 수동 기록은 실제 검수 승인 이력을 생성하지 않습니다.</p>'+(internal==='check'?'<p class="ov89-error">촬영본이 변경되었거나 현황을 확인해야 합니다. 내부 수정 상태를 다시 확인하고 저장해주세요.</p>':'')+'<details class="ov105-memo" '+(record.ov96_work_note?'open':'')+'><summary>진행 메모 (선택)</summary><textarea data-work-note rows="3" maxlength="2000" placeholder="필요할 때만 입력하세요." '+(!canSave?'readonly':'')+'>'+esc(record.ov96_work_note||'')+'</textarea></details><p data-msg role="status">'+(!supported?'V96 SQL을 먼저 적용해주세요.':!progress||stage.key==='unknown'?'현황 조회 후 체크할 수 있습니다.':'')+'</p><div class="ov89-dialog-footer">'+(stage.route?'<button data-jump>관련 업무 열기</button>':'')+(extra.active?'<button data-extra-jump>'+esc(extraRoute)+'</button>':'')+(linked?'<button data-work-jump>보정 작업 이력 열기</button>':'')+(canSave?'<button class="primary" data-track-save>저장하기</button>':'')+'</div>');
  let working=false;const alive=()=>current()&&d.isConnected;
  if(el('[data-jump]'))el('[data-jump]').onclick=()=>{if(working)return;ov96WorkJump={page:stage.route,season:record.season,wave:record.wave,search:record.style_code};close();show(stage.route)};
  if(el('[data-extra-jump]'))el('[data-extra-jump]').onclick=()=>{if(working)return;if(extraRoute==='촬영 결과 관리')ov96WorkJump={page:extraRoute,season:record.season,wave:record.wave,search:record.style_code,releaseId:record.id};close();show(extraRoute)};
  if(linked)el('[data-work-jump]').onclick=()=>{if(working)return;const dest=work.current?(work.current.team==='design'?'디자인 2차 컨펌':'마케팅 1차 컨펌'):(stage.route==='마케팅 1차 컨펌'||stage.route==='디자인 2차 컨펌'?stage.route:'마케팅 1차 컨펌');ov96WorkJump={page:dest,season:record.season,wave:record.wave,search:record.style_code};close();show(dest)};
  if(canSave)el('[data-track-save]').onclick=async()=>{
   if(working||!alive())return;const shoot=canShoot?el('[data-shoot]').value:storedShoot,state=el('[data-internal-state]').value,note=el('[data-work-note]').value.trim();
   if(!Object.hasOwn(OV96_SHOOT,shoot)||!['none','working','done'].includes(state)||note.length>2000)return;
   let extraPatch={};
   if(canExtra){
    const next=el('[data-extra-status]').value;
    try{extraPatch=ov103ExtraPayload(record,stage,next)}catch(e){el('[data-msg]').textContent=e.message;return}
    if(extra.active&&next==='none'&&!confirm('추가 촬영 작업을 취소할까요? 기존 촬영·컨펌 기록은 유지되며, 그 기록을 기준으로 준비 상태가 다시 계산됩니다.'))return;
   }
   working=true;setBusy(true);d.querySelectorAll('button,input,select,textarea').forEach(x=>x.disabled=true);
   try{
    // Check the latest stored result again when changing the additional-shooting state.
    // Do not treat an already existing (but recently added) result as a new shoot.
    if(Object.keys(extraPatch).length){
     const {data,error}=await db.from('ov91_result').select('revision').eq('release_id',record.id).order('revision',{ascending:false}).limit(1);
     if(error)throw Error(error.message);
     if(!Array.isArray(data)||data.length>1||Number(data[0]?.revision||0)!==(stage.rev||0))throw Error('촬영본이 변경되었습니다. 창을 닫고 진행 현황을 새로고침해주세요.');
     if(!alive())return;
    }
    await saveUpdate(record,{ov96_shoot_status:shoot,ov96_work_note:note,...extraPatch,...(!linked?{ov96_internal_status:state,ov96_internal_revision:state==='none'?null:stage.rev}:{})});if(alive()){setBusy(false);close();await reload()}
   }
   catch(e){if(alive()){working=false;setBusy(false);d.querySelectorAll('button,select,textarea').forEach(x=>x.disabled=false);el('[data-shoot]').disabled=!canShoot;el('[data-internal-state]').disabled=linked;el('[data-extra-status]').disabled=!canExtra;el('[data-msg]').textContent='저장 실패: '+e.message}}
  };
 }
 async function reload(){
  const seq=++loadSeq;busy=true;sync();say('발매 목록을 조회하고 있습니다…');
  try{
   const active=()=>current()&&seq===loadSeq;
   const [r,i]=await Promise.all([ov89Read(active),ov60ReadRows(active)]);
   if(!active()||!r||!i)return;records=r;catalog=ov89Catalog(i);loaded=true;selected=new Set([...selected].filter(id=>r.some(x=>x.id===id)));
   if(initial){season=ov94UpcomingSeason();initial=false;}
   progress=null;correctionWork=null;verification={marketing:null,design:null};
   if(!guideMode){
    try{
     progress=await ov96ReadProgress(season,active);if(!active())return;
     say('촬영·컨펌 현황을 조회하고 있습니다…');
     const parts=await Promise.allSettled([
      ov98ReadLatest(records.filter(x=>x.season===season).map(x=>x.id),active),
      ov101ReadSummary([...progress.marketing.values()],'marketing',active),
      ov101ReadSummary([...progress.design.values()],'design',active)
     ]);
     if(!active())return;
     const failure=[];
     const schemaMissing=records.some(r=>r.season===season&&!ov103Extra(r,currentStage(r)).supported);
     if(schemaMissing)failure.push('추가 촬영 상태 (V103 SQL 확인)');
     if(parts[0].status==='fulfilled'&&parts[0].value)correctionWork=parts[0].value;else{correctionFilter='all';failure.push('보정 작업')}
     for(const [i,team] of [[1,'marketing'],[2,'design']]){
      if(parts[i].status==='fulfilled'&&parts[i].value)verification[team]=parts[i].value;else failure.push(team==='marketing'?'마케팅 반영 현황':'디자인 반영 현황');
     }
     say(failure.length?failure.join(' · ')+' 조회 실패 · 세부 이력은 새로고침 후 확인해주세요.':'',!!failure.length);
    }
    catch(e){if(!active())return;say('진행 현황 조회 실패: '+e.message+' · 발매 목록은 조회 가능하며 상태는 확인 필요로 표시됩니다.',true)}
   }else say('');
  }catch(e){if(current())say('조회 실패: '+e.message+' (V89 SQL 설치 여부를 확인해주세요.)',true);records=[];catalog=[];progress=null;loaded=false;}
  finally{if(current()&&seq===loadSeq){busy=false;render()}}
 }
 async function saveUpdate(record,payload){
  const {data,error}=await db.from('ov89_release').update(payload).eq('id',record.id).eq('updated_at',record.updated_at).select('*').maybeSingle();
  if(error)throw Error(error.message);if(!data)throw Error('다른 사용자가 변경한 내용이 있습니다. 닫고 새로고침해주세요.');return data;
 }
 function openAdd(){
  if(!current()||busy||!write||!loaded)return;
  const registered=new Set(records.map(ov89Key)),chosen=new Set();
  const {d,q,close,setBusy}=ov89Dialog('발매 상품 추가','<div class="ov89-form-grid"><label>발매 차수<select data-wave>'+ov89Waves(wave>=1&&wave<=4?wave:1)+'</select></label><label>발매 예정일<input type="date" data-date></label></div><input data-find type="search" placeholder="품번 / 상품명 / 컬러 검색" aria-label="상품 검색"><p class="ov89-help">'+esc(season)+' · 보유 수량 0인 상품도 선택할 수 있습니다.</p><div data-candidates class="ov89-candidates"></div><p data-msg role="status"></p><div class="ov89-dialog-footer"><button class="primary" data-save>선택 상품 등록</button></div>');
  let working=false;const alive=()=>current()&&d.isConnected;
  function candidates(){
   const term=q('[data-find]').value.trim().toUpperCase(),rows=catalog.filter(g=>g.season===season&&!registered.has(g.key)&&[g.name,g.style_code,g.color,g.color_code].join(' ').toUpperCase().includes(term));
   q('[data-candidates]').innerHTML=rows.length?rows.slice(0,300).map(g=>'<label class="ov89-candidate"><input type="checkbox" data-key="'+esc(g.key)+'" '+(chosen.has(g.key)?'checked':'')+'><span><strong>'+esc(g.name||g.style_code)+'</strong><small>'+esc([g.style_code,g.color_code,g.color].filter(Boolean).join(' · '))+'</small></span><small>'+ (g.total===null?'수량 확인':g.total+'개')+'</small></label>').join(''):'<div class="ov89-empty">추가할 상품이 없습니다.</div>';
   q('[data-msg]').textContent=chosen.size+'개 선택'+(rows.length>300?' · 검색으로 나머지 상품 확인':'');q('[data-save]').disabled=!chosen.size||working;
  }
  q('[data-find]').oninput=candidates;
  q('[data-candidates]').onchange=e=>{const key=e.target.dataset.key;if(!key)return;if(e.target.checked)chosen.add(key);else chosen.delete(key);candidates()};
  q('[data-save]').onclick=async()=>{
   if(working||!alive()||!chosen.size)return;working=true;setBusy(true);for(const e of d.querySelectorAll('input,select,button'))e.disabled=true;
   try{
    const items=catalog.filter(g=>chosen.has(g.key)).map(g=>({season:g.season,wave:Number(q('[data-wave]').value),release_date:q('[data-date]').value||null,style_code:g.style_code,color_key:g.color_key,color_code:g.color_code,color:g.color,name:g.name||g.style_code}));
    if(items.some(x=>!Number.isInteger(x.wave)||x.wave<1||x.wave>4))throw Error('발매 차수는 1~4차만 선택할 수 있습니다.');
    if(items.length>300)throw Error('한 번에 최대 300개까지 등록할 수 있습니다.');
    const {error}=await db.from('ov89_release').insert(items);if(error)throw Error(error.message);
    if(alive()){wave=items[0].wave;setBusy(false);close();await reload()}
   }catch(e){if(alive()){q('[data-msg]').textContent='등록 실패: '+e.message;working=false;setBusy(false);for(const el of d.querySelectorAll('input,select,button'))el.disabled=false}}
  };candidates();
 }
 function openEdit(record){
  if(!current()||busy)return;
  const {d,q,close,setBusy}=ov89Dialog(guideMode?'촬영 가이드':'발매 일정', '<div class="ov89-detail'+(guideMode?' ov120-guide-detail':'')+'">'+(guideMode?'<div class="ov96-thumb ov120-guide-detail-image" data-guide-product-image><span>이미지 없음</span></div>':'')+'<div><strong>'+esc(record.name)+'</strong><small>'+esc([record.style_code,record.color_code,record.color].filter(Boolean).join(' · '))+'</small></div></div>'+
   (guideMode?'<label class="ov89-field">스튜디오 촬영 요청 사항<textarea data-guide rows="8" maxlength="4000" placeholder="예: 정면·후면 / 로고 확대 / 컬러 및 원단 참고사항" '+(write?'':'readonly')+'>'+esc(record.guide)+'</textarea></label><div class="ov89-refs" data-refs></div>'+(write?'<label class="ov89-field">참고 이미지 첨부 (최대 3장, 장당 5MB)<input type="file" data-file accept="image/jpeg,image/png,image/webp" multiple></label>':''):'<div class="ov89-form-grid"><label>발매 차수<select data-wave '+(write?'':'disabled')+'>'+ov89Waves(record.wave)+'</select></label><label>발매 예정일<input type="date" data-date value="'+esc(record.release_date||'')+'" '+(write?'':'disabled')+'></label></div>'+(record.release_period?'<p class="ov89-help">스타일시트 예정: '+esc(record.release_period)+'</p>':''))+
   '<p data-msg role="status"></p>'+(write?'<div class="ov89-dialog-footer"><button class="primary" data-save>저장하기</button></div>':''));
  let working=false,kept=[...(record.images||[])],files=[],objectURLs=[];
  const alive=()=>current()&&d.isConnected;
  d.addEventListener('close',()=>{for(const url of objectURLs)URL.revokeObjectURL(url)});
  if(guideMode){
   const entries=ov120GuideImages(lookup().get(ov89Key(record)));
   const thumb=q('[data-guide-product-image]');
   if(thumb&&entries.length)void ov58Paint(thumb,record,()=>alive()&&thumb.isConnected,entries);
   const renderRefs=()=>{
    q('[data-refs]').innerHTML=kept.map((path,i)=>'<div><img data-existing="'+i+'" alt="참고 이미지 '+(i+1)+'"><small>참고 '+(i+1)+'</small>'+(write?'<button data-remove-existing="'+i+'">삭제</button>':'')+'</div>').join('')+files.map((file,i)=>'<div><img src="'+esc(file.url)+'" alt="추가 이미지"><small>추가 예정</small><button data-remove-file="'+i+'">삭제</button></div>').join('');
    [...q('[data-refs]').querySelectorAll('[data-existing]')].forEach(async img=>{const path=kept[Number(img.dataset.existing)];try{const {data,error}=await db.storage.from(OV89_BUCKET).createSignedUrl(path,300);if(!error&&data?.signedUrl&&alive()&&img.isConnected)img.src=data.signedUrl}catch{}});
   };
   q('[data-refs]').onclick=e=>{if(working||!write)return;const b=e.target.closest('button');if(!b)return;if(b.dataset.removeExisting!==undefined)kept.splice(Number(b.dataset.removeExisting),1);else if(b.dataset.removeFile!==undefined){files.splice(Number(b.dataset.removeFile),1)}renderRefs()};
   if(write)q('[data-file]').onchange=e=>{
    const add=[...e.target.files];e.target.value='';if(kept.length+files.length+add.length>3||add.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5242880||!f.size)){q('[data-msg]').textContent='JPG, PNG, WEBP만 최대 3장, 장당 5MB 이하로 첨부할 수 있습니다.';return}
    for(const f of add){const url=URL.createObjectURL(f);objectURLs.push(url);files.push({file:f,url})}q('[data-msg]').textContent='';renderRefs();
   };renderRefs();
  }
  if(write)q('[data-save]').onclick=async()=>{
   if(working||!alive())return;working=true;setBusy(true);for(const e of d.querySelectorAll('input,textarea,select,button'))e.disabled=true;
   const uploaded=[];let committed=false;
   try{
    let payload;
    if(guideMode){
     for(const x of files){const f=x.file,path=record.id+'/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type]);const {error}=await db.storage.from(OV89_BUCKET).upload(path,f,{contentType:f.type,upsert:false});if(error)throw Error(error.message);uploaded.push(path);if(!alive())throw Error('창이 닫혔습니다.')}
     payload={guide:q('[data-guide]').value.trim(),images:[...kept,...uploaded]};
    }else {const nextWave=Number(q('[data-wave]').value);if(!Number.isInteger(nextWave)||nextWave<1||(nextWave>4&&nextWave!==Number(record.wave)))throw Error('발매 차수는 1~4차만 선택할 수 있습니다.');payload={wave:nextWave,release_date:q('[data-date]').value||null};}
    const saved=await saveUpdate(record,payload);committed=true;
    if(guideMode){const removed=(record.images||[]).filter(p=>!kept.includes(p));if(removed.length)try{await db.storage.from(OV89_BUCKET).remove(removed)}catch{}}
    if(alive()){if(!guideMode)wave=saved.wave;setBusy(false);close();await reload()}
   }catch(e){if(!committed&&uploaded.length)try{await db.storage.from(OV89_BUCKET).remove(uploaded)}catch{}if(alive()){q('[data-msg]').textContent='저장 실패: '+e.message;working=false;setBusy(false);for(const el of d.querySelectorAll('input,textarea,select,button'))el.disabled=false}}
  };
 }
 q('[data-season]').onchange=e=>{season=e.target.value;selected.clear();page=0;if(guideMode)render();else{progress=null;void reload()}};
 q('[data-wave]').onchange=e=>{wave=Number(e.target.value);selected.clear();page=0;render();};
 q('[data-search]').oninput=e=>{filter=e.target.value;selected.clear();page=0;render();};
 if(!guideMode){
  if(write){
   q('[data-bulk-all]').onclick=()=>{if(!busy&&addBulkRows(scope()))render()};
   q('[data-bulk-clear]').onclick=()=>{if(!busy){selected.clear();render()}};
   q('[data-bulk-open]').onclick=()=>openBulk();
   q('[data-schedule-bulk]').onclick=()=>{
    const picked=scope().filter(r=>selected.has(r.id));
    if(!current()||busy||!loaded||!write||!picked.length||picked.length>OV104_MAX)return;
    ov114OpenSchedule({picked,scopeLabel:season+' '+(wave?wave+'차':'전체 차수'),current,save:saveUpdate,refresh:reload,selectionResult:(ids,moved)=>{
     selected=new Set(ids);if(moved)wave=moved;page=0;
    }});
   };
   q('[data-quick-next]').onclick=()=>openBulk(ov107Quick[statusFilter]);
   for(const sel of ['[data-web-action]','[data-web-alternate]'])q(sel).onclick=()=>{
    const button=q(sel);if(button.hidden||button.disabled)return;
    const rows=scope(),chosen=rows.filter(r=>selected.has(r.id)),targets=chosen.length?chosen:rows;
    const action=button.dataset.action||'';
    if(action&&!ov119WebQuick(targets).some(x=>x.action===action))return;
    openBulk(action,null,true);
   };
   q('[data-web-review]').onclick=()=>{
    if(!current()||busy||!loaded||!write)return;
    const rows=scope(),chosen=rows.filter(r=>selected.has(r.id)),targets=chosen.length?chosen:rows,eligible=ov129ReviewTargets(targets);
    if(!eligible.length||eligible.length>OV104_MAX)return;
    ov129OpenReview({targets:eligible,scopeLabel:season+' '+(wave?wave+'차':'전체 차수'),selectionLabel:chosen.length?'선택 상품':'현재 목록',excluded:targets.length-eligible.length,current,save:saveUpdate,refresh:reload,setParentBusy:value=>{busy=value;sync()},selectionResult:ids=>{selected=new Set(ids);page=0}});
   };
   q('[data-review-list]').onclick=()=>{if(busy||!wave||wave>4||!['marketing','design'].includes(statusFilter))return;const page=statusFilter==='design'?'디자인 2차 컨펌':'마케팅 1차 컨펌';ov96WorkJump={page,season,wave,search:filter,bulkReview:true};show(page)};
  }
  const resetDetail=()=>{stageFilter=internalFilter=correctionFilter='all'};
  q('[data-status-tabs]').onclick=e=>{const b=e.target.closest('[data-status-tab]');if(!b||busy)return;selected.clear();statusFilter=b.dataset.statusTab;resetDetail();page=0;render()};
  q('[data-filter-reset]').onclick=()=>{if(!busy){selected.clear();resetDetail();statusFilter=detailStatusFilter='all';page=0;render()}};
  q('[data-detail-filter]').onchange=e=>{if(busy)return;selected.clear();detailStatusFilter=e.target.value;if(Object.hasOwn(OV128_HANDOFF,detailStatusFilter)){statusFilter='all';resetDetail()}page=0;render()};
  q('[data-handoff]').onclick=e=>{
   const b=e.target.closest('[data-handoff-key]');if(!b||busy||!loaded)return;
   const key=b.dataset.handoffKey,avail=handoffAvailability();if(!Object.hasOwn(OV128_HANDOFF,key)||!(key==='handoff'?avail.verified:avail.base))return;
   selected.clear();detailStatusFilter=detailStatusFilter===key?'all':key;statusFilter='all';resetDetail();page=0;render();
  };
  q('[data-web-summary]').onclick=e=>{
   const b=e.target.closest('[data-web-filter]');if(!b||busy||!loaded)return;
   const key=b.dataset.webFilter;
   if(key!=='unknown'&&!Object.hasOwn(OV115_DETAIL,key))return;
   selected.clear();detailStatusFilter=detailStatusFilter===key?'all':key;
   statusFilter='all';resetDetail();page=0;render();
  };
  q('[data-date-sort]').onchange=e=>{dateSort=e.target.value;page=0;render()};
  q('[data-report]').onclick=()=>{
   if(busy||!current()||!loaded)return;
   const rows=scope(),by=lookup();if(!rows.length)return;
   try{
    const reviewText=(r,team)=>{const m=progress?.[team]?.get(String(r.id));return !progress?'확인 필요':!m?'검수 기록 없음':({approved:'승인 완료',pending:'확인 대기',changes:'추가 수정 요청'}[m.state]||'확인 필요')};
    const data=[['시즌','발매 차수','품번','상품명','색상코드','색상','발매 예정일','발매 예정 주차','보유 수량','촬영·컨펌 현황','추가 촬영 상태','촬영본 차수','마케팅 컨펌','디자인 컨펌','마케팅 최근 이전 요청 반영','디자인 최근 이전 요청 반영','촬영본 내부 보정','스튜디오·내부 보정 상태','촬영 진행 상태','웹디·상세페이지 제작 상태','다음 업무','진행 메모'],...rows.map(r=>{
     const st=currentStage(r),w=workFor(r),read=readinessFor(r),stock=by.get(ov89Key(r))?.total;
     return [r.season,Number(r.wave),r.style_code,r.name,r.color_code,r.color,r.release_date||'',r.release_period||'',stock??'확인 필요',OV96_STAGE[st.key]+(st.manualStatus?' (수동 기록)':''),ov103Extra(r,st).label,st.rev??'',reviewText(r,'marketing'),reviewText(r,'design'),st.rev?OV101_LABELS[ov102Verification(r,st,progress,verification,'marketing')]:st.key==='unknown'?'확인 필요':'촬영본 미등록',st.rev?OV101_LABELS[ov102Verification(r,st,progress,verification,'design')]:st.key==='unknown'?'확인 필요':'촬영본 미등록',OV96_INTERNAL[internalFor(r)],!correctionWork?'확인 필요':w.current?OV98_STATUS[w.current.status]:w.previous?'이전 이력 · '+OV98_STATUS[w.previous.status]:'미등록',OV105_STATUS[bucketFor(r)],ov115DetailLabel(r),bucketFor(r)==='ready'?'촬영 컨펌 완료':read.next,r.ov96_work_note||''];
    })];
    downloadWorkbook(xWorkbook(data,'발매 진행 현황',{freezeHeader:true,filter:true,columnWidths:[12,11,20,42,14,18,16,17,13,26,27,13,18,18,25,25,20,24,24,23,45,42]}),'OV_'+season+'_'+(wave?wave+'차':'전체차수')+'_발매진행현황_'+today()+'.xlsx');say(rows.length+'개 품번·컬러 현황 엑셀 다운로드 준비 완료.');
   }catch(e){say('엑셀 생성 실패: '+e.message,true)}
  };
  q('[data-wave-tabs]').onclick=e=>{const b=e.target.closest('[data-wave-tab]');if(!b||busy)return;selected.clear();wave=Number(b.dataset.waveTab);page=0;render()};
  q('[data-stats]').onchange=e=>{if(busy)return;selected.clear();stageFilter=e.target.value;page=0;render()};
  q('[data-correction-filters]').onchange=e=>{if(busy)return;selected.clear();correctionFilter=e.target.value;page=0;render()};
  q('[data-internal-filters]').onchange=e=>{if(busy)return;selected.clear();internalFilter=e.target.value;page=0;render()};
 }
 q('[data-refresh]').onclick=()=>void reload();
 if(!guideMode&&write)q('[data-add]').onclick=openAdd;
 if(guideMode){
  q('[data-guide-tabs]').onclick=e=>{
   const button=e.target.closest('[data-guide-tab]');if(!button||busy||!loaded||!Object.hasOwn(OV122_GUIDE_STATES,button.dataset.guideTab))return;
   guideFilter=button.dataset.guideTab;selected.clear();render();
  };
  if(write){
   q('[data-guide-all]').onclick=()=>{if(!busy&&addBulkRows(scope()))render()};
   q('[data-guide-clear]').onclick=()=>{if(!busy){selected.clear();render()}};
   q('[data-guide-bulk]').onclick=()=>{
    if(!current()||busy||!loaded)return;
    const target=ov121GuideTargets(scope(),selected),picked=target.rows;
    if(!picked.length||picked.length>OV104_MAX)return;
    ov113OpenGuides({picked,scopeLabel:season+' '+wave+'차 발매 · '+OV122_GUIDE_STATES[guideFilter],selectionLabel:target.selected?'선택':'현재 목록',current,save:saveUpdate,refresh:reload,selectionResult:(ids,failed)=>{selected=new Set(ids);if(!failed)guideFilter='all'}});
   };
  }
 }
 q('[data-results]').onchange=e=>{
  if(busy)return;
  if(!guideMode&&write){
   if(e.target.hasAttribute('data-bulk-page')){const visible=scope().slice(page*30,page*30+30);if(e.target.checked)addBulkRows(visible);else for(const r of visible)selected.delete(r.id)}
   else if(e.target.dataset.bulkPick){const r=scope().find(x=>String(x.id)===e.target.dataset.bulkPick);if(r){if(e.target.checked)addBulkRows([r]);else selected.delete(r.id)}}
   else return;
  }else if(guideMode){
   if(e.target.hasAttribute('data-select-all'))for(const r of scope()){if(e.target.checked)selected.add(r.id);else selected.delete(r.id)}
   else if(e.target.dataset.pick){if(e.target.checked)selected.add(e.target.dataset.pick);else selected.delete(e.target.dataset.pick)}
  }else return;
  render()
 };
 q('[data-results]').onclick=async e=>{
  if(busy||!current())return;const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-page-prev')){page=Math.max(0,page-1);render();return}
  if(b.hasAttribute('data-page-next')){page++;render();return}
  const r=records.find(r=>String(r.id)===(b.dataset.edit||b.dataset.delete||b.dataset.track||b.dataset.ov102Next||b.dataset.detailStatus));if(!r)return;
  if(b.dataset.ov102Next){const v=readinessFor(r);if(v.route==='track')openTrack(r);else if(v.route){if(v.route!=='스튜디오 발송·회수')ov96WorkJump={page:v.route,season:r.season,wave:r.wave,search:r.style_code,releaseId:r.id,verify:v.focusVerification};show(v.route)}return}
  if(b.dataset.detailStatus){if(write&&ov115DetailKey(r)!=='unknown')openBulk('',r);return}
  if(b.dataset.track){openTrack(r);return}
  if(b.dataset.edit)openEdit(r);
  else if(write&&b.dataset.delete&&confirm('발매 목록에서만 제외할까요? 실제 샘플 재고는 유지됩니다.')){
   busy=true;sync();try{const {data,error}=await db.from('ov89_release').delete().eq('id',r.id).eq('updated_at',r.updated_at).select('id').maybeSingle();if(error||!data)throw Error(error?.message||'가이드가 등록되었거나 다른 사용자가 변경했습니다.');await reload()}catch(e){say(e.message,true);busy=false;sync()}
  }
 };
 if(guideMode)q('[data-pdf]').onclick=async()=>{
  if(busy||!current()||!loaded)return;const target=ov121GuideTargets(scope(),selected),rows=target.rows;if(!rows.length)return;
  if(rows.length>100){say('한 번에 100개 상품 이하로 PDF를 생성해주세요. 검색 또는 선택으로 범위를 줄여주세요.',true);return}
  const blank=rows.filter(r=>ov122GuideState(r)==='empty').length,mode=q('[data-pdf-mode]').value==='detail'?'detail':'compact';
  if(blank&&!confirm((target.selected?'선택 ':'현재 목록 ')+rows.length+'개 중 가이드 미작성 '+blank+'개가 포함되어 있습니다. 미작성으로 표시하여 PDF를 다운로드할까요?'))return;
  busy=true;sync();say('PDF 생성 중…');
  try{const result=await ov89BuildGuidePDF(rows,lookup(),current,(i,n)=>say('PDF 생성 중… '+i+'/'+n),mode);if(current()){ov89Download(result.blob,'OV_'+season+'_'+wave+'차_촬영가이드_'+today()+'.pdf');say('PDF 다운로드 완료 · '+rows.length+'개 / '+result.pages+'페이지'+(result.unavailable?' · 상품 이미지 조회 실패 '+result.unavailable+'개 (PDF에 표시)':''),result.unavailable>0)}}catch(e){say('PDF 생성 실패: '+e.message,true)}finally{if(current()){busy=false;sync()}}
 };
 await reload();
}
// Client-generated A4 landscape PDF: the browser renders Korean text and images onto
// each page, then embeds the JPEG pages into a self-contained PDF. No external PDF service.
function ov89PDFBytes(pages){
 if(!pages.length)throw Error('출력할 페이지가 없습니다.');
 const enc=new TextEncoder(),chunks=[],offsets=[0];let length=0;
 function push(value){const bytes=typeof value==='string'?enc.encode(value):value;chunks.push(bytes);length+=bytes.length;}
 function obj(id,body){offsets[id]=length;push(id+' 0 obj\n');for(const part of body)push(part);push('\nendobj\n');}
 push('%PDF-1.4\n%OV89\n');
 obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
 obj(2,['<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>']);
 pages.forEach((page,i)=>{
  const id=3+i*3,w=841.89,h=595.28;
  obj(id,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Im0 '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>']);
  obj(id+1,['<< /Type /XObject /Subtype /Image /Width '+page.width+' /Height '+page.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+page.bytes.length+' >>\nstream\n',page.bytes,'\nendstream']);
  const content='q\n'+w+' 0 0 '+h+' 0 0 cm\n/Im0 Do\nQ\n';
  obj(id+2,['<< /Length '+enc.encode(content).length+' >>\nstream\n'+content+'endstream']);
 });
 const xref=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const out=new Uint8Array(length);let at=0;for(const chunk of chunks){out.set(chunk,at);at+=chunk.length}return out;
}
function ov89Wrap(ctx,text,width){
 const out=[];for(const paragraph of String(text??'').replace(/\r\n?/g,'\n').split('\n')){
  let line='';for(const char of paragraph){if(line&&ctx.measureText(line+char).width>width){out.push(line);line=char}else line+=char}out.push(line);
 }return out;
}
async function ov89Image(bucket,path){
 const {data,error}=await db.storage.from(bucket).download(path);if(error||!data)throw Error('참고 이미지 다운로드 실패');
 if(typeof createImageBitmap==='function')return await createImageBitmap(data);
 const url=URL.createObjectURL(data);try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
// V121 — PDF export follows the visible guide scope and supports compact two-up pages.
function ov121GuideTargets(rows,selected){
 const chosen=rows.filter(r=>selected.has(r.id));return {rows:chosen.length?chosen:rows,selected:chosen.length>0};
}
function ov121GuideFont(ctx,size,weight=400){ctx.font=weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif'}
function ov121GuideLayout(ctx,r,entries,compact){
 const width=compact?730:1488,headY=compact?114:110,bodyW=compact?width-32:710;
 ov121GuideFont(ctx,compact?26:30,700);const titles=ov89Wrap(ctx,r.name||r.style_code||'상품명 미등록',width-32);
 ov121GuideFont(ctx,20);const meta=ov89Wrap(ctx,[r.style_code,r.color_code,r.color,'발매 '+ov95ReleaseLabel(r)].filter(Boolean).join('  ·  '),width-32);
 const headEnd=headY+22+titles.length*(compact?32:37)+meta.length*27+12;
 const count=(entries.length?1:0)+(Array.isArray(r.images)?r.images.length:0);
 const imageH=compact?(count>2?390:count?300:62):Math.max(0,1050-headEnd-75);
 const requestY=compact?headEnd+48+imageH+62:headEnd+72;
 ov121GuideFont(ctx,24);const guide=ov89Wrap(ctx,ov89Text(r.guide)?r.guide:((r.images||[]).length?'촬영 참고 이미지를 확인해주세요.':'가이드 미작성'),bodyW);
 const capacity=Math.floor((1045-requestY)/33)+1;
 const parts=[];if(!compact){if(capacity<1||headEnd>510)throw Error((r.style_code||'상품')+' 상품 정보가 너무 길어 PDF에 표시할 수 없습니다.');for(let i=0;i<guide.length;i+=capacity)parts.push(guide.slice(i,i+capacity))}
 return {r,entries,compact,width,headY,headEnd,titles,meta,count,imageH,requestY,guide,capacity,parts,fits:compact&&count<=4&&capacity>=1&&guide.length<=capacity};
}
function ov121GuidePlan(ctx,rows,catalog,mode){
 const plan=[];let pair=[];const flush=()=>{if(pair.length===2)plan.push({kind:'compact',items:pair});else if(pair.length===1)plan.push({kind:'detail',items:[ov121GuideLayout(ctx,pair[0].r,pair[0].entries,false)]});pair=[]};
 for(const r of rows){
  const entries=ov120GuideImages(catalog.get(ov89Key(r)));
  if(mode==='compact'){
   const layout=ov121GuideLayout(ctx,r,entries,true);
   if(layout.fits){pair.push(layout);if(pair.length===2)flush();continue}
  }
  flush();plan.push({kind:'detail',items:[ov121GuideLayout(ctx,r,entries,false)]});
 }
 flush();return plan;
}
async function ov121GuideImage(entry){
 if(entry.source==='upload')return ov89Image('product-images',entry.src);
 const url=entry.source==='shop'?ov58ShopImage(entry.src):null;if(!url)throw Error('상품 사진 주소 확인 필요');
 // Only already linked official-store images. CORS failures remain visible as a placeholder.
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
  if(!response.ok)throw Error('공식몰 사진 조회 실패');const data=await response.blob();
  if(!['image/jpeg','image/png','image/webp'].includes(data.type)||data.size>15000000)throw Error('상품 사진 형식 확인 필요');
  if(typeof createImageBitmap==='function')return await createImageBitmap(data);
  const objectURL=URL.createObjectURL(data);try{const img=new Image();img.src=objectURL;await img.decode();return img}finally{URL.revokeObjectURL(objectURL)}
 }finally{clearTimeout(timer)}
}
async function ov121GuideAssets(layout,current,onUnavailable){
 const {r,entries}=layout,assets=[];
 try{
  if(entries.length){
   let product=null,remoteAttempts=0;
   for(const entry of entries){
    if(!current())throw Error('작업이 취소되었습니다.');
    if(entry.source==='shop'&&remoteAttempts++>=2)continue;
    try{const img=await ov121GuideImage(entry);if(!img)continue;product={img,label:({drawing:'도식화',model:'모델컷',product:'제품컷',official:'공식몰 사진'})[entry.kind]||'상품 사진'};break}catch{}
   }
   if(product)assets.push(product);else{assets.push({img:null,label:'상품 이미지 (조회 실패)'});onUnavailable()}
  }
  for(const [i,path] of (r.images||[]).entries()){
   if(!current())throw Error('작업이 취소되었습니다.');
   try{const img=await ov89Image(OV89_BUCKET,path);if(!img)throw Error('이미지 없음');assets.push({label:'촬영 참고 이미지 '+(i+1),img})}
   catch{throw Error((r.style_code||r.name||'상품')+' '+(r.color_code||'')+' 촬영 참고 이미지 '+(i+1)+' 조회 실패. 새로고침 후 다시 다운로드해주세요.')}
  }
  if(!current())throw Error('작업이 취소되었습니다.');return assets;
 }catch(e){for(const a of assets)a.img?.close?.();throw e}
}
function ov121GuideDraw(ctx,layout,assets,x,part=0){
 const {r,compact,width,headY,headEnd,titles,meta,requestY,imageH,guide,parts}=layout;
 const fill=(color,a,b,w,h)=>{ctx.fillStyle=color;ctx.fillRect(a,b,w,h)};
 const line=(t,a,b,color='#1c2634')=>{ctx.fillStyle=color;ctx.fillText(t,a,b)};
 const inset=16,bodyX=x+inset;
 if(compact){fill('#f7f9fc',x,headY-14,width,headEnd-headY+14);fill('#2455db',x,headY-14,5,headEnd-headY+14)}
 ov121GuideFont(ctx,compact?26:30,700);titles.forEach((t,i)=>line(t,bodyX,headY+22+i*(compact?32:37)));
 ov121GuideFont(ctx,20);meta.forEach((t,i)=>line(t,bodyX,headY+22+titles.length*(compact?32:37)+i*27,'#526075'));
 fill('#dce2eb',x,headEnd,width,2);
 const imageY=headEnd+48,iw=compact?width-32:710;
 ov121GuideFont(ctx,23,700);line(part?'참고 이미지 (첫 페이지)':'상품 이미지 / 촬영 참고 이미지',bodyX,headEnd+33);
 if(!part&&assets.length){
  const cols=assets.length===1?1:2,rowsN=Math.ceil(assets.length/cols),gap=10,cellW=(iw-gap*(cols-1))/cols,cellH=(imageH-gap*(rowsN-1))/rowsN;
  if(cellH<55)throw Error((r.style_code||'상품')+' 참고 이미지가 너무 많습니다.');
  for(let i=0;i<assets.length;i++){
   const a=assets[i],cx=bodyX+i%cols*(cellW+gap),cy=imageY+Math.floor(i/cols)*(cellH+gap),ah=cellH-30;
   fill('#f3f5f8',cx,cy,cellW,ah);
   if(a.img){const ratio=Math.min((cellW-12)/a.img.width,(ah-12)/a.img.height),w=a.img.width*ratio,h=a.img.height*ratio;if(w>0&&h>0)ctx.drawImage(a.img,cx+(cellW-w)/2,cy+(ah-h)/2,w,h)}
   ov121GuideFont(ctx,18);line(a.label,cx+4,cy+ah+22,'#526075');
  }
 }else{ov121GuideFont(ctx,22);line(part?'앞 페이지의 참고 이미지를 확인해주세요.':'등록된 이미지 없음',bodyX,imageY+28,'#667085')}
 const textX=compact?bodyX:x+766;
 ov121GuideFont(ctx,23,700);line('촬영 요청 사항',textX,requestY-33);
 ov121GuideFont(ctx,24);(compact?guide:parts[part]).forEach((t,i)=>line(t,textX,requestY+33*i));
}
async function ov89BuildGuidePDF(rows,catalog,current,progress,mode='compact'){
 const pages=[];let totalBytes=0,unavailable=0,completed=0;await document.fonts?.ready;
 const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1131;const ctx=canvas.getContext('2d',{alpha:false});
 const plan=ov121GuidePlan(ctx,rows,catalog,mode),pageCount=plan.reduce((n,p)=>n+(p.kind==='compact'?1:p.items[0].parts.length),0);
 if(pageCount>300)throw Error('300페이지를 초과했습니다. 선택 수를 줄여주세요.');
 const paintPage=(group,part,assets)=>{
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1600,1131);ctx.fillStyle='#2455db';ctx.fillRect(0,0,1600,78);
  const r=group.items[0].r;ov121GuideFont(ctx,30,700);ctx.fillStyle='#fff';ctx.fillText('Outdoor Voices  |  '+r.season+' '+r.wave+'차 발매 · 제품컷 촬영 가이드',56,49);
  if(group.kind==='compact'&&group.items.length===2){ctx.fillStyle='#dce2eb';ctx.fillRect(799,100,2,950)}
  group.items.forEach((layout,i)=>ov121GuideDraw(ctx,layout,assets[i],group.kind==='compact'?56+i*758:56,part));
  ctx.fillStyle='#dce2eb';ctx.fillRect(56,1070,1488,2);ov121GuideFont(ctx,18);ctx.fillStyle='#526075';ctx.fillText('OV 촬영 가이드  ·  '+today(),56,1101);ctx.fillText((pages.length+1)+' / '+pageCount,1420,1101);
  const jpeg=canvas.toDataURL('image/jpeg',0.88).split(',')[1];pages.push({width:canvas.width,height:canvas.height,bytes:Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0))});
  totalBytes+=pages.at(-1).bytes.length;if(totalBytes>100000000)throw Error('100MB를 초과했습니다. 선택 수를 줄여주세요.');
 };
 for(const group of plan){
  if(!current())throw Error('작업이 취소되었습니다.');const assets=[];
  try{
   for(const layout of group.items)assets.push(await ov121GuideAssets(layout,current,()=>unavailable++));
   const n=group.kind==='compact'?1:group.items[0].parts.length;
   for(let part=0;part<n;part++){if(!current())throw Error('작업이 취소되었습니다.');paintPage(group,part,assets)}
  }finally{for(const items of assets)for(const a of items)a.img?.close?.()}
  completed+=group.items.length;progress(completed,rows.length);await new Promise(resolve=>setTimeout(resolve,0));
 }
 return {blob:new Blob([ov89PDFBytes(pages)],{type:'application/pdf'}),unavailable,pages:pages.length};
}

// V90 — a studio dispatch is an existing open-ended rental with a linked release manifest.
function ov90Options(plans,catalog,season,wave){
 const by=new Map(catalog.map(g=>[g.key,g])),out=[],seen=new Set();
 for(const p of plans){
  if(p.season!==season||p.wave!==wave)continue;
  const g=by.get(ov89Key(p));
  for(const r of g?.rows||[]){
   if(seen.has(r.id))continue;seen.add(r.id);const total=ov73Quantity(r);
   if(total===null||total===0)continue;
   out.push({release_id:p.id,inventory_id:r.id,row:r,plan:p,total});
  }
 }
 return out.sort((a,b)=>ov82Compare.compare(a.plan.style_code,b.plan.style_code)||ov82Compare.compare(a.plan.color_key,b.plan.color_key)||ov82SizeRank(a.row.size)-ov82SizeRank(b.row.size)||ov82Compare.compare(a.row.size??'',b.row.size??'')||ov82Compare.compare(String(a.inventory_id),String(b.inventory_id)));
}
// V123: plan local dispatch picks without changing stock or guessing a physical option.
const OV123_DISPATCH_MAX=100;
const ov123SizeKey=r=>String(r?.size??'').trim().normalize('NFKC').toUpperCase();
function ov123DispatchScope(options,term,size){
 const search=String(term??'').trim().toUpperCase();
 return options.filter(o=>(!size||ov123SizeKey(o.row)===size)&&[o.plan.name,o.row.style_code,o.row.color,o.row.color_code,o.row.size,o.row.barcode].join(' ').toUpperCase().includes(search));
}
function ov123DispatchStock(o,available){
 const n=available.get(o.inventory_id);return Number.isSafeInteger(n)&&n>=0&&Number.isSafeInteger(o.total)&&o.total>=0?Math.min(n,o.total):null;
}
function ov123DispatchPlan(options,scoped,available,chosen){
 const selectedGroups=new Set(options.filter(o=>chosen.has(o.inventory_id)).map(o=>o.release_id)),groups=new Map();
 for(const o of scoped){if(!groups.has(o.release_id))groups.set(o.release_id,[]);groups.get(o.release_id).push(o)}
 const additions=[],counts={already:0,ambiguous:0,unavailable:0,unknown:0};
 for(const [release,items] of groups){
  if(selectedGroups.has(release)){counts.already++;continue}
  if(items.some(o=>ov123DispatchStock(o,available)===null)){counts.unknown++;continue}
  const candidates=items.filter(o=>ov123DispatchStock(o,available)>0);
  if(!candidates.length){counts.unavailable++;continue}
  if(candidates.length!==1||!ov123SizeKey(candidates[0].row)){counts.ambiguous++;continue}
  additions.push(candidates[0].inventory_id);
 }
 return {additions,counts,overLimit:chosen.size+additions.length>OV123_DISPATCH_MAX};
}
function ov90State(d){
 const items=d.items||[];
 let sent=0,received=0,valid=items.length>0;
 for(const i of items){
  const q=Number(i.quantity),r=Number(i.returned_quantity);
  if(!i.rental_item_id||i.returned_quantity==null||!Number.isSafeInteger(q)||q<1||!Number.isSafeInteger(r)||r<0||r>q||Number(i.actual_quantity)!==q)valid=false;
  sent+=Number.isSafeInteger(q)&&q>0?q:0;received+=Number.isSafeInteger(r)&&r>=0?r:0;
 }
 const complete=valid&&d.rental_status==='returned'&&received===sent;
 const active=valid&&!d.deleted_at&&['borrowed','approved','partial_return'].includes(d.rental_status)&&received<sent;
 return {sent,received,remaining:valid?sent-received:null,complete,active,label:complete?'회수 완료':!active?'기록 확인 필요':received?'부분 회수':d.expected_return&&d.expected_return<today()?'회수 지연':'촬영 중'};
}
// V124 — selection is a local receipt checklist, never an inventory mutation.
function ov124ReceiptRows(d){
 const source=Array.isArray(d.items)?d.items:[],seen=new Set(),out=[];
 for(const [index,item] of source.entries()){
  const id=item.rental_item_id,q=Number(item.quantity),r=Number(item.returned_quantity);
  if(!id||seen.has(String(id))||item.quantity==null||item.returned_quantity==null||!Number.isSafeInteger(q)||q<1||!Number.isSafeInteger(r)||r<0||r>q||Number(item.actual_quantity)!==q)return null;
  seen.add(String(id));out.push({index,item,remaining:q-r});
 }
 return out;
}
function ov124ReceiptScope(rows,term,mode,selected){
 const t=String(term??'').trim().normalize('NFKC').toUpperCase();
 return rows.filter(({index,item,remaining})=>
  (mode==='selected'?selected.has(index):mode==='pending'?remaining>0:true)&&
  (mode==='selected'||[item.name,item.style_code,item.color,item.color_code,item.size,item.barcode].map(x=>String(x??'').normalize('NFKC').toUpperCase()).join(' ').includes(t))
 );
}
function ov124ReceiptPlan(rows,selected){
 const items=[],invalid=[];
 if(!rows)return {items,invalid:[-1],total:0};
 for(const [index,value] of selected){
  const row=rows.find(r=>r.index===index),qty=row?ov86PickQuantity(value,row.remaining):null;
  if(qty===null){invalid.push(index);continue}
  items.push({item:row.item,quantity:qty});
 }
 return {items,invalid,total:items.reduce((sum,r)=>sum+r.quantity,0)};
}
async function ov90Page(ticket){
 const c=$('#content'),user=profile.id,write=admin()||profile.role==='deputy_admin',current=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true;
 let state='active',offset=0,rows=[],more=false,busy=false,seq=0;
 c.innerHTML='<section class="panel ov90-page"><div class="ov90-toolbar"><div class="ov90-tabs" role="group" aria-label="발송 상태"><button data-state="active" aria-pressed="true">촬영 중·회수 대기</button><button data-state="returned" aria-pressed="false">회수 완료</button><button data-state="all" aria-pressed="false">전체 이력</button></div><div><button data-refresh>새로고침</button>'+(write?' <button class="primary" data-send>+ 스튜디오 발송</button>':'')+'</div></div><p class="ov90-help">실물 회수 전까지 해당 수량은 대여 가능 재고에서 제외됩니다.</p><p data-status role="status" aria-live="polite"></p><div data-list></div><div class="ov90-pager"><button data-prev>이전</button><span data-page></span><button data-next>다음</button></div></section>';
 const q=s=>c.querySelector(s),say=(message,error=false)=>{if(current()){q('[data-status]').textContent=message;q('[data-status]').classList.toggle('ov89-error',error)}};
 function sync(){
  if(!current())return;
  for(const e of c.querySelectorAll('button'))e.disabled=busy;
  q('[data-prev]').disabled=busy||offset===0;q('[data-next]').disabled=busy||!more;
  q('[data-page]').textContent=(Math.floor(offset/30)+1)+' 페이지';
  for(const b of c.querySelectorAll('[data-state]'))b.setAttribute('aria-pressed',String(b.dataset.state===state));
 }
 function render(){
  if(!current())return;
  q('[data-list]').innerHTML=rows.length?rows.map(d=>{
   const s=ov90State(d);
   return '<article class="ov90-card"><div class="ov90-card-head"><div><h3>'+esc(d.studio)+'</h3><p>'+esc(d.season)+' '+d.wave+'차 발매 · '+esc(d.manager||'담당자 미확인')+'</p></div><span class="ov90-badge '+(s.complete?'complete':s.label==='회수 지연'||!s.active?'alert':'active')+'">'+esc(s.label)+'</span></div><div class="ov90-summary"><div><small>발송일</small><strong>'+esc(d.sent_date)+'</strong></div><div><small>회수 예정일</small><strong>'+esc(d.expected_return||'미정')+'</strong></div><div><small>발송 수량</small><strong>'+s.sent+'개</strong></div><div><small>미회수</small><strong>'+ (s.remaining===null?'확인 필요':s.remaining+'개')+'</strong></div></div><div class="ov90-card-foot"><span>'+esc((d.items||[]).slice(0,3).map(i=>i.style_code||i.name).join(' · '))+((d.items||[]).length>3?' 외 '+((d.items||[]).length-3)+'개 옵션':'')+'</span><button data-detail="'+esc(d.id)+'">'+(s.active&&d.can_receive?'상세 / 회수':'상세 보기')+'</button></div></article>';
  }).join(''):'<div class="ov89-empty">해당하는 발송 기록이 없습니다.</div>';
  sync();
 }
 async function refresh(){
  if(!current())return;const n=++seq;busy=true;sync();say('발송 목록 조회 중…');
  try{
   const result=await rpc('ov90_list',{p_offset:offset,p_state:state});if(!current()||n!==seq)return;
   if(!Array.isArray(result))throw Error('발송 목록 응답을 확인할 수 없습니다.');
   more=result.length>30;rows=result.slice(0,30);say('');
  }catch(e){if(current()){rows=[];more=false;say('조회 실패: '+e.message+' (V90 SQL 적용 여부를 확인해주세요.)',true)}}
  finally{if(current()&&n===seq){busy=false;render()}}
 }
 function detail(d){
  const s=ov90State(d),receiptRows=ov124ReceiptRows(d),canReceive=s.active&&d.can_receive&&receiptRows!==null;
  const {d:dialog,q:el,close,setBusy}=ov89Dialog('스튜디오 발송 상세','<div class="ov89-detail"><strong>'+esc(d.studio)+'</strong><small>'+esc(d.season)+' '+d.wave+'차 · 발송 '+esc(d.sent_date)+' · 회수 예정 '+esc(d.expected_return||'미정')+'</small></div>'+
   (d.notes?'<p class="ov90-note">'+esc(d.notes)+'</p>':'')+
   '<div class="ov90-detail-summary"><span>발송 '+s.sent+'개</span><span>회수 '+s.received+'개</span><span>미회수 '+(s.remaining===null?'확인 필요':s.remaining+'개')+'</span></div>'+
   (canReceive?'<div class="ov124-receipt-controls"><div class="ov124-receipt-filter"><div class="ov124-receipt-tabs" role="group" aria-label="회수 목록"><button type="button" data-mode="pending" aria-pressed="true">미회수</button><button type="button" data-mode="all" aria-pressed="false">전체</button><button type="button" data-mode="selected" aria-pressed="false">선택 (0)</button></div><input type="search" data-search-receipt placeholder="상품명 / 품번 / 컬러 / 사이즈 / 바코드" aria-label="회수 상품 검색"></div><div class="ov124-receipt-select"><label><input type="checkbox" data-check-all> 현재 목록 전체 선택</label><button type="button" data-clear-receipt>선택 해제</button><span data-picked role="status" aria-live="polite"></span></div><p class="ov90-help">실제로 받은 상품만 선택하세요. 수량을 직접 조정할 수 있습니다. 검색을 바꿔도 선택은 유지됩니다.</p></div>':'')+
   '<div class="ov90-overflow ov124-receipt-table" data-receipt-list></div><p data-msg role="status" aria-live="polite"></p><div class="ov89-dialog-footer ov124-receipt-footer"><button type="button" data-excel>발송·회수 내역 엑셀</button>'+(canReceive?'<button type="button" class="primary" data-confirm-receipt disabled>선택 상품 회수</button>':'')+'<button type="button" data-close-receipt>닫기</button></div>');
  dialog.classList.add('ov124-receipt-dialog');
  let working=false,finished=false,mode=canReceive?'pending':'all';
  const alive=()=>current()&&dialog.isConnected,selected=new Map(),allRows=receiptRows??(d.items||[]).map((item,index)=>({item,index,remaining:item.returned_quantity==null?null:Number(item.quantity)-Number(item.returned_quantity)}));
  const scope=()=>ov124ReceiptScope(allRows,canReceive?el('[data-search-receipt]').value:'',mode,selected);
  const eligible=()=>scope().filter(r=>r.remaining>0);
  function update(){
   if(!canReceive||!alive())return;
   const plan=ov124ReceiptPlan(receiptRows,selected),visible=eligible(),check=el('[data-check-all]'),count=visible.filter(r=>selected.has(r.index)).length;
   check.checked=visible.length>0&&count===visible.length;check.indeterminate=count>0&&count<visible.length;
   check.disabled=working||finished||!visible.length||mode==='selected';
   el('[data-clear-receipt]').disabled=working||finished||!selected.size;
   el('[data-picked]').textContent=selected.size+'개 옵션 선택 · '+plan.total+'개'+(plan.invalid.length?' · 수량 확인 '+plan.invalid.length+'건':'');
   el('[data-confirm-receipt]').textContent=selected.size?'선택 '+plan.total+'개 회수':'선택 상품 회수';
   el('[data-confirm-receipt]').disabled=working||finished||!selected.size||!!plan.invalid.length;
   el('[data-search-receipt]').disabled=working||finished||mode==='selected';
   for(const b of dialog.querySelectorAll('[data-mode]')){
    b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    b.disabled=working||finished;
    if(b.dataset.mode==='selected')b.textContent='선택 ('+selected.size+')';
   }
  }
  function render(){
   if(!alive())return;
   const rows=scope();
   el('[data-receipt-list]').innerHTML=rows.length?'<table class="ov90-detail-table"><thead><tr>'+(canReceive?'<th class="ov124-check-col">선택</th>':'')+'<th>상품 / 품번</th><th>컬러 / 사이즈</th><th>발송</th><th>회수</th><th>미회수</th>'+(canReceive?'<th>실제 수령 수량</th>':'')+'</tr></thead><tbody>'+rows.map(({item:i,index:n,remaining})=>{
    const checked=selected.has(n),label=[i.name,i.color_code||i.color,i.size].filter(Boolean).join(' '),valid=checked&&ov86PickQuantity(selected.get(n),remaining)!==null;
    return '<tr'+(checked?' class="ov124-picked"':'')+'>'+(canReceive?'<td class="ov124-check-col">'+(remaining>0?'<input type="checkbox" data-receipt-check="'+n+'" aria-label="'+esc(label+' 회수 선택')+'" '+(checked?'checked':'')+'>':'—')+'</td>':'')+'<td><strong>'+esc(i.name)+'</strong><small>'+esc(i.style_code)+'</small></td><td>'+esc([i.color_code||i.color,i.size].filter(Boolean).join(' · '))+'<small>'+esc(i.barcode||'')+'</small></td><td>'+esc(i.quantity)+'</td><td>'+esc(i.returned_quantity??'—')+'</td><td>'+esc(remaining??'—')+'</td>'+(canReceive?'<td>'+(remaining>0?'<input type="number" min="1" max="'+remaining+'" step="1" value="'+esc(checked?selected.get(n):remaining)+'" data-receipt-qty="'+n+'" aria-label="'+esc(label+' 실제 수령 수량')+'" '+(!checked?'disabled':'')+(checked&&!valid?' aria-invalid="true"':'')+'>':'<span class="ov90-badge complete">완료</span>')+'</td>':'')+'</tr>';
   }).join('')+'</tbody></table>':'<div class="ov89-empty">'+(mode==='selected'?'선택한 상품이 없습니다.':'해당하는 상품이 없습니다.')+'</div>';
   update();
  }
  el('[data-close-receipt]').onclick=close;
  el('[data-excel]').onclick=()=>{
   if(working||finished||!alive())return;
   try{
    const data=[['시즌','발매 차수','스튜디오','담당자','발송일','회수 예정일','품번','상품명','색상코드','색상','사이즈','바코드','발송 수량','회수 수량','미회수 수량','비고'],...(d.items||[]).map(i=>[d.season,d.wave,d.studio,d.manager||'',d.sent_date,d.expected_return||'',i.style_code,i.name,i.color_code,i.color,i.size,i.barcode||'',i.quantity,i.returned_quantity??'',i.returned_quantity==null?'':i.quantity-i.returned_quantity,d.notes||''])];
    downloadWorkbook(xWorkbook(data,'스튜디오 발송·회수',{freezeHeader:true,filter:true}),'OV-'+d.season+'-'+d.wave+'차-스튜디오-'+d.sent_date+'.xlsx');
   }catch(e){el('[data-msg]').textContent='엑셀 생성 실패: '+e.message}
  };
  if(canReceive){
   const usable=()=>alive()&&!working&&!finished;
   for(const b of dialog.querySelectorAll('[data-mode]'))b.onclick=()=>{if(!usable())return;mode=b.dataset.mode;render()};
   el('[data-search-receipt]').oninput=()=>{if(usable())render()};
   el('[data-check-all]').onchange=e=>{
    if(!usable()||mode==='selected')return;
    for(const row of eligible()){
     if(e.target.checked){if(!selected.has(row.index))selected.set(row.index,String(row.remaining))}
     else selected.delete(row.index);
    }
    render();
   };
   el('[data-clear-receipt]').onclick=()=>{if(!usable())return;selected.clear();if(mode==='selected')mode='pending';render()};
   el('[data-receipt-list]').onchange=e=>{
    const key=e.target.dataset.receiptCheck;if(!usable()||key===undefined)return;
    const row=receiptRows.find(r=>r.index===Number(key));if(!row||row.remaining<1)return;
    if(e.target.checked){if(!selected.has(row.index))selected.set(row.index,String(row.remaining))}
    else selected.delete(row.index);
    render();
   };
   el('[data-receipt-list]').oninput=e=>{
    const key=e.target.dataset.receiptQty;if(!usable()||key===undefined)return;
    const row=receiptRows.find(r=>r.index===Number(key));if(!row||!selected.has(row.index))return;
    selected.set(row.index,e.target.value);
    const valid=ov86PickQuantity(e.target.value,row.remaining)!==null;
    e.target.setAttribute('aria-invalid',String(!valid));e.target.setCustomValidity(valid?'':'미회수 수량 이내의 정수를 입력해주세요.');update();
   };
   el('[data-confirm-receipt]').onclick=async()=>{
    if(!usable())return;
    const {items,invalid,total}=ov124ReceiptPlan(receiptRows,selected);
    if(invalid.length||!items.length||!total)return;
    if(!confirm('선택한 '+items.length+'개 옵션, 총 '+total+'개를 실제 수령했나요? 확인한 수량만 재고에 반영합니다.'))return;
    working=true;setBusy(true);for(const x of dialog.querySelectorAll('button,input'))x.disabled=true;
    let ok=0,received=0,errors=[];
    for(const {item,quantity} of items){
     if(!alive())return;
     try{await rpc('ov90_receive',{p_dispatch:d.id,p_item:item.rental_item_id,p_quantity:quantity,p_expected_returned:item.returned_quantity});ok++;received+=quantity}
     catch(e){errors.push([item.style_code,item.color_code||item.color,item.size].filter(Boolean).join(' ')+' · '+e.message)}
     if(alive())el('[data-msg]').textContent='회수 처리 중 '+(ok+errors.length)+' / '+items.length+'개 옵션';
    }
    if(alive()){
     finished=true;working=false;
     el('[data-msg]').textContent='회수 완료 '+ok+'개 옵션 / '+received+'개 실물 · 결과 확인 필요 '+errors.length+'개 옵션'+(errors.length?' · '+errors.join(' / '):'')+' · 최신 수량은 창을 닫고 새로고침된 목록에서 확인해주세요.';
     el('[data-msg]').classList.toggle('ov89-error',errors.length>0);
     await refresh();
     if(alive()){setBusy(false);el('[data-close-receipt]').disabled=false;el('[data-confirm-receipt]').textContent='처리 완료 · 목록에서 확인';}
    }
   };
  }else if(s.active&&d.can_receive&&!receiptRows)el('[data-msg]').textContent='발송 옵션 기록을 확인할 수 없습니다. 회수 전에 새로고침 후 기록을 확인해주세요.';
  render();
 }
 async function openSend(){
  if(busy||!current()||!write)return;
  busy=true;sync();say('발매 상품을 조회하고 있습니다…');
  let plans,catalog;
  try{const [p,i]=await Promise.all([ov89Read(current),ov60ReadRows(current)]);if(!current()||!p||!i)return;plans=p;catalog=ov89Catalog(i)}
  catch(e){say('발매 상품 조회 실패: '+e.message,true);return}
  finally{if(current()){busy=false;sync()}}
  if(!current())return;say('');
  if(!plans.length){say('발매 일정 관리에서 발매 상품을 먼저 등록해주세요.',true);return}
  const seasons=[...new Set(plans.map(p=>p.season))].sort().reverse();
  let season=seasons[0],wave=plans.find(p=>p.season===season)?.wave??1;
  try{const saved=JSON.parse(sessionStorage.getItem('ov89-release-filter:'+user)||'null');if(saved&&seasons.includes(saved.season)){season=saved.season;if(plans.some(p=>p.season===season&&p.wave===saved.wave))wave=saved.wave;else wave=plans.find(p=>p.season===season).wave}}catch{}
  const {d,close,setBusy,q:el}=ov89Dialog('스튜디오 샘플 발송','<div class="ov89-form-grid"><label>스튜디오명<input data-studio maxlength="200" placeholder="스튜디오명 입력"></label><label>회수 예정일<input type="date" data-date min="'+today()+'"></label><label>시즌<select data-season>'+seasons.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select></label><label>발매 차수<select data-wave></select></label></div><label class="ov89-field">전달 메모<textarea data-notes rows="2" maxlength="2000" placeholder="촬영 종류, 퀵 발송 등"></textarea></label><div class="ov90-send-bar ov123-dispatch-filters"><input data-search type="search" placeholder="상품명 / 품번 / 색상 / 사이즈 검색"><label>사이즈 <select data-size-filter aria-label="촬영 사이즈 필터"><option value="">전체</option></select></label></div><div class="ov123-dispatch-actions"><span data-chosen></span><div><button type="button" data-one-each>검색 결과 품번·컬러별 1개 선택</button><button type="button" data-selected-only aria-pressed="false">선택 목록 (0)</button><button type="button" data-clear-picks>선택 해제</button></div></div><p class="ov90-help">일괄 선택은 가용 수량이 확인된 단일 사이즈 옵션만 적용합니다. 여러 옵션이 있으면 사이즈를 좁히거나 직접 선택하세요. 실제 발송 확정 시 기존 대여와 미래 예약도 다시 검사합니다.</p><p data-pick-msg class="ov123-pick-msg" role="status" aria-live="polite"></p><div class="ov90-picker" data-options></div><p data-msg role="status"></p><div class="ov89-dialog-footer"><button class="primary" data-confirm disabled>발송 확정</button></div>');
  d.classList.add('ov123-dispatch-dialog');
  let working=false,chosen=new Map(),options=[],available=new Map(),stockLoading=false,rev=0,requestId=crypto.randomUUID(),lastPayload=null,selectedOnly=false;
  const catalogBy=new Map(catalog.map(g=>[g.key,g]));
  let photoObserver=null;d.addEventListener('close',()=>photoObserver?.disconnect());
  const alive=()=>current()&&d.isConnected;
  el('[data-season]').value=season;
  function waves(){const arr=[...new Set(plans.filter(p=>p.season===season).map(p=>p.wave))].sort((a,b)=>a-b);if(!arr.includes(wave))wave=arr[0];el('[data-wave]').innerHTML=arr.map(w=>'<option value="'+w+'">'+w+'차</option>').join('');el('[data-wave]').value=wave}
  const filteredOptions=()=>ov123DispatchScope(options,el('[data-search]').value,el('[data-size-filter]').value);
  const pickMessage=(text,error=false)=>{el('[data-pick-msg]').textContent=text;el('[data-pick-msg]').classList.toggle('ov89-error',error)};
  function syncChoice(){
   if(!alive())return;
   const qty=[...chosen.values()].reduce((n,v)=>n+v,0),groups=new Set(options.filter(o=>chosen.has(o.inventory_id)).map(o=>o.release_id)).size;
   const locked=working||stockLoading;
   el('[data-chosen]').textContent=groups+'개 품번·컬러 · '+chosen.size+'개 옵션 · '+qty+'개 선택';
   el('[data-confirm]').disabled=locked||!chosen.size||chosen.size>OV123_DISPATCH_MAX;
   el('[data-one-each]').disabled=locked||selectedOnly||!filteredOptions().length;
   el('[data-selected-only]').disabled=locked||(!chosen.size&&!selectedOnly);
   el('[data-selected-only]').textContent=selectedOnly?'전체 결과 보기':'선택 목록 ('+chosen.size+')';
   el('[data-selected-only]').setAttribute('aria-pressed',String(selectedOnly));
   el('[data-clear-picks]').disabled=locked||!chosen.size;
   el('[data-search]').disabled=locked||selectedOnly;el('[data-size-filter]').disabled=locked||selectedOnly;
  }
  function populateSizes(){
   const sizes=[...new Set(options.map(o=>ov123SizeKey(o.row)).filter(Boolean))].sort((a,b)=>ov82SizeRank(a)-ov82SizeRank(b)||ov82Compare.compare(a,b));
   el('[data-size-filter]').innerHTML='<option value="">전체</option>'+sizes.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');el('[data-size-filter]').value='';
  }
  function renderOptions(){
   if(!alive())return;
   const list=selectedOnly?options.filter(o=>chosen.has(o.inventory_id)):filteredOptions();
   if(photoObserver){photoObserver.disconnect();photoObserver=null}
   const visible=list.slice(0,300),byRelease=new Map(),entries=visible.map(o=>{
    if(!byRelease.has(o.release_id))byRelease.set(o.release_id,ov120GuideImages(catalogBy.get(ov89Key(o.plan))));return byRelease.get(o.release_id);
   });
   el('[data-options]').innerHTML=list.length?'<table class="ov90-detail-table"><thead><tr><th>상품</th><th>컬러 / 사이즈</th><th>오늘 가능</th><th>발송 수량</th></tr></thead><tbody>'+visible.map((o,i)=>{
    const id=o.inventory_id,stock=available.get(id),max=stock===undefined?o.total:Math.min(stock,o.total);
    const picked=chosen.has(id),known=ov123DispatchStock(o,available);
    return '<tr'+(picked?' class="ov123-dispatch-picked"':'')+'><td><div class="ov96-product ov123-dispatch-product"><div class="ov96-thumb" '+(entries[i].length?'data-dispatch-thumb="'+i+'"':'')+'><span>'+(entries[i].length?'이미지 로딩 중':'이미지 없음')+'</span></div><div><strong>'+esc(o.plan.name)+'</strong><small>'+esc(o.row.style_code)+'</small></div></div></td><td>'+esc([o.row.color_code||o.row.color,o.row.size||'사이즈 미등록'].filter(Boolean).join(' · '))+'<small>'+esc(o.row.barcode||o.row.location||'')+'</small></td><td>'+ (stockLoading?'조회 중':stock===undefined?'조회 불가':stock+'개')+'</td><td><div class="ov123-dispatch-qty"><input data-pick="'+esc(id)+'" type="number" min="0" max="'+max+'" step="1" value="'+(chosen.get(id)||0)+'" '+(working||stockLoading||max===0?'disabled':'')+' aria-label="'+esc(o.plan.name+' '+o.row.size+' 발송 수량')+'"><button type="button" data-one-pick="'+esc(id)+'" '+(working||stockLoading||(!picked&&!(known>0))?'disabled':'')+' aria-label="'+esc(o.plan.name+' '+(o.row.size||'')+(picked?' 선택 해제':' 1개 선택'))+'">'+(picked?'해제':'1개')+'</button></div></td></tr>';
   }).join('')+'</tbody></table>'+(list.length>300?'<p class="ov90-help">검색 결과 '+list.length+'개 옵션 중 처음 300개 표시 · 나머지는 검색으로 확인해주세요.</p>':''):'<div class="ov89-empty">'+(selectedOnly?'선택한 상품이 없습니다.':options.length?'검색 조건에 해당하는 상품이 없습니다.':'보유 수량이 있는 발매 상품이 없습니다.')+'</div>';
   const paint=node=>{const i=Number(node.dataset.dispatchThumb),o=visible[i];if(o&&alive()&&node.isConnected)void ov58Paint(node,o.row,()=>alive()&&node.isConnected,entries[i])};
   const thumbs=el('[data-options]').querySelectorAll('[data-dispatch-thumb]');
   if(typeof IntersectionObserver==='function'){
    const observer=new IntersectionObserver(items=>{for(const item of items)if(item.isIntersecting){observer.unobserve(item.target);paint(item.target)}},{root:el('[data-options]'),rootMargin:'80px'});photoObserver=observer;thumbs.forEach(node=>observer.observe(node));
   }else thumbs.forEach(paint);
   syncChoice();
  }
  async function readStock(){
   const n=++rev;options=ov90Options(plans,catalog,season,wave);available=new Map();selectedOnly=false;populateSizes();pickMessage('');stockLoading=true;renderOptions();
   try{const result=await ovStyleAvailability(options.map(o=>o.row),()=>alive()&&n===rev);if(!alive()||n!==rev||result===null)return;available=result.result;el('[data-msg]').textContent=result.failed?'일부 오늘 가능 수량을 조회하지 못했습니다. 발송 시 서버에서 다시 검증합니다.':''}
   catch(e){if(alive()&&n===rev)el('[data-msg]').textContent='가용 수량 조회 실패: '+e.message}
   finally{if(alive()&&n===rev){stockLoading=false;renderOptions()}}
  }
  el('[data-season]').onchange=e=>{season=e.target.value;chosen.clear();waves();void readStock()};
  el('[data-wave]').onchange=e=>{wave=Number(e.target.value);chosen.clear();void readStock()};
  el('[data-search]').oninput=()=>{pickMessage('');renderOptions()};
  el('[data-size-filter]').onchange=()=>{pickMessage('');renderOptions()};
  el('[data-selected-only]').onclick=()=>{if(working||stockLoading||!alive())return;selectedOnly=!selectedOnly;renderOptions()};
  el('[data-clear-picks]').onclick=()=>{if(working||stockLoading||!alive())return;chosen.clear();selectedOnly=false;pickMessage('');renderOptions()};
  el('[data-one-each]').onclick=()=>{
   if(working||stockLoading||!alive()||selectedOnly)return;
   const result=ov123DispatchPlan(options,filteredOptions(),available,chosen),n=result.additions.length;
   if(result.overLimit){pickMessage('추가 '+n+'개 선택 시 100개 옵션을 초과합니다. 사이즈·검색 조건을 좁혀주세요.',true);return}
   for(const id of result.additions)chosen.set(id,1);
   const {already,ambiguous,unavailable,unknown}=result.counts;
   const details=[already?'기존 선택 '+already+'개':null,ambiguous?'사이즈·옵션 확인 '+ambiguous+'개':null,unavailable?'가용 재고 없음 '+unavailable+'개':null,unknown?'가용 수량 확인 필요 '+unknown+'개':null].filter(Boolean);
   pickMessage('품번·컬러 '+n+'개에 1개씩 추가'+(details.length?' · '+details.join(' · '):'')+(ambiguous?' · 해당 상품은 직접 선택해주세요.':''),n===0&&!!(ambiguous||unknown));renderOptions();
  };
  el('[data-options]').onclick=e=>{
   const b=e.target.closest('[data-one-pick]');if(!b||b.disabled||working||stockLoading||!alive())return;
   const o=options.find(x=>String(x.inventory_id)===b.dataset.onePick);if(!o)return;
   if(chosen.has(o.inventory_id))chosen.delete(o.inventory_id);
   else if(ov123DispatchStock(o,available)>0){if(chosen.size>=OV123_DISPATCH_MAX){pickMessage('한 번에 최대 100개 옵션까지 발송할 수 있습니다.',true);return}chosen.set(o.inventory_id,1)}
   else return;
   pickMessage('');renderOptions();
  };
  el('[data-options]').oninput=e=>{
   const id=e.target.dataset.pick;if(!id||working||stockLoading)return;
   const o=options.find(x=>String(x.inventory_id)===id);if(!o)return;
   const max=Math.min(o.total,available.get(o.inventory_id)??o.total),value=Number(e.target.value);
   if(e.target.value===''||value===0){chosen.delete(o.inventory_id);e.target.setCustomValidity('')}
   else if(Number.isSafeInteger(value)&&value>0&&value<=max){
    if(!chosen.has(o.inventory_id)&&chosen.size>=OV123_DISPATCH_MAX){e.target.value='0';e.target.setCustomValidity('');pickMessage('한 번에 최대 100개 옵션까지 발송할 수 있습니다.',true);return}
    chosen.set(o.inventory_id,value);e.target.setCustomValidity('');
   }
   else{chosen.delete(o.inventory_id);e.target.setCustomValidity('보유 또는 오늘 가능 수량 이내의 정수를 입력해주세요.')}
   const tr=e.target.closest('tr'),picked=chosen.has(o.inventory_id),b=tr?.querySelector('[data-one-pick]');
   tr?.classList.toggle('ov123-dispatch-picked',picked);if(b){b.textContent=picked?'해제':'1개';b.disabled=!picked&&!(ov123DispatchStock(o,available)>0);b.setAttribute('aria-label',o.plan.name+' '+(o.row.size||'')+(picked?' 선택 해제':' 1개 선택'))}
   syncChoice();
  };
  el('[data-options]').onchange=e=>{if(selectedOnly&&e.target.dataset.pick!==undefined&&e.target.checkValidity()&&!chosen.has(options.find(x=>String(x.inventory_id)===e.target.dataset.pick)?.inventory_id))renderOptions()};
  el('[data-confirm]').onclick=async()=>{
   if(working||stockLoading||!alive()||!chosen.size||chosen.size>OV123_DISPATCH_MAX)return;
   if([...el('[data-options]').querySelectorAll('input')].some(input=>!input.checkValidity())){el('[data-msg]').textContent='발송 수량을 확인해주세요.';return}
   const studio=el('[data-studio]').value.trim(),date=el('[data-date]').value||null,notes=el('[data-notes]').value.trim();
   if(!studio||date&&date<today()){el('[data-msg]').textContent='스튜디오명과 회수 예정일을 확인해주세요.';return}
   const items=options.filter(o=>chosen.has(o.inventory_id)).map(o=>({release_id:o.release_id,inventory_id:o.inventory_id,quantity:chosen.get(o.inventory_id)}));
   if(items.length!==chosen.size)return;
   const payload={p_studio:studio,p_expected_return:date,p_notes:notes,p_items:items};
   const key=JSON.stringify(payload);if(lastPayload!==null&&lastPayload!==key)requestId=crypto.randomUUID();lastPayload=key;
   if(!confirm('실제 발송한 '+items.length+'개 옵션, '+items.reduce((n,x)=>n+x.quantity,0)+'개를 등록할까요? 회수 전까지 대여할 수 없습니다.'))return;
   working=true;setBusy(true);for(const t of d.querySelectorAll('button,input,select,textarea'))t.disabled=true;
   try{
    const id=await rpc('ov90_send',{p_id:requestId,...payload});if(!id)throw Error('발송 결과를 확인하지 못했습니다.');
    if(alive()){setBusy(false);close();state='active';offset=0;await refresh();say('발송 등록 완료. 실제 대여 가능 수량에 반영되었습니다.')}
   }catch(e){if(alive()){working=false;setBusy(false);for(const t of d.querySelectorAll('button,input,select,textarea'))t.disabled=false;renderOptions();el('[data-msg]').textContent='발송 실패 또는 결과 확인 필요: '+e.message+' · 같은 내용 재시도 시 중복 등록을 방지합니다. 변경 전 목록을 확인해주세요.'}}
  };
  waves();void readStock();
 }
 q('[data-refresh]').onclick=()=>void refresh();
 q('[data-prev]').onclick=()=>{if(!busy&&offset>=30){offset-=30;void refresh()}};
 q('[data-next]').onclick=()=>{if(!busy&&more){offset+=30;void refresh()}};
 for(const b of c.querySelectorAll('[data-state]'))b.onclick=()=>{if(!busy){state=b.dataset.state;offset=0;void refresh()}};
 q('[data-list]').onclick=e=>{const b=e.target.closest('[data-detail]');if(!b||busy)return;const record=rows.find(r=>r.id===b.dataset.detail);if(record)detail(record)};
 if(write)q('[data-send]').onclick=()=>void openSend();
 await refresh();
}

// V91 — immutable shooting-result revisions, shared by release/style/color across studio dispatches.
const OV91_BUCKET='ov91-shooting-results';
const OV91_VIEWS={front:'정면',back:'후면',side:'측면',detail:'디테일',model:'모델컷',other:'기타'};
const OV91_EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const ov91Round=n=>n===1?'최초 촬영본':n>1?'추가 촬영·보정 '+(n-1)+'회':'';
const ov91Date=x=>x?new Date(x).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
function ov91CompareDefaults(history){
 const ordered=[...history].sort((a,b)=>b.revision-a.revision);
 return {left:ordered[1]?.id||'',right:ordered[0]?.id||''};
}
function ov91OrderImages(images){
 return (images||[]).map((image,index)=>({image,index})).sort((a,b)=>Object.keys(OV91_VIEWS).indexOf(a.image.view)-Object.keys(OV91_VIEWS).indexOf(b.image.view)||a.index-b.index).map(x=>x.image);
}
// V108 — bulk shooting-result intake, using the same immutable revision RPC as the individual editor.
const OV108_MAX_FILES=500,OV108_MAX_PRODUCTS=100,OV108_MAX_BYTES=1536*1024*1024;
const ov108Norm=s=>String(s??'').normalize('NFKC').trim().toUpperCase();
const ov108Key=(style,color)=>JSON.stringify([ov108Norm(style),ov108Norm(color)]);
const ov108Stem=s=>String(s??'').replace(/\.(?:jpe?g|png|webp)$/i,'');
const OV108_VIEW_WORDS={FRONT:'front',정면:'front',앞면:'front',BACK:'back',후면:'back',뒷면:'back',SIDE:'side',측면:'side',DETAIL:'detail',디테일:'detail',상세:'detail',MODEL:'model',모델:'model',모델컷:'model'};
function ov108View(stem){
 const tokens=ov108Norm(stem).split(/[ _.-]+/).filter(Boolean);
 for(const token of tokens.slice().reverse())if(Object.hasOwn(OV108_VIEW_WORDS,token))return OV108_VIEW_WORDS[token];
 return 'other';
}
function ov108Identity(text){
 // A code is exact and bounded; a color immediately after it must be an explicit token.
 const hits=[...ov108Norm(text).matchAll(/(?:^|[ _.-])(OVC\d{2}[A-Z0-9]{6})(?:[ _.-]*)([A-Z0-9]{1,12})?(?=$|[ _.-])/g)];
 if(!hits.length)return null;
 if(hits.length!==1)return {conflict:true};
 const h=hits[0];return {style:h[1],color:h[2]||'',tail:ov108Norm(text).slice(h.index+h[0].length)};
}
function ov108Source(file){
 const parts=String(file.webkitRelativePath||file.name).split(/[\\/]/).filter(Boolean),stem=ov108Stem(file.name);
 const hints=[ov108Identity(stem),...parts.slice(0,-1).reverse().map(ov108Identity)].filter(Boolean);
 const styles=new Set(hints.filter(x=>x.style).map(x=>x.style)),keys=new Set(hints.filter(x=>x.color).map(x=>ov108Key(x.style,x.color)));
 const conflict=hints.some(x=>x.conflict)||styles.size>1||keys.size>1;
 const hint=hints.find(x=>x.style&&x.color);
 // Only names with a genuine common stem may be grouped for manual assignment. Generic numbered files stay separate.
 let base=ov108Norm(stem).replace(/(?:[ _.-]+(?:\d{1,4}|FRONT|BACK|SIDE|DETAIL|MODEL|정면|앞면|후면|뒷면|측면|디테일|상세|모델|모델컷))+$/,'').trim();
 if(!base||/^\d+$/.test(base)||Object.hasOwn(OV108_VIEW_WORDS,base))base=ov108Norm(stem);
 const sourceKey=conflict?'conflict:'+JSON.stringify([parts.join('/'),stem]):hint?'code:'+ov108Key(hint.style,hint.color):'manual:'+JSON.stringify([parts.slice(0,-1).join('/'),base]);
 const seq=ov108Norm(stem).match(/(?:^|[ _.-])(\d{1,4})$/),fileHint=ov108Identity(stem),fileView=ov108View(fileHint?.tail||stem);
 return {key:sourceKey,hint:conflict?null:hint,conflict,caption:hint&&!conflict?hint.style+' · '+hint.color:base||stem,view:fileView!=='other'?fileView:ov108View(hint?.tail||''),seq:seq?Number(seq[1]):0};
}
const ov108Revision=p=>Number(p.revision||0);
function ov108ProductOK(p){
 return !!p?.release_id&&!!p?.dispatch_id&&typeof p.style_code==='string'&&p.style_code.trim()&&Number.isSafeInteger(ov108Revision(p))&&ov108Revision(p)>=0;
}
// V125: only a full product name + explicit colour code can be used as a fallback.
// No fuzzy guesses, no inference from the image, and contradictory paths stay unmatched.
const ov125Tokens=value=>ov108Norm(value).match(/[\p{L}\p{N}]+/gu)||[];
const ov125TokenKey=tokens=>tokens.join(' ');
function ov125NameIndex(products){
 const index=new Map();
 for(const p of products){
  if(!ov108ProductOK(p)||!p.name||!p.color_code)continue;
  const name=ov125Tokens(p.name),color=ov125Tokens(p.color_code);
  if(!name.length||!color.length)continue;
  const key=ov125TokenKey([...name,...color]);
  if(!index.has(key))index.set(key,new Map());
  index.get(key).set(String(p.release_id),p);
 }
 return index;
}
function ov125NameHits(text,index){
 const tokens=ov125Tokens(text),result=new Map();
 // Optional numeric file prefix (e.g. 47_) and numbered/view suffixes only.
 const heads=[tokens];if(tokens.length>1&&/^\d{1,4}$/.test(tokens[0]))heads.push(tokens.slice(1));
 for(const head of heads){
  for(let end=head.length;end>0;end--){
   const segment=head.slice(0,end),hits=index.get(ov125TokenKey(segment));
   if(hits)for(const [id,p] of hits)result.set(id,p);
   const last=head[end-1];
   if(!/^\d{1,4}$/.test(last)&&!Object.hasOwn(OV108_VIEW_WORDS,last))break;
  }
 }
 return result;
}
function ov125EffectiveSource(entry,nameIndex){
 const source=entry.source;
 if(source.conflict)return source;
 const parts=String(entry.file.webkitRelativePath||entry.file.name).split(/[\\/]/).filter(Boolean),names=new Map();
 for(const part of parts.map((p,i)=>i===parts.length-1?ov108Stem(p):p)){
  for(const [id,p] of ov125NameHits(part,nameIndex))names.set(id,p);
 }
 if(!names.size)return source;
 const conflict=()=>({...source,key:'name-conflict:'+JSON.stringify([parts,entry.id]),hint:null,conflict:true,caption:entry.file.name});
 const same=(p,h)=>ov108Key(p.style_code,p.color_code)===ov108Key(h.style,h.color);
 if(source.hint){
  // A supplied code takes precedence only when every exact named match agrees.
  if([...names.values()].some(p=>!same(p,source.hint)))return conflict();
  return source;
 }
 if(names.size!==1)return conflict();
 const [p]=names.values();
 const hints=parts.map((part,i)=>ov108Identity(i===parts.length-1?ov108Stem(part):part)).filter(Boolean);
 if(hints.some(h=>h.conflict||h.style&&ov108Norm(h.style)!==ov108Norm(p.style_code)||h.color&&!same(p,h)))return conflict();
 const hint={style:p.style_code,color:p.color_code};
 return {...source,key:'code:'+ov108Key(hint.style,hint.color),hint,caption:p.name+' · '+p.color_code,method:'name'};
}
function ov125ManualProducts(byId,term){
 const tokens=ov125Tokens(term);
 return [...byId.values()].filter(p=>{
  const text=ov125TokenKey(ov125Tokens([p.style_code,p.color_code,p.color,p.name].join(' ')));
  return tokens.every(t=>text.includes(t));
 }).sort((a,b)=>String(a.style_code).localeCompare(String(b.style_code),'en',{numeric:true})||String(a.color_code||a.color||'').localeCompare(String(b.color_code||b.color||''),'ko'));
}
function ov108BuildPlan(entries,products,manual=new Map(),excluded=new Set()){
 const index=new Map(),byId=new Map(),sources=new Map(),issues=[],nameIndex=ov125NameIndex(products);
 for(const p of products){
  if(!ov108ProductOK(p))continue;
  const id=String(p.release_id);
  if(byId.has(id))throw Error('촬영 대상 식별 오류');
  byId.set(id,p);
  if(!p.color_code)continue;
  const key=ov108Key(p.style_code,p.color_code);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(p);
 }
 for(const entry of entries){
  if(excluded.has(entry.id))continue;
  if(entry.error){issues.push(entry);continue}
  const source=ov125EffectiveSource(entry,nameIndex);
  if(!sources.has(source.key))sources.set(source.key,{key:source.key,caption:source.caption,hint:source.hint,conflict:source.conflict,entries:[]});
  const group=sources.get(source.key);if(source.method==='name')group.nameMatched=true;group.entries.push(entry);
 }
 const targets=new Map(),unmatched=[];
 for(const source of sources.values()){
  const matches=source.hint?(index.get(ov108Key(source.hint.style,source.hint.color))||[]):[];
  const automatic=!source.conflict&&matches.length===1?matches[0]:null;
  const assigned=manual.has(source.key)?byId.get(manual.get(source.key)):null;
  const product=manual.has(source.key)?assigned:automatic;
  if(!product){unmatched.push({...source,reason:source.conflict?'파일명·폴더명 충돌 또는 동일 상품명 중복':source.hint?(matches.length?'동일 품번·컬러 대상 중복':'선택한 차수에 일치하는 발송 상품 없음'):'품번·색상코드 확인 필요'});continue}
  const id=String(product.release_id);
  if(!targets.has(id))targets.set(id,{id,product,entries:[],sources:[]});
  const target=targets.get(id);target.entries.push(...source.entries);target.sources.push({...source,manual:!!assigned});
 }
 const groups=[...targets.values()].sort((a,b)=>String(a.product.style_code).localeCompare(String(b.product.style_code),'en',{numeric:true})||String(a.product.color_code||a.product.color).localeCompare(String(b.product.color_code||b.product.color),'ko'));
 for(const group of groups){
  group.entries.sort((a,b)=>a.source.seq-b.source.seq||a.file.name.localeCompare(b.file.name,'ko',{numeric:true})||a.id-b.id);
  group.error=group.entries.length>8?'8장 초과 · 불필요한 파일을 제외해주세요.':group.entries.length<1?'이미지 없음':'';
 }
 return {groups,unmatched,issues,byId};
}
function ov108SameTarget(a,b){
 return !!b&&String(a.release_id)===String(b.release_id)&&String(a.dispatch_id)===String(b.dispatch_id)&&a.season===b.season&&Number(a.wave)===Number(b.wave)&&ov108Key(a.style_code,a.color_code||a.color)===ov108Key(b.style_code,b.color_code||b.color)&&ov108Revision(a)===ov108Revision(b);
}
function ov108SameImages(saved,images){
 return Array.isArray(saved)&&saved.length===images.length&&images.every((im,i)=>saved[i]?.path===im.path&&saved[i]?.view===im.view);
}
async function ov108SaveGroup(group,task,api){
 const {current,readTarget,upload,remove,save,readSaved,makeId,digest,user,progress=()=>{}}=api;
 const product=group.product;
 const check=()=>{if(!current())throw Error('작업이 중단되었습니다.')};
 const verify=async()=>{check();const fresh=await readTarget(product);check();if(!ov108SameTarget(product,fresh))throw Error('발송 또는 촬영 차수가 변경되었습니다. 최신 목록 확인 후 다시 선택해주세요.')};
 if(task.status==='success')return task;
 let uploaded=[];
 try{
  if(task.request){
   // An ambiguous response must never create a second revision. Check the immutable request ID first.
   check();const existing=await readSaved(task.request.p_id);check();
   if(existing){
    if(String(existing.release_id)!==String(product.release_id)||String(existing.dispatch_id)!==String(product.dispatch_id)||!ov108SameImages(existing.images,task.request.p_images)||!Number.isSafeInteger(Number(existing.revision))||Number(existing.revision)<1)throw Error('저장된 요청 정보 불일치 · 수동 확인 필요');
    task.status='success';task.revision=Number(existing.revision);task.message=task.revision+'차 등록 완료 (기존 요청 확인)';return task;
   }
   await verify();
  }else{
   await verify();
   if(group.error||!group.entries.length||group.entries.length>8)throw Error('이미지 수량 확인 필요');
   const id=makeId(),images=[],seen=new Set();
   let duplicated=0;
   for(const entry of group.entries){
    check();
    const f=entry.file,hash=await digest(f);check();
    if(seen.has(hash)){duplicated++;continue}seen.add(hash);
    const path=user+'/'+id+'/'+makeId()+'.'+OV91_EXT[f.type];
    progress('이미지 '+(images.length+1)+' / '+group.entries.length+'장 업로드 중');
    // Track attempted paths as well: on failed upload there is no DB row referring to this fresh request.
    uploaded.push(path);await upload(path,f);check();images.push({path,view:Object.hasOwn(OV91_VIEWS,entry.view)?entry.view:'other'});
   }
   if(!images.length)throw Error('저장할 이미지 없음');
   await verify();
   task.request={p_id:id,p_release:product.release_id,p_dispatch:product.dispatch_id,p_notes:'',p_images:images};task.duplicates=duplicated;
  }
  check();progress('촬영 결과 저장 중');
  const revision=await save(task.request);check();
  if(!Number.isSafeInteger(revision)||revision<1)throw Error('저장 응답 확인 필요');
  task.status='success';task.revision=revision;task.message=revision+'차 등록 완료'+(task.duplicates?' · 중복 '+task.duplicates+'장 제외':'')+(revision!==ov108Revision(product)+1?' · 저장 직전 다른 촬영본 등록 여부 확인 필요':'');
 }catch(e){
  if(!task.request&&uploaded.length){try{await remove(uploaded)}catch{/* fresh unlinked paths only; never delete after attempted RPC */}}
  task.status=task.request?'uncertain':'failed';task.message=(task.request?'저장 확인 필요: ':'등록 실패: ')+(e.message||String(e));
 }
 return task;
}
async function ov108RunBatch(groups,tasks,api,notify=()=>{}){
 if(!groups.length||groups.length>OV108_MAX_PRODUCTS||new Set(groups.map(g=>g.id)).size!==groups.length)throw Error('일괄 등록 대상 확인 필요');
 let cursor=0;
 async function worker(){
  while(api.current()&&cursor<groups.length){
   const g=groups[cursor++],task=tasks.get(g.id)||{status:'waiting',message:''};tasks.set(g.id,task);
   task.status='running';task.message='최신 상품 확인 중';notify(g,task);
   await ov108SaveGroup(g,task,{...api,progress:message=>{task.message=message;notify(g,task)}});
   notify(g,task);
  }
 }
 await Promise.all(Array.from({length:Math.min(2,groups.length)},worker));
}
async function ov108OpenBatch({seasons,initialSeason,initialWave,current,refresh}){
 if(!current()||!(admin()||profile.role==='deputy_admin')||document.querySelector('dialog[open]'))return;
 const user=profile.id,{d,q,close,setBusy}=ov89Dialog('촬영 결과 일괄 등록','<div class="ov108-head"><div class="ov89-form-grid"><label>시즌<select data-season>'+seasons.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><label>발매 차수<select data-wave>'+[1,2,3,4].map(w=>'<option value="'+w+'">'+w+'차</option>').join('')+'</select></label></div><p data-scope class="ov91-caption" role="status"></p><div class="ov108-pickers"><label class="ov108-pick">이미지 파일 선택<input type="file" multiple data-files accept="image/jpeg,image/png,image/webp"></label><label class="ov108-pick">폴더 통째로 선택<input type="file" webkitdirectory multiple data-folder></label></div><p class="ov91-caption">예: OVC47AJK103_BLK_FRONT_01.jpg 또는 OVC47AJK103_BLK 폴더. JPG·PNG·WEBP 장당 10MB, 상품별 8장, 최대 500장·1.5GB. 상품명+컬러코드가 정확히 일치하는 파일명·폴더명도 연결합니다. 파일을 다시 선택하면 이전 선택은 교체됩니다.</p><p data-input-message role="status"></p></div><div class="ov108-summary"><strong data-summary>이미지 선택 대기</strong><div><button type="button" data-select-new>최초 촬영본만 선택</button> <button type="button" data-select-all>추가 촬영본도 선택</button> <button type="button" data-clear>선택 해제</button> <button type="button" data-restore hidden>제외 파일 복원</button></div></div><div data-preview class="ov108-preview"></div><details data-unmatched-wrap hidden class="ov108-unmatched" open><summary data-unmatched-title></summary><div data-unmatched></div></details><details data-issues-wrap hidden class="ov108-unmatched"><summary data-issues-title></summary><div data-issues></div></details><div class="ov108-footer"><p data-status role="status" aria-live="polite"></p><div class="ov89-dialog-footer"><button type="button" data-close-list>닫기</button><button type="button" class="primary" data-save disabled>선택 촬영본 등록</button></div></div>');
 d.classList.add('ov91-dialog','ov108-dialog');
 const alive=()=>current()&&d.isConnected&&profile?.id===user;
 let products=[],entries=[],plan={groups:[],unmatched:[],issues:[],byId:new Map()},manual=new Map(),manualSearch=new Map(),excluded=new Set(),selection=new Map(),tasks=new Map(),frozen=null,working=false,loading=false,scopeReady=false,seq=0,urls=new Map(),expanded=new Set(),uploaderStarted=false;
 const scope=()=>({p_season:q('[data-season]').value,p_wave:Number(q('[data-wave]').value),p_search:''});
 q('[data-season]').value=seasons.includes(initialSeason)?initialSeason:ov94UpcomingSeason();
 if(!q('[data-season]').value)q('[data-season]').value=seasons.at(-1);
 q('[data-wave]').value=String(initialWave>=1&&initialWave<=4?initialWave:1);
 const cleanup=()=>{for(const url of urls.values())URL.revokeObjectURL(url);urls.clear()};
 const observer=new MutationObserver(()=>{if(!d.isConnected){cleanup();observer.disconnect()}});observer.observe(document.body,{childList:true,subtree:true});
 const requestClose=()=>{if(working||loading)return;if([...tasks.values()].some(t=>t.status==='uncertain')&&!confirm('저장 결과 확인이 필요한 상품이 있습니다. 닫은 뒤 촬영 이력을 확인한 후 재등록해주세요. 닫을까요?'))return;cleanup();observer.disconnect();close();if(uploaderStarted&&current())void refresh()};
 d.querySelector('[data-close]').onclick=requestClose;d.oncancel=e=>{e.preventDefault();requestClose()};q('[data-close-list]').onclick=requestClose;
 const say=message=>{if(alive())q('[data-status]').textContent=message};
 function thumb(entry){
  if(!entry)return '';
  if(!urls.has(entry.id))urls.set(entry.id,URL.createObjectURL(entry.file));
  return '<img class="ov108-thumb" loading="lazy" src="'+esc(urls.get(entry.id))+'" alt="선택 이미지 미리보기">';
 }
 function options(source){
  const query=manualSearch.get(source.key)||'',matches=ov125ManualProducts(plan.byId,query);
  const placeholder='<option value="">'+(matches.length?'상품을 선택하세요 ('+matches.length+'개)':'일치하는 상품 없음')+'</option>';
  return placeholder+matches.map(p=>'<option value="'+esc(p.release_id)+'" '+(manual.get(source.key)===String(p.release_id)?'selected':'')+'>'+esc(p.style_code+' · '+(p.color_code||p.color||'컬러 미등록')+' · '+(p.name||'')+' · '+(ov108Revision(p)?ov108Revision(p)+'차':'미등록'))+'</option>').join('');
 }
 const selected=g=>!g.error&&(selection.has(g.id)?selection.get(g.id):ov108Revision(g.product)===0);
 const targets=()=>frozen?frozen.filter(g=>tasks.get(g.id)?.status!=='success'):scopeReady?plan.groups.filter(selected):[];
 function sync(){
  if(!alive())return;
  const locked=working||loading||!!frozen;
  for(const el of d.querySelectorAll('[data-season],[data-wave],[data-files],[data-folder],[data-select-new],[data-select-all],[data-clear],[data-restore],[data-unassign],[data-group],[data-manual],[data-exclude],[data-view],[data-manual-search],[data-manual-exclude]'))el.disabled=locked||(el.hasAttribute('data-group')&&!!plan.groups[Number(el.dataset.group)]?.error)||((el.hasAttribute('data-files')||el.hasAttribute('data-folder'))&&!scopeReady);
  setBusy(working||loading);q('[data-close-list]').disabled=working||loading;q('[data-restore]').hidden=!excluded.size||!!frozen;
  const picked=targets(),files=picked.reduce((n,g)=>n+g.entries.length,0);
  q('[data-save]').disabled=working||loading||!picked.length||picked.length>OV108_MAX_PRODUCTS;
  q('[data-save]').textContent=frozen?picked.length+'개 미완료 상품 다시 확인·등록':picked.length+'개 상품 · '+files+'장 등록';
  q('[data-summary]').textContent=entries.length?plan.groups.length+'개 상품 연결 · '+plan.unmatched.reduce((n,g)=>n+g.entries.length,0)+'장 미매칭 · '+plan.issues.length+'장 형식 제외 · '+excluded.size+'장 직접 제외':'이미지 선택 대기';
 }
 function draw(){
  if(!alive())return;
  plan=ov108BuildPlan(entries,products,manual,excluded);
  const groupHTML=plan.groups.map((g,i)=>{
   const p=g.product,t=tasks.get(g.id),rev=ov108Revision(p),checked=frozen?frozen.some(x=>x.id===g.id):selected(g),notes=g.sources.some(x=>x.manual)?'직접 연결':g.sources.some(x=>x.nameMatched)?'상품명·컬러 일치':'품번·컬러 일치';
   return '<article class="ov108-group"><div class="ov108-row"><input type="checkbox" aria-label="'+esc(p.style_code+' '+p.color_code+' 선택')+'" data-group="'+i+'" '+(checked?'checked':'')+'>'+thumb(g.entries[0])+'<div class="ov108-product"><strong>'+esc(p.name||p.style_code)+'</strong><small>'+esc(p.style_code+' · '+(p.color_code||p.color||'컬러 미등록')+' · '+notes)+'</small></div><div class="ov108-revision"><span class="ov89-tag '+(rev?'':'ready')+'">'+(rev?'기존 '+rev+'차 → 새 촬영본':'최초 촬영본')+'</span><small>'+g.entries.length+'장</small></div><span data-task="'+i+'" class="ov108-result '+(t?.status||'')+'">'+esc(t?.message||g.error||'')+'</span></div><details data-detail="'+i+'" '+(expanded.has(g.id)?'open':'')+'><summary>파일 '+g.entries.length+'장 · 이미지 종류 확인 및 제외</summary>'+g.sources.map((source,j)=>source.manual?'<div class="ov108-source"><span>'+esc(source.caption)+' · 직접 연결</span><button type="button" data-unassign="'+i+':'+j+'">연결 해제</button></div>':'').join('')+'<div class="ov108-file-grid">'+g.entries.map(entry=>'<div class="ov108-file ov125-file-preview">'+thumb(entry)+'<span title="'+esc(entry.file.name)+'">'+esc(entry.file.name)+'</span><select aria-label="이미지 종류" data-view="'+entry.id+'">'+Object.entries(OV91_VIEWS).map(([v,label])=>'<option value="'+v+'" '+(entry.view===v?'selected':'')+'>'+label+'</option>').join('')+'</select><button type="button" data-exclude="'+entry.id+'">제외</button></div>').join('')+'</div></details></article>';
  }).join('');
  q('[data-preview]').innerHTML=groupHTML||'<p class="ov89-empty">'+(entries.length?'자동 또는 직접 연결된 상품이 없습니다.':'이미지 파일 또는 폴더를 선택해주세요.')+'</p>';
  q('[data-unmatched-wrap]').hidden=!plan.unmatched.length;q('[data-unmatched-title]').textContent='미매칭 '+plan.unmatched.reduce((n,g)=>n+g.entries.length,0)+'장 · 직접 상품 연결';
  q('[data-unmatched]').innerHTML=plan.unmatched.map((g,i)=>'<article class="ov108-manual">'+thumb(g.entries[0])+'<div><strong>'+esc(g.caption)+'</strong><small>'+esc(g.reason)+' · '+g.entries.length+'장</small><small>'+esc(g.entries.map(e=>e.file.name).join(' / '))+'</small></div><div class="ov125-manual-control"><label>연결할 상품 검색<input type="search" data-manual-search="'+i+'" value="'+esc(manualSearch.get(g.key)||'')+'" placeholder="상품명 / 품번 / 컬러" maxlength="200"></label><label class="ov125-manual-select"><span class="ov125-sr">연결할 상품</span><select data-manual="'+i+'" aria-label="연결할 상품">'+options(g)+'</select></label><button type="button" data-manual-exclude="'+i+'">이 파일 묶음 제외</button></div></article>').join('');
  q('[data-issues-wrap]').hidden=!plan.issues.length;q('[data-issues-title]').textContent='지원하지 않는 파일 '+plan.issues.length+'개';
  q('[data-issues]').innerHTML=plan.issues.map(e=>'<div>'+esc(e.file.name)+' · '+esc(e.error)+'</div>').join('');
  for(const box of q('[data-preview]').querySelectorAll('[data-detail]'))box.ontoggle=()=>{const g=plan.groups[Number(box.dataset.detail)];if(g){if(box.open)expanded.add(g.id);else expanded.delete(g.id)}};
  sync();
 }
 function resetFileState(){manual.clear();manualSearch.clear();excluded.clear();selection.clear();expanded.clear();tasks.clear();frozen=null;cleanup()}
 async function loadScope(){
  if(!alive()||working||frozen)return;const n=++seq;loading=true;scopeReady=false;products=[];manual.clear();manualSearch.clear();selection.clear();draw();q('[data-scope]').textContent='발송 상품 전체 조회 중…';
  try{
   const s=scope(),map=await ov96Paged('ov91_products',s,false,()=>alive()&&n===seq);
   if(!alive()||n!==seq||!map)return;
   products=[...map.values()].filter(p=>p.season===s.p_season&&Number(p.wave)===s.p_wave&&ov108ProductOK(p));
   scopeReady=true;q('[data-scope]').textContent=products.length+'개 품번·컬러 조회 · 스튜디오 발송 상품 기준';
  }catch(e){if(alive()&&n===seq)q('[data-scope]').textContent='목록 조회 실패: '+e.message}
  finally{if(alive()&&n===seq){loading=false;draw()}}
 }
 function inputFiles(files){
  if(!alive()||working||frozen||!scopeReady)return;
  const list=[...files];if(!list.length)return;
  // Folder selection can contain unrelated documents; report them without uploading.
  const valid=list.filter(f=>Object.hasOwn(OV91_EXT,f.type)&&/\.(?:jpe?g|png|webp)$/i.test(f.name)&&f.size>0&&f.size<=10485760);
  if(valid.length>OV108_MAX_FILES||valid.reduce((sum,f)=>sum+f.size,0)>OV108_MAX_BYTES||list.length>3000){q('[data-input-message]').textContent='한 번에 이미지 500장, 총 1.5GB 이하로 나눠서 선택해주세요.';return}
  resetFileState();entries=list.map((file,id)=>{
   const source=ov108Source(file),error=!Object.hasOwn(OV91_EXT,file.type)||!/\.(?:jpe?g|png|webp)$/i.test(file.name)?'지원하지 않는 파일 형식':file.size<1||file.size>10485760?'장당 10MB 이하만 가능':'';
   return {id,file,source,view:source.view,error};
  });
  q('[data-input-message]').textContent='선택된 이미지 '+valid.length+'장 · 미매칭 파일은 직접 연결하거나 제외 상태로 두세요.';say('');draw();
 }
 q('[data-season]').onchange=()=>void loadScope();q('[data-wave]').onchange=()=>void loadScope();
 for(const key of ['files','folder'])q('[data-'+key+']').onchange=e=>{inputFiles(e.target.files);e.target.value=''};
 q('[data-select-new]').onclick=()=>{if(!frozen&&!working){for(const g of plan.groups)selection.set(g.id,ov108Revision(g.product)===0);draw()}};
 q('[data-select-all]').onclick=()=>{if(!frozen&&!working){for(const g of plan.groups)selection.set(g.id,!g.error);draw()}};
 q('[data-clear]').onclick=()=>{if(!frozen&&!working){for(const g of plan.groups)selection.set(g.id,false);draw()}};
 q('[data-restore]').onclick=()=>{if(!frozen&&!working){excluded.clear();draw()}};
 q('[data-preview]').onchange=e=>{
  if(frozen||working)return;const t=e.target;
  if(t.hasAttribute('data-group')){const g=plan.groups[Number(t.dataset.group)];if(g)selection.set(g.id,t.checked);sync()}
  if(t.hasAttribute('data-view')){const entry=entries[Number(t.dataset.view)];if(entry&&Object.hasOwn(OV91_VIEWS,t.value))entry.view=t.value}
 };
 q('[data-preview]').onclick=e=>{
  if(frozen||working)return;const b=e.target.closest('[data-exclude],[data-unassign]');if(!b)return;
  if(b.hasAttribute('data-unassign')){const [i,j]=b.dataset.unassign.split(':').map(Number),source=plan.groups[i]?.sources[j];if(source){manual.delete(source.key);draw()}return}
  const id=Number(b.dataset.exclude);if(entries[id]){excluded.add(id);draw()}
 };
 q('[data-unmatched]').oninput=e=>{
  if(frozen||working||loading)return;
  const i=e.target.dataset.manualSearch;if(i===undefined)return;
  const g=plan.unmatched[Number(i)];if(!g)return;
  manualSearch.set(g.key,e.target.value);
  const select=q('[data-manual="'+i+'"]');if(select)select.innerHTML=options(g);
 };
 q('[data-unmatched]').onclick=e=>{
  if(frozen||working||loading)return;
  const b=e.target.closest('[data-manual-exclude]');if(!b)return;
  const g=plan.unmatched[Number(b.dataset.manualExclude)];if(!g)return;
  for(const entry of g.entries)excluded.add(entry.id);
  draw();
 };
 q('[data-unmatched]').onchange=e=>{
  if(frozen||working)return;const t=e.target;if(!t.hasAttribute('data-manual'))return;
  const g=plan.unmatched[Number(t.dataset.manual)];if(!g||!plan.byId.has(t.value))return;
  manual.set(g.key,t.value);draw();
 };
 q('[data-save]').onclick=async()=>{
  if(!alive()||working||loading||!scopeReady)return;
  const chosen=targets();if(!chosen.length||chosen.length>OV108_MAX_PRODUCTS)return;
  if(!frozen){
   const extra=chosen.filter(g=>ov108Revision(g.product)>0).length,skips=plan.unmatched.reduce((n,g)=>n+g.entries.length,0)+plan.issues.length+excluded.size;
   if(!confirm(chosen.length+'개 상품의 촬영 결과를 등록할까요?'+(extra?'\n기존 촬영본 '+extra+'개는 덮어쓰지 않고 새 차수로 등록되어 다시 컨펌이 필요합니다.':'')+(skips?'\n미매칭·제외 파일 '+skips+'장은 등록하지 않습니다.':'')))return;
   frozen=chosen.map(g=>({...g,entries:g.entries.map(e=>({...e}))}));
  }
  working=true;uploaderStarted=true;sync();say('촬영본 등록 중…');
  const bucket=db.storage.from(OV91_BUCKET),api={current:alive,user,makeId:()=>crypto.randomUUID(),digest:ov61Digest,
   readTarget:async(p)=>{const map=await ov96Paged('ov91_products',{p_season:p.season,p_wave:Number(p.wave),p_search:p.style_code},false,alive);return map?.get(String(p.release_id))||null},
   upload:async(path,file)=>{const {error}=await bucket.upload(path,file,{contentType:file.type,upsert:false});if(error)throw Error(error.message||'업로드 실패')},
   remove:paths=>bucket.remove(paths),save:payload=>rpc('ov91_save',payload),
   readSaved:async(id)=>{const {data,error}=await db.from('ov91_result').select('id,release_id,dispatch_id,revision,images').eq('id',id).maybeSingle();if(error)throw Error(error.message);return data}
  };
  try{
   await ov108RunBatch(chosen,tasks,api,(g,t)=>{
    if(!alive())return;
    const i=plan.groups.findIndex(x=>x.id===g.id),item=q('[data-task="'+i+'"]');if(item){item.textContent=t.message;item.className='ov108-result '+t.status}
    const done=frozen.filter(x=>tasks.get(x.id)?.status==='success').length,failed=frozen.filter(x=>['failed','uncertain'].includes(tasks.get(x.id)?.status)).length;
    say('등록 완료 '+done+' / '+frozen.length+'개 · 재확인 '+failed+'개');
   });
  }catch(e){say('일괄 처리 중단: '+e.message)}
  finally{if(alive()){working=false;draw();const ok=frozen.filter(g=>tasks.get(g.id)?.status==='success').length,uncertain=frozen.filter(g=>tasks.get(g.id)?.status==='uncertain').length;say('등록 완료 '+ok+'개 · 미완료 '+(frozen.length-ok)+'개'+(uncertain?' · 저장 여부 확인 '+uncertain+'개 (동일 요청으로만 재확인)':'')+(ok===frozen.length?' · 마케팅 컨펌 목록에 자동 반영됩니다.':''))}}
 };
 await loadScope();
}

// V126 — shooting-result filters are computed over the complete scoped read, not a page.
const OV126_RESULT_STATES={all:'전체',pending:'결과 미등록',first:'최초 촬영본',additional:'추가 촬영·보정본',unknown:'기록 확인 필요'};
function ov126ResultKind(r){
 if(r?.revision===null&&!r.last_result)return 'pending';
 if(typeof r?.revision!=='number'&&typeof r?.revision!=='string'||String(r.revision).trim()==='')return 'unknown';
 const n=Number(r.revision);
 if(!Number.isSafeInteger(n)||n<0)return 'unknown';
 return n===0?(r.last_result?'unknown':'pending'):n===1?'first':'additional';
}
function ov126ResultCounts(rows){
 const out={all:rows.length,pending:0,first:0,additional:0,unknown:0};
 for(const row of rows)out[ov126ResultKind(row)]++;
 return out;
}
function ov126ResultScope(rows,state){return state==='all'?rows:rows.filter(r=>ov126ResultKind(r)===state)}
function ov126ThumbRecords(rows,records){
 const expected=new Map(rows.filter(r=>['first','additional'].includes(ov126ResultKind(r))).map(r=>[String(r.release_id),Number(r.revision)])),out=new Map(),duplicate=new Set();
 for(const r of records){
  const id=String(r.release_id);
  if(!expected.has(id)||Number(r.revision)!==expected.get(id))continue;
  if(out.has(id)){duplicate.add(id);continue}
  out.set(id,Array.isArray(r.images)?r.images:[]);
 }
 for(const id of duplicate)out.delete(id);
 return out;
}
function ov126ThumbImages(images){
 const order=['front','back','side','detail','model','other'];
 return (Array.isArray(images)?images:[]).filter(x=>typeof x?.path==='string'&&x.path.trim()).map((image,index)=>({image,index})).sort((a,b)=>(order.indexOf(a.image.view)+1||99)-(order.indexOf(b.image.view)+1||99)||a.index-b.index).map(x=>x.image);
}
async function ov91Page(ticket){
 const c=$('#content'),user=profile.id,write=admin()||profile.role==='deputy_admin',current=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true;
 const seasons=ov94ReleaseSeasons(Array.from({length:12},(_,i)=>{const y=Number(today().slice(2,4))+2-Math.floor(i/2);return String(y).padStart(2,'0')+(i%2?'SS':'FW')}));
 let offset=0,rows=[],allRows=[],state='all',more=false,busy=false,loaded=false,seq=0,drawToken=0,catalogPromise=null;
 const prefKey='ov126-shoot-filter:'+user;
 c.innerHTML='<section class="panel ov91-page ov126-page"><div class="ov91-toolbar"><div class="ov91-filters"><label>시즌<select data-season><option value="">전체 시즌</option>'+seasons.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><label>발매 차수<select data-wave><option value="0">전체 차수</option>'+ov89Waves(0)+'</select></label><label>상품 검색<input type="search" data-search maxlength="200" placeholder="상품명 / 품번 / 컬러 / 스튜디오"></label><button data-find>검색</button></div><div class="ov108-page-actions"><button data-refresh>새로고침</button>'+(write?' <button type="button" class="primary" data-bulk-shoot>촬영 결과 일괄 등록</button>':'')+'</div></div><div class="ov126-result-tabs" data-result-tabs role="group" aria-label="촬영 결과 등록 상태"></div><p data-status role="status" aria-live="polite"></p><div class="ov126-list-caption"><span>스튜디오 발송 상품 · 품번·컬러 단위</span><strong data-result-count></strong></div><div class="ov89-table-wrap" data-list></div><div class="ov90-pager"><button data-prev>이전</button><span data-page></span><button data-next>다음</button></div></section>';
 const q=s=>c.querySelector(s),say=(value,error=false)=>{if(current()){q('[data-status]').textContent=value;q('[data-status]').classList.toggle('ov89-error',error)}};
 const filtered=()=>ov126ResultScope(allRows,state);
 function sync(){
  if(!current())return;
  for(const el of c.querySelectorAll('button,select,input'))el.disabled=busy;
  q('[data-prev]').disabled=busy||offset===0;q('[data-next]').disabled=busy||!more;
  q('[data-page]').textContent=loaded?(filtered().length?(Math.floor(offset/30)+1)+' / '+Math.ceil(filtered().length/30)+' 페이지':'0 페이지'):'—';
  q('[data-result-count]').textContent=loaded?filtered().length+'개 품번·컬러':'';
 }
 function tabs(){
  const counts=ov126ResultCounts(allRows);
  q('[data-result-tabs]').innerHTML=Object.entries(OV126_RESULT_STATES).filter(([k])=>k!=='unknown'||counts.unknown||state==='unknown').map(([k,label])=>'<button type="button" data-result-state="'+k+'" aria-pressed="'+(state===k)+'"><span>'+esc(label)+'</span><strong>'+(loaded?counts[k]:'—')+'</strong></button>').join('');
 }
 async function paintThumbs(snapshot,token){
  const list=q('[data-list]'),nodes=[...list.querySelectorAll('[data-ov126-thumb]')];
  if(!nodes.length)return;
  const valid=node=>current()&&token===drawToken&&node.isConnected;
  const setLabel=(node,label)=>{if(valid(node))node.textContent=label};
  const registered=snapshot.filter(r=>['first','additional'].includes(ov126ResultKind(r)));
  const registeredNodes=nodes.filter(node=>['first','additional'].includes(ov126ResultKind(snapshot[Number(node.dataset.ov126Thumb)])));
  const pendingNodes=nodes.filter(node=>ov126ResultKind(snapshot[Number(node.dataset.ov126Thumb)])==='pending');
  async function work(queue,fn){let i=0;await Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{while(i<queue.length){const node=queue[i++];if(!valid(node))continue;try{await fn(node)}catch{setLabel(node,'조회 불가')}}}))}
  const registeredJob=async()=>{
   if(!registered.length)return;
   let entries;
   try{
    const ids=registered.map(r=>r.release_id),revs=[...new Set(registered.map(r=>Number(r.revision)))];
    const {data,error}=await db.from('ov91_result').select('release_id,revision,images').in('release_id',ids).in('revision',revs);
    if(error||!Array.isArray(data))throw Error('촬영 이미지 조회 실패');
    entries=ov126ThumbRecords(registered,data);
   }catch{for(const node of registeredNodes)setLabel(node,'촬영본 조회 불가');return}
   await work(registeredNodes,async node=>{
    const r=snapshot[Number(node.dataset.ov126Thumb)],images=ov126ThumbImages(entries.get(String(r.release_id)));
    if(!images.length){setLabel(node,'촬영본 조회 불가');return}
    let url=null;
    for(const image of images){
     if(!valid(node))return;
     try{const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(image.path,600);if(!error&&data?.signedUrl){url=data.signedUrl;break}}catch{}
    }
    if(!url){setLabel(node,'촬영본 조회 불가');return}if(!valid(node))return;
    const img=document.createElement('img');img.alt=(r.name||r.style_code)+' '+r.revision+'차 촬영본';img.referrerPolicy='no-referrer';img.decoding='async';img.loading='lazy';
    img.onerror=()=>setLabel(node,'촬영본 조회 불가');node.replaceChildren(img);img.src=url;
   });
  };
  const pendingJob=async()=>{
   if(!pendingNodes.length)return;
   const loadSeq=seq;
   if(!catalogPromise)catalogPromise=ov60ReadRows(()=>current()&&seq===loadSeq).then(data=>data?new Map(ov89Catalog(data).map(g=>[g.key,g])):null).catch(()=>null);
   const catalog=await catalogPromise;
   if(!catalog){for(const node of pendingNodes)setLabel(node,'참고 이미지 조회 불가');return}
   await work(pendingNodes,async node=>{
    const r=snapshot[Number(node.dataset.ov126Thumb)],entries=ov120GuideImages(catalog.get(ov89Key(r)));
    if(!entries.length){setLabel(node,'이미지 없음');return}
    await ov58Paint(node,r,()=>valid(node),entries);
   });
  };
  await Promise.allSettled([registeredJob(),pendingJob()]);
 }
 function render(){
  if(!current())return;
  const scoped=filtered();offset=Math.min(offset,Math.max(0,Math.floor((scoped.length-1)/30)*30));rows=scoped.slice(offset,offset+30);more=offset+30<scoped.length;
  tabs();
  q('[data-list]').innerHTML=rows.length?'<table class="ov89-table ov91-table ov126-table"><thead><tr><th>상품명 / 품번</th><th>컬러</th><th>발매</th><th>최근 발송</th><th>촬영 결과</th><th>관리</th></tr></thead><tbody>'+rows.map((r,i)=>{
   const kind=ov126ResultKind(r),registered=kind==='first'||kind==='additional',thumbLabel=registered?'최신 촬영본':kind==='pending'?'상품 참고 이미지':'기록 확인 필요';
   return '<tr><td><div class="ov96-product ov126-product"><div class="ov126-thumb-wrap"><button type="button" class="ov96-thumb ov126-thumb" data-open="'+i+'" data-ov126-thumb="'+i+'" aria-label="'+esc((r.name||r.style_code)+' '+thumbLabel+' 이력 열기')+'"><span>'+(kind==='unknown'?'확인 필요':'불러오는 중')+'</span></button><small>'+esc(thumbLabel)+'</small></div><div><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+'</small></div></div></td><td>'+esc([r.color_code,r.color].filter(Boolean).join(' · '))+'</td><td>'+esc(r.season)+' '+esc(r.wave)+'차</td><td>'+esc(r.studio)+'<small>'+esc(r.sent_date)+'</small></td><td><span class="ov89-tag ov126-result-tag '+kind+'">'+esc(registered?r.revision+'차 등록':OV126_RESULT_STATES[kind])+'</span>'+(registered?'<small>'+esc(ov91Round(Number(r.revision)))+'</small>':'')+(r.last_result?'<small>'+esc(ov91Date(r.last_result))+'</small>':'')+'</td><td><button type="button" data-open="'+i+'" '+(write&&kind==='pending'?'data-quick-register class="ov126-quick"':'')+'>'+(write&&kind==='pending'?'결과 등록':write?'결과 관리':'결과 보기')+'</button></td></tr>';
  }).join('')+'</tbody></table>':'<div class="ov89-empty">'+(!loaded?'촬영 상품을 불러오지 못했습니다. 새로고침해주세요.':allRows.length?'선택한 등록 상태에 해당하는 상품이 없습니다.':'해당하는 발송 상품이 없습니다. 스튜디오 발송·회수에서 먼저 발송을 등록해주세요.')+'</div>';
  sync();void paintThumbs([...rows],++drawToken);
 }
 async function refresh(reset=false){
  if(!current()||busy)return;if(reset)offset=0;const n=++seq;busy=true;loaded=false;catalogPromise=null;drawToken++;allRows=[];rows=[];more=false;tabs();q('[data-list]').innerHTML='<div class="ov89-empty">조회 중…</div>';sync();say('촬영 상품 전체 조회 중…');
  try{
   const args={p_season:q('[data-season]').value,p_wave:Number(q('[data-wave]').value),p_search:q('[data-search]').value.trim()};
   const result=await ov96Paged('ov91_products',args,false,()=>current()&&n===seq);
   if(!current()||n!==seq||!result)return;
   allRows=[...result.values()];loaded=true;say('');
   try{sessionStorage.setItem(prefKey,JSON.stringify({season:args.p_season,wave:args.p_wave}))}catch{}
  }catch(e){if(current()&&n===seq){allRows=[];rows=[];more=false;loaded=false;say('조회 실패: '+e.message,true)}}
  finally{if(current()&&n===seq){busy=false;render()}}
 }
 async function openHistory(product,directRegister=false){
  const {d,q:el,close,setBusy}=ov89Dialog('촬영 결과 관리','<div class="ov89-detail"><strong>'+esc(product.name||product.style_code)+'</strong><small>'+esc([product.style_code,product.color_code,product.color].filter(Boolean).join(' · '))+' / '+esc(product.season)+' '+esc(product.wave)+'차 발매</small><small>최근 발송: '+esc(product.studio)+' · '+esc(product.sent_date)+'</small></div><div class="ov91-history-bar"><h3>촬영 이력</h3><div><button data-h-refresh>새로고침</button>'+(write?' <button class="primary" data-new>+ 촬영 결과 등록</button>':'')+'</div></div><p data-msg role="status" aria-live="polite"></p><div data-history></div><div data-form hidden></div>');
  d.classList.add('ov91-dialog');
  const alive=()=>current()&&d.isConnected;
  let history=[],left='',right='',working=false,draw=0,formOpen=false;
  function setWorking(value){
   working=value;setBusy(value);
   for(const b of d.querySelectorAll('button,input,select,textarea'))b.disabled=value;
  }
  function message(value){if(alive())el('[data-msg]').textContent=value}
  async function readHistory(){
   const collected=[];let pos=0;
   while(alive()){
    const {data,error,count}=await db.from('ov91_result').select('id,revision,notes,images,created_at,dispatch_id',{count:'exact'}).eq('release_id',product.release_id).order('revision',{ascending:false}).range(pos,pos+99);
    if(error)throw Error(error.message);
    if(!Array.isArray(data)||!Number.isSafeInteger(count)||count>5000||(!data.length&&pos<count))throw Error('촬영 이력 응답 오류');
    collected.push(...data);pos+=data.length;if(pos>=count)return collected;
   }
   return null;
  }
  async function loadHistory(){
   if(!alive()||working||formOpen)return;
   setWorking(true);message('촬영 이력 조회 중…');
   try{
    const values=await readHistory();if(!alive()||!values)return;
    history=values;const defaults=ov91CompareDefaults(history);left=defaults.left;right=defaults.right;message('');renderHistory();return true;
   }catch(e){if(alive()){message('이력 조회 실패: '+e.message);el('[data-history]').replaceChildren()}}
   finally{if(alive())setWorking(false)}
  }
  function renderHistory(){
   if(!alive())return;
   const h=el('[data-history]');
   if(!history.length){h.innerHTML='<div class="ov89-empty">아직 등록된 촬영 결과가 없습니다.</div>';return}
   const opts='<option value="">차수 선택</option>'+history.map(r=>'<option value="'+esc(r.id)+'">'+esc(ov91Round(r.revision))+' · '+esc(ov91Date(r.created_at))+'</option>').join('');
   h.innerHTML='<div class="ov91-compare-controls"><label>비교 기준<select data-left>'+opts+'</select></label><label>확인할 촬영본<select data-right>'+opts+'</select></label></div><div data-compare class="ov91-compare"></div>';
   el('[data-left]').value=left;el('[data-right]').value=right;
   el('[data-left]').onchange=e=>{left=e.target.value;renderCompare()};el('[data-right]').onchange=e=>{right=e.target.value;renderCompare()};
   renderCompare();
  }
  function renderCompare(){
   if(!alive())return;const n=++draw,compare=el('[data-compare]');
   const chosen=[history.find(r=>r.id===left),history.find(r=>r.id===right)];
   compare.classList.toggle('single',!chosen[0]||!chosen[1]);
   compare.innerHTML=chosen.map((r,i)=>{
    if(!r)return '';
    return '<section class="ov91-revision"><div class="ov91-revision-head"><strong>'+esc(ov91Round(r.revision))+'</strong><small>'+esc(ov91Date(r.created_at))+'</small></div>'+(r.notes?'<p class="ov91-notes">'+esc(r.notes)+'</p>':'')+'<div class="ov91-photos">'+ov91OrderImages(r.images).map((im,j)=>'<figure><div class="ov91-img"><a data-image="'+i+'-'+j+'" target="_blank" rel="noopener noreferrer" aria-label="원본 크게 보기"><img alt="'+esc(OV91_VIEWS[im.view]||'촬영 이미지')+'" loading="lazy"><span>이미지 불러오는 중…</span></a></div><figcaption>'+esc(OV91_VIEWS[im.view]||'기타')+'<span>크게 보기</span></figcaption></figure>').join('')+'</div></section>';
   }).join('')||'<div class="ov89-empty">확인할 차수를 선택하세요.</div>';
   chosen.forEach((r,i)=>ov91OrderImages(r?.images).forEach(async(im,j)=>{
    const a=el('[data-image="'+i+'-'+j+'"]');if(!a)return;
    try{
     const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(im.path,600);
     if(error||!data?.signedUrl)throw Error(error?.message||'이미지 주소 없음');
     if(!alive()||n!==draw||!a.isConnected)return;
     const img=a.querySelector('img'),label=a.querySelector('span');
     img.onload=()=>{if(label.isConnected)label.hidden=true};img.onerror=()=>{label.hidden=false;label.textContent='이미지 조회 실패';a.removeAttribute('href')};
     a.href=data.signedUrl;img.src=data.signedUrl;
    }catch{if(alive()&&n===draw&&a.isConnected)a.querySelector('span').textContent='이미지 조회 실패'}
   }));
  }
  function openForm(){
   if(!write||working||formOpen||!alive())return;
   formOpen=true;const form=el('[data-form]');form.hidden=false;el('[data-history]').hidden=true;el('[data-new]').disabled=true;el('[data-h-refresh]').disabled=true;
   form.innerHTML='<div class="ov91-form"><h3>새 촬영본 등록</h3><p class="ov91-caption">저장 시 다음 촬영 차수가 자동 지정됩니다. 기존 결과는 유지됩니다.</p><label class="ov89-field">촬영·보정 메모<textarea data-notes rows="4" maxlength="4000" placeholder="촬영 결과 특이사항, 이전 보정 반영 내용 등"></textarea></label><label class="ov89-field">이미지 선택 (JPG / PNG / WEBP, 최대 8장 · 장당 10MB)<input data-files type="file" accept="image/jpeg,image/png,image/webp" multiple></label><div class="ov91-picked" data-picked></div><p data-upload-status role="status" aria-live="polite"></p><div class="ov91-actions"><button data-cancel>취소</button><button class="primary" data-store disabled>등록하기</button></div></div>';
   let picked=[],urls=[],request=null;
   const clear=()=>{for(const u of urls)URL.revokeObjectURL(u);urls=[]};
   // Revocation on logout/navigation (dialog removal) as well as ordinary close.
   const observer=new MutationObserver(()=>{if(!d.isConnected||!form.isConnected){clear();observer.disconnect()}});
   observer.observe(document.body,{childList:true,subtree:true});
   function leave(){if(working)return;clear();observer.disconnect();formOpen=false;form.hidden=true;form.replaceChildren();el('[data-history]').hidden=false;el('[data-new]').disabled=false;el('[data-h-refresh]').disabled=false;message('')}
   function uploadMessage(t){if(alive())el('[data-upload-status]').textContent=t}
   el('[data-cancel]').onclick=()=>{if(!request||confirm('등록 결과가 불확실할 수 있습니다. 목록을 새로고침해 확인해주세요. 닫을까요?')){leave();void loadHistory()}};
   el('[data-files]').onchange=e=>{
    clear();picked=[];const files=[...e.target.files];
    if(files.length>8||files.some(f=>!OV91_EXT[f.type]||f.size<1||f.size>10485760)){
     e.target.value='';el('[data-picked]').replaceChildren();el('[data-store]').disabled=true;uploadMessage('이미지 형식, 장수 또는 용량을 확인해주세요.');return;
    }
    picked=files.map(f=>({file:f,view:'other'}));urls=picked.map(x=>URL.createObjectURL(x.file));
    el('[data-picked]').innerHTML=picked.map((x,i)=>'<figure><img src="'+esc(urls[i])+'" alt=""><figcaption>'+esc(x.file.name)+'</figcaption><label>촬영 구분<select data-kind="'+i+'">'+Object.entries(OV91_VIEWS).map(([key,label])=>'<option value="'+key+'" '+(key==='other'?'selected':'')+'>'+label+'</option>').join('')+'</select></label></figure>').join('');
    el('[data-picked]').querySelectorAll('[data-kind]').forEach(s=>s.onchange=()=>{picked[Number(s.dataset.kind)].view=s.value});
    el('[data-store]').disabled=!picked.length;uploadMessage('');
   };
   el('[data-store]').onclick=async()=>{
    if(!alive()||working||(!request&&!picked.length))return;
    setWorking(true);let uploaded=[],attempted=!!request,success=false;
    try{
     if(!request){
      const id=crypto.randomUUID(),images=[];
      for(const [i,x] of picked.entries()){
       if(!alive())throw Error('등록이 취소되었습니다.');
       uploadMessage('이미지 업로드 중 '+(i+1)+'/'+picked.length);
       const path=user+'/'+id+'/'+crypto.randomUUID()+'.'+OV91_EXT[x.file.type];
       const {error}=await db.storage.from(OV91_BUCKET).upload(path,x.file,{contentType:x.file.type,upsert:false});
       if(error)throw Error(error.message);uploaded.push(path);images.push({path,view:x.view});
      }
      request={p_id:id,p_release:product.release_id,p_dispatch:product.dispatch_id,p_notes:el('[data-notes]').value,p_images:images};
     }
     if(!alive())throw Error('등록이 취소되었습니다.');
     attempted=true;uploadMessage('촬영 결과 저장 중…');
     const revision=await rpc('ov91_save',request);
     if(!Number.isInteger(revision)||revision<1)throw Error('저장 응답을 확인할 수 없습니다.');
     success=true;
     if(alive()){setWorking(false);leave();await loadHistory();message(revision+'차 촬영 결과 등록 완료');void refresh();}
    }catch(e){
     if(!attempted&&uploaded.length){try{await db.storage.from(OV91_BUCKET).remove(uploaded)}catch{}request=null}
     if(alive())uploadMessage((attempted?'저장 결과 확인 필요 (동일 요청 재시도 가능): ':'업로드 실패: ')+e.message);
    }finally{
     if(alive()&&!success){
      setWorking(false);el('[data-h-refresh]').disabled=true;el('[data-new]').disabled=true;
      if(request){el('[data-files]').disabled=true;el('[data-notes]').disabled=true;for(const s of form.querySelectorAll('[data-kind]'))s.disabled=true;el('[data-store]').textContent='같은 요청 재시도'}
      el('[data-store]').disabled=!request&&!picked.length;
     }
    }
   };
  }
  el('[data-h-refresh]').onclick=()=>void loadHistory();if(write)el('[data-new]').onclick=openForm;
  const historyLoaded=await loadHistory();if(directRegister&&historyLoaded&&write&&alive()&&!history.length)openForm();
 }
 if(write)q('[data-bulk-shoot]').onclick=()=>{
  if(busy||!current())return;
  let season=q('[data-season]').value,wave=Number(q('[data-wave]').value);
  try{const saved=JSON.parse(sessionStorage.getItem('ov89-release-filter:'+user)||'null');if(!season)season=seasons.includes(saved?.season)?saved.season:ov94UpcomingSeason();if(!wave)wave=saved?.wave>=1&&saved?.wave<=4?saved.wave:1}catch{if(!season)season=ov94UpcomingSeason()}
  void ov108OpenBatch({seasons,initialSeason:season,initialWave:wave,current,refresh:()=>refresh(true)});
 };
 q('[data-find]').onclick=()=>void refresh(true);q('[data-refresh]').onclick=()=>void refresh(true);
 q('[data-season]').onchange=()=>void refresh(true);q('[data-wave]').onchange=()=>void refresh(true);
 q('[data-search]').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void refresh(true)}};
 q('[data-prev]').onclick=()=>{if(!busy&&offset>0){offset-=30;render()}};
 q('[data-next]').onclick=()=>{if(!busy&&more){offset+=30;render()}};
 q('[data-list]').onclick=e=>{const b=e.target.closest('[data-open]');if(b&&!busy&&rows[Number(b.dataset.open)])void openHistory(rows[Number(b.dataset.open)],b.hasAttribute('data-quick-register'))};
 q('[data-result-tabs]').onclick=e=>{const b=e.target.closest('[data-result-state]');if(!b||busy||!loaded||!Object.hasOwn(OV126_RESULT_STATES,b.dataset.resultState))return;state=b.dataset.resultState;offset=0;render()};
 let initSeason=ov94UpcomingSeason(),initWave=0;
 try{const own=JSON.parse(sessionStorage.getItem(prefKey)||'null'),shared=JSON.parse(sessionStorage.getItem('ov89-release-filter:'+user)||'null'),saved=own||shared;if(saved&&(saved.season===''||seasons.includes(saved.season)))initSeason=saved.season;if(saved&&Number.isInteger(Number(saved.wave))&&Number(saved.wave)>=0&&Number(saved.wave)<=4)initWave=Number(saved.wave)}catch{}
 q('[data-season]').value=seasons.includes(initSeason)?initSeason:'';q('[data-wave]').value=String(initWave);
 const jump=ov96TakeJump('촬영 결과 관리');if(jump){q('[data-season]').value=jump.season;q('[data-wave]').value=String(jump.wave<=4?jump.wave:0);q('[data-search]').value=jump.search;}
 await refresh(true);
 if(current()&&!busy&&jump?.releaseId){const index=allRows.findIndex(r=>String(r.release_id)===String(jump.releaseId));if(index>=0){offset=Math.floor(index/30)*30;render();void openHistory(allRows[index])}}

}

// V92 — marketing review is separate from inventory privileges and scoped to the latest shooting revision.
const OV92_STATES={all:'전체',pending:'컨펌 대기',changes:'추가 보정 요청',approved:'마케팅 확인 완료'};
const ov92Label=s=>OV92_STATES[s]||'컨펌 대기';
function ov92CurrentReview(results,reviews){
 const latest=[...results].sort((a,b)=>b.revision-a.revision)[0]||null;
 const event=latest?reviews.filter(r=>r.result_id===latest.id).sort((a,b)=>b.event_no-a.event_no)[0]||null:null;
 return {latest,event,state:event?.decision||'pending'};
}
function ov92Validate(decision,notes,previous){
 if(!['approved','changes'].includes(decision))return '컨펌 판정을 선택해주세요.';
 if(notes.length>4000)return '메모는 4,000자까지 입력할 수 있습니다.';
 if(decision==='changes'&&!notes.trim())return '추가 보정 요청 내용을 입력해주세요.';
 if(previous&&!notes.trim())return '판정 변경 사유를 입력해주세요.';
 return '';
}
function ov92Tag(state){return '<span class="ov92-tag '+(state==='approved'?'complete':state==='changes'?'changes':'pending')+'">'+esc(ov92Label(state))+'</span>'}
// V93 — separate design authorization; a design review belongs to one exact marketing approval.
const OV93_STATES={all:'전체',pending:'디자인 컨펌 대기',changes:'추가 보정 요청',approved:'디자인 확인 완료'};
function ov93CurrentReview(results,reviews,marketing){
 const latest=[...results].sort((a,b)=>b.revision-a.revision)[0]||null;
 const eligible=!!latest&&marketing?.result_id===latest.id&&marketing.decision==='approved';
 const event=eligible?reviews.filter(r=>r.result_id===latest.id&&r.marketing_review_id===marketing.id).sort((a,b)=>b.event_no-a.event_no)[0]||null:null;
 return {latest,event,state:eligible?(event?.decision||'pending'):'blocked',eligible};
}
function ov93Tag(state){
 const label=OV93_STATES[state]||(state==='blocked'?'마케팅 확인 대기':'디자인 컨펌 대기');
 return '<span class="ov92-tag '+(state==='approved'?'complete':state==='changes'?'changes':'pending')+'">'+esc(label)+'</span>';
}
// V107 — direct bulk approval of selected, actually reviewed pending shooting results.
const OV107_MAX=100;
async function ov107ApproveOne(row,team,call,alive,makeId){
 if(!alive())throw Error('작업이 중단되었습니다.');
 if(!row.release_id||row.state!=='pending'||!Number.isSafeInteger(Number(row.revision))||Number(row.revision)<1)throw Error('확인 대기 항목이 아닙니다.');
 const info=await call('ov93_detail',{p_release:row.release_id});
 if(!alive())throw Error('작업이 중단되었습니다.');
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews))throw Error('컨펌 정보 조회 실패');
 const design=team==='design';
 if(design?info.can_review!==true:info.can_marketing!==true)throw Error('컨펌 권한 없음');
 const cur=design?ov93CurrentReview(info.results,info.reviews,info.marketing_current):ov92CurrentReview(info.results,info.marketing_reviews);
 if(cur.state!=='pending'||cur.event||!cur.latest?.id||Number(cur.latest.revision)!==Number(row.revision)||(row.result_id&&String(row.result_id)!==String(cur.latest.id)))throw Error('촬영본 또는 컨펌 상태가 변경됨');
 if(design&&(!cur.eligible||!info.marketing_current?.id||(row.marketing_review_id&&String(row.marketing_review_id)!==String(info.marketing_current.id))))throw Error('마케팅 승인 변경 또는 확인 필요');
 if(!Array.isArray(cur.latest.images)||!cur.latest.images.length)throw Error('촬영 이미지 확인 필요');
 const payload={p_id:makeId(),p_result:cur.latest.id,p_previous:null,p_decision:'approved',p_notes:''};
 if(design)payload.p_marketing=info.marketing_current.id;
 if(!alive())throw Error('작업이 중단되었습니다.');
 const result=await call(design?'ov93_record':'ov92_record',payload);
 if(result!==payload.p_id)throw Error('저장 응답 확인 필요');
}
async function ov107ApproveBatch(selection,{team,call,alive,makeId,progress=()=>{}}){
 if(!['marketing','design'].includes(team)||!selection.length||selection.length>OV107_MAX||new Set(selection.map(r=>String(r.release_id))).size!==selection.length)throw Error('일괄 컨펌 대상 확인 필요');
 const out=selection.map(r=>({row:r,ok:false,message:'미실행'}));let cursor=0,done=0;
 async function worker(){
  while(alive()&&cursor<out.length){const item=out[cursor++];try{await ov107ApproveOne(item.row,team,call,alive,makeId);item.ok=true;item.message='확인 완료'}catch(e){item.message=e.message||'재확인 필요'}finally{done++;if(alive())progress(done,out.length)}}
 }
 await Promise.all(Array.from({length:Math.min(3,out.length)},worker));return out;
}
// V109 — contact sheet for visual review. Only explicitly selected, loaded current revisions can be approved.
const OV109_PAGE=6;
function ov109Snapshot(row,team,info){
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews))throw Error('검수 정보를 불러오지 못했습니다.');
 const design=team==='design';
 if(design?info.can_review!==true:info.can_marketing!==true)throw Error('컨펌 권한이 없습니다.');
 const cur=design?ov93CurrentReview(info.results,info.reviews,info.marketing_current):ov92CurrentReview(info.results,info.marketing_reviews);
 if(cur.state!=='pending'||cur.event||!cur.latest?.id||Number(cur.latest.revision)!==Number(row.revision)||(row.result_id&&String(row.result_id)!==String(cur.latest.id)))throw Error('촬영본 또는 컨펌 상태가 변경되었습니다. 목록을 새로고침해주세요.');
 if(design&&(!cur.eligible||!info.marketing_current?.id||(row.marketing_review_id&&String(row.marketing_review_id)!==String(info.marketing_current.id))))throw Error('마케팅 승인 상태가 변경되었습니다.');
 const images=ov91OrderImages(cur.latest.images);
 if(!images.length||images.some(im=>!im.path))throw Error('등록된 촬영 이미지를 확인해주세요.');
 const historical=(design?info.reviews:info.marketing_reviews).filter(r=>r.decision==='changes'&&Number(r.revision)<=Number(cur.latest.revision)).sort((a,b)=>Number(b.revision)-Number(a.revision)||Number(b.event_no)-Number(a.event_no))[0]||null;
 return {target:{...row,result_id:cur.latest.id,...(design?{marketing_review_id:info.marketing_current.id}:{})},images,previous:historical};
}
function ov109OpenPhoto(entry,start,alive){
 const {d,q,close}=ov89Dialog((entry.row.name||entry.row.style_code)+' · '+(entry.row.color_code||entry.row.color||''),'<div class="ov109-photo-top"><strong data-photo-caption></strong><span data-photo-number></span></div><div class="ov109-photo-stage"><button data-photo-prev aria-label="이전 사진">‹</button><img data-photo alt=""><button data-photo-next aria-label="다음 사진">›</button></div><p data-photo-error role="status"></p>');
 d.classList.add('ov109-photo-dialog');let i=start;
 function draw(){
  if(!alive()||!d.isConnected)return;
  const a=entry.assets[i];q('[data-photo-caption]').textContent=(OV91_VIEWS[a.image.view]||'기타')+' · '+entry.row.revision+'차 촬영본';q('[data-photo-number]').textContent=(i+1)+' / '+entry.assets.length;
  const img=q('[data-photo]');q('[data-photo-error]').textContent='';img.alt=OV91_VIEWS[a.image.view]||'촬영 사진';img.onerror=()=>{q('[data-photo-error]').textContent='사진을 불러올 수 없습니다. 사진 검수 화면에서 다시 불러와주세요.'};img.src=a.url||'';
  q('[data-photo-prev]').disabled=i===0;q('[data-photo-next]').disabled=i===entry.assets.length-1;
 }
 const move=n=>{i=Math.max(0,Math.min(entry.assets.length-1,i+n));draw()};
 q('[data-photo-prev]').onclick=()=>move(-1);q('[data-photo-next]').onclick=()=>move(1);
 d.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}};draw();
 return close;
}
// V110 — mixed decisions, staged common feedback and a single confirmed batch.
function ov110Plan(selected,drafts,team){
 if(!['marketing','design'].includes(team))throw Error('검수 단계 확인 필요');
 const plan=[...selected.values()].map(row=>({row:{...row},decision:'approved',notes:''})).concat([...drafts.values()].map(item=>({row:{...item.row},decision:'changes',notes:String(item.notes||'').trim()})));
 if(!plan.length||plan.length>OV107_MAX||new Set(plan.map(x=>String(x.row.release_id))).size!==plan.length)throw Error('일괄 검수 대상 확인 필요 · 최대 '+OV107_MAX+'개');
 for(const x of plan){
  const r=x.row,invalid=ov92Validate(x.decision,x.notes,null);
  if(invalid)throw Error(invalid);
  if(!r.release_id||!r.result_id||r.state!=='pending'||!Number.isSafeInteger(Number(r.revision))||Number(r.revision)<1||(team==='design'&&!r.marketing_review_id))throw Error('최신 촬영본 식별 정보 확인 필요');
 }
 return plan;
}
async function ov110RecordBatch(plan,{team,call,alive,makeId,progress=()=>{}}){
 if(!['marketing','design'].includes(team)||!Array.isArray(plan)||!plan.length||plan.length>OV107_MAX||new Set(plan.map(x=>String(x.row.release_id))).size!==plan.length)throw Error('일괄 검수 대상 확인 필요');
 const out=plan.map(x=>({...x,ok:false,message:'미실행'}));let cursor=0,done=0;
 async function worker(){
  while(alive()&&cursor<out.length){
   const item=out[cursor++],r=item.row;let attempted=false;
   try{
    const invalid=ov92Validate(item.decision,item.notes,null);if(invalid)throw Error(invalid);
    if(!r.release_id||!r.result_id||r.state!=='pending'||!Number.isSafeInteger(Number(r.revision))||Number(r.revision)<1||(team==='design'&&!r.marketing_review_id))throw Error('검수 대상 식별 정보 확인 필요');
    const info=await call('ov93_detail',{p_release:r.release_id});if(!alive())throw Error('작업 중단');
    const fresh=ov109Snapshot(r,team,info).target;
    if(String(fresh.result_id)!==String(r.result_id)||(team==='design'&&String(fresh.marketing_review_id)!==String(r.marketing_review_id)))throw Error('촬영본 또는 마케팅 승인 변경');
    const payload={p_id:makeId(),p_result:r.result_id,p_previous:null,p_decision:item.decision,p_notes:item.notes};
    if(team==='design')payload.p_marketing=r.marketing_review_id;
    if(!alive())throw Error('작업 중단');
    attempted=true;
    const id=await call(team==='design'?'ov93_record':'ov92_record',payload);
    if(id!==payload.p_id)throw Error('저장 응답 불일치');
    item.ok=true;item.message=item.decision==='changes'?'추가 보정 요청 등록':'확인 완료';
   }catch(err){item.message=(attempted?'저장 여부 재확인: ':'')+(err.message||'검수 대상 확인 필요')}
   finally{done++;if(alive())progress(done,out.length)}
  }
 }
 await Promise.all(Array.from({length:Math.min(3,out.length)},worker));return out;
}
function ov110OpenNote({targets,existing='',alive,apply,onClose}){
 const count=targets.length;
 const {d,q,close}=ov89Dialog(count===1?'보정 요청 작성':'공통 보정 요청 작성','<p class="ov89-detail"><strong>'+count+'개 상품·컬러</strong><small>입력한 요청을 선택 상품의 최신 촬영본에 동일하게 적용합니다. 아직 저장되지는 않습니다.</small></p><div class="ov110-targets">'+targets.map(r=>'<div><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.revision+'차'].join(' · '))+'</small></div>').join('')+'</div><label class="ov89-field">수정 요청 사항<textarea data-common-note rows="5" maxlength="4000" placeholder="예: 전체 색상의 로고를 수평으로 정렬해주세요."></textarea></label><div class="ov110-note-presets" aria-label="자주 사용하는 요청">'+['컬러 톤 균일하게 보정','로고 수평 정렬 및 위치 확인','주름·스티치 정리','실물과 색상 일치 확인','포켓·디테일 비율 확인'].map(t=>'<button type="button" data-insert="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div><p data-msg role="status"></p><div class="ov89-dialog-footer"><button data-cancel>취소</button><button class="primary" data-apply>보정 요청 예정으로 분류</button></div>',onClose);
 d.classList.add('ov110-note-dialog');const note=q('[data-common-note]');note.value=existing;
 const sync=()=>{q('[data-apply]').disabled=!alive()||!!ov92Validate('changes',note.value.trim(),null);q('[data-msg]').textContent=note.value.length+' / 4,000자';};
 note.oninput=sync;
 d.querySelectorAll('[data-insert]').forEach(b=>b.onclick=()=>{if(!alive())return;const value=note.value.trim();const combined=(value?value+'\n':'')+b.dataset.insert;if(combined.length<=4000){note.value=combined;sync();note.focus()}});
 q('[data-cancel]').onclick=close;q('[data-apply]').onclick=()=>{
  const value=note.value.trim();if(!alive()||ov92Validate('changes',value,null))return;
  if(apply(value)!==false)close();else q('[data-msg]').textContent='선택 상태가 변경되었습니다. 닫고 다시 선택해주세요.';
 };sync();return {d,close};
}
function ov110OpenConfirm({plan,label,alive,save,onClose}){
 const approved=plan.filter(x=>x.decision==='approved').length,changed=plan.length-approved;
 const {d,q,close}=ov89Dialog('검수 판정 일괄 저장','<div class="ov110-summary"><div><span>확인 완료</span><strong>'+approved+'개</strong></div><div class="ov110-change-summary"><span>추가 보정 요청</span><strong>'+changed+'개</strong></div></div><p class="ov92-help">선택되지 않은 상품은 변경되지 않습니다. 보정 요청은 검수 이력에 등록되며 스튜디오로 자동 발송되지 않습니다.</p><div class="ov104-preview-scroll"><table class="ov89-table ov110-review-table"><thead><tr><th>상품 / 품번</th><th>컬러 · 촬영본</th><th>판정</th><th>수정 요청 사항</th></tr></thead><tbody>'+plan.map(({row:r,decision,notes})=>'<tr><td><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+'</small></td><td>'+esc(r.color_code)+' · '+esc(r.revision)+'차</td><td><span class="ov110-decision '+(decision==='changes'?'is-change':'is-approved')+'">'+(decision==='changes'?'보정 요청':'확인 완료')+'</span></td><td class="ov110-preview-note">'+esc(notes||'—')+'</td></tr>').join('')+'</tbody></table></div><div class="ov89-dialog-footer"><button data-cancel>돌아가기</button><button class="primary" data-save>'+plan.length+'개 '+esc(label)+' 검수 저장</button></div>',onClose);
 d.classList.add('ov104-dialog','ov110-confirm-dialog');
 q('[data-cancel]').onclick=close;
 q('[data-save]').onclick=()=>{if(!alive())return;close();void save(plan)};
 return {d,close};
}

function ov109ReviewGallery({rows,team,scopeLabel,full,current,openDetail,refresh,call=rpc,sign=async path=>{
 const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(path,900);
 if(error||!data?.signedUrl)throw Error(error?.message||'이미지 주소 없음');return data.signedUrl;
 },makeId=()=>crypto.randomUUID()}){
 const label=team==='design'?'디자인':'마케팅';
 const entries=rows.map(row=>({row:{...row},state:'idle',assets:[],target:null,previous:null,message:''}));
 const selected=new Map(),drafts=new Map();let page=0,version=0,running=false,finished=false,dirty=false,detailOpen=false;
 const {d,q,close,setBusy}=ov89Dialog(label+' 촬영본 모아보기','<div class="ov109-gallery-toolbar"><div><strong>'+esc(scopeLabel)+' · '+entries.length+'개 상품·컬러</strong><small>'+ (full?'검색 조건에 맞는 전체 목록':'현재 조회된 목록')+' · 상품을 체크한 뒤 공통 보정 요청으로 분류하거나 확인 완료로 저장하세요.</small></div><div class="ov109-actions"><button data-reload>이 페이지 다시 불러오기</button><button data-select-page>이 페이지 선택 가능한 상품 전체 선택</button></div></div><div class="ov109-gallery-scroll" data-grid></div><p class="ov109-status" data-msg role="status" aria-live="polite"></p><div class="ov109-gallery-footer"><div class="ov109-pages"><button data-prev>이전</button><span data-page></span><button data-next>다음</button></div><div class="ov109-actions"><strong data-selected>승인 예정 0 · 보정 예정 0</strong><button data-clear>선택 해제</button><button data-common disabled>공통 보정 요청</button><button data-drafts hidden>보정 예정 목록</button><button data-approve class="primary" disabled>'+label+' 확인 완료</button></div></div>',()=>{version++;if(dirty&&current())void refresh()});
 d.classList.add('ov109-review-dialog');const alive=()=>current()&&d.isConnected;
 const visible=()=>entries.slice(page*OV109_PAGE,(page+1)*OV109_PAGE);
 const ready=e=>e.state==='ready'&&e.target&&e.assets.length>0&&e.assets.every(a=>a.state==='loaded');
 const say=(msg,error=false)=>{if(alive()){q('[data-msg]').textContent=msg;q('[data-msg]').classList.toggle('ov89-error',error)}};
 const toggle=(e,checked)=>{const id=String(e.row.release_id);if(!checked){selected.delete(id);return}if(!ready(e)||drafts.has(id))return;if(selected.size+drafts.size>=OV107_MAX&&!selected.has(id)){say('최대 '+OV107_MAX+'개까지 선택할 수 있습니다.',true);return}selected.set(id,{...e.target})};
 function sync(){
  if(!alive())return;const list=visible(),valid=list.filter(e=>ready(e)&&!drafts.has(String(e.row.release_id))),lock=running||detailOpen;
  q('[data-page]').textContent=(page+1)+' / '+Math.max(1,Math.ceil(entries.length/OV109_PAGE))+' 페이지';
  q('[data-prev]').disabled=lock||page===0;q('[data-next]').disabled=lock||(page+1)*OV109_PAGE>=entries.length;
  q('[data-reload]').disabled=lock||finished;q('[data-select-page]').disabled=lock||finished||!valid.length;
  q('[data-select-page]').textContent=valid.length&&valid.every(e=>selected.has(String(e.row.release_id)))?'이 페이지 선택 해제':'이 페이지 선택 가능한 상품 전체 선택';
  q('[data-selected]').textContent='승인 예정 '+selected.size+' · 보정 예정 '+drafts.size;
  q('[data-clear]').disabled=lock||!selected.size;
  q('[data-common]').disabled=lock||finished||!selected.size;
  q('[data-drafts]').hidden=!drafts.size;q('[data-drafts]').disabled=lock||finished;
  q('[data-drafts]').textContent='보정 예정 목록 ('+drafts.size+')';
  q('[data-approve]').disabled=lock||finished||!selected.size&&!drafts.size;
  q('[data-approve]').textContent=drafts.size?'검수 '+(selected.size+drafts.size)+'개 일괄 저장':'선택 '+selected.size+'개 '+label+' 확인 완료';
  for(const [i,e] of list.entries()){
   const card=q('[data-card="'+i+'"]');if(!card)continue;
   const id=String(e.row.release_id),checked=selected.has(id),draft=drafts.get(id);
   const cb=card.querySelector('[data-check]');cb.checked=checked;cb.disabled=lock||finished||!!draft||!ready(e);
   card.classList.toggle('is-selected',checked);card.classList.toggle('ov110-staged',!!draft);
   const block=card.querySelector('[data-draft-box]');block.hidden=!draft&&!e.savedNote;
   if(draft||e.savedNote){block.querySelector('strong').textContent=draft?'보정 요청 예정':e.state==='done'?'등록된 보정 요청':'재확인할 보정 요청';block.querySelector('[data-draft-note]').textContent=draft?.notes||e.savedNote;block.querySelector('[data-draft-edit]').hidden=!draft;block.querySelector('[data-draft-remove]').hidden=!draft;block.querySelector('[data-draft-edit]').disabled=lock||finished;block.querySelector('[data-draft-remove]').disabled=lock||finished;}
   card.querySelector('[data-detail]').disabled=lock||finished||e.state==='done';
   const status=card.querySelector('[data-card-status]');
   status.textContent=e.message||(e.state==='loading'?'사진 불러오는 중…':e.state==='ready'?(ready(e)?e.assets.length+'장 확인 가능':e.assets.some(a=>a.state==='error')?'사진 일부 조회 실패 · 다시 불러오기':'사진 로딩 중…'):e.state==='done'?'확인 완료':finished?'미선택 · 목록에서 다시 검수':'');
   status.classList.toggle('is-error',e.state==='error'||e.assets.some(a=>a.state==='error'));
  }
 }
 function cardHTML(e,i){
  const r=e.row;
  return '<article class="ov109-card" data-card="'+i+'"><div class="ov109-card-head"><label><input type="checkbox" data-check="'+i+'" disabled aria-label="'+esc(r.style_code+' '+(r.color_code||'')+' 검수 상품 선택')+'"><span><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.color].filter(Boolean).join(' · '))+'</small></span></label><span class="ov109-revision">'+esc(r.revision)+'차 촬영본</span></div><div data-photos></div><div data-history></div><div class="ov110-draft-box" data-draft-box hidden><div><strong>보정 요청 예정</strong><p data-draft-note></p></div><div><button data-draft-edit="'+i+'">메모 수정</button><button data-draft-remove="'+i+'">분류 취소</button></div></div><div class="ov109-card-foot"><span data-card-status></span><button data-detail="'+i+'">'+(team==='design'?'상세 · 이미지 수정 요청':'상세 · 보정 요청')+'</button></div></article>';
 }
 async function loadCard(e,i,token){
  const card=q('[data-card="'+i+'"]');if(!card||!alive()||version!==token)return;
  const valid=()=>alive()&&version===token&&card.isConnected;
  const id=String(e.row.release_id);e.state='loading';e.message='';e.target=null;e.assets=[];sync();
  try{
   const snap=ov109Snapshot(e.row,team,await call('ov93_detail',{p_release:e.row.release_id}));if(!valid())return;
   e.target=snap.target;e.previous=snap.previous;
   const remembered=selected.get(id);
   if(remembered&&(String(remembered.result_id)!==String(e.target.result_id)||String(remembered.marketing_review_id||'')!==String(e.target.marketing_review_id||'')))selected.delete(id);
   e.assets=snap.images.map(image=>({image,url:'',state:'loading'}));
   const photos=card.querySelector('[data-photos]');
   photos.innerHTML='<div class="ov109-photos">'+e.assets.map((a,j)=>'<button class="ov109-shot" data-photo="'+i+'-'+j+'" disabled><span class="ov109-shot-image"><img alt="'+esc(OV91_VIEWS[a.image.view]||'촬영 사진')+'"><span data-photo-status>불러오는 중</span></span><span class="ov109-shot-label">'+esc(OV91_VIEWS[a.image.view]||'기타')+' '+(j+1)+'</span></button>').join('')+'</div>';
   card.querySelector('[data-history]').innerHTML=e.previous?'<details class="ov109-previous"><summary>'+esc(e.previous.revision)+'차 이전 수정 요청 보기</summary><p>'+esc(e.previous.notes||'상세 검수에서 수정 요청 이력을 확인해주세요.')+'</p></details>':'';
   e.state='ready';sync();
   await Promise.all(e.assets.map(async(a,j)=>{
    const button=card.querySelector('[data-photo="'+i+'-'+j+'"]'),img=button.querySelector('img'),status=button.querySelector('[data-photo-status]');
    function failed(){if(!valid())return;a.state='error';status.textContent='조회 실패';status.hidden=false;button.disabled=true;selected.delete(id);sync()}
    try{
     const url=await sign(a.image.path);if(!valid())return;a.url=url;
     img.onload=()=>{if(!valid())return;a.state='loaded';status.hidden=true;button.disabled=false;sync()};
     img.onerror=failed;img.src=url;
    }catch{failed()}
   }));
  }catch(err){if(valid()){e.state='error';e.message=err.message||'조회 실패';selected.delete(id);sync()}}
 }
 function draw(){
  if(!alive())return;const token=++version,list=visible();q('[data-grid]').innerHTML=list.map(cardHTML).join('');
  let cursor=0;
  for(const e of list)if(e.state!=='done'&&!finished){e.state='idle';e.assets=[];e.message='';}
  sync();
  async function worker(){
   while(alive()&&version===token&&cursor<list.length){
    const i=cursor++,e=list[i];if(e.state==='done'||finished)continue;await loadCard(e,i,token);
   }
  }
  void Promise.all(Array.from({length:Math.min(list.length,3)},worker));
 }
 function canClose(){return !running&&!detailOpen&&(!selected.size&&!drafts.size||confirm('승인 예정 '+selected.size+'개, 보정 예정 '+drafts.size+'개가 아직 저장되지 않았습니다. 닫을까요?'))}
 q('[data-close]').onclick=()=>{if(canClose())close()};d.oncancel=e=>{e.preventDefault();if(canClose())close()};
 q('[data-prev]').onclick=()=>{if(!running&&!detailOpen&&page>0){page--;draw();q('[data-grid]').scrollTop=0}};
 q('[data-next]').onclick=()=>{if(!running&&!detailOpen&&(page+1)*OV109_PAGE<entries.length){page++;draw();q('[data-grid]').scrollTop=0}};
 q('[data-reload]').onclick=()=>{if(!running&&!detailOpen&&!finished){visible().forEach(e=>selected.delete(String(e.row.release_id)));draw();say('현재 페이지의 선택을 해제하고 최신 사진을 다시 확인합니다.')}};
 q('[data-clear]').onclick=()=>{if(!running&&!detailOpen){selected.clear();sync()}};
 q('[data-select-page]').onclick=()=>{
  if(running||detailOpen||finished)return;const valid=visible().filter(e=>ready(e)&&!drafts.has(String(e.row.release_id))),all=valid.every(e=>selected.has(String(e.row.release_id)));
  if(!all&&new Set([...selected.keys(),...drafts.keys(),...valid.map(e=>String(e.row.release_id))]).size>OV107_MAX){say('최대 '+OV107_MAX+'개까지 선택할 수 있습니다.',true);return}
  valid.forEach(e=>toggle(e,!all));sync();say('');
 };
 q('[data-grid]').onchange=e=>{if(running||detailOpen||finished||!e.target.hasAttribute('data-check'))return;const item=visible()[Number(e.target.dataset.check)];if(item){toggle(item,e.target.checked);sync()}};
 q('[data-grid]').onclick=e=>{
  if(running||detailOpen)return;
  const photo=e.target.closest('[data-photo]');if(photo){const [i,j]=photo.dataset.photo.split('-').map(Number),entry=visible()[i];if(entry?.assets[j]?.state==='loaded')ov109OpenPhoto(entry,j,alive);return}
  const edit=e.target.closest('[data-draft-edit]'),remove=e.target.closest('[data-draft-remove]');
  if(edit||remove){const entry=visible()[Number(edit?edit.dataset.draftEdit:remove.dataset.draftRemove)];if(!entry)return;const id=String(entry.row.release_id),draft=drafts.get(id);if(!draft||finished)return;if(remove){drafts.delete(id);sync();say('보정 예정 분류를 취소했습니다. 상품을 다시 선택할 수 있습니다.')}else editNote([draft.row],draft.notes);return}
  const detail=e.target.closest('[data-detail]');if(!detail)return;
  const entry=visible()[Number(detail.dataset.detail)];if(!entry||entry.state==='done')return;
  const id=String(entry.row.release_id);
  if(drafts.has(id)&&!confirm('저장 전 보정 요청 메모를 취소하고 상세 검수를 열까요?'))return;
  drafts.delete(id);selected.delete(id);detailOpen=true;dirty=true;setBusy(true);sync();
  const failed=err=>{if(!alive())return;detailOpen=false;setBusy(false);sync();say(err.message,true)};try{Promise.resolve(openDetail(entry.row,false,()=>{if(!alive())return;detailOpen=false;setBusy(false);draw();say('상세 검수 결과를 다시 확인합니다.')})).catch(failed)}catch(err){failed(err)}
 };
 function unlock(){if(alive()){detailOpen=false;setBusy(false);sync()}}
 function lockModal(){detailOpen=true;setBusy(true);sync()}
 function editNote(targets,existing=''){
  if(!targets.length||targets.length>OV107_MAX||running||detailOpen||finished||!alive())return;
  lockModal();
  try{ov110OpenNote({targets,existing,alive,apply:notes=>{
   if(!alive())return false;
   for(const row of targets){const id=String(row.release_id);if(!selected.has(id)&&!drafts.has(id)){say('선택 상태가 변경되었습니다. 다시 선택해주세요.',true);return false}}
   for(const row of targets){const id=String(row.release_id);drafts.set(id,{row:{...row},notes});selected.delete(id)}
   say(targets.length+'개 보정 요청을 임시 분류했습니다. 일괄 저장 전까지 반영되지 않습니다.');return true;
  },onClose:unlock})}catch(err){unlock();say(err.message,true)}
 }
 q('[data-common]').onclick=()=>{if(!running&&!detailOpen&&!finished&&alive()&&selected.size)editNote([...selected.values()])};
 q('[data-drafts]').onclick=()=>{
  if(running||detailOpen||finished||!drafts.size||!alive())return;lockModal();
  try{
   const {d:listDialog,q:el,close:closeList}=ov89Dialog('보정 요청 예정 목록','<p class="ov92-help">아직 저장되지 않은 요청입니다. 메모를 수정하거나 예정 분류를 취소할 수 있습니다.</p><div data-draft-list></div><div class="ov89-dialog-footer"><button data-back>돌아가기</button></div>',unlock);
   listDialog.classList.add('ov110-note-dialog');
   function drawList(){el('[data-draft-list]').innerHTML=[...drafts].map(([id,x])=>'<article class="ov110-draft-list-item"><div><strong>'+esc(x.row.name||x.row.style_code)+'</strong><small>'+esc(x.row.style_code+' · '+x.row.color_code)+'</small><p>'+esc(x.notes)+'</p></div><div><button data-list-edit="'+esc(id)+'">수정</button><button data-list-remove="'+esc(id)+'">취소</button></div></article>').join('')||'<p>보정 요청 예정 상품이 없습니다.</p>'}
   drawList();el('[data-back]').onclick=closeList;
   el('[data-draft-list]').onclick=e=>{
    const b=e.target.closest('[data-list-edit],[data-list-remove]');if(!b||!alive())return;
    if(b.hasAttribute('data-list-remove')){drafts.delete(b.dataset.listRemove);drawList();sync()}
    else{const item=drafts.get(b.dataset.listEdit);if(item){closeList();editNote([item.row],item.notes)}}
   };
  }catch(err){unlock();say(err.message,true)}
 };
 async function savePlan(plan){
  if(running||detailOpen||finished||!alive())return;
  let actual;try{actual=ov110Plan(selected,drafts,team)}catch(err){say(err.message,true);return}
  if(JSON.stringify(actual)!==JSON.stringify(plan)){say('선택 또는 보정 요청이 변경되었습니다. 다시 확인해주세요.',true);return}
  running=true;dirty=true;version++;setBusy(true);sync();say('검수 결과 저장 중…');
  try{
   const results=await ov110RecordBatch(plan,{team,call,alive,makeId,progress:(i,n)=>say('검수 결과 저장 중 '+i+' / '+n)});
   if(!alive())return;
   const map=new Map(results.map(x=>[String(x.row.release_id),x]));
   for(const entry of entries){const id=String(entry.row.release_id),result=map.get(id);if(!result)continue;entry.state=result.ok?'done':'error';entry.message=result.message;entry.assets=[];entry.savedNote=result.notes;}
   const ok=results.filter(x=>x.ok&&x.decision==='approved').length,changed=results.filter(x=>x.ok&&x.decision==='changes').length,failed=results.length-ok-changed;
   finished=true;selected.clear();drafts.clear();
   for(const entry of entries)if(!map.has(String(entry.row.release_id))){entry.state='idle';entry.message='미선택 · 변경 없음';entry.assets=[];}
   draw();say('확인 완료 '+ok+'개 · 보정 요청 '+changed+'개 · 재확인 '+failed+'개'+(failed?' · 재확인 항목은 요청 내용을 확인한 뒤 목록을 새로고침하세요.':' · 창을 닫으면 목록이 갱신됩니다.'),failed>0);
  }catch(err){if(alive()){finished=true;say('저장 결과 확인 필요: '+err.message+' · 창을 닫고 목록을 다시 확인해주세요.',true)}}
  finally{if(alive()){running=false;setBusy(false);sync()}}
 }
 q('[data-approve]').onclick=()=>{
  if(running||detailOpen||finished||!alive()||(!selected.size&&!drafts.size))return;
  try{const plan=ov110Plan(selected,drafts,team);lockModal();ov110OpenConfirm({plan,label,alive,save:savePlan,onClose:unlock})}catch(err){unlock();say(err.message,true)}
 };
 draw();return {d,close};
}

// V111 — batch coordination of existing current correction requests, independent of approval.
const OV111_MAX=100;
const OV111_STATUS={none:'작업 미등록',studio:'스튜디오 보정 중',received:'촬영 수정본 수령',internal:'촬영본 내부 보정 중',internal_done:'촬영본 내부 보정 완료',unknown:'상태 확인 필요'};
const OV111_ACTIONS={
 send:{label:'스튜디오 전달',status:'studio',from:['none'],note:'스튜디오에 보정 요청 전달'},
 receive:{label:'수정본 수령',status:'received',from:['studio'],note:'스튜디오 수정본 수령'},
 resend:{label:'스튜디오 재요청',status:'studio',from:['studio','received','internal','internal_done'],note:'스튜디오에 추가 보정 요청 전달'},
 internal:{label:'내부 수정 전환',status:'internal',from:['none','studio','received','internal_done'],note:'내부 수정 진행'},
 finish:{label:'내부 수정 완료',status:'internal_done',from:['internal'],note:'내부 수정 작업 완료'}
};
function ov111Rows(rows,work,team){
 const seen=new Set(),out=[];
 if(!work||!['marketing','design'].includes(team))return out;
 for(const row of rows){
  const id=String(row.release_id||'');
  if(!id||seen.has(id)||row.state!=='changes')continue;seen.add(id);
  const event=work.get(id)?.[team],active=ov98MatchesRow(event,row)?event:null;
  let status=active?(active.id&&active.review_id&&active.result_id&&Object.hasOwn(OV98_STATUS,active.status)?active.status:'unknown'):'none';
  if(!Number.isSafeInteger(Number(row.revision))||Number(row.revision)<1||!Number.isFinite(Date.parse(row.reviewed_at)))status='unknown';
  out.push({row:{...row},prior:active?{...active}:null,status});
 }
 return out;
}
function ov111Plan(entries,action,assignee,due,note,team){
 const spec=OV111_ACTIONS[action];
 if(!spec||!['marketing','design'].includes(team)||!entries.length||entries.length>OV111_MAX||new Set(entries.map(e=>String(e.row.release_id))).size!==entries.length)throw Error('일괄 처리 대상 확인 필요');
 const common=String(assignee||'').trim(),memo=String(note||'').trim();
 if(common.length>100||memo.length>2000)throw Error('담당자 100자, 작업 메모 2,000자 이내로 입력해주세요.');
 if(due&&(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due+'T00:00:00Z').toISOString().slice(0,10)!==due))throw Error('목표일을 확인해주세요.');
 const season=entries[0].row.season,wave=Number(entries[0].row.wave);
 if(!season||!Number.isInteger(wave)||wave<1||wave>4||entries.some(e=>e.row.season!==season||Number(e.row.wave)!==wave))throw Error('동일 시즌·발매 차수 내에서만 처리할 수 있습니다.');
 return entries.map(e=>{
  if(!e.row.release_id||e.row.state!=='changes'||!Number.isFinite(Date.parse(e.row.reviewed_at))||!spec.from.includes(e.status)||!OV98_ACTIONS[e.status]?.some(([v])=>v===spec.status))throw Error('선택 상품 중 현재 처리할 수 없는 상태가 있습니다.');
  // Internal responsibility is explicitly assigned for a transfer; an existing internal assignee is retained on completion/reopening.
  const inherited=String(e.prior?.assignee||'').trim();
  const person=common||inherited;
  if(action==='internal'&&e.status!=='internal_done'&&!common)throw Error('내부 수정 담당자를 한 번만 입력해주세요.');
  if(['internal','finish'].includes(action)&&!person)throw Error('내부 수정 담당자를 입력해주세요.');
  return {entry:e,action,team,status:spec.status,assignee:person,due:due||e.prior?.due_date||null,note:memo||spec.note};
 });
}
function ov111Current(item,info,events){
 const r=item.entry.row,team=item.team,expected=item.entry.prior;
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews)||!Array.isArray(events))throw Error('검수 및 보정 이력 조회 실패');
 if(team==='design'?info.can_review!==true:info.can_marketing!==true)throw Error('컨펌 담당 권한 확인 필요');
 const cur=team==='design'?ov93CurrentReview(info.results,info.reviews,info.marketing_current):ov92CurrentReview(info.results,info.marketing_reviews);
 if(cur.state!=='changes'||!cur.event?.id||!cur.latest?.id||Number(cur.latest.revision)!==Number(r.revision)||cur.event.created_at!==r.reviewed_at||String(cur.event.result_id)!==String(cur.latest.id)||(r.result_id&&String(r.result_id)!==String(cur.latest.id))||(r.review_id&&String(r.review_id)!==String(cur.event.id))||(team==='design'&&r.marketing_review_id&&String(r.marketing_review_id)!==String(info.marketing_current?.id)))throw Error('현재 검수 요청이 변경됨');
 const matches=events.filter(v=>String(v.release_id)===String(r.release_id)&&v.team===team&&String(v.review_id)===String(cur.event.id));
 if(matches.length>1)throw Error('최신 보정 작업 응답 중복');
 const prior=matches[0]||null;
 if(String(prior?.id||'')!==String(expected?.id||'')||(prior?.status||'none')!==item.entry.status||(prior&&(String(prior.result_id)!==String(cur.latest.id)||Number(prior.revision)!==Number(cur.latest.revision))))throw Error('다른 팀원이 보정 작업을 변경함');
 const spec=OV111_ACTIONS[item.action];
 if(!spec?.from.includes(prior?.status||'none')||!OV98_ACTIONS[prior?.status||'none']?.some(([v])=>v===item.status))throw Error('현재 상태에서 처리할 수 없음');
 return {review:cur.event,prior};
}
async function ov111Run(plan,{call,alive,makeId,progress=()=>{}}){
 if(!plan.length||plan.length>OV111_MAX||new Set(plan.map(x=>String(x.entry.row.release_id))).size!==plan.length)throw Error('일괄 처리 대상 확인 필요');
 const out=plan.map(p=>({item:p,ok:false,message:'미실행'}));let cursor=0,done=0;
 async function worker(){
  while(alive()&&cursor<out.length){
   const result=out[cursor++],item=result.item,r=item.entry.row;let attempted=false;
   try{
    const info=await call('ov93_detail',{p_release:r.release_id});if(!alive())throw Error('작업 중단');
    const events=await call('ov98_correction_list',{p_release_ids:[r.release_id],p_history:false});if(!alive())throw Error('작업 중단');
    const cur=ov111Current(item,info,events);
    const payload={p_id:makeId(),p_release:r.release_id,p_review:cur.review.id,p_team:item.team,p_previous:cur.prior?.id||null,p_status:item.status,p_note:item.note,p_assignee:item.assignee,p_due:item.due};
    if(!alive())throw Error('작업 중단');attempted=true;
    const saved=await call('ov98_correction_record',payload);
    if(saved!==payload.p_id)throw Error('저장 응답 확인 필요');
    result.ok=true;result.message=OV111_ACTIONS[item.action].label+' 완료';
   }catch(e){result.message=(attempted?'저장 여부 재확인: ':'')+(e.message||'확인 필요')}
   finally{done++;if(alive())progress(done,out.length)}
  }
 }
 await Promise.all(Array.from({length:Math.min(out.length,3)},worker));return out;
}
function ov111Open({rows,work,team,scopeLabel,full,current,refresh,call=rpc,makeId=()=>crypto.randomUUID()}){
 const entries=ov111Rows(rows,work,team),chosen=new Set(),results=new Map();
 let action=Object.keys(OV111_ACTIONS).find(k=>entries.some(e=>OV111_ACTIONS[k].from.includes(e.status)))||'send',filter='all',term='',running=false,finished=false,dirty=false,panelOpen=false;
 const {d,q,close,setBusy}=ov89Dialog('보정 진행 일괄 관리','<div class="ov111-head"><div><strong>'+esc(scopeLabel)+' · '+(team==='design'?'디자인':'마케팅')+' · '+entries.length+'개 보정 요청</strong><small>'+(full?'현재 발매 차수의 전체 조회 목록':'현재 조회된 페이지')+' · 작업 기록만 변경하며 촬영본, 컨펌 및 실물 재고는 그대로 유지됩니다.</small></div></div><div class="ov111-actions" data-actions></div><div class="ov111-filters"><label>현재 작업 상태<select data-filter><option value="all">전체</option>'+Object.entries(OV111_STATUS).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><label>상품 검색<input data-search type="search" placeholder="상품명 / 품번 / 컬러" maxlength="200"></label><button data-select-all>검색 결과 전체 선택</button></div><div class="ov111-table" data-table></div><div class="ov111-entry-fields"><div class="ov111-fields"><label>공통 담당자<input data-assignee maxlength="100" placeholder="미입력 시 기존 담당자 유지"></label><label>공통 목표일<input type="date" data-due></label><label>공통 작업 메모 (선택)<input data-note maxlength="2000" placeholder="미입력 시 기본 작업 기록 사용"></label></div><small data-note-hint></small></div><p data-msg role="status" aria-live="polite"></p><div class="ov111-footer"><div><strong data-count>0개 선택</strong><button data-clear>선택 해제</button></div><div><button data-cancel>닫기</button><button data-preview class="primary">선택 상품 적용</button></div></div>',()=>{if(dirty&&current())void refresh()});
 d.classList.add('ov111-dialog');const alive=()=>current()&&d.isConnected;
 const eligible=e=>OV111_ACTIONS[action].from.includes(e.status);
 const filtered=()=>entries.filter(e=>(filter==='all'||e.status===filter)&&(!term||[e.row.name,e.row.style_code,e.row.color_code,e.row.color].join(' ').toLowerCase().includes(term)));
 const say=(msg,error=false)=>{if(alive()){q('[data-msg]').textContent=msg;q('[data-msg]').classList.toggle('ov89-error',error)}};
 function sync(){
  if(!alive())return;const lock=running||panelOpen||finished,shown=filtered(),can=shown.filter(eligible);
  q('[data-count]').textContent=finished?'처리 결과 '+results.size+'개':chosen.size+'개 선택'+(chosen.size&&chosen.size>shown.filter(e=>chosen.has(String(e.row.release_id))).length?' (다른 검색 조건 포함)':'');
  q('[data-preview]').textContent=finished?'저장 처리 종료':chosen.size+'개 '+OV111_ACTIONS[action].label;
  q('[data-preview]').disabled=lock||!chosen.size;q('[data-clear]').disabled=lock||!chosen.size;
  q('[data-select-all]').disabled=lock||!can.length;
  q('[data-select-all]').textContent=can.length&&can.every(e=>chosen.has(String(e.row.release_id)))?'검색 결과 선택 해제':'검색 결과 전체 선택 ('+can.length+')';
  for(const button of d.querySelectorAll('[data-action]'))button.disabled=lock;
  for(const selector of ['[data-filter]','[data-search]','[data-assignee]','[data-due]','[data-note]'])q(selector).disabled=lock;
  q('[data-cancel]').disabled=running||panelOpen;
  q('[data-note-hint]').textContent='기본 기록: '+OV111_ACTIONS[action].note+' · 목표일 미입력 시 기존 목표일 유지'+(action==='internal'?' · 내부 수정 담당자를 한 번 입력하세요.':'');
  for(const cb of d.querySelectorAll('[data-pick]')){const e=entries[Number(cb.dataset.pick)];cb.checked=chosen.has(String(e?.row.release_id));cb.disabled=lock||!e||!eligible(e)}
 }
 function draw(){
  if(!alive())return;
  q('[data-actions]').innerHTML=Object.entries(OV111_ACTIONS).map(([key,s])=>'<button type="button" data-action="'+key+'" aria-pressed="'+(key===action)+'"><span>'+esc(s.label)+'</span><strong>'+entries.filter(e=>s.from.includes(e.status)).length+'</strong></button>').join('');
  const shown=finished?entries.filter(e=>results.has(String(e.row.release_id))):filtered();
  q('[data-table]').innerHTML=shown.length?'<table class="ov89-table ov111-list"><thead><tr><th>선택</th><th>상품 / 품번</th><th>컬러 · 촬영본</th><th>현재 작업 상태</th><th>담당 / 목표일</th><th>처리 결과</th></tr></thead><tbody>'+shown.map(e=>{
   const i=entries.indexOf(e),r=e.row,out=results.get(String(r.release_id)),active=e.prior;
   return '<tr class="'+(!eligible(e)&&!out?'ov111-ineligible':'')+'"><td><input type="checkbox" data-pick="'+i+'" aria-label="'+esc(r.style_code+' '+r.color_code+' 선택')+'"></td><td><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+'</small></td><td>'+esc(r.color_code||r.color)+' · '+esc(r.revision)+'차</td><td><span class="ov111-state '+esc(e.status)+'">'+esc(OV111_STATUS[e.status])+'</span>'+(out?.ok?' <span class="ov111-state '+esc(out.item.status)+'">→ '+esc(OV111_STATUS[out.item.status])+'</span>':'')+'</td><td>'+esc((out?.ok?out.item.assignee:active?.assignee)||'미지정')+'<small>'+esc((out?.ok?out.item.due:active?.due_date)||'목표일 미정')+'</small></td><td><span class="'+(out&&!out.ok?'ov89-error':'')+'">'+esc(out?.message||(!eligible(e)?'선택한 작업 대상 아님':'—'))+'</span></td></tr>';
  }).join('')+'</tbody></table>':'<div class="ov89-empty">해당 조건의 보정 요청이 없습니다.</div>';
  sync();
 }
 function discardSelection(){if(chosen.size&&!confirm('선택한 상품 '+chosen.size+'개의 선택을 해제하고 변경할까요?'))return false;chosen.clear();return true}
 function closeOK(){return !running&&!panelOpen&&(!chosen.size||finished||confirm('아직 저장하지 않은 '+chosen.size+'개 선택을 취소할까요?'))}
 q('[data-close]').onclick=q('[data-cancel]').onclick=()=>{if(closeOK())close()};d.oncancel=e=>{e.preventDefault();if(closeOK())close()};
 q('[data-actions]').onclick=e=>{const b=e.target.closest('[data-action]');if(!b||running||panelOpen||finished||b.dataset.action===action)return;if(!Object.hasOwn(OV111_ACTIONS,b.dataset.action)||!discardSelection())return;action=b.dataset.action;filter='all';q('[data-filter]').value='all';q('[data-note]').value='';say('');draw()};
 q('[data-filter]').onchange=()=>{if(running||panelOpen||finished)return;filter=q('[data-filter]').value;draw()};
 q('[data-search]').oninput=()=>{if(running||panelOpen||finished)return;term=q('[data-search]').value.trim().toLowerCase();draw()};
 q('[data-select-all]').onclick=()=>{if(running||panelOpen||finished)return;const list=filtered().filter(eligible),all=list.every(e=>chosen.has(String(e.row.release_id)));if(!all&&new Set([...chosen,...list.map(e=>String(e.row.release_id))]).size>OV111_MAX){say('최대 '+OV111_MAX+'개씩 처리해주세요. 검색 조건을 좁혀주세요.',true);return}for(const e of list){const id=String(e.row.release_id);if(all)chosen.delete(id);else chosen.add(id)}sync();say('')};
 q('[data-table]').onchange=e=>{if(running||panelOpen||finished||!e.target.hasAttribute('data-pick'))return;const item=entries[Number(e.target.dataset.pick)];if(!item||!eligible(item)){sync();return}const id=String(item.row.release_id);if(e.target.checked){if(chosen.size>=OV111_MAX){say('최대 '+OV111_MAX+'개까지 선택해주세요.',true);sync();return}chosen.add(id)}else chosen.delete(id);sync();say('')};
 q('[data-clear]').onclick=()=>{if(!running&&!panelOpen&&!finished){chosen.clear();sync();say('')}};
 function unlock(){if(alive()){panelOpen=false;setBusy(false);sync()}}
 async function save(plan){
  if(!alive()||running||panelOpen||finished)return;
  running=true;dirty=true;setBusy(true);sync();say('작업 기록 저장 중…');
  try{
   const out=await ov111Run(plan,{call,alive,makeId,progress:(i,n)=>say('작업 기록 저장 중 '+i+' / '+n)});if(!alive())return;
   for(const r of out)results.set(String(r.item.entry.row.release_id),r);
   const ok=out.filter(r=>r.ok).length,failed=out.length-ok;
   finished=true;chosen.clear();draw();say(ok+'개 기록 완료 · '+failed+'개 재확인 필요'+(failed?' · 목록을 새로고침하여 실제 저장 여부를 확인하세요.':' · 창을 닫으면 최신 목록으로 갱신됩니다.'),failed>0);
  }catch(e){if(alive()){finished=true;say('저장 결과 확인 필요: '+e.message,true)}}finally{if(alive()){running=false;setBusy(false);sync()}}
 }
 q('[data-preview]').onclick=()=>{
  if(!alive()||running||panelOpen||finished||!chosen.size)return;
  try{
   const plan=ov111Plan(entries.filter(e=>chosen.has(String(e.row.release_id))),action,q('[data-assignee]').value,q('[data-due]').value,q('[data-note]').value,team);
   panelOpen=true;setBusy(true);sync();
   const {d:preview,q:el,close:closePreview}=ov89Dialog('보정 작업 적용 확인','<p class="ov89-detail"><strong>'+esc(OV111_ACTIONS[action].label)+' · '+plan.length+'개</strong><small>실제로 전달·수령·완료한 작업만 기록해주세요. 자동 발송, 촬영본 등록 및 컨펌은 수행하지 않습니다.</small></p><div class="ov104-preview-scroll"><table class="ov89-table ov111-list"><thead><tr><th>상품 / 컬러</th><th>변경 상태</th><th>담당자 / 목표일</th><th>작업 메모</th></tr></thead><tbody>'+plan.map(p=>'<tr><td><strong>'+esc(p.entry.row.name||p.entry.row.style_code)+'</strong><small>'+esc(p.entry.row.style_code+' · '+p.entry.row.color_code)+'</small></td><td>'+esc(OV111_STATUS[p.entry.status])+' → '+esc(OV111_STATUS[p.status])+'</td><td>'+esc(p.assignee||'미지정')+'<small>'+esc(p.due||'미정')+'</small></td><td class="ov110-preview-note">'+esc(p.note)+'</td></tr>').join('')+'</tbody></table></div><div class="ov89-dialog-footer"><button data-back>돌아가기</button><button class="primary" data-confirm>'+plan.length+'개 작업 일괄 저장</button></div>',unlock);
   preview.classList.add('ov104-dialog','ov111-preview');el('[data-back]').onclick=closePreview;
   el('[data-confirm]').onclick=()=>{if(!alive())return;closePreview();void save(plan)};
  }catch(e){unlock();say(e.message,true)}
 };
 draw();return {d,close};
}

// V127 — correction status is scoped to the exact current team and review.
const OV127_CORRECTION_STATES={all:'전체 요청',none:'작업 미등록',studio:'스튜디오 보정 중',received:'수정본 수령',internal:'내부 보정 중',internal_done:'내부 보정 완료',unknown:'확인 필요'};
function ov127CorrectionKind(row,work,team){
 const e=ov111Rows([row],work,team)[0];if(!e)return 'unknown';
 if(e.prior&&((row.review_id&&String(row.review_id)!==String(e.prior.review_id))||(row.result_id&&String(row.result_id)!==String(e.prior.result_id))))return 'unknown';
 return e.status;
}
function ov127CorrectionCounts(rows,work,team){
 const counts=Object.fromEntries(Object.keys(OV127_CORRECTION_STATES).map(k=>[k,0]));
 for(const r of rows)if(r.state==='changes'){counts.all++;counts[ov127CorrectionKind(r,work,team)]++}
 return counts;
}
function ov127CorrectionFilter(rows,filter,work,team){
 return filter==='all'?rows:rows.filter(r=>r.state==='changes'&&ov127CorrectionKind(r,work,team)===filter);
}
function ov127CanPDF(r,work,team){
 if(!work||!r.release_id)return false;
 const status=ov127CorrectionKind(r,work,team);
 return ['none','studio'].includes(status)&&ov99Eligible(r,work,team);
}
function ov127PDFSelection(rows,picked,work,team){
 const eligible=rows.filter(r=>ov127CanPDF(r,work,team)),ids=new Set(eligible.map(r=>String(r.release_id)));
 const all=eligible.length>0&&eligible.every(r=>picked.has(String(r.release_id)));
 return {eligible,ids,all,overLimit:!all&&new Set([...picked.keys(),...ids]).size>OV99_MAX};
}
function ov127ReviewThumbRecords(rows,records){
 const expected=new Map(rows.map(r=>[String(r.release_id),r])),out=new Map(),duplicates=new Set();
 for(const record of records){
  const id=String(record.release_id),r=expected.get(id);
  if(!r||Number(record.revision)!==Number(r.revision)||r.result_id&&String(record.id)!==String(r.result_id))continue;
  if(out.has(id)){duplicates.add(id);continue}out.set(id,Array.isArray(record.images)?record.images:[]);
 }
 for(const id of duplicates)out.delete(id);return out;
}
async function ov92Page(ticket,design=false){
 const team=design?'디자인':'마케팅',stage=design?'디자인 2차 컨펌':'마케팅 1차 컨펌',prefix=design?'ov93':'ov92',labels=design?OV93_STATES:OV92_STATES,tag=design?ov93Tag:ov92Tag;
 const c=$('#content'),user=profile.id,current=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true;
 const seasons=ov94ReleaseSeasons(Array.from({length:12},(_,i)=>{const y=Number(today().slice(2,4))+2-Math.floor(i/2);return String(y).padStart(2,'0')+(i%2?'SS':'FW')}));
 let offset=0,state='pending',rows=[],counts={},more=false,busy=false,mayReview=false,owner=false,scope={p_season:'',p_wave:0,p_search:''},workLatest=null;
 const picked=new Map(),teamKey=design?'design':'marketing';
 let verifyMap=null,verifyRows=null,verifyFilter='all',verifyError='',correctionFilter='all',thumbToken=0;
 c.innerHTML='<section class="panel ov92-page ov127-review-page"><div class="ov92-head"><div><h2>'+team+'팀 촬영본 검수</h2><p data-permission></p></div><div><button data-manage hidden>컨펌 권한 관리</button> <button data-refresh>새로고침</button></div></div><div class="ov92-stats">'+Object.entries(labels).map(([k,label])=>'<button type="button" class="ov92-stat" data-state="'+k+'" aria-pressed="'+(k===state)+'"><span>'+label+'</span><strong data-count="'+k+'">—</strong></button>').join('')+'</div><div class="ov91-filters"><label>시즌<select data-season><option value="">전체 시즌</option>'+seasons.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><label>발매 차수<select data-wave><option value="0">전체 차수</option>'+ov89Waves(0)+'</select></label><label>상품 검색<input type="search" data-search maxlength="200" placeholder="상품명 / 품번 / 컬러 / 스튜디오"></label><button data-find>검색</button></div><details class="ov101-overview ov107-verify"><summary>이전 수정 요청 반영 기록 (선택 확인)</summary><div class="ov101-heading"><div><h3>이전 수정 요청 반영 현황</h3><small data-verify-hint></small></div><span data-verify-progress></span></div><div data-verify-filters class="ov101-filters"></div></details><div class="ov127-correction-tabs" data-correction-tabs hidden role="group" aria-label="보정 작업 상태"></div><div class="ov107-approve" data-approve-bar hidden><div><strong>컨펌 일괄 완료</strong><small data-approve-hint></small></div><div class="ov99-batch-actions"><span data-approve-count></span><button type="button" class="primary ov109-gallery-button" data-gallery>사진 모아보기 · 검수</button><button type="button" data-approve-clear>선택 해제</button><button type="button" data-approve-open></button></div></div><div class="ov99-batch" data-pdf-bar><div><strong>보정 요청 관리</strong><small data-batch-hint></small></div><div class="ov99-batch-actions"><span data-picked>0건 선택</span><button type="button" data-pdf-select-all>스튜디오 전달 대상 전체 선택</button><button type="button" data-clear-pick>선택 해제</button><button type="button" class="primary" data-correction-batch>보정 진행 일괄 관리</button><button type="button" data-batch-pdf>선택 요청 PDF 다운로드</button></div></div><p data-status role="status" aria-live="polite"></p><div class="ov89-table-wrap" data-list></div><div class="ov90-pager"><button data-prev>이전</button><span data-page></span><button data-next>다음</button></div></section>';
 const q=s=>c.querySelector(s),say=(v,error=false)=>{if(current()){q('[data-status]').textContent=v;q('[data-status]').classList.toggle('ov89-error',error)}};
 const validScope=()=>!!scope.p_season&&scope.p_wave>=1&&scope.p_wave<=4;
 const verifyKey=r=>ov101Status(verifyMap?.get(String(r.release_id)));
 const verifyEnabled=()=>validScope()&&verifyRows!==null&&verifyMap!==null&&!verifyError;
 const correctionEnabled=()=>state==='changes'&&validScope()&&verifyRows!==null&&workLatest!==null;
 const verifyScope=()=>verifyRows!==null?verifyRows.filter(r=>verifyFilter==='all'||verifyKey(r)===verifyFilter):rows;
 const viewScope=()=>ov127CorrectionFilter(verifyScope(),correctionEnabled()?correctionFilter:'all',workLatest,teamKey);
 function setVerifyPage(){
  const matched=viewScope();
  offset=Math.max(0,Math.min(offset,Math.max(0,Math.floor((matched.length-1)/30)*30)));
  rows=matched.slice(offset,offset+30);more=offset+30<matched.length;
 }
 function drawVerify(){
  const enabled=verifyEnabled(),hint=q('[data-verify-hint]'),counts=q('[data-verify-progress]'),bar=q('[data-verify-filters]');
  hint.textContent=verifyError?'전체 반영 현황 조회 실패 · 기존 목록은 이용할 수 있습니다. 새로고침해주세요.':!validScope()?'시즌과 발매 차수를 선택하면 모든 페이지의 상태를 집계하고 필터링할 수 있습니다.':!enabled?'전체 집계 확인 전 · 새로고침하면 전체 상품을 다시 조회합니다.':'선택한 시즌·발매 차수·컨펌 상태·검색 조건 기준 · 가장 최근 이전 수정 요청';
  const tally=enabled?ov101Tally(verifyRows,verifyMap):null;
  counts.textContent=tally?'반영 완료 '+tally.items.applied+' / '+tally.items.total+' 항목'+(tally.counts.unknown?' · '+tally.counts.unknown+'개 확인 필요':''):'';
  bar.innerHTML=Object.entries(OV101_LABELS).map(([key,label])=>'<button type="button" data-verify-filter="'+key+'" aria-pressed="'+(verifyFilter===key)+'" '+(!enabled||busy?'disabled':'')+'><span>'+esc(label)+'</span><strong>'+ (tally?tally.counts[key]:'—')+'</strong></button>').join('');
 }
 function drawCorrection(){
  const bar=q('[data-correction-tabs]');bar.hidden=state!=='changes';if(bar.hidden)return;
  const enabled=correctionEnabled(),tally=enabled?ov127CorrectionCounts(verifyScope(),workLatest,teamKey):null;
  bar.innerHTML=Object.entries(OV127_CORRECTION_STATES).filter(([k])=>k!=='unknown'||!tally||tally.unknown||correctionFilter==='unknown').map(([k,label])=>'<button type="button" data-correction-state="'+k+'" aria-pressed="'+(k===correctionFilter)+'" '+(!enabled||busy?'disabled':'')+'><span>'+esc(label)+'</span><strong>'+(tally?tally[k]:'—')+'</strong></button>').join('');
 }
 const approvalMode=()=>state==='pending';
 const selectable=r=>mayReview&&validScope()&&(approvalMode()?r.state==='pending'&&Number(r.revision)>0:ov127CanPDF(r,workLatest,teamKey));
 const selectionLimit=()=>approvalMode()?OV107_MAX:OV99_MAX;
 const approvalScope=()=>viewScope().filter(selectable);
 const approvalTargets=()=>{const all=approvalScope();return picked.size?all.filter(r=>picked.has(String(r.release_id))):all};
 const correctionScope=()=>viewScope().filter(r=>r.state==='changes');
 function sync(){
  if(!current())return;
  c.querySelectorAll('button,select,input').forEach(el=>el.disabled=busy);
  q('[data-manage]').hidden=!owner;q('[data-prev]').disabled=busy||offset===0;q('[data-next]').disabled=busy||!more;
  q('[data-page]').textContent=(Math.floor(offset/30)+1)+(verifyRows!==null?' / '+Math.max(1,Math.ceil(viewScope().length/30)):'')+' 페이지';
  drawVerify();drawCorrection();
  const visible=rows.filter(selectable);
  const all=q('[data-pick-page]');
  if(all){all.disabled=busy||!visible.length;all.checked=visible.length>0&&visible.every(r=>picked.has(String(r.release_id)));all.indeterminate=!all.checked&&visible.some(r=>picked.has(String(r.release_id)))}
  for(const cb of c.querySelectorAll('[data-batch-pick]')){
   const r=rows[Number(cb.dataset.batchPick)];cb.disabled=busy||!r||!selectable(r);cb.checked=!!r&&picked.has(String(r.release_id));
  }
  q('[data-approve-bar]').hidden=!approvalMode()||!mayReview;q('[data-pdf-bar]').hidden=approvalMode()||state==='approved';
  const targets=approvalMode()?approvalTargets():[],full=verifyRows!==null;
  q('[data-approve-count]').textContent=picked.size+'개 선택';
  q('[data-approve-open]').textContent=(picked.size?'선택 ':full?'현재 목록 ':'현재 페이지 ')+targets.length+'개 '+team+' 확인 완료';
  q('[data-approve-open]').disabled=busy||!mayReview||!targets.length||targets.length>OV107_MAX;
  q('[data-approve-clear]').disabled=busy||!picked.size;
  q('[data-gallery]').disabled=busy||!mayReview||!validScope()||!approvalScope().length;
  q('[data-gallery]').textContent='사진 모아보기 · 검수 ('+ (approvalMode()?approvalScope().length:0)+')';
  q('[data-approve-hint]').textContent=!validScope()?'시즌·발매 차수를 선택하세요.':'실제 확인한 촬영본만 승인하세요. '+(full?'전체 페이지 포함.':'현재 페이지만 포함.')+' 최대 '+OV107_MAX+'개';
  const pdfSelection=ov127PDFSelection(correctionScope(),picked,workLatest,teamKey);
  q('[data-pdf-select-all]').disabled=busy||approvalMode()||!mayReview||!validScope()||!workLatest||!pdfSelection.eligible.length;
  q('[data-pdf-select-all]').textContent=pdfSelection.all?'스튜디오 대상 선택 해제':(verifyRows!==null?'스튜디오 대상 전체 선택':'현재 페이지 스튜디오 대상 선택')+' ('+pdfSelection.eligible.length+')';
  q('[data-picked]').textContent=picked.size+'건 선택';
  q('[data-clear-pick]').disabled=busy||!picked.size;
  q('[data-batch-pdf]').disabled=busy||!mayReview||!workLatest||!validScope()||!picked.size;
  q('[data-correction-batch]').disabled=busy||!mayReview||!workLatest||!validScope()||!correctionScope().length;
  q('[data-batch-hint]').textContent=!mayReview?'해당 팀 컨펌 담당자와 최고 관리자만 출력할 수 있습니다.':!validScope()?'시즌과 1~4차 발매 차수를 먼저 선택해주세요.':!workLatest?'보정 작업 현황 확인 후 선택할 수 있습니다.':'보정 진행 일괄 관리에서 모든 보정 상태 처리 · PDF는 스튜디오 전달 대상만 (최대 '+OV99_MAX+'건)';
  for(const b of c.querySelectorAll('[data-state]')){b.setAttribute('aria-pressed',String(b.dataset.state===state));b.querySelector('strong').textContent=counts[b.dataset.state]??'—'}
  q('[data-permission]').textContent=(design?'마케팅 확인 완료된 최신 촬영본만 표시됩니다. ':'')+(mayReview?'최신 촬영본의 '+team+' 확인 및 추가 보정 요청을 등록할 수 있습니다.':'조회 전용 · 컨펌 등록은 지정된 '+team+' 담당자 또는 최고 관리자만 가능합니다.');
 }
 function render(){
  if(!current())return;
  const token=++thumbToken;
  q('[data-list]').innerHTML=rows.length?'<table class="ov89-table ov92-table"><thead><tr><th class="ov99-check"><input type="checkbox" data-pick-page aria-label="현재 페이지 상품 전체 선택"></th><th>상품명 / 품번</th><th>컬러</th><th>발매</th><th>촬영 차수</th><th>'+team+' 상태</th><th>보정 작업</th><th>이전 요청 반영</th>'+(design?'<th>마케팅 확인자</th>':'')+'<th>확인자</th><th>관리</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td class="ov99-check"><input type="checkbox" data-batch-pick="'+i+'" aria-label="'+esc((r.name||r.style_code)+' '+r.color_code+' 상품 선택')+'"></td><td><div class="ov96-product ov126-product"><button type="button" class="ov96-thumb ov126-thumb ov127-review-thumb" data-open="'+i+'" data-review-thumb="'+i+'" aria-label="'+esc((r.name||r.style_code)+' 최신 촬영본 검수')+'"><span>불러오는 중</span></button><div><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+'</small></div></div></td><td>'+esc([r.color_code,r.color].filter(Boolean).join(' · '))+'</td><td>'+esc(r.season)+' '+esc(r.wave)+'차</td><td>'+esc(r.revision)+'차<small>'+esc(ov91Date(r.created_at))+'</small></td><td>'+tag(r.state)+'</td><td>'+((()=>{const w=workLatest?.get(String(r.release_id))?.[design?'design':'marketing'];return r.state==='changes'&&workLatest&&ov127CorrectionKind(r,workLatest,teamKey)==='unknown'?'<small>현황 확인 필요</small>':ov98MatchesRow(w,r)?ov98Tag(w)+(w.assignee?'<small>'+esc(w.assignee)+'</small>':''):w?'<small>이전 보정 이력</small>':r.state==='changes'&&workLatest?'<small>작업 미등록</small>':'—'})())+'</td><td>'+ov101Cell(verifyMap?.get(String(r.release_id)),i)+'</td>'+(design?'<td>'+esc(r.marketing_reviewer||'—')+'</td>':'')+'<td>'+esc(r.reviewer_name||'—')+(r.reviewed_at?'<small>'+esc(ov91Date(r.reviewed_at))+'</small>':'')+'</td><td><button data-open="'+i+'">'+(mayReview?'검수하기':'상세 보기')+'</button></td></tr>').join('')+'</tbody></table>':'<div class="ov89-empty">'+(correctionEnabled()&&correctionFilter!=='all'?'선택한 보정 상태에 해당하는 상품이 없습니다.':verifyEnabled()&&verifyFilter!=='all'?'선택한 반영 상태에 해당하는 상품이 없습니다.':design?'해당 조건의 디자인 검수 대상이 없습니다. 마케팅 확인 완료 후 표시됩니다.':'해당 조건의 촬영 결과가 없습니다. 촬영 결과 관리에서 이미지를 등록하면 검수 목록에 표시됩니다.')+'</div>';
  sync();void paintReviewThumbs([...rows],token);
 }
 async function paintReviewThumbs(snapshot,token){
  const nodes=[...q('[data-list]').querySelectorAll('[data-review-thumb]')];if(!nodes.length)return;
  const valid=node=>current()&&token===thumbToken&&node.isConnected;
  const fail=node=>{if(valid(node))node.textContent='촬영본 조회 불가'};
  const actual=snapshot.filter(r=>r.release_id&&Number.isSafeInteger(Number(r.revision))&&Number(r.revision)>0);
  let images;
  try{if(!actual.length)throw Error('촬영본 없음');const ids=actual.map(r=>r.release_id),revs=[...new Set(actual.map(r=>Number(r.revision)))];
   const {data,error}=await db.from('ov91_result').select('id,release_id,revision,images').in('release_id',ids).in('revision',revs);
   if(error||!Array.isArray(data))throw Error('촬영 이미지 조회 실패');images=ov127ReviewThumbRecords(actual,data);
  }catch{nodes.forEach(fail);return}
  let cursor=0;async function worker(){while(cursor<nodes.length){const node=nodes[cursor++];if(!valid(node))continue;const r=snapshot[Number(node.dataset.reviewThumb)];if(!r){fail(node);continue}let url=null;
   for(const image of ov126ThumbImages(images.get(String(r.release_id)))){if(!valid(node))break;try{const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(image.path,600);if(!error&&data?.signedUrl){url=data.signedUrl;break}}catch{}}
   if(!valid(node))continue;if(!url){fail(node);continue}const img=document.createElement('img');img.alt=(r.name||r.style_code)+' '+r.revision+'차 촬영본';img.loading='lazy';img.referrerPolicy='no-referrer';img.decoding='async';img.onerror=()=>fail(node);node.replaceChildren(img);img.src=url;
  }}await Promise.all(Array.from({length:Math.min(4,nodes.length)},worker));
 }
 async function refresh(reset=false){
  if(!current()||busy)return;
  if(reset){picked.clear();offset=0;verifyFilter=correctionFilter='all';scope={p_season:q('[data-season]').value,p_wave:Number(q('[data-wave]').value),p_search:q('[data-search]').value.trim()}}
  const aggregate=validScope()&&(reset||offset===0||verifyRows!==null);
  busy=true;thumbToken++;verifyMap=null;verifyRows=null;verifyError='';sync();say('컨펌 목록 조회 중…');
  try{
   let full=aggregate;
   const result=await rpc(prefix+'_worklist',{...scope,p_state:state,p_offset:full?0:offset});
   if(!current())return;
   if(!result||!Array.isArray(result.rows)||!result.counts)throw Error('컨펌 목록 응답 오류');
   rows=result.rows.slice(0,30);more=result.rows.length>30;counts=result.counts;mayReview=result.can_review===true;owner=result.is_owner===true;
   if(full){
    try{
     const all=await ov101ReadAll(prefix+'_worklist',{...scope,p_state:state},result,current);
     if(!current())return;
     verifyRows=all;rows=all.slice(0,30);more=all.length>30;
    }catch(e){
     if(!current())return;
     // Preserve the normal first worklist page even when the all-page overview fails.
     full=false;offset=0;verifyFilter=correctionFilter='all';verifyRows=null;verifyError='전체 집계 실패: '+e.message;picked.clear();
    }
   }else if(offset>0&&!rows.length){offset=Math.max(0,offset-30);busy=false;return await refresh()}
   const dataRows=full?verifyRows:rows;
   let errors=verifyError?[verifyError]:[],dropped=0;
   workLatest=null;
   try{
    workLatest=await ov98ReadLatest(dataRows.map(r=>r.release_id),current);if(!current())return;
    for(const r of dataRows){const id=String(r.release_id),old=picked.get(id);if(old&&(!selectable(r)||!ov99SameRow(old,r))){picked.delete(id);dropped++}}
    if(full){const seen=new Set(dataRows.map(r=>String(r.release_id)));for(const id of picked.keys())if(!seen.has(id)){picked.delete(id);dropped++}}
   }catch(e){if(!current())return;correctionFilter='all';if(!approvalMode())picked.clear();errors.push('보정 작업 현황 조회 실패: '+e.message)}
   try{
    say('수정 요청 반영 현황 조회 중…');
    verifyMap=await ov101ReadSummary(dataRows,teamKey,current);if(!current())return;
   }catch(e){
    if(!current())return;verifyMap=null;verifyError=e.message;verifyFilter='all';errors.push('반영 확인 현황 조회 실패: '+e.message);
   }
   if(full){setVerifyPage();if(verifyFilter!=='all'||correctionFilter!=='all'){const allowed=new Set(viewScope().map(r=>String(r.release_id)));for(const id of picked.keys())if(!allowed.has(id)){picked.delete(id);dropped++}}}
   say([...errors,...(dropped?['상태가 변경된 '+dropped+'건을 선택에서 제외했습니다.']:[])].join(' / '),errors.length>0);
  }catch(e){if(current()){rows=[];counts={};more=false;mayReview=false;owner=false;workLatest=null;verifyRows=null;verifyMap=null;verifyError=e.message;verifyFilter=correctionFilter='all';picked.clear();say('조회 실패: '+e.message,true)}}
  finally{if(current()){busy=false;render()}}
 }
 async function manageReviewers(){
  if(!current()||!owner)return;
  const {d,q:el,setBusy}=ov89Dialog(team+' 컨펌 권한 관리','<p class="ov92-help">재고 권한 및 다른 검수 단계와 별개로 '+team+' 담당자를 지정합니다. 최고 관리자는 항상 컨펌할 수 있습니다.</p><input type="search" data-member-search maxlength="100" placeholder="팀원 이름 검색"><p data-msg role="status"></p><div data-members class="ov92-members"></div>');
  const alive=()=>current()&&d.isConnected;
  let members=[],working=false;
  function draw(){
   if(!alive())return;const term=el('[data-member-search]').value.trim().toLowerCase();
   const visible=members.filter(r=>String(r.name||'').toLowerCase().includes(term));
   el('[data-members]').innerHTML=visible.length?visible.map(r=>{
    const fixed=r.role==='owner',enabled=r.enabled===true,canToggle=!fixed&&(r.active===true||enabled);
    return '<div class="ov92-member"><div><strong>'+esc(r.name||'이름 미등록')+'</strong><small>'+esc(roles[r.role]||r.role)+(r.active?'':' · 비활성')+'</small></div><button data-member="'+esc(r.id)+'" '+(!canToggle?'disabled':'')+' class="'+(enabled?'ov92-granted':'')+'">'+(fixed?'기본 권한':enabled?'지정 해제':r.active?'담당자로 지정':'비활성 계정')+'</button></div>';
   }).join(''):'<div class="ov89-empty">팀원이 없습니다.</div>';
  }
  async function loadMembers(){
   const result=await rpc(prefix+'_reviewers',{});if(!alive())return;if(!Array.isArray(result))throw Error('팀원 조회 응답 오류');
   members=result;draw();
  }
  el('[data-member-search]').oninput=draw;
  d.onclick=async e=>{
   const b=e.target.closest('[data-member]');if(!b||working||!alive())return;
   const member=members.find(r=>r.id===b.dataset.member);
   if(!member||member.role==='owner'||(!member.active&&!member.enabled))return;
   const enabled=!member.enabled;
   if(!confirm((member.name||'팀원')+'님의 '+team+' 컨펌 권한을 '+(enabled?'부여':'해제')+'할까요?'))return;
   working=true;setBusy(true);el('[data-member-search]').disabled=true;d.querySelectorAll('[data-member]').forEach(x=>x.disabled=true);el('[data-msg]').textContent='저장 중…';
   try{await rpc(prefix+'_set_reviewer',{p_user:member.id,p_enabled:enabled});await loadMembers();if(alive())el('[data-msg]').textContent='권한 변경 완료';}
   catch(err){if(alive()){el('[data-msg]').textContent='권한 변경 실패: '+err.message;try{await loadMembers()}catch{}}}
   finally{if(alive()){working=false;setBusy(false);el('[data-member-search]').disabled=false;draw()}}
  };
  try{await loadMembers()}catch(e){if(alive())el('[data-msg]').textContent='조회 실패: '+e.message}
 }
 async function openDetail(product,focusVerification=false,onClose){
  const {d,q:el,setBusy,close}=ov89Dialog(stage,'<div class="ov89-detail"><strong>'+esc(product.name||product.style_code)+'</strong><small>'+esc([product.style_code,product.color_code,product.color].filter(Boolean).join(' · '))+' / '+esc(product.season)+' '+esc(product.wave)+'차 발매</small></div><div class="ov92-detail-head"><div data-current></div><button data-detail-refresh>새로고침</button></div><p data-msg role="status" aria-live="polite"></p><div data-marketing-summary></div><div data-ov98-work></div><div data-ov100-check></div><div data-photos></div><div data-review-form></div><div data-events></div>',onClose);
  d.classList.add('ov91-dialog','ov92-dialog','ov97-dialog');
  const alive=()=>current()&&d.isConnected;
  let working=false,drawSeq=0,snapshot=null,request=null,detailValid=false,editor=null,feedback=new Map(),feedbackReady=false,requestAttempted=false,workRows=[],workReady=false,workRequest=null,checkRows=[],checkReady=false,checkController=null,checkRequest=null,checkChoice=focusVerification?(()=>{const v=verifyMap?.get(String(product.release_id));return v?.review_id&&v?.target_id?{review:String(v.review_id),target:String(v.target_id)}:null})():null;
  function hasReviewDraft(){return !!editor?.items().length||!!el('[data-notes]')?.value.trim()||!!el('[name="ov92-decision"]:checked')||requestAttempted}
  function hasWorkDraft(){return !!el('[data-ov98-note]')?.value.trim()||!!el('[data-ov98-action]')?.value}
  function hasCheckDraft(){return checkController?.dirty()===true}
  function hasDraft(){return hasReviewDraft()||hasWorkDraft()||hasCheckDraft()}
  function allowDiscard(){return !hasDraft()&&!requestAttempted||confirm('작성 중인 요청을 닫을까요? 저장하지 않은 내용은 사라집니다.')}
  function disposeEditor(){editor?.dispose();editor=null;}
  d.querySelector('[data-close]').onclick=()=>{if(!working&&!editor?.busy()&&allowDiscard()){disposeEditor();close()}};
  d.oncancel=e=>{e.preventDefault();if(!working&&!editor?.busy()&&allowDiscard()){disposeEditor();close()}};
  d.addEventListener('paste',e=>{if(!working)editor?.paste(e)});
  function message(t,error=false){if(alive()){el('[data-msg]').textContent=t;el('[data-msg]').classList.toggle('ov89-error',error);const bottom=el('[data-ov97-bottom]');if(bottom){bottom.textContent=t;bottom.classList.toggle('ov89-error',error)}}}
  function setWorking(v){
   working=v;setBusy(v);if(!alive())return;
   d.querySelectorAll('button,textarea,select,input').forEach(b=>b.disabled=v);
   if(!v&&(!detailValid||!feedbackReady))d.querySelectorAll('[data-save]').forEach(b=>b.disabled=true);
   editor?.lock(v||requestAttempted);checkController?.lock(v||requestAttempted||!detailValid);
   if(!v&&requestAttempted){d.querySelectorAll('[name="ov92-decision"],[data-notes],[data-ov97-source]').forEach(b=>b.disabled=true);const save=el('[data-save]');if(save)save.textContent='동일 요청 재시도';}
  }
  function photoPanel(result,label,i,writable){
   if(!result)return '';
   return '<section class="ov91-revision"><div class="ov91-revision-head"><strong>'+esc(label)+' · '+esc(ov91Round(result.revision))+'</strong><small>'+esc(ov91Date(result.created_at))+'</small></div>'+(result.notes?'<p class="ov91-notes">'+esc(result.notes)+'</p>':'')+'<div class="ov91-photos">'+ov91OrderImages(result.images).map((im,j)=>'<figure><div class="ov91-img"><a data-img="'+i+'-'+j+'" target="_blank" rel="noopener noreferrer" aria-label="촬영 이미지 크게 보기"><img alt="'+esc(OV91_VIEWS[im.view]||'촬영 이미지')+'" loading="lazy"><span>이미지 불러오는 중…</span></a></div><figcaption>'+esc(OV91_VIEWS[im.view]||'기타')+'<span>크게 보기</span></figcaption>'+(writable&&feedbackReady?'<button type="button" class="ov97-source" data-ov97-source="'+i+'-'+j+'">+ 수정 표시</button>':'')+'</figure>').join('')+'</div></section>';
  }
  function render(){
   if(!alive()||!snapshot)return;
   disposeEditor();checkController=null;const n=++drawSeq,{results}=snapshot,marketing=snapshot.marketing_current;
   const marketingReviews=snapshot.marketing_reviews,designReviews=snapshot.reviews;
   const current=design?ov93CurrentReview(results,designReviews,marketing):ov92CurrentReview(results,marketingReviews);
   const {latest,event,state:status}=current;
   const designCurrent=ov93CurrentReview(results,designReviews,marketing);
   const writable=design?snapshot.can_review===true&&current.eligible:snapshot.can_marketing===true;
   if(!latest){detailValid=false;el('[data-current]').textContent='등록된 촬영 결과가 없습니다.';el('[data-marketing-summary]').replaceChildren();el('[data-ov98-work]').replaceChildren();el('[data-ov100-check]').replaceChildren();el('[data-photos]').replaceChildren();el('[data-review-form]').replaceChildren();el('[data-events]').replaceChildren();return}
   const previous=[...results].sort((a,b)=>b.revision-a.revision)[1];
   el('[data-current]').innerHTML='<strong>'+esc(latest.revision)+'차 촬영본</strong> '+tag(status);
   el('[data-marketing-summary]').innerHTML='<div class="ov93-flow"><div><strong>마케팅 1차</strong>'+ov92Tag(marketing?.decision||'pending')+(marketing?'<small>'+esc(marketing.reviewer_name)+' · '+esc(ov91Date(marketing.created_at))+'</small>':'')+'</div><span aria-hidden="true">→</span><div><strong>디자인 2차</strong>'+ov93Tag(designCurrent.state)+(designCurrent.event?'<small>'+esc(designCurrent.event.reviewer_name)+' · '+esc(ov91Date(designCurrent.event.created_at))+'</small>':'')+'</div></div>';
   ov98WorkflowPanel(el('[data-ov98-work]'),{product,currentReview:current,team:design?'design':'marketing',snapshot,rows:workRows,ready:workReady,feedback,alive:()=>alive()&&drawSeq===n,canManage:snapshot.can_review===true||snapshot.can_marketing===true,
    onJump:()=>{if(working||editor?.busy()||!allowDiscard())return;ov96WorkJump={page:'촬영 결과 관리',season:product.season,wave:product.wave,search:product.style_code};disposeEditor();close();show('촬영 결과 관리')},
    onSave:async(payload,msg)=>{
     if(!alive()||working||editor?.busy()||!detailValid)return;
     if(hasReviewDraft()||hasCheckDraft()){msg.textContent='작성 중인 컨펌 또는 반영 체크를 먼저 저장해주세요.';return}
     if(!workRequest||JSON.stringify(workRequest.payload)!==JSON.stringify(payload))workRequest={payload,id:crypto.randomUUID()};
     setWorking(true);msg.textContent='보정 작업 저장 중…';
     try{const result=await rpc('ov98_correction_record',{p_id:workRequest.id,...payload});if(result!==workRequest.id)throw Error('작업 저장 결과를 확인할 수 없습니다.');
      workRequest=null;if(alive()){setWorking(false);await loadDetail(true);if(alive())message('보정 작업 기록 완료');void refresh();}
     }catch(e){if(alive()){msg.textContent='저장 확인 필요: '+e.message+' · 동일 내용 재시도 또는 새로고침';msg.classList.add('ov89-error')}}
     finally{if(alive()&&working)setWorking(false)}
    }
   });
   checkController=ov100Panel(el('[data-ov100-check]'),{product,snapshot,team:design?'design':'marketing',feedback,ready:checkReady&&feedbackReady,records:checkRows,choice:checkChoice,alive:()=>alive()&&drawSeq===n,
    onChoice:value=>{checkChoice=value;checkRequest=null},
    onSave:async(payload,msg)=>{
     if(!alive()||working||!detailValid||editor?.busy())return;
     if(hasReviewDraft()||hasWorkDraft()){msg.textContent='작성 중인 컨펌이나 보정 작업을 먼저 저장하거나 비워주세요.';return}
     const key=JSON.stringify(payload);
     if(!checkRequest||checkRequest.key!==key)checkRequest={key,id:crypto.randomUUID()};
     setWorking(true);message('반영 확인 저장 중…');msg.textContent='저장 중…';
     try{
      const id=await rpc('ov100_verification_record',{p_id:checkRequest.id,p_release:product.release_id,p_team:design?'design':'marketing',...payload});
      if(id!==checkRequest.id)throw Error('저장 결과를 확인할 수 없습니다.');
      checkRequest=null;
      if(alive()){setWorking(false);await loadDetail(true);if(alive())message('반영 확인 저장 완료. 컨펌 판정은 별도로 진행해주세요.');void refresh()}
     }catch(e){if(alive()){msg.textContent='저장 확인 필요: '+e.message+' · 동일 내용 재시도 또는 새로고침';msg.classList.add('ov89-error');message(msg.textContent,true)}}
     finally{if(alive()&&working)setWorking(false)}
    }
   });
   el('[data-photos]').innerHTML='<div class="ov91-compare '+(!previous?'single':'')+'">'+photoPanel(previous,'이전 촬영본',0,writable)+photoPanel(latest,'현재 검수 대상',1,writable)+'</div>';
   [previous,latest].forEach((result,i)=>ov91OrderImages(result?.images).forEach(async(im,j)=>{
    const a=el('[data-img="'+i+'-'+j+'"]');if(!a)return;
    try{
     const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(im.path,600);
     if(error||!data?.signedUrl)throw Error(error?.message||'이미지 주소 없음');
     if(!alive()||n!==drawSeq||!a.isConnected)return;
     const image=a.querySelector('img'),label=a.querySelector('span');
     image.onload=()=>{if(label.isConnected)label.hidden=true};image.onerror=()=>{label.hidden=false;label.textContent='이미지 조회 실패';a.removeAttribute('href')};
     a.href=data.signedUrl;image.src=data.signedUrl;
    }catch{if(alive()&&n===drawSeq&&a.isConnected)a.querySelector('span').textContent='이미지 조회 실패'}
   }));
   el('[data-review-form]').innerHTML=writable?'<section class="ov92-form"><h3>'+(event?team+' 판정 변경':team+' 검수 결과')+'</h3>'+(event?'<p class="ov92-help">이전 판정은 삭제되지 않습니다. 변경 사유를 남겨주세요.'+(!design?' 마케팅 판정을 다시 저장하면 디자인 재검수가 필요합니다.':'')+'</p>':'')+'<fieldset><legend>검수 판정</legend><label><input type="radio" name="ov92-decision" value="approved"> '+team+' 확인 완료</label><label><input type="radio" name="ov92-decision" value="changes"> 추가 보정 요청</label></fieldset><label class="ov89-field">보정 요청 사항 / 확인 메모<textarea rows="5" maxlength="4000" data-notes placeholder="예: 로고 수평 정렬, 실제 원단 컬러와 톤 일치, 디테일컷 재촬영"></textarea></label></section>'+(feedbackReady?'<div data-ov97-editor></div>':'<p class="ov89-error">이미지 피드백을 불러오지 못했습니다. V131 SQL과 새로고침을 확인해주세요.</p>')+'<section class="ov92-form ov97-save-section"><div class="ov92-form-foot"><small data-form-hint>이미지별 요청 및 일반 메모 합계 4,000자 이내</small><button class="primary" data-save>컨펌 저장</button><p class="ov97-bottom-message" data-ov97-bottom role="status"></p></div></section>':'<p class="ov92-help ov92-readonly">'+(design&&!current.eligible?'최신 촬영본의 마케팅 확인이 완료되지 않아 디자인 컨펌을 등록할 수 없습니다.':'조회 전용 · 지정된 '+team+' 담당자 또는 최고 관리자가 컨펌할 수 있습니다.')+'</p>';
   const history=(title,items,isDesign)=>'<section class="ov92-history"><h3>'+title+'</h3>'+(items.length?items.slice(0,200).map(r=>{
    const active=isDesign?r.id===designCurrent.event?.id:r.id===marketing?.id;
    const notes=ov97GeneralNote(r.notes,feedback.get(String(r.id))||[]);
    return '<article><div class="ov92-event-top"><strong>'+esc(r.revision)+'차 촬영본</strong>'+(isDesign?ov93Tag(r.decision):ov92Tag(r.decision))+'<span class="ov93-history-mark">'+(active?'현재 판정':'이전 이력')+'</span><small>'+esc(r.reviewer_name)+' · '+esc(ov91Date(r.created_at))+'</small></div>'+(notes?'<p>'+esc(notes)+'</p>':'')+(ov97HistoryHTML(feedback,r.id))+'</article>';
   }).join('')+(items.length>200?'<p class="ov92-help">최근 컨펌 기록 200건을 표시합니다.</p>':''):'<div class="ov89-empty">아직 컨펌 기록이 없습니다.</div>')+'</section>';
   el('[data-events]').innerHTML=design?history('디자인 2차 컨펌 이력',designReviews,true)+history('마케팅 1차 컨펌 이력',marketingReviews,false):history('마케팅 1차 컨펌 이력',marketingReviews,false)+history('디자인 2차 컨펌 이력',designReviews,true);
   if(writable&&feedbackReady&&el('[data-ov97-editor]')){
    editor=ov97FeedbackEditor(el('[data-ov97-editor]'),{alive,changed:()=>{const save=el('[data-save]');if(save&&!working&&!requestAttempted){save.disabled=editor?.busy()===true;if(editor?.items().length&&!el('[name="ov92-decision"]:checked'))el('[name="ov92-decision"][value="changes"]').checked=true;}}});
    d.querySelectorAll('[data-ov97-source]').forEach(btn=>btn.onclick=()=>{
     if(working||requestAttempted||!editor)return;
     const [i,j]=btn.dataset.ov97Source.split('-').map(Number),r=[previous,latest][i],im=ov91OrderImages(r?.images)[j];
     if(im)editor.addSource(im,r.revision+'차 촬영본 · '+(OV91_VIEWS[im.view]||'기타')+' '+(j+1));
    });
   }
   void ov97HistoryImages(el('[data-events]'),feedback,()=>alive()&&n===drawSeq);
   d.querySelectorAll('[data-ov97-pdf]').forEach(btn=>btn.onclick=async()=>{
    if(working||editor?.busy()||requestAttempted)return;
    const items=feedback.get(btn.dataset.ov97Pdf),pdfTeam=items?.[0]?.ov131Team==='marketing'?'marketing':'design';
    const review=(pdfTeam==='marketing'?marketingReviews:designReviews).find(r=>String(r.id)===btn.dataset.ov97Pdf);
    if(!review||!items?.length)return;
    setWorking(true);message('수정 요청서 PDF 생성 중…');
    try{const pdf=await ov97BuildFeedbackPDF(product,review,items,alive,pdfTeam);if(alive()){ov89Download(pdf,'OV_'+product.style_code+'_'+product.color_code+'_'+ov98Team(pdfTeam)+'수정요청_'+review.revision+'차_'+today()+'.pdf');message('PDF 다운로드 완료')}}
    catch(e){message('PDF 생성 실패: '+e.message,true)}
    finally{if(alive())setWorking(false)}
   });
   const save=el('[data-save]');
   if(save)save.onclick=async()=>{
    if(working||!detailValid||!feedbackReady||!alive()||!writable||editor?.busy())return;
    const items=editor?.items()||[];
    const decision=el('[name="ov92-decision"]:checked')?.value||'',notes=ov97FeedbackNotes(el('[data-notes]').value,items);
    if(!requestAttempted&&items.length&&decision!=='changes'){message('이미지별 수정 요청을 첨부한 경우 추가 보정 요청 판정을 선택해주세요.',true);return}
    if(!requestAttempted&&items.some(x=>!x.note.trim())){message('각 이미지의 수정 요청 사항을 입력해주세요.',true);return}
    const invalid=ov92Validate(decision,notes,event);
    if(!requestAttempted&&invalid){message(invalid,true);return}
    if(!requestAttempted&&(hasWorkDraft()||hasCheckDraft())){message('작성 중인 보정 작업 또는 반영 체크를 먼저 저장하거나 비워주세요.',true);return}
    if(!requestAttempted&&decision==='approved'&&current.state==='changes'&&ov98LatestForReview(workRows,event?.id)&&!confirm('보정 작업의 기존 요청이 종료되고 현재 촬영본이 승인됩니다. 실제로 검수한 이미지가 맞나요? 수정본이 별도로 있다면 먼저 새 촬영본으로 등록해주세요.'))return;
    setWorking(true);message('컨펌 저장 중…');
    let saved=false,uploaded=[];
    try{
     if(!requestAttempted){
      const payload={p_id:crypto.randomUUID(),p_result:latest.id,p_previous:event?.id||null,p_decision:decision,p_notes:notes};
      if(design)payload.p_marketing=marketing.id;
      if(items.length){
       payload.p_release=product.release_id;payload.p_items=[];
       for(const [i,item] of items.entries()){
        if(!alive())throw Error('등록이 취소되었습니다.');
        let path=item.path;
        if(item.kind==='capture'){
         message('캡처 업로드 중 '+(i+1)+'/'+items.length);
         path=user+'/'+product.release_id+'/'+payload.p_id+'/'+item.token+'.jpg';
         const {error}=await db.storage.from(ov131FeedbackBucket(teamKey)).upload(path,item.blob,{contentType:'image/jpeg',upsert:false});
         if(error)throw Error(error.message);uploaded.push(path);
        }
        payload.p_items.push({kind:item.kind,path,label:item.label,note:item.note.trim(),rect:item.rect||null});
       }
      }
      request=payload;
     }
     if(!alive())throw Error('등록이 취소되었습니다.');
     requestAttempted=true;message('컨펌 및 이미지 요청 저장 중…');
     const result=await rpc(request.p_items?(design?'ov97_record':'ov131_record'):prefix+'_record',request);
     if(result!==request.p_id)throw Error('저장 결과를 확인할 수 없습니다.');
     saved=true;
     if(alive()){request=null;requestAttempted=false;disposeEditor();setWorking(false);await loadDetail(true);if(alive()&&detailValid)message('컨펌 등록 완료');void refresh();}
    }catch(e){
     if(!requestAttempted&&uploaded.length){try{await db.storage.from(ov131FeedbackBucket(teamKey)).remove(uploaded)}catch{}}
     if(!requestAttempted)request=null;
     if(alive())message((requestAttempted?'저장 확인 필요: ':'첨부 실패: ')+e.message+(requestAttempted?' · 동일 요청 재시도 또는 새로고침':'') ,true);
    }finally{if(alive()&&!saved)setWorking(false)}
   };
  }
  async function loadDetail(force=false){
   if(working||editor?.busy()||!alive()||(!force&&!allowDiscard()))return;
   disposeEditor();checkController=null;checkRequest=null;request=null;requestAttempted=false;workRequest=null;
   detailValid=false;setWorking(true);message('검수 이력 조회 중…');
   try{
    const result=await rpc('ov93_detail',{p_release:product.release_id});
    if(!alive())return;
    if(!result||!Array.isArray(result.results)||!Array.isArray(result.reviews)||!Array.isArray(result.marketing_reviews))throw Error('검수 이력 응답 오류');
    snapshot=result;request=null;feedback=new Map();feedbackReady=false;
    let feedbackError='';
    const imageLists=await Promise.allSettled(['design','marketing'].map(t=>ov131FeedbackList(product.release_id,t)));
    if(!alive())return;
    imageLists.forEach((entry,i)=>{
     const t=['design','marketing'][i];
     if(entry.status==='fulfilled'){
      // Separate tables use immutable event IDs; do not accept mismatched events.
      const allowed=new Set((t==='design'?result.reviews:result.marketing_reviews).map(r=>String(r.id)));
      if(entry.value.some(r=>!allowed.has(r.review_id)||feedback.has(r.review_id))){
       feedbackError=[feedbackError,ov98Team(t)+' 이미지 요청 식별 오류'].filter(Boolean).join(' / ');return;
      }
      for(const record of entry.value)feedback.set(record.review_id,record.items);
      if(t===teamKey)feedbackReady=true;
     }else feedbackError=[feedbackError,ov98Team(t)+' 이미지 요청 조회 실패: '+entry.reason?.message].filter(Boolean).join(' / ');
    });
    if(!alive())return;
    workRows=[];workReady=false;
    try{const list=await rpc('ov98_correction_list',{p_release_ids:[product.release_id],p_history:true});if(!Array.isArray(list))throw Error('보정 작업 이력 응답 오류');workRows=list;workReady=true;}
    catch(e){feedbackError=[feedbackError,'보정 작업 조회 실패: '+e.message].filter(Boolean).join(' / ')}
    if(!alive())return;
    checkRows=[];checkReady=false;
    try{
     const list=await rpc('ov100_verification_list',{p_release:product.release_id,p_team:design?'design':'marketing'});
     if(!Array.isArray(list))throw Error('반영 확인 응답 오류');checkRows=list;checkReady=true;
    }catch(e){feedbackError=[feedbackError,'반영 확인 조회 실패: '+e.message].filter(Boolean).join(' / ')}
    if(!alive())return;
    detailValid=true;render();message(feedbackError,!!feedbackError);
   }catch(e){if(alive()){detailValid=false;message('조회 실패: '+e.message,true);el('[data-review-form]').replaceChildren()}}
   finally{if(alive())setWorking(false)}
  }
  el('[data-detail-refresh]').onclick=()=>void loadDetail();
  await loadDetail(true);
  if(focusVerification&&alive())el('[data-ov100-check]')?.scrollIntoView({block:'start',behavior:'smooth'});
 }
 q('[data-refresh]').onclick=()=>void refresh(true);q('[data-find]').onclick=()=>void refresh(true);
 q('[data-season]').onchange=()=>void refresh(true);q('[data-wave]').onchange=()=>void refresh(true);
 q('[data-search]').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void refresh(true)}};
 function changePage(delta){if(busy)return;offset=Math.max(0,offset+delta*30);if(verifyRows!==null){setVerifyPage();render()}else void refresh()}
 q('[data-prev]').onclick=()=>{if(!busy&&offset>0)changePage(-1)};
 q('[data-next]').onclick=()=>{if(!busy&&more)changePage(1)};
 q('[data-verify-filters]').onclick=e=>{const b=e.target.closest('[data-verify-filter]');if(!b||busy||!verifyEnabled())return;verifyFilter=b.dataset.verifyFilter;correctionFilter='all';picked.clear();offset=0;setVerifyPage();render();say('')};
 q('[data-correction-tabs]').onclick=e=>{const b=e.target.closest('[data-correction-state]');if(!b||busy||!correctionEnabled()||!Object.hasOwn(OV127_CORRECTION_STATES,b.dataset.correctionState))return;correctionFilter=b.dataset.correctionState;picked.clear();offset=0;setVerifyPage();render();say('')};
 c.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>{if(!busy){state=b.dataset.state;void refresh(true)}});
 q('[data-list]').onclick=e=>{const b=e.target.closest('[data-open],[data-verify-open]');if(!b||busy)return;const focus=b.hasAttribute('data-verify-open'),r=rows[Number(focus?b.dataset.verifyOpen:b.dataset.open)];if(r)void openDetail(r,focus)};
 q('[data-list]').onchange=e=>{
  if(busy||!current())return;
  if(e.target.hasAttribute('data-pick-page')){
   const visible=rows.filter(selectable);
   if(e.target.checked){
    if(new Set([...picked.keys(),...visible.map(r=>String(r.release_id))]).size>selectionLimit()){say('한 번에 최대 '+selectionLimit()+'건씩 선택해주세요.',true);sync();return}
    for(const r of visible)picked.set(String(r.release_id),{...r});
   }else for(const r of visible)picked.delete(String(r.release_id));
  }else if(e.target.hasAttribute('data-batch-pick')){
   const r=rows[Number(e.target.dataset.batchPick)];if(!r||!selectable(r)){sync();return}
   if(e.target.checked){if(picked.size>=selectionLimit()){say('한 번에 최대 '+selectionLimit()+'건씩 선택해주세요.',true);sync();return}picked.set(String(r.release_id),{...r})}
   else picked.delete(String(r.release_id));
  }
  say('');sync();
 };
 q('[data-approve-clear]').onclick=()=>{if(!busy){picked.clear();sync();say('')}};
 q('[data-gallery]').onclick=()=>{
  if(busy||!current()||!approvalMode()||!mayReview||!validScope())return;
  const all=approvalScope();if(!all.length)return;
  ov109ReviewGallery({rows:all,team:teamKey,scopeLabel:scope.p_season+' '+scope.p_wave+'차',full:verifyRows!==null,current,openDetail,refresh:()=>refresh(true)});
 };
 q('[data-approve-open]').onclick=()=>{
  if(busy||!current()||!approvalMode()||!mayReview||!validScope())return;
  const selection=approvalTargets().map(r=>({...r}));if(!selection.length||selection.length>OV107_MAX)return;
  const {d,q:el,close,setBusy}=ov89Dialog(team+' 일괄 컨펌','<p class="ov89-detail"><strong>'+esc(scope.p_season)+' '+esc(scope.p_wave)+'차 · '+selection.length+'개</strong><small>실제 확인을 마친 촬영본만 승인합니다. 메모나 추가 완료 처리 없이 다음 단계에 반영됩니다.</small></p><div class="ov104-preview-scroll"><table class="ov89-table"><thead><tr><th>상품 / 품번</th><th>컬러</th><th>촬영본</th><th>결과</th></tr></thead><tbody data-approval-results></tbody></table></div><p data-msg role="status"></p><div class="ov89-dialog-footer"><button data-cancel>닫기</button><button class="primary" data-confirm>'+selection.length+'개 '+team+' 확인 완료</button></div>');
  d.classList.add('ov104-dialog');
  const alive=()=>current()&&d.isConnected;
  let running=false,finished=false;
  const draw=res=>{el('[data-approval-results]').innerHTML=selection.map((r,i)=>'<tr><td><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc(r.style_code)+'</small></td><td>'+esc(r.color_code||r.color)+'</td><td>'+esc(r.revision)+'차</td><td>'+esc(res?.[i]?.message||'승인 예정')+'</td></tr>').join('')};
  draw();
  el('[data-cancel]').onclick=()=>{if(!running)close()};
  el('[data-confirm]').onclick=async()=>{
   if(running||finished||!alive()||busy)return;running=true;busy=true;setBusy(true);sync();el('[data-confirm]').disabled=true;el('[data-cancel]').disabled=true;
   try{
    const out=await ov107ApproveBatch(selection,{team:teamKey,call:rpc,alive,makeId:()=>crypto.randomUUID(),progress:(i,n)=>{el('[data-msg]').textContent='저장 중 '+i+' / '+n}});
    if(!alive())return;
    finished=true;draw(out);const ok=out.filter(x=>x.ok).length,failed=out.length-ok;
    el('[data-msg]').textContent=ok+'개 확인 완료 · '+failed+'개 재확인 필요'+(failed?' (실패 항목은 새로고침 후 확인)':'');
    picked.clear();
   }catch(e){if(alive())el('[data-msg]').textContent='처리 결과 확인 필요: '+e.message+' · 목록을 다시 확인해주세요.';}finally{if(alive()){running=false;busy=false;setBusy(false);el('[data-cancel]').disabled=false;el('[data-confirm]').disabled=true;await refresh(true)}}
  };
 };
 q('[data-pdf-select-all]').onclick=()=>{
  if(!current()||busy||approvalMode()||!mayReview||!validScope()||!workLatest)return;
  const plan=ov127PDFSelection(correctionScope(),picked,workLatest,teamKey);if(!plan.eligible.length)return;
  if(plan.overLimit){say('PDF는 최대 '+OV99_MAX+'건씩 출력할 수 있습니다. 검색 조건을 좁히거나 현재 페이지 선택을 이용해주세요.',true);return}
  for(const r of plan.eligible){const id=String(r.release_id);if(plan.all)picked.delete(id);else picked.set(id,{...r})}sync();say('');
 };
 q('[data-clear-pick]').onclick=()=>{if(!busy){picked.clear();sync();say('')}};
 q('[data-correction-batch]').onclick=()=>{
  if(!current()||busy||approvalMode()||!mayReview||!workLatest||!validScope())return;
  const candidates=correctionScope();if(!candidates.length)return;
  ov111Open({rows:candidates,work:workLatest,team:teamKey,scopeLabel:scope.p_season+' '+scope.p_wave+'차',full:verifyRows!==null,current,refresh:()=>refresh(true)});
 };
 q('[data-batch-pdf]').onclick=async()=>{
  if(!current()||busy||approvalMode()||!mayReview||!workLatest||!validScope()||!picked.size)return;
  const selection=[...picked.values()].sort((a,b)=>String(a.style_code).localeCompare(String(b.style_code))||String(a.color_code).localeCompare(String(b.color_code)));
  busy=true;sync();say('선택 요청의 최신 상태 확인 중…');
  try{
   const pdf=await ov99BuildBatch(selection,teamKey,current,(message)=>say(message));
   if(current()){ov89Download(pdf,'OV_'+scope.p_season+'_'+scope.p_wave+'차_'+team+'_스튜디오수정요청_'+today()+'.pdf');say(selection.length+'건 PDF 다운로드 준비 완료. 전달 및 작업 상태 변경은 별도로 진행해주세요.')}
  }catch(e){say('PDF 생성 중단: '+e.message,true)}
  finally{if(current()){busy=false;sync()}}
 };
 q('[data-manage]').onclick=()=>void manageReviewers();
 const jump=ov96TakeJump(stage);if(jump){state=jump.bulkReview?'pending':'all';q('[data-season]').value=jump.season;q('[data-wave]').value=String(jump.wave<=4?jump.wave:0);q('[data-search]').value=jump.search;}else{try{const saved=JSON.parse(sessionStorage.getItem('ov89-release-filter:'+user)||'null');q('[data-season]').value=seasons.includes(saved?.season)?saved.season:ov94UpcomingSeason();q('[data-wave]').value=String(saved?.wave>=1&&saved?.wave<=4?saved.wave:1)}catch{q('[data-season]').value=ov94UpcomingSeason();q('[data-wave]').value='1'}}
 await refresh(true);
 if(current()&&!busy&&jump?.releaseId){const source=verifyRows??rows,index=source.findIndex(r=>String(r.release_id)===String(jump.releaseId));if(index>=0){if(verifyRows!==null){offset=Math.floor(index/30)*30;setVerifyPage();render()}void openDetail(source[index],!!jump.verify);}}

}

// V97 — Image-specific design feedback, with immutable review-event attachments.
const OV97_BUCKET='ov97-design-feedback';
const OV131_BUCKET='ov131-marketing-feedback';
const ov131FeedbackBucket=team=>team==='marketing'?OV131_BUCKET:OV97_BUCKET;
async function ov131FeedbackList(release,team,call=rpc){
 if(!['marketing','design'].includes(team))throw Error('검수 팀 확인 필요');
 const records=await call(team==='marketing'?'ov131_feedback_list':'ov97_feedback_list',{p_release:release});
 if(!Array.isArray(records))throw Error('이미지 요청 응답 오류');
 const seen=new Set();return records.map(r=>{const id=String(r.review_id||'');if(!id||seen.has(id)||!Array.isArray(r.items))throw Error('이미지 요청 응답 오류');seen.add(id);return {review_id:id,items:r.items.map(a=>({...a,ov131Team:team}))}});
}
const OV97_MAX=8;
const ov97Clamp=n=>Math.max(0,Math.min(1,n));
const ov97Rect=(a,b)=>{
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);
 return w>=.008&&h>=.008?{x,y,w,h}:null;
};
const ov97RectStyle=r=>r&&['x','y','w','h'].every(k=>Number.isFinite(r[k]))?
 'left:'+ov97Clamp(r.x)*100+'%;top:'+ov97Clamp(r.y)*100+'%;width:'+Math.min(ov97Clamp(r.w),1-ov97Clamp(r.x))*100+'%;height:'+Math.min(ov97Clamp(r.h),1-ov97Clamp(r.y))*100+'%;':'';
function ov97FitImage(img,maxHeight){if(img.naturalHeight&&img.naturalWidth)img.parentElement.style.width=Math.min(img.naturalWidth,img.naturalWidth/img.naturalHeight*maxHeight)+'px'}
const ov97Bucket=item=>item.kind==='capture'?ov131FeedbackBucket(item.ov131Team):OV91_BUCKET;
function ov97FeedbackNotes(notes,items){
 return [notes.trim(),...items.map((item,i)=>'['+(i+1)+'] '+item.label+' — '+item.note.trim())].filter(Boolean).join('\n\n');
}
function ov97GeneralNote(notes,items){
 const value=String(notes||'');if(!items.length)return value;
 const suffix=ov97FeedbackNotes('',items);
 return value===suffix?'':value.endsWith('\n\n'+suffix)?value.slice(0,-suffix.length-2):value;
}
async function ov97Compress(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>20*1024*1024)throw Error('JPG, PNG, WEBP 이미지(20MB 이하)만 첨부할 수 있습니다.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight)throw Error('이미지를 읽을 수 없습니다.');
  const ratio=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.89));
  if(blob?.size>2097152)blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.7));
  if(!blob||blob.size>2097152)throw Error('캡처 이미지를 압축할 수 없습니다.');
  return blob;
 }finally{URL.revokeObjectURL(url)}
}
function ov97FeedbackEditor(host,{alive,report,changed}){
 let items=[],busy=false,locked=false,seq=0;
 const q=s=>host.querySelector(s);
 host.innerHTML='<section class="ov97-editor"><div class="ov97-editor-head"><div><h3>이미지별 추가 수정 요청 <span data-ov97-count>0 / 8</span></h3><p>촬영 사진의 <strong>수정 표시</strong> 버튼을 누르거나 캡처를 붙여넣고, 수정할 위치를 드래그하세요.</p></div><button type="button" data-ov97-add>+ 캡처 첨부</button><input hidden type="file" accept="image/jpeg,image/png,image/webp" multiple data-ov97-files></div><div class="ov97-drop" tabindex="0" data-ov97-drop>Ctrl + V로 캡처 붙여넣기 또는 여기로 이미지 드래그</div><p data-ov97-msg role="status"></p><div class="ov97-cards" data-ov97-cards></div></section>';
 const finish=()=>{changed?.();};
 function message(t,bad=false){if(alive()&&host.isConnected){q('[data-ov97-msg]').textContent=t;q('[data-ov97-msg]').classList.toggle('ov89-error',bad)}}
 function release(item){if(item.kind==='capture'&&item.url)URL.revokeObjectURL(item.url)}
 function render(){
  if(!alive()||!host.isConnected)return;
  q('[data-ov97-count]').textContent=items.length+' / '+OV97_MAX;
  q('[data-ov97-cards]').innerHTML=items.map((item,i)=>'<article class="ov97-card"><div class="ov97-card-head"><strong>요청 '+(i+1)+' · '+esc(item.label)+'</strong><button type="button" data-remove="'+i+'">삭제</button></div><div class="ov97-preview"><div class="ov97-mark-area" data-area="'+i+'"><img alt="'+esc(item.label)+'" draggable="false"><span class="ov97-mark" '+(!item.rect?'hidden':'')+' style="'+ov97RectStyle(item.rect)+'"></span></div></div><div class="ov97-card-tools"><small>이미지 위에 드래그하여 수정 부위 표시</small><button type="button" data-clear="'+i+'">표시 지우기</button></div><label>수정 요청 사항<textarea data-feedback-note="'+i+'" rows="3" maxlength="1000" placeholder="예: 로고 기울기 수정, 원단 컬러 톤 일치">'+esc(item.note)+'</textarea></label></article>').join('');
  items.forEach((item,i)=>{
   const area=q('[data-area="'+i+'"]'),img=area.querySelector('img'),mark=area.querySelector('.ov97-mark');
   img.onload=()=>ov97FitImage(img,440);if(item.url)img.src=item.url;
   if(!item.url&&item.kind==='source')void (async()=>{
    try{const {data,error}=await db.storage.from(OV91_BUCKET).createSignedUrl(item.path,600);if(error||!data?.signedUrl)throw Error('조회 실패');if(!alive()||!area.isConnected)return;item.url=data.signedUrl;img.src=item.url;}
    catch{if(area.isConnected)message('원본 이미지 조회 실패. 새로 첨부하거나 다시 선택해주세요.',true)}
   })();
   let start=null,old=null;
   const point=e=>{const r=img.getBoundingClientRect();return {x:ov97Clamp((e.clientX-r.left)/r.width),y:ov97Clamp((e.clientY-r.top)/r.height)}};
   const display=r=>{mark.hidden=!r;mark.style.cssText=ov97RectStyle(r)};
   area.onpointerdown=e=>{if(locked||busy||!img.complete||!img.naturalWidth||e.button!==0)return;e.preventDefault();start=point(e);old=item.rect;area.setPointerCapture(e.pointerId);display(null)};
   area.onpointermove=e=>{if(start)display(ov97Rect(start,point(e)))};
   area.onpointerup=e=>{if(!start)return;const r=ov97Rect(start,point(e));start=null;item.rect=r||old;display(item.rect);finish()};
   area.onpointercancel=()=>{start=null;display(item.rect)};
   q('[data-feedback-note="'+i+'"]').oninput=e=>{item.note=e.target.value;finish()};
   q('[data-clear="'+i+'"]').onclick=()=>{item.rect=null;display(null);finish()};
   q('[data-remove="'+i+'"]').onclick=()=>{if(locked||busy)return;release(item);items.splice(i,1);render();finish()};
  });
  setLocked(locked);
 }
 function setLocked(v){
  locked=v;host.querySelectorAll('button,input,textarea').forEach(el=>el.disabled=v||busy);
  host.classList.toggle('ov97-locked',v||busy);q('[data-ov97-add]').disabled=v||busy||items.length>=OV97_MAX;
 }
 async function addFiles(files){
  if(locked||busy||!files.length||!alive())return;
  if(items.length+files.length>OV97_MAX){message('한 번에 최대 8개까지 요청할 수 있습니다.',true);return}
  busy=true;const n=++seq;setLocked(locked);message('캡처 준비 중…');const staged=[];
  try{
   for(const file of files){
    const blob=await ov97Compress(file);
    if(!alive()||n!==seq)throw Error('첨부 취소');
    staged.push({kind:'capture',label:'첨부 캡처',blob,url:URL.createObjectURL(blob),note:'',rect:null,token:crypto.randomUUID()});
   }
   items.push(...staged);message('');render();finish();
  }catch(e){staged.forEach(release);message(e.message,true)}
  finally{busy=false;if(alive()&&host.isConnected)setLocked(locked);finish()}
 }
 function addSource(image,label){
  if(locked||busy||!alive())return;
  if(items.length>=OV97_MAX){message('한 번에 최대 8개까지 요청할 수 있습니다.',true);return}
  items.push({kind:'source',path:image.path,label,note:'',rect:null,url:''});render();finish();
  const card=q('[data-area="'+(items.length-1)+'"]')?.closest('article');card?.scrollIntoView({block:'nearest',behavior:'smooth'});card?.querySelector('textarea')?.focus({preventScroll:true});
 }
 function paste(e){
  if(locked||busy||!alive())return;
  const files=Array.from(e.clipboardData?.items||[]).filter(x=>x.kind==='file'&&x.type.startsWith('image/')).map(x=>x.getAsFile()).filter(Boolean);
  if(files.length){e.preventDefault();void addFiles(files)}
 }
 const drop=q('[data-ov97-drop]');
 drop.ondragover=e=>{e.preventDefault();if(!locked)drop.classList.add('drag')};
 drop.ondragleave=()=>drop.classList.remove('drag');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');void addFiles(Array.from(e.dataTransfer?.files||[]))};
 q('[data-ov97-add]').onclick=()=>q('[data-ov97-files]').click();
 q('[data-ov97-files]').onchange=e=>{const f=Array.from(e.target.files);e.target.value='';void addFiles(f)};
 render();
 return {items:()=>items,addSource,paste,lock:setLocked,busy:()=>busy,dispose:()=>{seq++;items.forEach(release);items=[];host.replaceChildren()}};
}
function ov97HistoryHTML(map,id){
 const items=map.get(String(id))||[];
 if(!items.length)return '';
 return '<div class="ov97-history-items">'+items.map((item,i)=>'<figure><div class="ov97-history-img"><div class="ov97-mark-area" data-ov97-himg="'+esc(id)+'|'+i+'"><img alt="'+esc(item.label)+'" loading="lazy"><span class="ov97-mark" '+(!item.rect?'hidden':'')+' style="'+ov97RectStyle(item.rect)+'"></span><small>이미지 불러오는 중…</small></div></div><figcaption><strong>'+(i+1)+'. '+esc(item.label)+'</strong><p>'+esc(item.note)+'</p></figcaption></figure>').join('')+'</div><button type="button" data-ov97-pdf="'+esc(id)+'">수정 요청서 PDF 다운로드</button>';
}
async function ov97HistoryImages(root,map,alive){
 await Promise.all([...root.querySelectorAll('[data-ov97-himg]')].map(async area=>{
  const [id,index]=area.dataset.ov97Himg.split('|'),item=map.get(id)?.[Number(index)];if(!item)return;
  const img=area.querySelector('img'),msg=area.querySelector('small');
  try{
   const {data,error}=await db.storage.from(ov97Bucket(item)).createSignedUrl(item.path,600);
   if(error||!data?.signedUrl)throw Error('이미지 조회 실패');
   if(!alive()||!area.isConnected)return;
   img.onload=()=>{ov97FitImage(img,250);msg.hidden=true};img.onerror=()=>{msg.textContent='이미지 조회 실패'};img.src=data.signedUrl;
  }catch{if(area.isConnected)msg.textContent='이미지 조회 실패'}
 }));
}
async function ov97BuildFeedbackPDF(product,event,items,alive,team='design'){
 const pages=[];await document.fonts?.ready;
 for(const [index,item] of items.entries()){
  if(!alive())throw Error('작업이 취소되었습니다.');
  const img=await ov89Image(ov97Bucket(item),item.path);
  try{
   const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1131;
   const ctx=canvas.getContext('2d',{alpha:false}),font=(size,weight=400)=>ctx.font=weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
   const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
   const line=(s,x,y,color='#162239')=>{ctx.fillStyle=color;ctx.fillText(s,x,y)};
   font(31,700);const title=ov89Wrap(ctx,product.name||product.style_code,1480).slice(0,3);
   const top=164+title.length*39;
   font(26);const general=index===0?ov97GeneralNote(event.notes,items):'';const notes=ov89Wrap(ctx,[item.note,general?'공통 메모: '+general:''].filter(Boolean).join('\n\n'),645),limit=Math.floor((1050-top-80)/35);
   for(let offset=0;offset<notes.length;offset+=limit){
    fill('#fff',0,0,1600,1131);fill('#2455cf',0,0,1600,78);font(30,700);line('Outdoor Voices  |  '+ov98Team(team)+' 수정 요청서',55,49,'#fff');
    font(31,700);title.forEach((t,i)=>line(t,55,125+i*39));font(22);
    line([product.style_code,product.color_code,product.color,product.season+' '+product.wave+'차 발매',event.revision+'차 촬영본'].filter(Boolean).join('  ·  '),55,top-23);
    fill('#e1e7ef',55,top,1490,2);font(24,700);line((index+1)+'. '+item.label,55,top+42);line('수정 요청 사항',860,top+42);
    const iw=img.width||img.naturalWidth,ih=img.height||img.naturalHeight,ratio=Math.min(750/iw,(1020-top-70)/ih),w=iw*ratio,h=ih*ratio,x=55+(750-w)/2,y=top+65;
    ctx.drawImage(img,x,y,w,h);
    if(item.rect){const r=item.rect;ctx.strokeStyle='#e11d20';ctx.lineWidth=5;ctx.strokeRect(x+r.x*w,y+r.y*h,r.w*w,r.h*h)}
    font(26);notes.slice(offset,offset+limit).forEach((t,i)=>line(t,860,top+85+i*35));
    fill('#e1e7ef',55,1068,1490,2);font(18);line('작성: '+(event.reviewer_name||'')+'  ·  '+ov91Date(event.created_at),55,1100,'#52647a');line('요청 '+(index+1)+' / '+items.length,1390,1100,'#52647a');
    const jpeg=canvas.toDataURL('image/jpeg',.88).split(',')[1];pages.push({width:1600,height:1131,bytes:Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0))});
    if(pages.length>50)throw Error('요청서가 너무 깁니다.');
   }
  }finally{img.close?.()}
 }
 return new Blob([ov89PDFBytes(pages)],{type:'application/pdf'});
}

// V98 — correction workflow is an append-only log keyed to the exact review event.
const OV98_STATUS={studio:'스튜디오 촬영본 보정 요청',received:'촬영 수정본 수령',internal:'촬영본 내부 보정 중',internal_done:'촬영본 내부 보정 완료'};
const OV98_ACTIONS={
 none:[['studio','스튜디오 수정 요청 기록'],['internal','내부 수정으로 전환']],
 studio:[['received','수정본 수령 기록'],['studio','스튜디오 추가 요청 기록'],['internal','내부 수정으로 전환']],
 received:[['studio','스튜디오 추가 요청 기록'],['internal','내부 수정으로 전환']],
 internal:[['internal_done','내부 수정 완료'],['internal','내부 진행 내용 업데이트'],['studio','스튜디오 재요청']],
 internal_done:[['internal','내부 수정 재개'],['studio','스튜디오 재요청']]
};
const ov98Team=key=>key==='design'?'디자인':'마케팅';
const ov98Tag=event=>event?'<span class="ov98-tag ov98-'+esc(event.status)+'">'+esc(OV98_STATUS[event.status]||'확인 필요')+'</span>':'';
function ov98LatestForReview(rows,id){
 return rows.filter(r=>String(r.review_id)===String(id)).sort((a,b)=>Number(b.event_no)-Number(a.event_no))[0]||null;
}
function ov98MatchesRow(event,row){
 if(!event||row?.state!=='changes'||Number(event.revision)!==Number(row.revision))return false;
 // V92/V93 worklists include reviewed_at; compare the precise current review timestamp.
 const a=Date.parse(event.review_created_at),b=Date.parse(row.reviewed_at);
 return Number.isFinite(a)&&Number.isFinite(b)&&a===b;
}
async function ov98ReadLatest(ids,current){
 const groups=new Map();
 for(let start=0;start<ids.length;start+=200){
  if(!current())return null;
  const batch=ids.slice(start,start+200),rows=await rpc('ov98_correction_list',{p_release_ids:batch,p_history:false});
  if(!Array.isArray(rows))throw Error('보정 작업 현황 응답 오류');
  if(!current())return null;
  for(const row of rows){
   const key=String(row.release_id);
   if(!groups.has(key))groups.set(key,{});
   groups.get(key)[row.team]=row;
  }
 }
 return groups;
}
function ov98ReleaseWork(row,progress,work){
 const group=work?.get(String(row.id));
 if(!group||!progress)return {current:null,previous:null};
 const candidates=[group.marketing,group.design].filter(Boolean).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
 const m=progress.marketing.get(String(row.id)),d=progress.design.get(String(row.id));
 const current=m?.state==='changes'&&ov98MatchesRow(group.marketing,m)?group.marketing:m?.state==='approved'&&ov98MatchesRow(group.design,d)?group.design:null;
 return {current,previous:current?null:candidates[0]||null};
}
function ov98InternalState(row,stage,work){
 if(work?.current?.status==='internal')return 'working';
 if(work?.current?.status==='internal_done')return 'done';
 if(work?.current)return 'none';
 if(work?.previous&&['internal','internal_done'].includes(work.previous.status))return stage.key==='final'&&work.previous.status==='internal_done'?'done':'check';
 return ov96Internal(row,stage);
}
function ov98EventHistory(rows,currentId){
 if(!rows.length)return '<p class="ov92-help">등록된 보정 작업 이력이 없습니다.</p>';
 const seen=new Set();
 return '<div class="ov98-history">'+rows.map(r=>'<article><div class="ov98-history-top">'+ov98Tag(r)+'<strong>'+esc(ov98Team(r.team))+' · '+esc(r.revision)+'차 촬영본</strong><small>'+esc(String(r.review_id)===String(currentId)?'현재 요청':'이전 요청')+' · '+esc(r.actor_name)+' · '+esc(ov91Date(r.created_at))+'</small></div><p>'+esc(r.note)+'</p>'+((r.assignee||r.due_date)?'<small>담당 '+esc(r.assignee||'미지정')+(r.due_date?' · 목표일 '+esc(r.due_date):'')+'</small>':'')+(!seen.has(r.review_id)&&r.request_note?(seen.add(r.review_id),'<details><summary>원본 수정 요청 확인</summary><p>'+esc(r.request_note)+'</p></details>'):'')+'</article>').join('')+'</div>';
}
function ov98WorkflowPanel(host,{product,currentReview,team,snapshot,rows,ready,feedback,alive,onSave,onJump,canManage}){
 const currentEvent=currentReview?.state==='changes'?currentReview.event:null;
 const currentId=currentEvent?.id||null;
 const active=ov98LatestForReview(rows,currentId);
 const workRows=rows;
 const previous=workRows.find(r=>String(r.review_id)!==String(currentId));
 const canAct=ready&&canManage&&!!currentId;
 const actions=OV98_ACTIONS[active?.status||'none']||[];
 const hasFeedback=currentId&&feedback.get(String(currentId))?.length;
 host.innerHTML='<section class="ov98-panel"><div class="ov98-head"><div><h3>보정 작업 관리</h3><p>스튜디오 촬영본 보정 요청과 마케팅 내부 보정 진행을 기록합니다. 웹디 상세페이지 제작과는 별개입니다.</p></div>'+(active?ov98Tag(active):currentId?'<span class="ov98-tag ov98-unassigned">작업 미등록</span>':'')+'</div>'+
 (!ready?'<p class="ov89-error">보정 이력 조회 실패. V98 SQL 적용 및 새로고침을 확인해주세요.</p>':
  currentId?'<div class="ov98-request"><strong>현재 '+esc(ov98Team(team))+' 수정 요청 · '+esc(currentReview.latest.revision)+'차</strong><p>'+esc(ov97GeneralNote(currentEvent.notes,feedback.get(String(currentId))||[])||(hasFeedback?'이미지별 요청 확인':'요청 메모 없음'))+'</p>'+
    (hasFeedback?'<details><summary>이미지별 수정 요청 '+feedback.get(String(currentId)).length+'건 보기</summary>'+ov97HistoryHTML(feedback,currentId)+'</details>':'')+
    (active?'<div class="ov98-meta"><span>담당: '+esc(active.assignee||'미지정')+'</span><span>목표일: '+esc(active.due_date||'미정')+'</span><span>최근: '+esc(ov91Date(active.created_at))+'</span></div>':'')+'</div>'+
    (active?.status==='internal_done'?'<p class="ov98-callout">내부 수정 작업이 완료되었습니다. 실제 수정본은 촬영 결과 관리에 새 버전으로 등록하고, 마케팅·디자인 검수를 다시 진행하세요.</p><button type="button" data-ov98-jump>촬영 결과 관리 열기 ↗</button>':active?.status==='received'?'<p class="ov98-callout">수령한 이미지를 새 촬영본으로 등록하거나, 미반영 사항을 확인하여 내부 수정으로 전환하세요.</p><button type="button" data-ov98-jump>촬영 결과 관리 열기 ↗</button>':'')+
    (canAct?'<div class="ov98-form"><div class="ov98-controls"><label>다음 작업<select data-ov98-action><option value="">선택</option>'+actions.map(([v,label])=>'<option value="'+v+'">'+esc(label)+'</option>').join('')+'</select></label><label>담당자 이름<input data-ov98-assignee maxlength="100" value="'+esc(active?.assignee||'')+'" placeholder="내부 수정 시 필수"></label><label>목표일<input data-ov98-due type="date" value="'+esc(active?.due_date||'')+'"></label></div><label class="ov89-field">작업 메모 / 전환 사유<textarea data-ov98-note maxlength="2000" rows="3" placeholder="예: 스튜디오 2회 요청에도 컬러 미반영. 내부에서 톤 조정 진행"></textarea></label><div class="ov98-actions"><small>스튜디오 요청은 전달 사실을 기록하며, 자동 발송하지 않습니다.</small><div><button type="button" data-ov98-clear>작성 취소</button> <button class="primary" type="button" data-ov98-save>작업 기록 저장</button></div></div><p data-ov98-msg role="status"></p></div>':'<p class="ov92-help">마케팅·디자인 지정 담당자 또는 최고 관리자만 작업 상태를 변경할 수 있습니다.</p>'):
    '<p class="ov92-help">'+(previous?'현재 이 검수 단계의 추가 수정 요청은 없습니다. 이전 작업 이력과 다른 팀의 보정 기록은 아래에서 확인할 수 있습니다.':'현재 추가 수정 요청이 없습니다. 검수에서 추가 보정 요청을 먼저 저장해주세요.')+'</p>')+
 (ready&&workRows.length?'<details class="ov98-event-details"><summary>보정 작업 이력 '+workRows.length+'건'+(rows.length>=300?' (최근 기록)':'')+'</summary>'+ov98EventHistory(workRows,currentId)+'</details>':'')+'</section>';
 const q=s=>host.querySelector(s);
 if(!ready)return;
 if(hasFeedback)void ov97HistoryImages(host,feedback,alive);
 q('[data-ov98-jump]')?.addEventListener('click',()=>onJump());
 q('[data-ov98-clear]')?.addEventListener('click',()=>{
  q('[data-ov98-action]').value='';q('[data-ov98-note]').value='';q('[data-ov98-assignee]').value=active?.assignee||'';q('[data-ov98-due]').value=active?.due_date||'';q('[data-ov98-msg]').textContent='';
 });
 const save=q('[data-ov98-save]');
 if(save)save.onclick=()=>{
  const status=q('[data-ov98-action]').value,note=q('[data-ov98-note]').value.trim(),assignee=q('[data-ov98-assignee]').value.trim(),due=q('[data-ov98-due]').value||null;
  const msg=q('[data-ov98-msg]');
  if(!actions.some(([v])=>v===status)){msg.textContent='다음 작업을 선택해주세요.';return}
  if(!note){msg.textContent='작업 메모 또는 전환 사유를 입력해주세요.';return}
  if(['internal','internal_done'].includes(status)&&!assignee){msg.textContent='내부 수정 담당자를 입력해주세요.';return}
  onSave({p_release:product.release_id,p_review:currentId,p_team:team,p_previous:active?.id||null,p_status:status,p_note:note,p_assignee:assignee,p_due:due},msg);
 };
}

// V99 — selected current studio correction requests, combined into a single A4 PDF.
const OV99_MAX=30;
function ov99SameRow(a,b){
 return String(a.release_id)===String(b.release_id)&&a.state===b.state&&Number(a.revision)===Number(b.revision)&&a.reviewed_at===b.reviewed_at&&a.season===b.season&&Number(a.wave)===Number(b.wave);
}
function ov99Eligible(row,work,team){
 if(!work||row.state!=='changes'||!row.reviewed_at)return false;
 const event=work.get(String(row.release_id))?.[team];
 return !ov98MatchesRow(event,row)||event.status==='studio';
}
async function ov99CurrentRequest(row,team,work,alive){
 const info=await rpc('ov93_detail',{p_release:row.release_id});
 if(!alive())throw Error('작업이 취소되었습니다.');
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews))throw Error('검수 이력을 조회할 수 없습니다.');
 if(team==='design'?info.can_review!==true:info.can_marketing!==true)throw Error('컨펌 권한을 다시 확인해주세요.');
 const now=team==='design'?ov93CurrentReview(info.results,info.reviews,info.marketing_current):ov92CurrentReview(info.results,info.marketing_reviews);
 const event=now.event,latest=now.latest;
 const label=row.style_code+' '+row.color_code;
 if(now.state!=='changes'||!event||!latest||Number(latest.revision)!==Number(row.revision)||event.created_at!==row.reviewed_at||(row.review_id&&String(event.id)!==String(row.review_id))||(row.result_id&&String(latest.id)!==String(row.result_id)))throw Error(label+' · 요청이 변경되었습니다. 목록을 새로고침해주세요.');
 const job=work.get(String(row.release_id))?.[team];
 // The current review ID is authoritative; do not export received/internal work.
 const active=job&&String(job.review_id)===String(event.id)?job:null;
 if(active&&active.status!=='studio')throw Error(label+' · 현재 스튜디오 전달 대상이 아닙니다. 목록을 새로고침해주세요.');
 return {event,latest,job:active};
}
async function ov99BuildBatch(selection,defaultTeam,alive,progress){
 const teamOf=row=>defaultTeam||row.ov130Team;
 if(selection.some(row=>!['marketing','design'].includes(teamOf(row)))||new Set(selection.map(row=>teamOf(row)+':'+String(row.release_id))).size!==selection.length)throw Error('요청 팀 또는 중복 선택을 확인해주세요.');
 if(!selection.length||selection.length>OV99_MAX)throw Error('선택 개수를 확인해주세요.');
 const season=selection[0].season,wave=Number(selection[0].wave);
 if(!season||!Number.isInteger(wave)||wave<1||wave>4||selection.some(r=>r.season!==season||Number(r.wave)!==wave))throw Error('동일 시즌, 동일 발매 차수만 출력할 수 있습니다.');
 const checkAlive=()=>{if(!alive())throw Error('작업이 취소되었습니다.')};
 const ids=[...new Set(selection.map(r=>r.release_id))],initial=await ov98ReadLatest(ids,alive);
 checkAlive();if(!initial)throw Error('작업 상태를 조회할 수 없습니다.');
 const pages=[],snapshots=[];let bytes=0;
 await document.fonts?.ready;
 const addPage=canvas=>{
  const data=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.88).split(',')[1]),c=>c.charCodeAt(0));
  bytes+=data.length;
  if(pages.length>=100||bytes>70*1024*1024)throw Error('PDF 용량 또는 페이지 제한을 초과했습니다. 선택 상품을 줄여주세요.');
  pages.push({width:1600,height:1131,bytes:data});
 };
 for(const [i,row] of selection.entries()){
  const team=teamOf(row);
  checkAlive();progress('수정 요청서 생성 중… '+(i+1)+' / '+selection.length);
  const cur=await ov99CurrentRequest(row,team,initial,alive);
  snapshots.push({id:String(cur.event.id),job:String(cur.job?.id||'')});
  const records=await ov131FeedbackList(row.release_id,team);
  checkAlive();
  const annotations=records.find(r=>r.review_id===String(cur.event.id))?.items||[];
  const general=ov97GeneralNote(cur.event.notes,annotations);
  // With no image-specific instructions, include up to two current shooting photos as references.
  const assets=annotations.length?annotations.map((a,j)=>({bucket:ov97Bucket(a),path:a.path,label:(j+1)+'. '+a.label,note:a.note,rect:a.rect})):ov91OrderImages(cur.latest.images).slice(0,2).map(a=>({bucket:OV91_BUCKET,path:a.path,label:'참고 촬영본 · '+(OV91_VIEWS[a.view]||'기타'),note:'',rect:null}));
  if(!assets.length)assets.push({label:'첨부 이미지 없음',note:'',rect:null});
  for(const [j,asset] of assets.entries()){
   checkAlive();
   const img=asset.path?await ov89Image(asset.bucket,asset.path):null;
   try{
    checkAlive();
    const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1131;
    const ctx=canvas.getContext('2d',{alpha:false}),font=(size,weight=400)=>ctx.font=weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
    const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    const line=(t,x,y,color='#172438')=>{ctx.fillStyle=color;ctx.fillText(t,x,y)};
    font(32,700);const title=ov89Wrap(ctx,row.name||row.style_code,1490);
    font(21);const meta=ov89Wrap(ctx,[row.style_code,row.color_code,row.color,season+' '+wave+'차 발매',cur.latest.revision+'차 촬영본'].filter(Boolean).join('  ·  '),1490);
    font(23,700);const label=ov89Wrap(ctx,asset.label,730);
    const top=120+title.length*41+meta.length*29,body=top+22+Math.max(1,label.length)*30+22;
    font(25);const note=[asset.note,j===0&&general?(annotations.length?'공통 요청: ':'')+general:'',j>0&&!annotations.length?'동일 상품의 추가 참고 이미지입니다. 요청 내용은 앞 페이지를 확인해주세요.':''].filter(Boolean).join('\n\n');
    const notes=ov89Wrap(ctx,note||'이미지별 요청은 다른 페이지를 확인해주세요.',650);
    const perPage=Math.floor((1038-body)/35);
    if(perPage<4||body>780)throw Error('상품명 또는 이미지 제목이 너무 깁니다.');
    for(let k=0;k<notes.length;k+=perPage){
     fill('#fff',0,0,1600,1131);fill('#2455cf',0,0,1600,78);font(29,700);line('Outdoor Voices  |  '+ov98Team(team)+' 스튜디오 수정 요청서',55,49,'#fff');
     font(22,700);line('상품 '+(i+1)+' / '+selection.length,1380,49,'#fff');
     font(32,700);title.forEach((x,n)=>line(x,55,120+n*41));
     font(21);meta.forEach((x,n)=>line(x,55,120+title.length*41+n*29));
     fill('#dce3ee',55,top,1490,2);
     font(23,700);label.forEach((x,n)=>line(x,55,top+33+n*30));line('수정 요청 사항'+(k?' (계속)':''),860,top+33);
     if(img){
      const iw=img.width||img.naturalWidth,ih=img.height||img.naturalHeight,ratio=Math.min(750/iw,(1038-body)/ih),w=iw*ratio,h=ih*ratio,x=55+(750-w)/2,y=body;
      ctx.drawImage(img,x,y,w,h);
      if(asset.rect){const r=asset.rect;ctx.strokeStyle='#e11d20';ctx.lineWidth=5;ctx.strokeRect(x+r.x*w,y+r.y*h,r.w*w,r.h*h)}
     }else{fill('#f1f3f6',55,body,750,Math.min(340,1038-body));font(24);line('첨부 이미지 없음',320,body+100,'#66758a')}
     font(25);notes.slice(k,k+perPage).forEach((x,n)=>line(x,860,body+25+n*35));
     fill('#dce3ee',55,1068,1490,2);font(18);line('요청 등록일: '+ov91Date(cur.event.created_at)+'  ·  '+(j+1)+' / '+assets.length+' 이미지',55,1100,'#52647a');
     line('PAGE '+(pages.length+1),1420,1100,'#52647a');
     addPage(canvas);
    }
   }finally{img?.close?.()}
  }
 }
 // Recheck work and review IDs at the end, so changes made while rendering abort the export.
 checkAlive();progress('최신 요청 및 보정 상태 다시 확인 중…');
 const finalWork=await ov98ReadLatest(ids,alive);checkAlive();
 if(!finalWork)throw Error('작업 상태를 확인할 수 없습니다.');
 for(const [i,row] of selection.entries()){
  const final=await ov99CurrentRequest(row,teamOf(row),finalWork,alive);
  if(String(final.event.id)!==snapshots[i].id||String(final.job?.id||'')!==snapshots[i].job)throw Error(row.style_code+' '+row.color_code+' · 생성 중 요청이 변경되었습니다. 새로고침 후 다시 시도해주세요.');
 }
 // Check route once more after the final detail reads; a later internal handoff must not slip through.
 const lastWork=await ov98ReadLatest(ids,alive);checkAlive();
 if(!lastWork)throw Error('작업 상태를 확인할 수 없습니다.');
 for(const [i,row] of selection.entries()){
  const event=lastWork.get(String(row.release_id))?.[teamOf(row)];
  const active=event&&String(event.review_id)===snapshots[i].id?event:null;
  if(String(active?.id||'')!==snapshots[i].job||(active&&active.status!=='studio'))throw Error(row.style_code+' '+row.color_code+' · 보정 작업 상태가 변경되었습니다. 새로고침 후 다시 시도해주세요.');
 }
 return new Blob([ov89PDFBytes(pages)],{type:'application/pdf'});
}

// V100 — verification is tied to the original review ID and the exact newer result ID.
const OV100_STATES={pending:'확인 대기',applied:'반영 완료',partial:'부분 반영',not_applied:'미반영'};
function ov100Requests(snapshot,team){
 const results=snapshot.results||[],latest=[...results].sort((a,b)=>b.revision-a.revision)[0];
 if(!latest)return [];
 return (team==='design'?snapshot.reviews:snapshot.marketing_reviews).filter(r=>r.decision==='changes').map(r=>({review:r,source:results.find(s=>String(s.id)===String(r.result_id))})).filter(x=>x.source&&Number(x.source.revision)<Number(latest.revision)).sort((a,b)=>Number(b.source.revision)-Number(a.source.revision)||Number(b.review.event_no)-Number(a.review.event_no)||Date.parse(b.review.created_at||0)-Date.parse(a.review.created_at||0)||String(b.review.id).localeCompare(String(a.review.id)));
}
function ov100Cards(request,target,feedback,team,record){
 const annotations=feedback.get(String(request.review.id))||[],general=ov97GeneralNote(request.review.notes,annotations);
 const sources=ov91OrderImages(request.source.images),after=ov91OrderImages(target.images);
 const base=[...(general||!annotations.length?[{index:0,label:'공통 수정 요청',note:general||'요청 메모 없음',original:null}]:[]),...annotations.map((a,i)=>({index:i+1,label:a.label,note:a.note,original:a}))];
 return base.map(x=>{
  const old=record?.items?.find(i=>Number(i.index)===x.index);
  const before=x.original?.path||sources[0]?.path||'';
  const sourcePhoto=(x.original?.kind==='source'?sources.find(a=>a.path===before):!x.original?sources[0]:null);
  const same=sourcePhoto?after.filter(a=>a.view===sourcePhoto.view):[];
  const suggested=same.length===1?same[0].path:'';
  return {...x,state:{index:x.index,status:old?.status||'pending',note:String(old?.note||''),before_path:old?.before_path??before,after_path:old?.after_path??suggested}};
 });
}
function ov100Panel(host,{product,snapshot,team,feedback,ready,records,choice,alive,onChoice,onSave}){
 const requests=ov100Requests(snapshot,team),results=[...snapshot.results].sort((a,b)=>b.revision-a.revision),latest=results[0];
 let locked=false,request=requests.find(x=>String(x.review.id)===choice?.review)||requests[0],target=null,cards=[],record=null,baseline='',drawSeq=0,imageSeq=0;
 const serialize=()=>JSON.stringify(cards.map(c=>c.state)),dirty=()=>baseline!==serialize();
 if(!ready){host.innerHTML='<section class="ov100-panel"><h3>보정 반영 확인</h3><p class="ov89-error">반영 확인 이력을 불러오지 못했습니다. V100 SQL과 새로고침을 확인해주세요.</p></section>';return {dirty:()=>false,lock:()=>{}}}
 if(!request){host.innerHTML='<section class="ov100-panel"><h3>보정 반영 확인</h3><p class="ov92-help">이전 수정 요청 이후의 새 촬영본을 등록하면 요청별 전후 비교 및 반영 체크를 진행할 수 있습니다.</p></section>';return {dirty:()=>false,lock:()=>{}}}
 const q=s=>host.querySelector(s);
 const targets=()=>results.filter(x=>Number(x.revision)>Number(request.source.revision));
 const editable=()=>String(target?.id)===String(latest?.id)&&(team==='design'?snapshot.can_review===true&&snapshot.marketing_current?.decision==='approved'&&snapshot.marketing_current?.result_id===latest.id:snapshot.can_marketing===true);
 const imageOptions=(images,value)=>'<option value="">이미지 선택</option>'+ov91OrderImages(images).map((im,i)=>'<option value="'+esc(im.path)+'" '+(im.path===value?'selected':'')+'>'+esc((OV91_VIEWS[im.view]||'기타')+' '+(i+1))+'</option>').join('');
 function chooseTarget(preferred){
  target=targets().find(x=>String(x.id)===preferred)||targets()[0];
  record=records.find(r=>String(r.review_id)===String(request.review.id)&&String(r.target_result_id)===String(target.id))||null;
  cards=ov100Cards(request,target,feedback,team,record);
  baseline=serialize();
 }
 chooseTarget(choice?.target);
 function updateSummary(){
  if(!alive())return;
  const count=k=>cards.filter(c=>c.state.status===k).length;
  q('[data-ov100-summary]').innerHTML=Object.entries(OV100_STATES).map(([k,name])=>'<span class="ov100-status '+k+'">'+esc(name)+' '+count(k)+'</span>').join('');
  const save=q('[data-ov100-save]');if(save)save.disabled=locked||!editable()||!dirty();
 }
 function lock(v){
  locked=v;if(!alive())return;
  host.querySelectorAll('[data-ov100-edit]').forEach(x=>x.disabled=locked||!editable());
  host.querySelectorAll('[data-ov100-request],[data-ov100-target]').forEach(x=>x.disabled=locked);
  updateSummary();
 }
 async function loadImage(node,path,bucket,rect,seq){
  const image=node.querySelector('img'),mark=node.querySelector('.ov97-mark'),area=node.querySelector('.ov97-mark-area'),notice=node.querySelector('[data-ov100-notice]'),anchor=node.querySelector('a');
  const id=String(++imageSeq);node.dataset.load=id;
  image.removeAttribute('src');image.hidden=true;area.style.width='';mark.hidden=true;anchor.removeAttribute('href');
  notice.hidden=false;notice.textContent=path?'이미지 불러오는 중…':'이미지를 선택해주세요.';
  if(!path)return;
  const valid=()=>alive()&&drawSeq===seq&&node.isConnected&&node.dataset.load===id;
  try{
   const {data,error}=await db.storage.from(bucket).createSignedUrl(path,600);
   if(error||!data?.signedUrl)throw Error('이미지 조회 실패');
   if(!valid())return;
   image.onload=()=>{if(!valid())return;ov97FitImage(image,Math.min(320,Math.max(140,node.clientHeight-12)));image.hidden=false;notice.hidden=true;anchor.href=data.signedUrl;mark.hidden=!rect;if(rect)mark.setAttribute('style',ov97RectStyle(rect));};
   image.onerror=()=>{if(valid()){notice.hidden=false;notice.textContent='이미지 조회 실패';image.hidden=true;mark.hidden=true;anchor.removeAttribute('href')}};
   image.src=data.signedUrl;
  }catch{if(valid())notice.textContent='이미지 조회 실패'}
 }
 const beforeLabel=c=>{if(!c.original)return '수정 전 · '+request.source.revision+'차';if(c.original.kind==='capture')return '수정 전 · 요청 캡처';const origin=results.find(r=>r.images?.some(im=>im.path===c.original.path));return '수정 전 · '+(origin?origin.revision+'차 요청 이미지':'요청 이미지')};
 const preview=(side,index)=>'<div class="ov100-preview" data-ov100-preview="'+side+'-'+index+'"><a target="_blank" rel="noopener noreferrer" aria-label="이미지 크게 보기"><span class="ov97-mark-area"><img alt="'+(side==='before'?'기존 이미지':'수정본 이미지')+'" hidden><span class="ov97-mark" hidden></span></span></a><small data-ov100-notice>이미지를 선택해주세요.</small></div>';
 function loadCard(c,side,seq){
  const node=q('[data-ov100-preview="'+side+'-'+c.index+'"]');if(!node)return;
  const path=side==='before'?c.state.before_path:c.state.after_path;
  void loadImage(node,path,side==='before'&&c.original?ov97Bucket(c.original):OV91_BUCKET,side==='before'?c.original?.rect:null,seq);
 }
 function draw(){
  if(!alive())return;const seq=++drawSeq;
  const options=requests.map(x=>'<option value="'+esc(x.review.id)+'" '+(x.review.id===request.review.id?'selected':'')+'>'+esc(x.source.revision+'차 요청 · '+ov91Date(x.review.created_at)+' · '+(x.review.reviewer_name||'팀원'))+'</option>').join('');
  const targetOptions=targets().map(x=>'<option value="'+esc(x.id)+'" '+(x.id===target.id?'selected':'')+'>'+esc(x.revision+'차 촬영본'+(x.id===latest.id?' (최신)':''))+'</option>').join('');
  host.innerHTML='<section class="ov100-panel"><div class="ov100-head"><div><h3>보정 반영 확인</h3><p class="ov92-help">기존 수정 요청과 이후 수정본을 항목별로 확인합니다. 컨펌은 별도입니다.</p></div><div data-ov100-summary class="ov100-summary"></div></div><div class="ov100-controls"><label>기존 수정 요청<select data-ov100-request>'+options+'</select></label><label>비교할 수정본<select data-ov100-target>'+targetOptions+'</select></label></div>'+
   (record?'<p class="ov92-help">최근 저장: '+esc(record.actor_name)+' · '+esc(ov91Date(record.created_at))+'</p>':'')+
   (!editable()?'<p class="ov92-help">조회 전용 · 최신 수정본 및 해당 팀 검수 권한'+(team==='design'?' (마케팅 확인 완료 후)':'')+'이 필요합니다.</p>':'')+
   '<div class="ov100-cards">'+cards.map(c=>'<article class="ov100-card"><div class="ov100-item-head"><strong>'+esc(c.index===0?c.label:c.index+'. '+c.label)+'</strong></div><p class="ov100-request-text">'+esc(c.note)+'</p><div class="ov100-pair"><div><label>'+esc(beforeLabel(c))+(c.original?'':'<select data-ov100-edit data-ov100-before="'+c.index+'">'+imageOptions(request.source.images,c.state.before_path)+'</select>')+'</label>'+preview('before',c.index)+'</div><div><label>수정 후 · '+esc(target.revision)+'차<select data-ov100-edit data-ov100-after="'+c.index+'">'+imageOptions(target.images,c.state.after_path)+'</select></label>'+preview('after',c.index)+'</div></div><div class="ov100-item-bottom"><label>반영 여부<select data-ov100-edit data-ov100-state="'+c.index+'">'+Object.entries(OV100_STATES).map(([k,v])=>'<option value="'+k+'" '+(c.state.status===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><label>확인 메모<textarea data-ov100-edit data-ov100-note="'+c.index+'" maxlength="1000" rows="2" placeholder="예: 로고는 개선됐으나 색감은 미반영">'+esc(c.state.note)+'</textarea></label></div></article>').join('')+'</div><div class="ov100-foot"><p data-ov100-msg role="status"></p>'+(editable()?'<button type="button" class="primary" data-ov100-save>반영 확인 저장</button>':'')+'</div></section>';
  q('[data-ov100-request]').onchange=e=>{
   const selected=requests.find(x=>String(x.review.id)===e.target.value);if(!selected)return;
   if(dirty()&&!confirm('저장하지 않은 반영 체크를 버리고 요청을 변경할까요?')){e.target.value=request.review.id;return}
   request=selected;chooseTarget(null);onChoice({review:String(request.review.id),target:String(target.id)});draw();
  };
  q('[data-ov100-target]').onchange=e=>{
   if(dirty()&&!confirm('저장하지 않은 반영 체크를 버리고 비교 촬영본을 변경할까요?')){e.target.value=target.id;return}
   chooseTarget(e.target.value);onChoice({review:String(request.review.id),target:String(target.id)});draw();
  };
  for(const c of cards){
   const before=q('[data-ov100-before="'+c.index+'"]'),after=q('[data-ov100-after="'+c.index+'"]'),state=q('[data-ov100-state="'+c.index+'"]'),note=q('[data-ov100-note="'+c.index+'"]');
   if(before)before.onchange=()=>{c.state.before_path=before.value;c.state.status='pending';state.value='pending';loadCard(c,'before',seq);updateSummary()};
   after.onchange=()=>{c.state.after_path=after.value;c.state.status='pending';state.value='pending';loadCard(c,'after',seq);updateSummary()};
   state.onchange=()=>{if(state.value!=='pending'&&(!c.state.before_path||!c.state.after_path)){state.value=c.state.status;q('[data-ov100-msg]').textContent='기존 이미지와 수정본을 먼저 선택해주세요.';return}c.state.status=state.value;q('[data-ov100-msg]').textContent='';updateSummary()};
   note.oninput=()=>{c.state.note=note.value;updateSummary()};
   loadCard(c,'before',seq);loadCard(c,'after',seq);
  }
  const save=q('[data-ov100-save]');
  if(save)save.onclick=()=>{
   if(!editable()||locked||!dirty()||!alive())return;
   const msg=q('[data-ov100-msg]');
   if(cards.some(c=>c.state.status!=='pending'&&(!c.state.before_path||!c.state.after_path))){msg.textContent='판정할 원본과 수정본 이미지를 선택해주세요.';return}
   msg.classList.remove('ov89-error');
   void onSave({p_review:request.review.id,p_target:target.id,p_previous:record?.id||null,p_items:cards.map(c=>({...c.state}))},msg);
  };
  lock(locked);
 }
 onChoice({review:String(request.review.id),target:String(target.id)});draw();
 return {dirty,lock};
}

// V101: latest previous request verification summary, independent from approval state.
const OV101_LABELS={all:'전체',applied:'전체 반영 완료',partial:'부분 반영 있음',not_applied:'미반영 있음',pending:'확인 대기',none:'이전 요청 없음',unknown:'확인 필요'};
function ov101Status(v){
 if(!v||v.kind==='unknown')return 'unknown';
 if(v.kind==='none')return 'none';
 if(v.kind!=='request')return 'unknown';
 if(v.not_applied>0)return 'not_applied';
 if(v.partial>0)return 'partial';
 if(v.pending>0)return 'pending';
 return v.total>0&&v.applied===v.total?'applied':'unknown';
}
function ov101Tally(rows,map){
 const counts=Object.fromEntries(Object.keys(OV101_LABELS).map(k=>[k,0])),items={total:0,applied:0,partial:0,not_applied:0,pending:0};
 for(const r of rows){
  const v=map.get(String(r.release_id)),key=ov101Status(v);counts.all++;counts[key]++;
  if(v?.kind==='request'&&key!=='unknown')for(const k of Object.keys(items))items[k]+=v[k];
 }
 return {counts,items};
}
async function ov101ReadAll(name,args,first,current){
 const all=[],seen=new Set();let result=first;
 for(let offset=0;offset<=3000;offset+=30){
  if(!current())throw Error('조회가 중단되었습니다.');
  if(offset)result=await rpc(name,{...args,p_offset:offset});
  if(!current())throw Error('조회가 중단되었습니다.');
  if(!result||!Array.isArray(result.rows)||result.rows.length>31)throw Error('컨펌 목록 응답 오류');
  for(const row of result.rows.slice(0,30)){
   const id=String(row.release_id||'');if(!id||seen.has(id))throw Error('목록이 변경되었습니다. 새로고침해주세요.');
   seen.add(id);all.push(row);
  }
  if(result.rows.length<=30){
   const expected=first?.counts?.[args.p_state];
   if(expected!=null&&Number.isSafeInteger(Number(expected))&&Number(expected)!==all.length)throw Error('조회 중 컨펌 목록이 변경되었습니다. 새로고침해주세요.');
   return all;
  }
 }
 throw Error('선택한 차수의 조회 한도를 초과했습니다. 검색 조건을 좁혀주세요.');
}
async function ov101ReadSummary(rows,team,current){
 const out=new Map(),pending=[];
 for(const row of rows){
  const rev=Number(row.revision),id=String(row.release_id);
  if(rev===1)out.set(id,{kind:'none',revision:rev});
  else if(!Number.isInteger(rev)||rev<1)out.set(id,{kind:'unknown',revision:rev});
  else pending.push(row);
 }
 for(let start=0;start<pending.length;start+=30){
  if(!current())throw Error('조회가 중단되었습니다.');
  const batch=pending.slice(start,start+30),expected=new Map(batch.map(r=>[String(r.release_id),Number(r.revision)]));
  const values=await rpc('ov101_verification_summary',{p_release_ids:batch.map(r=>r.release_id),p_team:team});
  if(!current())throw Error('조회가 중단되었습니다.');
  if(!Array.isArray(values)||values.length!==batch.length)throw Error('반영 현황 응답 오류');
  const seen=new Set();
  for(const v of values){
   const id=String(v.release_id||'');
   if(!expected.has(id)||seen.has(id))throw Error('반영 현황 식별 오류');seen.add(id);
   if(Number(v.revision)!==expected.get(id)||!['none','request','unknown'].includes(v.kind)){out.set(id,{kind:'unknown'});continue}
   if(v.kind==='request'){
    const keys=['total','applied','partial','not_applied','pending'];
    if(!v.review_id||!v.target_id||!keys.every(k=>Number.isSafeInteger(v[k])&&v[k]>=0)||v.total<1||v.applied+v.partial+v.not_applied+v.pending!==v.total){out.set(id,{kind:'unknown'});continue}
   }
   out.set(id,v);
  }
 }
 return out;
}
function ov101Cell(v,i){
 const key=ov101Status(v),name=OV101_LABELS[key],tag='<span class="ov101-tag '+key+'">'+esc(name)+'</span>';
 if(v?.kind!=='request'||key==='unknown')return tag;
 const info='반영 '+v.applied+'/'+v.total+' · 부분 '+v.partial+' · 미반영 '+v.not_applied+' · 대기 '+v.pending;
 return '<button type="button" class="ov101-cell-btn" data-verify-open="'+i+'" title="수정 요청과 현재 촬영본 비교">'+tag+'<small>'+esc(v.source_revision+'차 요청 → '+v.revision+'차 촬영본')+'</small><small>'+esc(info)+'</small></button>';
}

// V130 — unified current correction inbox. Reuse existing team worklists, review events,
// signed storage URLs and export invariants. No changes to review or inventory records.
const OV130_TEAMS={marketing:'마케팅팀',design:'디자인팀'};
const OV130_STATES={all:'전체 요청',none:'작업 미등록',studio:'스튜디오 보정 중',received:'수정본 수령',internal:'내부 수정 중',internal_done:'내부 수정 완료',unknown:'확인 필요'};
const OV130_PAGE=12;
const ov130Key=row=>row.ov130Team+':'+String(row.release_id);
function ov130Kind(row,work){
 if(!work)return 'unknown';
 const key=ov127CorrectionKind(row,work,row.ov130Team);
 return Object.hasOwn(OV130_STATES,key)&&key!=='all'?key:'unknown';
}
function ov130Eligible(row,work,permissions){
 return permissions[row.ov130Team]===true&&ov127CanPDF(row,work,row.ov130Team);
}
function ov130Rows(entries,team,status,search,work){
 const term=String(search||'').trim().toLowerCase();
 return entries.filter(r=>(team==='all'||r.ov130Team===team)&&(status==='all'||ov130Kind(r,work)===status)&&(!term||[r.name,r.style_code,r.color,r.color_code].join(' ').toLowerCase().includes(term)));
}
async function ov130ReadPreview(row,alive,call=rpc){
 const info=await call('ov93_detail',{p_release:row.release_id});
 if(!alive())throw Error('조회 중단');
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews))throw Error('검수 정보 조회 실패');
 const design=row.ov130Team==='design',now=design?ov93CurrentReview(info.results,info.reviews,info.marketing_current):ov92CurrentReview(info.results,info.marketing_reviews);
 if(now.state!=='changes'||!now.event||!now.latest||Number(now.latest.revision)!==Number(row.revision)||Date.parse(now.event.created_at)!==Date.parse(row.reviewed_at)||(row.review_id&&String(now.event.id)!==String(row.review_id))||(row.result_id&&String(now.latest.id)!==String(row.result_id)))throw Error('요청 내용이 변경되었습니다. 새로고침해주세요.');
 let items=[],feedbackError='';
 try{
  const records=await ov131FeedbackList(row.release_id,row.ov130Team,call);
  if(!alive())throw Error('조회 중단');
  items=records.find(x=>x.review_id===String(now.event.id))?.items||[];
 }catch(e){feedbackError='캡처·이미지 요청 조회 실패: '+e.message}
 const assets=items.length?items.map(a=>({bucket:ov97Bucket(a),path:a.path,label:a.label,note:a.note,rect:a.rect})):ov91OrderImages(now.latest.images).slice(0,2).map(a=>({bucket:OV91_BUCKET,path:a.path,label:'참고 촬영본 · '+(OV91_VIEWS[a.view]||'기타'),note:'',rect:null}));
 return {event:now.event,general:ov97GeneralNote(now.event.notes,items),assets,annotated:items.length,feedbackError};
}
function ov130PreviewMarkup(asset){
 if(!asset?.path)return '<div class="ov130-no-photo">이미지 없음</div>';
 return '<div class="ov130-photo-frame"><small>이미지 불러오는 중…</small><div class="ov130-photo-inner" hidden><img alt="'+esc(asset.label||'수정 요청 이미지')+'" decoding="async"><span class="ov97-mark" '+(!asset.rect?'hidden':'')+' style="'+ov97RectStyle(asset.rect)+'"></span></div></div>';
}
async function ov130PaintPhoto(target,asset,alive){
 if(!asset?.path||!target)return;
 const frame=target.querySelector('.ov130-photo-frame');
 if(!frame)return;
 const inner=frame.querySelector('.ov130-photo-inner'),img=frame.querySelector('img'),msg=frame.querySelector('small');
 const valid=()=>alive()&&target.isConnected;
 try{
  const {data,error}=await db.storage.from(asset.bucket).createSignedUrl(asset.path,600);
  if(error||!data?.signedUrl)throw Error('이미지 조회 실패');
  if(!valid())return;
  img.referrerPolicy='no-referrer';
  img.onload=()=>{if(valid()){inner.hidden=false;msg.hidden=true}};
  img.onerror=()=>{if(valid()){inner.hidden=true;msg.hidden=false;msg.textContent='이미지 조회 실패'}};
  img.src=data.signedUrl;
 }catch{if(valid())msg.textContent='이미지 조회 실패'}
}
async function ov130Page(ticket){
 const c=$('#content'),user=profile.id,alive=()=>ticket===epoch&&profile?.id===user&&profile?.is_active===true;
 const seasons=ov94ReleaseSeasons(Array.from({length:12},(_,i)=>{const y=Number(today().slice(2,4))+2-Math.floor(i/2);return String(y).padStart(2,'0')+(i%2?'SS':'FW')}));
 let season=ov94UpcomingSeason(),wave=1,team='all',status='all',term='',deadline='all',person='all',sort='product',asOf=today(),offset=0,entries=[],permissions={},work=null,busy=false,seq=0,loadSeq=0,errors=[];
 const selected=new Map(),previews=new Map();
 try{const own=JSON.parse(sessionStorage.getItem('ov130-filter:'+user)||'null'),shared=JSON.parse(sessionStorage.getItem('ov89-release-filter:'+user)||'null'),value=own||shared;
 if(seasons.includes(value?.season))season=value.season;if([1,2,3,4].includes(Number(value?.wave)))wave=Number(value.wave)}catch{}
 c.innerHTML='<section class="panel ov130-page"><div class="ov130-top"><div><h2>수정 요청 관리</h2><p>마케팅·디자인팀의 현재 촬영본 보정 요청을 한곳에서 확인합니다.</p></div><div class="ov133-top-actions"><button type="button" data-history-search>상품 이력 조회</button><button type="button" data-refresh>새로고침</button></div></div>'+
 '<div class="ov130-scope"><label>시즌<select data-season>'+seasons.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><div class="ov130-waves" role="group" aria-label="발매 차수">'+[1,2,3,4].map(n=>'<button type="button" data-wave="'+n+'">'+n+'차 발매</button>').join('')+'</div></div>'+
 '<div class="ov130-team" role="group" aria-label="요청 팀"><button type="button" data-team="all">전체 팀</button><button type="button" data-team="marketing">마케팅팀</button><button type="button" data-team="design">디자인팀</button></div>'+
 '<div class="ov130-states" data-states role="group" aria-label="보정 상태"></div>'+
 '<div class="ov134-filters"><div class="ov134-deadlines" data-deadlines role="group" aria-label="보정 목표일"></div><div class="ov134-selects"><label>담당자<select data-person aria-label="보정 담당자"></select></label><label>정렬<select data-sort aria-label="수정 요청 정렬"><option value="product">품번·컬러순</option><option value="priority">기한 임박순</option><option value="oldest">오래된 요청순</option><option value="newest">최근 요청순</option></select></label><button type="button" data-reset-tasks>필터 초기화</button></div></div>'+
 '<p class="ov134-basis" data-basis></p>'+
 '<div class="ov130-toolbar"><label class="ov130-search"><span class="ov130-sr">상품 검색</span><input type="search" data-search placeholder="상품명 / 품번 / 색상 검색" maxlength="200"></label><span data-count></span><div class="ov130-actions"><button type="button" data-select-all>검색 결과 전체 선택</button><button type="button" data-clear>선택 해제</button><button type="button" data-pdf>PDF 다운로드</button><button type="button" class="primary" data-bulk-work>선택 상태 변경</button></div></div>'+
 '<p class="ov130-hint">상태 변경 최대 100건 · PDF는 스튜디오 전달 대상만 최대 30건. 필터를 변경해도 선택은 유지됩니다.</p><p data-status role="status" aria-live="polite"></p>'+
 '<div data-list class="ov130-list"></div><div class="ov90-pager"><button data-prev>이전</button><span data-page></span><button data-next>다음</button></div></section>';
 const q=s=>c.querySelector(s),say=(message,error=false)=>{if(alive()){q('[data-status]').textContent=message;q('[data-status]').classList.toggle('ov89-error',error)}};
 const scope=(state=status)=>ov130Rows(entries,team,state,term,work);
 const list=()=>ov134Rows(scope(),work,asOf,deadline,person,sort);
 const allowed=r=>!!ov132WorkEntry(r,work,permissions);
 const pdfAllowed=r=>ov130Eligible(r,work,permissions);
 const selectedRows=()=>entries.filter(r=>selected.has(ov130Key(r)));
 const pdfRows=()=>selectedRows().filter(pdfAllowed);
 const eligible=()=>list().filter(allowed);
 const pickLimit=()=>OV111_MAX;
 function sync(){
  if(!alive())return;
  const matched=list(),visible=matched.slice(offset,offset+OV130_PAGE),all=eligible();
  const hiddenSelected=selected.size-matched.filter(r=>selected.has(ov130Key(r))).length;
  q('[data-count]').textContent=matched.length+'건 · '+selected.size+'건 선택'+(hiddenSelected?' (다른 필터 '+hiddenSelected+'건 포함)':'');
  q('[data-page]').textContent=(Math.floor(offset/OV130_PAGE)+1)+' / '+Math.max(1,Math.ceil(matched.length/OV130_PAGE))+' 페이지';
  q('[data-prev]').disabled=busy||offset===0;q('[data-next]').disabled=busy||offset+OV130_PAGE>=matched.length;
  q('[data-select-all]').disabled=busy||!all.length;q('[data-select-all]').textContent=all.length&&all.every(r=>selected.has(ov130Key(r)))?'검색 결과 선택 해제':'검색 결과 전체 선택 ('+all.length+')';
  q('[data-clear]').disabled=busy||!selected.size;
  const np=pdfRows().length;
  q('[data-pdf]').disabled=busy||!np||np>OV99_MAX;
  q('[data-pdf]').textContent=np>OV99_MAX?'PDF 최대 30건':np?'PDF 다운로드 ('+np+')':'PDF 다운로드';
  q('[data-bulk-work]').disabled=busy||!selected.size;
  q('[data-bulk-work]').textContent=selected.size?'선택 상태 변경 ('+selected.size+')':'선택 상태 변경';
  q('[data-season]').disabled=busy;q('[data-search]').disabled=busy;q('[data-refresh]').disabled=busy;q('[data-history-search]').disabled=busy;
  q('[data-person]').disabled=busy;q('[data-sort]').disabled=busy;q('[data-reset-tasks]').disabled=busy;
  for(const b of c.querySelectorAll('[data-deadline]')){b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.deadline===deadline))}
  for(const b of c.querySelectorAll('[data-wave]')){b.disabled=busy;b.setAttribute('aria-pressed',String(Number(b.dataset.wave)===wave))}
  for(const b of c.querySelectorAll('[data-team]')){b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.team===team))}
  for(const b of c.querySelectorAll('[data-filter]')){b.disabled=busy;b.setAttribute('aria-pressed',String(b.dataset.filter===status))}
  for(const cb of c.querySelectorAll('[data-pick]')){const r=visible[Number(cb.dataset.pick)];cb.checked=!!r&&selected.has(ov130Key(r));cb.disabled=busy||!r||!allowed(r);}
  for(const b of c.querySelectorAll('[data-detail],[data-jump]'))b.disabled=busy;
 }
 function paint(){
  if(!alive())return;
  const token=++seq,matched=list(),narrowed=ov134Rows(scope('all'),work,asOf,deadline,person,'product');
  const counts=ov134Counts(scope(),work,asOf,person);
  q('[data-deadlines]').innerHTML=Object.entries(OV134_DEADLINES).map(([key,label])=>'<button type="button" data-deadline="'+key+'">'+esc(label)+' <strong>'+counts[key]+'</strong></button>').join('');
  const people=ov134People(entries,work,asOf);
  q('[data-person]').innerHTML=people.map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');
  q('[data-person]').value=person;q('[data-sort]').value=sort;
  q('[data-basis]').textContent=asOf+' 기준 · 작업 목표일 (발매일과 별도) · 수정본 수령·내부 수정 완료는 지연 집계에서 제외';
  offset=Math.max(0,Math.min(offset,Math.max(0,Math.floor((matched.length-1)/OV130_PAGE)*OV130_PAGE)));
  q('[data-states]').innerHTML=Object.entries(OV130_STATES).map(([key,label])=>'<button type="button" data-filter="'+key+'"><span>'+esc(label)+'</span><strong>'+ (key==='all'?narrowed.length:narrowed.filter(r=>ov130Kind(r,work)===key).length)+'</strong></button>').join('');
  const visible=matched.slice(offset,offset+OV130_PAGE);
  q('[data-list]').innerHTML=visible.length?visible.map((r,i)=>{
   const kind=ov130Kind(r,work),meta=ov134Meta(r,work,asOf);
   return '<article class="ov130-item"><div class="ov130-select"><input type="checkbox" data-pick="'+i+'" aria-label="'+esc(r.style_code+' '+r.color_code+' '+OV130_TEAMS[r.ov130Team]+' 선택')+'"></div><div class="ov130-thumb" data-thumb="'+i+'"><div class="ov130-no-photo">조회 중…</div></div><div class="ov130-product"><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.color].filter(Boolean).join(' · '))+'</small><small>'+esc(r.season)+' '+esc(r.wave)+'차 발매 · '+esc(r.revision)+'차 촬영본</small><span class="ov130-team-tag '+r.ov130Team+'">'+OV130_TEAMS[r.ov130Team]+'</span></div><div class="ov130-request" data-request="'+i+'"><p class="ov130-muted">요청 내용 조회 중…</p></div><div class="ov130-state"><span class="ov130-state-tag '+kind+'">'+OV130_STATES[kind]+'</span>'+ov134MetaMarkup(meta)+'<button type="button" data-detail="'+i+'">요청 자세히</button><button type="button" data-jump="'+i+'">컨펌·보정 관리 ↗</button></div></article>';
  }).join(''):'<div class="ov89-empty">'+(busy?'수정 요청 조회 중…':'해당 조건에 현재 수정 요청이 없습니다.')+'</div>';
  sync();void paintDetails(visible,token);
 }
 async function read(r){
  const key=ov130Key(r);if(previews.has(key))return previews.get(key);
  const gen=loadSeq,p=ov130ReadPreview(r,()=>alive()&&gen===loadSeq);
  previews.set(key,p);try{return await p}catch(e){if(previews.get(key)===p)previews.delete(key);throw e}
 }
 async function paintDetails(rows,token){
  let i=0;const valid=()=>alive()&&token===seq;
  async function worker(){while(valid()&&i<rows.length){
   const idx=i++,r=rows[idx],req=q('[data-request="'+idx+'"]'),thumb=q('[data-thumb="'+idx+'"]');
   try{
    const data=await read(r);if(!valid()||!req?.isConnected)return;
    req.innerHTML='<div class="ov130-note">'+esc(data.general||(!data.annotated?'요청 메모 없음':'이미지별 수정 요청'))+'</div>'+(data.annotated?'<div class="ov130-note">'+esc(data.assets[0]?.note||'')+'</div><small class="ov130-caption">캡처·이미지별 요청 '+data.annotated+'건</small>':'')+
      (data.feedbackError?'<small class="ov89-error">'+esc(data.feedbackError)+'</small>':'')+
      '<small class="ov130-caption">'+esc(data.event.reviewer_name||'요청자 미표시')+' · '+esc(ov91Date(data.event.created_at))+'</small>';
    thumb.innerHTML=ov130PreviewMarkup(data.assets[0]);void ov130PaintPhoto(thumb,data.assets[0],valid);
   }catch(e){if(valid()&&req?.isConnected){req.innerHTML='<p class="ov89-error">'+esc(e.message)+'</p>';thumb.innerHTML='<div class="ov130-no-photo">조회 실패</div>'}}
  }}
  await Promise.all(Array.from({length:Math.min(4,rows.length)},worker));
 }
 function changeFilter(){offset=0;paint();say(errors.join(' / '),!!errors.length)}
 function jump(r){
  if(!alive())return;
  const page=r.ov130Team==='design'?'디자인 2차 컨펌':'마케팅 1차 컨펌';
  ov96WorkJump={page,season:r.season,wave:r.wave,search:r.style_code,releaseId:r.release_id};window.scrollTo(0,0);void show(page);
 }
 async function detail(r){
  const {d,q:el,close}=ov89Dialog('수정 요청 상세','<div class="ov89-detail"><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.color].filter(Boolean).join(' · '))+' · '+OV130_TEAMS[r.ov130Team]+' · '+esc(r.revision)+'차 촬영본</small></div><div data-body>요청 조회 중…</div><div class="ov89-dialog-footer"><button type="button" data-full-history>전체 이력 보기</button><button data-manage>컨펌·보정 관리 ↗</button><button type="button" data-close-detail>닫기</button></div>');
  d.classList.add('ov130-dialog');
  const valid=()=>alive()&&d.isConnected;
  el('[data-full-history]').onclick=()=>{close();void ov133HistoryOpen({season,wave,initial:r,current:alive})};el('[data-manage]').onclick=()=>{close();jump(r)};el('[data-close-detail]').onclick=close;
  try{
   const data=await read(r);if(!valid())return;
   el('[data-body]').innerHTML='<div class="ov130-detail-note"><small>'+esc(data.event.reviewer_name||'요청자 미표시')+' · '+esc(ov91Date(data.event.created_at))+'</small>'+(data.general?'<p>'+esc(data.general)+'</p>':'')+(data.feedbackError?'<p class="ov89-error">'+esc(data.feedbackError)+'</p>':'')+'</div><div class="ov130-detail-assets">'+data.assets.map((a,i)=>'<figure><div data-photo="'+i+'">'+ov130PreviewMarkup(a)+'</div><figcaption><strong>'+esc(a.label)+'</strong><p>'+esc(a.note||'')+'</p></figcaption></figure>').join('')+'</div>';
   data.assets.forEach((a,i)=>void ov130PaintPhoto(el('[data-photo="'+i+'"]'),a,valid));
  }catch(e){if(valid())el('[data-body]').textContent='조회 실패: '+e.message}
 }
 async function refresh(){
  if(!alive()||busy)return;
  busy=true;loadSeq++;previews.clear();selected.clear();entries=[];work=null;permissions={};errors=[];offset=0;status='all';deadline='all';person='all';asOf=today();paint();say('두 팀의 현재 수정 요청을 조회 중…');
  try{sessionStorage.setItem('ov130-filter:'+user,JSON.stringify({season,wave}))}catch{}
  const args={p_season:season,p_wave:wave,p_search:'',p_state:'changes'};
  const result=await Promise.allSettled(Object.keys(OV130_TEAMS).map(async t=>{
   const name=t==='design'?'ov93_worklist':'ov92_worklist',first=await rpc(name,{...args,p_offset:0});
   const rows=await ov101ReadAll(name,args,first,alive);
   if(!alive())throw Error('조회 중단');
   if(rows.some(r=>r.state!=='changes'||r.season!==season||Number(r.wave)!==wave))throw Error('조회 조건이 일치하지 않습니다.');
   return {team:t,rows:rows.map(r=>({...r,ov130Team:t})),permission:first.can_review===true};
  }));
  if(!alive())return;
  result.forEach((x,i)=>{const t=Object.keys(OV130_TEAMS)[i];if(x.status==='fulfilled'){entries.push(...x.value.rows);permissions[t]=x.value.permission}else errors.push(OV130_TEAMS[t]+' 조회 실패: '+x.reason?.message)});
  entries.sort((a,b)=>String(a.style_code).localeCompare(String(b.style_code))||String(a.color_code).localeCompare(String(b.color_code))||String(a.ov130Team).localeCompare(String(b.ov130Team)));
  try{work=await ov98ReadLatest([...new Set(entries.map(r=>r.release_id))],alive)}catch(e){errors.push('보정 상태 조회 실패: '+e.message)}
  if(!alive())return;busy=false;paint();say(errors.join(' / '),!!errors.length);
 }
 q('[data-season]').value=seasons.includes(season)?season:seasons[0];season=q('[data-season]').value;
 q('[data-refresh]').onclick=()=>void refresh();
 q('[data-history-search]').onclick=()=>{if(!busy&&alive())void ov133HistoryOpen({season,wave,current:alive})};
 q('[data-season]').onchange=()=>{season=q('[data-season]').value;void refresh()};
 q('[data-search]').oninput=()=>{term=q('[data-search]').value;changeFilter()};
 q('[data-person]').onchange=()=>{person=q('[data-person]').value;changeFilter()};
 q('[data-sort]').onchange=()=>{sort=q('[data-sort]').value;changeFilter()};
 q('[data-reset-tasks]').onclick=()=>{if(busy)return;team='all';status='all';term='';deadline='all';person='all';sort='product';q('[data-search]').value='';changeFilter()};
 q('.ov130-page').onclick=e=>{
  if(!alive()||busy)return;
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-wave')){wave=Number(b.dataset.wave);void refresh()}
  if(b.hasAttribute('data-team')){team=b.dataset.team;status='all';changeFilter()}
  if(b.hasAttribute('data-filter')){status=b.dataset.filter;changeFilter()}
  if(b.hasAttribute('data-deadline')&&Object.hasOwn(OV134_DEADLINES,b.dataset.deadline)){deadline=b.dataset.deadline;changeFilter()}
  if(b.hasAttribute('data-detail')||b.hasAttribute('data-jump')){const r=list().slice(offset,offset+OV130_PAGE)[Number(b.dataset.detail??b.dataset.jump)];if(r)b.hasAttribute('data-jump')?jump(r):void detail(r)}
 };
 q('[data-list]').onchange=e=>{
  if(busy||!e.target.hasAttribute('data-pick'))return;
  const r=list().slice(offset,offset+OV130_PAGE)[Number(e.target.dataset.pick)];if(!r||!allowed(r)){sync();return}
  if(e.target.checked){if(selected.size>=pickLimit()){say('최대 '+pickLimit()+'건까지 선택할 수 있습니다.',true);sync();return}selected.set(ov130Key(r),r)}else selected.delete(ov130Key(r));sync();
 };
 q('[data-select-all]').onclick=()=>{const rows=eligible();if(rows.length&&rows.every(r=>selected.has(ov130Key(r)))){rows.forEach(r=>selected.delete(ov130Key(r)));sync();return}if(new Set([...selected.keys(),...rows.map(ov130Key)]).size>pickLimit()){say('최대 '+pickLimit()+'건씩 처리할 수 있습니다. 검색·팀·상태 필터를 좁혀주세요.',true);return}rows.forEach(r=>selected.set(ov130Key(r),r));sync()};
 q('[data-clear]').onclick=()=>{selected.clear();sync()};
 q('[data-prev]').onclick=()=>{offset-=OV130_PAGE;paint()};q('[data-next]').onclick=()=>{offset+=OV130_PAGE;paint()};
 q('[data-bulk-work]').onclick=()=>{
  if(busy||!selected.size)return;
  const rows=selectedRows();
  try {
   if(rows.length!==selected.size)throw Error('선택 상태 확인이 필요합니다. 새로고침해주세요.');
   ov132Open({rows,work,permissions,scopeLabel:season+' '+wave+'차 발매',current:alive,refresh:()=>void refresh()});
  }catch(e){say(e.message,true)}
 };
 q('[data-pdf]').onclick=async()=>{
  if(busy||!selected.size)return;
  const all=selectedRows(),rows=pdfRows();if(all.length!==selected.size||!rows.length||rows.length>OV99_MAX){say('PDF 대상 확인이 필요합니다. 스튜디오 전달 대상 최대 30건을 선택해주세요.',true);return}
  if(rows.length!==all.length&&!confirm('선택 '+all.length+'건 중 스튜디오 전달 대상 '+rows.length+'건만 PDF로 저장합니다. 계속할까요?'))return;
  busy=true;sync();say('선택 요청의 최신 상태 확인 중…');
  try{const pdf=await ov99BuildBatch(rows,null,alive,s=>say(s));if(alive()){ov89Download(pdf,'OV_'+season+'_'+wave+'차_통합_스튜디오수정요청_'+today()+'.pdf');say(rows.length+'건 PDF 다운로드 준비 완료. 실제 전달 및 작업 기록은 별도로 진행해주세요.')}}
  catch(e){say('PDF 생성 중단: '+e.message,true)}
  finally{if(alive()){busy=false;sync()}}
 };
 await refresh();
}

// V132: the correction inbox uses the same guarded write path as team worklists.
function ov132WorkEntry(row,work,permissions){
 const team=row.ov130Team;
 if(!Object.hasOwn(OV130_TEAMS,team)||permissions[team]!==true)return null;
 const entry=ov111Rows([row],work,team)[0];
 if(!entry||ov130Kind(row,work)==='unknown'||!Object.values(OV111_ACTIONS).some(a=>a.from.includes(entry.status)&&OV98_ACTIONS[entry.status]?.some(([v])=>v===a.status)))return null;
 return entry;
}
function ov132ActionTargets(entries,action){
 const spec=OV111_ACTIONS[action];
 return spec?entries.filter(e=>spec.from.includes(e.status)&&OV98_ACTIONS[e.status]?.some(([v])=>v===spec.status)):[];
}
function ov132Plan(entries,action,assignee,due,note){
 if(!entries.length||entries.length>OV111_MAX||new Set(entries.map(e=>String(e.row.release_id))).size!==entries.length)throw Error('같은 품번·색상에 여러 팀 요청이 선택되었습니다. 해당 팀을 나누어 처리해주세요.');
 if(entries.some(e=>e.row.season!==entries[0].row.season||Number(e.row.wave)!==Number(entries[0].row.wave)))throw Error('동일 시즌·발매 차수 내에서만 처리할 수 있습니다.');
 if(entries.some(e=>!Object.hasOwn(OV130_TEAMS,e.row.ov130Team))||ov132ActionTargets(entries,action).length!==entries.length)throw Error('현재 상태에서 처리할 수 없는 요청이 있습니다.');
 return Object.keys(OV130_TEAMS).flatMap(t=>{
  const group=entries.filter(e=>e.row.ov130Team===t);
  return group.length?ov111Plan(group,action,assignee,due,note,t):[];
 });
}
function ov132Open({rows,work,permissions,scopeLabel,current,refresh,call=rpc,makeId=()=>crypto.randomUUID()}){
 const entries=rows.map(r=>ov132WorkEntry(r,work,permissions));
 if(!rows.length||rows.length>OV111_MAX||entries.some(e=>!e)||new Set(rows.map(ov130Key)).size!==rows.length)throw Error('선택 요청 상태를 확인해주세요.');
 let action='',running=false,finished=false,attempted=false;
 const results=new Map();
 const {d,q,close,setBusy}=ov89Dialog('선택 수정 요청 상태 변경',
  '<div class="ov132-head"><strong>'+esc(scopeLabel)+' · '+entries.length+'건 선택</strong><small>실제로 진행한 작업을 선택해주세요. 선택한 상태에서 처리할 수 있는 요청만 저장합니다.</small></div>'+
  '<div class="ov111-actions ov132-actions">'+Object.entries(OV111_ACTIONS).map(([k,v])=>'<button type="button" data-action="'+k+'" aria-pressed="false">'+esc(v.label)+' <strong>'+ov132ActionTargets(entries,k).length+'</strong></button>').join('')+'</div>'+
  '<div class="ov132-fields ov111-fields"><label>담당자<input data-person maxlength="100" placeholder="내부 수정 시 입력"></label><label>목표일<input data-due type="date"></label><label>공통 메모 (선택)<input data-note maxlength="2000" placeholder="필요한 경우에만 입력"></label></div>'+
  '<div class="ov132-summary" data-summary></div><div class="ov132-list" data-preview></div>'+
  '<div class="ov132-footer"><p data-message role="status" aria-live="polite"></p><div><button type="button" data-cancel>취소</button><button type="button" class="primary" data-save disabled>작업 선택</button></div></div>',
  ()=>{if(attempted&&current())refresh()});
 d.classList.add('ov132-dialog');
 const valid=()=>current()&&d.isConnected;
 const say=(message,error=false)=>{q('[data-message]').textContent=message;q('[data-message]').classList.toggle('ov89-error',error)};
 const targetRows=()=>ov132ActionTargets(entries,action);
 function paint(){
  const targets=targetRows(),keys=new Set(targets.map(e=>ov130Key(e.row)));
  q('[data-summary]').textContent=action?targets.length+'건 적용 · '+(entries.length-targets.length)+'건 제외':'변경할 작업을 선택하세요.';
  q('[data-preview]').innerHTML=entries.map(e=>{
   const r=e.row,k=ov130Key(r),apply=keys.has(k),result=results.get(k);
   const state=OV130_STATES[e.status]||'확인 필요',next=apply?OV130_STATES[OV111_ACTIONS[action].status]:'';
   return '<div class="ov132-row'+(action&&!apply?' excluded':'')+'"><div><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.color].filter(Boolean).join(' · '))+' · '+esc(OV130_TEAMS[r.ov130Team])+'</small></div><div><span class="ov130-state-tag '+e.status+'">'+esc(state)+'</span>'+(apply?' <span aria-hidden="true">→</span> <span class="ov130-state-tag '+OV111_ACTIONS[action].status+'">'+esc(next)+'</span>':action?' <small>적용 제외</small>':'')+'</div>'+(result?'<small class="'+(result.ok?'ov132-success':'ov89-error')+'">'+esc(result.message)+'</small>':'')+'</div>';
  }).join('');
  for(const b of d.querySelectorAll('[data-action]')){b.disabled=running||finished||!ov132ActionTargets(entries,b.dataset.action).length;b.setAttribute('aria-pressed',String(b.dataset.action===action))}
  for(const el of d.querySelectorAll('[data-person],[data-due],[data-note]'))el.disabled=running||finished;
  q('[data-cancel]').disabled=running;q('[data-cancel]').textContent=finished?'닫기 · 새로고침':'취소';
  q('[data-save]').disabled=running||finished||!targets.length;
  q('[data-save]').textContent=finished?'저장 처리 종료':running?'저장 중…':targets.length?targets.length+'건 저장':'작업 선택';
 }
 for(const b of d.querySelectorAll('[data-action]'))b.onclick=()=>{if(running||finished)return;action=b.dataset.action;say('');paint()};
 q('[data-cancel]').onclick=close;
 q('[data-save]').onclick=async()=>{
  if(!valid()||running||finished)return;
  let plan;
  try{plan=ov132Plan(targetRows(),action,q('[data-person]').value,q('[data-due]').value,q('[data-note]').value)}catch(e){say(e.message,true);return}
  running=true;attempted=true;setBusy(true);paint();say('최신 요청 및 권한 확인 중…');
  try{
   const output=await ov111Run(plan,{call,alive:valid,makeId,progress:(n,total)=>{if(valid())say(n+' / '+total+'건 처리 중')}});
   if(!valid())return;
   for(const result of output)results.set(ov130Key(result.item.entry.row),result);
   const ok=output.filter(x=>x.ok).length;
   say(ok+'건 저장 완료 · '+(output.length-ok)+'건 확인 필요'+(ok!==output.length?' — 실패 항목의 사유를 확인해주세요.':''),ok!==output.length);
  }catch(e){if(valid())say('저장 결과 확인 필요: '+e.message,true)}
  finally{running=false;finished=true;setBusy(false);if(valid())paint();else close()}
 };
 paint();
}

// V133 — read-only chronological history for one release/style/color, including closed requests.
const OV133_TYPES={all:'전체',shooting:'촬영본',marketing:'마케팅',design:'디자인',work:'보정 작업'};
function ov133Events(info,jobs,feedback){
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews)||!Array.isArray(jobs))throw Error('촬영·컨펌 이력 응답 오류');
 const out=[],seen=new Set(),results=new Map(),reviewIds=new Map();
 const marketing=ov92CurrentReview(info.results,info.marketing_reviews),design=ov93CurrentReview(info.results,info.reviews,info.marketing_current);
 function add(e){
  if(!e.id||seen.has(e.id)||!Number.isSafeInteger(e.revision)||e.revision<1||!Number.isFinite(Date.parse(e.date)))throw Error('이력 식별 정보 확인 필요');
  seen.add(e.id);out.push(e);
 }
 for(const r of info.results){
  if(!r.id||results.has(String(r.id)))throw Error('촬영본 식별 오류');
  results.set(String(r.id),r);
  add({id:'shooting:'+r.id,type:'shooting',revision:Number(r.revision),date:r.created_at,title:'촬영본 등록',actor:r.uploader_name||r.actor_name||r.created_by_name||'',note:r.notes||'',active:String(marketing.latest?.id)===String(r.id),assets:ov91OrderImages(r.images).map(a=>({bucket:OV91_BUCKET,path:a.path,label:OV91_VIEWS[a.view]||'기타',note:'',rect:null}))});
 }
 for(const [team,records,cur] of [['marketing',info.marketing_reviews,marketing],['design',info.reviews,design]]){
  for(const r of records){
   if(!r.id||reviewIds.has(String(r.id)))throw Error('컨펌 이력 식별 오류');
   reviewIds.set(String(r.id),{team,result:String(r.result_id)});
   const items=feedback.get(team+':'+String(r.id))||[];
   const revision=Number(r.revision||results.get(String(r.result_id))?.revision);
   add({id:team+':'+r.id,type:team,revision,date:r.created_at,title:r.decision==='changes'?'추가 수정 요청':r.decision==='approved'?'컨펌 완료':'판정 확인 필요',actor:r.reviewer_name||'',note:ov97GeneralNote(r.notes,items),active:String(cur.event?.id)===String(r.id),assets:items.map(a=>({bucket:ov97Bucket(a),path:a.path,label:a.label,note:a.note,rect:a.rect}))});
  }
 }
 for(const r of jobs){
  if(!r.id||!Object.hasOwn(OV130_TEAMS,r.team))throw Error('보정 작업 식별·팀 정보 확인 필요');
  const record=reviewIds.get(String(r.review_id));
  if(record&&(record.team!==r.team||record.result!==String(r.result_id)))throw Error('보정 작업 연결 정보 확인 필요');
  add({id:'work:'+String(r.id||''),type:'work',team:r.team,revision:Number(r.revision),date:r.created_at,title:OV98_STATUS[r.status]||'보정 상태 확인 필요',actor:r.actor_name||'',note:r.note||'',assignee:r.assignee||'',due:r.due_date||'',active:false,assets:[],sourceNote:record?'':r.request_note||''});
 }
 return out.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||b.revision-a.revision||a.id.localeCompare(b.id));
}
function ov133Filter(events,type,revision){
 return events.filter(e=>(type==='all'||e.type===type)&&(revision==='all'||String(e.revision)===String(revision)));
}
async function ov133ReadHistory(release,alive,call=rpc){
 const info=await call('ov93_detail',{p_release:release});
 if(!alive())throw Error('조회 중단');
 if(!info||!Array.isArray(info.results)||!Array.isArray(info.reviews)||!Array.isArray(info.marketing_reviews))throw Error('촬영·컨펌 이력 조회 실패');
 const request=await Promise.allSettled([call('ov98_correction_list',{p_release_ids:[release],p_history:true}),...Object.keys(OV130_TEAMS).map(t=>ov131FeedbackList(release,t,call))]);
 if(!alive())throw Error('조회 중단');
 const warnings=[],feedback=new Map();let jobs=[];
 if(request[0].status==='fulfilled'&&Array.isArray(request[0].value)&&request[0].value.every(r=>String(r.release_id)===String(release))){
  jobs=request[0].value;
  if(jobs.length>=300)warnings.push('보정 작업 이력은 최근 300건까지 표시합니다.');
 }else warnings.push('보정 작업 이력을 조회하지 못했습니다.');
 Object.keys(OV130_TEAMS).forEach((team,i)=>{
  const r=request[i+1];if(r.status!=='fulfilled'){warnings.push(OV130_TEAMS[team]+' 캡처·이미지 요청 조회 실패');return}
  const reviewIds=new Set((team==='design'?info.reviews:info.marketing_reviews).map(x=>String(x.id)));
  for(const entry of r.value)if(reviewIds.has(entry.review_id))feedback.set(team+':'+entry.review_id,entry.items);
 });
 return {events:ov133Events(info,jobs,feedback),warnings};
}
function ov133ProductMatch(row,term){
 return [row.name,row.style_code,row.color_code,row.color].join(' ').toLowerCase().includes(String(term||'').trim().toLowerCase());
}
async function ov133HistoryOpen({season,wave,initial=null,current,call=rpc}){
 if(!current())return;
 const {d,q,close}=ov89Dialog('상품별 촬영·보정 이력',
  '<div class="ov133-scope"><strong>'+esc(season)+' · '+esc(wave)+'차 발매</strong><span>조회 전용</span></div>'+
  '<div data-picker '+(initial?'hidden':'')+'><label class="ov133-search">상품 검색<input type="search" data-product-search placeholder="상품명 / 품번 / 색상" maxlength="200"></label><p data-product-count role="status"></p><div data-products class="ov133-products"></div><div class="ov90-pager"><button type="button" data-product-prev>이전</button><span data-product-page></span><button type="button" data-product-next>다음</button></div></div>'+
  '<div data-history hidden><div class="ov133-product-head"><div data-product-name></div><div class="ov133-top-actions"><button type="button" data-back>다른 상품 조회</button><button type="button" data-reload>새로고침</button></div></div><p data-warning role="status"></p><div class="ov133-filter" data-filter><div role="group" aria-label="이력 종류">'+Object.entries(OV133_TYPES).map(([k,v])=>'<button type="button" data-kind="'+k+'" aria-pressed="false">'+esc(v)+'</button>').join('')+'</div><label>촬영본<select data-revision><option value="all">전체 차수</option></select></label></div><div data-events class="ov133-timeline"></div></div>'+
  '<div class="ov89-dialog-footer"><button type="button" data-close-history>닫기</button></div>');
 d.classList.add('ov133-dialog');
 const valid=()=>current()&&d.isConnected;
 let rows=[],page=0,product=null,events=[],kind='all',revision='all',seq=0,listReady=false,loading=false,draw=0;
 const pageSize=15;
 q('[data-close-history]').onclick=close;
 function paintProducts(){
  if(!valid())return;
  const term=q('[data-product-search]').value,visible=rows.filter(r=>ov133ProductMatch(r,term));
  page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(visible.length/pageSize)-1)));
  q('[data-product-count]').textContent=loading?'상품 조회 중…':listReady?visible.length+'개 품번·컬러':'상품 조회가 완료되지 않았습니다.';
  q('[data-products]').innerHTML=visible.slice(page*pageSize,(page+1)*pageSize).map(r=>'<button type="button" data-product="'+esc(r.release_id)+'"><span><strong>'+esc(r.name||r.style_code)+'</strong><small>'+esc([r.style_code,r.color_code,r.color].filter(Boolean).join(' · '))+'</small></span><span>이력 보기 ›</span></button>').join('')||(!loading&&listReady?'<p class="ov89-empty">검색된 상품이 없습니다.</p>':'');
  q('[data-product-page]').textContent=(page+1)+' / '+Math.max(1,Math.ceil(visible.length/pageSize));
  q('[data-product-prev]').disabled=loading||page===0;q('[data-product-next]').disabled=loading||(page+1)*pageSize>=visible.length;
 }
 async function loadProducts(){
  const token=++seq;
  q('[data-picker]').hidden=false;q('[data-history]').hidden=true;
  if(listReady){loading=false;paintProducts();return}
  loading=true;paintProducts();
  try{
   const args={p_season:season,p_wave:Number(wave),p_search:'',p_state:'all'};
   const first=await call('ov92_worklist',{...args,p_offset:0});
   if(!valid()||token!==seq)return;
   // The all-state worklist includes approved products; no per-product history requests until opened.
   const data=await ov101ReadAll('ov92_worklist',args,first,()=>valid()&&token===seq);
   if(!valid()||token!==seq)return;
   if(data.some(r=>r.season!==season||Number(r.wave)!==Number(wave)))throw Error('시즌·발매 차수 확인 필요');
   rows=data.sort((a,b)=>String(a.style_code).localeCompare(String(b.style_code))||String(a.color_code).localeCompare(String(b.color_code)));
   listReady=true;loading=false;paintProducts();
  }catch(e){if(valid()&&token===seq){loading=false;paintProducts();q('[data-product-count]').textContent='상품 조회 실패: '+e.message;q('[data-products]').innerHTML='<button type="button" data-retry-products>다시 조회</button>'}}
 }
 function paintTimeline(){
  if(!valid())return;
  const token=++draw,visible=ov133Filter(events,kind,revision);
  for(const b of d.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  q('[data-events]').innerHTML=visible.length?visible.map((e,i)=>
   '<article class="ov133-event"><div class="ov133-event-head"><span class="ov133-type '+e.type+'">'+esc(e.type==='work'?OV130_TEAMS[e.team]+' 보정':OV133_TYPES[e.type])+'</span><strong>'+esc(e.title)+'</strong><span class="ov133-round">'+e.revision+'차 촬영본</span>'+(e.active?'<span class="ov133-current">'+(e.type==='shooting'?'최신 촬영본':'현재 판정')+'</span>':'')+'<small>'+esc(ov91Date(e.date))+(e.actor?' · '+esc(e.actor):'')+'</small></div>'+
   (e.note?'<p>'+esc(e.note)+'</p>':'')+((e.assignee||e.due)?'<small class="ov133-meta">'+(e.assignee?'담당 '+esc(e.assignee):'')+(e.due?' · 목표일 '+esc(e.due):'')+'</small>':'')+(e.sourceNote?'<details><summary>원본 요청 메모</summary><p>'+esc(e.sourceNote)+'</p></details>':'')+
   (e.assets.length?'<details data-event-assets="'+i+'"><summary>'+ (e.type==='shooting'?'촬영 이미지 ':'수정 요청 이미지 ')+e.assets.length+'장 보기</summary><div data-asset-grid class="ov130-detail-assets"></div></details>':'')+'</article>').join(''):'<div class="ov89-empty">해당 조건의 이력이 없습니다.</div>';
  for(const box of q('[data-events]').querySelectorAll('[data-event-assets]'))box.ontoggle=()=>{
   if(!box.open||!valid()||token!==draw||box.dataset.loaded)return;
   const e=visible[Number(box.dataset.eventAssets)];if(!e)return;
   box.dataset.loaded='1';
   const grid=box.querySelector('[data-asset-grid]');
   grid.innerHTML=e.assets.map((a,i)=>'<figure><div data-asset-photo="'+i+'">'+ov130PreviewMarkup(a)+'</div><figcaption><strong>'+esc(a.label||'이미지')+'</strong>'+(a.note?'<p>'+esc(a.note)+'</p>':'')+'</figcaption></figure>').join('');
   e.assets.forEach((a,i)=>void ov130PaintPhoto(grid.querySelector('[data-asset-photo="'+i+'"]'),a,()=>valid()&&token===draw));
  };
 }
 async function choose(row){
  const token=++seq;draw++;product=row;events=[];kind='all';revision='all';
  q('[data-picker]').hidden=true;q('[data-history]').hidden=false;
  q('[data-product-name]').innerHTML='<strong>'+esc(row.name||row.style_code)+'</strong><small>'+esc([row.style_code,row.color_code,row.color].filter(Boolean).join(' · '))+'</small>';
  q('[data-warning]').textContent='이력 조회 중…';q('[data-filter]').hidden=true;q('[data-events]').replaceChildren();q('[data-reload]').disabled=true;
  try{
   const data=await ov133ReadHistory(row.release_id,()=>valid()&&token===seq,call);
   if(!valid()||token!==seq)return;
   events=data.events;
   q('[data-warning]').textContent=data.warnings.join(' / ');q('[data-warning]').classList.toggle('ov89-error',!!data.warnings.length);
   q('[data-revision]').innerHTML='<option value="all">전체 차수</option>'+[...new Set(events.map(e=>e.revision))].sort((a,b)=>b-a).map(n=>'<option value="'+n+'">'+n+'차 촬영본</option>').join('');
   q('[data-filter]').hidden=false;paintTimeline();
  }catch(e){if(valid()&&token===seq){q('[data-warning]').textContent='이력 조회 실패: '+e.message;q('[data-warning]').classList.add('ov89-error')}}
  finally{if(valid()&&token===seq)q('[data-reload]').disabled=false}
 }
 q('[data-products]').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-retry-products')){void loadProducts();return}const row=rows.find(r=>String(r.release_id)===b.dataset.product);if(row)void choose(row)};
 q('[data-product-search]').oninput=()=>{page=0;paintProducts()};
 q('[data-product-prev]').onclick=()=>{page--;paintProducts()};q('[data-product-next]').onclick=()=>{page++;paintProducts()};
 q('[data-back]').onclick=()=>{draw++;void loadProducts()};
 q('[data-reload]').onclick=()=>{if(product)void choose(product)};
 q('[data-filter]').onclick=e=>{const b=e.target.closest('[data-kind]');if(b){kind=b.dataset.kind;paintTimeline()}};
 q('[data-revision]').onchange=()=>{revision=q('[data-revision]').value;paintTimeline()};
 if(initial)await choose(initial);else await loadProducts();
}

// V134 — derived deadline overview. Only dates attached to the current open correction
// job are tracked; never infer a target from the release date or an older review.
const OV134_DEADLINES={all:'전체 기한',overdue:'기한 초과',today:'오늘',soon:'내일~7일',later:'8일 이후',unset:'목표일 미정',closed:'수령·내부완료',unknown:'확인 필요'};
const OV134_RANK={overdue:0,today:1,soon:2,later:3,unset:4,unknown:5,closed:6};
function ov134Day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const ms=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/86400000:null;
}
function ov134Meta(row,work,asOf){
 const kind=ov130Kind(row,work),job=work?.get(String(row.release_id))?.[row.ov130Team];
 const active=kind!=='unknown'&&kind!=='none'&&ov98MatchesRow(job,row)?job:null;
 const owner=active&&typeof active.assignee==='string'?active.assignee.trim():'';
 const person=kind==='unknown'?'unknown':owner?'person:'+owner:'unassigned';
 const due=typeof active?.due_date==='string'?active.due_date:'';
 const base={kind,owner,person,due:'',days:null,deadline:'unknown'};
 if(kind==='unknown')return base;
 if(kind==='received'||kind==='internal_done')return {...base,deadline:'closed'};
 if(active?.due_date!=null&&active.due_date!==''&&typeof active.due_date!=='string')return base;
 if(!due)return {...base,deadline:'unset'};
 const target=ov134Day(due),now=ov134Day(asOf);
 if(target===null||now===null)return base;
 const days=target-now;
 return {...base,due,days,deadline:days<0?'overdue':days===0?'today':days<=7?'soon':'later'};
}
function ov134People(rows,work,asOf){
 const owners=new Set();
 for(const row of rows){const m=ov134Meta(row,work,asOf);if(m.owner)owners.add(m.owner)}
 return [['all','전체 담당자'],['unassigned','담당자 미지정'],['unknown','확인 필요'],...[...owners].sort((a,b)=>a.localeCompare(b,'ko')).map(n=>['person:'+n,n])];
}
function ov134Counts(rows,work,asOf,person){
 const counts=Object.fromEntries(Object.keys(OV134_DEADLINES).map(k=>[k,0]));
 for(const row of rows){
  const m=ov134Meta(row,work,asOf);
  if(person!=='all'&&person!==m.person)continue;
  counts.all++;counts[m.deadline]++;
 }
 return counts;
}
function ov134Rows(rows,work,asOf,deadline,person,sort){
 const mapped=rows.map((row,index)=>({row,index,meta:ov134Meta(row,work,asOf)})).filter(({meta:m})=>(deadline==='all'||m.deadline===deadline)&&(person==='all'||m.person===person));
 const cmp=(a,b)=>String(a.row.style_code||'').localeCompare(String(b.row.style_code||''))||String(a.row.color_code||'').localeCompare(String(b.row.color_code||''))||String(a.row.ov130Team||'').localeCompare(String(b.row.ov130Team||''))||a.index-b.index;
 mapped.sort((a,b)=>{
  if(sort==='priority')return OV134_RANK[a.meta.deadline]-OV134_RANK[b.meta.deadline]||(a.meta.days??0)-(b.meta.days??0)||cmp(a,b);
  if(sort==='oldest'||sort==='newest'){
   const da=Date.parse(a.row.reviewed_at),db=Date.parse(b.row.reviewed_at);
   if(Number.isFinite(da)!==Number.isFinite(db))return Number.isFinite(da)?-1:1;
   if(Number.isFinite(da)&&da!==db)return sort==='oldest'?da-db:db-da;
  }
  return cmp(a,b);
 });
 return mapped.map(x=>x.row);
}
function ov134MetaMarkup(m){
 const person=m.person==='unknown'?'담당 확인 필요':m.owner?'담당 '+m.owner:'담당자 미지정';
 let label=OV134_DEADLINES[m.deadline];
 if(m.deadline==='overdue')label='D+'+(-m.days)+' · 기한 초과';
 else if(m.deadline==='today')label='D-DAY';
 else if(m.deadline==='soon'||m.deadline==='later')label='D-'+m.days;
 else if(m.deadline==='closed')label='목표일 추적 종료';
 return '<small class="ov134-owner">'+esc(person)+'</small><span class="ov134-due '+esc(m.deadline)+'">'+esc(label)+'</span>'+(m.due?'<small>목표일 '+esc(m.due)+'</small>':'');
}
