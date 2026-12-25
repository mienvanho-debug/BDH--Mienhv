# Tạo leads.json cho dashboard từ file lũy kế và file nguồn mới. Chạy lại sau mỗi lần quét có khách mới.
import openpyxl,re,json,collections,os,zlib
B='/mnt/project-files/data-khach-hang/'; os.makedirs('/tmp/w',exist_ok=True); D=os.path.dirname(os.path.abspath(__file__))+'/'
A=['Quy Nhơn','An Nhơn','Tuy Phước','Phù Cát','Phù Mỹ','Hoài Nhơn','Tây Sơn','Hoài Ân','An Lão','Vĩnh Thạnh','Vân Canh']
# Quảng Ngãi: khu vực nối sau Bình Định, cùng thứ tự với mảng A trong app.js
AQ=['TP Quảng Ngãi','Bình Sơn','Sơn Tịnh','Tư Nghĩa','Nghĩa Hành','Mộ Đức','Đức Phổ','Trà Bồng','Sơn Hà','Sơn Tây','Minh Long','Ba Tơ','Lý Sơn']
# Gia Lai cũ: nối sau Quảng Ngãi
AG=['Pleiku','An Khê','Ayun Pa','Chư Sê','Chư Prông','Chư Păh','Chư Pưh','Đak Đoa','Mang Yang','Ia Grai','Đức Cơ','Đak Pơ','Kbang','Kông Chro','Phú Thiện','Ia Pa','Krông Pa']
w=openpyxl.load_workbook(B+'data-co-so-dien-thoai.xlsx',read_only=True)
info={}
for r in w['Data khách hàng'].iter_rows(min_row=2,values_only=True): info.setdefault(str(r[1]).strip(),r)
def fb(s):
    m=re.search(r'https://www\.facebook\.com/(\d+)',str(s or '')); return m[1] if m else ''
def ll(s):
    m=re.search(r'query=([\d.]+),([\d.]+)',str(s or '')); return [round(float(m[1]),5),round(float(m[2]),5)] if m else [0,0]
L=[];seen=set();dup=0
QN=openpyxl.load_workbook(B+'quang-ngai/data-quang-ngai.xlsx',read_only=True); QR=list(QN['Data khách hàng'].iter_rows(min_row=2,values_only=True)); qn={str(r[5]).strip() for r in QR}
GL=openpyxl.load_workbook(B+'gia-lai/data-gia-lai.xlsx',read_only=True)
# [mã, tên, SĐT, địa chỉ, xã/phường, khu vực, nhóm ngành, loại hình, vĩ độ, kinh độ, facebook/link, lô]
for r in w['Lịch 50 khách mỗi ngày'].iter_rows(min_row=2,values_only=True):
    p=str(r[4]).strip()
    if p in seen or p in qn: dup+=1; continue # số đã có lô ở Quảng Ngãi thì giữ bên đó
    seen.add(p); n=int(re.search(r'\d+',r[0])[0]); i=info[p]
    L.append([p,r[3],p,r[5] or '',r[7] or '',A.index(r[13]),int(r[12].split('.')[0]),r[6] or '',*ll(r[9]),fb(i[7]),f'p{n:03d}'])
w=openpyxl.load_workbook(B+'nguon-moi/nguon-data-moi-binh-dinh.xlsx',read_only=True)
for i,r in enumerate(w['Cơ sở có Facebook'].iter_rows(min_row=2,values_only=True)):
    L.append(['f'+fb(r[5]),r[2],'',r[3] or '',r[1],A.index(r[0]),int(r[4].split('.')[0]),'',*ll(r[7]),fb(r[5]),f'f{i//50+1:03d}'])
def area(s):
    for k in A:
        if k in s: return A.index(k)
    return 0
for i,r in enumerate(w['Nhà trọ cho thuê'].iter_rows(min_row=2,values_only=True)):
    L.append([f't{zlib.crc32(r[4].encode())}',r[1],'',r[0],'',area(r[0]),2,'Nhà trọ, tin ngày '+str(r[3]),0,0,r[4],f't{i//50+1:03d}'])
for i,r in enumerate(w['Chung cư, khu dân cư mới'].iter_rows(min_row=2,values_only=True)):
    L.append([f'c{i+1:02d}',r[1],'',r[2],'',area(r[2]),16,f'{r[3]}. {r[4]}. Nên làm: {r[5]}',0,0,r[6],'c001'])
# Doanh nghiệp (Sở Xây dựng, Sở Tài chính): số lô đã ghi sẵn ở cột A, chỉ thêm dòng mới vào cuối file.
YR={'1':'Mới cấp phép 2025-2026','2':'Danh sách năm 2025','3':'Danh sách năm 2021, có thể đã đổi số'}
for r in openpyxl.load_workbook(B+'doanh-nghiep/doanh-nghiep-binh-dinh.xlsx',read_only=True)['Doanh nghiệp có SĐT'].iter_rows(min_row=2,values_only=True):
    L.append(['d'+r[2],r[1],r[2],r[4] or '',r[6] or '',A.index(r[5]),int(r[7].split('.')[0]),f'{r[8]}. {YR[r[9][0]]}',0,0,'',r[0]])
# Quảng Ngãi: lô qNNN = Ngày N, hNNN = Facebook, rNNN = nhà trọ; file chỉ được nối thêm dòng (xem quang-ngai/cong-cu/xuat.py)
ids={x[0] for x in L}; k=lambda s:len(A)+AQ.index(s)
for r in QR:
    p=str(r[5]).strip()
    if 'd'+p in ids: print('trùng doanh nghiệp',p)
    L.append([p,r[4],p,r[7] or '',r[3],k(r[2]),int(r[9].split('.')[0]),r[8] or '',*ll(r[13]),fb(r[12]),f"q{int(r[0].split()[1]):03d}"])
for i,r in enumerate(QN['Cơ sở có Facebook'].iter_rows(min_row=2,values_only=True)):
    f=fb(r[5]); L.append(['h'+(f or str(zlib.crc32(r[5].encode()))),r[2],'',r[3] or '',r[1],k(r[0]),int(r[4].split('.')[0]),'',*ll(r[6]),f or r[5],f'h{i//50+1:03d}'])
def areaq(s): return next((k(a) for a in AQ[1:] if a in s),k(AQ[0]))
for i,r in enumerate(QN['Nhà trọ cho thuê'].iter_rows(min_row=2,values_only=True)):
    L.append([f'r{zlib.crc32(r[4].encode())}',r[1],'',r[0],'',areaq(r[0]),2,'Nhà trọ, tin ngày '+str(r[3]),0,0,r[4],f'r{i//50+1:03d}'])
# Gia Lai cũ: lô gNNN = Ngày N, bNNN = Facebook, nNNN = nhà trọ; file chỉ được nối thêm dòng (xem gia-lai/cong-cu/xuat.py)
# Số đã có ở tỉnh khác thì giữ bên đó.
ids={x[2] for x in L if x[2]}; m=lambda s:len(A)+len(AQ)+AG.index(s); bo=0
for r in GL['Data khách hàng'].iter_rows(min_row=2,values_only=True):
    p=str(r[5]).strip()
    if p in ids: bo+=1; continue
    L.append([p,r[4],p,r[7] or '',r[3],m(r[2]),int(r[9].split('.')[0]),r[8] or '',*ll(r[13]),fb(r[12]),f"g{int(r[0].split()[1]):03d}"])
for i,r in enumerate(GL['Cơ sở có Facebook'].iter_rows(min_row=2,values_only=True)):
    f=fb(r[5]); L.append(['b'+(f or str(zlib.crc32(r[5].encode()))),r[2],'',r[3] or '',r[1],m(r[0]),int(r[4].split('.')[0]),'',*ll(r[6]),f or r[5],f'b{i//50+1:03d}'])
for i,r in enumerate(GL['Nhà trọ cho thuê'].iter_rows(min_row=2,values_only=True)):
    L.append([f'n{zlib.crc32(r[4].encode())}',r[1],'',r[0],'',next((m(a) for a in AG if a in r[0]),m(AG[0])),2,'Nhà trọ, tin ngày '+str(r[3]),0,0,r[4],f'n{i//50+1:03d}'])
print('Gia Lai cũ bỏ vì trùng số',bo)
# Doanh nghiệp Quảng Ngãi (lô uNNN) và Gia Lai cũ (lô iNNN): số lô ghi sẵn ở cột A, file chỉ được nối thêm dòng (xem doanh-nghiep/cong-cu/dn_xuat.py)
YR2={'i':{'1':'Mới cấp phép 2025-2026','2':'Danh sách năm 2026','3':'Danh sách năm 2025'},'u':{'1':'Mới thêm xe kinh doanh 2025-2026','2':'Danh sách năm 2026','3':'Danh sách cũ, có thể đã đổi số'}}
ids={x[2] for x in L if x[2]}
for f,ch,ar,o in (('quang-ngai','u',AQ,len(A)),('gia-lai','i',AG,len(A)+len(AQ))):
    f=B+f'doanh-nghiep/doanh-nghiep-{f}.xlsx'
    if not os.path.exists(f): continue
    for r in openpyxl.load_workbook(f,read_only=True)['Doanh nghiệp có SĐT'].iter_rows(min_row=2,values_only=True):
        p=str(r[2]).strip()
        if p in ids: print('trùng số với data khác',p)
        L.append([ch+p,r[1],p,r[4] or '',r[6] or '',o+ar.index(r[5]),int(r[7].split('.')[0]),f'{r[8]}. {YR2[ch][r[9][0]]}',0,0,'',r[0]])
# Chủ chỉ thống kê số di động (25/12/2026). Khách có số chính là số bàn nhưng có số khác là di động: ghi số di động vào cột thứ 13.
# Khách chỉ có số bàn vẫn nằm trong leads.json để giữ lô và lọc trùng, app.js không hiện và không đếm.
DD=re.compile(r'0[35789]\d{8}'); co={x[2] for x in L if x[2]}
KH={}
for ch,W,sh,c,k in (('q',QN,'Data khách hàng',5,11),('g',GL,'Data khách hàng',5,11),*((ch,openpyxl.load_workbook(B+f'doanh-nghiep/doanh-nghiep-{f}.xlsx',read_only=True),'Doanh nghiệp có SĐT',2,3) for ch,f in (('d','binh-dinh'),('u','quang-ngai'),('i','gia-lai')))):
    for r in W[sh].iter_rows(min_row=2,values_only=True):
        if r[k]: KH[ch,str(r[c]).strip()]=str(r[k])
for x in L:
    if x[2] and not DD.fullmatch(x[2]):
        m=next((m for m in re.findall(r'(?<!\d)0[35789]\d{8}(?!\d)',KH.get((x[-1][0],x[2]),'')) if m not in co),None)
        if m: co.add(m); x.append(m)
def dem(x): return 'di động' if DD.fullmatch(x[2]) or len(x)>12 else 'chỉ số bàn' if x[2] else 'không số'
assert len({x[0] for x in L})==len(L)
open(D+'leads.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]\n')
b=sorted({x[11] for x in L}); print(len(L),collections.Counter((x[11][0],dem(x)) for x in L),'lô',len(b),'trùng SĐT bỏ',dup)
json.dump({'main':{'names':[],'who':{}}},open('/tmp/w/quanly.json','w'))
json.dump({k:{'r':{}} for k in b},open('/tmp/w/kq.json','w'))
