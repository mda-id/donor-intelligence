"""Menyiapkan data contoh untuk aplikasi (tanpa koneksi data riil).

Membaca CSV dummy di data/dummy, melatih model propensity (pembanding LogReg vs
HistGradientBoosting), menghitung skor as-of tanggal demo, lalu menulis JSON ke public/mock.
Jalankan:  python3 scripts/build_mock_data.py
"""
import json, math, datetime as dt
from pathlib import Path
import numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier as HGB
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score, brier_score_loss, average_precision_score
from sklearn.inspection import permutation_importance

ROOT = Path(__file__).resolve().parents[1]; SRC = ROOT/'data'/'dummy'; OUT = ROOT/'public'/'mock'
OUT.mkdir(parents=True, exist_ok=True)
AS_OF = pd.Timestamp('2026-11-27')
FUNDS = ['Infak','Zakat Maal','Zakat Fitrah','Wakaf','Kurban','Donasi Bencana']
NUM = ['bulan_kirim','recency_hari','frekuensi_3bln','frekuensi_12bln','total_donasi_12bln','rata_nominal_3_terakhir','interval_median_donasi','skor_keteraturan','affinity_jenis_dana','jumlah_donasi_jenis_ini','donasi_jenis_sama_tahun_lalu','pesan_90hr','rasio_baca_90hr','rasio_klik_90hr','masa_donatur_bulan']
def design(df):
    X = df[NUM].copy()
    for f in FUNDS: X['jenis_dana_'+f] = (df['jenis_dana']==f).astype(int)
    for c in ['WhatsApp','Email']: X['channel_'+c] = (df['channel']==c).astype(int)
    return X
def wj(o, name):
    (OUT/name).write_text(json.dumps(o, ensure_ascii=False, separators=(',',':')), encoding='utf-8')

don = pd.read_csv(SRC/'donatur.csv', parse_dates=['tgl_bergabung','donasi_terakhir'])
trx = pd.read_csv(SRC/'transaksi.csv', parse_dates=['tanggal'])
msg = pd.read_csv(SRC/'pesan_log.csv', parse_dates=['tgl_kirim'])
camp = pd.read_csv(SRC/'campaign.csv', parse_dates=['tgl_mulai','tgl_selesai'])
ds = pd.read_csv(SRC/'dataset_latih.csv', parse_dates=['tgl_snapshot'])

# ---------- model: latih & evaluasi
Xd = design(ds); y = ds['label_donasi_14hari']
tr, va, te = (ds.split==s for s in ('train','valid','test'))
lr = make_pipeline(SimpleImputer(), StandardScaler(), LogisticRegression(max_iter=3000)).fit(Xd[tr], y[tr])
gb = HGB(max_iter=200, learning_rate=.05, random_state=0).fit(Xd[tr], y[tr])
def metrics(m, mask):
    p = m.predict_proba(Xd[mask])[:,1]; yy = y[mask].values
    o = np.argsort(-p); k = max(1,len(p)//10)
    gains = [round(float(yy[o][:int(len(p)*q/10)].sum()/yy.sum()),4) for q in range(1,11)]
    return dict(auc=round(roc_auc_score(yy,p),4), pr_auc=round(average_precision_score(yy,p),4), brier=round(brier_score_loss(yy,p),4),
                lift10=round(float(yy[o][:k].mean()/yy.mean()),2), base_rate=round(float(yy.mean()),4), n=int(mask.sum()), gain=gains)
imp = permutation_importance(gb, Xd[te], y[te], scoring='roc_auc', n_repeats=3, random_state=0)
order = np.argsort(-imp.importances_mean)[:10]
model_json = dict(logreg=dict(valid=metrics(lr,va), test=metrics(lr,te)), gbm=dict(valid=metrics(gb,va), test=metrics(gb,te)),
    importance=[dict(feature=Xd.columns[i], value=round(float(imp.importances_mean[i]),4)) for i in order],
    split=dict(train=int(tr.sum()), valid=int(va.sum()), test=int(te.sum())))
wj(model_json, 'model.json')
final = HGB(max_iter=200, learning_rate=.05, random_state=0).fit(Xd[tr|va], y[tr|va])

# ---------- fitur as-of untuk skor
T = {k: g.sort_values('tanggal') for k,g in trx.groupby('donor_id')}
M = {k: g for k,g in msg.groupby('donor_id')}
def feats(did, jd, fund, d=AS_OF):
    g = T.get(did); h = g[g.tanggal<=d] if g is not None else None
    f = dict(bulan_kirim=d.month)
    if h is None or len(h)==0:
        f.update(recency_hari=999,frekuensi_3bln=0,frekuensi_12bln=0,total_donasi_12bln=0,rata_nominal_3_terakhir=0,interval_median_donasi=np.nan,skor_keteraturan=0,affinity_jenis_dana=.5/3,jumlah_donasi_jenis_ini=0,donasi_jenis_sama_tahun_lalu=0)
    else:
        dd = h.tanggal.values; ds_ = (d-h.tanggal).dt.days.values
        iv = np.diff(dd[-7:]).astype('timedelta64[D]').astype(int)
        reg = max(0, 1-np.std(iv)/np.mean(iv)) if len(iv)>=2 and np.mean(iv)>0 else 0
        nf = int((h.jenis_dana==fund).sum()); ly = d - pd.DateOffset(years=1)
        same = h[(h.jenis_dana==fund) & ((h.tanggal-ly).abs().dt.days<=30)]
        f.update(recency_hari=int(ds_.min()), frekuensi_3bln=int((ds_<=90).sum()), frekuensi_12bln=int((ds_<=365).sum()),
                 total_donasi_12bln=float(h.nominal.values[ds_<=365].sum()), rata_nominal_3_terakhir=float(h.nominal.values[-3:].mean()),
                 interval_median_donasi=float(np.median(iv)) if len(iv) else np.nan, skor_keteraturan=round(reg,3),
                 affinity_jenis_dana=(nf+.5)/(len(h)+3), jumlah_donasi_jenis_ini=nf, donasi_jenis_sama_tahun_lalu=int(len(same)>0))
    mm = M.get(did); pm = mm[(mm.tgl_kirim>d-pd.Timedelta(days=90))&(mm.tgl_kirim<=d)] if mm is not None else None
    if pm is not None and len(pm):
        f.update(pesan_90hr=len(pm), rasio_baca_90hr=float(pm.dibaca.mean()), rasio_klik_90hr=float(pm.klik.mean()))
    else: f.update(pesan_90hr=0, rasio_baca_90hr=np.nan, rasio_klik_90hr=np.nan)
    f['masa_donatur_bulan'] = int((d-jd).days/30.4)
    return f

# kanal & jam terbaik
def best_channel(row):
    mm = M.get(row.donor_id)
    if mm is not None and len(mm)>=3:
        r = mm.groupby('channel').dibaca.agg(['mean','count']); r = r[r['count']>=2]
        if len(r): return r['mean'].idxmax()
    if row.consent_wa==1: return 'WhatsApp'
    return 'Email'
don['best_ch'] = don.apply(best_channel, axis=1)
rows = []
for r in don.itertuples():
    for f in FUNDS:
        x = feats(r.donor_id, r.tgl_bergabung, f); x.update(donor_id=r.donor_id, jenis_dana=f, channel=r.best_ch); rows.append(x)
F = pd.DataFrame(rows)
F['p'] = final.predict_proba(design(F))[:,1]
F['s'] = F.groupby('jenis_dana').p.rank(pct=True).mul(100).round().astype(int)
P = {(a,b):(c,d_) for a,b,c,d_ in zip(F.donor_id,F.jenis_dana,F.p,F.s)}
AFF = {(a,b):c for a,b,c in zip(F.donor_id,F.jenis_dana,F.affinity_jenis_dana)}

# ---------- donor
lastmsg = msg.groupby('donor_id').tgl_kirim.max().to_dict()
def hour_of(dd):
    h = pd.to_numeric(dd.jam_kirim.str[:2], errors='coerce'); h = h[dd.dibaca==1]
    return int(h.median()) if len(h) else 19
bh = {k: hour_of(g) for k,g in msg.groupby('donor_id')}
months = pd.period_range('2025-12','2026-11',freq='M')
trx['ym'] = trx.tanggal.dt.to_period('M')
H = trx[trx.ym.isin(months)].pivot_table(index='donor_id', columns='ym', values='nominal', aggfunc='sum', fill_value=0)
infak = trx[trx.jenis_dana=='Infak']
cnt_inf = infak.groupby('donor_id').size()
inf_iv = {}
for k,g in infak.groupby('donor_id'):
    if len(g)>=4:
        iv = np.diff(g.tanggal.values[-7:]).astype('timedelta64[D]').astype(int)
        inf_iv[k] = (max(0,1-np.std(iv)/np.mean(iv)) if np.mean(iv)>0 else 0)
zm_years = trx[trx.jenis_dana=='Zakat Maal'].groupby('donor_id').tanggal.apply(lambda s: s.dt.year.nunique())
def segmen(r, t):
    if t is None or len(t)==0: return 'Dormant'
    rec = (AS_OF-t.tanggal.max()).days; n = len(t)
    if (AS_OF-r.tgl_bergabung).days<=180: return 'Baru'
    if rec>365: return 'Dormant'
    if cnt_inf.get(r.donor_id,0)>=6 and inf_iv.get(r.donor_id,0)>=.5 and rec<=75: return 'Rutin'
    if zm_years.get(r.donor_id,0)>=2: return 'Zakat Tahunan'
    if n>=4 and 75<rec<=365: return 'At-risk'
    if rec>240: return 'Dormant'
    return 'Insidental'
donors = []
for r in don.itertuples():
    t = T.get(r.donor_id)
    hist = [int(H.loc[r.donor_id, m]/1000) if r.donor_id in H.index else 0 for m in months]
    rec = [] if t is None else [[x.tanggal.strftime('%Y-%m-%d'), x.jenis_dana, int(x.nominal)] for x in t.tail(6).iloc[::-1].itertuples()]
    donors.append(dict(id=r.donor_id, nama=r.nama_samar, kota=r.kota, provinsi=r.provinsi, bergabung=r.tgl_bergabung.strftime('%Y-%m-%d'),
        sumber=r.sumber_akuisisi, hp=r.no_hp_samar, email=r.email_samar, wa=int(r.consent_wa), em=int(r.consent_email), opt=int(r.opt_out),
        trx=int(r.total_transaksi), total=int(r.total_donasi), terakhir=None if pd.isna(r.donasi_terakhir) else r.donasi_terakhir.strftime('%Y-%m-%d'),
        ch=r.best_ch, jam=bh.get(r.donor_id,19), pesanTerakhir=None if r.donor_id not in lastmsg else lastmsg[r.donor_id].strftime('%Y-%m-%d'),
        seg=segmen(r,t), p=[int(round(P[(r.donor_id,f)][0]*1000)) for f in FUNDS], s=[int(P[(r.donor_id,f)][1]) for f in FUNDS],
        aff=[int(round(AFF[(r.donor_id,f)]*100)) for f in FUNDS], hist=hist, recent=rec))
wj(donors, 'donors.json')
wj({k:[d.strftime('%Y-%m-%d') for d in g.tanggal] for k,g in infak.groupby('donor_id') if len(g)>=4}, 'infak-dates.json')

# ---------- campaign & bulanan
cm = msg[msg.tipe=='campaign'].groupby('campaign_id').agg(pesan=('pesan_id','count'), baca=('dibaca','mean'), konversi=('donasi_14hari','mean'))
dana = trx[trx.campaign_id.notna()].groupby('campaign_id').nominal.sum()
camps = []
for c in camp.itertuples():
    m = cm.loc[c.campaign_id] if c.campaign_id in cm.index else None
    camps.append(dict(id=c.campaign_id, nama=c.nama_campaign, dana=c.jenis_dana, tema=c.tema, wilayah=c.wilayah, mulai=c.tgl_mulai.strftime('%Y-%m-%d'),
        selesai=c.tgl_selesai.strftime('%Y-%m-%d'), target=int(c.target_dana), status=c.status,
        pesan=0 if m is None else int(m.pesan), baca=None if m is None else round(float(m.baca),3), konversi=None if m is None else round(float(m.konversi),3),
        terkumpul=int(dana.get(c.campaign_id,0))))
wj(camps, 'campaigns.json')
mt = trx[trx.ym.isin(months)].groupby(['ym','sumber']).nominal.sum().unstack(fill_value=0)
wj([dict(bulan=str(m), organik=int(mt.loc[m].get('organik',0)/1e6), campaign=int(mt.loc[m].get('campaign',0)/1e6), siklus=int(mt.loc[m].get('otomasi_siklus',0)/1e6)) for m in months], 'monthly.json')
wj(dict(asOf=str(AS_OF.date()), funds=FUNDS, donatur=len(don), transaksi=len(trx), pesan=len(msg)), 'meta.json')
print('ok', {p.name: p.stat().st_size//1024 for p in OUT.glob('*.json')})
print('AUC test  logreg', model_json['logreg']['test']['auc'], ' gbm', model_json['gbm']['test']['auc'], ' lift10', model_json['gbm']['test']['lift10'])
