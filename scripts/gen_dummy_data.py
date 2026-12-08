import numpy as np, pandas as pd, datetime as dt, math, random, statistics as st
SEED=42; rng=np.random.default_rng(SEED); random.seed(SEED)
TODAY=dt.date(2026,11,27); START=dt.date(2021,1,1); N=3000
FUNDS=['Infak','Zakat Maal','Zakat Fitrah','Wakaf','Kurban','Donasi Bencana']
D=lambda y,m,d:dt.date(y,m,d)
RAM={2021:(D(2021,4,13),D(2021,5,12)),2022:(D(2022,4,2),D(2022,5,1)),2023:(D(2023,3,23),D(2023,4,20)),2024:(D(2024,3,11),D(2024,4,9)),2025:(D(2025,3,1),D(2025,3,29)),2026:(D(2026,2,18),D(2026,3,19)),2027:(D(2027,2,8),D(2027,3,9))}
ADHA={2021:D(2021,7,20),2022:D(2022,7,10),2023:D(2023,6,29),2024:D(2024,6,17),2025:D(2025,6,6),2026:D(2026,5,27),2027:D(2027,5,17)}
sig=lambda z:1/(1+math.exp(-z))
def rnd(x,u): return int(max(u,round(x/u)*u))
def addm(y,m,k):
    t=y*12+m-1+k; return t//12,t%12+1
def months(a,b):
    y,m=a.year,a.month
    while (y,m)<=(b.year,b.month):
        yield y,m; y,m=addm(y,m,1)
def rdate(a,b): return a+dt.timedelta(days=int(rng.integers(0,max(1,(b-a).days+1))))

# ---------- donatur
first=['Ahmad','Siti','Budi','Dewi','Rizky','Nur','Hendra','Lina','Fajar','Rina','Hartono','Lestari','Agus','Wulan','Yusuf','Putri','Eko','Maya','Dedi','Fitri','Irfan','Ratna','Joko','Sari','Bayu','Indah','Taufik','Mega','Andi','Rahma','Faisal','Nia','Gunawan','Aisyah','Rudi','Tuti','Ilham','Citra','Slamet','Yuni']
city=[('Jakarta','DKI Jakarta',14),('Bandung','Jawa Barat',9),('Bekasi','Jawa Barat',7),('Depok','Jawa Barat',5),('Bogor','Jawa Barat',5),('Surabaya','Jawa Timur',9),('Gresik','Jawa Timur',3),('Malang','Jawa Timur',4),('Semarang','Jawa Tengah',6),('Solo','Jawa Tengah',4),('Yogyakarta','DI Yogyakarta',4),('Medan','Sumatera Utara',5),('Palembang','Sumatera Selatan',3),('Makassar','Sulawesi Selatan',4),('Balikpapan','Kalimantan Timur',3),('Banjarmasin','Kalimantan Selatan',2),('Tangerang','Banten',6),('Denpasar','Bali',1),('Padang','Sumatera Barat',2),('Pekanbaru','Riau',2)]
cw=np.array([c[2] for c in city],float); cw/=cw.sum()
ARCH=['rutin','zakat_tahunan','insidental','baru','dormant','at_risk']; AP=[.24,.12,.18,.10,.24,.12]
BASE={'rutin':{'Infak':.6,'Zakat Maal':.1,'Donasi Bencana':.1,'Wakaf':.1,'Kurban':.05,'Zakat Fitrah':.05},
 'at_risk':{'Infak':.6,'Zakat Maal':.1,'Donasi Bencana':.1,'Wakaf':.1,'Kurban':.05,'Zakat Fitrah':.05},
 'zakat_tahunan':{'Zakat Maal':.4,'Zakat Fitrah':.3,'Infak':.1,'Wakaf':.1,'Kurban':.05,'Donasi Bencana':.05},
 'insidental':{'Donasi Bencana':.4,'Wakaf':.2,'Kurban':.2,'Infak':.1,'Zakat Maal':.05,'Zakat Fitrah':.05},
 'baru':{f:1/6 for f in FUNDS},'dormant':{f:1/6 for f in FUNDS}}
src=['Website','Media Sosial','Event Offline','Referral','Iklan Digital','Kantor Layanan']
rows=[];S={}
for i in range(N):
    a=str(rng.choice(ARCH,p=AP)); did=f'D-{i+1:05d}'
    if a=='baru': jd=rdate(D(2026,5,1),D(2026,11,15))
    elif a=='dormant': jd=rdate(D(2021,1,1),D(2024,12,31))
    else: jd=rdate(D(2021,1,1),D(2025,6,30))
    c=city[int(rng.choice(len(city),p=cw))]
    cwa=rng.random()<.82; cem=rng.random()<.70
    if not (cwa or cem): cwa=True
    opt=rng.random()<.02
    wa=float(rng.beta(5,2.5)); em=float(rng.beta(2,5))
    pref='WhatsApp' if (cwa and (wa>em or not cem)) else 'Email'
    base=rnd(float(rng.lognormal(math.log(150000),.8)),10000) if a!='zakat_tahunan' else rnd(float(rng.lognormal(math.log(3_000_000),.7)),50000)
    aff=rng.dirichlet(np.array([BASE[a][f] for f in FUNDS])*10+.5)
    nm=f"{first[int(rng.integers(len(first)))]} {chr(65+int(rng.integers(26)))}***"
    ph=f"08{int(rng.choice([12,13,21,52,57,78,81,95]))}-****-{int(rng.integers(1000,9999))}"
    mail=f"{nm.split()[0].lower()}***@{rng.choice(['gmail.com','yahoo.com','outlook.com','mail.com'])}"
    S[did]=dict(a=a,jd=jd,dom=int(rng.integers(1,29)),base=base,aff=aff,wa=wa,em=em,pref=pref,cwa=cwa,cem=cem,opt=opt,
        hour=int(rng.choice([5,12,19,20],p=[.2,.25,.35,.2])),stop=TODAY-dt.timedelta(days=int(rng.integers(60,150))),
        zm=str(rng.choice(['des','ramadan'])),zalso=rng.random()<.35)
    rows.append(dict(donor_id=did,nama_samar=nm,kota=c[0],provinsi=c[1],tgl_bergabung=jd,sumber_akuisisi=str(rng.choice(src)),
        no_hp_samar=ph if cwa or True else '',email_samar=mail,consent_wa=int(cwa),consent_email=int(cem),opt_out=int(opt),_archetype=a))
don=pd.DataFrame(rows)

# ---------- transaksi organik
T=[]; tid=[0]; HIST={k:[] for k in S}; missed=[]
chan=['Transfer Bank','QRIS','E-Wallet','Kartu Kredit']
def add(did,d,fund,amt,camp=None,sumber='organik',pesan=None):
    if d>TODAY: return
    tid[0]+=1; r=dict(trx_id=f'T-{tid[0]:06d}',donor_id=did,tanggal=d,jenis_dana=fund,nominal=int(amt),sumber=sumber,campaign_id=camp,pesan_id=pesan,channel_bayar=str(rng.choice(chan,p=[.35,.3,.3,.05])))
    T.append(r); HIST[did].append((d,fund,int(amt),sumber))
for did,s in S.items():
    a=s['a']; b=s['base']
    if a in('rutin','at_risk'):
        end=TODAY if a=='rutin' else s['stop']
        for y,m in months(s['jd'],TODAY):
            d=D(y,m,min(28,max(1,s['dom']+int(rng.integers(-1,3)))))
            if d<s['jd']: continue
            due=D(y,m,s['dom'])
            if due>TODAY: continue
            if d>end or rng.random()<.07: missed.append((did,due)); continue
            yrs=(d-s['jd']).days/365
            add(did,d,'Infak',rnd(b*(1+.04*yrs),10000))
            if m==12 and s['zalso'] and rng.random()<.8: add(did,d+dt.timedelta(days=int(rng.integers(0,10))),'Zakat Maal',rnd(b*8,50000))
    elif a=='zakat_tahunan':
        for y in range(s['jd'].year,2027):
            if s['zm']=='des': zd=D(y,12,int(rng.integers(1,28)))
            else: zd=rdate(*RAM[y])
            if zd>=s['jd'] and rng.random()>.1: add(did,zd,'Zakat Maal',rnd(b*(1+.05*(y-s['jd'].year)),50000))
            fd=RAM[y][1]-dt.timedelta(days=int(rng.integers(0,8)))
            if fd>=s['jd'] and rng.random()<.7: add(did,fd,'Zakat Fitrah',rnd(40000*int(rng.integers(2,7)),10000))
            for _ in range(int(rng.integers(0,3))):
                xd=rdate(D(y,1,1),D(y,12,31))
                if xd>=s['jd']: add(did,xd,'Infak',rnd(b*.1,10000))
    elif a=='insidental':
        for _ in range(int(rng.integers(1,5))):
            add(did,rdate(s['jd'],TODAY),str(rng.choice(FUNDS,p=s['aff'])),rnd(b*float(rng.lognormal(0,.4)),10000))
    elif a=='baru':
        for _ in range(int(rng.choice([0,1,1,2]))): add(did,rdate(s['jd'],TODAY),str(rng.choice(FUNDS,p=s['aff'])),rnd(b*.5,10000))
    else:
        for _ in range(int(rng.integers(1,6))): add(did,rdate(s['jd'],D(2025,10,20)),str(rng.choice(FUNDS,p=s['aff'])),rnd(b*float(rng.lognormal(0,.4)),10000))

# ---------- pesan
MSG=[]; MID=[0]; PH={k:[] for k in S}
def chan_of(s):
    if s['cwa'] and s['cem']: return s['pref']
    return 'WhatsApp' if s['cwa'] else 'Email'
def send(did,d,tipe,camp=None,ke=None):
    s=S[did]; ch=chan_of(s); MID[0]+=1
    h=s['hour'] if rng.random()<.6 else int(rng.choice([8,10,13,15,18,19,20]))
    fail=rng.random()<.03
    rr=(s['wa'] if ch=='WhatsApp' else s['em'])*.92
    read=(not fail) and rng.random()<rr
    klik=read and rng.random()<min(.9,.1+.5*(s['aff'][FUNDS.index('Infak')] if tipe=='siklus_pengingat' else 0.3*1))
    m=dict(pesan_id=f'M-{MID[0]:06d}',donor_id=did,channel=ch,tipe=tipe,campaign_id=camp,pengingat_ke=ke,tgl_kirim=d,jam_kirim=f'{h:02d}:{int(rng.integers(0,60)):02d}',
      status='gagal' if fail else 'klik' if klik else 'dibaca' if read else 'terkirim',dibaca=int(read),klik=int(klik))
    MSG.append(m); PH[did].append(m); return m
# siklus
fails={}
for did,due in sorted(missed,key=lambda x:(x[0],x[1])):
    if due<D(2025,1,1): continue
    s=S[did]
    if fails.get(did,(0,None))[0]>=2: continue
    if fails.get(did,(0,None))[1] and due<fails[did][1]: continue
    p=(.30,.18,.10) if s['a']=='rutin' else (.12,.07,.04); conv=False
    for k,off in enumerate((3,10,21)):
        sd=due+dt.timedelta(days=off)
        if sd>TODAY: break
        m=send(did,sd,'siklus_pengingat',ke=k+1)
        if rng.random()<p[k]:
            add(did,sd+dt.timedelta(days=int(rng.integers(0,4))),'Infak',rnd(s['base'],10000),sumber='otomasi_siklus',pesan=m['pesan_id']); conv=True; break
    else:
        pass
    if not conv and due+dt.timedelta(days=21)<=TODAY:
        n=fails.get(did,(0,None))[0]+1; fails[did]=(n,due+dt.timedelta(days=51))
# campaign
CAMP=[('C001','Zakat Fitrah Ramadan 1446H','Zakat Fitrah','Ramadan','Nasional',D(2025,3,1),D(2025,3,28),300),
('C002','Infak Ramadan Berbagi','Infak','Ramadan','Nasional',D(2025,3,1),D(2025,3,30),250),
('C003','Kurban 1446H Desa Binaan','Kurban','Kurban desa binaan','Jawa Tengah',D(2025,5,10),D(2025,6,5),500),
('C004','Bantu Banjir Jabodetabek','Donasi Bencana','Banjir','Jabodetabek',D(2025,3,5),D(2025,3,19),200),
('C005','Wakaf Sumur Desa NTT','Wakaf','Air bersih','NTT',D(2025,8,1),D(2025,8,31),400),
('C006','Zakat Maal Akhir Tahun 2025','Zakat Maal','Zakat tahunan','Nasional',D(2025,12,1),D(2025,12,20),800),
('C007','Bantu Korban Erupsi','Donasi Bencana','Erupsi','Nusa Tenggara Timur',D(2025,10,5),D(2025,10,19),200),
('C008','Infak Subuh Januari','Infak','Infak subuh','Nasional',D(2025,1,10),D(2025,1,24),150),
('C009','Wakaf Al-Quran Pelosok','Wakaf','Pendidikan','Nasional',D(2025,6,15),D(2025,6,30),300),
('C010','Zakat Maal Ramadan 2025','Zakat Maal','Zakat tahunan','Nasional',D(2025,3,1),D(2025,3,20),700),
('C011','Infak Subuh Januari 2026','Infak','Infak subuh','Nasional',D(2026,1,10),D(2026,1,24),150),
('C012','Bantu Banjir Sumatera','Donasi Bencana','Banjir','Sumatera',D(2026,1,20),D(2026,2,3),300),
('C013','Zakat Maal Ramadan 1447H','Zakat Maal','Zakat tahunan','Nasional',D(2026,2,10),D(2026,3,10),800),
('C014','Zakat Fitrah 1447H','Zakat Fitrah','Ramadan','Nasional',D(2026,2,18),D(2026,3,17),300),
('C015','Infak Ramadan 2026','Infak','Ramadan','Nasional',D(2026,2,18),D(2026,3,17),250),
('C016','Kurban 1447H','Kurban','Kurban desa binaan','Jawa Barat',D(2026,4,20),D(2026,5,24),550),
('C017','Wakaf Sumur Jawa Tengah','Wakaf','Air bersih','Jawa Tengah',D(2026,7,1),D(2026,7,31),400),
('C018','Beasiswa Yatim Pendidikan','Infak','Pendidikan','Nasional',D(2026,8,15),D(2026,8,31),250),
('C019','Bantu Korban Longsor','Donasi Bencana','Longsor','Jawa Barat',D(2026,10,5),D(2026,10,19),200),
('C020','Zakat Maal Akhir Tahun 2026','Zakat Maal','Zakat tahunan','Nasional',D(2026,12,1),D(2026,12,20),900),
('C021','Wakaf Sumur Desa Gresik','Wakaf','Air bersih','Jawa Timur',D(2026,12,1),D(2026,12,14),500)]
camp=pd.DataFrame([dict(campaign_id=c[0],nama_campaign=c[1],jenis_dana=c[2],tema=c[3],wilayah=c[4],tgl_mulai=c[5],tgl_selesai=c[6],target_dana=c[7]*1_000_000,status='selesai' if c[6]<TODAY else 'direncanakan') for c in CAMP])
def before(did,d): return [t for t in HIST[did] if t[0]<d]
def feats(did,d,fund):
    h=sorted(before(did,d)); s=S[did]
    if h:
        rec=(d-h[-1][0]).days
        f3=sum(1 for t in h if (d-t[0]).days<=90); f12=[t for t in h if (d-t[0]).days<=365]
        last3=[t[2] for t in h[-3:]]; ds=[t[0] for t in h[-7:]]
        iv=[(ds[i+1]-ds[i]).days for i in range(len(ds)-1)]
        med=float(np.median(iv)) if iv else np.nan
        reg=max(0,1-(np.std(iv)/np.mean(iv))) if len(iv)>=2 and np.mean(iv)>0 else 0
        nf=sum(1 for t in h if t[1]==fund); aff=(nf+.5)/(len(h)+3)
        ly=int(any(t[1]==fund and abs((t[0]-d.replace(year=d.year-1)).days)<=30 for t in h)) if d.year>START.year else 0
        tot=sum(t[2] for t in f12)
    else: rec,f3,f12,last3,med,reg,nf,aff,ly,tot=999,0,[],[0],np.nan,0,0,.5/3,0,0
    pm=[m for m in PH[did] if 0<(d-m['tgl_kirim']).days<=90]
    return dict(recency_hari=rec,frekuensi_3bln=f3,frekuensi_12bln=len(f12),total_donasi_12bln=tot,rata_nominal_3_terakhir=int(np.mean(last3)),
        interval_median_donasi=med,skor_keteraturan=round(reg,3),affinity_jenis_dana=round(aff,3),jumlah_donasi_jenis_ini=nf,donasi_jenis_sama_tahun_lalu=ly,
        pesan_90hr=len(pm),rasio_baca_90hr=round(sum(m['dibaca'] for m in pm)/len(pm),3) if pm else np.nan,rasio_klik_90hr=round(sum(m['klik'] for m in pm)/len(pm),3) if pm else np.nan,
        masa_donatur_bulan=int((d-s['jd']).days/30.4))
CMSG=[]
INT=-6.4
for c in CAMP:
    cid,_,fund,_,_,sd,ed,_=c
    if ed>=TODAY: continue
    el=[k for k,s in S.items() if s['jd']<sd-dt.timedelta(days=7) and not s['opt']]
    chosen=rng.choice(el,size=int(len(el)*.30),replace=False)
    for did in chosen:
        s=S[did]; d=sd+dt.timedelta(days=int(rng.integers(0,3)))
        m=send(did,d,'campaign',camp=cid)
        f=feats(did,d,fund); a=min(1,s['aff'][FUNDS.index(fund)]/.5)
        z=INT+2.3*a+1.5*math.exp(-min(f['recency_hari'],900)/120)+1.0*min(f['frekuensi_12bln'],12)/12+1.1*f['donasi_jenis_sama_tahun_lalu']+.7*m['dibaca']+1.5*m['klik']+(-.8 if s['a']=='dormant' else -.3 if s['a']=='at_risk' else 0)+rng.normal(0,.4)
        if rng.random()<sig(z):
            mult={'Zakat Maal':6,'Wakaf':1.5,'Kurban':3,'Zakat Fitrah':1}.get(fund,1)
            add(did,d+dt.timedelta(days=int(min(14,rng.geometric(.3)-1))),fund,rnd(s['base']*mult*float(rng.lognormal(0,.3)),10000),camp=cid,sumber='campaign',pesan=m['pesan_id'])
        CMSG.append((m['pesan_id'],did,cid,fund,d,m['channel']))

trx=pd.DataFrame(T).sort_values(['tanggal','trx_id']).reset_index(drop=True)
msg=pd.DataFrame(MSG).sort_values(['tgl_kirim','pesan_id']).reset_index(drop=True)
# label donasi_14hari
bydon={k:sorted(v) for k,v in HIST.items()}
cf={c[0]:c[2] for c in CAMP}
def lab(r):
    h=bydon[r.donor_id]; f=cf.get(r.campaign_id,'Infak')
    return int(any(t[1]==f and 0<=(t[0]-r.tgl_kirim).days<=14 for t in h))
msg['donasi_14hari']=msg.apply(lab,axis=1)
# dataset latih (fitur as-of)
rowsL=[]
for pid,did,cid,fund,d,ch in CMSG:
    f=feats(did,d,fund); r=dict(pesan_id=pid,donor_id=did,campaign_id=cid,tgl_snapshot=d,jenis_dana=fund,channel=ch,bulan_kirim=d.month,**f)
    rowsL.append(r)
ds=pd.DataFrame(rowsL).merge(msg[['pesan_id','donasi_14hari']],on='pesan_id')
ds['split']=np.where(ds.tgl_snapshot<D(2026,2,1),'train',np.where(ds.tgl_snapshot<D(2026,5,1),'valid','test'))
ds=ds.rename(columns={'donasi_14hari':'label_donasi_14hari'})
# status siklus snapshot
SR=[]
for did,s in S.items():
    if s['a'] not in('rutin','at_risk'): continue
    inf=sorted(t[0] for t in HIST[did] if t[1]=='Infak')
    if len(inf)<3: continue
    iv=[(inf[i+1]-inf[i]).days for i in range(len(inf)-1)]
    reg=max(0,1-np.std(iv)/np.mean(iv)); last=inf[-1]; gap=(TODAY.year-last.year)*12+TODAY.month-last.month
    due=D(TODAY.year,TODAY.month,s['dom']); late=(TODAY-due).days
    done=0
    if gap==0:
        y2,m2=addm(TODAY.year,TODAY.month,1); due=D(y2,m2,s['dom']); stt,nxt,done='Belum jatuh tempo','Tidak ada notifikasi',1
    elif gap==1:
        if late<0: stt,nxt='Belum jatuh tempo','Tidak ada notifikasi'
        elif late<=3: stt,nxt='Masa toleransi',f'Pengingat 1 pada {(due+dt.timedelta(days=3)).strftime("%d %b")}'
        elif late<10: stt,nxt='Terlewat · pengingat berjalan',f'Pengingat 2 pada {(due+dt.timedelta(days=10)).strftime("%d %b")}'
        elif late<21: stt,nxt='Terlewat · pengingat berjalan',f'Pengingat 3 pada {(due+dt.timedelta(days=21)).strftime("%d %b")}'
        else: stt,nxt='Terlewat · pengingat berjalan','Seri pengingat selesai · jeda 30 hari'
    else: stt,nxt='Jeda / nonaktif otomasi','Tidak ada (seri pengingat selesai)'
    if reg<.6: stt,nxt='Di luar otomasi','Keteraturan < 0,6'
    SR.append(dict(donor_id=did,pola_hari_dalam_bulan=s['dom'],donasi_infak_terakhir=last,jatuh_tempo=due if gap<=1 else pd.NaT,berdonasi_siklus_ini=done,hari_terlewat=max(0,late) if gap==1 else None,keteraturan=round(float(reg),3),status_siklus=stt,pesan_berikutnya=nxt))
sr=pd.DataFrame(SR)
cal=pd.DataFrame([dict(tahun=y,ramadan_mulai=RAM[y][0],ramadan_selesai=RAM[y][1],idul_adha=ADHA[y]) for y in RAM])
don=don.merge(trx.groupby('donor_id').agg(total_transaksi=('trx_id','count'),total_donasi=('nominal','sum'),donasi_terakhir=('tanggal','max')).reset_index(),on='donor_id',how='left').fillna({'total_transaksi':0,'total_donasi':0})
trx.to_pickle('/home/user/mockup/data/trx.pkl')
out='/home/user/mockup/data/'
for n,df in dict(donatur=don,transaksi=trx,campaign=camp,pesan_log=msg,kalender_hijriah=cal,status_siklus=sr,dataset_latih=ds).items():
    df.to_csv(out+n+'.csv',index=False); print(n,len(df))
print('base rate',ds.label_donasi_14hari.mean(), ds.groupby('split').label_donasi_14hari.agg(['mean','count']))
print(sr.status_siklus.value_counts()); print(trx.sumber.value_counts()); print(don._archetype.value_counts())
