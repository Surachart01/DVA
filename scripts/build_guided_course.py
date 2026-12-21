"""Build synchronized guided lessons and reference outputs from lesson-specs.
Run with a Python runtime containing pandas, openpyxl and plotly.
"""
import argparse, ast, contextlib, io, json, os, shutil, tempfile
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--extra-package-dir');parser.add_argument('--weeks',nargs='*',type=int);args=parser.parse_args()
if args.extra_package_dir:
 import sys
 sys.path.insert(0,args.extra_package_dir)
import pandas as pd
import plotly.graph_objects as go
import base64, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
project=Path(__file__).resolve().parents[1];root=project.parent
base=root/'ชุดพร้อมสอน_31901-2012';public=project/'public/ชุดเรียน';examples=base/'ตัวอย่างบทเรียน'
examples.mkdir(exist_ok=True)
source=project/'src/teachingDeck.js';deck=json.loads(source.read_text().split('=',1)[1].strip().rstrip(';'))
resources_file=project/'src/courseResources.js';resources=json.loads(resources_file.read_text().split('=',1)[1].strip().rstrip(';'))
special=json.loads((project/'lesson-specs/special-weeks.json').read_text())
report=[]

def md(text):return {'cell_type':'markdown','metadata':{},'source':text.splitlines(keepends=True)}
def cell(code='',count=None,outputs=None):return {'cell_type':'code','metadata':{},'source':code.splitlines(keepends=True),'execution_count':count,'outputs':outputs or []}
def save_nb(path,cells):
 path.parent.mkdir(exist_ok=True,parents=True)
 path.write_text(json.dumps({'cells':cells,'metadata':{'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'},'language_info':{'name':'python'},'colab':{'provenance':[]}},'nbformat':4,'nbformat_minor':5},ensure_ascii=False,indent=2)+'\n')
def scalar(v):
 if v is None:return 'ว่าง'
 try:
  if pd.isna(v):return 'ว่าง'
 except (TypeError,ValueError):pass
 if hasattr(v,'item'):
  try:v=v.item()
  except (ValueError,AttributeError):pass
 if isinstance(v,(str,int,float,bool)):return v
 return str(v)
def output_md(output):
 if output['kind']=='image':return 'ผลลัพธ์เป็นกราฟ (ภาพ) ไฟล์ `ตัวอย่าง/'+output['url'].rsplit('/',1)[-1]+'`\n'
 if output['kind']=='figure':return 'ผลลัพธ์เป็นกราฟแบบโต้ตอบ ตรวจเทียบใน Notebook ตัวอย่าง หรือเปิดไฟล์ `ตัวอย่าง/'+output['url'].rsplit('/',1)[-1]+'` ในชุดเรียนย้อนหลัง\n'
 if output['kind']=='table':
  return '| '+' | '.join(map(str,output['columns']))+' |\n| '+' | '.join(['---']*len(output['columns']))+' |\n'+''.join('| '+' | '.join(str(x).replace('|','\\|') for x in row)+' |\n' for row in output['rows'])
 return '```text\n'+output['text']+'\n```\n'
def downloads(files,week):
 # Learners create a new Notebook and type along; practice notebooks contain every command and result, so they are not offered.
 return [{'label':'ดาวน์โหลดไฟล์ข้อมูล '+f,'url':'ชุดเรียน/ชุดข้อมูล/'+f} for f in files]
def content(week,id,title,items,day,**extras):return {'id':f'w{week}-{id}','type':'content','title':title,'items':items,'teachingDays':[day],'speakerNotes':'ผู้สอนอธิบายด้วยตัวอย่างจากไฟล์ฝึก ให้ผู้เรียนตรวจสอบก่อนดำเนินการต่อ',**extras}
def shape_summary(files):
 result=[]
 for f in files:
  p=base/'ชุดข้อมูล'/f
  if p.suffix=='.csv':
   df=pd.read_csv(p);result.append(f'ไฟล์ {f}: จำนวน {len(df)} แถว {len(df.columns)} คอลัมน์ ได้แก่ '+', '.join(df.columns))
  elif p.suffix=='.xlsx':
   book=pd.ExcelFile(p)
   for name in book.sheet_names:
    df=pd.read_excel(book,sheet_name=name);result.append(f'ไฟล์ {f} (ชีต {name}): จำนวน {len(df)} แถว {len(df.columns)} คอลัมน์ ได้แก่ '+', '.join(df.columns))
 return result

def data_preview(files,dtypes=None):
 """Rows of each CSV exactly as pandas shows them, for a data preview on a lesson page."""
 tables=[]
 for f in files:
  df=pd.read_csv(base/'ชุดข้อมูล'/f,dtype=(dtypes or {}).get(f))
  rows=[['NaN' if pd.isna(v) else str(v) for v in r] for r in df.itertuples(index=False)]
  tables.append({'name':f,'note':f'{len(df)} แถว · {len(df.columns)} คอลัมน์','cols':list(df.columns),'rows':rows})
 return tables

def figure_output(fig,week,i):
 name=f'W{week:02}_ขั้น{i:02}.html';path=examples/name
 fig.write_html(path,include_plotlyjs='directory',config={'responsive':True})
 public_examples=public/'ตัวอย่าง';public_examples.mkdir(parents=True,exist_ok=True)
 shutil.copy2(path,public_examples/name)
 js=examples/'plotly.min.js'
 if js.exists() and not (public_examples/js.name).exists():shutil.copy2(js,public_examples/js.name)
 return {'kind':'figure','title':f'แผนภูมิจากคำสั่งขั้นตอนที่ {i}','url':'ชุดเรียน/ตัวอย่าง/'+name,'note':'แผนภูมินี้สร้างจากชุดข้อมูลเดียวกัน สามารถเปรียบเทียบผลลัพธ์กับในไฟล์ Notebook ได้'}, {'application/vnd.plotly.v1+json':json.loads(fig.to_json()),'text/plain':'แผนภูมิ Plotly จากชุดข้อมูลฝึกปฏิบัติ','text/html':fig.to_html(full_html=False,include_plotlyjs='cdn',config={'responsive':True})}

def image_output(fig,week,i):
 # matplotlib charts (plt.show()) become a PNG shown on the check slide.
 name=f'W{week:02}_ขั้น{i:02}.png';path=examples/name
 fig.savefig(path,dpi=110,bbox_inches='tight',facecolor='white')
 public_examples=public/'ตัวอย่าง';public_examples.mkdir(parents=True,exist_ok=True)
 shutil.copy2(path,public_examples/name)
 png=base64.b64encode(path.read_bytes()).decode()
 return {'kind':'image','title':f'กราฟจากคำสั่งขั้นตอนที่ {i}','url':'ชุดเรียน/ตัวอย่าง/'+name,'note':'กราฟนี้สร้างจากการรันคำสั่งจริงกับชุดข้อมูลเดียวกัน กราฟใน Colab ของผู้เรียนควรมีลักษณะเหมือนกัน (สีอาจต่างกันเล็กน้อย)'}, {'image/png':png,'text/plain':'<Figure>'}

def clean_repr(val):
 if hasattr(val,'item') and not isinstance(val,(pd.Series,pd.DataFrame)):
  try:return repr(val.item())
  except Exception:pass
 if isinstance(val,tuple):
  return '('+', '.join(clean_repr(x) for x in val)+')'
 return repr(val)

def evaluate(code,namespace,week,i):
 tree=ast.parse(code);last=tree.body[-1];printed=io.StringIO();shown=[];value=None
 original_show=go.Figure.show;original_plt_show=plt.show;plt.close('all');plt.show=lambda *a,**k:None
 go.Figure.show=lambda self,*a,**k:shown.append(go.Figure(self))
 try:
  with contextlib.redirect_stdout(printed):
   if isinstance(last,ast.Expr):
    if len(tree.body)>1:exec(compile(ast.Module(body=tree.body[:-1],type_ignores=[]),'<lesson>','exec'),namespace)
    value=eval(compile(ast.Expression(last.value),'<lesson>','eval'),namespace)
   else:exec(compile(tree,'<lesson>','exec'),namespace)
 finally:go.Figure.show=original_show;plt.show=original_plt_show
 mpl_fig=plt.gcf() if plt.get_fignums() else None
 text=printed.getvalue();nb_outputs=[]
 if mpl_fig is not None:
  preview,data=image_output(mpl_fig,week,i);plt.close('all')
  nb_outputs.append({'output_type':'display_data','metadata':{},'data':data})
 elif shown or isinstance(value,go.Figure):
  fig=shown[-1] if shown else value
  preview,data=figure_output(fig,week,i)
  if shown:nb_outputs.append({'output_type':'display_data','metadata':{},'data':data})
  else:nb_outputs.append({'output_type':'execute_result','execution_count':i,'metadata':{},'data':data})
 elif value is not None:
  data={'text/plain':clean_repr(value)}
  if isinstance(value,pd.DataFrame):
   data['text/html']=value._repr_html_();small=value.head(10)
   # A grouped or pivoted table keeps its group labels in a named index; show that name instead of "row number".
   group_name=value.index.name if isinstance(value.index.name,str) else None
   columns=[group_name or 'ลำดับแถว']+[str(c) for c in value.columns]
   rows=[[scalar(r[0]),*[scalar(x) for x in r[1:]]] for r in small.itertuples(index=True,name=None)]
   left_note=f' · คอลัมน์ {group_name} ด้านซ้ายสุดคือกลุ่มที่ใช้สรุปข้อมูล' if group_name else ' · ลำดับแถวด้านซ้ายสุดสร้างโดยโปรแกรม ไม่ใช่คอลัมน์ในไฟล์ข้อมูล'
   preview={'kind':'table','title':'ผลลัพธ์จากการรันคำสั่ง','columns':columns,'rows':rows,'note':f'ตารางข้อมูลมีทั้งหมด {len(value)} แถว {len(value.columns)} คอลัมน์'+(' (แสดงตัวอย่าง 10 แถวแรก)' if len(value)>10 else '')+left_note}
  else:
   display=value.to_string(max_rows=14) if isinstance(value,pd.Series) else clean_repr(value)
   preview={'kind':'text','title':'ผลลัพธ์จากการรันคำสั่ง','text':display}
   if isinstance(value,pd.Series) and len(value)>14:preview['note']=f'แสดงตัวอย่างบางส่วนจากข้อมูลทั้งหมด {len(value)} รายการ'
  nb_outputs.append({'output_type':'execute_result','execution_count':i,'metadata':{},'data':data})
 elif text:
  preview={'kind':'text','title':'ผลลัพธ์จากการรันคำสั่ง','text':text.rstrip()}
 else:
  preview={'kind':'text','title':'สถานะการรันคำสั่ง','text':'รันคำสั่งสำเร็จ (ไม่มีข้อความแจ้งข้อผิดพลาด)'}
 if text:nb_outputs.insert(0,{'output_type':'stream','name':'stdout','text':text})
 return preview,nb_outputs

for spec_file in sorted((project/'lesson-specs').glob('week[0-9][0-9].json')):
 spec=json.loads(spec_file.read_text());week=spec['week']
 if args.weeks and week not in args.weeks:continue
 tag=f'W{week:02}';old=deck[week-1]
 assert week not in (1,14,15)
 assert spec['steps'] and all(s['day'] in (0,1) and s['parts'] for s in spec['steps'])
 for f in spec['files']:assert (base/'ชุดข้อมูล'/f).exists(),f
 folder=base/f'เรียนย้อนหลัง_สัปดาห์{week:02}';folder.mkdir(exist_ok=True)
 m_files=['nvc_tech_store.csv'] if week==2 else spec['files']
 slides=[content(week,'goals','จุดประสงค์การเรียนรู้ประจำสัปดาห์',spec['goals'],0),
  content(week,'files','การเตรียมไฟล์ข้อมูลและเอกสารสำหรับฝึกปฏิบัติ',[
   'ไฟล์ชุดข้อมูลต้นฉบับ (nvc_tech_store.csv): ดาวน์โหลดไฟล์ชุดข้อมูลร้านอุปกรณ์ไอที (จำนวน 36 แถว 7 คอลัมน์) เพื่อนำไปอัปโหลดเข้าสู่โปรแกรม Google Colab ผ่านเมนู Files → Upload',
   'ใบงานทบทวนก่อนเรียน (ส่วนที่ 1 · 9 ข้อ): เปิดสร้างสมุดงานใหม่ในโปรแกรม Google Colab เพื่อเขียนคำสั่งสำรวจข้อมูลทั้ง 9 ข้อด้วยตนเอง และนำผลลัพธ์มาบันทึกในเอกสารใบงาน Google Docs (.docx)',
   'การฝึกปฏิบัติและการทำแบบฝึกหัดท้ายคาบ (ส่วนที่ 3 และส่วนที่ 4): เขียนคำสั่งจัดเตรียมข้อมูลตามกระบวนการ ETL ทั้ง 10 ขั้นตอนในโปรแกรม Google Colab และทำแบบฝึกหัดปฏิบัติการท้ายคาบเรียนจำนวน 5 ข้อ (10 คะแนน) บันทึกคำตอบลงในใบงาน'
  ],0,downloads=[
   {'label':'ดาวน์โหลดไฟล์ข้อมูล nvc_tech_store.csv','url':'ชุดเรียน/ชุดข้อมูล/nvc_tech_store.csv'},
   {'label':'ดาวน์โหลดใบงานทบทวนก่อนเรียน 9 ข้อ (Google Docs .docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการ_ทบทวนก่อนเรียน_GoogleDocs.docx'}
  ]) if week==2 else content(week,'files','เตรียมไฟล์ก่อนเริ่มเรียน',[
   'ชุดข้อมูล student_register_dirty.csv (42 แถว 7 คอลัมน์): ดาวน์โหลด แล้วอัปโหลดเข้า Google Colab ที่เมนู Files → Upload',
   'Notebook: สร้าง Notebook ใหม่ใน Google Colab (เมนู File → New notebook) เพื่อพิมพ์คำสั่งตามขั้นตอนที่ 1–16 พร้อมผู้สอน',
   'ใบงานแบบฝึกหัดท้ายคาบ (.docx) 5 ข้อ 10 คะแนน: ใช้บันทึกคำตอบและผลลัพธ์จาก Google Colab'
  ],0,downloads=downloads(m_files,week)+[{'label':'ดาวน์โหลดใบงานแบบฝึกหัดท้ายคาบเรียน (.docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์04/ใบงานแบบฝึกหัดท้ายคาบ_สัปดาห์04_จันทร์.docx'}]) if week==4 else content(week,'files','การเตรียมไฟล์ข้อมูลและไฟล์ Notebook สำหรับฝึกปฏิบัติ',[
   'ดาวน์โหลดไฟล์ชุดข้อมูลจากลิงก์ด้านล่างเพื่อเตรียมฝึกปฏิบัติ',
   'สร้าง Notebook ใหม่ในโปรแกรม Google Colab (เมนู File → New notebook) จากนั้นอัปโหลดไฟล์ชุดข้อมูลผ่านเมนู Files → Upload',
   'ตรวจสอบชื่อไฟล์ชุดข้อมูลให้ถูกต้อง และรันคำสั่งในเซลล์ตามลำดับตั้งแต่เซลล์แรกเป็นต้นไป'],0,downloads=downloads(m_files,week)),
  content(week,'data','ลักษณะและโครงสร้างของชุดข้อมูลที่ใช้ฝึกปฏิบัติ (nvc_tech_store.csv)',[
   'โครงสร้างของตารางข้อมูลต้นฉบับ: ไฟล์ nvc_tech_store.csv มีจำนวน 36 แถว 7 คอลัมน์ ได้แก่ รหัสคำสั่งซื้อ (order_id), หมายเลขโทรศัพท์ลูกค้า (customer_phone), ชื่อสินค้า (product_name), หมวดหมู่สินค้า (category), จำนวนชิ้น (quantity), ยอดเงินรวม (total_price) และสถานะการชำระเงิน (payment_status)',
   'ปัญหาคุณภาพข้อมูล 4 รูปแบบที่ปรากฏในตารางข้อมูลต้นฉบับ: 1) ข้อมูลสูญหายหรือค่าว่างรวม 5 จุด 2) การบันทึกข้อมูลซ้ำซ้อน 2 คู่รายการ (ORD-105 และ ORD-118) 3) อักขระช่องว่างส่วนเกินต่อท้ายชื่อหมวดหมู่สินค้า และ 4) ค่าผิดปกติที่อยู่นอกเกณฑ์ที่กำหนด ได้แก่ จำนวนชิ้นติดลบ (-2 ชิ้น) และยอดเงินรวมสูงผิดปกติ (99,000 บาท)',
   'เป้าหมายของการจัดเตรียมข้อมูลในส่วนที่ 3 (ขั้นตอนที่ 1–10): คัดกรองและทำความสะอาดข้อมูลจากตารางข้อมูลต้นฉบับ (df จำนวน 36 แถว) ให้เป็นตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว (df_clean จำนวน 29 แถว) และส่งออกเป็นไฟล์ nvc_tech_store_clean.csv'
  ],0) if week==2 else content(week,'data','รู้จักชุดข้อมูล student_register_dirty.csv',[
   'ข้อมูลทะเบียนผู้เรียน 42 แถว 7 คอลัมน์: student_id (รหัสผู้เรียน), name (ชื่อ-นามสกุล), major (สาขาวิชา), age (อายุ), gpa (เกรดเฉลี่ยสะสม), phone (หมายเลขโทรศัพท์) และ updated_date (วันที่ปรับปรุงข้อมูล)',
   'ปัญหาที่พบในข้อมูล: 1) ค่าว่าง ได้แก่ age 1 แถว gpa 2 แถว และ phone 1 แถว 2) แถวซ้ำ 2 แถว (รหัส S006 และ S021) 3) ค่าที่อยู่นอกเกณฑ์ ได้แก่ อายุ 150 ปี (S008) และ GPA 4.75 (S019)',
   'งานของวันนี้: รายงานค่าว่าง แล้วค้นหาปัญหาที่ยังซ่อนอยู่อีก 3 มิติ (ชื่อสาขาวิชา หมายเลขโทรศัพท์ และวันที่ปรับปรุงข้อมูล) โดยยังไม่แก้ไขข้อมูล ส่วนแถวซ้ำและค่าผิดช่วงจะรายงานในวันพฤหัสบดี'
  ],0) if week==4 else content(week,'data','ลักษณะและโครงสร้างของชุดข้อมูลที่ใช้ฝึกปฏิบัติ',shape_summary(m_files)+['ศึกษารายชื่อคอลัมน์ ความหมายของข้อมูล และหน่วยวัดของแต่ละตัวแปรให้เข้าใจก่อนเริ่มวิเคราะห์ข้อมูล'],0),
  content(week,'procedure','ลำดับการจัดเตรียมข้อมูลด้วยกระบวนการ ETL',[
   'นำเข้าข้อมูล (Extract): อ่านไฟล์ CSV เข้าสู่ตาราง DataFrame และตรวจสอบชื่อคอลัมน์ ชนิดข้อมูล และขนาดตาราง',
   'ตรวจสอบคุณภาพข้อมูล: ระบุค่าว่าง ข้อมูลซ้ำ รูปแบบข้อความที่ไม่ตรงกัน และค่าที่อยู่นอกเกณฑ์ ก่อนเลือกวิธีจัดการ',
   'ปรับรูปแบบและคัดกรองข้อมูล (Transform): แก้ไขตามหลักฐานและเงื่อนไขที่กำหนด โดยเก็บตารางข้อมูลต้นฉบับไว้เปรียบเทียบ',
   'ตรวจสอบและส่งออกข้อมูล (Load): เปรียบเทียบจำนวนแถวและค่าว่างก่อน–หลัง แล้วบันทึกไฟล์ CSV ด้วย index=False'
  ],0) if week==2 else content(week,'procedure','ภาพรวมการทำงานวันนี้ (ขั้นตอนที่ 1–16)',[
   'อ่านข้อมูลและกำหนดตัวหาร (ขั้นตอนที่ 1–3): อ่านไฟล์ โดยให้คอลัมน์ phone เป็นข้อความเพื่อไม่ให้เลข 0 หาย แล้วเก็บจำนวนแถวทั้งหมดไว้ในตัวแปร row_count',
   'นับค่าว่างและคำนวณร้อยละ (ขั้นตอนที่ 4–6): ใช้ .isna().sum() นับค่าว่างของแต่ละคอลัมน์ แล้วหารด้วย row_count และคูณด้วย 100',
   'สร้างตารางรายงาน (ขั้นตอนที่ 7): รวมจำนวนและร้อยละไว้ในตารางเดียวด้วย pd.DataFrame()',
   'บันทึกและตรวจไฟล์ (ขั้นตอนที่ 8–9): บันทึกเป็นไฟล์ CSV ด้วย .to_csv() แล้วอ่านไฟล์กลับมาตรวจสอบ',
   'ตรวจมิติคุณภาพอื่นและสรุปรายงาน (ขั้นตอนที่ 10–16): ตรวจชื่อสาขาวิชา หมายเลขโทรศัพท์ และวันที่ปรับปรุงข้อมูล แล้วบันทึกเป็นไฟล์ quality_dimensions.csv'
  ],0) if week==4 else content(week,'procedure','แนวทางการฝึกปฏิบัติเขียนคำสั่งภาษา Python',['ลำดับการเรียนรู้: ศึกษาหน้าที่ของคำสั่ง → พิมพ์คำสั่งใน Google Colab → รันคำสั่ง → ตรวจสอบและแปลความหมายของผลลัพธ์','พิมพ์คำสั่งแยกเป็นขั้นตอนละ 1 เซลล์ และตรวจสอบความถูกต้องของผลลัพธ์ก่อนเริ่มขั้นตอนถัดไป','คำสั่งที่เป็นการกำหนดค่าให้ตัวแปรจะไม่แสดงผลลัพธ์ทันที ผู้เรียนสามารถตรวจสอบผลลัพธ์ได้จากคำสั่งแสดงผลในขั้นตอนถัดไป'],0)]
 # Optional spec keys: intro (replaces default opening slides), concept beforeStep/module (section intro before a step), closing, modules.
 mod=lambda x:{'module':x['module']} if x.get('module') else {}
 dl=lambda x:{'downloads':x['downloads'] if isinstance(x['downloads'],list) else downloads(m_files,week)} if x.get('downloads') else {}
 pv=lambda x:{'preview':data_preview(x['preview'],x.get('previewDtypes'))} if x.get('preview') else {}
 # Content slides may also carry ready-made mini tables, a picture or table animation, and a teaching note.
 ex=lambda x:{**({'preview':x['tables']} if x.get('tables') else {}),**({'output':x['output']} if x.get('output') else {}),**({'motion':x['motion']} if x.get('motion') else {}),**({'speakerNotes':x['notes']} if x.get('notes') else {}),**({'visual':x['visual']} if x.get('visual') else {}),**({'kicker':x['kicker']} if x.get('kicker') else {})}
 if spec.get('intro'):slides=[content(week,x['id'],x['title'],x['items'],x.get('day',0),**dl(x),**mod(x),**pv(x),**ex(x)) for x in spec['intro']]
 custom_day1_intro=any(x.get('day',0)==1 for x in spec.get('intro',[]))
 concepts={day:[content(week,f'concept-{day}-{i}',c['title'],c['items'],day,**mod(c)) for i,c in enumerate(spec['concepts']) if c['day']==day and not c.get('beforeStep')] for day in (0,1)}
 placed={}
 for i,c in enumerate(spec['concepts']):
  if c.get('beforeStep'):placed.setdefault(c['beforeStep'],[]).append(content(week,f'concept-{c["day"]}-{i}',c['title'],c['items'],c['day'],**dl(c),**mod(c),**ex(c)))
 if week==2:
  slides.append({'id':'w2-warmup','type':'warmup-drill','title':'ส่วนที่ 1: แบบฝึกหัดทบทวนก่อนเรียน (ทบทวนการสำรวจและวิเคราะห์ข้อมูล 9 ข้อ · เวลา 30 นาที)','teachingDays':[0],'speakerNotes':'ให้ผู้เรียนเปิด Google Colab เขียนคำสั่งวิเคราะห์สำรวจข้อมูลทั้ง 9 ข้อด้วยตนเอง แล้วบันทึกผลลงในใบงาน Google Docs เมื่อครบเวลาแล้วผู้สอนจึงสรุปผลการวิเคราะห์ร่วมกัน'})
 slides.extend(concepts[0])
 if week==2:
  slides.append({'id':'w2-etl-theory','type':'w2-etl-theory','title':'แผนภาพจำลองกระบวนการ ETL และกรณีศึกษาการแก้ไขปัญหาคุณภาพข้อมูล 4 รูปแบบ','teachingDays':[0],'speakerNotes':'ผู้สอนใช้แผนภาพนี้สรุปกระบวนการ Extract → Transform → Load และคลิกเปรียบเทียบตารางข้อมูลก่อนและหลังการแก้ไขปัญหาทั้ง 4 รูปแบบให้ผู้เรียนเข้าใจแนวคิดก่อนเริ่มเขียนคำสั่ง'})
  slides.append({'id':'w2-etl-explorer','type':'w2-etl-explorer','title':'สรุปคำสั่งการจัดเตรียมข้อมูล (ETL) ทั้ง 10 ขั้นตอน','teachingDays':[0],'speakerNotes':'ผู้สอนใช้หน้านี้แนะนำภาพรวมคำสั่งทั้ง 10 ขั้นตอนก่อนเริ่มพาผู้เรียนพิมพ์ทีละขั้นตอน'})
 if week==4:
  slides.append({'id':'w4-report-explorer','type':'w4-report-explorer','title':'สรุปคำสั่งการจัดทำรายงานคุณภาพข้อมูลทั้ง 16 ขั้นตอน','teachingDays':[0],'speakerNotes':'ผู้สอนใช้หน้านี้แนะนำภาพรวมคำสั่งทั้ง 16 ขั้นตอนสำหรับคาบเรียนวันจันทร์ก่อนเริ่มพาผู้เรียนพิมพ์ทีละขั้นตอน'})
 switch=False
 day2_learners=[];day2_references=[]
 intro=f'# {tag} — {old["title"]}\n\n## จุดประสงค์การเรียนรู้\n'+''.join('- '+g+'\n' for g in spec['goals'])+'\n## การเตรียมไฟล์ข้อมูล\n'+''.join('- '+f+'\n' for f in m_files)+'\nอัปโหลดไฟล์ข้อมูลผ่านเมนู Files ในโปรแกรม Google Colab แล้วพิมพ์คำสั่งและรันผลลัพธ์ตามลำดับทีละขั้นตอน\n\n'
 intro+='## โครงสร้างชุดข้อมูล\n'+''.join('- '+x+'\n' for x in shape_summary(m_files))
 learners=[md(intro)];references=[md(intro)];reader=[intro];teacher=[intro];namespace={};previous=os.getcwd();exports=[]
 with tempfile.TemporaryDirectory(prefix='dva-lessons-') as work:
  workdir=Path(work)
  for f in spec['files']:shutil.copy2(base/'ชุดข้อมูล'/f,workdir/f)
  if week==2 and (base/'ชุดข้อมูล'/'nvc_coffee_shop.csv').exists():shutil.copy2(base/'ชุดข้อมูล'/'nvc_coffee_shop.csv',workdir/'nvc_coffee_shop.csv')
  os.chdir(workdir)
  try:
   if week==2:
    w2_rev_header='---\n\n# ส่วนที่ 1: แบบฝึกหัดทบทวนก่อนเรียน (ทบทวนคำสั่งพื้นฐานจากสัปดาห์ที่ 1 · เวลา 30 นาที)\n\nคำชี้แจง: ให้ผู้เรียนเขียนคำสั่งทบทวนการนำเข้าและสำรวจข้อมูล `nvc_tech_store.csv` ลงในเซลล์โค้ดทั้ง 3 ข้อด้านล่างก่อนเริ่มเรียนเนื้อหาใหม่\n'
    learners.append(md(w2_rev_header));references.append(md(w2_rev_header));reader.append(w2_rev_header);teacher.append(w2_rev_header)
    w2_rev_items=[
     ('ข้อที่ 1: ทบทวนการนำเข้าข้อมูลและกำหนดชนิดข้อมูลหมายเลขโทรศัพท์','เขียนคำสั่งนำเข้าไลบรารี `pandas` และอ่านไฟล์ `nvc_tech_store.csv` ลงในตัวแปร `df` โดยกำหนดชนิดข้อมูลของคอลัมน์ `customer_phone` เป็น `string` จากนั้นแสดงข้อมูลตัวอย่าง 3 แถวแรก',"import pandas as pd\ndf = pd.read_csv('nvc_tech_store.csv', dtype={'customer_phone': 'string'})\ndf.head(3)",'นำเข้าตารางข้อมูลขนาด 36 แถว 7 คอลัมน์ โดยหมายเลขโทรศัพท์ยังคงแสดงเลข 08 นำหน้าครบถ้วน'),
     ('ข้อที่ 2: ทบทวนการสำรวจขนาดตารางและรายชื่อคอลัมน์','เขียนคำสั่งตรวจสอบขนาดของตารางด้วยคำสั่ง `df.shape` และแสดงรายชื่อคอลัมน์ทั้งหมดด้วยคำสั่ง `df.columns`','df.shape, df.columns.tolist()','ตารางข้อมูลต้นฉบับมีขนาด (36, 7) คือ 36 แถว 7 คอลัมน์'),
     ('ข้อที่ 3: ทบทวนการตรวจสอบจำนวนค่าว่างและค่าสถิติพื้นฐาน','เขียนคำสั่งนับจำนวนค่าว่างแยกตามรายคอลัมน์ด้วยคำสั่ง `df.isna().sum()` และคำนวณค่าสถิติพื้นฐานด้วยคำสั่ง `df.describe()`','df.isna().sum()\ndf.describe()','พบค่าว่างรวม 5 จุด และพบค่าผิดปกติในคอลัมน์ quantity (-2 ชิ้น) และ total_price (99,000 บาท)')
    ]
    for r_idx,(r_title,r_prompt,r_code,r_ans) in enumerate(w2_rev_items,1):
     r_preview,r_outputs=evaluate(r_code,namespace,week,r_idx)
     r_md=f'## {r_title}\n\n**โจทย์:** {r_prompt}\n'
     r_chk=f'### แนวคำตอบทบทวน\n\n'+output_md(r_preview)+f'\n**สรุปผล:** {r_ans}\n'
     learners.extend([md(r_md),cell()]);references.extend([md(r_md),cell(r_code,r_idx,r_outputs),md(r_chk)]);reader.extend([r_md,r_chk]);teacher.extend([r_md,r_chk])
    w2_theory_md='---\n\n# ส่วนที่ 2: ทฤษฎีและหลักการจัดเตรียมข้อมูล (ETL)\n\n'+'\n'.join('## '+c['title']+'\n'+''.join('- '+item+'\n' for item in c['items']) for c in spec['concepts'] if c['day']==0)+'\n---\n\n# ส่วนที่ 3: การฝึกปฏิบัติการจัดเตรียมข้อมูลด้วยกระบวนการ ETL (ขั้นตอนที่ 1–10)\n'
    learners.append(md(w2_theory_md));references.append(md(w2_theory_md));reader.append(w2_theory_md);teacher.append(w2_theory_md)
   for i,s in enumerate(spec['steps']+([{'day':1,'_review':True}] if week==4 and all(x['day']==0 for x in spec['steps']) else []),1):
    if s['day']==1 and not switch:
     if week==2:
      w2_ex_questions=[
       ('ข้อที่ 1 (2 คะแนน): เปรียบเทียบขนาดของตารางข้อมูลก่อนและหลังทำ ETL','เขียนคำสั่งแสดงขนาดของตาราง `df.shape` เปรียบเทียบกับ `df_clean.shape` และระบุว่ามีแถวข้อมูลที่มีปัญหาถูกคัดกรองออกไปทั้งหมดกี่แถว','df.shape, df_clean.shape','ตารางข้อมูลต้นฉบับมี 36 แถว และตารางข้อมูลที่ผ่านการจัดเตรียมแล้วเหลือ 29 แถว แสดงว่ามีแถวข้อมูลที่มีปัญหาถูกคัดกรองออกไปทั้งหมด 7 แถว'),
       ('ข้อที่ 2 (2 คะแนน): ตรวจสอบจำนวนค่าว่างคงเหลือในตาราง df_clean','เขียนคำสั่งตรวจสอบจำนวนค่าว่างคงเหลือด้วยคำสั่ง `df_clean.isna().sum()` และระบุว่าคอลัมน์ใดที่ยังคงมีค่าว่างเหลืออยู่ และเหลืออยู่กี่แถว พร้อมอธิบายเหตุผล','df_clean.isna().sum()','คอลัมน์ customer_phone ยังคงมีค่าว่างเหลืออยู่ 2 แถว เนื่องจากเป็นรายการที่มีมูลค่าการซื้อขายครบถ้วนแต่ไม่ได้ระบุหมายเลขโทรศัพท์'),
       ('ข้อที่ 3 (2 คะแนน): สรุปจำนวนรายการสินค้าแยกตามหมวดหมู่ภายหลังการจัดเตรียมข้อมูล','เขียนคำสั่งนับจำนวนรายการสินค้าแต่ละหมวดหมู่ด้วยคำสั่ง `df_clean[\'category\'].value_counts()` และระบุจำนวนรายการของทั้ง 3 หมวดหมู่',"df_clean['category'].value_counts()",'หมวดหมู่ อุปกรณ์ต่อพ่วง มี 12 รายการ, สายและหน่วยความจำ มี 11 รายการ และ อุปกรณ์เสียง มี 6 รายการ (รวม 29 รายการ)'),
       ('ข้อที่ 4 (2 คะแนน): ตรวจสอบค่าสถิติพื้นฐานของตาราง df_clean','เขียนคำสั่งคำนวณค่าสถิติพื้นฐานด้วยคำสั่ง `df_clean.describe()` และระบุค่าเฉลี่ย (`mean`) ค่าต่ำสุด (`min`) และค่าสูงสุด (`max`) ของคอลัมน์ `total_price`','df_clean.describe()','ภายหลังการทำ ETL คอลัมน์ total_price มีค่าเฉลี่ย (mean) เท่ากับ 754.83 บาท, ค่าต่ำสุด (min) เท่ากับ 180.00 บาท และค่าสูงสุด (max) เท่ากับ 2,580.00 บาท'),
       ('ข้อที่ 5 (2 คะแนน): ตรวจสอบความถูกต้องของไฟล์ CSV ที่บันทึกออก','เขียนคำสั่งอ่านไฟล์ `nvc_tech_store_clean.csv` ขึ้นมาแสดงข้อมูลตัวอย่าง 5 แถวแรกด้วยคำสั่ง `pd.read_csv(\'nvc_tech_store_clean.csv\').head()` เพื่อยืนยันความถูกต้องของไฟล์',"pd.read_csv('nvc_tech_store_clean.csv').head()",'ไฟล์ nvc_tech_store_clean.csv สามารถอ่านกลับมาใช้งานได้ถูกต้อง มี 7 คอลัมน์มาตรฐานโดยไม่มีคอลัมน์ Unnamed: 0 เพิ่มขึ้นมา')
      ]
      w2_ex_header='---\n\n# ส่วนที่ 3: แบบฝึกหัดปฏิบัติการท้ายคาบเรียนวันจันทร์ (เวลา 40 นาที · 10 คะแนน)\n\nคำชี้แจง: ให้ผู้เรียนเขียนคำสั่งภาษา Python ลงในเซลล์ว่างด้านล่างของแต่ละข้อ และพิมพ์สรุปคำตอบที่ได้จากตารางข้อมูล `df_clean`\n'
      learners.append(md(w2_ex_header));references.append(md(w2_ex_header));reader.append(w2_ex_header);teacher.append(w2_ex_header)
      for q_idx,(q_title,q_prompt,q_code,q_ans) in enumerate(w2_ex_questions,1):
       q_preview,q_outputs=evaluate(q_code,namespace,week,100+q_idx)
       q_md=f'## {q_title}\n\n**โจทย์:** {q_prompt}\n'
       a_student_md='**คำตอบของผู้เรียน:** (พิมพ์คำตอบที่สรุปได้จากผลลัพธ์ตรงนี้)\n'
       a_teacher_md=f'### แนวคำตอบและผลลัพธ์ (สำหรับผู้สอน)\n\n'+output_md(q_preview)+f'\n**สรุปคำตอบ:** {q_ans}\n'
       learners.extend([md(q_md),cell(),md(a_student_md)])
       references.extend([md(q_md),cell(q_code,100+q_idx,q_outputs),md(a_teacher_md)])
       reader.append(q_md+'\n'+a_student_md);teacher.append(q_md+'\n'+a_teacher_md)
      for ex_idx,ex in enumerate(spec.get('exercises',[])):
       if ex.get('day',0)==0:
        if ex_idx==0:
         slides.append({'id':'w2-closing-lab','type':'w2-closing-lab','title':ex['title'],'teachingDays':[0],'speakerNotes':'ให้ผู้เรียนลงมือทำแบบฝึกหัดท้ายคาบทั้ง 5 ข้อในโปรแกรม Google Colab และบันทึกคำตอบลงในใบงาน Google Docs (เวลา 40 นาที · 10 คะแนน) สามารถคลิกเลือกดูโจทย์แต่ละข้อบนหน้าจอได้'})
        else:
         slides.append(content(week,f'exercise-0-{ex_idx}',ex['title'],ex['items'],0))
      w2_sheet_student='# ใบงานทบทวนก่อนเรียนและแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (สัปดาห์ที่ 2 วันจันทร์ · 3 ชั่วโมง)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล\n**ชุดข้อมูลที่ใช้:** `nvc_tech_store.csv`\n\n---\n\n# ส่วนที่ 1: แบบฝึกหัดทบทวนก่อนเรียน (เวลา 30 นาที)\n\n'+'\n'.join(f'## {rt}\n- **โจทย์:** {rp}\n- **คำสั่งที่ใช้:** `............................................................`\n' for rt,rp,_,_ in w2_rev_items)+'\n---\n\n# ส่วนที่ 2: แบบฝึกหัดปฏิบัติการท้ายคาบเรียนวันจันทร์ (เวลา 40 นาที · 10 คะแนน)\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งที่ใช้:** `............................................................`\n- **สรุปคำตอบจากผลลัพธ์:** `............................................................`\n' for qt,qp,_,_ in w2_ex_questions)
      w2_sheet_teacher='# เฉลยใบงานทบทวนก่อนเรียนและแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (สัปดาห์ที่ 2 วันจันทร์ · สำหรับผู้สอน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล\n**ชุดข้อมูลที่ใช้:** `nvc_tech_store.csv`\n\n---\n\n# ส่วนที่ 1: เฉลยแบบฝึกหัดทบทวนก่อนเรียน (30 นาที)\n\n'+'\n'.join(f'## {rt}\n- **โจทย์:** {rp}\n- **คำสั่งเฉลย:**\n```python\n{rc}\n```\n- **สรุปผล:** {ra}\n' for rt,rp,rc,ra in w2_rev_items)+'\n---\n\n# ส่วนที่ 2: เฉลยแบบฝึกหัดปฏิบัติการท้ายคาบเรียนวันจันทร์ (10 คะแนน)\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งเฉลย:**\n```python\n{qc}\n```\n- **แนวคำตอบ (2 คะแนน):** {qa}\n' for qt,qp,qc,qa in w2_ex_questions)
      (folder/'แบบฝึกหัดท้ายคาบ_สัปดาห์02_จันทร์.md').write_text(w2_sheet_student)
      (base/'สำหรับครู/เฉลยแบบฝึกหัดท้ายคาบ_สัปดาห์02_จันทร์.md').write_text(w2_sheet_teacher)
     if week==4:
      w4_ex_questions=[
       ('ข้อที่ 1 (2 คะแนน): การระบุจำนวนแถวต้นฉบับและตัวหารที่ใช้คำนวณร้อยละ','เขียนคำสั่งแสดงจำนวนแถวทั้งหมดของตาราง `df` ด้วยคำสั่ง `len(df)` และระบุค่าตัวหารที่ใช้คำนวณร้อยละ พร้อมอธิบายเหตุผลว่าเหตุใดจึงยังไม่เรียกตัวหารนี้ว่าจำนวนผู้เรียนที่ไม่ซ้ำกัน','row_count = len(df)\nrow_count','จำนวนแถวทั้งหมดและตัวหารเท่ากับ 42 แถว เนื่องจากตารางข้อมูลต้นฉบับยังมีสำเนาข้อมูลที่บันทึกซ้ำซ้อนรวมอยู่ 2 แถว จึงต้องระบุหน่วยว่าเป็นจำนวนแถวข้อมูลต้นฉบับ ไม่ใช่จำนวนผู้เรียนที่ไม่ซ้ำกัน'),
       ('ข้อที่ 2 (2 คะแนน): การคำนวณจำนวนและร้อยละของข้อมูลสูญหาย (age, gpa, phone)','เขียนคำสั่งคำนวณจำนวนค่าว่าง (`df.isna().sum()`) และร้อยละของค่าว่างเทียบกับตัวหาร (`missing_count / row_count * 100`) จากนั้นระบุจำนวนและค่าร้อยละของคอลัมน์ `age`, `gpa` และ `phone`',"missing_count = df.isna().sum()\nmissing_percent = missing_count / row_count * 100\nprint(missing_count[['age', 'gpa', 'phone']])\nprint(missing_percent[['age', 'gpa', 'phone']])",'คอลัมน์ age มีค่าว่าง 1 แถว (ร้อยละ 2.380952), คอลัมน์ gpa มีค่าว่าง 2 แถว (ร้อยละ 4.761905) และคอลัมน์ phone มีค่าว่าง 1 แถว (ร้อยละ 2.380952)'),
       ('ข้อที่ 3 (2 คะแนน): การสร้างตารางรายงาน missing_report ด้วย pd.DataFrame()','เขียนคำสั่งสร้างตาราง DataFrame ชื่อ `missing_report` สำหรับรายงานค่าว่างของทั้ง 7 คอลัมน์ โดยกำหนดให้มี 4 คอลัมน์ ได้แก่ `issue` (ชื่อคอลัมน์ต้นทาง), `count` (จำนวนค่าว่าง), `denominator` (ตัวหาร 42 แถว) และ `percent` (ร้อยละของค่าว่าง) **คำใบ้:** `missing_count.index` คือรายชื่อคอลัมน์ต้นทางที่อยู่ในดัชนี และ `missing_count.values` คือค่าตัวเลขของแต่ละคอลัมน์ ส่วน `denominator` กำหนดเป็น `row_count` ได้ค่าเดียวทุกแถว',"missing_report = pd.DataFrame({\n    'issue': missing_count.index,\n    'count': missing_count.values,\n    'denominator': row_count,\n    'percent': missing_percent.values\n})\nmissing_report",'ได้ตาราง missing_report ขนาด 7 แถว 4 คอลัมน์ (issue, count, denominator, percent) โดยตัวหารทุกแถวมีค่าเท่ากับ 42'),
       ('ข้อที่ 4 (2 คะแนน): การบันทึกไฟล์รายงาน CSV และการอ่านไฟล์กลับมาตรวจสอบ','เขียนคำสั่งบันทึกตาราง `missing_report` เป็นไฟล์ชื่อ `quality_report_practice.csv` โดยกำหนด `index=False` และ `encoding=\'utf-8-sig\'` จากนั้นเขียนคำสั่ง `pd.read_csv(\'quality_report_practice.csv\')` เพื่ออ่านไฟล์กลับมาตรวจสอบ',"missing_report.to_csv('quality_report_practice.csv', index=False, encoding='utf-8-sig')\npd.read_csv('quality_report_practice.csv')",'ไฟล์ quality_report_practice.csv ถูกบันทึกและอ่านกลับมาได้ครบ 7 แถว 4 คอลัมน์ (issue, count, denominator, percent) โดยไม่มีคอลัมน์ตัวเลขลำดับแถวเกินมา'),
       ('ข้อที่ 5 (2 คะแนน): การสรุปผลการตรวจสอบคุณภาพข้อมูลและข้อเสนอแนะก่อนทำความสะอาด','จากผลการสำรวจและตารางรายงาน ให้เขียนสรุปผลการตรวจสอบคุณภาพข้อมูลและข้อเสนอแนะก่อนนำข้อมูลไปทำความสะอาด (ความยาว 2–3 ประโยค) ลงในใบงาน','df.duplicated().sum(), int((~df["age"].between(15, 60) & df["age"].notna()).sum()), int((~df["gpa"].between(0, 4) & df["gpa"].notna()).sum())','แนวคำตอบสรุป: ชุดข้อมูลต้นฉบับจำนวน 42 แถว พบข้อมูลสูญหายในคอลัมน์ gpa 2 แถว (ร้อยละ 4.76), age 1 แถว (ร้อยละ 2.38) และ phone 1 แถว (ร้อยละ 2.38) รวมถึงมีสำเนาซ้ำ 2 แถวและค่าที่อยู่นอกเกณฑ์ ดังนั้นจึงควรตรวจสอบหลักฐานต้นทางและทำความสะอาดข้อมูลก่อนนำไปคำนวณสถิติหรือวิเคราะห์ผล')
      ]
      w4_ex_header='---\n\n# ส่วนที่ 3: แบบฝึกหัดปฏิบัติการท้ายคาบเรียนวันจันทร์ (เวลา 30 นาที · 10 คะแนน)\n\nคำชี้แจง: ให้ผู้เรียนเขียนคำสั่งภาษา Python ลงในเซลล์ว่างด้านล่างของแต่ละข้อ และนำผลลัพธ์ไปบันทึกในใบงาน `ใบงานแบบฝึกหัดท้ายคาบ_สัปดาห์04_จันทร์.docx`\n'
      learners.append(md(w4_ex_header));references.append(md(w4_ex_header));reader.append(w4_ex_header);teacher.append(w4_ex_header)
      for q_idx,(q_title,q_prompt,q_code,q_ans) in enumerate(w4_ex_questions,1):
       q_preview,q_outputs=evaluate(q_code,namespace,week,200+q_idx)
       q_md=f'## {q_title}\n\n**โจทย์:** {q_prompt}\n'
       a_student_md='**คำตอบของผู้เรียน:** (พิมพ์คำตอบและสรุปผลลัพธ์ลงในใบงาน)\n'
       a_teacher_md=f'### แนวคำตอบและผลลัพธ์ (สำหรับผู้สอน)\n\n'+output_md(q_preview)+f'\n**สรุปคำตอบ:** {q_ans}\n'
       learners.extend([md(q_md),cell(),md(a_student_md)])
       references.extend([md(q_md),cell(q_code,200+q_idx,q_outputs),md(a_teacher_md)])
       reader.append(q_md+'\n'+a_student_md);teacher.append(q_md+'\n'+a_teacher_md)
      slides.append({'id':'w4-closing-lab','type':'w4-closing-lab','title':'แบบฝึกหัดปฏิบัติการท้ายคาบเรียน: การจัดทำรายงานคุณภาพข้อมูล (10 คะแนน)','teachingDays':[0],'speakerNotes':'ให้ผู้เรียนลงมือทำแบบฝึกหัดท้ายคาบทั้ง 5 ข้อในโปรแกรม Google Colab และบันทึกคำตอบลงในใบงาน Google Docs / Word (เวลา 30 นาที · 10 คะแนน) โดยไม่เปิดเผยเฉลยก่อนผู้เรียนส่งงาน'})
      slides.append({'id':'w4-monday-summary','type':'knowledge-check','title':'สรุปและตรวจสอบความเข้าใจท้ายคาบเรียนวันจันทร์','teachingDays':[0],'questions':[
       {'question':'เหตุใดในการคำนวณร้อยละของปัญหาคุณภาพข้อมูล จึงต้องระบุตัวหาร (Denominator) คู่กับค่าร้อยละเสมอ?','answer':'เพื่อให้ผู้รับรายงานทราบฐานของการคำนวณอย่างชัดเจน เช่น ร้อยละ 4.76 คำนวณจากจำนวนแถวต้นฉบับทั้งหมด 42 แถว (ซึ่งรวมสำเนาซ้ำ 2 แถว) ไม่ใช่จำนวนผู้เรียนที่ไม่ซ้ำกัน'},
       {'question':'การส่งออกตารางรายงานด้วย index_label=\'column\' ต่างจากการใช้ index=False อย่างไร และควรเลือกใช้เมื่อใด?','answer':'ใช้ index_label=\'column\' เมื่อชื่อรายการสำคัญ (เช่น ชื่อคอลัมน์ต้นทาง) ถูกเก็บอยู่ในดัชนี (Index) ของตาราง และใช้ index=False เมื่อตารางมีคอลัมน์เก็บชื่อรายการ (เช่น คอลัมน์ issue) อยู่แล้วเพื่อไม่ให้มีตัวเลขลำดับแถวเกินมา'},
       {'question':'เมื่อพบค่าว่างและปัญหาคุณภาพข้อมูลมิติอื่นจากรายงาน เหตุใดจึงต้องจัดทำและบันทึกรายงานก่อนลงมือลบหรือแก้ไขข้อมูล?','answer':'เพื่อบันทึกหลักฐานสภาพปัญหาของข้อมูลต้นฉบับไว้ตรวจสอบย้อนกลับ และใช้เป็นข้อมูลประกอบการตัดสินใจเลือกวิธีทำความสะอาดข้อมูลที่เหมาะสมในขั้นตอนถัดไป'}
      ],'speakerNotes':'ผู้สอนใช้คำถาม 3 ข้อนี้สรุปบทเรียนวันจันทร์ร่วมกับผู้เรียน ก่อนนัดหมายการเรียนต่อในวันพฤหัสบดี'})
      w4_sheet_teacher='# เฉลยใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (สัปดาห์ที่ 4 วันจันทร์ · สำหรับผู้สอน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล\n**ชุดข้อมูลที่ใช้:** `student_register_dirty.csv` (42 แถว 7 คอลัมน์)\n\n---\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งเฉลย:**\n```python\n{qc}\n```\n- **แนวคำตอบ (2 คะแนน):** {qa}\n' for qt,qp,qc,qa in w4_ex_questions)
      (base/'สำหรับครู/เฉลยแบบฝึกหัดท้ายคาบ_สัปดาห์04_จันทร์.md').write_text(w4_sheet_teacher)
     if week==2:
      slides.append(content(week,'tuesday','การเริ่มต้นสร้างสมุดงานใหม่จากศูนย์และการเตรียมชุดข้อมูล (คาบเรียน 2 ชั่วโมง)',[
       'สร้างสมุดงานใหม่จากศูนย์ (New Notebook): ให้ผู้เรียนเปิดโปรแกรม Google Colab และสร้างไฟล์สมุดงานใหม่ตั้งแต่ต้น (ไม่ทำต่อจากไฟล์เดิมของครั้งที่แล้ว) เพื่อฝึกทักษะการเริ่มต้นโปรเจกต์วิเคราะห์ข้อมูลซ้ำด้วยตนเอง',
       'ดาวน์โหลดและอัปโหลดไฟล์ชุดข้อมูลใหม่ (nvc_store_sales.xlsx): ดาวน์โหลดไฟล์สมุดงาน Excel จากปุ่มด้านล่าง แล้วอัปโหลดเข้าสู่สมุดงานใหม่ผ่านเมนู Files → Upload (ใช้เฉพาะแผ่นงาน Branch_Orders_Dirty สำหรับฝึกเทคนิคการทำความสะอาดข้อมูล)',
       'ฝึกปฏิบัติครบวงจรตั้งแต่ขั้นตอนที่ 1–12: เริ่มเขียนคำสั่งใหม่ตั้งแต่การนำเข้าไลบรารี import pandas as pd, การสำรวจโครงสร้างตารางพื้นฐาน (.shape, .head, .dtypes, .isna, .describe), การใช้เทคนิคทำความสะอาดข้อมูล 7 รูปแบบ ไปจนถึงการตรวจสอบคุณภาพและส่งออกไฟล์ CSV'
      ],1,downloads=[
       {'label':'1. ดาวน์โหลดไฟล์ชุดข้อมูลฝึกในคาบ (nvc_store_sales.xlsx)','url':'ชุดเรียน/ชุดข้อมูล/nvc_store_sales.xlsx'},
       {'label':'2. ดาวน์โหลดไฟล์ชุดข้อมูลแบบฝึกหัดท้ายคาบ (nvc_bookstore_dirty.xlsx)','url':'ชุดเรียน/ชุดข้อมูล/nvc_bookstore_dirty.xlsx'},
       {'label':'3. ดาวน์โหลดใบงานแบบฝึกหัดท้ายคาบ 5 ข้อ (Google Docs .docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการท้ายคาบ_สัปดาห์ที่02_อังคาร_GoogleDocs.docx'}
      ]))
     elif s.get('_review'):
      rv_dl=[{'label':'ดาวน์โหลดใบงานภารกิจ: ฟังก์ชันและพารามิเตอร์ของ Pandas (.docx · ส่งสัปดาห์ถัดไป)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์04/ใบงานภารกิจ_ฟังก์ชันและพารามิเตอร์_Pandas_สัปดาห์04.docx'}]
      slides.append(content(week,'thu-overview','แผนการเรียนรู้คาบออนไลน์: เจาะลึก Function & Parameter ของ Pandas (120 นาที)',[
       'รูปแบบการเรียนออนไลน์: เน้นทำความเข้าใจกลไกของคำสั่ง (Function) และตัวกำหนดเงื่อนไข (Parameter) ผ่านสไลด์จำลองผลลัพธ์และเกมตอบคำถาม โดยไม่ต้องเปิด Google Colab เขียนโค้ดสดระหว่างเรียน',
       'ส่วนที่ 1 (20 นาที) โครงสร้างไวยากรณ์: แยกแยะความแตกต่างระหว่าง Object (df), Attribute (.shape), Function (.head()) และ Parameter (dtype=..., axis=..., subset=...)',
       'ส่วนที่ 2 (45 นาที) คลัง 16 ฟังก์ชันและห้องทดลอง Parameter: ศึกษา 16 ฟังก์ชันหลักใน 5 หมวดหมู่ พร้อมกดสลับ Parameter เพื่อดูตารางผลลัพธ์เปรียบเทียบก่อน–หลังแบบโต้ตอบ',
       'ส่วนที่ 3 (40 นาที) เกมพิชิตภารกิจ Pandas (3 ด่าน 15 ข้อ): ร่วมสนุกตอบคำถามแนวเกมส์เลือกฟังก์ชัน แก้บั๊กพารามิเตอร์ และทายผลลัพธ์จากตารางข้อมูล',
       'ส่วนที่ 4 (15 นาที) มอบหมายใบงานส่งสัปดาห์หน้า: ดาวน์โหลดเอกสารใบงาน 10 ข้อ (10 คะแนน) ไปทำและส่งใน Google Classroom ภายในสัปดาห์ถัดไป'],1,downloads=rv_dl))
      slides.append({'id':'w4-syntax-visualizer','type':'w4-syntax-visualizer','title':'ผ่าโครงสร้างคำสั่ง Pandas: Object · Function · Parameter · Argument และ 4 กฎเหล็ก','teachingDays':[1],'speakerNotes':'ผู้สอนคลิกแต่ละส่วนของคำสั่งเพื่อชี้ให้ผู้เรียนเห็นโครงสร้าง Object, Function, Parameter, Argument และอธิบาย 4 กฎเหล็กที่ผู้เรียนมักเขียนผิด'})
      slides.append({'id':'w4-fn-lab','type':'w4-fn-lab','title':'คลัง 16 ฟังก์ชันหลักของ Pandas และห้องทดลองสลับค่า Parameter แบบโต้ตอบ','teachingDays':[1],'speakerNotes':'ผู้สอนเลือกหมวดหมู่ทั้ง 5 หมวด อธิบายหน้าที่ของแต่ละฟังก์ชัน ตารางเจาะลึกพารามิเตอร์ และกดปุ่มห้องทดลองสลับค่า Parameter เพื่อเปรียบเทียบตารางผลลัพธ์ให้ผู้เรียนดูสดบนหน้าจอ'})
      slides.append({'id':'w4-pandas-game','type':'w4-pandas-game','title':'เกมพิชิตภารกิจ Pandas Master Arena (3 ด่าน · 15 ภารกิจท้าทาย)','teachingDays':[1],'speakerNotes':'ผู้สอนเปิดเกมให้ผู้เรียนร่วมกันตอบผ่านไมโครโฟนหรือช่องแชตทีละภารกิจ สะสมคะแนน XP และคอมโบ พร้อมอ่านคำอธิบายกลไกของ Parameter ทันทีที่เฉลย'})
      slides.append({'id':'w4-thu-assignment','type':'w4-thu-assignment','title':'ภารกิจใบงานประจำสัปดาห์: การประยุกต์ใช้ Function & Parameter (10 คะแนน · ส่งสัปดาห์ถัดไป)','teachingDays':[1],'speakerNotes':'ผู้สอนอธิบายโจทย์ใบงานทั้ง 10 ข้อ (3 ตอน) และให้ผู้เรียนดาวน์โหลดไฟล์ .docx ไปทำส่งภายในสัปดาห์ถัดไป'})
     elif not custom_day1_intro:
      slides.append(content(week,'tuesday','การเตรียมความพร้อมก่อนเริ่มเรียน',['เปิดไฟล์ Notebook ที่ใช้เรียน และอัปโหลดไฟล์ชุดข้อมูลผ่านเมนู Files','หากระบบเริ่มต้นสภาพแวดล้อมการทำงานใหม่ ให้อัปโหลดไฟล์ข้อมูลและรันเซลล์คำสั่งตามลำดับ','ตรวจสอบความถูกต้องของผลลัพธ์ก่อนเริ่มเรียนคำสั่งใหม่'],1))
     slides.extend(concepts[1]);switch=True
     if week==2:
      slides.append({'id':'w2-excel-explorer','type':'w2-excel-explorer','title':'ภาพรวมเนื้อหาและสรุป 12 ขั้นตอนเทคนิคการทำความสะอาดข้อมูลหลายรูปแบบ (เริ่มต้นใหม่ตั้งแต่ขั้นตอนที่ 1–12)','teachingDays':[1],'speakerNotes':'ผู้สอนใช้หน้านี้อธิบายภาพรวม 7 เทคนิคการทำความสะอาดข้อมูลหลายรูปแบบ และสรุป 12 ขั้นตอนการปฏิบัติการที่เริ่มต้นใหม่ตั้งแต่ขั้นตอนที่ 1–12'})
     learners.append(md('---\n\n# คาบเรียนที่ 2 (เริ่มต้นสมุดงานใหม่จากศูนย์ · ขั้นตอนที่ 1–12)\n\nให้ผู้เรียนสร้างสมุดงานใหม่ อัปโหลดไฟล์ nvc_store_sales.xlsx และเริ่มเขียนคำสั่งตั้งแต่ขั้นตอนที่ 1 เป็นต้นไป\n') if week==2 else md('---\n\n# คาบเรียนที่ 2: งานทบทวนประจำคาบ\n\nคาบนี้ไม่มีคำสั่งใหม่ ให้ทำงานทบทวนในไฟล์ใหม่ตามใบงาน งานทบทวนประจำคาบ_สัปดาห์04_พฤหัสบดี.docx\n') if s.get('_review') else md(f'---\n\n# คาบเรียนที่ 2 (ขั้นตอนที่ {i}–{len(spec["steps"])})\n\nให้ผู้เรียนเปิด Notebook นี้ต่อจากคาบที่แล้ว อัปโหลดไฟล์ {", ".join(spec["files"])} ผ่านเมนู Files แล้วรันเซลล์ขั้นตอนที่ 1–{i-1} ใหม่ตามลำดับ (เมนู Runtime → Run before) ก่อนเริ่มขั้นตอนที่ {i}\n'));hdr2='# คาบเรียนที่ 2 (ขั้นตอนที่ 1–12)\n' if week==2 else ('# คาบเรียนที่ 2: งานทบทวนประจำคาบ (ทำในไฟล์ใหม่ตามใบงาน)\n' if s.get('_review') else f'# คาบเรียนที่ 2 (ขั้นตอนที่ {i}–{len(spec["steps"])})\n');references.append(md('---\n\n'+hdr2));reader.append('\n'+hdr2)
     if s.get('_review'):continue
    for c_slide in placed.get(i,[]):
     slides.append(c_slide);sec='## '+c_slide['title']+'\n\n'+''.join('- '+x+'\n' for x in c_slide['items'])
     learners.append(md(sec));references.append(md(sec));reader.append(sec);teacher.append(sec)
    preview,nb_outputs=evaluate(s['code'],namespace,week,i)
    before=set(exports)
    for f in workdir.iterdir():
     if f.is_file() and f.name not in spec['files'] and f.name not in exports:exports.append(f.name)
    created=[f for f in exports if f not in before]
    links=[]
    for f in created:
     copy_name=f'{tag}_{f}' if not f.startswith(tag) else f
     shutil.copy2(workdir/f,examples/copy_name)
     # Result files are answers: keep them for the teacher, never link them on the learner web.
    # Optional: a step can stand for several review steps (stepLabel '1–5'); the covered steps set skipSlide and get no pages.
    if s.get('skipSlide'):continue
    step_num=(i-10) if (week==2 and s['day']==1) else i
    identifier=f'w{week}-write-{i}'
    write={'id':identifier,'type':'guided','flow':'write-then-check','step':step_num,'title':f'ขั้นตอนที่ {s.get("stepLabel",step_num)}: {s["title"]}','teachingDays':[s['day']],
      'instruction':'ให้ผู้เรียนพิมพ์คำสั่งภาษา Python ด้านล่างลงในเซลล์ของโปรแกรม Google Colab และรันคำสั่งเพื่อตรวจสอบผลลัพธ์','code':s['code'],'meaning':s['meaning'],'parts':s['parts'],'decisionRule':s.get('decisionRule'),
      'teacherAction':'อธิบายความหมายของคำสั่งในแต่ละส่วน จากนั้นเขียนคำสั่งและรันผลลัพธ์ไปพร้อมกับผู้เรียน',
      'studentAction':'พิมพ์คำสั่งลงในเซลล์โค้ดและรันคำสั่งเพื่อตรวจสอบผลลัพธ์ด้วยตนเอง','run':'วิธีรันคำสั่ง: กดปุ่ม Shift + Enter',
      'speakerNotes':'อธิบายส่วนประกอบของคำสั่งทีละส่วน ให้ผู้เรียนพิมพ์คำสั่งและตรวจผลลัพธ์ก่อนเริ่มขั้นตอนถัดไป'}
    check={'id':identifier+'-result','type':'guided-check','step':step_num,'title':f'ขั้นตอนที่ {s.get("stepLabel",step_num)}: ผลลัพธ์จากการรันคำสั่งและคำอธิบาย','teachingDays':[s['day']],
      'code':s['code'],'output':preview,'expected':s['interpretation'],'interpretation':s['interpretation'],'mistake':s['mistake'],'checkpoint':s['checkpoint'],
      'speakerNotes':'เปรียบเทียบผลจากไฟล์เดียวกัน ให้ผู้เรียนอธิบายความหมายโดยใช้หน่วยและข้อจำกัด ตรวจและช่วยแก้ก่อนดำเนินการต่อ'}
    if links:check['downloads']=links
    if s.get('think'):write['think']=s['think']
    if s.get('motion'):write['motion']=s['motion']
    if s.get('module'):write['module']=check['module']=s['module']
    slides.extend([write,check])
    description=f'## ขั้นตอนที่ {step_num}: {s["title"]}\n\n{s["meaning"]}\n\n```python\n{s["code"]}\n```\n\n'+''.join(f'- `{p["token"]}`: {p["meaning"]}\n' for p in s['parts'])+'\nพิมพ์คำสั่งและกดปุ่ม Shift + Enter เพื่อรันคำสั่งและตรวจสอบผลลัพธ์\n'
    if s.get('decisionRule'):description+='\n**เงื่อนไขก่อนใช้คำสั่ง:** '+s['decisionRule']+'\n'
    checktext='### ผลลัพธ์และคำอธิบาย\n\n'+output_md(preview)+'\n'+s['interpretation']+'\n\n**ข้อควรระวังในการเขียนคำสั่ง:** '+s['mistake']+'\n\n**คำถามตรวจสอบความเข้าใจ:** '+s['checkpoint']+'\n'
    learners.extend([md(description),cell(),md(checktext)]);references.extend([md(description),cell(s['code'],i,nb_outputs),md(checktext)])
    if week==2 and s['day']==1:
     day2_learners.extend([md(description),cell(),md(checktext)])
     day2_references.extend([md(description),cell(s['code'],step_num,nb_outputs),md(checktext)])
    reader.extend([description,checktext]);teacher.extend([description,checktext])
   # Validate both filter options against the actual Dashboard data.
   if week==12:
    figure=namespace['fig'];buttons=figure.layout.updatemenus[0].buttons
    assert len(figure.data)==3 and len(buttons)==2
    assert buttons[0].args[0]['value'][0]==4885 and buttons[1].args[0]['value'][0]==1540
    for button in buttons:
     changes=button.args[0]
     assert sum(changes['y'][1])==changes['value'][0]
     assert sum(changes['y'][2])==changes['value'][0]
  finally:os.chdir(previous)
 if week==2:
  slides.append({'id':'w2-tuesday-lab','type':'w2-tuesday-lab','title':'แบบฝึกหัดปฏิบัติการท้ายคาบเรียน (เทคนิคการทำความสะอาดข้อมูลหลายรูปแบบ · 10 คะแนน)','teachingDays':[1],'speakerNotes':'ให้ผู้เรียนลงมือทำแบบฝึกหัดท้ายคาบทั้ง 5 ข้อในโปรแกรม Google Colab โดยใช้ชุดข้อมูลใหม่ nvc_bookstore_dirty.xlsx (แผ่นงาน Online_Orders_Dirty) และบันทึกคำตอบลงในใบงาน Google Docs (เวลา 30 นาที · 10 คะแนน)'})
  w2_tue_questions=[
   ('ข้อที่ 1 (2 คะแนน): การสำรวจแผ่นงานและการจัดมาตรฐานรหัสหนังสือ (.str.strip().str.upper())', 'เขียนคำสั่งนำเข้าไลบรารี pandas สำรวจรายชื่อแผ่นงานในไฟล์ nvc_bookstore_dirty.xlsx ด้วย pd.ExcelFile() จากนั้นอ่านชีต Online_Orders_Dirty ลงในตัวแปร orders และจัดมาตรฐานคอลัมน์ book_id ด้วย .str.strip().str.upper() พร้อมแสดงจำนวนรายการของแต่ละรหัสหนังสือด้วย .value_counts()', "import pandas as pd\nprint(pd.ExcelFile('nvc_bookstore_dirty.xlsx').sheet_names)\norders = pd.read_excel('nvc_bookstore_dirty.xlsx', sheet_name='Online_Orders_Dirty')\norders['book_id'] = orders['book_id'].str.strip().str.upper()\norders['book_id'].value_counts()", 'ไฟล์มีแผ่นงาน Online_Orders_Dirty จำนวน 25 แถว และหลังจัดมาตรฐานรหัสหนังสือจะเหลือรหัสมาตรฐาน BK-101 ถึง BK-105 จำนวน 5 รหัส'),
   ('ข้อที่ 2 (2 คะแนน): การจัดกลุ่มช่องทางชำระเงินด้วย .replace() และการสกัดตัวเลขค่าจัดส่ง', 'เขียนคำสั่งจัดมาตรฐานคอลัมน์ payment_channel ด้วย .replace() และจัดการคอลัมน์ shipping_fee_text โดยเติมค่าว่างด้วย .fillna(\'0 บาท\') ตัดคำว่า \' บาท\' ออกด้วย .str.replace() และแปลงเป็นชนิด float เก็บในคอลัมน์ใหม่ชื่อ shipping_fee', "channel_map = {'โอน': 'พร้อมเพย์', 'โอนเงิน': 'พร้อมเพย์', 'PromptPay': 'พร้อมเพย์', 'ปลายทาง': 'COD', 'เก็บเงินปลายทาง': 'COD'}\norders['payment_channel'] = orders['payment_channel'].str.strip().replace(channel_map)\norders['shipping_fee_text'] = orders['shipping_fee_text'].fillna('0 บาท')\norders['shipping_fee'] = orders['shipping_fee_text'].str.replace(' บาท', '', regex=False).astype(float)", 'ช่องทางชำระเงินถูกรวมเป็นมาตรฐานเดียวกัน (พร้อมเพย์, COD, บัตรเครดิต) และได้คอลัมน์ตัวเลข shipping_fee พร้อมคำนวณ'),
   ('ข้อที่ 3 (2 คะแนน): การแก้ไขจำนวนเล่มที่ติดลบและเกินเพดาน (.abs & .clip) และการลบรหัสคำสั่งซื้อซ้ำ', 'เขียนคำสั่งจัดการคอลัมน์ qty โดยเติมค่าว่างด้วย .fillna(1) แก้ค่าติดลบและจำกัดเพดานสูงสุดไม่เกิน 10 เล่มด้วย .abs().clip(upper=10).astype(int) จากนั้นลบแถวที่มีรหัสคำสั่งซื้อ (order_id) ซ้ำด้วยคำสั่ง .drop_duplicates(subset=[\'order_id\'], keep=\'first\') เก็บในตาราง orders_clean พร้อมระบุจำนวนแถวก่อนและหลังลบซ้ำ', "orders['qty'] = orders['qty'].fillna(1).abs().clip(upper=10).astype(int)\norders_clean = orders.drop_duplicates(subset=['order_id'], keep='first').copy()\nprint(orders.shape, orders_clean.shape)", 'ก่อนลบซ้ำมี 25 แถว หลังลบรหัสคำสั่งซื้อซ้ำ (ORD-305 และ ORD-312) เหลือ 23 แถว'),
   ('ข้อที่ 4 (2 คะแนน): การแปลงชนิดข้อมูลวันที่ (pd.to_datetime) และการตรวจสอบคุณภาพข้อมูลหลังทำความสะอาด', 'เขียนคำสั่งแปลงคอลัมน์ order_date ในตาราง orders_clean ให้เป็นชนิดข้อมูลวันที่ด้วย pd.to_datetime() จากนั้นตรวจสอบจำนวนค่าว่างคงเหลือด้วย .isna().sum() และคำนวณผลรวมจำนวนหนังสือที่สั่งซื้อทั้งหมด (qty) และผลรวมค่าจัดส่งทั้งหมด (shipping_fee)', "orders_clean['order_date'] = pd.to_datetime(orders_clean['order_date'])\nprint(orders_clean.isna().sum())\nprint('Total qty:', orders_clean['qty'].sum())\nprint('Total shipping_fee:', orders_clean['shipping_fee'].sum())", 'ไม่มีค่าว่างคงเหลือในทุกคอลัมน์ (0 ทุกคอลัมน์) ผลรวมจำนวนหนังสือเท่ากับ 53 เล่ม และผลรวมค่าจัดส่งเท่ากับ 660.0 บาท'),
   ('ข้อที่ 5 (2 คะแนน): การส่งออกไฟล์ CSV ที่ทำความสะอาดแล้ว และการสรุปเลือกใช้เทคนิคการ Clean ข้อมูล', 'เขียนคำสั่งส่งออกตาราง orders_clean เป็นไฟล์ชื่อ nvc_bookstore_clean.csv โดยกำหนด index=False พร้อมอธิบายสรุปว่า: เหตุใดในคอลัมน์ shipping_fee_text ที่มีค่าว่าง เราจึงเลือกใช้เทคนิค .fillna(\'0 บาท\') แทนการใช้คำสั่ง .dropna()', "orders_clean.to_csv('nvc_bookstore_clean.csv', index=False, encoding='utf-8-sig')\ncheck_df = pd.read_csv('nvc_bookstore_clean.csv')\ncheck_df.shape", 'ไฟล์ที่ส่งออกมีขนาด (23, 7) และเลือกใช้ .fillna(\'0 บาท\') เพราะรายการสั่งซื้อนั้นเป็นรายการที่มีผลสมบูรณ์ (เพียงแต่ได้รับสิทธิ์จัดส่งฟรี) หากใช้ .dropna() จะทำให้ข้อมูลยอดสั่งซื้อหนังสือในแถวนั้นสูญหายไป')
  ]
  w2_tue_assumptions='\n## สมมติฐานเฉพาะแบบฝึก\nกำหนดค่าว่างค่าจัดส่งเป็น 0 บาท จำนวนที่ว่างใช้ค่าทดแทน 1 เล่ม ค่าติดลบสมมติว่าเกิดจากเครื่องหมายผิด และจำกัดเพดานที่ 10 เล่มเพื่อสาธิตคำสั่งทำความสะอาดข้อมูล\n'
  w2_tue_sheet_student='# ใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (สัปดาห์ที่ 2 คาบที่ 2 · 2 ชั่วโมง · 10 คะแนน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล\n**ชุดข้อมูลที่ใช้:** `nvc_bookstore_dirty.xlsx` (แผ่นงาน `Online_Orders_Dirty`)\n\n---\n\n# คำชี้แจง\nให้ผู้เรียนเขียนคำสั่งภาษา Python ในโปรแกรม Google Colab แล้วนำโค้ดคำสั่งและผลลัพธ์มาบันทึกในใบงานนี้ (รวม 5 ข้อ · 10 คะแนนดิบ)\n\n---\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งที่ใช้:** `............................................................`\n- **สรุปคำตอบจากผลลัพธ์:** `............................................................`\n' for qt,qp,_,_ in w2_tue_questions)
  w2_tue_sheet_teacher='# เฉลยใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (สัปดาห์ที่ 2 คาบที่ 2 · สำหรับผู้สอน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล\n**ชุดข้อมูลที่ใช้:** `nvc_bookstore_dirty.xlsx` (แผ่นงาน `Online_Orders_Dirty`)\n\n---\n\n# เฉลยคำสั่งและแนวคำตอบ (10 คะแนนดิบ)\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งเฉลย:**\n```python\n{qc}\n```\n- **แนวคำตอบ (2 คะแนน):** {qa}\n' for qt,qp,qc,qa in w2_tue_questions)
  (folder/'แบบฝึกหัดท้ายคาบ_สัปดาห์02_พฤหัสบดี.md').write_text(w2_tue_sheet_student+w2_tue_assumptions)
  (base/'สำหรับครู/เฉลยแบบฝึกหัดท้ายคาบ_สัปดาห์02_พฤหัสบดี.md').write_text(w2_tue_sheet_teacher)
 summary=content(week,'summary','สรุปและตรวจสอบความเข้าใจ',spec['goals']+['อธิบายหน้าที่ของคำสั่งและผลจากข้อมูลตัวอย่างได้','บันทึก Notebook และใช้ผลลัพธ์อ้างอิงทบทวนตามลำดับ'],1);summary['type']='summary'
 if week==2:
  summary['type']='knowledge-check'
  summary['questions']=[
   {'question':'เหตุใดจึงต้องจัดมาตรฐานรหัสสินค้า', 'answer':'อักขระช่องว่างและตัวพิมพ์เล็ก–ใหญ่ที่ต่างกันทำให้รหัสเดียวกันถูกนับแยกเป็นหลายรูปแบบ จึงต้องจัดรูปแบบให้สม่ำเสมอ'},
   {'question':'จำนวน 50 แก้วที่ยังไม่ยืนยัน ควรแก้เป็น 10 ทันทีหรือไม่', 'answer':'ไม่ควร ต้องตรวจสอบต้นทางก่อน การใช้ .clip(upper=10) ในบทเรียนเป็นกติกาสมมติเพื่อสาธิตการจำกัดเพดาน ไม่ใช่การยืนยันค่าจริง'},
   {'question':'ก่อนส่งออกไฟล์ต้องตรวจอะไร และ index=False มีหน้าที่ใด', 'answer':'ตรวจจำนวนแถว ค่าว่าง ข้อมูลซ้ำ ชนิดข้อมูล และช่วงค่า ส่วน index=False ป้องกันการเพิ่มคอลัมน์ลำดับแถว ไฟล์ตัวอย่างที่อ่านกลับควรมี 20 แถว 7 คอลัมน์'}
  ]
 if week==4:
  summary['type']='knowledge-check'
  summary['title']='สรุปหัวใจสำคัญของการเลือกใช้ Function และ Parameter ในไลบรารี Pandas'
  summary['questions']=[
   {'question':'เราจะแยกแยะได้อย่างไรว่าคำสั่งใดใน Pandas ต้องใส่วงเล็บ () และคำสั่งใดห้ามใส่วงเล็บ?', 'answer':'คำสั่งที่เป็นค่าคุณสมบัติของตาราง (Attribute) เช่น df.shape, df.columns, df.dtypes ใช้ดูโครงสร้างโดยตรงจึงห้ามใส่วงเล็บ ส่วนคำสั่งที่เป็นการประมวลผล (Function / Method) เช่น df.head(), df.isna(), df.dropna() ต้องมีวงเล็บ () เสมอ'},
   {'question':'พารามิเตอร์ subset=... ในคำสั่ง df.dropna() และ df.drop_duplicates() มีความสำคัญอย่างไร?', 'answer':'ช่วยจำกัดขอบเขตให้ตรวจสอบเฉพาะคอลัมน์เป้าหมายที่ระบุเท่านั้น (เช่น subset=[\'gpa\'] หรือ subset=[\'student_id\']) ป้องกันไม่ให้โปรแกรมลบแถวข้อมูลสำคัญทิ้งเพียงเพราะคอลัมน์รองอื่นๆ มีค่าว่าง'},
   {'question':'เมื่อใดควรใช้พารามิเตอร์ errors=\'coerce\' ในคำสั่ง pd.to_numeric() หรือ pd.to_datetime()?', 'answer':'ใช้เมื่อคอลัมน์ต้นทางอาจมีข้อความผิดรูปแบบปะปนอยู่ (เช่น คำว่า \'ไม่ระบุ\') เพื่อสั่งให้แปลงค่าที่ผิดรูปแบบเหล่านั้นเป็นค่าว่าง (NaN/NaT) อัตโนมัติ แทนการแจ้งข้อผิดพลาด ValueError และหยุดการทำงาน'}
  ]
 if spec.get('summary'):summary.update(title=spec['summary']['title'],items=spec['summary']['items'])
 slides.append(summary)
 for x in spec.get('closing',[]):slides.append(content(week,x['id'],x['title'],x['items'],x.get('day',0),**dl(x),**mod(x),**pv(x),**ex(x)))
 if spec.get('modules'):
  old['modules']=spec['modules']
  for day in (0,1):
   ids=[m['id'] for m in spec['modules'].get(str(day),[])]
   if not ids:continue
   cur=ids[0]
   for sl in slides:
    if day not in sl.get('teachingDays',[]):continue
    if sl is summary and len(ids)>1:sl['module']=spec.get('summary',{}).get('module') or ids[-1]
    if sl.get('module'):cur=sl['module']
    else:sl['module']=cur
 else:old.pop('modules',None)
 old['slides']=slides;old['files']=spec['files']
 end=md('## สรุป\n\nอธิบายคำสั่ง ผลลัพธ์ หน่วย และข้อจำกัด บันทึก Notebook สำหรับทบทวน\n')
 learners.append(end);references.append(end)
 for path in [base/'Notebook_ฝึกพิมพ์'/f'{tag}.ipynb',base/'Notebook_ผู้เรียน'/f'{tag}.ipynb',folder/f'{tag}_ฝึกพิมพ์.ipynb']:save_nb(path,learners)
 for path in [base/'สำหรับครู'/f'{tag}_แนวเฉลย.ipynb',base/'Notebook_ตัวอย่าง'/f'{tag}.ipynb',folder/f'{tag}_ตัวอย่าง.ipynb']:save_nb(path,references)
 if week==2:
  day2_intro=md('# การทำความสะอาดข้อมูลและส่งออกไฟล์ CSV\n\nคาบวันพฤหัสบดี 2 ชั่วโมง เริ่มสมุดงานใหม่ด้วย pandas และไฟล์ nvc_store_sales.xlsx โดยใช้เฉพาะชีต Branch_Orders_Dirty\n')
  for path in [base/'Notebook_ฝึกพิมพ์/W02_พฤหัสบดี_ฝึกพิมพ์.ipynb',folder/'W02_พฤหัสบดี_ฝึกพิมพ์.ipynb']:save_nb(path,[day2_intro]+day2_learners)
  for path in [base/'Notebook_ตัวอย่าง/W02_พฤหัสบดี_ตัวอย่าง.ipynb',folder/'W02_พฤหัสบดี_ตัวอย่าง.ipynb']:save_nb(path,[day2_intro]+day2_references)

 for file,body in [(folder/'เริ่มเรียนตรงนี้.md',intro+'\nทำตามสไลด์ทีละขั้น ใช้ Notebook ฝึกพิมพ์และเทียบ Notebook ตัวอย่าง เมื่อ Runtime เริ่มใหม่ให้อัปโหลดข้อมูลและเรียกใช้เซลล์ก่อนหน้าทั้งหมด\n'),(folder/f'บทเรียนสัปดาห์{week:02}_อ่านตามสไลด์.md','\n'.join(reader)),(base/'สำหรับครู'/f'{tag}_ลำดับฝึกเขียน.md','\n'.join(teacher))]:file.write_text(body)
 # Synchronize weekly ready-to-teach plans while retaining the incumbent assessment rubric.
 plan=next((base/'แผนรายสัปดาห์').glob(f'สัปดาห์ที่{week:02}_*.md'))
 original=plan.read_text();marker='## เกณฑ์การประเมินเดิม'
 original=original.split(marker)[-1] if marker in original else original
 rubric_start=original.find('## 8.')
 rubric=original[rubric_start:] if rubric_start>=0 else ''
 plantext=f'# แผนการจัดการเรียนรู้ สัปดาห์ที่ {week}\n\n31901-2012 {old["title"]}\n\nวันจันทร์ 180 นาที: แนวคิดและตัวอย่าง 60 นาที เขียนพร้อมผู้สอน 120 นาที\nวันพฤหัสบดี 120 นาที: ทบทวน เขียนคำสั่งต่อ และตรวจผล\n\n## เป้าหมาย\n'+''.join('- '+g+'\n' for g in spec['goals'])+'\n## การเตรียม\n'+''.join('- '+f+'\n' for f in spec['files'])+'\n## วิธีจัดการเรียนรู้\nแจกไฟล์ข้อมูล → อัปโหลดเข้า Colab → อธิบายคำสั่ง → เขียนพร้อมกัน → เรียกใช้ → ตรวจผลและความเข้าใจ ก่อนดำเนินการถัดไป ไม่แยก Lab ในคาบปกติ\n\n'
 for day,label in [(0,'วันจันทร์'),(1,'วันพฤหัสบดี')]:
  plantext+='## '+label+'\n'+''.join(f'- {i}. {s["title"]}: `{s["code"]}`\n' for i,s in enumerate(spec['steps'],1) if s['day']==day)
 plantext+='\n## หลักฐานและการประเมินระหว่างเรียน\nNotebook ที่เขียนในคาบ การตรวจผลกับตัวอย่าง และการอธิบายหน้าที่/ข้อจำกัดของคำสั่ง ให้ผลย้อนกลับและทบทวนจุดที่ยังไม่ผ่าน โดยใช้เกณฑ์ประเมินประจำสัปดาห์เดิม\n'
 if rubric:plantext+='\n## เกณฑ์การประเมินเดิม\n'+rubric
 plan.write_text(plantext)
 # Resources link sample solutions for instruction only, not exam solutions.
 resource=resources[str(week)];resource['notebook']=f'ชุดเรียน/Notebook_ฝึกพิมพ์/{tag}.ipynb';resource['practice']=True
 resource['assessment']='ประเมินการปฏิบัติในคาบเรียน 10 คะแนนดิบ × 0.25 = 2.5 คะแนนเก็บ'
 resource['files']=[{'name':f,'url':'ชุดเรียน/ชุดข้อมูล/'+f} for f in m_files]+([
  {'name':'nvc_bookstore_dirty.xlsx (ชุดข้อมูลแบบฝึกหัดท้ายคาบที่ 2)','url':'ชุดเรียน/ชุดข้อมูล/nvc_bookstore_dirty.xlsx'},
  {'name':'ใบงานปฏิบัติการทบทวนก่อนเรียน 9 ข้อ (Google Docs .docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการ_ทบทวนก่อนเรียน_GoogleDocs.docx'},
  {'name':'ใบงานปฏิบัติการรวมคาบที่ 1 สำหรับ Google Docs / Word (.docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการท้ายคาบ_สัปดาห์ที่02_GoogleDocs.docx'},
  {'name':'ใบงานแบบฝึกหัดท้ายคาบที่ 2 สำหรับ Google Docs / Word (.docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการท้ายคาบ_สัปดาห์ที่02_อังคาร_GoogleDocs.docx'}
 ] if week==2 else [
  {'name':'ใบงานแบบฝึกหัดท้ายคาบวันจันทร์ สำหรับ Google Docs / Word (.docx)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์04/ใบงานแบบฝึกหัดท้ายคาบ_สัปดาห์04_จันทร์.docx'},
  {'name':'ใบงานภารกิจวันพฤหัสบดี: ฟังก์ชันและพารามิเตอร์ของ Pandas (.docx · ส่งสัปดาห์ถัดไป)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์04/ใบงานภารกิจ_ฟังก์ชันและพารามิเตอร์_Pandas_สัปดาห์04.docx'}
 ] if week==4 else [])+[
  {'name':f'บทเรียนอ่านตามสไลด์ สัปดาห์ {week}','url':f'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์{week:02}/บทเรียนสัปดาห์{week:02}_อ่านตามสไลด์.md'},
  {'name':f'ชุดเรียนย้อนหลัง สัปดาห์ {week} (รวมข้อมูลและ Notebook)','url':f'ชุดเรียน/สัปดาห์{week:02}_เรียนย้อนหลัง.zip'}]
 report.append({'week':week,'commands':len(spec['steps']),'slides':len(slides),'status':'executed','exports':exports})
 print(f'{tag}: {len(spec["steps"])} command cells executed; {len(slides)} slides',flush=True)

w1_spec_file=project/'lesson-specs/week01_tuesday.json'
if w1_spec_file.exists() and (not args.weeks or 1 in args.weeks):
 w1_spec=json.loads(w1_spec_file.read_text());old1=deck[0];folder1=base/'เรียนย้อนหลัง_สัปดาห์01';folder1.mkdir(exist_ok=True)
 monday_slides=[
  {'id':'w1-intro-1','type':'content','title':'แนะนำรายวิชาการวิเคราะห์และนำเสนอข้อมูล','items':[
   'รหัสวิชา: 31901-2012 รายวิชาการวิเคราะห์และนำเสนอข้อมูล (Data Analysis and Visualization)',
   'ขอบเขตเนื้อหา: ศึกษาหลักการรวบรวม ตรวจสอบ จัดเตรียม วิเคราะห์ และนำเสนอข้อมูล เพื่อใช้สนับสนุนการตัดสินใจอย่างเป็นระบบ',
   'กรณีศึกษาตัวอย่าง: การวิเคราะห์ข้อมูลยอดขายของร้านค้าเพื่อค้นหาสินค้าขายดีและสรุปผลให้ผู้บริหารตัดสินใจ',
   'ความสำคัญของข้อมูล: การนำข้อมูลราคา ยอดขาย และความคิดเห็นของลูกค้ามาพิจารณาช่วยให้การตัดสินใจมีความแม่นยำและตรวจสอบได้'
  ],'teachingDays':[0],'orientationMinutes':10},
  {'id':'w1-intro-2','type':'content','title':'จุดประสงค์รายวิชา','items':[
   'ด้านความรู้: เข้าใจหลักการวิเคราะห์ข้อมูล การสร้างแผนภูมิและทัศนภาพข้อมูล ตลอดจนการนำเสนอข้อมูลด้วยเทคโนโลยีดิจิทัล',
   'ด้านทักษะ: มีทักษะในการตรวจสอบ จัดเตรียม วิเคราะห์ และนำเสนอข้อมูล รวมถึงการออกแบบสื่อนำเสนอที่เข้าใจง่าย',
   'ด้านคุณลักษณะ: ปฏิบัติงานด้วยความละเอียด รอบคอบ มีความรับผิดชอบ และสามารถทำงานร่วมกับผู้อื่นได้อย่างมีประสิทธิภาพ',
   'ด้านการประยุกต์ใช้: ประยุกต์ใช้การคำนวณทางสถิติและการวิเคราะห์ข้อมูลเพื่อสนับสนุนการตัดสินใจในการปฏิบัติงาน'
  ],'teachingDays':[0],'orientationMinutes':6},
  {'id':'w1-intro-competency','type':'content','title':'สมรรถนะรายวิชาและผลลัพธ์การเรียนรู้','items':[
   'การรวบรวมข้อมูล: รวบรวมข้อมูลที่สอดคล้องกับประเด็นปัญหาและระบุแหล่งที่มาของข้อมูลได้อย่างถูกต้อง',
   'การจัดเตรียมข้อมูล: ตรวจสอบคุณภาพของข้อมูลและจัดเตรียมข้อมูลให้พร้อมก่อนนำไปวิเคราะห์',
   'การวิเคราะห์ข้อมูล: จัดโครงสร้างตารางข้อมูล คำนวณค่าสถิติ และสรุปผลการวิเคราะห์ข้อมูลได้',
   'การนำเสนอข้อมูล: เลือกรูปแบบแผนภูมิและวิธีการนำเสนอข้อมูลให้เหมาะสมกับกลุ่มผู้รับสาร',
   'การสรุปผล: อธิบายขั้นตอนการดำเนินงานและระบุหลักฐานจากข้อมูลที่ใช้ประกอบการตัดสินใจได้'
  ],'teachingDays':[0],'orientationMinutes':6},
  {'id':'w1-intro-7','type':'content','title':'กระบวนการวิเคราะห์และนำเสนอข้อมูล 4 ขั้นตอน','items':[
   'ลำดับขั้นตอนหลัก: Get Data → ETL → Data Analysis → Visualization',
   'ความหมายของทั้ง 4 ขั้นตอน: การรวบรวมข้อมูล → การจัดเตรียมและทำความสะอาดข้อมูล → การวิเคราะห์และสรุปผลข้อมูล → การนำเสนอข้อมูลด้วยภาพ',
   'ตัวอย่างการดำเนินงานจริง: รวบรวมข้อมูลการขาย → ตรวจสอบและทำความสะอาดตารางข้อมูล → คำนวณค่าสถิติและสรุปยอดขายตามหมวดหมู่ → สร้างแผนภูมิเปรียบเทียบยอดขาย'
  ],'teachingDays':[0],'orientationMinutes':4,'animation':{
   'kind':'pipeline',
   'label':'กระบวนการทำงานตั้งแต่ต้นทางถึงการนำเสนอข้อมูล',
   'steps':[
    {'title':'1. Get Data','input':'ประเด็นคำถาม: สินค้าใดมียอดขายสูงสุด','action':'รวบรวมไฟล์ข้อมูลรายการขายเข้าสู่โปรแกรม','output':'ตารางข้อมูลต้นฉบับ'},
    {'title':'2. ETL','input':'ตารางข้อมูลต้นฉบับ','action':'ตรวจสอบค่าว่าง ข้อมูลซ้ำซ้อน และจัดรูปแบบให้ถูกต้อง','output':'ตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว'},
    {'title':'3. Data Analysis','input':'ตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว','action':'คำนวณค่าสถิติพื้นฐาน จัดกลุ่มข้อมูล และสรุปยอดขาย','output':'ตารางสรุปผลการวิเคราะห์ข้อมูล'},
    {'title':'4. Visualization','input':'ตารางสรุปผลการวิเคราะห์ข้อมูล','action':'สร้างแผนภูมิแท่งเปรียบเทียบยอดขายแต่ละรายการ','output':'แผนภูมิพร้อมข้อเสนอแนะเพื่อประกอบการตัดสินใจ'}
   ]
  }},
  {'id':'w1-intro-8','type':'content','title':'ขั้นตอนที่ 1: การรวบรวมและนำเข้าข้อมูล (Get Data)','items':[
   'หน้าที่หลัก: รวบรวมและนำเข้าชุดข้อมูลที่เกี่ยวข้องกับประเด็นคำถามที่ต้องการศึกษา',
   'การตรวจสอบเบื้องต้น: พิจารณาแหล่งที่มาของข้อมูล ความหมายของแต่ละคอลัมน์ และชนิดของข้อมูลก่อนนำไปใช้งาน',
   'ตัวอย่างการปฏิบัติ: การนำเข้าไฟล์ข้อมูลรายการคำสั่งซื้อ (CSV) และไฟล์สมุดงานข้อมูลยอดขาย (Excel) เข้าสู่โปรแกรม'
  ],'teachingDays':[0],'orientationMinutes':8},
  {'id':'w1-intro-9','type':'content','title':'ขั้นตอนที่ 2: การจัดเตรียมและทำความสะอาดข้อมูล (ETL)','items':[
   'Extract (การดึงข้อมูล): นำข้อมูลจากแหล่งต้นทางเข้าสู่ระบบประมวลผลเพื่อเตรียมตรวจสอบ',
   'Transform (การแปลงและทำความสะอาดข้อมูล): ตรวจสอบค่าว่าง ข้อมูลซ้ำซ้อน และปรับปรุงรูปแบบข้อมูลให้ถูกต้องตามมาตรฐาน',
   'Load (การบันทึกข้อมูล): จัดเก็บตารางข้อมูลที่ผ่านการจัดเตรียมแล้วเพื่อนำไปใช้ในการวิเคราะห์ขั้นตอนถัดไป'
  ],'teachingDays':[0],'orientationMinutes':9},
  {'id':'w1-intro-10','type':'content','title':'ขั้นตอนที่ 3: การวิเคราะห์และสรุปผลข้อมูล (Data Analysis)','items':[
   'การคำนวณค่าสถิติพื้นฐาน: คำนวณผลรวม ค่าเฉลี่ย ค่าสูงสุด ค่าต่ำสุด และสัดส่วนของข้อมูลเพื่อตอบประเด็นคำถาม',
   'การจัดกลุ่มและสรุปผล: คัดกรองและจัดกลุ่มข้อมูลตามหมวดหมู่หรือช่วงเวลาเพื่อค้นหาแนวโน้มและตัวชี้วัดสำคัญ (KPI)',
   'ตัวอย่างการปฏิบัติ: การจัดกลุ่มข้อมูลยอดขายเพื่อสรุปยอดขายรวมและจำนวนคำสั่งซื้อแยกตามหมวดหมู่สินค้า'
  ],'teachingDays':[0],'orientationMinutes':9},
  {'id':'w1-intro-11','type':'content','title':'ขั้นตอนที่ 4: การนำเสนอข้อมูลด้วยภาพ (Visualization)','items':[
   'การสร้างสื่อนำเสนอ: นำผลการวิเคราะห์ข้อมูลมาแสดงในรูปแบบแผนภูมิหรือ Dashboard ที่เข้าใจง่าย',
   'การเลือกประเภทแผนภูมิ: เลือกรูปแบบแผนภูมิให้เหมาะสมกับลักษณะของข้อมูลและกลุ่มเป้าหมาย',
   'ตัวอย่างการปฏิบัติ: การใช้แผนภูมิแท่งเปรียบเทียบยอดขายรายสินค้า พร้อมสรุปข้อค้นพบเพื่อประกอบการตัดสินใจ'
  ],'teachingDays':[0],'orientationMinutes':8},
  {'id':'w1-intro-bridge','type':'content','title':'แนวทางการเรียนและการฝึกปฏิบัติในรายวิชา','items':[
   'รูปแบบการเรียน: ศึกษาแนวคิดและหลักการทำงานของแต่ละขั้นตอนควบคู่กับการลงมือปฏิบัติจริงในชั้นเรียน',
   'การฝึกเขียนคำสั่ง: ใช้ภาษา Python และไลบรารี pandas ในโปรแกรม Google Colab ตามลำดับขั้นตอน',
   'ขั้นตอนการฝึกปฏิบัติ: ศึกษาหน้าที่ของคำสั่ง → พิมพ์คำสั่งและรันผลลัพธ์ → ตรวจสอบและแปลความหมายของผลลัพธ์'
  ],'teachingDays':[0],'orientationMinutes':4},
  {'id':'w1-intro-12','type':'content','title':'เครื่องมือและโปรแกรมที่ใช้ในการเรียน','items':[
   'Google Colab: โปรแกรมสำหรับเขียนและรันคำสั่งภาษา Python บนเว็บเบราว์เซอร์โดยไม่ต้องติดตั้งโปรแกรมลงในเครื่อง',
   'Python: ภาษาคอมพิวเตอร์มาตรฐานที่ใช้ในการประมวลผลและวิเคราะห์ข้อมูล',
   'pandas: ไลบรารีในภาษา Python สำหรับการอ่าน จัดเตรียม คัดกรอง และสรุปผลข้อมูลตาราง',
   'Matplotlib และ Plotly: ไลบรารีสำหรับสร้างแผนภูมิและ Dashboard นำเสนอข้อมูล',
   'CSV และ Excel: รูปแบบไฟล์ตารางข้อมูลที่ใช้ในการฝึกปฏิบัติตลอดรายวิชา'
  ],'teachingDays':[0],'orientationMinutes':6}
 ]
 tuesday_slides=[content(1,'tuesday','การเตรียมความพร้อมก่อนเริ่มเรียนปฏิบัติการ (เวลา 120 นาที)',[
  'การเตรียมไฟล์: ดาวน์โหลดไฟล์ชุดข้อมูล nvc_tech_store.csv จากลิงก์ด้านล่าง แล้วสร้าง Notebook ใหม่ในโปรแกรม Google Colab',
  'การอัปโหลดข้อมูล: เปิดโปรแกรม Google Colab และอัปโหลดไฟล์ nvc_tech_store.csv ผ่านเมนู Files → Upload',
  'ส่วนที่ 1 การฝึกปฏิบัติ (90 นาที): ฝึกเขียนคำสั่งพื้นฐาน 9 คำสั่ง (ขั้นตอนที่ 1–9) เพื่อนำเข้าข้อมูลและสำรวจโครงสร้างตาราง',
  'ส่วนที่ 2 แบบฝึกหัดท้ายคาบเรียน (30 นาที): ทำแบบฝึกหัดทบทวนความเข้าใจจำนวน 5 ข้อ (10 คะแนน) ในส่วนท้ายของไฟล์ Notebook'],1,downloads=[
  {'label':'ดาวน์โหลดไฟล์ข้อมูล nvc_tech_store.csv','url':'ชุดเรียน/ชุดข้อมูล/nvc_tech_store.csv'},
  {'label':'ดาวน์โหลดใบงานแบบฝึกหัดท้ายคาบเรียน (.md)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์01/แบบฝึกหัดท้ายคาบ_สัปดาห์01_พฤหัสบดี.md'}])]
 for idx,c in enumerate(w1_spec['concepts']):
  tuesday_slides.append(content(1,f'concept-1-{idx}',c['title'],c['items'],1))
 tuesday_slides.append({'id':'w1-function-explorer','type':'function-explorer','title':'สรุปคำสั่งพื้นฐานทั้ง 9 คำสั่งสำหรับการนำเข้าและสำรวจข้อมูลตาราง','teachingDays':[1],'speakerNotes':'ผู้สอนใช้หน้านี้แสดงภาพรวมของ 9 ฟังก์ชันที่จะปฏิบัติการในวันนี้ (90 นาที) ก่อนทำแบบฝึกหัดท้ายคาบ (30 นาที)'})
 w1_intro='# W01 วันพฤหัสบดี (2 คาบ 120 นาที) — การนำเข้าข้อมูลและการสำรวจโครงสร้างตารางเบื้องต้น (ขั้นตอนที่ 1–9 และแบบฝึกหัดท้ายคาบ)\n\n## จุดประสงค์การเรียนรู้\n'+''.join('- '+g+'\n' for g in w1_spec['goals'])+'\n## ชุดข้อมูลสำหรับการฝึกปฏิบัติ\n- `nvc_tech_store.csv` (ข้อมูลรายการคำสั่งซื้อร้านอุปกรณ์ไอที NVC Tech Store จำนวน 36 แถว 7 คอลัมน์)\n\nอัปโหลดไฟล์ `nvc_tech_store.csv` เข้าสู่โปรแกรม Google Colab จากนั้นฝึกเขียนคำสั่งตามลำดับ (ขั้นตอนที่ 1–9 ใช้เวลา 90 นาที) และทำแบบฝึกหัดท้ายคาบเรียนจำนวน 5 ข้อ (ใช้เวลา 30 นาที)\n'
 w1_learners=[md(w1_intro)];w1_refs=[md(w1_intro)];w1_reader=[w1_intro];w1_codes=[];w1_ns={};w1_exports=[];prev1=os.getcwd()
 w1_ex_questions=[
  ('ข้อที่ 1 (2 คะแนน): การแสดงข้อมูลตัวอย่างส่วนต้นและส่วนท้ายของตาราง','เขียนคำสั่งแสดงข้อมูลตัวอย่าง 8 แถวแรกด้วยคำสั่ง `df.head(8)` และแสดงข้อมูล 3 แถวสุดท้ายด้วยคำสั่ง `df.tail(3)` พร้อมระบุรหัสคำสั่งซื้อ (`order_id`) ของแถวที่ลำดับแถว 7','df.head(8)\ndf.tail(3)','รหัสคำสั่งซื้อ (order_id) ของแถวที่ลำดับแถว 7 คือ ORD-107 (เว็บแคม Full HD)'),
  ('ข้อที่ 2 (2 คะแนน): การตรวจสอบชนิดข้อมูลของทุกคอลัมน์','เขียนคำสั่งตรวจสอบชนิดข้อมูลของทุกคอลัมน์ด้วยคำสั่ง `df.dtypes` พร้อมอธิบายเหตุผลที่ต้องกำหนดให้คอลัมน์ `customer_phone` มีชนิดข้อมูลเป็นข้อความ (`string`)','df.dtypes','ต้องกำหนดให้ customer_phone เป็นชนิดข้อมูลข้อความ (string) เพื่อรักษาเลข 0 นำหน้าหมายเลขโทรศัพท์ และเนื่องจากหมายเลขโทรศัพท์เป็นรหัสอ้างอิงที่ไม่ได้นำไปคำนวณทางคณิตศาสตร์'),
  ('ข้อที่ 3 (2 คะแนน): การนับจำนวนค่าว่างแยกตามรายคอลัมน์','เขียนคำสั่งนับจำนวนค่าว่างรวมของแต่ละคอลัมน์ด้วยคำสั่ง `df.isna().sum()` และระบุว่าตารางนี้มีค่าว่างรวมกันทุกคอลัมน์ทั้งหมดกี่จุด','df.isna().sum()','พบค่าว่างในคอลัมน์ customer_phone จำนวน 2 จุด, quantity จำนวน 1 จุด และ total_price จำนวน 2 จุด รวมทั้งตารางมีค่าว่างทั้งหมด 5 จุด'),
  ('ข้อที่ 4 (2 คะแนน): การตรวจสอบค่าสถิติพื้นฐานเพื่อค้นหาค่าผิดปกติ (Outlier)','เขียนคำสั่งคำนวณค่าสถิติพื้นฐานด้วยคำสั่ง `df.describe()` และระบุค่าเฉลี่ย (`mean`) ค่าต่ำสุด (`min`) และค่าสูงสุด (`max`) ของคอลัมน์ `total_price`','df.describe()','คอลัมน์ total_price มีค่าเฉลี่ย (mean) เท่ากับ 3,613.82 บาท, ค่าต่ำสุด (min) เท่ากับ 180.00 บาท และค่าสูงสุด (max) เท่ากับ 99,000.00 บาท (ซึ่งเป็นค่าผิดปกติที่ต้องจัดการในสัปดาห์ที่ 2)'),
  ('ข้อที่ 5 (2 คะแนน): การสำรวจความถี่ของสถานะการชำระเงิน','เขียนคำสั่งนับจำนวนรายการแยกตามสถานะการชำระเงินด้วยคำสั่ง `df[\'payment_status\'].value_counts()` และระบุจำนวนรายการของแต่ละสถานะ',"df['payment_status'].value_counts()",'สถานะ ชำระแล้ว มีจำนวน 30 รายการ, รอชำระ มีจำนวน 4 รายการ และ ยกเลิก มีจำนวน 2 รายการ')
 ]
 with tempfile.TemporaryDirectory(prefix='dva-w1-') as work1:
  workdir1=Path(work1)
  for f in w1_spec['files']:shutil.copy2(base/'ชุดข้อมูล'/f,workdir1/f)
  os.chdir(workdir1)
  try:
   for i,s in enumerate(w1_spec['steps'],1):
    preview,nb_outputs=evaluate(s['code'],w1_ns,1,i)
    before=set(w1_exports)
    for f in workdir1.iterdir():
     if f.is_file() and f.name not in w1_spec['files'] and f.name not in w1_exports:w1_exports.append(f.name)
    created=[f for f in w1_exports if f not in before]
    links=[]
    for f in created:
     copy_name=f'W01_{f}' if not f.startswith('W01') else f
     shutil.copy2(workdir1/f,examples/copy_name)
     # Result files are answers: keep them for the teacher, never link them on the learner web.
    w1_codes.append(s['code']);identifier=f'w1-write-{i}'
    write={'id':identifier,'type':'guided','flow':'write-then-check','step':i,'title':f'ขั้นตอนที่ {i}: {s["title"]}','teachingDays':[1],
     'instruction':'ให้ผู้เรียนพิมพ์คำสั่งภาษา Python ด้านล่างลงในเซลล์ของโปรแกรม Google Colab และรันคำสั่งเพื่อตรวจสอบผลลัพธ์','code':s['code'],'meaning':s['meaning'],'parts':s['parts'],
     'teacherAction':'อธิบายหน้าที่และส่วนประกอบของคำสั่ง จากนั้นสาธิตการรันคำสั่งให้ผู้เรียนปฏิบัติตาม',
     'studentAction':'พิมพ์คำสั่งลงในเซลล์โค้ด รันคำสั่ง และตรวจสอบผลลัพธ์','run':'วิธีรันคำสั่ง: พิมพ์คำสั่งลงในเซลล์โค้ด แล้วกดปุ่ม Shift + Enter',
     'completeCode':'\n'.join(w1_codes),
     'speakerNotes':'สาธิตและอธิบายส่วนประกอบทีละรายการ รอให้ผู้เรียนเขียนและตรวจผลก่อนเริ่มคำสั่งถัดไป'}
    check={'id':identifier+'-result','type':'guided-check','step':i,'title':f'ขั้นตอนที่ {i}: ผลลัพธ์จากการรันคำสั่งและคำอธิบาย','teachingDays':[1],
     'code':s['code'],'output':preview,'expected':s['interpretation'],'interpretation':s['interpretation'],'mistake':s['mistake'],'checkpoint':s['checkpoint'],
     'speakerNotes':'เปรียบเทียบผลจากไฟล์เดียวกัน ให้ผู้เรียนอธิบายความหมายโดยใช้หน่วยและข้อจำกัด ตรวจและช่วยแก้ก่อนดำเนินการต่อ'}
    if links:check['downloads']=links
    tuesday_slides.extend([write,check])
    desc=f'## ขั้นตอนที่ {i}: {s["title"]}\n\n{s["meaning"]}\n\n```python\n{s["code"]}\n```\n\n'+''.join(f'- `{p["token"]}`: {p["meaning"]}\n' for p in s['parts'])+'\nพิมพ์คำสั่งและกดปุ่ม Shift + Enter เพื่อรันคำสั่งและตรวจสอบผลลัพธ์\n'
    chk='### ผลลัพธ์และคำอธิบาย\n\n'+output_md(preview)+'\n'+s['interpretation']+'\n\n**ข้อควรระวังในการเขียนคำสั่ง:** '+s['mistake']+'\n\n**คำถามตรวจสอบความเข้าใจ:** '+s['checkpoint']+'\n'
    w1_learners.extend([md(desc),cell(),md(chk)]);w1_refs.extend([md(desc),cell(s['code'],i,nb_outputs),md(chk)]);w1_reader.extend([desc,chk])
   ex_header='---\n\n# ส่วนที่ 2: แบบฝึกหัดปฏิบัติการท้ายคาบเรียน (เวลา 30 นาที · 10 คะแนน)\n\nคำชี้แจง: ให้ผู้เรียนเขียนคำสั่งภาษา Python ลงในเซลล์ว่างด้านล่างของแต่ละข้อ และพิมพ์สรุปคำตอบที่ได้จากตารางข้อมูล `df` (`nvc_tech_store.csv`)\n'
   w1_learners.append(md(ex_header));w1_refs.append(md(ex_header));w1_reader.append(ex_header)
   for q_idx,(q_title,q_prompt,q_code,q_ans) in enumerate(w1_ex_questions,1):
    q_preview,q_outputs=evaluate(q_code,w1_ns,1,len(w1_spec['steps'])+q_idx)
    q_md=f'## {q_title}\n\n**โจทย์:** {q_prompt}\n'
    a_student_md='**คำตอบของผู้เรียน:** (พิมพ์คำตอบที่สรุปได้จากผลลัพธ์ตรงนี้)\n'
    a_teacher_md=f'### แนวคำตอบและผลลัพธ์ (สำหรับผู้สอน)\n\n'+output_md(q_preview)+f'\n**สรุปคำตอบ:** {q_ans}\n'
    w1_learners.extend([md(q_md),cell(),md(a_student_md)])
    w1_refs.extend([md(q_md),cell(q_code,len(w1_spec['steps'])+q_idx,q_outputs),md(a_teacher_md)])
    w1_reader.append(q_md+'\n'+a_student_md)
  finally:os.chdir(prev1)
 for ex_idx,ex in enumerate(w1_spec.get('exercises',[])):
  ex_slide=content(1,f'exercise-1-{ex_idx}',ex['title'],ex['items'],1)
  tuesday_slides.append(ex_slide)
 w1_summary=content(1,'summary','สรุปผลการเรียนรู้ประจำสัปดาห์ที่ 1',w1_spec['goals']+['ทำแบบฝึกหัดปฏิบัติการท้ายคาบเรียนครบทั้ง 5 ข้อ (30 นาที) และบันทึกไฟล์ Notebook ส่งตามช่องทางที่ผู้สอนกำหนด','เตรียมความพร้อมสำหรับสัปดาห์ที่ 2: การคัดกรองและจัดเตรียมข้อมูลด้วยกระบวนการ ETL'],1);w1_summary['type']='summary';tuesday_slides.append(w1_summary)
 old1['slides']=monday_slides+tuesday_slides;old1['files']=w1_spec['files']
 end1=md('## สรุปและส่งงาน\n\nตรวจสอบว่าได้รันคำสั่งครบทั้ง 9 ขั้นตอน และทำแบบฝึกหัดท้ายคาบครบทั้ง 5 ข้อ จากนั้นบันทึกไฟล์ Notebook (`.ipynb`) ส่งตามช่องทางที่ผู้สอนกำหนด\n')
 w1_learners.append(end1);w1_refs.append(end1)
 ex_sheet_student='# ใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (เวลา 30 นาที · 10 คะแนน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล · **สัปดาห์ที่ 1 วันพฤหัสบดี**\n**ชุดข้อมูลที่ใช้:** `nvc_tech_store.csv` (ตารางข้อมูล `df`)\n\n---\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งที่ใช้:** `............................................................`\n- **สรุปคำตอบจากผลลัพธ์:** `............................................................`\n' for qt,qp,_,_ in w1_ex_questions)
 ex_sheet_teacher='# เฉลยใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (เวลา 30 นาที · 10 คะแนน)\n**รายวิชา:** 31901-2012 การวิเคราะห์และนำเสนอข้อมูล · **สัปดาห์ที่ 1 วันพฤหัสบดี (สำหรับผู้สอน)**\n**ชุดข้อมูลที่ใช้:** `nvc_tech_store.csv` (ตารางข้อมูล `df`)\n\n---\n\n'+'\n'.join(f'## {qt}\n- **โจทย์:** {qp}\n- **คำสั่งเฉลย:**\n```python\n{qc}\n```\n- **แนวคำตอบ (2 คะแนน):** {qa}\n' for qt,qp,qc,qa in w1_ex_questions)
 (folder1/'แบบฝึกหัดท้ายคาบ_สัปดาห์01_พฤหัสบดี.md').write_text(ex_sheet_student)
 (base/'สำหรับครู/เฉลยแบบฝึกหัดท้ายคาบ_สัปดาห์01_พฤหัสบดี.md').write_text(ex_sheet_teacher)
 for path in [base/'Notebook_ฝึกพิมพ์/W01.ipynb',base/'Notebook_ผู้เรียน/W01.ipynb',folder1/'W01_พฤหัสบดี_ฝึกเอง.ipynb']:save_nb(path,w1_learners)
 for path in [base/'สำหรับครู/W01_แนวเฉลย.ipynb',base/'Notebook_ตัวอย่าง/W01.ipynb',folder1/'W01_พฤหัสบดี_ตัวอย่าง.ipynb']:save_nb(path,w1_refs)
 (folder1/'บทเรียนสัปดาห์01_อ่านตามสไลด์.md').write_text('\n'.join(w1_reader))
 resources['1']['notebook']='ชุดเรียน/Notebook_ฝึกพิมพ์/W01.ipynb';resources['1']['practice']=True
 resources['1']['assessment']='การฝึกปฏิบัติในชั้นเรียน 9 ขั้นตอน (90 นาที) และแบบฝึกหัดท้ายคาบเรียน 5 ข้อ (30 นาที · 10 คะแนน)'
 resources['1']['files']=[
  {'name':'ไฟล์ชุดข้อมูล nvc_tech_store.csv (36 แถว 7 คอลัมน์)','url':'ชุดเรียน/ชุดข้อมูล/nvc_tech_store.csv'},
  {'name':'ใบงานแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (5 ข้อ 10 คะแนน)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์01/แบบฝึกหัดท้ายคาบ_สัปดาห์01_พฤหัสบดี.md'},
  {'name':'ไฟล์ Notebook สำหรับฝึกปฏิบัติ (W01.ipynb)','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์01/W01_พฤหัสบดี_ฝึกเอง.ipynb'},
  {'name':'ไฟล์ชุดข้อมูลตัวอย่าง students.csv (30 แถว)','url':'ชุดเรียน/ชุดข้อมูล/students.csv'},
  {'name':'เอกสารพจนานุกรมข้อมูล (คำอธิบายชุดข้อมูลและคอลัมน์)','url':'ชุดเรียน/ชุดข้อมูล/พจนานุกรมข้อมูล.md'},
  {'name':'เอกสารสรุปเนื้อหาประจำสัปดาห์ที่ 1','url':'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์01/บทเรียนสัปดาห์01_อ่านตามสไลด์.md'}
 ]
 print(f'W01: {len(w1_spec["steps"])} command cells executed + 5 exercises; {len(old1["slides"])} slides',flush=True)

for special_week in special:
 week=special_week['week']
 if args.weeks and week not in args.weeks:continue
 deck[week-1]['slides']=special_week['slides']
 folder=base/f'เรียนย้อนหลัง_สัปดาห์{week:02}';folder.mkdir(exist_ok=True)
 text=f'# สัปดาห์ที่ {week} — {deck[week-1]["title"]}\n\n'
 for s in special_week['slides']:text+='## '+('วันจันทร์' if s['teachingDays']==[0] else 'วันพฤหัสบดี')+' — '+s['title']+'\n'+''.join('- '+x+'\n' for x in s['items'])+'\n'
 (folder/'เริ่มเรียนตรงนี้.md').write_text(text)
 (folder/f'บทเรียนสัปดาห์{week:02}_อ่านตามสไลด์.md').write_text(text)
 plan=next((base/'แผนรายสัปดาห์').glob(f'สัปดาห์ที่{week:02}_*.md'))
 existing=plan.read_text();tail=existing[existing.find('## 8.'):] if '## 8.' in existing else ''
 plan.write_text(text+'\n## วิธีจัดกิจกรรม\nทบทวนและสาธิตด้วยตัวอย่างเดิมก่อนกิจกรรมประเมิน ไม่เผยแพร่เฉลยข้อสอบแก่ผู้เรียน การสอบและโครงงานใช้คะแนนตามแผนเดิม\n'+tail)
 resource=resources[str(week)];resource['files']=[f for f in resource['files'] if 'ตัวอย่าง' not in f['name']]+[{'name':f'แนวทางเรียน สัปดาห์ {week}','url':f'ชุดเรียน/เรียนย้อนหลัง_สัปดาห์{week:02}/เริ่มเรียนตรงนี้.md'}]
 report.append({'week':week,'commands':0,'slides':len(special_week['slides']),'status':'assessment/project'})
# Preserve week one and add a common example Notebook download without changing its reviewed lessons.
week1_example=base/'เรียนย้อนหลัง_สัปดาห์01/W01_พฤหัสบดี_ตัวอย่าง.ipynb';(base/'Notebook_ตัวอย่าง').mkdir(exist_ok=True);shutil.copy2(week1_example,base/'Notebook_ตัวอย่าง/W01.ipynb')
source.write_text('export const teachingDeck = '+json.dumps(deck,ensure_ascii=False,indent=2)+';\n')
resources_file.write_text('export const courseResources = '+json.dumps(resources,ensure_ascii=False,indent=2)+';\n')
report_path=base/'สำหรับครู/ผลตรวจบทเรียน15สัปดาห์.json'
if args.weeks and report_path.exists():
 current=json.loads(report_path.read_text());changed={x['week'] for x in report}
 report=[x for x in current if x['week'] not in changed]+report
report_path.write_text(json.dumps(sorted(report,key=lambda x:x['week']),ensure_ascii=False,indent=2)+'\n')
# Student assets contain no teacher exam solutions.
for sub in ['Notebook_ฝึกพิมพ์','Notebook_ผู้เรียน','Notebook_ตัวอย่าง','แผนรายสัปดาห์']:
 for p in (base/sub).glob('*'):
  if p.is_file():target=public/sub/p.name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
for week in range(1,16):
 folder=base/f'เรียนย้อนหลัง_สัปดาห์{week:02}'
 if not folder.exists():continue
 for p in folder.iterdir():
  if p.is_file():target=public/folder.name/p.name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
print('Completed course content, notebooks, guides and learner assets.',flush=True)

plan_sync=project/'scripts/sync_guided_plans.py'
if plan_sync.exists():
 import subprocess,sys
 subprocess.run([sys.executable,str(plan_sync)],check=True)

# Keep the standalone Monday lesson reproducible after the base course rebuild.
if not args.weeks or 3 in args.weeks:
 import subprocess,sys
 subprocess.run([sys.executable,str(project/'scripts/build_advanced_cleansing.py')],check=True)
