"""Illustrations for the week 10 content section (ส่วนที่ 2: ความรู้ก่อนปฏิบัติ).

The figures use made-up data on purpose, so the content slides teach the idea
without showing the results learners will get from drinks_shop.csv.
Output: public/ชุดเรียน/ภาพประกอบ/W10_*.png
"""
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager

project = Path(__file__).resolve().parents[1]
out = project / 'public' / 'ชุดเรียน' / 'ภาพประกอบ'
out.mkdir(parents=True, exist_ok=True)
font_manager.fontManager.addfont(str(project / 'public' / 'ชุดเรียน' / 'ชุดข้อมูล' / 'THSarabun.ttf'))
plt.rcParams.update({'font.family': 'TH SarabunPSK', 'font.size': 20, 'axes.titlesize': 24,
                     'axes.spines.top': False, 'axes.spines.right': False, 'figure.dpi': 110})

# Made-up shop: 8 weeks of daily sales with a rising trend, a weekly pattern and random ups and downs.
rng = np.random.default_rng(10)
days = pd.date_range('2026-01-05', periods=56, freq='D')
trend = np.linspace(400, 600, len(days))
weekly = np.where(days.dayofweek >= 5, 150, np.where(days.dayofweek == 0, -60, 0)).astype(float)
noise = rng.normal(0, 45, len(days))
sales = pd.Series(trend + weekly + noise, index=days).round()
GREY, BLUE, ORANGE, GREEN = '#9aa3ad', '#1f5fae', '#d9730d', '#2e8540'

# 1) The 4 parts of a time series, one panel each.
fig, ax = plt.subplots(4, 1, figsize=(11, 9.5), sharex=True)
ax[0].plot(days, sales, color=BLUE, lw=2); ax[0].set_title('ข้อมูลจริง = แนวโน้ม + รูปแบบตามฤดูกาล + ความผันผวน', loc='left')
ax[1].plot(days, trend, color=GREEN, lw=3); ax[1].set_title('แนวโน้ม (Trend): ทิศทางระยะยาว ค่อย ๆ เพิ่มจาก 400 เป็น 600 บาท', loc='left')
ax[2].bar(days, weekly, color=ORANGE, width=0.8); ax[2].axhline(0, color='black', lw=0.8)
ax[2].set_title('ฤดูกาล (Seasonality): รูปแบบที่ซ้ำทุกสัปดาห์ เสาร์–อาทิตย์ขายได้มากกว่า', loc='left')
ax[3].bar(days, noise, color=GREY, width=0.8); ax[3].axhline(0, color='black', lw=0.8)
ax[3].set_title('ความผันผวนไม่สม่ำเสมอ (Irregular): ขึ้นลงแบบคาดเดาไม่ได้ เช่น ฝนตก', loc='left')
for a in ax: a.set_ylabel('บาท')
ax[3].xaxis.set_major_formatter(matplotlib.dates.DateFormatter('%d/%m'))
fig.text(0.99, 0.005, 'ข้อมูลสมมติเพื่ออธิบายแนวคิด', ha='right', fontsize=16, color='#555')
fig.tight_layout(); fig.savefig(out / 'W10_องค์ประกอบอนุกรมเวลา.png'); plt.close(fig)

# 2) Window size: 3 rows vs 7 rows.
fig, ax = plt.subplots(figsize=(11, 5.2))
ax.plot(days, sales, color=GREY, lw=1.5, marker='o', ms=3, label='ยอดขายรายวัน (ข้อมูลจริง)')
ax.plot(days, sales.rolling(3).mean(), color=ORANGE, lw=2.5, label='ค่าเฉลี่ยเคลื่อนที่ 3 วัน (ไว แต่ยังขึ้นลงตามวันหยุด)')
ax.plot(days, sales.rolling(7).mean(), color=BLUE, lw=3, label='ค่าเฉลี่ยเคลื่อนที่ 7 วัน (เรียบ เห็นแนวโน้มชัด แต่เริ่มช้ากว่า)')
ax.set_title('ขนาดหน้าต่างมีผลต่อความเรียบของเส้น'); ax.set_ylabel('ยอดขาย (บาท)')
ax.xaxis.set_major_formatter(matplotlib.dates.DateFormatter('%d/%m'))
ax.legend(loc='upper left', fontsize=17, frameon=False)
fig.text(0.99, 0.01, 'ข้อมูลสมมติเพื่ออธิบายแนวคิด', ha='right', fontsize=16, color='#555')
fig.tight_layout(); fig.savefig(out / 'W10_ขนาดหน้าต่าง.png'); plt.close(fig)

# 3) Line chart: dates kept as text (wrong order) vs real dates.
small = pd.DataFrame({'date': ['1/11/2026', '2/11/2026', '3/11/2026', '9/11/2026', '10/11/2026', '11/11/2026', '12/11/2026'],
                      'sales': [300, 340, 380, 420, 460, 500, 540]})
wrong = small.sort_values('date')  # text sort puts 10/11, 11/11, 12/11 before 2/11
right = small.assign(date=pd.to_datetime(small['date'], format='%d/%m/%Y')).sort_values('date')
fig, ax = plt.subplots(1, 2, figsize=(12, 4.8))
ax[0].plot(wrong['date'], wrong['sales'], color='#c0392b', lw=2.5, marker='o')
ax[0].set_title('ผิด: วันที่เป็นข้อความ เรียงแบบตัวอักษร'); ax[0].tick_params(axis='x', rotation=45)
ax[1].plot(right['date'], right['sales'], color=GREEN, lw=2.5, marker='o')
ax[1].set_title('ถูก: แปลงเป็นชนิดวันที่ก่อน'); ax[1].tick_params(axis='x', rotation=45)
ax[1].xaxis.set_major_formatter(matplotlib.dates.DateFormatter('%d/%m'))
for a in ax: a.set_ylabel('ยอดขาย (บาท)')
fig.text(0.99, 0.01, 'ข้อมูลสมมติ: ยอดขายเพิ่มขึ้นทุกวัน', ha='right', fontsize=16, color='#555')
fig.tight_layout(); fig.savefig(out / 'W10_ลำดับวันที่ในกราฟ.png'); plt.close(fig)
print('saved', sorted(p.name for p in out.glob('W10_*.png')))
