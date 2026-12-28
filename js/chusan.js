/* ---------- Data ---------- */
const CUR_Y=new Date().getFullYear(), MIN_YEAR=CUR_Y-4;
const fmt=n=>Math.round(n).toLocaleString('de-DE');
const fmtMillions=n=>(Math.round(n*10)/10).toLocaleString('vi-VN',{maximumFractionDigits:1});
const BOOK_KEY='sc_bookings';
let courts=SC.getCourts();
/* ---------- Helpers ---------- */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),1800)}
window.toast=toast;
const OWNER_COURTS_KEY='sc_owner_court_ids',OWNER_COLUMNS_KEY='sc_owner_court_cols',OWNER_AVATARS_KEY='sc_owner_avatars';
const ownerId=()=>{const owner=SC.session();return owner&&owner.id?String(owner.id):''};
function readOwnerMap(key){const value=SC.read(key);return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}
function ownedCourtIds(){
  const owner=ownerId(),explicit=courts.filter(c=>String(c.ownerId||'')===owner);
  const stored=readOwnerMap(OWNER_COURTS_KEY),saved=stored[owner];
  if(Array.isArray(saved))return saved.map(String).filter(id=>courts.some(c=>String(c.id)===id));
  if(explicit.length>=4&&explicit.length<=6){
    const ids=explicit.map(c=>String(c.id));stored[owner]=ids;
    if(!SC.write(OWNER_COURTS_KEY,stored))toast('Không thể lưu danh sách sân được giao cho tài khoản.');
    return ids;
  }
  const bookings=SC.getBookings(),booked=new Set(bookings.map(b=>String(b.courtId)));
  const ranked=courts.map((court,index)=>({court,index})).sort((a,b)=>
    Number(booked.has(String(b.court.id)))-Number(booked.has(String(a.court.id)))||a.index-b.index);
  const selected=[],types=new Set();
  ranked.forEach(({court})=>{if(selected.length<4&&!types.has(court.type)){selected.push(String(court.id));types.add(court.type)}});
  ranked.forEach(({court})=>{if(selected.length<6&&!selected.includes(String(court.id)))selected.push(String(court.id))});
  if(selected.length>6)selected.length=6;
  stored[owner]=selected;
  if(!SC.write(OWNER_COURTS_KEY,stored))toast('Không thể lưu danh sách sân được giao cho tài khoản.');
  return selected;
}
function ownedCourts(){const ids=new Set(ownedCourtIds());return courts.filter(c=>ids.has(String(c.id)))}
function addOwnedCourt(id){
  const stored=readOwnerMap(OWNER_COURTS_KEY),owner=ownerId(),ids=Array.isArray(stored[owner])?stored[owner].map(String):ownedCourtIds();
  if(!ids.includes(String(id)))ids.push(String(id));
  stored[owner]=ids;
  if(!SC.write(OWNER_COURTS_KEY,stored))return false;
  return true;
}
function removeOwnedCourt(id){
  const stored=readOwnerMap(OWNER_COURTS_KEY),owner=ownerId();
  if(!Array.isArray(stored[owner]))stored[owner]=courts.filter(c=>String(c.ownerId||'')===owner).map(c=>String(c.id));
  stored[owner]=stored[owner].filter(value=>String(value)!==String(id));
  if(!SC.write(OWNER_COURTS_KEY,stored)){toast('Không thể đồng bộ danh sách sân được giao.');return false}
  return true;
}
ownedCourtIds();

/* ---------- Home chart ---------- */
function renderChart(year){
  const data=getRevenue(year);
  const vals=data.filter(v=>v!=null);
  const has=vals.length>0;
  const maxV=has?Math.max(...vals):0;
  const max=has?Math.max(40,Math.ceil(maxV/40)*40):160;
  const peakIdx=has?data.indexOf(maxV):-1;

  /* Trục và cột */
  $('#grid').innerHTML=[0,1,2,3,4].map(i=>`<div style="top:${i*25}%"><span>${Math.round(max*(1-i/4))}</span></div>`).join('');
  $('#bars').innerHTML=data.map((v,i)=>v==null
    ? `<div class="s37"></div>`
    : `<div class="bar ${i===peakIdx?'max':''} s38" data-h="${v/max*100}"><em>${fmtMillions(v)}</em></div>`).join('');
  $('#xl').innerHTML=data.map((_,i)=>`<span>T${i+1}</span>`).join('');
  $('#chartEmpty').hidden=has;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $$('#bars .bar').forEach(b=>b.style.height=b.dataset.h+'%');
  }));

  /* Thẻ thống kê */
  const sum=vals.reduce((a,b)=>a+b,0);
  $('#kTotal').textContent=fmt(sum*1e6)+' đ';
  $('#kTotalSub').textContent=has?`Tổng cộng ${vals.length} tháng có doanh thu`:'Chưa có doanh thu';
  $('#kAvg').textContent=has?fmt(sum*1e6/vals.length)+' đ':'0 đ';
  $('#kAvgSub').textContent=has?`Bình quân ${vals.length} tháng đã có số liệu`:'Chưa có doanh thu';
  const peakSub=$('#kPeakSub');
  if(!has){
    $('#kPeak').textContent='—';peakSub.textContent='Chưa có doanh thu';peakSub.className='';
  }else{
    $('#kPeak').textContent=`Tháng ${peakIdx+1} · ${fmtMillions(maxV)} triệu`;
    const prev=peakIdx>0?data[peakIdx-1]:null;
    if(prev){
      const pct=(maxV-prev)/prev*100;
      peakSub.textContent=`${pct>=0?'+':''}${pct.toFixed(1).replace('.',',')}% so với tháng ${peakIdx}`;
      peakSub.className=pct>=0?'up':'t-red';
    }else{
      peakSub.textContent='Tháng đầu có số liệu';peakSub.className='';
    }
  }
}
function parseBookingSlot(key){
  if(typeof key!=='string')return null;
  const parts=key.split('|');
  if(parts.length<4)return null;
  const [,date,sub,hour]=parts;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!sub||!/^\d{1,2}$/.test(hour))return null;
  const hourNumber=Number(hour);
  if(hourNumber<0||hourNumber>23)return null;
  return{date,sub,hour:hourNumber};
}
function getRevenue(year){
  const months=new Array(12).fill(0), from=$('#fromDate').value, to=$('#toDate').value;
  const allowed=new Set(ownedCourtIds());
  SC.getBookings().filter(b=>b.status==='confirmed'&&allowed.has(String(b.courtId))).forEach(b=>{
    const slots=b.slots||[];
    if(!slots.length)return;
    const perSlot=(Number(b.total)||0)/slots.length;
    slots.forEach(key=>{
      const slot=parseBookingSlot(key);
      if(!slot||+slot.date.slice(0,4)!==year||(from&&slot.date<from)||(to&&slot.date>to))return;
      months[+slot.date.slice(5,7)-1]+=perSlot/1e6;
    });
  });
  return months.map(v=>v||null);
}
function renderTransactions(year){
  const from=$('#fromDate').value,to=$('#toDate').value;
  const allowed=new Set(ownedCourtIds());
  const bookings=SC.getBookings().filter(b=>allowed.has(String(b.courtId))&&(b.slots||[]).some(key=>{
    const slot=parseBookingSlot(key);
    return slot&&+slot.date.slice(0,4)===year&&(!from||slot.date>=from)&&(!to||slot.date<=to);
  })).sort((a,b)=>String((b.slots||[]).find(key=>parseBookingSlot(key))||'').localeCompare(String((a.slots||[]).find(key=>parseBookingSlot(key))||'')));
  $('#bookingBody').innerHTML=bookings.map(b=>{
    const slots=(b.slots||[]).map(parseBookingSlot).filter(slot=>slot&&+slot.date.slice(0,4)===year&&(!from||slot.date>=from)&&(!to||slot.date<=to)).map(slot=>
      `${slot.date.split('-').reverse().join('/')} · Sân ${esc(slot.sub)} · ${String(slot.hour).padStart(2,'0')}:00–${String(slot.hour+1).padStart(2,'0')}:00`
    ).join('<br>');
    const notes=[b.recurring?'Cố định':'',Array.isArray(b.drinks)&&b.drinks.length?'Có đồ uống':''].filter(Boolean).map(note=>`<small>${note}</small>`).join(' ');
    return `<tr><td>${esc(b.code)}</td><td>${esc(b.courtName)}</td><td>${slots}${notes?`<br>${notes}`:''}</td><td>${esc(b.payMethod||'—')}</td><td>${fmt(Number(b.total)||0)} đ</td><td>${b.status==='cancelled'?'Đã hủy':'Đã xác nhận'}</td></tr>`;
  }).join('')||'<tr><td colspan="6" class="c">Chưa có giao dịch trong khoảng thời gian này.</td></tr>';
}
function initYearSelect(){
  const sel=$('#yearSel');
  let html='';
  for(let y=CUR_Y;y>=MIN_YEAR;y--) html+=`<option value="${y}">Năm ${y}</option>`;
  sel.innerHTML=html;sel.value=CUR_Y;
  sel.addEventListener('change',e=>{renderChart(+e.target.value);renderTransactions(+e.target.value)});
  ['fromDate','toDate'].forEach(id=>$('#'+id).addEventListener('change',()=>{
    const from=$('#fromDate').value,to=$('#toDate').value;
    if(from&&to&&from>to){$('#toDate').value='';toast('Ngày kết thúc phải sau ngày bắt đầu.')}
    renderChart(+sel.value);renderTransactions(+sel.value);
  }));
}

/* ---------- Courts ---------- */
const COURT_TYPES=[['caulong','Cầu lông'],['pickleball','Pickleball'],['tennis','Tennis'],['bongda','Bóng đá mini'],['bongchuyen','Bóng chuyền'],['bongro','Bóng rổ'],['bongban','Bóng bàn'],['khac','Khác']];
const REASON={maint:['Bảo trì','amber'],event:['Sự kiện','blue'],other:['Khác','gray']};
const dm=n=>String(n).replace('.',','), vd=s=>s?s.split('-').reverse().join('/'):'';
const imageSource=value=>typeof value==='string'&&(/^https:\/\//i.test(value)||/^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(value))?value:'';
const normalizeText=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const defaultCourtCapacity=type=>type==='bongda'?'5 người':['caulong','pickleball','tennis','bongban'].includes(type)?'4 người (Đôi)':'';
function updateCapacityOptions(){
  const type=$('#cmType').value,options=type==='bongda'?['5 người','7 người','9 người','11 người']:['caulong','pickleball','tennis','bongban'].includes(type)?['2 người (Đơn)','4 người (Đôi)']:[];
  $('#courtCapacitySuggestions').innerHTML=options.map(value=>`<option value="${value}">`).join('');
}
function ensureCourt(c){
  if(c.id==null)c.id=uid();
  c.type=c.type||'caulong';c.len=c.len||13.4;c.wid=c.wid||6.1;c.desc=c.desc||'';
  c.capacity=c.capacity==null||!String(c.capacity).trim()?defaultCourtCapacity(c.type):String(c.capacity);
  c.imgs=Array.isArray(c.imgs)?c.imgs.filter(value=>imageSource(value)).slice(0,4):[];
  c.blocks=Array.isArray(c.blocks)?c.blocks:[];c.count=c.count||1;c.price=c.price||0;
  c.status=c.status||'on';c.openHour=c.openHour??6;c.closeHour=c.closeHour??22;
  c.amenities=c.amenities||[];c.slots=c.slots||[];c.rating=c.rating||0;c.reviews=c.reviews||0;
  return c;
}
function renderCourts(){
  const before=JSON.stringify(courts);
  courts.forEach(ensureCourt);
  if(JSON.stringify(courts)!==before&&!SC.saveCourts(courts))toast('Không thể lưu chuẩn hóa thông tin sân.');
  const q=normalizeText($('#courtSearch').value),st=$('#courtStatus').value,today=localDate(new Date());
  const list=ownedCourts().filter(c=>{
    const typeName=(COURT_TYPES.find(type=>type[0]===c.type)||[])[1]||c.type;
    return normalizeText([c.name,c.owner,c.addr,c.type,typeName,c.capacity].join(' ')).includes(q)&&(!st||c.status===st);
  });
  $('#courtBody').innerHTML=list.map((c,i)=>{
    const nb=c.blocks.filter(b=>b.to>=today).length;
    const image=imageSource(c.imgs[0]);
    return `<tr><td class="num" data-col="number">${i+1}</td>
    <td class="c" data-col="image">${image?`<img class="thumb" src="${esc(image)}" alt="">`:'<span class="thumb ph"><svg><use href="#i-court"/></svg></span>'}</td>
    <td data-col="name">${esc(c.name)}${c.desc?`<small class="sub2">${esc(c.desc)}</small>`:''}</td>
    <td class="c" data-col="type">${esc((COURT_TYPES.find(t=>t[0]===c.type)||[])[1]||c.type)}</td><td class="c" data-col="size">${c.len&&c.wid?dm(c.len)+' × '+dm(c.wid)+' m':'—'}</td><td class="c" data-col="capacity">${esc(c.capacity||'—')}</td><td class="c" data-col="count">${esc(c.count||1)}</td><td class="c" data-col="price">${fmt(Number(c.price)||0)} đ</td><td class="c" data-col="owner">${esc(c.owner)}</td>
    <td class="c" data-col="status"><span class="pill ${c.status==='on'?'green':'gray'}">${c.status==='on'?'Đang hoạt động':'Đang bảo trì'}</span>${nb?`<br><span class="pill amber s39" title="Lịch chặn hiện tại và sắp tới">${nb} lịch chặn</span>`:''}</td>
    <td data-col="address">${esc(c.addr)}</td>
    <td class="c s40" data-col="actions">
      <button class="ibtn ok" data-ca="edit" data-id="${c.id}" title="Sửa"><svg><use href="#i-edit"/></svg></button>
      <button class="ibtn ok" data-ca="block" data-id="${c.id}" title="Chặn lịch"><svg><use href="#i-cal"/></svg></button>
      <button class="ibtn" data-ca="del" data-id="${c.id}" title="Gỡ khỏi danh sách quản lý"><svg><use href="#i-trash"/></svg></button></td></tr>`}).join('')
    ||'<tr><td colspan="12" class="c s41">Không có sân phù hợp.</td></tr>';
  $('#courtTotal').textContent=list.length;
  applyCourtColumns();
}
const COURT_COLUMN_OPTIONS=[['number','TT'],['image','Ảnh'],['type','Loại sân'],['size','Kích thước'],['capacity','Số người'],['count','Số sân con'],['price','Giá hiển thị'],['owner','Tên chủ sân'],['status','Trạng thái'],['address','Địa chỉ']];
function courtColumnPrefs(){
  const saved=readOwnerMap(OWNER_COLUMNS_KEY)[ownerId()];
  return Array.isArray(saved)?saved.filter(key=>COURT_COLUMN_OPTIONS.some(([id])=>id===key)):COURT_COLUMN_OPTIONS.map(([id])=>id);
}
function applyCourtColumns(){
  const visible=new Set(['name','actions',...courtColumnPrefs()]);
  $$('#courtTableWrap [data-col]').forEach(cell=>{cell.hidden=!visible.has(cell.dataset.col)});
}
function renderCourtColumnChoices(){
  const prefs=new Set(courtColumnPrefs());
  $('#courtColumnChoices').innerHTML=COURT_COLUMN_OPTIONS.map(([id,label])=>`<label><input type="checkbox" data-court-column="${id}"${prefs.has(id)?' checked':''}>${label}</label>`).join('');
}
function setCourtColumnPopover(open){
  $('#courtColumnPopover').hidden=!open;
  $('#courtColumnToggle').setAttribute('aria-expanded',String(open));
}
$('#courtColumnToggle').addEventListener('click',()=>setCourtColumnPopover($('#courtColumnPopover').hidden));
$('#courtColumnChoices').addEventListener('change',e=>{
  const input=e.target.closest('[data-court-column]');if(!input)return;
  const prefs=new Set(courtColumnPrefs());
  if(input.checked)prefs.add(input.dataset.courtColumn);else prefs.delete(input.dataset.courtColumn);
  const saved=readOwnerMap(OWNER_COLUMNS_KEY);saved[ownerId()]=[...prefs];
  if(!SC.write(OWNER_COLUMNS_KEY,saved)){toast('Không thể lưu tùy chọn cột.');input.checked=!input.checked;return}
  applyCourtColumns();
});
$('#courtColumnDefault').addEventListener('click',()=>{
  const saved=readOwnerMap(OWNER_COLUMNS_KEY);delete saved[ownerId()];
  if(!SC.write(OWNER_COLUMNS_KEY,saved)){toast('Không thể khôi phục cột mặc định.');return}
  renderCourtColumnChoices();applyCourtColumns();
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#courtColumnSettings'))setCourtColumnPopover(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setCourtColumnPopover(false)});
$('#courtBody').addEventListener('click',e=>{
  const b=e.target.closest('button[data-ca]');if(!b)return;
  const c=courts.find(x=>String(x.id)===b.dataset.id);if(!c)return;
  if(b.dataset.ca==='edit')openCourt(c);else if(b.dataset.ca==='block')openBlocks(c);else delCourt(c);
});
$('#courtStatus').addEventListener('change',renderCourts);
  /* ----- Thêm / sửa sân ----- */
let editing=null,cmImgs=[];
function showImgs(){$('#cmImgs').innerHTML=cmImgs.map((s,i)=>`<span class="im"><img src="${esc(s)}" alt=""><button type="button" data-i="${i}" title="Xóa ảnh">×</button></span>`).join('')}
function compressImage(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('Tệp ảnh không hợp lệ.'));
      image.onload=()=>{
        const scale=Math.min(1,960/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext('2d');
        if(!context){reject(new Error('Trình duyệt không thể xử lý ảnh.'));return}
        context.drawImage(image,0,0,canvas.width,canvas.height);
        try{resolve(canvas.toDataURL('image/jpeg',.78))}catch{reject(new Error('Không thể mã hóa ảnh để lưu.'))}
      };
      image.src=String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
function openCourt(c){
  editing=c||null;
  $('#cmTitle').textContent=c?'Sửa thông tin sân':'Thêm sân mới';
  $('#cmType').innerHTML=COURT_TYPES.map(([v,t])=>`<option value="${v}"${c&&c.type===v?' selected':''}>${esc(t)}</option>`).join('');
  $('#cmCapacity').value=c?c.capacity||defaultCourtCapacity(c.type):defaultCourtCapacity($('#cmType').value);
  updateCapacityOptions();
  $('#cmName').value=c?c.name:'';$('#cmOwner').value=c?c.owner:'';$('#cmAddr').value=c?c.addr:'';$('#cmStatus').value=c?c.status:'on';
  $('#cmLen').value=c&&c.len?dm(c.len):'';$('#cmWid').value=c&&c.wid?dm(c.wid):'';$('#cmDesc').value=c?c.desc:'';
  cmImgs=c?[...c.imgs]:[];showImgs();$('#cmErr').textContent='';$('#cmName').classList.remove('bad');
  $('#courtModal').classList.add('show');
}
$('#cmImgs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cmImgs.splice(+b.dataset.i,1);showImgs()});
$('#cmFile').addEventListener('change',async e=>{
  for(const f of e.target.files){
    if(cmImgs.length>=4){toast('Tối đa 4 ảnh.');break}
    if(!/^image\//.test(f.type)){toast('Tệp không phải hình ảnh.');continue}
    if(f.size>5*1024*1024){toast('Mỗi ảnh cần nhỏ hơn 5 MB.');continue}
    try{cmImgs.push(await compressImage(f));showImgs()}catch(error){toast(error.message)}
  }
  e.target.value='';showImgs();
});
$('#cmCancel').onclick=()=>$('#courtModal').classList.remove('show');
$('#cmType').addEventListener('change',updateCapacityOptions);
$('#cmOk').onclick=()=>{
  const num=s=>parseFloat(String($(s).value).replace(',','.'))||0,n=$('#cmName').value.trim(),err=m=>{$('#cmErr').textContent=m;$('#cmName').classList.add('bad')};
  if(!n)return err('Vui lòng nhập tên sân');
  if(courts.some(x=>x!==editing&&x.name.toLowerCase()===n.toLowerCase()))return err('Tên sân đã tồn tại');
  const d={name:n,type:$('#cmType').value,capacity:$('#cmCapacity').value.trim(),owner:$('#cmOwner').value.trim(),status:$('#cmStatus').value,addr:$('#cmAddr').value.trim(),len:num('#cmLen'),wid:num('#cmWid'),desc:$('#cmDesc').value.trim(),imgs:[...cmImgs]};
  const previous=editing?{...editing}:null;
  let added=false;
  if(editing)Object.assign(editing,d);
  else{
    const newCourt={...d,id:uid(),ownerId:ownerId(),count:1,price:0,rating:0,reviews:0,r0:0,n0:0,sponsored:false,openHour:6,closeHour:22,blocks:[],amenities:[],slots:[]};
    courts.push(newCourt);
    if(!addOwnedCourt(newCourt.id)){courts.pop();toast('Không thể gán sân mới cho tài khoản.');return}
    prCourtIds.push(String(newCourt.id));
    const config=seedCfg(ownedCourts().length-1);PR.saved.push(config);PR.draft.push(clone(config));added=true;
  }
  const courtsSaved=SC.saveCourts(courts);
  const pricingSaved=courtsSaved&&(!added||persistPricing());
  if(!courtsSaved||!pricingSaved){
    if(added){const removed=courts.pop();removeOwnedCourt(removed.id);prCourtIds.pop();PR.saved.pop();PR.draft.pop();SC.saveCourts(courts);persistPricing()}
    else Object.assign(editing,previous);
    toast('Không thể lưu sân hoặc cấu hình giá. Vui lòng thử lại.');return;
  }
  $('#courtModal').classList.remove('show');renderCourts();renderOwnerTicketCourts();toast(added?'Đã thêm sân mới':'Đã cập nhật sân');
};
  /* ----- Xóa sân ----- */
async function delCourt(c){
  if(ownedCourts().length<=1){toast('Cần giữ lại ít nhất 1 sân');return}
  const activeBooking=SC.getBookings().some(b=>b.courtId===c.id&&b.status==='confirmed'&&!SC.isBookingPast(b));
  if(activeBooking){toast('Không thể gỡ sân còn đơn đặt đã xác nhận chưa diễn ra.');return}
  if(!await askConfirm(`Gỡ sân "${c.name}" khỏi danh sách quản lý của tài khoản này? Sân và dữ liệu vẫn được giữ nguyên trên hệ thống.`,{title:'Gỡ sân khỏi danh sách?',ok:'Gỡ sân',danger:true}))return;
  const i=courts.indexOf(c),pi=ownedCourts().indexOf(c);if(i<0||pi<0)return;
  const oldCurrent=PR.cur,removedSaved=PR.saved.splice(pi,1)[0],removedDraft=PR.draft.splice(pi,1)[0];
  if(!removeOwnedCourt(c.id)){PR.saved.splice(pi,0,removedSaved);PR.draft.splice(pi,0,removedDraft);return}
  prCourtIds.splice(pi,1);
  if(pi<PR.cur)PR.cur--;if(PR.cur>=ownedCourts().length)PR.cur=ownedCourts().length-1;
  if(!persistPricing())toast('Đã gỡ sân khỏi danh sách quản lý nhưng không lưu được phần cấu hình giá.');
  if(PR.cur!==oldCurrent||location.hash==='#pricing')prRender();
  renderCourts();renderOwnerTicketCourts();toast('Đã gỡ sân khỏi danh sách quản lý; dữ liệu sân vẫn được giữ nguyên.');
}
function askConfirm(msg,{title='Xác nhận',ok='Đồng ý',danger=false}={}){
  return new Promise(res=>{
    const m=$('#cfModal'),y=$('#cfYes'),n=$('#cfNo');
    $('#cfTitle').textContent=title;$('#cfMsg').textContent=msg;
    y.textContent=ok;y.className='btn '+(danger?'danger':'primary');
    const key=e=>{if(e.key==='Escape')done(false)};
    const done=v=>{m.classList.remove('show');y.onclick=n.onclick=m.onclick=null;document.removeEventListener('keydown',key);res(v)};
    y.onclick=()=>done(true);n.onclick=()=>done(false);
    m.onclick=e=>{if(e.target===m)done(false)};
    document.addEventListener('keydown',key);
    m.classList.add('show');n.focus();
  });
}
  /* ----- Chặn lịch (bảo trì / sự kiện) ----- */
let bkCourt=null;
function bkTimes(){$('#bkFT').disabled=$('#bkTT').disabled=$('#bkAll').checked}
function showBlocks(){
  const t=localDate(new Date()),bl=[...bkCourt.blocks].sort((a,b)=>a.from<b.from?-1:1);
  $('#bkBody').innerHTML=bl.map(b=>`<tr${b.to<t?' style="opacity:.5"':''}><td class="c"><span class="pill ${REASON[b.reason][1]}">${REASON[b.reason][0]}</span></td>
    <td class="c">${vd(b.from)}${b.to!==b.from?' – '+vd(b.to):''} · ${b.all?'Cả ngày':b.ft+' – '+b.tt}</td><td>${esc(b.note)}</td>
    <td class="c"><button class="ibtn" data-b="${b.id}" title="Xóa"><svg><use href="#i-trash"/></svg></button></td></tr>`).join('')
    ||'<tr><td colspan="4" class="c s41">Chưa có lịch chặn nào.</td></tr>';
}
function openBlocks(c){
  bkCourt=c;$('#bkTitle').textContent='Chặn lịch · '+c.name;
  const t=localDate(new Date());$('#bkFrom').value=t;$('#bkTo').value=t;$('#bkNote').value='';$('#bkAll').checked=true;bkTimes();
  showBlocks();$('#blockModal').classList.add('show');
}
$('#bkAll').addEventListener('change',bkTimes);
$('#bkAdd').onclick=()=>{
  const f=$('#bkFrom').value,t=$('#bkTo').value,all=$('#bkAll').checked,ft=$('#bkFT').value,tt=$('#bkTT').value;
  if(!f||!t||t<f){toast('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu');return}
  if(!all&&(!ft||!tt||tt<=ft)){toast('Giờ kết thúc phải sau giờ bắt đầu');return}
  bkCourt.blocks.push({id:uid(),reason:$('#bkReason').value,from:f,to:t,all,ft,tt,note:$('#bkNote').value.trim()});
  if(!SC.saveCourts(courts)){bkCourt.blocks.pop();toast('Không thể lưu lịch chặn.');return}
  showBlocks();renderCourts();toast('Đã thêm lịch chặn');
};
$('#bkBody').addEventListener('click',e=>{
  const b=e.target.closest('button[data-b]');if(!b)return;
  const previous=bkCourt.blocks;
  bkCourt.blocks=previous.filter(x=>x.id!==b.dataset.b);
  if(!SC.saveCourts(courts)){bkCourt.blocks=previous;showBlocks();toast('Không thể xóa lịch chặn.');return}
  showBlocks();renderCourts();
});
$('#bkClose').onclick=()=>$('#blockModal').classList.remove('show');

/* ---------- Withdraw ---------- */
const WITHDRAWALS_KEY='sc_withdrawals';
let balance=0;
const onlyDigits=s=>(s||'').replace(/\D/g,'');
function getWithdrawals(){const items=SC.read(WITHDRAWALS_KEY);return Array.isArray(items)?items:[]}
function renderWithdrawalHistory(){
  const rows=getWithdrawals().filter(item=>!item.ownerId||item.ownerId===ownerId()).slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  $('#withdrawalHistory').innerHTML=rows.map(item=>`<tr><td>${new Date(item.createdAt).toLocaleString('vi-VN')}</td><td>${esc(item.bank)}</td><td>••••${esc(String(item.account).slice(-4))}</td><td>${fmt(Number(item.amount)||0)} đ</td><td>${esc(item.status||'Đang xử lý')}</td></tr>`).join('')||'<tr><td colspan="5" class="c">Chưa có yêu cầu rút tiền.</td></tr>';
}
function renderBalance(){
  const allowed=new Set(ownedCourtIds());
  const revenue=SC.getBookings().filter(b=>b.status==='confirmed'&&allowed.has(String(b.courtId))).reduce((sum,b)=>sum+(Number(b.total)||0),0);
  const withdrawn=getWithdrawals().filter(item=>!item.ownerId||item.ownerId===ownerId()).reduce((sum,item)=>sum+(Number(item.amount)||0),0);
  balance=Math.max(0,revenue-withdrawn);
  $('#wBalance').textContent=fmt(balance)+' đ';
  $('#wMax').textContent='Tối đa '+fmt(balance)+' đ';
  renderWithdrawalHistory();
}
function setErr(inputId,errId,msg){
  $('#'+errId).textContent=msg||'';
  $('#'+inputId).classList.toggle('bad',!!msg);
}
$('#btnWithdraw').addEventListener('click',()=>{$('#wOk').hidden=true;location.hash='#withdraw'});
$('#wAmount').addEventListener('input',e=>{const d=onlyDigits(e.target.value);e.target.value=d?fmt(+d):''});
$('#wAcc').addEventListener('input',e=>{e.target.value=onlyDigits(e.target.value)});
$('#wAll').addEventListener('click',()=>{$('#wAmount').value=balance?fmt(balance):''});
$('#wForm').addEventListener('submit',e=>{
  e.preventDefault();
  const amount=+onlyDigits($('#wAmount').value);
  const bank=$('#wBank').value.trim();
  const acc=$('#wAcc').value.trim();
  const name=$('#wName').value.trim();
  let ok=true;
  if(bank.length<2){setErr('wBank','eBank','Vui lòng chọn hoặc nhập tên ngân hàng');ok=false}
  else setErr('wBank','eBank');
  if(!amount){setErr('wAmount','eAmount','Vui lòng nhập số tiền muốn rút');ok=false}
  else if(amount>balance){setErr('wAmount','eAmount','Số tiền vượt quá số dư chưa rút ('+fmt(balance)+' đ)');ok=false}
  else setErr('wAmount','eAmount');
  if(acc.length<6||acc.length>19){setErr('wAcc','eAcc','Số tài khoản gồm 6–19 chữ số');ok=false}
  else setErr('wAcc','eAcc');
  if(name.length<2){setErr('wName','eName','Vui lòng nhập tên tài khoản thụ hưởng');ok=false}
  else setErr('wName','eName');
  if(!ok) return;
  const withdrawals=getWithdrawals();
  withdrawals.unshift({id:'withdraw-'+Date.now().toString(36),ownerId:ownerId(),amount,bank,account:acc,accountName:name,createdAt:new Date().toISOString(),status:'Đang xử lý'});
  if(!SC.write(WITHDRAWALS_KEY,withdrawals)){toast('Không thể lưu yêu cầu rút tiền.');return}
  renderBalance();
  const box=$('#wOk');
  box.textContent=`Đã gửi yêu cầu rút ${fmt(amount)} đ về tài khoản ${acc} - ${name.toUpperCase()} (${bank}).`;
  box.hidden=false;
  $('#wForm').reset();
  toast('Yêu cầu rút tiền đã được gửi');
});
renderBalance();

/* ---------- Khung giờ & giá ---------- */
const DAYS=['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật'];
const KINDS={low:'Giờ thấp điểm',normal:'Giờ thường',peak:'Giờ vàng'};
const uid=()=>Math.random().toString(36).slice(2,8);
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const toMin=t=>{if(!t)return null;const a=t.split(':');return +a[0]*60+ +a[1]};
const toT=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const clone=o=>JSON.parse(JSON.stringify(o));
const r1k=n=>Math.round(n/1000)*1000;
function localDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function seedCfg(i){
  const m=[1,1.1,.9,1.2,.8][i%5], P=(a,b,c)=>({wd:r1k(a*m),we:r1k(b*m),hol:r1k(c*m)});
  const H=(n,f,t,y,mode)=>({id:uid(),name:n,from:f,to:t,yearly:y,mode:mode});
  return{
    hours:DAYS.map((_,d)=>({on:true,open:d<5?'05:30':'06:00',close:'23:00',bs:'',be:''})),
    slots:[
      {id:uid(),name:'Sáng – chiều',kind:'low',from:'05:30',to:'16:00',p:P(60000,80000,100000)},
      {id:uid(),name:'Giờ vàng tối',kind:'peak',from:'16:00',to:'21:00',p:P(110000,130000,160000)},
      {id:uid(),name:'Khuya',kind:'normal',from:'21:00',to:'23:00',p:P(80000,100000,120000)}],
    holidays:[
      H('Tết Dương lịch','2027-01-01','2027-01-01',true,'price'),
      H('Tết Nguyên đán (ước tính)','2027-02-05','2027-02-10',false,'closed'),
      H('Giải phóng miền Nam','2027-04-30','2027-04-30',true,'price'),
      H('Quốc tế Lao động','2027-05-01','2027-05-01',true,'price'),
      H('Quốc khánh','2027-09-02','2027-09-02',true,'price')],
    rules:{min:60,step:60,max:180,buffer:0,adv:30,notice:2,cancel:6,online:true,auto:false}
  };
}
const PRICING_KEY='sc_pricing';
const PRICING_BASELINE_KEY='sc_pricing_baseline';
const storedPricing=SC.read(PRICING_KEY);
const PR={saved:ownedCourts().map((court,i)=>storedPricing&&storedPricing[String(court.id)]?clone(storedPricing[String(court.id)]):seedCfg(i)),cur:0};
PR.draft=PR.saved.map(clone);
let prCourtIds=ownedCourts().map(c=>String(c.id));
function persistPricing(){
  const byCourt=SC.read(PRICING_KEY)||{};
  prCourtIds.forEach((id,index)=>{if(PR.saved[index])byCourt[id]=PR.saved[index]});
  return SC.write(PRICING_KEY,byCourt);
}
if(!persistPricing())toast('Không thể khởi tạo cấu hình giờ và giá.');
function pricingBaselineMap(){return readOwnerMap(PRICING_BASELINE_KEY)}
function baselineForCourt(index){
  const court=courts.find(item=>String(item.id)===prCourtIds[index]);if(!court)return {};
  const baseline=pricingBaselineMap(),id=String(court.id);
  if(!baseline[id]){
    baseline[id]={};
    (PR.saved[index]&&PR.saved[index].slots||[]).forEach(slot=>{baseline[id][String(slot.id)]={...slot.p}});
    if(!SC.write(PRICING_BASELINE_KEY,baseline))toast('Không thể lưu giá gốc ban đầu của sân.');
  }
  return baseline[id];
}
function resetPricingBaseline(index){
  const court=courts.find(item=>String(item.id)===prCourtIds[index]);if(!court)return;
  const baseline=pricingBaselineMap(),values={};
  (PR.saved[index]&&PR.saved[index].slots||[]).forEach(slot=>{values[String(slot.id)]={...slot.p}});
  baseline[String(court.id)]=values;
  if(!SC.write(PRICING_BASELINE_KEY,baseline))toast('Không thể đồng bộ giá gốc sau khi khôi phục.');
}
ownedCourts().forEach((_,index)=>baselineForCourt(index));
const cur=()=>PR.draft[PR.cur];
const isDirty=()=>JSON.stringify(PR.draft[PR.cur])!==JSON.stringify(PR.saved[PR.cur]);
function holidayOf(c,ds){return c.holidays.find(h=>{let a=h.from,b=h.to||h.from,d=ds;if(!a)return false;if(h.yearly){a=a.slice(5);b=b.slice(5);d=d.slice(5)}return d>=a&&d<=b})}

function prHours(){
  $('#prHours').innerHTML=cur().hours.map((h,i)=>`<tr${h.on?'':' style="opacity:.55"'}><td class="c">${DAYS[i]}</td><td class="c"><label class="sw"><input type="checkbox" data-t="h" data-i="${i}" data-f="on"${h.on?' checked':''}><i></i></label></td>`
    +['open','close','bs','be'].map(f=>`<td><input type="time" class="cin" data-t="h" data-i="${i}" data-f="${f}" value="${h[f]}"${h.on?'':' disabled'}></td>`).join('')+`<td class="c" id="ht${i}"></td></tr>`).join('');
}
function prSlots(){
  const c=cur(),ip=(s,f,ty)=>`<td><input type="${ty}" class="cin" data-t="s" data-i="${s.id}" data-f="${f}" value="${esc(s[f])}"></td>`;
  $('#prSlots').innerHTML=c.slots.map((s,i)=>`<tr><td class="num">${i+1}</td>${ip(s,'name','text')}<td><select class="sel" data-t="s" data-i="${s.id}" data-f="kind">${Object.keys(KINDS).map(k=>`<option value="${k}"${k===s.kind?' selected':''}>${KINDS[k]}</option>`).join('')}</select></td>${ip(s,'from','time')}${ip(s,'to','time')}`
    +['wd','we','hol'].map(f=>`<td><div class="price-cell"><input class="cin pin" inputmode="numeric" placeholder="0" data-t="p" data-i="${s.id}" data-f="${f}" value="${s.p[f]?fmt(s.p[f]):''}"><span class="price-delta" data-price-delta="${s.id}" data-price-field="${f}" hidden></span></div></td>`).join('')
    +`<td class="c"><button class="ibtn" data-del="s" data-i="${s.id}" title="Xóa khung giá"><svg><use href="#i-trash"/></svg></button></td></tr>`).join('')
    ||'<tr><td colspan="9" class="c s41">Chưa có khung giá. Bấm "Thêm khung giá" để bắt đầu.</td></tr>';
}
function prHols(){
  const c=cur(),ip=(h,f)=>`<td><input type="${f==='name'?'text':'date'}" class="cin" data-t="v" data-i="${h.id}" data-f="${f}" value="${esc(h[f])}"></td>`;
  $('#prHols').innerHTML=c.holidays.map((h,i)=>`<tr><td class="num">${i+1}</td>${ip(h,'name')}${ip(h,'from')}${ip(h,'to')}<td class="c"><label class="sw"><input type="checkbox" data-t="v" data-i="${h.id}" data-f="yearly"${h.yearly?' checked':''}><i></i></label></td>`
    +`<td><select class="sel" data-t="v" data-i="${h.id}" data-f="mode"><option value="price"${h.mode==='price'?' selected':''}>Áp dụng giá ngày lễ</option><option value="closed"${h.mode==='closed'?' selected':''}>Đóng cửa</option></select></td>`
    +`<td class="c"><button class="ibtn" data-del="v" data-i="${h.id}" title="Xóa"><svg><use href="#i-trash"/></svg></button></td></tr>`).join('')
    ||'<tr><td colspan="7" class="c s41">Chưa có ngày lễ nào.</td></tr>';
}
function prRules(){
  const r=cur().rules;
  const S=(f,l,fn)=>`<select class="sel" data-t="r" data-f="${f}">${l.map(x=>`<option value="${x}"${x===r[f]?' selected':''}>${fn(x)}</option>`).join('')}</select>`;
  const F=(lb,h,html)=>`<div class="fld"><label>${lb}</label>${html}<small class="h">${h}</small></div>`;
  const mn=x=>x+' phút',hr=x=>x?x+' giờ':'Không giới hạn';
  const T=(lb,f)=>`<div class="toggle">${lb}<label class="sw"><input type="checkbox" data-t="r" data-f="${f}"${r[f]?' checked':''}><i></i></label></div>`;
  $('#prRules').innerHTML='<div class="f2">'
    +F('Thời lượng tối thiểu','Ngắn nhất cho một lượt đặt',S('min',[30,60,90,120],mn))
    +F('Bước đặt','Mốc giờ bắt đầu và thời lượng tăng theo bước này',S('step',[30,60,90,120],mn))
    +F('Thời lượng tối đa','Dài nhất cho một lượt đặt',S('max',[60,90,120,180,240,300,360],mn))
    +F('Đệm giữa các lượt','Thời gian dọn sân giữa hai lượt',S('buffer',[0,5,10,15,30],x=>x?x+' phút':'Không có'))
    +F('Đặt trước tối đa','Khách chỉ đặt được trong khoảng này',S('adv',[7,14,30,60,90],x=>x+' ngày'))
    +F('Đặt trước tối thiểu','Chặn đặt sát giờ',S('notice',[0,1,2,3,6,12,24],hr))
    +F('Hủy miễn phí trước','Sau mốc này tính phí theo chính sách',S('cancel',[0,2,6,12,24,48],x=>x?x+' giờ':'Không hỗ trợ'))
    +'</div>'+T('Nhận đặt sân trên website','online')+T('Tự động xác nhận đơn đặt','auto');
}
function prValidate(c){
  const er=[],wn=[];
  c.hours.forEach((h,i)=>{if(!h.on)return;const o=toMin(h.open),e=toMin(h.close);
    if(o==null||e==null||e<=o){er.push(`${DAYS[i]}: giờ đóng cửa phải sau giờ mở cửa`);return}
    if(h.bs||h.be){const a=toMin(h.bs),b=toMin(h.be);if(a==null||b==null||b<=a||a<o||b>e)er.push(`${DAYS[i]}: giờ nghỉ giữa ca không hợp lệ`)}});
  const sl=[...c.slots].sort((a,b)=>(toMin(a.from)||0)-(toMin(b.from)||0));
  sl.forEach((s,i)=>{const a=toMin(s.from),b=toMin(s.to),nm=s.name.trim()||'Khung giá';
    if(!s.name.trim())er.push('Có khung giá chưa nhập tên');
    if(a==null||b==null||b<=a)er.push(`"${esc(nm)}": giờ kết thúc phải sau giờ bắt đầu`);
    else if(i&&toMin(sl[i-1].to)>a)er.push(`"${esc(sl[i-1].name)}" và "${esc(nm)}" bị chồng giờ`);
    if(!s.p.wd||!s.p.we||!s.p.hol)wn.push(`"${esc(nm)}" chưa nhập đủ giá`)});
  c.holidays.forEach(h=>{if(!h.name.trim()||!h.from)er.push('Ngày lễ thiếu tên hoặc ngày bắt đầu');else if(h.to&&h.to<h.from)er.push(`"${esc(h.name)}": ngày kết thúc trước ngày bắt đầu`)});
  if(c.rules.max<c.rules.min)er.push('Thời lượng tối đa phải lớn hơn hoặc bằng tối thiểu');
  if(!er.length){
    if(!c.slots.length)wn.push('Chưa có khung giá nào');
    else c.hours.forEach((h,i)=>{if(!h.on)return;let gap=false;for(let t=toMin(h.open);t<toMin(h.close);t+=30)if(!c.slots.some(s=>t>=toMin(s.from)&&t<toMin(s.to)))gap=true;if(gap)wn.push(`${DAYS[i]}: có giờ hoạt động chưa nằm trong khung giá nào`)});
  }
  if(ownedCourts()[PR.cur].status!=='on')wn.push('Sân đang bảo trì, khách chưa thể đặt dù đã cấu hình');
  return{er:er,wn:[...new Set(wn)]};
}
const DAY_SHORT = ['T2','T3','T4','T5','T6','T7','CN'];

function groupDayRanges(hours) {
  const groups = [];
  let start = 0;

  const signature = h => JSON.stringify(
    h.on
      ? [true, h.open, h.close, h.bs, h.be]
      : [false]
  );

  for (let i = 1; i <= hours.length; i++) {
    if (i < hours.length &&
        signature(hours[i]) === signature(hours[start])) {
      continue;
    }

    const h = hours[start];
    const label = start === i - 1
      ? DAY_SHORT[start]
      : `${DAY_SHORT[start]}–${DAY_SHORT[i - 1]}`;

    const time = h.on
      ? `${h.open}–${h.close}${h.bs && h.be ? ` (nghỉ ${h.bs}–${h.be})` : ''}`
      : 'Nghỉ';

    groups.push(`${label}: ${time}`);
    start = i;
  }

  return groups;
}
function prRefresh(){
  const c=cur(),cc=ownedCourts()[PR.cur],r=c.rules;
  $('#prStatus').innerHTML=`<span class="pill ${cc.status==='on'?'green':'gray'}">${cc.status==='on'?'Đang hoạt động':'Đang bảo trì'}</span>`;
  $('#prDirty').innerHTML=isDirty()?'<span class="pill amber">Có thay đổi chưa lưu</span>':'';
  c.hours.forEach((h,i)=>{const o=toMin(h.open),e=toMin(h.close),a=toMin(h.bs),b=toMin(h.be);
    const m=h.on&&o!=null&&e>o?e-o-(a!=null&&b>a?b-a:0):0,el=$('#ht'+i);
    if(el)el.textContent=h.on?(m/60).toFixed(1).replace('.',',').replace(',0','')+' giờ':'Nghỉ'});
  const scheduleText = groupDayRanges(c.hours).join('<br> <br>');
  const ps=c.slots.flatMap(s=>[s.p.wd,s.p.we,s.p.hol]).filter(x=>x>0);
  $('#prSum').innerHTML=[
  ['i-clock','Lịch hoạt động',scheduleText,'Tổng hợp theo từng ngày có cấu hình giống nhau'],
  ['i-layers','Khung giá',c.slots.length,c.slots.filter(s=>s.kind==='peak').length+' khung giờ vàng'],
  ['i-dollar','Giá / giờ',ps.length?fmt(Math.min(...ps))+' – '+fmt(Math.max(...ps)):'—','Đơn vị: đ'],
  ['i-cal','Ngày lễ',c.holidays.length,c.holidays.filter(h=>h.mode==='closed').length+' ngày đóng cửa'],
  ['i-box','Bước đặt',r.step+' phút','Tối thiểu '+r.min+' phút']
  ].map(x=>`<div><small><svg><use href="#${x[0]}"/></svg>${x[1]}</small><b>${x[2]}</b><span>${x[3]}</span></div>`).join('');
  /* dải khung giờ */
  const act=c.hours.filter(h=>h.on&&toMin(h.open)!=null);
  let lo=act.length?Math.min(...act.map(h=>toMin(h.open))):300,hi=act.length?Math.max(...act.map(h=>toMin(h.close)||0)):1380;
  lo=Math.floor(lo/60)*60;hi=Math.ceil(hi/60)*60;if(hi<=lo)hi=lo+60;
  const sp=hi-lo;
  $('#prTl').innerHTML=c.slots.map(s=>{const a=toMin(s.from),b=toMin(s.to);if(a==null||b==null||b<=a)return'';const L=Math.max(a,lo),R=Math.min(b,hi);if(R<=L)return'';
    return`<i class="k-${s.kind}" style="left:${(L-lo)/sp*100}%;width:${(R-L)/sp*100}%" title="${esc(s.name)} ${s.from}–${s.to}">${esc(s.name)}</i>`}).join('');
  let tk='';for(let t=lo;t<=hi;t+=120)tk+=`<span style="left:${(t-lo)/sp*100}%">${Math.floor(t/60)}h</span>`;
  $('#prTx').innerHTML=tk;
  /* mốc giờ & thời lượng hợp lệ */
  const o0=toMin(c.hours[0].open),e0=toMin(c.hours[0].close),st=[],du=[];
  if(o0!=null&&e0!=null)for(let t=o0;t+r.min<=e0;t+=r.step)st.push(toT(t));
  for(let d=r.min;d<=r.max;d+=r.step)du.push(d);
  $('#rStarts').innerHTML=st.map(t=>`<span>${t}</span>`).join('')||'—';
  $('#rDurs').innerHTML=du.map(d=>`<span>${d} phút</span>`).join('')||'—';
  /* cảnh báo */
  const v=prValidate(c),msgs=v.er.length?v.er:v.wn,w=$('#prWarn');
  w.hidden=!msgs.length;w.className='alert'+(v.er.length?' err':'');
  w.innerHTML=`<div class="ic"><svg><use href="#i-clock"/></svg></div><div><b>${v.er.length?'Cần sửa trước khi lưu':'Lưu ý cấu hình'}</b><span>${msgs.join('<br>')}</span></div>`;
  pvFill();pvCalc();renderPricingDeltas();
}
function renderPricingDeltas(){
  const baseline=baselineForCourt(PR.cur),slots=cur().slots,changes=[];
  const percent=value=>`${Math.round(value*10)/10}`.replace('.',',');
  $$('[data-price-delta]').forEach(badge=>{
    const slot=slots.find(item=>String(item.id)===badge.dataset.priceDelta),field=badge.dataset.priceField;
    if(!slot)return;
    const current=Number(slot.p[field])||0,base=Number(baseline[String(slot.id)]&&baseline[String(slot.id)][field])||0;
    if(current===base){badge.hidden=true;return}
    badge.hidden=false;
    if(base===0&&current>0){badge.className='price-delta is-new';badge.textContent='Mới';changes.push({kind:'new',pct:0});return}
    const pct=base===0?0:((current-base)/base)*100,rounded=Math.round(pct*10)/10;
    badge.className=`price-delta ${pct>0?'is-up':'is-down'}`;
    badge.textContent=`${pct>0?'▲':'▼'} ${pct>0?'+':''}${percent(rounded)}%`;
    changes.push({kind:pct>0?'up':'down',pct:Math.abs(pct)});
  });
  const summary=$('#prPriceSummary');
  if(!changes.length){summary.hidden=true;summary.textContent='';return}
  const ups=changes.filter(item=>item.kind==='up').map(item=>item.pct),downs=changes.filter(item=>item.kind==='down').map(item=>item.pct);
  const parts=[`Đã điều chỉnh ${changes.length} ô giá`];
  if(ups.length)parts.push(`tăng tối đa +${percent(Math.max(...ups))}%`);
  if(downs.length)parts.push(`giảm tối đa -${percent(Math.max(...downs))}%`);
  const fresh=changes.filter(item=>item.kind==='new').length;
  if(fresh)parts.push(`${fresh} ô giá mới`);
  summary.textContent=parts.join(' · ');summary.hidden=false;
}
function pvFill(){
  const c=cur(),r=c.rules,ds=$('#pvDate').value,wd=ds?(new Date(ds+'T00:00').getDay()+6)%7:0,h=c.hours[wd];
  const o=toMin(h.open),e=toMin(h.close),ps=$('#pvStart').value,pd=$('#pvDur').value;
  let a='',b='';
  if(o!=null&&e!=null)for(let t=o;t+r.min<=e;t+=r.step)a+=`<option value="${toT(t)}">${toT(t)}</option>`;
  for(let d=r.min;d<=r.max;d+=r.step)b+=`<option value="${d}">${d} phút</option>`;
  const S=$('#pvStart'),D=$('#pvDur');S.innerHTML=a;D.innerHTML=b;
  if([...S.options].some(x=>x.value===ps))S.value=ps;
  if([...D.options].some(x=>x.value===pd))D.value=pd;
}
function pvCalc(){
  const c=cur(),out=$('#pvOut'),ds=$('#pvDate').value,st=toMin($('#pvStart').value),du=+$('#pvDur').value;
  const bad=m=>{out.innerHTML=`<div class="internal"><b class="s43">Không thể đặt</b>${m}</div>`};
  if(!ds||st==null||!du)return bad('Chọn đủ ngày, giờ bắt đầu và thời lượng.');
  const td=new Date();td.setHours(0,0,0,0);
  const diff=Math.round((new Date(ds+'T00:00')-td)/864e5);
  if(diff<0)return bad('Ngày đã qua.');
  if(diff>c.rules.adv)return bad(`Vượt thời hạn đặt trước tối đa (${c.rules.adv} ngày).`);
  const nw=new Date(),nm=nw.getHours()*60+nw.getMinutes();
  if(diff===0&&st<nm+c.rules.notice*60)return bad(`Cần đặt trước tối thiểu ${c.rules.notice} giờ.`);
  const wd=(new Date(ds+'T00:00').getDay()+6)%7,hol=holidayOf(c,ds),h=c.hours[wd];
  if(hol&&hol.mode==='closed')return bad('Sân đóng cửa dịp '+esc(hol.name)+'.');
  if(!h.on)return bad(DAYS[wd]+' sân nghỉ.');
  const en=st+du,o=toMin(h.open),e=toMin(h.close),bs=toMin(h.bs),be=toMin(h.be);
  if(st<o||en>e)return bad(`Ngoài giờ hoạt động (${h.open} – ${h.close}).`);
  if(bs!=null&&be>bs&&st<be&&en>bs)return bad(`Trùng giờ nghỉ giữa ca (${h.bs} – ${h.be}).`);
  const k=hol?'hol':wd>=5?'we':'wd',kl=hol?'Ngày lễ · '+esc(hol.name):wd>=5?'Cuối tuần':'Ngày thường';
  let tot=0,cov=0,rows='';
  c.slots.forEach(s=>{const a=toMin(s.from),b=toMin(s.to);if(a==null||b==null)return;const m=Math.min(en,b)-Math.max(st,a);
    if(m>0){const v=m/60*s.p[k];tot+=v;cov+=m;rows+=`<div class="row"><span>${esc(s.name)} · ${m} phút × ${fmt(s.p[k])} đ/giờ</span><b>${fmt(v)} đ</b></div>`}});
  out.innerHTML=`<div class="row"><span>${kl}</span><span class="pill blue">${DAYS[wd]}</span></div><div class="sep"></div>${rows}`
    +(du>cov?`<div class="row t-amber">${du-cov} phút chưa có khung giá</div>`:'')
    +`<div class="sep"></div><div class="row"><b class="s19">Tạm tính ${st>=0?toT(st)+' – '+toT(en):''}</b><b class="s44">${fmt(tot)} đ</b></div>`;
}
function prRender(){
  $('#prCourt').innerHTML=ownedCourts().map((c,i)=>`<option value="${i}"${i===PR.cur?' selected':''}>${esc(c.name)}</option>`).join('');
  if(!$('#pvDate').value)$('#pvDate').value=localDate(new Date());
  prHours();prSlots();prHols();prRules();prRefresh();
}
function prEdit(e){
  const t=e.target,d=t.dataset;
  if(t.id==='pvDate'){pvFill();pvCalc();return}
  if(t.id&&t.id.startsWith('pv')){pvCalc();return}
  if(!d.t)return;
  const c=cur();let v=t.type==='checkbox'?t.checked:t.value;
  if(d.t==='p'){v=+(String(v).replace(/\D/g,'')||0);t.value=v?fmt(v):''}
  if(d.t==='h')c.hours[d.i][d.f]=v;
  else if(d.t==='s'||d.t==='p'){const s=c.slots.find(x=>x.id===d.i);if(!s)return;d.t==='p'?s.p[d.f]=v:s[d.f]=v}
  else if(d.t==='v'){const h=c.holidays.find(x=>x.id===d.i);if(h)h[d.f]=v}
  else if(d.t==='r')c.rules[d.f]=t.tagName==='SELECT'?+v:v;
  if(d.t==='h'&&d.f==='on'&&e.type==='change')prHours();
  prRefresh();
}
const prv=$('#view-pricing');
prv.addEventListener('input',prEdit);prv.addEventListener('change',prEdit);
prv.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const c=cur(),d=b.dataset;
  if(d.pt){$$('#prTabs button').forEach(x=>x.classList.toggle('active',x===b));$$('#view-pricing .tabpane').forEach(p=>p.classList.toggle('active',p.id===d.pt));return}
  if(d.del){if(!await askConfirm('Dòng này sẽ bị xóa khỏi cấu hình.',{title:'Xóa dòng?',ok:'Xóa',danger:true}))return;
  if(d.del==='s'){c.slots=c.slots.filter(x=>x.id!==d.i);prSlots()}else{c.holidays=c.holidays.filter(x=>x.id!==d.i);prHols()}
    prRefresh();return}
  if(d.ap){const s=c.hours[0];c.hours.forEach((h,i)=>{if(i&&(d.ap==='all'||i<5))Object.assign(h,{on:s.on,open:s.open,close:s.close,bs:s.bs,be:s.be})});prHours();prRefresh();toast('Đã áp dụng giờ của Thứ 2');return}
  if(b.id==='prAddSlot'){
    const last=[...c.slots].sort((a,b)=>toMin(a.to)-toMin(b.to)).pop(),a=last?toMin(last.to):(toMin(c.hours[0].open)||330);
    c.slots.push({id:uid(),name:'Khung mới',kind:'normal',from:toT(Math.min(a,1380)),to:toT(Math.min(a+60,1439)),p:{wd:0,we:0,hol:0}});
    prSlots();prRefresh();return}
  if(b.id==='prAddHol'){c.holidays.push({id:uid(),name:'Ngày lễ mới',from:localDate(new Date()),to:localDate(new Date()),yearly:false,mode:'price'});prHols();prRefresh();return}
  if(b.id==='prPctBtn'){const p=parseFloat($('#prPct').value);if(!p){toast('Nhập % cần tăng hoặc giảm');return}
    c.slots.forEach(s=>['wd','we','hol'].forEach(f=>{s.p[f]=Math.max(0,r1k(s.p[f]*(1+p/100)))}));prSlots();prRefresh();toast(`Đã ${p>0?'tăng':'giảm'} giá ${Math.abs(p)}%`)}
});
$('#prCourt').addEventListener('change',async e=>{
  const to=+e.target.value;
  if(isDirty()){
    if(!await askConfirm('Thay đổi chưa lưu của sân hiện tại sẽ bị bỏ. Tiếp tục?',{title:'Bỏ thay đổi?',ok:'Bỏ thay đổi',danger:true})){e.target.value=PR.cur;return}
    PR.draft[PR.cur]=clone(PR.saved[PR.cur]);
  }
  PR.cur=to;prRender();
});
$('#prSave').onclick=()=>{
  const c=cur(),court=ownedCourts()[PR.cur];if(prValidate(c).er.length){toast('Còn lỗi cần sửa trước khi lưu');return}
  const previous=PR.saved[PR.cur];
  const previousCourt={openHour:court.openHour,closeHour:court.closeHour,price:court.price};
  c.slots.sort((a,b)=>toMin(a.from)-toMin(b.from));PR.saved[PR.cur]=clone(c);
  const activeHours=c.hours.filter(hour=>hour.on).map(hour=>({open:toMin(hour.open),close:toMin(hour.close)}));
  if(activeHours.length){
    court.openHour=Math.floor(Math.min(...activeHours.map(hour=>hour.open))/60);
    court.closeHour=Math.ceil(Math.max(...activeHours.map(hour=>hour.close))/60);
  }
  if($('#prUpdatePublicPrice').checked){
    const weekdayPrices=c.slots.map(slot=>Number(slot.p.wd)||0).filter(price=>price>0);
    if(weekdayPrices.length)court.price=Math.min(...weekdayPrices);
  }
  const pricingSaved=persistPricing(),courtsSaved=SC.saveCourts(courts);
  if(!pricingSaved||!courtsSaved){
    PR.saved[PR.cur]=previous;
    Object.assign(court,previousCourt);
    const pricingRestored=persistPricing(),courtsRestored=SC.saveCourts(courts);
    toast(pricingRestored&&courtsRestored?'Không thể lưu cấu hình giờ, giá và thông tin sân.':'Không thể lưu thay đổi hoặc khôi phục đầy đủ dữ liệu. Vui lòng kiểm tra dung lượng trình duyệt.');
    return;
  }
  prSlots();prRefresh();toast('Đã lưu khung giờ & giá');
};
$('#prReset').onclick=()=>{if(!isDirty()){toast('Chưa có thay đổi nào');return}PR.draft[PR.cur]=clone(PR.saved[PR.cur]);resetPricingBaseline(PR.cur);prRender();toast('Đã khôi phục bản đã lưu')};
$('#prCopy').onclick=()=>{
  $('#cpCourts').innerHTML=ownedCourts().map((c,i)=>i===PR.cur?'':`<label class="ck"><input type="checkbox" value="${i}">${esc(c.name)}</label>`).join('');
  $('#cpModal').classList.add('show');$('#cpModal').setAttribute('aria-hidden','false');document.body.classList.add('modal-open');
  $('#cpClose').focus();
};
function closeCopyModal(){
  $('#cpModal').classList.remove('show');$('#cpModal').setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');
}
$('#cpCancel').onclick=closeCopyModal;
$('#cpClose').onclick=closeCopyModal;
$('#cpModal').addEventListener('click',e=>{if(e.target===$('#cpModal'))closeCopyModal()});
$('#cpSelectAll').onclick=()=>{$$('#cpCourts input[type="checkbox"]').forEach(input=>input.checked=true)};
$('#cpSelectNone').onclick=()=>{$$('#cpCourts input[type="checkbox"]').forEach(input=>input.checked=false)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#cpModal').classList.contains('show'))closeCopyModal()});
$('#cpOk').onclick=()=>{
  const tg=$$('#cpCourts input:checked').map(x=>+x.value),sc=$$('#cpSecs input:checked').map(x=>x.value);
  if(!tg.length||!sc.length){toast('Chọn nội dung và sân nhận cấu hình');return}
  const previous=tg.map(i=>({i,saved:PR.saved[i],draft:PR.draft[i]}));
  const src=cur(),mp={h:'hours',s:'slots',v:'holidays',r:'rules'};
  tg.forEach(i=>sc.forEach(k=>{[PR.saved,PR.draft].forEach(a=>{a[i][mp[k]]=clone(src[mp[k]])})}));
  if(!persistPricing()){
    previous.forEach(item=>{PR.saved[item.i]=item.saved;PR.draft[item.i]=item.draft});
    toast('Không thể lưu cấu hình đã sao chép.');return;
  }
  closeCopyModal();toast(`Đã sao chép sang ${tg.length} sân`);
};

/* ---------- Posts, notifications, tickets and owner account ---------- */
const POST_IMAGES_KEY='sc_post_images';
const OWNER_PAGE_SIZE={posts:4,news:4,notifs:5};
let editingPostId=null,editingPostImage='',ownerPostImageChanged=false,ownerNotifFilter='all';
const ownerPages={posts:1,news:1,notifs:1};
function currentPosts(){return SC.getPosts()}
function getPostImages(){
  const images=SC.read(POST_IMAGES_KEY);
  return images&&typeof images==='object'&&!Array.isArray(images)?images:{};
}
function postImageFor(id){
  const image=getPostImages()[String(id)];
  return typeof image==='string'&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(image)?image:'';
}
function postSource(p,owner){
  if(p.authorId===owner.id)return['Của tôi','mine'];
  if(p.authorRole==='system'||p.authorId==='sportcourt')return['Hệ thống','system'];
  return[p.authorRole==='owner'?'Chủ sân khác':'Khách hàng','other'];
}
function paginateItems(items,key){
  const size=OWNER_PAGE_SIZE[key]||5;
  const total=items.length;
  const totalPages=Math.max(1,Math.ceil(total/size));
  ownerPages[key]=Math.min(Math.max(1,ownerPages[key]||1),totalPages);
  const start=(ownerPages[key]-1)*size;
  return{slice:items.slice(start,start+size),page:ownerPages[key],totalPages,total,size};
}
function renderOwnerPager(el,key,meta,onChange){
  if(!el)return;
  if(!meta.total){el.hidden=true;el.innerHTML='';return}
  el.hidden=false;
  const start=meta.total?(meta.page-1)*meta.size+1:0;
  const end=Math.min(meta.total,meta.page*meta.size);
  let btns=`<button type="button" data-page="${meta.page-1}"${meta.page<=1?' disabled':''}>← Trước</button>`;
  for(let i=1;i<=meta.totalPages;i++){
    btns+=`<button type="button" class="${i===meta.page?'active':''}" data-page="${i}">${i}</button>`;
  }
  btns+=`<button type="button" data-page="${meta.page+1}"${meta.page>=meta.totalPages?' disabled':''}>Sau →</button>`;
  el.innerHTML=`<span class="owner-pager-info">Hiển thị ${start}–${end} / ${meta.total} mục · Trang ${meta.page}/${meta.totalPages}</span><div class="owner-pager-btns">${btns}</div>`;
  el.onclick=e=>{
    const btn=e.target.closest('button[data-page]');if(!btn||btn.disabled)return;
    ownerPages[key]=Number(btn.dataset.page);
    onChange();
    el.closest('.view')?.scrollIntoView({behavior:'smooth',block:'start'});
  };
}
function renderPostCard(p,owner,images){
  const own=p.authorId===owner.id,source=postSource(p,owner),storedImage=images[String(p.id)];
  const image=typeof storedImage==='string'&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(storedImage)?storedImage:'';
  return `<article class="owner-card">${image?`<img class="owner-post-thumb" src="${esc(image)}" alt="Ảnh minh họa">`:''}
    <div class="post-badges"><small class="pill ${p.kind==='news'?'blue':'gray'}">${p.kind==='news'?'Tin tức':'Cộng đồng'}</small><small class="post-source">${esc(source[0])}</small></div>
    <h3>${esc(p.title)}</h3><p>${esc(p.content)}</p><small>${esc(p.authorName||'SPORT.COURT')} · ${new Date(p.createdAt).toLocaleDateString('vi-VN')}</small>
    <div class="owner-card-actions"><button class="btn" type="button" data-read-post="${esc(p.id)}">Đọc</button>${own?`<button class="btn" type="button" data-edit-post="${esc(p.id)}">Sửa</button><button class="btn danger" type="button" data-delete-post="${esc(p.id)}">Xóa</button>`:''}</div>
  </article>`;
}
function renderNewsHeroCard(p,owner,images){
  const own=p.authorId===owner.id,source=postSource(p,owner),storedImage=images[String(p.id)];
  const image=typeof storedImage==='string'&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(storedImage)?storedImage:'';
  return `<article class="owner-hero-card">
    ${image?`<img class="owner-hero-thumb" src="${esc(image)}" alt="Ảnh minh họa">`:''}
    <div class="owner-hero-body">
      <div>
        <div class="owner-hero-top">
          <div class="post-badges"><small class="pill ${p.kind==='news'?'blue':'gray'}">${p.kind==='news'?'Tin tức':'Cộng đồng'}</small><small class="post-source">${esc(source[0])}</small></div>
          <small>${new Date(p.createdAt).toLocaleDateString('vi-VN')}</small>
        </div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.content)}</p>
      </div>
      <div class="owner-hero-foot">
        <small>Đăng bởi ${esc(p.authorName||'SPORT.COURT')}</small>
        <div class="owner-card-actions"><button class="btn" type="button" data-read-post="${esc(p.id)}">Đọc</button>${own?`<button class="btn" type="button" data-edit-post="${esc(p.id)}">Sửa</button><button class="btn danger" type="button" data-delete-post="${esc(p.id)}">Xóa</button>`:''}</div>
      </div>
    </div>
  </article>`;
}
function renderOwnerPosts(){
  const owner=SC.session(), posts=currentPosts();
  const mine=posts.filter(p=>p.authorId===owner.id);
  const query=normalizeText($('#ownerPostSearch').value),kind=$('#ownerPostKindFilter').value,images=getPostImages();
  const filtered=mine.filter(p=>(!kind||p.kind===kind)&&(!query||normalizeText([p.title,p.content,p.authorName].join(' ')).includes(query)));
  const paged=paginateItems(filtered,'posts');
  $('#ownerPosts').innerHTML=paged.slice.map(p=>renderPostCard(p,owner,images)).join('')||'<p class="subtitle">Bạn chưa có bài đăng phù hợp.</p>';
  renderOwnerPager($('#ownerPostsPager'),'posts',paged,renderOwnerPosts);
  renderOwnerNews(posts,owner,images);
}
function renderOwnerNews(posts=currentPosts(),owner=SC.session(),images=getPostImages()){
  const query=normalizeText($('#ownerNewsSearch').value),filter=$('#ownerNewsSource').value;
  const filtered=posts.filter(p=>{
    const isSystem=p.authorRole==='system'||p.authorId==='sportcourt';
    const isOwner=p.authorRole==='owner';
    const matchFilter=!filter||(filter==='system'&&isSystem)||(filter==='owner'&&isOwner)||(filter==='community'&&p.kind==='community')||(filter==='news'&&p.kind==='news');
    return matchFilter&&(!query||normalizeText([p.title,p.content,p.authorName].join(' ')).includes(query));
  });
  const paged=paginateItems(filtered,'news');
  $('#ownerNews').innerHTML=paged.slice.map(p=>renderNewsHeroCard(p,owner,images)).join('')||'<p class="subtitle">Chưa có tin tức phù hợp.</p>';
  renderOwnerPager($('#ownerNewsPager'),'news',paged,()=>renderOwnerNews());
}
function openOwnerPost(post){
  editingPostId=post?post.id:null;
  editingPostImage=post?postImageFor(post.id):'';
  ownerPostImageChanged=false;
  $('#ownerPostModalTitle').textContent=post?'Sửa bài đăng':'Tạo bài đăng';
  $('#ownerPostKind').value=post?post.kind:'news';
  $('#ownerPostTitle').value=post?post.title:'';
  $('#ownerPostContent').value=post?post.content:'';
  $('#ownerPostError').textContent='';
  $('#ownerPostImageFile').value='';
  $('#ownerPostImagePreview').src=editingPostImage;
  $('#ownerPostImageEditor').hidden=!editingPostImage;
  $('#ownerPostModal').classList.add('show');
}
function compressPostImage(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('Tệp ảnh không hợp lệ.'));
      image.onload=()=>{
        const scale=Math.min(1,800/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext('2d');
        if(!context){reject(new Error('Trình duyệt không thể xử lý ảnh.'));return}
        context.drawImage(image,0,0,canvas.width,canvas.height);
        try{resolve(canvas.toDataURL('image/jpeg',.75))}catch{reject(new Error('Không thể nén ảnh để lưu.'))}
      };
      image.src=String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
$('#ownerPostImageFile').addEventListener('change',async e=>{
  const file=e.currentTarget.files[0];e.currentTarget.value='';
  if(!file)return;
  if(!/^image\//.test(file.type)){toast('Tệp không phải hình ảnh.');return}
  if(file.size>5*1024*1024){toast('Ảnh cần nhỏ hơn 5 MB.');return}
  try{
    editingPostImage=await compressPostImage(file);ownerPostImageChanged=true;
    $('#ownerPostImagePreview').src=editingPostImage;$('#ownerPostImageEditor').hidden=false;$('#ownerPostError').textContent='';
  }catch(error){$('#ownerPostError').textContent=error.message}
});
$('#ownerPostImageRemove').onclick=()=>{
  editingPostImage='';ownerPostImageChanged=true;$('#ownerPostImagePreview').removeAttribute('src');$('#ownerPostImageEditor').hidden=true;
};
$('#ownerPostSearch').addEventListener('input',()=>{ownerPages.posts=1;renderOwnerPosts()});
$('#ownerPostKindFilter').addEventListener('change',()=>{ownerPages.posts=1;renderOwnerPosts()});
$('#ownerNewsSearch').addEventListener('input',()=>{ownerPages.news=1;renderOwnerNews()});
$('#ownerNewsSource').addEventListener('change',()=>{ownerPages.news=1;renderOwnerNews()});
$('#ownerNotifFilters').addEventListener('click',e=>{
  const button=e.target.closest('[data-notif-filter]');if(!button)return;
  ownerNotifFilter=button.dataset.notifFilter;ownerPages.notifs=1;renderOwnerNotifs();
});
function markNotifReadById(id){
  const owner=SC.session(),notifs=SC.getNotifs(),notif=notifs.find(item=>String(item.id)===String(id));
  if(!notif)return null;
  notif.readBy=Array.isArray(notif.readBy)?notif.readBy:[];
  if(!notif.readBy.includes(owner.id)){
    notif.readBy.push(owner.id);
    if(!SC.saveNotifs(notifs)){toast('Không thể cập nhật thông báo.');return null}
  }
  return notif;
}
function openNotifReader(id){
  const notif=markNotifReadById(id);
  if(!notif)return;
  $('#ownerReaderTitle').textContent=notif.title;
  $('#ownerReaderMeta').textContent=`Thông báo · ${new Date(notif.date).toLocaleString('vi-VN')}`;
  $('#ownerReaderContent').textContent=notif.content;
  $('#ownerReaderImage').removeAttribute('src');
  $('#ownerReaderImage').hidden=true;
  $('#ownerPostReader').classList.add('show');
  renderOwnerNotifs();
}
function renderOwnerNotifs(){
  const owner=SC.session(), list=SC.getNotifs().filter(n=>n.role==='all'||n.role==='owner');
  const unread=list.filter(n=>!Array.isArray(n.readBy)||!n.readBy.includes(owner.id)).length;
  $('#ownerBellDot').hidden=!unread;
  const badge=$('#ownerNotifBadge');badge.textContent=unread>99?'99+':String(unread);badge.hidden=!unread;
  $('#ownerBell').setAttribute('aria-label',unread?`Thông báo, ${unread} chưa đọc`:'Thông báo, tất cả đã đọc');
  $$('#ownerNotifFilters button').forEach(button=>button.classList.toggle('active',button.dataset.notifFilter===ownerNotifFilter));
  const visible=ownerNotifFilter==='unread'?list.filter(n=>!Array.isArray(n.readBy)||!n.readBy.includes(owner.id)):list;
  const paged=paginateItems(visible,'notifs');
  $('#ownerNotifs').innerHTML=paged.slice.map(n=>{
    const isRead=Array.isArray(n.readBy)&&n.readBy.includes(owner.id);
    return `<article class="owner-hero-card owner-notif-hero ${isRead?'is-read':'is-unread'}" data-open-notif="${esc(n.id)}" tabindex="0" role="button" aria-label="Đọc thông báo: ${esc(n.title)}">
      <div class="owner-hero-body">
        <div>
          <div class="owner-hero-top">
            <span class="notif-status-pill ${isRead?'read':'unread'}">${isRead?'Đã đọc':'Chưa đọc'}</span>
            <small>${new Date(n.date).toLocaleString('vi-VN')}</small>
          </div>
          <h3>${esc(n.title)}</h3>
          <p>${esc(n.content)}</p>
        </div>
        <div class="owner-hero-foot">
          <small>Nhấn vào thông báo để đọc chi tiết</small>
          ${isRead?'':`<div class="owner-card-actions"><button class="btn mark-read" type="button" data-read-notif="${esc(n.id)}">Đánh dấu đã đọc</button></div>`}
        </div>
      </div>
    </article>`;
  }).join('')||`<p class="subtitle">${ownerNotifFilter==='unread'?'Không còn thông báo chưa đọc.':'Chưa có thông báo.'}</p>`;
  renderOwnerPager($('#ownerNotifsPager'),'notifs',paged,renderOwnerNotifs);
}
function renderOwnerBugTickets(){
  const owner=SC.session(),status=$('#ownerTicketStatusFilter').value,tickets=SC.getTickets().filter(t=>t.type==='bug'&&t.authorId===owner.id&&(!status||ticketStatus(t)===status));
  $('#ownerBugList').innerHTML=tickets.map(renderTicketCard).join('')||'<p class="subtitle">Chưa có báo lỗi nào.</p>';
}
function renderOwnerSupportTickets(){
  const owner=SC.session(),status=$('#ownerTicketStatusFilter').value,tickets=SC.getTickets().filter(t=>t.type==='support'&&t.authorId===owner.id&&(!status||ticketStatus(t)===status));
  $('#ownerSupportList').innerHTML=tickets.map(renderTicketCard).join('')||'<p class="subtitle">Chưa có yêu cầu hỗ trợ nào.</p>';
}
function ticketStatus(ticket){
  return ticket.status==='done'?'done':['processing','in_progress'].includes(ticket.status)?'processing':'new';
}
function renderTicketCard(ticket){
  const state=ticketStatus(ticket),labels={new:'Chờ xử lý',processing:'Đang xử lý',done:'Đã giải quyết'};
  const meta=[ticket.courtName,ticket.category,ticket.priority&&`Ưu tiên: ${ticket.priority==='urgent'?'Khẩn cấp':ticket.priority==='high'?'Cao':'Bình thường'}`].filter(Boolean).join(' · ');
  return `<article class="owner-card ticket-card"><div class="ticket-card-head"><span class="ticket-status ${state}">${labels[state]}</span><small>${new Date(ticket.createdAt).toLocaleString('vi-VN')}</small></div><h3>${esc(ticket.title)}</h3>${meta?`<small>${esc(meta)}</small>`:''}<p>${esc(ticket.content)}</p></article>`;
}
function renderOwnerTicketCourts(){
  const options='<option value="">Không chọn sân cụ thể</option>'+ownedCourts().map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  ['ownerSupportCourt','ownerBugCourt'].forEach(id=>{$('#'+id).innerHTML=options});
}
function addOwnerTicket(type,title,content,details={}){
  const owner=SC.session(), tickets=SC.getTickets();
  const court=ownedCourts().find(item=>String(item.id)===String(details.courtId));
  tickets.unshift({id:uid(),type,role:'owner',authorId:owner.id,title,content,status:'new',createdAt:new Date().toISOString(),courtId:court?court.id:null,courtName:court?court.name:'',category:details.category||'',priority:details.priority||'normal'});
  if(!SC.saveTickets(tickets)){toast('Không thể lưu yêu cầu. Vui lòng thử lại.');return false}
  return true;
}
function renderOwnerProfile(){
  const owner=SC.session(), profiles=SC.read('sc_profiles')||{}, profile=profiles[owner.id]||{};
  $('#ownerName').value=profile.name||owner.name||'';
  $('#ownerEmail').value=profile.email||(/^.+@.+\..+$/.test(owner.id)?owner.id:'');
  $('#ownerPhone').value=profile.phone||(/^(0|\+84)\d{9}$/.test(owner.id)?owner.id:'');
  $('.profile .p-ava .big').textContent=(profile.name||owner.name||'C').trim().slice(0,1).toUpperCase();
  $('.profile .p-ava b').textContent=profile.name||owner.name||'Chủ sân';
  const info=$$('.profile .p-info b');
  if(info.length>=3){info[0].textContent=profile.email||'Chưa cập nhật';info[1].textContent=profile.phone||'Chưa cập nhật';info[2].textContent='Chủ sân'}
  renderOwnerAvatars(profile.name||owner.name||'Chủ sân');
}
function ownerAvatarMap(){return readOwnerMap(OWNER_AVATARS_KEY)}
function renderOwnerAvatars(name){
  const owner=SC.session(),avatar=owner&&ownerAvatarMap()[owner.id],initial=(String(name||'C').trim().split(/\s+/).map(part=>part[0]).slice(0,2).join('')||'C').toUpperCase();
  ['#ownerSidebarAvatar','#ownerHomeAvatar','#ownerAvatarPreview'].forEach(selector=>{
    const root=$(selector);if(!root)return;
    root.innerHTML='<span></span>';root.querySelector('span').textContent=initial;
    if(typeof avatar==='string'&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(avatar)){
      const image=document.createElement('img');image.src=avatar;image.alt='Ảnh đại diện';root.appendChild(image);
    }
  });
}
function compressOwnerAvatar(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('Tệp ảnh không hợp lệ.'));
      image.onload=()=>{
        const side=Math.min(image.width,image.height),canvas=document.createElement('canvas');
        canvas.width=canvas.height=Math.min(256,side);
        const context=canvas.getContext('2d');
        if(!context){reject(new Error('Trình duyệt không thể xử lý ảnh.'));return}
        const scale=canvas.width/side,sw=side,sh=side;
        context.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,0,0,canvas.width,canvas.height);
        try{resolve(canvas.toDataURL('image/jpeg',.8))}catch{reject(new Error('Không thể nén ảnh đại diện.'))}
      };
      image.src=String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
function saveOwnerAvatar(value){
  const owner=SC.session(),avatars=ownerAvatarMap();
  if(value)avatars[owner.id]=value;else delete avatars[owner.id];
  try{localStorage.setItem(OWNER_AVATARS_KEY,JSON.stringify(avatars));return true}
  catch(error){
    const quota=error&&(error.name==='QuotaExceededError'||error.code===22);
    toast(quota?'Bộ nhớ trình duyệt đã đầy, không thể lưu ảnh đại diện.':'Không thể lưu ảnh đại diện vào trình duyệt.');
    return false;
  }
}
$('#ownerAvatarFile').addEventListener('change',async e=>{
  const file=e.currentTarget.files[0];e.currentTarget.value='';if(!file)return;
  if(!/^image\//.test(file.type)){toast('Chỉ chấp nhận tệp ảnh.');return}
  try{const data=await compressOwnerAvatar(file);if(saveOwnerAvatar(data))renderOwnerProfile()}catch(error){toast(error.message)}
});
$('#ownerAvatarRemove').addEventListener('click',()=>{if(saveOwnerAvatar(''))renderOwnerProfile()});
$('#ownerFaqSearch').addEventListener('input',e=>{
  const query=normalizeText(e.target.value);
  $$('#ownerFaq details').forEach(item=>{item.hidden=!!query&&!normalizeText(item.textContent).includes(query)});
});
$('#ownerTicketStatusFilter').addEventListener('change',()=>{renderOwnerSupportTickets();renderOwnerBugTickets()});
let feedbackTab='support';
function renderFeedbackTabs(){
  $$('#ownerFeedbackTabs button').forEach(button=>button.classList.toggle('active',button.dataset.feedbackTab===feedbackTab));
  $$('[data-feedback-pane]').forEach(pane=>{pane.hidden=pane.dataset.feedbackPane!==feedbackTab});
}
$('#ownerFeedbackTabs').addEventListener('click',e=>{
  const button=e.target.closest('[data-feedback-tab]');if(!button)return;
  feedbackTab=button.dataset.feedbackTab;renderFeedbackTabs();
  const nextHash=feedbackTab==='bug'?'#bug':'#support';
  if(location.hash!==nextHash)location.hash=nextHash;
});
$('#ownerAccountMenu').addEventListener('click',e=>{
  const trigger=e.target.closest('.account-trigger');
  if(trigger){
    $('#ownerAccountMenu').classList.remove('is-open');
    trigger.setAttribute('aria-expanded','false');
    setSidebarOpen(false);location.hash='#settings';
    return;
  }
  const item=e.target.closest('[data-account-page]');if(!item)return;
  setSidebarOpen(false);
  $('#ownerAccountMenu').classList.remove('is-open');
  $('#ownerAccountMenu .account-trigger').setAttribute('aria-expanded','false');
});
$('#ownerAccountMenu').addEventListener('focusin',()=>$('#ownerAccountMenu .account-trigger').setAttribute('aria-expanded','true'));
$('#ownerAccountMenu').addEventListener('focusout',e=>{
  if(!$('#ownerAccountMenu').contains(e.relatedTarget)){
    $('#ownerAccountMenu').classList.remove('is-open');
    $('#ownerAccountMenu .account-trigger').setAttribute('aria-expanded','false');
  }
});
document.addEventListener('click',e=>{
  if(!e.target.closest('#ownerAccountMenu')){
    $('#ownerAccountMenu').classList.remove('is-open');
    $('#ownerAccountMenu .account-trigger').setAttribute('aria-expanded','false');
  }
});
$('#ownerProfileForm').addEventListener('submit',e=>{
  if(e.submitter&&e.submitter.id==='ownerPasswordSubmit')return;
  e.preventDefault();
  const session=SC.session();
  if(!session){$('#ownerProfileError').textContent='Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.';return}
  const owner=session,name=$('#ownerName').value.trim(),email=$('#ownerEmail').value.trim(),phone=$('#ownerPhone').value.replace(/\s+/g,'');
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!(/^(0\d{9}|\+84\d{9})$/.test(phone))){
    $('#ownerProfileError').textContent='Nhập họ tên, email và số điện thoại hợp lệ.';return;
  }
  const profiles=SC.read('sc_profiles')||{};
  profiles[owner.id]={...(profiles[owner.id]||{}),name,email,phone};
  if(!SC.write('sc_profiles',profiles)){toast('Không thể lưu hồ sơ.');return}
  const savedSession=SC.read('sc_user');savedSession.name=name;
  if(!SC.write('sc_user',savedSession)){toast('Không thể cập nhật phiên đăng nhập.');return}
  const users=SC.read('sc_users')||[],account=users.find(u=>u.id===owner.id);
  if(account){account.name=name;if(!SC.write('sc_users',users)){toast('Không thể cập nhật tên tài khoản.');return}}
  $('#ownerProfileError').textContent='';
  $('#ownerGreeting').textContent=`Xin chào ${name}, cùng theo dõi hoạt động sân hôm nay.`;
  renderOwnerProfile();
  toast('Đã lưu thông tin tài khoản.');
});
$('#ownerProfileForm').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches('input[type="password"]')){
    e.preventDefault();$('#ownerPasswordSubmit').click();
  }
});
$('#ownerProfileForm').addEventListener('submit',e=>{
  if(!e.submitter||e.submitter.id!=='ownerPasswordSubmit')return;
  e.preventDefault();
  const owner=SC.session(),old=$('#ownerOldPassword').value,next=$('#ownerNewPassword').value,confirm=$('#ownerConfirmPassword').value;
  if(SC.isDemo(owner.id)){ $('#ownerPasswordError').textContent='Tài khoản demo không thể đổi mật khẩu.';return }
  const users=SC.read('sc_users')||[],account=users.find(u=>u.id===owner.id);
  if(!account||account.pw!==old){$('#ownerPasswordError').textContent='Mật khẩu hiện tại không đúng.';return}
  if(next.length<6||next!==confirm){$('#ownerPasswordError').textContent='Mật khẩu mới cần ít nhất 6 ký tự và phải khớp.';return}
  account.pw=next;
  if(!SC.write('sc_users',users)){toast('Không thể lưu mật khẩu.');return}
  $('#ownerOldPassword').value=$('#ownerNewPassword').value=$('#ownerConfirmPassword').value='';
  $('#ownerPasswordError').textContent='';toast('Đã đổi mật khẩu.');
});
$('#ownerPostCreate').onclick=()=>openOwnerPost();
$('#ownerPostCancel').onclick=()=>$('#ownerPostModal').classList.remove('show');
$('#ownerPostSave').onclick=()=>{
  const title=$('#ownerPostTitle').value.trim(),content=$('#ownerPostContent').value.trim();
  if(!title||!content){$('#ownerPostError').textContent='Vui lòng nhập tiêu đề và nội dung.';return}
  const owner=SC.session(),posts=currentPosts();
  const originalPosts=clone(posts);
  let postId=editingPostId;
  if(editingPostId){
    const post=posts.find(p=>p.id===editingPostId&&p.authorId===owner.id);
    if(!post){toast('Không tìm thấy bài đăng của tài khoản.');return}
    Object.assign(post,{kind:$('#ownerPostKind').value,title,content});
  }else{
    postId=uid();posts.unshift({id:postId,kind:$('#ownerPostKind').value,title,content,authorId:owner.id,authorRole:'owner',authorName:owner.name,createdAt:new Date().toISOString()});
  }
  if(!SC.savePosts(posts)){toast('Không thể lưu bài đăng.');return}
  if(ownerPostImageChanged){
    const images={...getPostImages()};
    if(editingPostImage)images[String(postId)]=editingPostImage;else delete images[String(postId)];
    if(!SC.write(POST_IMAGES_KEY,images)){
      const restored=SC.savePosts(originalPosts);
      toast(restored?'Không thể lưu ảnh bài đăng. Đã khôi phục nội dung trước đó.':'Không thể lưu ảnh hoặc khôi phục bài đăng. Vui lòng kiểm tra dung lượng trình duyệt.');
      return;
    }
  }
  $('#ownerPostModal').classList.remove('show');renderOwnerPosts();toast('Đã lưu bài đăng.');
};
document.addEventListener('click',async e=>{
  const markRead=e.target.closest('[data-read-notif]');
  if(markRead){
    e.stopPropagation();
    if(markNotifReadById(markRead.dataset.readNotif))renderOwnerNotifs();
    return;
  }
  const openNotif=e.target.closest('[data-open-notif]');
  if(openNotif){
    openNotifReader(openNotif.dataset.openNotif);
    return;
  }
  const edit=e.target.closest('[data-edit-post]');
  if(edit){const post=currentPosts().find(p=>p.id===edit.dataset.editPost&&p.authorId===SC.session().id);if(post)openOwnerPost(post);return}
  const del=e.target.closest('[data-delete-post]');
  if(del){
    const posts=currentPosts(),post=posts.find(p=>p.id===del.dataset.deletePost&&p.authorId===SC.session().id);if(!post)return;
    if(!await askConfirm('Xóa bài đăng này?',{title:'Xóa bài đăng',ok:'Xóa',danger:true}))return;
    const originalPosts=clone(posts);
    if(!SC.savePosts(posts.filter(p=>p.id!==post.id))){toast('Không thể xóa bài đăng.');return}
    const images={...getPostImages()};
    if(Object.prototype.hasOwnProperty.call(images,String(post.id))){
      delete images[String(post.id)];
      if(!SC.write(POST_IMAGES_KEY,images)){
        const restored=SC.savePosts(originalPosts);
        toast(restored?'Không thể xóa ảnh bài đăng. Đã khôi phục nội dung.':'Không thể xóa ảnh hoặc khôi phục bài đăng.');
        return;
      }
    }
    renderOwnerPosts();toast('Đã xóa bài đăng.');return;
  }
  const read=e.target.closest('[data-read-post]');
  if(read){const post=currentPosts().find(p=>p.id===read.dataset.readPost);if(!post)return;const image=postImageFor(post.id);$('#ownerReaderTitle').textContent=post.title;$('#ownerReaderMeta').textContent=`${post.authorName||'SPORT.COURT'} · ${new Date(post.createdAt).toLocaleString('vi-VN')}`;$('#ownerReaderContent').textContent=post.content;$('#ownerReaderImage').src=image;$('#ownerReaderImage').hidden=!image;$('#ownerPostReader').classList.add('show')}
});
$('#ownerReaderClose').onclick=()=>$('#ownerPostReader').classList.remove('show');
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const openNotif=e.target.closest('[data-open-notif]');
  if(!openNotif||e.target.closest('[data-read-notif]'))return;
  e.preventDefault();openNotifReader(openNotif.dataset.openNotif);
});
$('#ownerMarkRead').onclick=()=>{
  const owner=SC.session(),all=SC.getNotifs();
  all.forEach(n=>{if(n.role==='all'||n.role==='owner'){n.readBy=Array.isArray(n.readBy)?n.readBy:[];if(!n.readBy.includes(owner.id))n.readBy.push(owner.id)}});
  if(!SC.saveNotifs(all)){toast('Không thể cập nhật thông báo.');return}renderOwnerNotifs();
};
$('#ownerSupportForm').addEventListener('submit',e=>{
  e.preventDefault();const title=$('#ownerSupportTitle').value.trim(),content=$('#ownerSupportContent').value.trim();
  if(title.length<2||content.length<5){toast('Nhập tiêu đề và nội dung hỗ trợ (ít nhất 5 ký tự).');return}
  if(!addOwnerTicket('support',title,content,{courtId:$('#ownerSupportCourt').value,category:$('#ownerSupportCategory').value,priority:$('#ownerSupportPriority').value}))return;
  e.currentTarget.reset();renderOwnerSupportTickets();toast('Đã gửi yêu cầu hỗ trợ.');
});
$('#ownerBugForm').addEventListener('submit',e=>{
  e.preventDefault();const title=$('#ownerBugTitle').value.trim(),content=$('#ownerBugContent').value.trim();
  if(title.length<2||content.length<5){toast('Nhập tiêu đề và mô tả lỗi (ít nhất 5 ký tự).');return}
  if(!addOwnerTicket('bug',title,content,{courtId:$('#ownerBugCourt').value,category:$('#ownerBugCategory').value,priority:$('#ownerBugPriority').value}))return;
  e.currentTarget.reset();renderOwnerBugTickets();toast('Đã gửi báo lỗi.');
});

/* ---------- Router ---------- */
const navMap={withdraw:'home',home:'home',courts:'courts',settings:'settings',feedback:'feedback',pricing:'pricing',posts:'posts',news:'news',notifs:'notifs'};
let activeRouteHash=location.hash||'#home';
function route(){
  let h=(location.hash||'#home').slice(1);
  if(h==='support'||h==='feedback'||h==='bug'){
    feedbackTab=h==='bug'?'bug':'support';
    h='feedback';
  }
  if(!navMap[h])h='home';
  const nextHash='#'+h;
  if(activeRouteHash==='#pricing'&&nextHash!=='#pricing'&&isDirty()&&!confirm('Bạn có thay đổi khung giờ hoặc giá chưa lưu. Rời trang và giữ thay đổi chưa lưu?')){
    location.hash=activeRouteHash;return;
  }
  activeRouteHash=nextHash;
  setSidebarOpen(false);
  $$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+h));
  $$('#nav [data-nav], #ownerAccountMenu [data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===navMap[h]));
  $('#ownerAccountMenu .account-trigger').classList.toggle('active',h==='settings'||h==='feedback');
  window.scrollTo(0,0);
  if(h==='courts')renderCourts();
  if(h==='pricing')prRender();
  if(h==='settings')renderOwnerProfile();
  if(h==='feedback'){renderFeedbackTabs();renderOwnerSupportTickets();renderOwnerBugTickets()}
  if(h==='home'){renderOwnerProfile();renderChart(+$('#yearSel').value);renderTransactions(+$('#yearSel').value)}
  if(h==='withdraw')renderBalance();
  if(h==='posts'||h==='news')renderOwnerPosts();
  if(h==='notifs')renderOwnerNotifs();
}
window.addEventListener('hashchange',route);
$('#courtSearch').addEventListener('input',renderCourts);
$('#gsearch').addEventListener('input',e=>{
  $('#courtSearch').value=e.target.value;
  if(location.hash!=='#courts')location.hash='#courts';
  else renderCourts();
});
$('#ownerBell').addEventListener('click',()=>{location.hash='#notifs'});
function setSidebarOpen(open){
  $('.app').classList.toggle('sidebar-open',open);
  $('#sidebarToggle').setAttribute('aria-expanded',String(open));
  $('#sidebarToggle').setAttribute('aria-label',open?'Đóng menu':'Mở menu');
}
$('#sidebarToggle').addEventListener('click',()=>setSidebarOpen(!$('.app').classList.contains('sidebar-open')));
$('#nav').addEventListener('click',e=>{if(e.target.closest('a'))setSidebarOpen(false)});
function reconcileOwnedCourtData(updatedCourts){
  const oldCurId=prCourtIds[PR.cur];
  const oldById=new Map(prCourtIds.map((id,index)=>[id,{saved:PR.saved[index],draft:PR.draft[index]}]));
  if(updatedCourts)courts=updatedCourts;
  const managed=ownedCourts(),stored=SC.read(PRICING_KEY)||{};
  PR.saved=managed.map((court,index)=>{
    const existing=oldById.get(String(court.id));
    return existing?existing.saved:stored[String(court.id)]?clone(stored[String(court.id)]):seedCfg(index);
  });
  PR.draft=managed.map(court=>{
    const existing=oldById.get(String(court.id));
    return existing?existing.draft:clone(PR.saved[managed.indexOf(court)]);
  });
  const currentIndex=managed.findIndex(court=>String(court.id)===oldCurId);
  PR.cur=currentIndex>=0?currentIndex:Math.min(PR.cur,Math.max(managed.length-1,0));
  prCourtIds=managed.map(court=>String(court.id));
  managed.forEach((_,index)=>baselineForCourt(index));
  renderCourts();renderOwnerTicketCourts();
  renderChart(+$('#yearSel').value);renderTransactions(+$('#yearSel').value);renderBalance();
  if(location.hash==='#pricing')prRender();
}
document.addEventListener('click',e=>{
  if($('.app').classList.contains('sidebar-open')&&!e.target.closest('.sidebar, #sidebarToggle'))setSidebarOpen(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    setSidebarOpen(false);$('#ownerAccountMenu').classList.remove('is-open');
    $('#ownerAccountMenu .account-trigger').setAttribute('aria-expanded','false');
  }
});
window.addEventListener('storage',e=>{
  if(e.key===BOOK_KEY){renderChart(+$('#yearSel').value);renderTransactions(+$('#yearSel').value);renderBalance()}
  if(e.key==='sc_notifs')renderOwnerNotifs();
  if(e.key==='sc_withdrawals')renderBalance();
  if(e.key==='sc_courts'){
    reconcileOwnedCourtData(SC.getCourts());
  }
  if(e.key===OWNER_COURTS_KEY)reconcileOwnedCourtData();
  if(e.key==='sc_pricing'){
    const stored=SC.read(PRICING_KEY)||{};
    PR.saved=ownedCourts().map((court,index)=>stored[String(court.id)]?clone(stored[String(court.id)]):PR.saved[index]||seedCfg(index));
    PR.draft=PR.saved.map(clone);
    prRender();
  }
  if(e.key===OWNER_COLUMNS_KEY){renderCourtColumnChoices();applyCourtColumns()}
  if(e.key===OWNER_AVATARS_KEY)renderOwnerProfile();
  if(e.key==='sc_posts')renderOwnerPosts();
  if(e.key===POST_IMAGES_KEY)renderOwnerPosts();
  if(e.key==='sc_tickets'){
    renderOwnerSupportTickets();renderOwnerBugTickets();
  }
});

initYearSelect();
renderCourtColumnChoices();
renderOwnerTicketCourts();
renderChart(CUR_Y);
renderTransactions(CUR_Y);
renderCourts();
const owner=SC.session();
if(owner)$('#ownerGreeting').textContent=`Xin chào ${owner.name}, cùng theo dõi hoạt động sân hôm nay.`;
renderOwnerProfile();renderOwnerPosts();renderOwnerNotifs();renderOwnerBugTickets();renderOwnerSupportTickets();
route();

/* ---------- Xử lý nút bấm (thay cho onclick trong HTML) ---------- */
const ACTIONS = {
  a3: e => { SC.logout(); },
  a5: e => { openCourt(); },
  a6: e => { renderCourts();toast('Đã tải lại'); },
  a12: e => { location.hash='#home'; }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-on]');
  if (el && ACTIONS[el.dataset.on]) ACTIONS[el.dataset.on](e);
});


