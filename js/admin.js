const revenueByYear={
  2023:[44,48,50,46,54,58,62,56,60,66,70,76],
  2024:[60,64,68,62,72,78,84,76,80,88,94,100],
  2025:[84,92,98,88,104,112,120,108,116,128,136,144],
  2026:[118,126,131,122,139,147,155,142,150,162,170,178]
};
const MIN_YEAR=2023, NOW=new Date(), CUR_Y=NOW.getFullYear(), CUR_M=NOW.getMonth()+1;
function getRevenue(y){
  const base=revenueByYear[y]||new Array(12).fill(null);
  return base.map((v,i)=>(v==null||y>CUR_Y||(y===CUR_Y&&i+1>CUR_M))?null:v);
}
const fmt=n=>Math.round(n).toLocaleString('de-DE');
const onlyDigits=s=>(s||'').replace(/\D/g,'');
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"'`\\]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;','\\':'&#92;'}[ch]));

const courts=[
 {n:"Minh Dương Badminton",o:"Nguyễn Văn A",s:"on",a:"Ng. 286 Đ. Nguyễn Xiển, Thanh Liệt, Hà Nội"},
 {n:"Phúc Long Badminton",o:"Nguyễn Văn B",s:"off",a:"P. Trần Quý Cáp, Văn Miếu - Quốc Tử Giám, Hà Nội"},
 {n:"Sân Cầu Lông City Chùa Bộc",o:"Nguyễn Văn C",s:"on",a:"Số 1 ngõ 165 Chùa Bộc, Phường Kim Liên, Hà Nội"},
 {n:"Pick & Badminton HUCE",o:"Nguyễn Văn D",s:"off",a:"72 Trần Đại Nghĩa, Phường Bạch Mai, TP Hà Nội"},
 {n:"Sân Cầu Lông Parabol",o:"Nguyễn Văn E",s:"on",a:"41 Phương Liệt, Thanh Xuân, Hà Nội"}
];
const seedDetail=[
  {phone:'0903 111 222',email:'nguyenvana@example.com',bank:'Vietcombank (VCB)',acc:'0123456789',accName:'NGUYEN VAN A',price:120000},
  {phone:'0903 333 444',email:'nguyenvanb@example.com',bank:'Techcombank (TCB)',acc:'19036543210',accName:'NGUYEN VAN B',price:100000},
  {phone:'0903 555 666',email:'nguyenvanc@example.com',bank:'MB Bank (MBB)',acc:'0987654321',accName:'NGUYEN VAN C',price:130000},
  {phone:'0903 777 888',email:'nguyenvand@example.com',bank:'BIDV',acc:'21410001234567',accName:'NGUYEN VAN D',price:90000},
  {phone:'0903 999 000',email:'nguyenvane@example.com',bank:'ACB',acc:'4567891230',accName:'NGUYEN VAN E',price:110000}
];
courts.forEach((c,i)=>{ if(!c.images) Object.assign(c,{images:[]},seedDetail[i]||{}); });

const owners=[
 {id:"CS001248",n:"Nguyễn Văn An",sn:18,pk:"Gói Pro",ph:"0903 123 456",cs:"Sân bóng đá An Phát",ex:"12/12/2026",pay:"● Đã thanh toán",pc:"green",left:"Còn 42 ngày",lc:"",av:"A",on:true,cls:""},
 {id:"CS001135",n:"Trần Thị Bích",sn:24,pk:"Gói Pro",ph:"0909 876 543",cs:"Sân tennis Bích Thư",ex:"28/12/2026",pay:"● Đã thanh toán",pc:"green",left:"Còn 56 ngày",lc:"",av:"B",on:true,cls:""},
 {id:"CS000987",n:"Lê Quốc Hùng",sn:7,pk:"Gói Starter",ph:"0905 676 901",cs:"Sân bóng đá Hùng Phát",ex:"05/10/2026",pay:"✕ Chưa thanh toán",pc:"red",left:"Quá hạn 26 ngày",lc:"t-red",av:"H",on:false,cls:"bad"},
 {id:"CS001302",n:"Phạm Minh Tuấn",sn:31,pk:"Gói Pro",ph:"0901 234 567",cs:"Sân cầu lông Tuấn Phát",ex:"16/01/2027",pay:"● Đã thanh toán",pc:"green",left:"Còn 79 ngày",lc:"",av:"T",on:true,cls:""},
 {id:"CS001089",n:"Hoàng Thị Lan",sn:12,pk:"Gói Starter",ph:"0907 654 321",cs:"Sân Pickleball Lan Anh",ex:"22/11/2026",pay:"▲ Chờ thanh toán",pc:"amber",left:"Còn 22 ngày",lc:"",av:"L",on:true,cls:"warn"},
 {id:"CS000758",n:"Vũ Đức Thành",sn:3,pk:"Gói Starter",ph:"0908 765 432",cs:"Sân tennis Thành Long",ex:"01/10/2026",pay:"✕ Chưa thanh toán",pc:"red",left:"Quá hạn 30 ngày",lc:"t-red",av:"T",on:false,cls:"bad"}
];
const history=[
 ["12/09/2026","Nguyễn Văn An","Pro - 3 tháng","13/09/2026 – 12/12/2026","1.497.000 ₫","● Đã thanh toán","green"],
 ["28/09/2026","Trần Thị Bích","Pro - 3 tháng","29/09/2026 – 28/12/2026","1.497.000 ₫","● Đã thanh toán","green"],
 ["06/10/2026","Lê Quốc Hùng","Starter - 1 tháng","06/10/2026 – 05/11/2026","249.000 ₫","✕ Chưa thanh toán","red"],
 ["18/10/2026","Phạm Minh Tuấn","Pro - 3 tháng","19/10/2026 – 18/01/2027","1.497.000 ₫","● Đã thanh toán","green"],
 ["30/10/2026","Hoàng Thị Lan","Starter - 1 tháng","23/11/2026 – 22/12/2026","249.000 ₫","▲ Chờ thanh toán","amber"],
 ["02/10/2026","Vũ Đức Thành","Starter - 1 tháng","02/10/2026 – 01/11/2026","249.000 ₫","✕ Chưa thanh toán","red"]
];

/* Toast hỗ trợ Undo */
let tt, undoFn=null;
function toast(m, onUndo){
  const t=$('#toast'), ub=$('#toastUndo');
  $('#toastMsg').textContent=m;
  undoFn=onUndo||null;
  ub.hidden=!undoFn;
  t.classList.add('show');
  clearTimeout(tt);
  tt=setTimeout(()=>{t.classList.remove('show');undoFn=null}, onUndo?5000:2200);
}
$('#toastUndo').addEventListener('click',()=>{
  if(undoFn){undoFn();undoFn=null;$('#toast').classList.remove('show');}
});
window.toast=toast;

/* Global search kết nối thực tế tới bảng sân */
$('#gsearch').addEventListener('keydown',e=>{
  if(e.key==='Enter'){
    $('#courtSearch').value=e.target.value;
    location.hash='#courts';
    renderCourts();
  }
});

/* Chart */
function renderChart(year){
  const data=getRevenue(year), vals=data.filter(v=>v!=null), has=vals.length>0;
  const maxV=has?Math.max(...vals):0, max=has?Math.max(40,Math.ceil(maxV/40)*40):160, peakIdx=has?data.indexOf(maxV):-1;
  $('#grid').innerHTML=[0,1,2,3,4].map(i=>`<div style="top:${i*25}%"><span>${Math.round(max*(1-i/4))}</span></div>`).join('');
  $('#bars').innerHTML=data.map((v,i)=>v==null?`<div class="s13"></div>`:`<div class="bar ${i===peakIdx?'max':''} s14" data-h="${v/max*100}"><em>${v}</em></div>`).join('');
  $('#xl').innerHTML=data.map((_,i)=>`<span>T${i+1}</span>`).join('');
  $('#chartEmpty').hidden=has;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{$$('#bars .bar').forEach(b=>b.style.height=b.dataset.h+'%')}));
  const sum=vals.reduce((a,b)=>a+b,0);
  $('#kTotal').textContent=fmt(sum*1e6)+' đ';
  $('#kTotalSub').textContent=has?`Tổng cộng ${vals.length} tháng có doanh thu`:'Chưa có doanh thu';
  $('#kAvg').textContent=has?fmt(sum*1e6/vals.length)+' đ':'0 đ';
  $('#kAvgSub').textContent=has?`Bình quân ${vals.length} tháng có số liệu`:'Chưa có doanh thu';
  const peakSub=$('#kPeakSub');
  if(!has){$('#kPeak').textContent='—';peakSub.textContent='Chưa có doanh thu';peakSub.className='';}
  else{
    $('#kPeak').textContent=`Tháng ${peakIdx+1} · ${maxV} triệu`;
    const prev=peakIdx>0?data[peakIdx-1]:null;
    if(prev){const pct=(maxV-prev)/prev*100;peakSub.textContent=`${pct>=0?'+':''}${pct.toFixed(1).replace('.',',')}% so với tháng ${peakIdx}`;peakSub.className=pct>=0?'up':'t-red';}
    else{peakSub.textContent='Tháng đầu có số liệu';peakSub.className='';}
  }
}
function initYearSelect(){
  const sel=$('#yearSel'); let html='';
  for(let y=CUR_Y;y>=MIN_YEAR;y--) html+=`<option value="${y}">Năm ${y}</option>`;
  sel.innerHTML=html; sel.value=CUR_Y;
  sel.addEventListener('change',e=>renderChart(+e.target.value));
}

/* Courts */
function renderCourts(){
  const q=($('#courtSearch').value||'').toLowerCase();
  const list=courts.filter(c=>(c.n+c.o+c.a).toLowerCase().includes(q));
  $('#courtBody').innerHTML=list.map((c,i)=>`
    <tr>
      <td class="num">${i+1}</td>
      <td><b>${esc(c.n)}</b></td>
      <td class="c">${esc(c.o)}</td>
      <td class="c"><span class="pill ${c.s==='on'?'green':'amber'}">${c.s==='on'?'● Đang hoạt động':'▲ Đang bảo trì'}</span></td>
      <td>${esc(c.a)}</td>
      <td class="c"><button class="menu" data-id="${courts.indexOf(c)}" aria-haspopup="menu" title="Thao tác">≡</button></td>
    </tr>`).join('');
  $('#courtTotal').textContent=list.length;
}

/* Owners */
function renderOwners(){
  const st=$('#ownerStatus').value;
  const shown=owners.filter(o=>st==='all'||(st==='on')===o.on);
  $('#ownerCount').textContent=`${shown.length} chủ sân hiển thị`;
  $('#ownerCards').innerHTML=shown.map(o=>`
   <div class="oc ${o.cls}" data-on="a15">
     <div class="top"><span># ${o.id}</span><span class="pill ${o.on?'green':'red'}">${o.on?'● Đang hoạt động':'✕ Ngừng hoạt động'}</span></div>
     <h4>${o.n}</h4>
     <div class="meta"><span><svg><use href="#i-court"/></svg>${o.sn} sân</span><span><svg><use href="#i-dollar"/></svg>${o.pk}</span></div>
     <div class="r"><span>Liên hệ</span><b>${o.ph}</b></div>
     <div class="r"><span>Cơ sở</span><b>${o.cs}</b></div>
     <div class="r"><span>Hết hạn</span><b>${o.ex}</b></div>
     <div class="r"><span>Thanh toán</span><span class="pill ${o.pc}">${o.pay}</span></div>
     <div class="foot"><span class="${o.lc} s15">${o.left}</span><span class="av">${o.av}</span></div>
   </div>`).join('');
  $('#histBody').innerHTML=history.map(h=>`<tr><td>${h[0]}</td><td><b>${h[1]}</b></td><td>${h[2]}</td><td>${h[3]}</td><td>${h[4]}</td><td><span class="pill ${h[6]}">${h[5]}</span></td></tr>`).join('');
}

/* Detail Tabs */
$$('#dtabs button').forEach(b=>b.onclick=()=>{
  $$('#dtabs button').forEach(x=>x.classList.toggle('active',x===b));
  $$('.tabpane').forEach(p=>p.classList.toggle('active',p.id===b.dataset.tab));
});

/* Withdraw */
let balance=328500000;
function renderBalance(){$('#wBalance').textContent=fmt(balance)+' đ';$('#wMax').textContent='Tối đa '+fmt(balance)+' đ';}
function setErr(id,errId,msg){$('#'+errId).textContent=msg||'';$('#'+id).classList.toggle('bad',!!msg);}
$('#btnWithdraw').addEventListener('click',()=>{$('#wOk').hidden=true;location.hash='#withdraw'});
$('#wAmount').addEventListener('input',e=>{const d=onlyDigits(e.target.value);e.target.value=d?fmt(+d):''});
$('#wAcc').addEventListener('input',e=>{e.target.value=onlyDigits(e.target.value)});
$('#wAll').addEventListener('click',()=>{$('#wAmount').value=balance?fmt(balance):''});
$('#wForm').addEventListener('submit',e=>{
  e.preventDefault();
  const amount=+onlyDigits($('#wAmount').value), bank=$('#wBank').value.trim(), acc=$('#wAcc').value.trim(), name=$('#wName').value.trim();
  let ok=true;
  if(bank.length<2){setErr('wBank','eBank','Vui lòng chọn hoặc nhập tên ngân hàng');ok=false}else setErr('wBank','eBank');
  if(!amount){setErr('wAmount','eAmount','Vui lòng nhập số tiền muốn rút');ok=false}
  else if(amount>balance){setErr('wAmount','eAmount','Số tiền vượt quá số dư ('+fmt(balance)+' đ)');ok=false}else setErr('wAmount','eAmount');
  if(acc.length<6||acc.length>19){setErr('wAcc','eAcc','Số tài khoản gồm 6–19 chữ số');ok=false}else setErr('wAcc','eAcc');
  if(name.length<2){setErr('wName','eName','Vui lòng nhập tên tài khoản thụ hưởng');ok=false}else setErr('wName','eName');
  if(!ok) return;
  balance-=amount; renderBalance();
  const box=$('#wOk'); box.textContent=`Đã gửi yêu cầu rút ${fmt(amount)} đ về tài khoản ${acc} - ${name.toUpperCase()} (${bank}).`; box.hidden=false;
  $('#wForm').reset(); toast('Yêu cầu rút tiền đã được gửi');
});
renderBalance();

/* Court Form + Images */
const MAX_IMG=10, MAX_MB=5;
let courtImages=[], editing=null, menuId=null, delId=null;
function renderImages(){
  const grid=$('#imgGrid'); grid.textContent='';
  courtImages.forEach((it,i)=>{
    const d=document.createElement('div'); d.className='img-item'+(i===0?' cover':'');
    const img=document.createElement('img'); img.src=it.url; img.alt='Ảnh sân '+(i+1); d.appendChild(img);
    if(i===0){const b=document.createElement('span');b.className='badge';b.textContent='Ảnh đại diện';d.appendChild(b)}
    else{const s=document.createElement('button');s.type='button';s.className='st';s.title='Đặt làm ảnh đại diện';s.textContent='★';s.dataset.act='cover';s.dataset.i=i;d.appendChild(s)}
    const x=document.createElement('button');x.type='button';x.className='x';x.title='Xóa ảnh';x.textContent='×';x.dataset.act='del';x.dataset.i=i;d.appendChild(x);
    grid.appendChild(d);
  });
  $('#imgCount').textContent=courtImages.length+'/'+MAX_IMG+' ảnh';
}
function addImages(files){
  let msg='';
  for(const f of files){
    if(!/^image\/(jpeg|png|webp)$/.test(f.type)){msg='Chỉ chấp nhận ảnh JPG, PNG hoặc WebP';continue}
    if(f.size>MAX_MB*1024*1024){msg='Ảnh "'+f.name+'" vượt quá '+MAX_MB+'MB';continue}
    if(courtImages.length>=MAX_IMG){msg='Tối đa '+MAX_IMG+' ảnh';break}
    courtImages.push({file:f,url:URL.createObjectURL(f)});
  }
  $('#eCImg').textContent=msg; renderImages();
}
function clearImages(){courtImages.forEach(i=>URL.revokeObjectURL(i.url));courtImages=[];$('#eCImg').textContent='';renderImages();}
const dz=$('#dz'),imgInput=$('#cImgInput');
dz.addEventListener('click',()=>imgInput.click());
dz.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();imgInput.click()}});
imgInput.addEventListener('change',e=>{addImages(e.target.files);e.target.value=''});
['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
dz.addEventListener('drop',e=>addImages(e.dataTransfer.files));
$('#imgGrid').addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(!b)return;
  const i=+b.dataset.i;
  if(b.dataset.act==='del'){URL.revokeObjectURL(courtImages[i].url);courtImages.splice(i,1)}
  else{const [it]=courtImages.splice(i,1);courtImages.unshift(it)}
  $('#eCImg').textContent='';renderImages();
});
renderImages();

function setFormMode(edit){
  $('#cTitle').textContent=edit?'Sửa thông tin sân':'Thêm sân mới';
  $('#cSub').textContent=edit?'Cập nhật thông tin chủ sân, sân và ảnh sân.':'Nhập thông tin chủ sân và sân để đăng ký vào hệ thống.';
  $('#cCrumb').textContent=edit?'Sửa thông tin':'Thêm mới';
  $('#cSubmit').textContent=edit?'Lưu thay đổi':'Lưu sân';
}
window.openNewCourt=()=>{
  editing=null;setFormMode(false);clearImages();$('#cForm').reset();
  ['cOwner','cPhone','cEmail','cName','cAddr','cPrice','cBank','cAcc'].forEach(id=>setErr(id,'e'+id.charAt(0).toUpperCase()+id.slice(1)));
  location.hash='#court-new';
};
function openEditCourt(idx){
  const c=courts[idx]; if(!c) return;
  editing=c; clearImages(); $('#cForm').reset();
  const set=(id,val)=>{$('#'+id).value=val==null?'':val;setErr(id,'e'+id.charAt(0).toUpperCase()+id.slice(1))};
  set('cOwner',c.o);set('cPhone',c.phone);set('cEmail',c.email);set('cName',c.n);set('cAddr',c.a);
  set('cPrice',c.price?fmt(c.price):'');set('cBank',c.bank);set('cAcc',c.acc);
  $('#cAccName').value=c.accName||'';
  (c.images||[]).forEach(f=>courtImages.push({file:f,url:URL.createObjectURL(f)}));
  renderImages(); setFormMode(true); location.hash='#court-new';
}
$('#cPrice').addEventListener('input',e=>{const d=onlyDigits(e.target.value);e.target.value=d?fmt(+d):''});
$('#cAcc').addEventListener('input',e=>{e.target.value=onlyDigits(e.target.value)});
$('#cPhone').addEventListener('input',e=>{e.target.value=e.target.value.replace(/[^\d+\s]/g,'')});
$('#cForm').addEventListener('submit',e=>{
  e.preventDefault();
  const v=id=>$('#'+id).value.trim();
  const owner=v('cOwner'),phone=v('cPhone'),email=v('cEmail'),name=v('cName'),addr=v('cAddr'),bank=v('cBank'),acc=v('cAcc'),accName=v('cAccName'),price=+onlyDigits(v('cPrice'));
  let ok=true;
  const check=(cond,id,msg)=>{setErr(id,'e'+id.charAt(0).toUpperCase()+id.slice(1),cond?'':msg);if(!cond)ok=false};
  check(owner.length>=2,'cOwner','Vui lòng nhập họ tên chủ sân');
  check(/^(0|\+84)\d{9}$/.test(phone.replace(/\s/g,'')),'cPhone','Số điện thoại không hợp lệ');
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'cEmail','Email không hợp lệ');
  check(name.length>=2,'cName','Vui lòng nhập tên sân');
  check(addr.length>=5,'cAddr','Vui lòng nhập địa chỉ sân');
  check(price>0,'cPrice','Vui lòng nhập giá sân lớn hơn 0');
  check(bank.length>=2,'cBank','Vui lòng chọn hoặc nhập tên ngân hàng');
  check(acc.length>=6&&acc.length<=19,'cAcc','Số tài khoản gồm 6–19 chữ số');
  if(!ok) return;
  const data={n:name,o:owner,a:addr,phone,email,bank,acc,accName:(accName||owner).toUpperCase(),price,images:courtImages.map(i=>i.file)};
  if(editing) Object.assign(editing,data); else courts.push(Object.assign({s:'on'},data));
  clearImages(); renderCourts(); location.hash='#courts';
  toast((editing?'Đã cập nhật sân "':'Đã thêm sân "')+name+'"');
  editing=null; setFormMode(false);
});

/* Pop-up menu & Xóa có Hoàn tác (Undo) */
const pop=$('#menuPop');
function closeMenu(){pop.hidden=true;menuId=null}
$('#courtBody').addEventListener('click',e=>{
  const b=e.target.closest('button.menu'); if(!b) return;
  e.stopPropagation();
  if(!pop.hidden && menuId===b.dataset.id){closeMenu();return}
  menuId=b.dataset.id; pop.hidden=false;
  const r=b.getBoundingClientRect();
  pop.style.top=(r.bottom+6)+'px';
  pop.style.left=Math.max(8,r.right-pop.offsetWidth)+'px';
});
document.addEventListener('click',e=>{if(!pop.contains(e.target)) closeMenu()});
window.addEventListener('scroll',closeMenu,true);
window.addEventListener('resize',closeMenu);
pop.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]'); if(!a) return;
  const id=+menuId; closeMenu();
  if(a.dataset.act==='edit') openEditCourt(id); else askDelete(id);
});
function askDelete(id){
  delId=id;
  $('#delText').textContent='Bạn có chắc chắn muốn xóa sân "'+courts[id].n+'"? Bạn có thể hoàn tác trong 5 giây sau khi xóa.';
  $('#delModal').hidden=false; $('#delOk').focus();
}
function closeDel(){$('#delModal').hidden=true;delId=null}
$('#delCancel').addEventListener('click',closeDel);
$('#delModal').addEventListener('click',e=>{if(e.target.id==='delModal') closeDel()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();closeDel()}});
$('#delOk').addEventListener('click',()=>{
  if(delId==null) return;
  const idx=delId, removed=courts.splice(idx,1)[0];
  closeDel(); renderCourts();
  toast('Đã xóa sân "'+removed.n+'"', ()=>{courts.splice(idx,0,removed);renderCourts();toast('Đã hoàn tác xóa sân')});
});

/* Xuất Excel */
function exportExcel(){
  const head=['Họ tên chủ sân','Số điện thoại','Email','Tên sân','Địa chỉ','Giá sân (đ/giờ)'];
  const rows=courts.map(c=>[c.o||'',c.phone||'',c.email||'',c.n||'',c.a||'',c.price||0]);
  const fname='danh-sach-san-'+new Date().toISOString().slice(0,10);
  if(window.XLSX){
    const ws=XLSX.utils.aoa_to_sheet([head,...rows]);
    ws['!cols']=[{wch:22},{wch:16},{wch:28},{wch:30},{wch:50},{wch:16}];
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Danh sách sân');
    XLSX.writeFile(wb,fname+'.xlsx');
  }
  toast('Đã xuất '+rows.length+' dòng ra file Excel');
}

/* Settings */
let planSaved={1:{p:249000,on:true},3:{p:697000,on:true},6:{p:1299000,on:true}};
let accSaved={name:'Khánh',phone:'0909 123 456',email:'khanh@sportcourt.vn'};
const planRows=()=>$$('.plan-tbl tbody tr');
function calcPlans(){
  const base=+onlyDigits(planRows()[0].querySelector('.pin').value);
  planRows().forEach(tr=>{
    const m=+tr.dataset.m, price=+onlyDigits(tr.querySelector('.pin').value);
    tr.classList.toggle('off',!tr.querySelector('.pon').checked);
    tr.querySelector('.pm').textContent=price?fmt(price/m)+' đ':'—';
    const save=base&&price?base*m-price:0;
    tr.querySelector('.ps').textContent=m===1?'—':(price&&base?(save>0?fmt(save)+' đ ('+Math.round(save/(base*m)*100)+'%)':'0 đ'):'—');
  });
}
function loadPlans(){
  planRows().forEach(tr=>{const d=planSaved[tr.dataset.m];const i=tr.querySelector('.pin');i.value=fmt(d.p);i.classList.remove('bad');tr.querySelector('.pon').checked=d.on;});
  $('#ePlan').textContent='';calcPlans();
}
planRows().forEach(tr=>{
  const i=tr.querySelector('.pin');
  i.addEventListener('input',()=>{const d=onlyDigits(i.value);i.value=d?fmt(+d):'';i.classList.remove('bad');calcPlans()});
  tr.querySelector('.pon').addEventListener('change',calcPlans);
});
$('#sPlanReset').addEventListener('click',()=>{loadPlans();toast('Đã hoàn tác thay đổi')});
$('#sPlanSave').addEventListener('click',()=>{
  let ok=true;const next={};
  planRows().forEach(tr=>{const i=tr.querySelector('.pin'),p=+onlyDigits(i.value);const bad=p<=0;i.classList.toggle('bad',bad);if(bad)ok=false;next[tr.dataset.m]={p,on:tr.querySelector('.pon').checked};});
  if(!ok){$('#ePlan').textContent='Vui lòng nhập giá lớn hơn 0 cho tất cả chu kỳ';return}
  if(!Object.values(next).some(x=>x.on)){$('#ePlan').textContent='Cần bật ít nhất một chu kỳ';return}
  $('#ePlan').textContent='';planSaved=next;toast('Đã lưu cài đặt gói dịch vụ');
});
loadPlans();

function setErr2(id,msg){$('#e'+id.charAt(0).toUpperCase()+id.slice(1)).textContent=msg;$('#'+id).classList.toggle('bad',!!msg);}
function syncAva(){const n=accSaved.name.trim()||'?';$('#sAva').textContent=n.charAt(0).toUpperCase();$('#sAvaName').textContent=n;}
$('#sAccReset').addEventListener('click',()=>{$('#sName').value=accSaved.name;$('#sPhone').value=accSaved.phone;$('#sEmail').value=accSaved.email;syncAva();toast('Đã hoàn tác thay đổi')});
$('#sAccSave').addEventListener('click',()=>{
  const name=$('#sName').value.trim(),phone=$('#sPhone').value.trim(),email=$('#sEmail').value.trim();
  let ok=true;
  const chk=(c,id,m)=>{setErr2(id,c?'':m);if(!c)ok=false};
  chk(name.length>=2,'sName','Vui lòng nhập tên quản trị viên');
  chk(/^(0|\+84)\d{9}$/.test(phone.replace(/\s/g,'')),'sPhone','Số điện thoại không hợp lệ');
  chk(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'sEmail','Email không hợp lệ');
  if(!ok)return; accSaved={name,phone,email}; syncAva(); toast('Đã lưu thông tin tài khoản');
});
$('#pwForm').addEventListener('submit',e=>{
  e.preventDefault();
  const o=$('#pwOld').value,n=$('#pwNew').value,c=$('#pwCf').value; let ok=true;
  const chk=(cond,id,m)=>{setErr2(id,cond?'':m);if(!cond)ok=false};
  chk(o.length>0,'pwOld','Vui lòng nhập mật khẩu hiện tại');
  chk(n.length>=8&&/[A-Za-z]/.test(n)&&/\d/.test(n),'pwNew','Mật khẩu tối thiểu 8 ký tự, gồm chữ và số');
  if(ok) chk(n!==o,'pwNew','Mật khẩu mới phải khác mật khẩu hiện tại');
  chk(c===n&&c.length>0,'pwCf','Mật khẩu xác nhận không khớp');
  if(!ok)return; e.target.reset(); toast('Đã cập nhật mật khẩu');
});
$$('input[data-sec]').forEach(cb=>cb.addEventListener('change',()=>toast(cb.dataset.sec+(cb.checked?' đã bật':' đã tắt'))));

/* Router */
const navMap={'court-new':'courts',withdraw:'home',home:'home',courts:'courts',owners:'owners',detail:'owners',settings:'settings'};
function route(){
  let h=(location.hash||'#home').slice(1); if(!navMap[h]) h='home';
  $$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+h));
  $$('#nav a').forEach(a=>a.classList.toggle('active',a.dataset.nav===navMap[h]));
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
$('#courtSearch').addEventListener('input',renderCourts);
$('#ownerStatus').addEventListener('change',renderOwners);

initYearSelect();renderChart(CUR_Y);renderCourts();renderOwners();route();

/* ---------- Xử lý nút bấm (thay cho onclick trong HTML) ---------- */
const ACTIONS = {
  a1: e => { e.preventDefault(); toast('Đang mở Trung tâm hỗ trợ…'); },
  a2: e => { e.preventDefault(); toast('Đang mở website…'); },
  a3: e => { toast('Bạn có 1 thông báo chưa đọc'); },
  a4: e => { SC.logout(); },
  a5: e => { openNewCourt(); },
  a6: e => { renderCourts();toast('Đã tải lại danh sách'); },
  a7: e => { exportExcel(); },
  a8: e => { toast('Chỉnh sửa (demo)'); },
  a9: e => { toast('Đã gửi nhắc gia hạn'); },
  a10: e => { toast('Gia hạn gói (demo)'); },
  a11: e => { e.preventDefault(); toast('Đang mở giao dịch…'); },
  a12: e => { e.preventDefault(); },
  a13: e => { location.hash='#courts'; },
  a14: e => { location.hash='#home'; },
  a15: e => { location.hash='#detail'; }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-on]');
  if (el) ACTIONS[el.dataset.on](e);
});
