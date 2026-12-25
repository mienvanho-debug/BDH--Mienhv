{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=['Quy Nhơn','An Nhơn','Tuy Phước','Phù Cát','Phù Mỹ','Hoài Nhơn','Tây Sơn','Hoài Ân','An Lão','Vĩnh Thạnh','Vân Canh',
 'TP Quảng Ngãi','Bình Sơn','Sơn Tịnh','Tư Nghĩa','Nghĩa Hành','Mộ Đức','Đức Phổ','Trà Bồng','Sơn Hà','Sơn Tây','Minh Long','Ba Tơ','Lý Sơn',
 'Pleiku','An Khê','Ayun Pa','Chư Sê','Chư Prông','Chư Păh','Chư Pưh','Đak Đoa','Mang Yang','Ia Grai','Đức Cơ','Đak Pơ','Kbang','Kông Chro','Phú Thiện','Ia Pa','Krông Pa'];
// tỉnh cũ: tên, chỉ số khu vực đầu và cuối (không gồm) trong A. Thêm tỉnh mới thì nối khu vực vào cuối A rồi thêm một dòng ở đây.
const PV=[['Bình Định',0,11],['Quảng Ngãi',11,24],['Gia Lai cũ',24,41]],pv=a=>PV.findIndex(p=>a<p[2]),inA=(a,v)=>v===''||(v[0]=='p'?pv(a)==v[1]:a==v);
const G=['','Ăn uống, cà phê','Khách sạn, lưu trú','Bán lẻ, cửa hàng','Giáo dục','Y tế, nhà thuốc','Làm đẹp, spa','Bất động sản, xây dựng','Ô tô, xe máy, vận tải','Sản xuất','Nông nghiệp, thủy sản','Tài chính, bảo hiểm','Văn phòng, công nghệ','Dịch vụ công','Giải trí, thể thao','Sửa chữa, dịch vụ','Chung cư, khu dân cư mới'];
const S=['Chưa liên hệ','Đã nhắn Zalo','Đã gọi','Đã gặp','Quan tâm','Hẹn lại','Có mạng khác','Chốt đơn','Từ chối'];
// chữ cái đầu của mã lô cho biết loại nguồn; mỗi tỉnh có bộ chữ riêng (Bình Định p f t c d, Quảng Ngãi q h r u, Gia Lai cũ g b n i)
const T={p:0,q:0,g:0,d:1,u:1,i:1,f:2,h:2,b:2,t:3,r:3,n:3,c:4},TY=['Khách bản đồ, có di động','Doanh nghiệp, có di động','Có Facebook, chưa có số','Nhà trọ cho thuê','Chung cư mới'],ty=b=>T[b[0]],isDn=b=>ty(b)==1;
const DAY=50,MONTH=15,MB=/^0[35789]\d{8}$/; // MB: số di động. Trang chỉ đếm và hiện khách có di động, khách chỉ có số bàn bị ẩn
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date()),plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const vn=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'',nf=n=>n.toLocaleString('vi-VN'),pc=(a,b)=>b?(100*a/b).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'0%';
const flat=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
let L=[],by={},lots={},R={},Q={names:[],who:{}},db=null,live=false,admin=false,cur=null,ds=0,shown=50,chip='',me='',pend=null,view='tong-quan',dn=null,tp=-1;
try{me=localStorage.getItem('vh_me')||'';tp=PV[localStorage.getItem('vh_tinh')]?+localStorage.getItem('vh_tinh'):-1}catch(e){}
// tp là tỉnh đang chọn ở đầu trang (-1 là cả ba tỉnh), áp dụng cho mọi tab
const inP=a=>tp<0||pv(a)==tp,LP=()=>tp<0?L:L.filter(l=>pv(l.a)==tp),PN=()=>tp<0?'3 tỉnh':PV[tp][0];
const lotName=b=>[['Lô ','Doanh nghiệp ','Facebook ','Nhà trọ ','Chung cư '],['QN lô ','QN doanh nghiệp ','QN Facebook ','QN nhà trọ '],['GL lô ','GL doanh nghiệp ','GL Facebook ','GL nhà trọ ']]['qhru'.includes(b[0])?1:'gbni'.includes(b[0])?2:0][ty(b)]+ +b.slice(1);
const rec=l=>R[l.b]?.[l.id]||{},st=l=>rec(l).s||0,own=l=>Q.who[l.b]||'';
// đến hẹn: ngày hẹn đã tới, hoặc hợp đồng mạng cũ còn 30 ngày
const due=l=>{const r=rec(l);return !!r.s&&r.s<7&&((r.h&&r.h<=today())||(!r.h&&r.e&&r.e<=plus(30)))};
let tt;function toast(m,fn){clearTimeout(tt);const t=$('toast');t.textContent=m;if($('d').open)$('dW').textContent=m;if(fn){const b=document.createElement('button');b.textContent='Hoàn tác';b.onclick=()=>{t.hidden=true;fn()};t.append(b)}t.hidden=false;tt=setTimeout(()=>t.hidden=true,6000)}
function warn(m){$('warn').hidden=!m;$('warn').firstElementChild.textContent=m||''}
const chain={};
function write(b,part){const go=async()=>{if(!db||!live)throw 0;if(!R[b]){const s=await db.doc('kq/'+b).get();if(s.exists)R[b]=s.data().r||{}}const f=()=>R[b]?db.doc('kq/'+b).update({r:part}):db.doc('kq/'+b).set({r:part});try{await f()}catch(e){if(e?.code!='unavailable')throw e;await new Promise(r=>setTimeout(r,700+Math.random()*600));await f()}R[b]={...(R[b]||{}),...part}};return chain[b]=(chain[b]||Promise.resolve()).catch(()=>{}).then(go)}
function writeQ(part){const go=async()=>{if(!db||!live)throw 0;await(Q.has?db.doc('quanly/main').update(part):db.doc('quanly/main').set({names:[],who:{},...part}))};return chain.q=(chain.q||Promise.resolve()).catch(()=>{}).then(go)}
const fail=()=>toast('Chưa lưu được. Kiểm tra mạng hoặc quyền chỉnh sửa rồi thử lại.');
const opt=(e,a,v)=>{e.innerHTML=a.map(([k,t])=>`<option value="${esc(k)}">${esc(t)}</option>`).join('');e.value=v;if(e.selectedIndex<0)e.selectedIndex=0};
// ô chọn khu vực gom theo tỉnh; tab Doanh nghiệp chỉ hiện tỉnh có data
const areas=(e,all,v,ok=()=>1)=>{e.innerHTML=`<option value="">${all}</option>`+PV.map(([n,a,b],i)=>ok(i)&&(tp<0||tp==i)?`<optgroup label="${n}"><option value="p${i}">Cả ${n}</option>${A.slice(a,b).map((x,j)=>`<option value="${a+j}">${x}</option>`).join('')}</optgroup>`:'').join('');e.value=v;if(e.selectedIndex<0)e.selectedIndex=0};
function selects(){const n=Q.names.map(x=>[x,x]);opt($('me'),[['','Chọn tên'],...n],me);if(live&&me&&!Q.names.includes(me)){me='';$('me').value=''}
 opt($('fNs'),[['','Mọi người phụ trách'],['-','Chưa giao'],...n],$('fNs').value);opt($('gN'),n.length?n:[['','Thêm nhân sự trước']],$('gN').value);opt($('eN'),n.length?n:[['','Chưa có nhân sự']],$('eN').value);lotSel()}
function lotSel(){const w=$('fNs').value,b=Object.keys(lots).filter(b=>isDn(b)==!!dn&&inP(lots[b])&&(!w||(w=='-'?!Q.who[b]:Q.who[b]==w)));opt($('fLo'),[['','Mọi lô'],...b.map(x=>[x,lotName(x)])],$('fLo').value)}
// tab Doanh nghiệp dùng chung danh sách với tab Khách hàng, khác bộ lọc ngành và mức ưu tiên
const U=['','1. Mới cấp phép, mới thêm xe','2. Danh sách 2025-2026','3. Danh sách cũ, gọi kiểm tra'];
function mode(f){const d=location.hash=='#doanh-nghiep';if(d===dn&&!f)return;dn=d;chip='';shown=50;$('fUt').hidden=!d;$('fUt').value='';$('dnK').hidden=!d;$('q').value='';$('q').placeholder=d?'Tìm tên công ty, SĐT, địa chỉ':'Tìm tên, SĐT, địa chỉ';areas($('fKv'),'Mọi khu vực','',i=>!d||L.some(l=>l.k&&pv(l.a)==i));$('moreF').hidden=false;$('fLo').value='';
 if(d){const c={};LP().forEach(l=>{if(l.k)c[l.k]=(c[l.k]||0)+1});opt($('fNg'),[['','Mọi ngành'],...Object.keys(c).sort((a,b)=>c[b]-c[a]).map(k=>[k,`${k} (${c[k]})`])],'')}else opt($('fNg'),[['','Mọi nhóm khách'],...G.map((x,i)=>[i,x]).slice(1)],'');lotSel()}
function table(id,h,rows){$(id).innerHTML=`<table><thead><tr>${h.map((x,i)=>`<th scope="col"${i?'':' class="name"'}>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>`<td${i?'':' class="name"'}>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
const tile=(n,t,of)=>`<div><b>${nf(n)}${of?` <small>/ ${of}</small>`:''}</b><span>${t}</span>${of?`<i><u style="width:${Math.min(100,100*n/of)}%"></u></i>`:''}</div>`;
const bars=(id,r,none='')=>{const m=Math.max(1,...r.map(x=>x[1]));$(id).innerHTML=r.map(([k,v,a])=>`<div class="row"><span>${a==null?esc(k):`<a href="#khach" data-kv="${a}">${esc(k)}</a>`}</span><s style="width:${100*v/m}%"></s><b>${nf(v)}</b></div>`).join('')+none},top=r=>r.filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);
const RH=['Khách di động','Đã tiếp cận','Quan tâm, hẹn','Chốt đơn','Chốt / tiếp cận'],RW=(n,z)=>[n,nf(z[0]),nf(z[1]),nf(z[2]),nf(z[3]),pc(z[3],z[1])];
// đếm [tổng, tiếp cận, quan tâm hoặc hẹn, chốt] cho từng khóa
const add=(o,k,s,l)=>{const z=o[k]||(o[k]=[0,0,0,0]);if(l.p)z[0]++;if(s)z[1]++;if(s==4||s==5)z[2]++;if(s==7)z[3]++};
function head(){const n=PV.map(()=>0);L.forEach(l=>{if(l.p)n[pv(l.a)]++});$('tinh').innerHTML=[['Cả 3 tỉnh',-1],...PV.map((p,i)=>[p[0],i])].map(([t,i])=>`<button data-p="${i}" aria-pressed="${i==tp}">${t}<small>${nf(i<0?n.reduce((a,b)=>a+b):n[i])}</small></button>`).join('')}
function home(){const T0=today(),M=T0.slice(0,7),c=Array(9).fill(0),D={},P={},W={},al=PV.map(()=>[0,0,0,0]),tl=PV.map(()=>[0,0,0,0,0]),ng={};let nw=0,mo=0,du=0;
 Q.names.forEach(n=>P[n]={g:0,t:0,d:0,q:0,c:0});
 for(const l of L){const r=rec(l),s=r.s||0,i=pv(l.a);add(al,i,s,l);tl[i][ty(l.b)]++;if(!inP(l.a))continue;if(s||l.p)c[s]++;add(ng,l.k?0:l.g,s,l);
  if(P[own(l)]&&l.p)P[own(l)].g++;if(s){D[r.d]=(D[r.d]||0)+1;if(r.d==T0)nw++;if(s==7&&r.c?.startsWith(M))mo++;if(due(l))du++;const p=P[r.n];if(p){p.t++;if(r.d==T0)p.d++;if(s==4||s==5)p.q++;if(s==7&&r.c?.startsWith(M))p.c++}}}
 const done=c.reduce((a,b)=>a+b)-c[0],all=tp<0;
 $('begin').hidden=!(live&&admin&&!Q.names.length);
 $('kpi').innerHTML=tile(nw,'khách tiếp cận mới hôm nay',all&&DAY)+tile(mo,'đơn chốt tháng '+ +M.slice(5),all&&MONTH)+tile(du,'khách đến hẹn cần gọi')+tile(c[0],`khách di động chưa liên hệ`);
 $('pvB').innerHTML=PV.map((p,i)=>[p,i]).filter(x=>inP(x[0][1])).map(([p,i])=>`<button class="pv" data-tinh="${i}"><b>${p[0]}</b><strong>${nf(al[i][0])}</strong><span>khách có số di động<br>${nf(tl[i][0])} khách bản đồ<br>${nf(tl[i][1])} doanh nghiệp</span><span class="go">Đã tiếp cận ${nf(al[i][1])}, chốt ${nf(al[i][3])}</span><i><u style="width:${100*al[i][1]/(al[i][0]||1)}%"></u></i></button>`).join('');$('pvB').className='pvs n'+(all?3:1);
 const ds=[...Array(14)].map((_,i)=>plus(i-13)),mx=Math.max(DAY,...ds.map(d=>D[d]||0));
 $('days').innerHTML=ds.map(d=>`<div class="${d==T0?'now':''}" title="${vn(d)}: ${D[d]||0} khách">${D[d]||''}<s style="height:${84*(D[d]||0)/mx}%"></s></div>`).join('')+(all?`<em style="bottom:${84*DAY/mx}%">Mục tiêu ${DAY}</em>`:'');$('lab').innerHTML=ds.map(d=>`<span>${+d.slice(8)}/${+d.slice(5,7)}</span>`).join('');
 bars('stt',S.slice(1).map((x,i)=>[x,c[i+1]]),done?'':'<p class="soft">Chưa có khách nào được ghi nhận.</p>');
 if(Q.names.length)table('tNs',['Nhân sự','Được giao','Đã tiếp cận','Hôm nay','Quan tâm, hẹn','Chốt tháng này'],Q.names.map(n=>[esc(n),nf(P[n].g),nf(P[n].t),P[n].d,nf(P[n].q),P[n].c]));else $('tNs').innerHTML='<p>Chưa có nhân sự. Mở <a href="#giao-viec">Giao việc</a> để thêm tên và chia lô.</p>';
 table('tNg',['Nhóm khách',...RH],Object.keys(ng).sort((a,b)=>ng[b][0]-ng[a][0]).map(k=>RW(k=='0'?'Doanh nghiệp đăng ký':G[k],ng[k])))}
// tab Theo tỉnh: cả 3 tỉnh thì so sánh, chọn một tỉnh thì xem từng khu vực
function prov(){const all=tp<0,M=today().slice(0,7),al=PV.map(()=>[0,0,0,0]),tl=PV.map(()=>[0,0,0,0,0,0]),kv={},ns={},ng={};
 for(const l of L){const s=st(l),i=pv(l.a);add(al,i,s,l);tl[i][ty(l.b)]++;if(!inP(l.a))continue;add(kv,l.a,s,l);add(ng,l.k?0:l.g,s,l);if(own(l))add(ns,own(l),s,l)}
 $('tpH').textContent=all?'So sánh 3 tỉnh':'Khách ở '+PN();
 table('tpS',['Khách có số di động',...(all?PV.map(p=>p[0]):[PN()]),...(all?['Cộng']:[])],[['Khách bản đồ',0],['Doanh nghiệp',1],['<b>Tổng số di động</b>',-1]].map(([t,j])=>{const v=(all?PV.map((_,i)=>i):[tp]).map(i=>j<0?al[i][0]:tl[i][j]);return[t,...v.map(nf),...(all?[nf(v.reduce((a,b)=>a+b))]:[])]}));
 const R3=PV.map((p,i)=>RW(p[0],al[i]));$('tpRb').hidden=!all;if(all)table('tpR',['Tỉnh',...RH],R3);
 const ar=Object.keys(kv).map(Number);bars('tpA',top(ar.map(a=>[A[a]+(all?', '+PV[pv(a)][0]:''),kv[a][0],a])).slice(0,all?12:99));$('tpAh').textContent=all?'12 khu vực nhiều khách nhất':'Số khách theo khu vực';
 bars('tpG',top(Object.keys(ng).map(k=>[k=='0'?'Doanh nghiệp đăng ký':G[k],ng[k][0]])));
 $('tpTb').hidden=all;if(!all)table('tpT',['Khu vực',...RH],ar.sort((a,b)=>a-b).map(a=>RW(`<a href="#khach" data-kv="${a}">${A[a]}</a>`,kv[a])));
 const w=Q.names.filter(x=>ns[x]);if(w.length)table('tpN',['Nhân sự',...RH],w.map(x=>RW(esc(x),ns[x])));else $('tpN').innerHTML=`<p>Chưa giao lô nào ở ${PN()}. Mở <a href="#giao-viec">Giao việc</a> để chia lô.</p>`}
const CH=[['','Tất cả'],['due','Đến hẹn'],['0','Chưa liên hệ'],['on','Quan tâm, hẹn lại'],['7','Chốt đơn'],['8','Từ chối'],['np','Chưa có số']];let found=[],other=0;
function filt(){const q=flat($('q').value.trim()),qd=q.replace(/[\s.]/g,''),a=$('fKv').value,g=$('fNg').value,w=$('fNs').value,b=$('fLo').value,u=$('fUt').value,n={};const all=L.filter(l=>inP(l.a)&&inA(l.a,a)&&(!w||(w=='-'?!own(l):own(l)==w))&&(!b||l.b==b)&&(!q||l.z.includes(q)||(/^\d{3,}$/.test(qd)&&l.p.includes(qd)))),base=all.filter(l=>!!l.k==dn&&(!g||(dn?l.k==g:l.g==g))&&(!u||l.u==u));
 // tìm theo tên hoặc số mà khách nằm ở tab kia thì chỉ đường sang
 other=q?all.filter(l=>!!l.k!=dn).length:0;
 const t=(l,k)=>k=='np'?!l.p:!k?!!l.p:k=='0'?!!l.p&&!st(l):(k=='due'?due(l):k=='on'?[4,5].includes(st(l)):st(l)==k);CH.forEach(([k])=>n[k]=base.filter(l=>t(l,k)).length);
 $('chips').innerHTML=CH.filter(([k])=>k!='np'||n.np).map(([k,x])=>`<button data-k="${k}" aria-pressed="${k==chip}">${x} ${nf(n[k])}</button>`).join('');found=base.filter(l=>t(l,chip))}
const li=l=>{const r=rec(l),s=r.s||0;return`<div class="li"><button data-id="${esc(l.id)}"><b>${esc(l.n)}</b><span class="ad">${esc([l.d||l.x,A[l.a]].filter(Boolean).join(', '))}${l.k?`<br>${esc(l.k)}, ưu tiên ${l.u}`:''}</span><span class="ph">${l.p?l.p.replace(/(\d{4})(\d{3})/,'$1 $2 '):TY[ty(l.b)]}</span><span class="st ${s?'on':''}">${S[s]}${r.h&&s<7?', hẹn '+vn(r.h).slice(0,5):''}</span></button>${l.p&&s!=8?`<a class="b" href="tel:${l.p}" aria-label="Gọi ${esc(l.n)}">Gọi</a>`:''}</div>`};
function list(){filt();const T=dn?'doanh nghiệp':'khách',w=$('fNs').value;$('cnt').textContent=`${nf(found.length)} ${T}${chip=='np'?' chưa có số':chip&&chip!='0'?'':' có số di động'} ở ${PN()}${w&&w!='-'?', giao cho '+w:''}`;if(other){const a=document.createElement('a');a.href=dn?'#khach':'#doanh-nghiep';a.dataset.go=1;a.textContent=`${nf(other)} kết quả ở tab ${dn?'Khách hàng':'Doanh nghiệp'}`;$('cnt').append('. Có thêm ',a)}
 if(dn){const z={};LP().forEach(l=>{if(l.k)add(z,l.u,st(l),l)});const v=i=>Object.values(z).reduce((a,x)=>a+x[i],0);$('dnK').innerHTML=tile(v(0),'doanh nghiệp ở '+PN())+tile(z[1]?.[0]||0,'ưu tiên 1, nên gọi trước')+tile(v(1),'đã tiếp cận')+tile(v(3),'chốt đơn')}
 const nF=['fKv','fNg','fUt','fNs','fLo'].filter(i=>$(i).value).length;$('moreF').textContent='Bộ lọc'+(nF?` (${nF})`:'');$('list').innerHTML=found.slice(0,shown).map(li).join('')||`<p>Không có ${T} phù hợp. Đổi bộ lọc hoặc xem lô khác.</p>`;$('more').hidden=found.length<=shown}
function jobs(){const e=admin&&live;$('ql').hidden=!e;$('ro').hidden=e;const z={};for(const l of L){const o=z[l.b]||(z[l.b]=[0,0,0,0]);o[0]++;if(l.p)o[3]=1;if(st(l))o[1]++;if(st(l)==7)o[2]++}
 table('team',['Nhân sự','Số lô','Khách','Đã tiếp cận',''],Q.names.map(n=>{const b=Object.keys(lots).filter(b=>Q.who[b]==n),s=i=>b.reduce((a,x)=>a+z[x][i],0);return[esc(n),b.length,nf(s(0)),nf(s(1)),`<button data-del="${esc(n)}">Xóa</button>`]}));if(!Q.names.length)$('team').innerHTML='<p>Thêm từng người trong đội để bắt đầu chia lô.</p>';
 const g=Object.keys(lots).filter(b=>Q.who[b]&&inP(lots[b]));if(g.length)table('lots',['Lô','Khu vực chính','Người phụ trách','Đã tiếp cận','Chốt',...(e?['']:[])],g.map(b=>[lotName(b),A[lots[b]]+', '+PV[pv(lots[b])][0],esc(Q.who[b]),`${z[b][1]} / ${z[b][0]}`,z[b][2],...(e?[`<button data-un="${b}">Thu hồi</button>`]:[])]));else $('lots').innerHTML=`<p>Chưa giao lô nào ở ${PN()}.</p>`;left()}
// số lô còn lại theo lựa chọn ở ô Chia lô
const free=()=>Object.keys(lots).filter(b=>!Q.who[b]&&ty(b)==$('gS').value&&inP(lots[b])&&inA(lots[b],$('gK').value)),left=()=>{const f=new Set(free());$('gL').textContent=`Còn ${nf(f.size)} lô chưa giao với lựa chọn này, ${nf(L.filter(l=>f.has(l.b)).length)} khách.`};
['gS','gK'].forEach(i=>$(i).onchange=left);
function draw(){if(!L.length)return;head();selects();({'tong-quan':home,'theo-tinh':prov,khach:list,'doanh-nghiep':list,'giao-viec':jobs}[view]||(()=>{}))()}
let rq=0;const later=()=>{cancelAnimationFrame(rq);rq=requestAnimationFrame(draw)};
function route(){const h=location.hash.slice(1);view=['tong-quan','theo-tinh','khach','doanh-nghiep','giao-viec','huong-dan'].includes(h)?h:'tong-quan';document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!=(view=='doanh-nghiep'?'khach':view)||!L.length);if(L.length&&(view=='khach'||view=='doanh-nghiep'))mode();document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+view?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));draw()}
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
// hộp thoại khách
function buttons(){$('dS').innerHTML=S.map((s,i)=>`<button type="button" data-s="${i}" aria-pressed="${i==ds}">${s}</button>`).join('');$('dW').textContent=ds==8?'Khách từ chối sẽ không còn nút gọi và Zalo.':ds==5&&!$('dH').value?'Chọn ngày hẹn để trang nhắc lại.':''}
function open(l){cur=l;const r=rec(l);ds=r.s||0;$('dN').textContent=l.n;$('dI').innerHTML=[esc([l.d,l.x,A[l.a]].filter(Boolean).join(', ')),esc([G[l.g],l.t].filter(Boolean).join('. ')),esc(lotName(l.b)+(own(l)?', giao cho '+own(l):', chưa giao')),r.t?esc(`Cập nhật ${vn(r.t)}${r.n?' bởi '+r.n:''}`):''].filter(Boolean).join('<br>');
 const a=[];if(l.p&&r.s!=8){a.push(`<a class="b p" href="tel:${l.p}">Gọi ${l.p}</a>`,`<button type="button" id="cp">Chép số</button>`);if(l.p)a.push(`<a class="b" href="https://zalo.me/${l.p}" target="_blank" rel="noopener">Zalo</a>`)}
 if(l.f&&r.s!=8)a.push(`<a class="b" href="${esc(/^\d+$/.test(l.f)?'https://www.facebook.com/'+l.f:l.f)}" target="_blank" rel="noopener">${/^\d+$/.test(l.f)?'Facebook':ty(l.b)==4?'Nguồn tin':'Tin đăng'}</a>`);
 a.push(`<a class="b" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${l.la?l.la+','+l.lo:encodeURIComponent(([1,4].includes(ty(l.b))?l.n+', ':'')+l.d)}">Bản đồ</a>`);$('dA').innerHTML=a.join('');
 $('dG').value=r.g||'';$('dH').value=r.h||'';$('dE').value=r.e||'';buttons();if(!$('d').open)$('d').showModal();$('d').scrollTop=0}
function mk(o,s,g,h,e,n){const T=today();return{s,g,h,e,n:n||o.n||'',t:T,d:s?(o.d||T):'',c:s==7?(o.c||T):''}}
async function save(next){const l=cur,o=rec(l);if(!me){toast('Chọn tên của bạn ở góc trên trước khi lưu.');return}if(ds==5&&!$('dH').value){$('dW').textContent='Khách hẹn lại cần có ngày hẹn.';$('dH').focus();return}
 const n=mk(o,ds,$('dG').value.trim(),$('dH').value,$('dE').value,me),i=found.indexOf(l),nx=found.slice(i+1).find(x=>!st(x))||null;$('sv').disabled=$('sn').disabled=true;
 try{await write(l.b,{[l.id]:n});const back={s:0,g:'',h:'',e:'',n:'',t:'',d:'',c:'',...o};toast('Đã lưu '+l.n,()=>write(l.b,{[l.id]:back}).then(later,fail));if(next&&nx)open(nx);else $('d').close();later()}catch(e){fail()}$('sv').disabled=$('sn').disabled=false}
$('dS').onclick=e=>{const b=e.target.closest('[data-s]');if(b){ds=+b.dataset.s;buttons()}};$('dH').oninput=buttons;$('sv').onclick=()=>save();$('sn').onclick=()=>save(1);$('x').onclick=()=>$('d').close();$('df').onsubmit=e=>e.preventDefault();
$('dA').onclick=e=>{if(e.target.id=='cp')navigator.clipboard.writeText(cur.p).then(()=>toast('Đã chép '+cur.p),()=>toast('Số điện thoại: '+cur.p))};
$('list').onclick=e=>{const b=e.target.closest('[data-id]');if(b)open(by[b.dataset.id])};$('chips').onclick=e=>{const b=e.target.closest('[data-k]');if(b){chip=b.dataset.k;shown=50;list()}};
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{shown=50;list()},200)};['fKv','fNg','fUt','fNs','fLo'].forEach(i=>$(i).onchange=()=>{shown=50;if(i=='fNs'){$('fLo').value='';lotSel()}list()});$('more').onclick=()=>{shown+=50;list()};
$('cnt').onclick=e=>{if(!e.target.dataset.go)return;e.preventDefault();const v=$('q').value;location.hash=e.target.hash;route();$('q').value=v;list();scrollTo(0,0)};
$('me').onchange=()=>{me=$('me').value;try{localStorage.setItem('vh_me',me)}catch(e){}$('fNs').value=me;$('fLo').value='';shown=50;draw()};
function setP(i){tp=i;try{localStorage.setItem('vh_tinh',i)}catch(e){}shown=50;areas($('gK'),'Bất kỳ','');if(view=='khach'||view=='doanh-nghiep'){const v={q:$('q').value,n:$('fNs').value};mode(1);$('q').value=v.q;$('fNs').value=v.n;lotSel()}else dn=null;draw()}
$('tinh').onclick=e=>{const b=e.target.closest('[data-p]');if(b)setP(+b.dataset.p)};$('pvB').onclick=e=>{const b=e.target.closest('[data-tinh]');if(b){setP(+b.dataset.tinh);location.hash='#theo-tinh'}};
$('moreF').onclick=()=>$('moreF').setAttribute('aria-expanded',$('fs').classList.toggle('open'));
// bấm khu vực ở tab Theo tỉnh thì mở danh sách khách đã lọc, xem được cả khách chưa giao
$('theo-tinh').onclick=e=>{const b=e.target.closest('[data-kv]');if(!b)return;e.preventDefault();const v=b.dataset.kv;location.hash='#khach';route();mode(1);chip='';shown=50;['q','fNg','fNs','fLo'].forEach(i=>$(i).value='');$('fKv').value=v;lotSel();list();scrollTo(0,0)};
// giao việc
$('add').onclick=async()=>{const n=$('nn').value.trim().replace(/\s+/g,' ');if(!n)return;if(Q.names.includes(n))return toast('Tên này đã có.');try{await writeQ({names:[...Q.names,n]});$('nn').value='';toast('Đã thêm '+n)}catch(e){fail()}};
$('team').onclick=async e=>{const b=e.target.closest('[data-del]');if(!b)return;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Bấm lần nữa để xóa';return}const n=b.dataset.del,w={};Object.keys(Q.who).forEach(k=>{if(Q.who[k]==n)w[k]=''});try{await writeQ({names:Q.names.filter(x=>x!=n),who:w});toast('Đã xóa '+n+'. Các lô của người này trở về chưa giao.')}catch(x){fail()}};
$('give').onclick=async()=>{const n=$('gN').value,c=Math.max(1,Math.min(60,+$('gC').value||1));if(!n)return toast('Thêm nhân sự trước khi chia lô.');const b=free().slice(0,c);if(!b.length)return toast('Không còn lô nào chưa giao với lựa chọn này.');
 $('give').disabled=true;try{for(const x of b)if(!R[x])await write(x,{});await writeQ({who:Object.fromEntries(b.map(x=>[x,n]))});toast(`Đã giao ${b.length} lô cho ${n}`,()=>writeQ({who:Object.fromEntries(b.map(x=>[x,'']))}).catch(fail))}catch(e){fail()}$('give').disabled=false};
$('lots').onclick=async e=>{const b=e.target.closest('[data-un]');if(!b)return;const k=b.dataset.un,o=Q.who[k];try{await writeQ({who:{[k]:''}});toast('Đã thu hồi '+lotName(k),()=>writeQ({who:{[k]:o}}).catch(fail))}catch(x){fail()}};
// Excel
let xl;const lib=()=>xl||(xl=new Promise((ok,no)=>{const s=document.createElement('script');s.src='xlsx.mini.min.js';s.onload=()=>ok(window.XLSX);s.onerror=no;document.head.append(s)}));
const H=['Mã','Lô','Tên khách','Số điện thoại','Địa chỉ','Khu vực','Nhóm khách','Link','Trạng thái','Ghi chú','Ngày hẹn','Hết hạn mạng cũ'];
const rowsFor=n=>L.filter(l=>own(l)==n).map(l=>{const r=rec(l),s=r.s||0;return[l.id,lotName(l.b),l.n,s==8?'':l.p,[l.d,l.x].filter(Boolean).join(', '),A[l.a]+', '+PV[pv(l.a)][0],G[l.g],l.f?(/^\d+$/.test(l.f)?'https://www.facebook.com/'+l.f:l.f):l.la?`https://www.google.com/maps/search/?api=1&query=${l.la},${l.lo}`:'',S[s],r.g||'',vn(r.h),vn(r.e)]});
$('exp').onclick=async()=>{const n=$('eN').value,a=n?rowsFor(n):[];if(!a.length)return toast('Người này chưa được giao lô nào.');try{const X=await lib(),w=X.utils.book_new(),s=X.utils.aoa_to_sheet([H,...a]);s['!cols']=[13,11,34,15,40,13,24,30,16,34,13,17].map(wch=>({wch}));s['!autofilter']={ref:`A1:L${a.length+1}`};X.utils.book_append_sheet(w,s,'Phiếu gọi');X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([['Cách điền'],['Chỉ sửa 4 cột cuối. Giữ nguyên cột Mã.'],['Ngày ghi theo dạng 31/12/2026.'],['Trạng thái ghi đúng một trong các chữ sau:'],...S.map(x=>[x])]),'Cách điền');
 const dl=await window.claude?.use?.('downloads');if(!dl)return toast('Không tải được file ở đây. Mở trang bằng tài khoản Claude.');await dl.save({filename:'phieu-goi-'+flat(n).replace(/[^a-z0-9]+/g,'-')+'.xlsx',data:new Blob([X.write(w,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})});toast(`Đã tạo phiếu ${nf(a.length)} khách cho ${n}`)}catch(e){toast('Chưa tải được phiếu. Bấm lại lần nữa.')}};
const dt=v=>{if(v==null||v==='')return'';if(typeof v=='number'){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return d.toISOString().slice(0,10)}const m=String(v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);return d.getMonth()==m[2]-1&&d.getDate()==+m[1]?iso(d):null};
function parse(rows,n){const h=rows[0]||[],c=H.map(x=>h.indexOf(x));if(c[0]<0||c[8]<0)return null;const o={},bad=[];let k=0;rows.slice(1).forEach((r,i)=>{let id=String(r[c[0]]??'').trim();if(!id)return;if(!by[id]&&by['0'+id])id='0'+id;const l=by[id],s=S.findIndex(x=>flat(x)==flat(String(r[c[8]]??'').trim())),dh=c[10]<0?'':dt(r[c[10]]),de=c[11]<0?'':dt(r[c[11]]);if(!l||s<0||dh===null||de===null){bad.push(i+2);return}const p=rec(l),g=String(r[c[9]]??'').trim().slice(0,400);if(!s&&p.s)return;if(s==(p.s||0)&&g==(p.g||'')&&dh==(p.h||'')&&de==(p.e||''))return;(o[l.b]||(o[l.b]={}))[id]=mk(p,s,g,dh,de,n);k++});return{o,k,bad}}
$('impB').onclick=()=>$('eN').value?$('imp').click():toast('Chọn phiếu của ai trước.');
$('imp').onchange=async()=>{const f=$('imp').files[0];$('imp').value='';if(!f)return;const n=$('eN').value;try{const X=await lib(),w=X.read(await f.arrayBuffer(),{type:'array'});pend=parse(X.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{header:1,raw:true}),n);if(!pend)return toast('File này không đúng mẫu phiếu. Dùng phiếu tải từ trang này.');const b=pend.bad.length?` Bỏ qua ${pend.bad.length} dòng sai trạng thái, ngày hoặc mã (dòng ${pend.bad.slice(0,5).join(', ')}).`:'';toast(pend.k?`Tìm thấy ${pend.k} thay đổi của ${n}.${b}`:'Phiếu không có thay đổi nào.'+b);$('impOk').hidden=!pend.k;$('impOk').textContent=`Lưu ${pend.k} thay đổi của ${n}`}catch(e){toast('Không đọc được file. Hãy dùng file .xlsx.')}};
$('impOk').onclick=async()=>{const p=pend;if(!p)return;$('impOk').disabled=true;try{for(const b in p.o){await write(b,p.o[b]);delete p.o[b]}toast(`Đã lưu ${p.k} thay đổi`);pend=null;$('impOk').hidden=true}catch(e){fail()}$('impOk').disabled=false;later()};
async function start(h){h=h||{};if(h.pv===-1||PV[h.pv])tp=h.pv;
 try{const r=await fetch('leads.json');if(!r.ok)throw 0;L=(await r.json()).map(x=>({id:x[0],n:x[1],p:MB.test(x[2])?x[2]:x[12]||'',x2:x[2],d:x[3],x:x[4],a:x[5],g:x[6],t:x[7],la:x[8],lo:x[9],f:x[10],b:x[11],z:flat([x[1],x[3],x[4]].join(' ')),...(isDn(x[11])?{k:x[7].split('. ')[0],u:/^Mới/.test(x[7].split('. ')[1])?1:/202[56]/.test(x[7])?2:3}:{})})).filter(l=>l.p||!l.x2)}catch(e){$('load').textContent='Chưa tải được danh sách khách. Tải lại trang để thử lại.';return}
 const c={};L.forEach(l=>{by[l.id]=l;(c[l.b]||(c[l.b]={}))[l.a]=(c[l.b][l.a]||0)+1});for(const b in c)lots[b]=+Object.entries(c[b]).sort((x,y)=>y[1]-x[1])[0][0];
 opt($('fUt'),[['','Mọi mức ưu tiên'],...U.map((x,i)=>[i,x]).slice(1)],'');mode();opt($('gS'),TY.map((x,i)=>[i,x]),0);areas($('gK'),'Bất kỳ','');
 $('src').innerHTML=PV.map((p,i)=>{const n=[0,0,0,0,0];L.forEach(l=>{if(pv(l.a)==i)n[ty(l.b)]++});return`<b>${p[0]}:</b> ${TY.map((t,j)=>n[j]?nf(n[j])+' '+t.toLowerCase().replace('facebook','Facebook').replace(/,.*/,''):'').filter(Boolean).join(', ')}.`}).join('<br>')+'<br>Khách bản đồ và doanh nghiệp chỉ tính khách có số di động, không tính số bàn.<br>Nguồn: Overture Maps, OpenStreetMap, phongtro123.com, báo chí, Sở Xây dựng, Sở Tài chính và UBND tỉnh, quét tháng 12/2026.';
 Q.names=me?[me]:[];selects();if(me)$('fNs').value=me;['q','fKv','fNg','fUt','fNs','fLo'].forEach(i=>{if(h[i]){$(i).value=h[i];if($(i).selectedIndex<0)$(i).value=''}});chip=h.chip||'';$('load').hidden=true;route();scrollTo(0,0);
 if(h.id&&by[h.id]){open(by[h.id]);ds=h.ds;['dG','dH','dE'].forEach(i=>$(i).value=h[i]||'');buttons()}
 warn('Đang nối tới kết quả của đội. Tạm thời chưa lưu được.');
 const slow=setTimeout(()=>{if(!live)warn('Chưa nối được tới kết quả của đội. Số liệu có thể chưa đủ và chưa lưu được.')},10000);
 const u=await window.claude?.use?.('user');admin=(await u?.canEdit())??false;const can=await u?.can('data.write');
 db=await window.claude?.use?.('db');if(!db){clearTimeout(slow);warn('Trang đang ở chế độ chỉ xem. Đăng nhập Claude bằng tài khoản được mời để lưu kết quả.');return}
 let a=0,b=0;const ok=()=>{if(a&&b&&!live){live=true;clearTimeout(slow);warn(can===false?'Bạn chỉ có quyền xem. Nhờ quản lý cấp quyền chỉnh sửa để lưu kết quả.':'')}later()},dead=()=>{live=false;warn('Mất kết nối tới kết quả của đội. Tải lại trang để tiếp tục.')};
 db.collection('kq').onSnapshot(s=>{s.docs.forEach(d=>R[d.id]=d.data().r||{});if(!s.metadata.fromCache)a=1;ok()},dead);
 db.doc('quanly/main').onSnapshot(s=>{const v=s.exists?s.data():{};const first=!Q.names.length||!live;Q={names:v.names||[],who:v.who||{},has:s.exists};if(!s.metadata.fromCache)b=1;if(first&&me&&Q.names.includes(me)&&!$('fNs').value){selects();$('fNs').value=me}ok()},dead)}
const hot=window.claude?.hot;hot?.snapshot(()=>({chip,pv:tp,...Object.fromEntries(['q','fKv','fNg','fUt','fNs','fLo','dG','dH','dE'].map(i=>[i,$(i).value])),id:$('d').open?cur.id:'',ds}));
hot?.ready?hot.ready(start):start(hot?.data);
}
