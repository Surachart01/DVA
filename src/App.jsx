import React, { useEffect, useMemo, useState } from 'react';
import { Menu, ChevronLeft, ChevronRight, Maximize, Minimize, Download, X, RotateCcw, BookOpen, FlaskConical, FileText, ArrowRight, Copy, Check, CheckCircle2, Circle, Code2, Eye, Sparkles, Compass, TriangleAlert, CircleHelp, Lightbulb, Keyboard } from 'lucide-react';
import { teachingDeck as fullDeck } from './teachingDeck';
import { sessionsFor } from './teachingSessions';
import { VisualSlide } from './VisualSlide';
import { W4SyntaxVisualizerDemo, W4FunctionLabDemo, W4PandasGameDemo, W4ThursdayAssignmentDemo } from './W4ThursdayGameModule';

// Limit the classroom view while retaining the complete course source.
// Each entry applies from its date (viewer's local date) until the next entry:
// `visible` is the last week/day shown in the menu, `start` is the session opened on load.
// Preview another date locally with: VITE_PREVIEW_DATE=2026-11-30 npm run dev
// 7 and 10 Dec 2026 were holidays, so the calendar skipped a week: from the midterm on,
// the week shown to learners is one more than the internal week number (files stay W08, W09, ...).
// Week 13 (Data Storytelling) was cut in Dec 2026 because the college closed until 11 Jan 2027,
// so weeks 14–15 keep their own numbers and the course again ends at week 15.
const REMOVED_WEEKS = [13];
const teachingDeck = fullDeck.filter(w=>!REMOVED_WEEKS.includes(w.week));
const displayWeek = week => week>=8 && week<13 ? week+1 : week;
const lessonSchedule = [
 {from:'2026-11-25', visible:{week:6, day:1}, start:{week:6, day:0}}, // Mon 30 Nov: all of week 6 (steps 1–19) in one 180-minute class
 {from:'2026-12-01', visible:{week:7, day:1}, start:{week:7, day:0}}, // Thu 3 Dec onward: week 7
 {from:'2026-12-08', visible:{week:8, day:0}, start:{week:8, day:0}}, // Mon 14 Dec: midterm review with the mock exam data
 {from:'2026-12-15', visible:{week:8, day:1}, start:{week:8, day:1}}, // Thu 17 Dec: midterm exam instructions (no questions or answers on the web)
 {from:'2026-12-18', visible:{week:9, day:0}, start:{week:9, day:0}}, // Mon 21 Dec: week 10 (time series) steps 1–17 and end-of-class exercise
 {from:'2027-01-08', visible:{week:9, day:1}, start:{week:9, day:1}}, // No class 24 Dec, college closed to 11 Jan: open week 10 Thursday (steps 18–21) for the first class back
];
function localDate(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
const lessonToday = import.meta.env.VITE_PREVIEW_DATE || localDate();
const currentLesson = [...lessonSchedule].reverse().find(e=>e.from<=lessonToday) ?? lessonSchedule[0];
const visibleLesson = currentLesson.visible;
const startLesson = currentLesson.start;
const unitNames={1:'พื้นฐานและการปฐมนิเทศรายวิชา',2:'การนำเข้าข้อมูลและการจัดเตรียมข้อมูล',3:'การทำความสะอาดข้อมูลขั้นประยุกต์',4:'แบบจำลองข้อมูล (Data Model)',5:'การสร้างภาพข้อมูล (Visualization)',6:'การเล่าเรื่องด้วยข้อมูลและการนำเสนอ (Data Storytelling)',7:'โครงงานบูรณาการ',8:'การสอบและประเมินผล'};
// The exam group (8) is not a learning unit, so it is shown without a unit number.
// Unit 6 (Data Storytelling) is taught no more, so the project unit (7) is shown as unit 6.
const unitNumber=unit=>unit===7?6:unit;
const unitLabel=(unit,withName=true)=>unit===8?unitNames[8]:`หน่วยที่ ${unitNumber(unit)}`+(withName?`: ${unitNames[unit]}`:'');
const healthRows=[{id:'S01',age:20,gpa:3.2},{id:'S02',age:19,gpa:null},{id:'S03',age:150,gpa:4.75},{id:'S04',age:null,gpa:2.8},{id:'S05',age:21,gpa:3.5},{id:'S05',age:21,gpa:3.5}];
function QualityDemo(){
 const[check,setCheck]=useState('all');
 const duplicate=(r,i)=>healthRows.findIndex(x=>JSON.stringify(x)===JSON.stringify(r))!==i;
 const problem=(r,i)=>check==='missing'?(r.age===null||r.gpa===null):check==='duplicate'?duplicate(r,i):check==='range'?(r.age>60||r.gpa>4):false;
 const count=healthRows.filter((r,i)=>problem(r,i)).length;
 return <section className="demo"><p className="demo-caption">ข้อมูลสมมติ 6 แถว · เลือกมิติแล้วสังเกตแถวที่พบปัญหา</p><div className="choice-row">{[['all','ดูทั้งหมด'],['missing','ค่าว่าง'],['duplicate','แถวซ้ำ'],['range','ค่าผิดช่วง']].map(([id,label])=><button key={id} className={check===id?'selected':''} onClick={()=>setCheck(id)} aria-pressed={check===id}>{label}</button>)}</div><div className="table-scroll"><table><thead><tr><th>รหัส</th><th>อายุ</th><th>GPA</th><th>ผลตรวจ</th></tr></thead><tbody>{healthRows.map((r,i)=><tr key={i} className={problem(r,i)?'problem-row':''}><td>{r.id}</td><td>{r.age??'ว่าง'}</td><td>{r.gpa??'ว่าง'}</td><td>{problem(r,i)?'ต้องตรวจสอบ':'—'}</td></tr>)}</tbody></table></div><p className="demo-result">{check==='all'?'เริ่มจากกำหนดกฎการตรวจ แล้วคาดการณ์จำนวนปัญหา':`พบ ${count} แถวจาก 6 แถว (${(count/6*100).toFixed(1)}%)`}</p><p className="fine-print">ค่าที่ผิดช่วงต้องตรวจบริบทและแหล่งข้อมูล แถวหนึ่งอาจมีหลายปัญหา อย่าบวกร้อยละเป็นจำนวนคนทันที</p></section>;
}
function MergeDemo(){
 const[join,setJoin]=useState('left');const[ghost,setGhost]=useState(false);
 const products=[{id:'P01',name:'ชาไทย',price:30},{id:'P02',name:'กาแฟ',price:35}];
 const sales=[{id:'O01',product:'P01',qty:2},{id:'O02',product:'P02',qty:1},...(ghost?[{id:'O03',product:'P99',qty:3}]:[])];
 const result=sales.map(s=>({...s,p:products.find(p=>p.id===s.product)})).filter(s=>join==='left'||s.p);
 return <section className="demo"><p className="demo-caption">ข้อมูลสมมติ · ยอดขายอยู่ซ้าย สินค้าอยู่ขวา · เชื่อมด้วยรหัสสินค้า</p><div className="choice-row"><button className={join==='left'?'selected':''} onClick={()=>setJoin('left')} aria-pressed={join==='left'}>Left Join</button><button className={join==='inner'?'selected':''} onClick={()=>setJoin('inner')} aria-pressed={join==='inner'}>Inner Join</button><button onClick={()=>setGhost(!ghost)} aria-pressed={ghost}>{ghost?'เอารหัส P99 ออก':'เพิ่มรหัส P99 ที่ไม่มีคู่'}</button></div><div className="merge-source"><div><h3>ยอดขาย</h3>{sales.map(s=><p key={s.id}>{s.id} · {s.product} · {s.qty} หน่วย</p>)}</div><ArrowRight aria-hidden="true"/><div><h3>สินค้า</h3>{products.map(p=><p key={p.id}>{p.id} · {p.name} · {p.price} บาท/หน่วย</p>)}</div></div><div className="table-scroll"><table><thead><tr><th>รายการ</th><th>สินค้า</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>ยอดเงิน</th></tr></thead><tbody>{result.map(s=><tr key={s.id} className={!s.p?'problem-row':''}><td>{s.id}</td><td>{s.p?.name??'ไม่พบคู่'}</td><td>{s.qty}</td><td>{s.p?.price??'NaN'}</td><td>{s.p?s.qty*s.p.price:'ยังคำนวณไม่ได้'}</td></tr>)}</tbody></table></div><p className="demo-result">ก่อนเชื่อม {sales.length} แถว → หลัง {join==='left'?'Left':'Inner'} Join {result.length} แถว</p><p className="fine-print">ข้อมูลที่ยังไม่ทราบราคาไม่ใช่ยอดขายศูนย์ ต้องตรวจต้นทางก่อนรวมเป็นรายงาน</p></section>;
}
function ForecastDemo(){
 const[window,setWindow]=useState(3);const values=[120,190,140,250,175,310,260,330,240,360];const avg=values.map((_,i)=>i<window-1?null:values.slice(i-window+1,i+1).reduce((a,b)=>a+b,0)/window);
 const point=(v,i)=>`${30+i*60},${260-v*.55}`;const path=values.map(point).join(' ');const trend=avg.map((v,i)=>v===null?null:point(v,i)).filter(Boolean).join(' ');
 return <section className="demo"><p className="demo-caption">ยอดขายสมมติ 10 วันที่มีข้อมูล · หน้าต่าง {window} รายการ</p><div className="choice-row">{[3,5].map(n=><button key={n} className={window===n?'selected':''} onClick={()=>setWindow(n)} aria-pressed={window===n}>{n} รายการล่าสุด</button>)}</div><svg className="trend-chart" viewBox="0 0 610 290" role="img" aria-label={`กราฟยอดขายและค่าเฉลี่ยเคลื่อนที่ ${window} รายการ`}><line x1="30" y1="265" x2="590" y2="265" stroke="#cbd5e1"/><polyline points={path} fill="none" stroke="#8c9bac" strokeWidth="2"/><polyline points={trend} fill="none" stroke="#0284a8" strokeWidth="4"/>{values.map((v,i)=><g key={i}><circle cx={30+i*60} cy={260-v*.55} r="4" fill="#8c9bac"/><text x={30+i*60} y="285" textAnchor="middle" fontSize="11" fill="#536375">{i+1}</text></g>)}</svg><p className="chart-legend">เส้นเทา = ยอดจริงในตัวอย่าง · เส้นฟ้า = ค่าเฉลี่ยเคลื่อนที่</p><p className="demo-result">ค่าฐานสำหรับรายการถัดไป: {avg.at(-1).toFixed(1)} บาท</p><p className="fine-print">ค่าเฉลี่ยนี้ช่วยดูแนวโน้มและเป็น baseline ต้องตรวจวันขาดและทดสอบกับข้อมูลย้อนหลัง ไม่ใช่คำรับรองอนาคต</p></section>;
}
function ChartDemo(){const[question,setQuestion]=useState('compare');const m={compare:['เปรียบเทียบยอดจำหน่ายแต่ละรายการ','กราฟแท่ง','ความยาวของแท่งกราฟช่วยเปรียบเทียบปริมาณได้อย่างชัดเจน'],trend:['วิเคราะห์แนวโน้มยอดจำหน่ายตามลำดับเวลา','กราฟเส้น','แสดงลำดับเวลาและทิศทางการเปลี่ยนแปลงของข้อมูลได้อย่างต่อเนื่อง'],relation:['วิเคราะห์ความสัมพันธ์ระหว่างราคาและจำนวนที่จำหน่าย','กราฟกระจาย','แสดงความสัมพันธ์ของตัวแปรเชิงปริมาณสองตัวแปร โดยไม่สรุปความเป็นเหตุเป็นผลโดยตรง']};return <section className="demo"><p className="demo-caption">เลือกประเด็นคำถามและพิจารณาเหตุผลก่อนเลือกประเภทแผนภูมิ</p><div className="choice-row">{Object.entries(m).map(([key,v])=><button key={key} className={question===key?'selected':''} onClick={()=>setQuestion(key)} aria-pressed={question===key}>{v[0]}</button>)}</div><h3 className="chart-answer">{m[question][1]}</h3><p>{m[question][2]}</p></section>}
function MiniTable({t}){
 const newCols=t.newCols||[];const marks=t.marks||{};const cellMarks=t.cellMarks||{};
 return <figure className={'tm-table'+(t.tone?' tm-'+t.tone:'')}>
  <figcaption>{t.name}{t.note&&<small>{t.note}</small>}</figcaption>
  {t.value!==undefined?<div className="tm-value">{t.value}</div>:<table><thead><tr>{t.cols.map((c,ci)=><th key={c} className={(newCols.includes(c)?'tm-new ':'')+((t.focus||[]).includes(c)?'tm-focus':'')}>{c}</th>)}</tr></thead>
  <tbody>{t.rows.map((r,ri)=><tr key={ri} className={marks[ri]?'tm-row-'+marks[ri]:''} style={{'--i':ri}}>{r.map((v,ci)=>{const c=t.cols[ci];const cm=cellMarks[ri+':'+ci];return <td key={ci} className={(newCols.includes(c)?'tm-new ':'')+((t.focus||[]).includes(c)?'tm-focus ':'')+(cm?'tm-cell-'+cm:'')}>{v}</td>})}</tr>)}</tbody></table>}
 </figure>
}
function DataPreview({tables}){
 if(!tables?.length)return null;
 return <section className="data-preview" aria-label="แสดงข้อมูลตัวอย่าง">
  {tables.map(t=><div key={t.name} className="data-preview-scroll" tabIndex={0}><MiniTable t={t}/></div>)}
 </section>
}
function TableMotion({config,revealed}){
 const[active,setActive]=useState(0);const[playing,setPlaying]=useState(false);
 const steps=config.steps;const cur=steps[active];const locked=cur.afterReveal&&!revealed;
 useEffect(()=>{setActive(0);setPlaying(false)},[config]);
 useEffect(()=>{if(!playing)return;if(active>=steps.length-1||(steps[active+1]?.afterReveal&&!revealed)){setPlaying(false);return}const t=setTimeout(()=>setActive(a=>a+1),2600);return()=>clearTimeout(t)},[playing,active,steps,revealed]);
 return <section className="table-motion" aria-label={config.label}>
  <div className="tm-head"><strong><Sparkles size={17} aria-hidden="true"/> {config.label||'ภาพจำลองการทำงานของขั้นตอนนี้'}</strong>
   <button type="button" onClick={()=>{if(active>=steps.length-1||(steps[active+1]?.afterReveal&&!revealed))setActive(0);setPlaying(true)}} disabled={playing}>{playing?'กำลังแสดง…':'▶ เล่นภาพจำลอง'}</button></div>
  <div className="tm-stages">{steps.map((s,i)=>{const l=s.afterReveal&&!revealed;return <button key={i} type="button" className={(i===active?'active ':'')+(l?'is-locked':'')} aria-current={i===active?'step':undefined} onClick={()=>{setPlaying(false);setActive(i)}}><span>{i+1}</span>{l?'แสดงหลังกดแสดงคำสั่ง':s.title}</button>})}</div>
  <div className="tm-scene" key={active} aria-live="polite">
   {locked?<p className="tm-locked">ขั้นนี้แสดงผลของคำสั่ง ให้ผู้เรียนคิดคำตอบก่อน แล้วผู้สอนจึงกดปุ่ม แสดงคำสั่ง</p>:<>
    <div className="tm-tables">{cur.tables.map((t,i)=><React.Fragment key={i}>{i>0&&cur.ops?.[i-1]&&<div className="tm-op">{cur.ops[i-1]}</div>}<MiniTable t={t}/></React.Fragment>)}</div>
    {cur.caption&&<p className="tm-caption">{cur.caption}</p>}
   </>}
  </div>
 </section>
}
function StepMotion({config}){
 const[active,setActive]=useState(0);const steps=config.steps;const current=steps[active];
 useEffect(()=>setActive(0),[config]);
 return <section className="step-motion" aria-label={config.label}>
  <p className="demo-caption">{config.label} · เลือกขั้นตอนเพื่อศึกษาการทำงานตามลำดับ</p>
  <div className="motion-track" aria-hidden="true"><svg viewBox="0 0 480 56" preserveAspectRatio="none"><path d="M60 28 H420"/></svg><span className="motion-marker" style={{'--step':active}}><i/></span></div>
  <div className="motion-stages">{steps.map((step,i)=><button key={step.title} className={i===active?'active':''} aria-current={i===active?'step':undefined} onClick={()=>setActive(i)}><span>{i+1}</span>{step.title}</button>)}</div>
  <div className="motion-scene" key={`${config.kind}-${active}`} aria-live="polite">
   {config.kind==='pipeline'?<><div className="motion-data"><span>{current.input}</span><b aria-hidden="true">→</b><span>{current.action}</span><b aria-hidden="true">→</b><span>{current.output}</span></div><p className="demo-result">ผลลัพธ์ที่ได้: {current.output}</p></>:<><div className="colab-motion-cell"><div className="colab-motion-toolbar"><span>เซลล์คำสั่งใน Google Colab</span><span className={'colab-motion-run '+(current.visual==='running'?'is-running':'')} aria-label={current.visual==='running'?'กำลังประมวลผล':'ปุ่มประมวลผล'}>▶</span></div>{current.code?<pre>{current.code}</pre>:<div className="colab-motion-empty">{current.visual==='empty'?'ระบุคำสั่งในเซลล์นี้':''}</div>}{current.visual==='result'&&<div className="colab-motion-output"><small>ผลลัพธ์</small><strong>{current.result}</strong></div>}{current.visual==='running'&&<p className="colab-motion-status">กำลังประมวลผลคำสั่ง…</p>}</div><p className="demo-result">{current.caption}</p></>}
  </div>
  <div className="motion-controls"><button onClick={()=>setActive(i=>Math.max(0,i-1))} disabled={active===0}>ย้อนหนึ่งขั้น</button><span>ขั้นที่ {active+1} จาก {steps.length}</span><button onClick={()=>setActive(i=>Math.min(steps.length-1,i+1))} disabled={active===steps.length-1}>ขั้นถัดไป</button></div>
 </section>
}
function Pipeline(){const[active,setActive]=useState(0);const stages=[['Get Data','กำหนดคำถาม กลุ่มเป้าหมาย แหล่งที่มา และสิทธิ์การใช้งานข้อมูล พร้อมนำเข้าไฟล์ CSV/Excel'],['ETL','ตรวจสอบคุณภาพข้อมูล รายงานปัญหา เลือกวิธีจัดการข้อมูล และบันทึกขั้นตอนการทำความสะอาดข้อมูล'],['Data Analysis','คำนวณค่าสถิติพื้นฐาน คัดกรองและจัดกลุ่มข้อมูล คำนวณตัวชี้วัด (KPI) และสรุปผลการวิเคราะห์'],['Visualization','ออกแบบภาพข้อมูลตามกลุ่มเป้าหมาย สร้างแผนภูมิและ Dashboard พร้อมประเมินการใช้งาน'],['Decision','สรุปข้อค้นพบ (Insight) และข้อเสนอแนะที่สามารถตรวจสอบย้อนกลับไปยังข้อมูลต้นทางได้']];return <section className="demo"><div className="pipeline">{stages.map(([name],i)=><button key={name} className={active===i?'selected':''} onClick={()=>setActive(i)} aria-pressed={active===i}><span>{i+1}</span>{name}</button>)}</div><p className="demo-result">{stages[active][1]}</p><p className="fine-print">เลือกแต่ละขั้นตอนเพื่อดูหลักฐานการปฏิบัติงาน โดยในกระบวนการจริงสามารถย้อนกลับไปปรับปรุงข้อมูลในขั้นตอนก่อนหน้าได้</p></section>}
const fnCatalog=[
 {step:1,group:'extract',period:'ขั้นตอนที่ 1 จาก 9 · การนำเข้าข้อมูล',token:'import pandas as pd',code:'import pandas as pd',purpose:'นำเข้าไลบรารี pandas โดยกำหนดชื่อย่อเป็น pd เพื่อใช้งานคำสั่งสำหรับจัดการข้อมูลตาราง',result:'ระบบพร้อมสำหรับการเรียกใช้คำสั่ง pd.read_csv() และคำสั่งจัดการตาราง DataFrame',caution:'ต้องรันคำสั่งนี้ใหม่ทุกครั้งเมื่อเริ่มต้นสภาพแวดล้อมการทำงาน (Runtime) ใหม่ใน Google Colab'},
 {step:2,group:'extract',period:'ขั้นตอนที่ 2 จาก 9 · การนำเข้าข้อมูล',token:"pd.read_csv(..., dtype=...)",code:"df = pd.read_csv('nvc_tech_store.csv', dtype={'customer_phone': 'string'})\ndf",purpose:'อ่านข้อมูลจากไฟล์ CSV เข้าสู่ตัวแปรตาราง df พร้อมกำหนดชนิดข้อมูลหมายเลขโทรศัพท์ให้เป็นข้อความ',result:'ได้ตารางขนาด 36 แถว 7 คอลัมน์ โดยหมายเลขโทรศัพท์ยังคงแสดงเลข 08 นำหน้าครบถ้วน',caution:'หากไม่กำหนดพารามิเตอร์ dtype ระบบจะแปลงหมายเลขโทรศัพท์เป็นตัวเลขและตัดเลข 0 นำหน้าออก'},
 {step:3,group:'inspect',period:'ขั้นตอนที่ 3 จาก 9 · การสำรวจโครงสร้างตาราง',token:'df.head()',code:'df.head()',purpose:'แสดงข้อมูลตัวอย่าง 5 แถวแรกของตารางเพื่อตรวจสอบความถูกต้องของการนำเข้าข้อมูล',result:'แสดงแถวลำดับที่ 0–4 (รหัส ORD-101 ถึง ORD-105) และพบค่าว่างในรายการ ORD-104',caution:'ต้องระบุเครื่องหมายวงเล็บ () ต่อท้ายชื่อคำสั่ง head เสมอ'},
 {step:4,group:'inspect',period:'ขั้นตอนที่ 4 จาก 9 · การสำรวจโครงสร้างตาราง',token:'df.tail()',code:'df.tail()',purpose:'แสดงข้อมูลตัวอย่าง 5 แถวสุดท้ายเพื่อตรวจสอบความครบถ้วนของข้อมูลส่วนท้ายตาราง',result:'แสดงแถวลำดับที่ 31–35 (รหัส ORD-130 ถึง ORD-134)',caution:'ใช้ตรวจสอบว่าส่วนท้ายของไฟล์ไม่มีแถวสรุปยอดรวมหรือบรรทัดว่างปะปนมากับรายการข้อมูล'},
 {step:5,group:'inspect',period:'ขั้นตอนที่ 5 จาก 9 · การสำรวจโครงสร้างตาราง',token:'df.shape',code:'df.shape',purpose:'ตรวจสอบขนาดของตารางในรูปแบบคู่ลำดับ (จำนวนแถวทั้งหมด, จำนวนคอลัมน์ทั้งหมด)',result:'(36, 7) หมายถึง ตารางข้อมูลต้นฉบับมีจำนวน 36 แถว และ 7 คอลัมน์',caution:'ไม่ต้องใส่เครื่องหมายวงเล็บ () ต่อท้าย เนื่องจาก shape เป็นค่าคุณสมบัติของตาราง'},
 {step:6,group:'inspect',period:'ขั้นตอนที่ 6 จาก 9 · การสำรวจโครงสร้างตาราง',token:'df.columns',code:'df.columns',purpose:'แสดงรายชื่อคอลัมน์ทั้งหมดของตาราง เพื่อใช้ตรวจสอบการสะกดชื่อคอลัมน์ก่อนเขียนคำสั่งคัดกรองข้อมูล',result:"Index(['order_id', 'customer_phone', 'product_name', 'category', 'quantity', 'total_price', 'payment_status'])",caution:'การอ้างอิงชื่อคอลัมน์ต้องสะกดตัวพิมพ์เล็ก-ใหญ่ให้ตรงตามรายชื่อที่ปรากฏทุกตัวอักษร'},
 {step:7,group:'diagnose',period:'ขั้นตอนที่ 7 จาก 9 · การตรวจสอบคุณภาพข้อมูล',token:'df.info()',code:'df.info()',purpose:'ตรวจสอบโครงสร้างตาราง ชนิดข้อมูลของแต่ละคอลัมน์ และจำนวนข้อมูลที่ไม่เป็นค่าว่าง (Non-Null Count)',result:'พบว่าคอลัมน์ customer_phone (34 แถว), quantity (35 แถว) และ total_price (34 แถว) มีข้อมูลไม่ครบ 36 แถว',caution:'ควรเปรียบเทียบค่า Non-Null Count กับจำนวนแถวทั้งหมดเสมอ เพื่อระบุคอลัมน์ที่มีข้อมูลสูญหาย'},
 {step:8,group:'diagnose',period:'ขั้นตอนที่ 8 จาก 9 · การตรวจสอบคุณภาพข้อมูล',token:'df.describe()',code:'df.describe()',purpose:'คำนวณค่าสถิติพื้นฐาน (ค่าเฉลี่ย ค่าต่ำสุด ค่าสูงสุด ฯลฯ) ของคอลัมน์ตัวเลขเพื่อค้นหาค่าผิดปกติ (Outlier)',result:'พบคอลัมน์ quantity มีค่าต่ำสุด -2 ชิ้น และ total_price มีค่าสูงสุด 99,000 บาท ส่งผลให้ค่าเฉลี่ยคลาดเคลื่อนจากความเป็นจริงไปอยู่ที่ 3,613.82 บาท',caution:'ไม่ควรนำค่าเฉลี่ยไปสรุปผลทันทีโดยไม่ตรวจสอบค่าต่ำสุด (min) และค่าสูงสุด (max) ก่อน'},
 {step:9,group:'diagnose',period:'ขั้นตอนที่ 9 จาก 9 · การตรวจสอบคุณภาพข้อมูล',token:'df.isna().sum()',code:'df.isna().sum()',purpose:'นับจำนวนข้อมูลสูญหาย (Missing Values) แยกตามรายคอลัมน์ ก่อนทำแบบฝึกหัดท้ายคาบเรียน',result:'คอลัมน์ customer_phone มีค่าว่าง 2 แถว, quantity 1 แถว และ total_price 2 แถว (รวม 5 จุด)',caution:'ต้องระบุคำสั่ง .sum() ต่อท้ายเพื่อให้ระบบรวมจำนวนค่าว่างแสดงผลเป็นรายคอลัมน์'}
];
function FunctionExplorerDemo({onJumpStep}){
 const[group,setGroup]=useState('all');const[selectedStep,setSelectedStep]=useState(1);
 const groups=[['all','ทั้งหมดในคาบเรียน (9 ขั้นตอน)'],['extract','1. การนำเข้าข้อมูล (2 ขั้นตอน)'],['inspect','2. การสำรวจโครงสร้างตาราง (4 ขั้นตอน)'],['diagnose','3. การตรวจสอบคุณภาพข้อมูล (3 ขั้นตอน)']];
 const visible=group==='all'?fnCatalog:fnCatalog.filter(f=>f.group===group);
 const active=visible.find(f=>f.step===selectedStep)??visible[0];
 return <section className="demo fn-explorer">
  <p className="demo-caption">สรุปคำสั่งทั้ง 9 ขั้นตอนสำหรับฝึกปฏิบัติในคาบเรียน (90 นาที) บนชุดข้อมูล <code>nvc_tech_store.csv</code> ก่อนทำแบบฝึกหัดท้ายคาบเรียน (30 นาที)</p>
  <div className="choice-row">{groups.map(([id,label])=><button key={id} className={group===id?'selected':''} onClick={()=>{setGroup(id);const first=(id==='all'?fnCatalog:fnCatalog.filter(f=>f.group===id))[0];if(first)setSelectedStep(first.step)}} aria-pressed={group===id}>{label}</button>)}</div>
  <div className="fn-grid" role="list">{visible.map(item=><button key={item.step} className={active.step===item.step?'selected':''} onClick={()=>setSelectedStep(item.step)} aria-pressed={active.step===item.step}><span>ขั้นตอนที่ {item.step}</span><code>{item.token}</code></button>)}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>ขั้นตอนที่ {active.step}: <code>{active.token}</code></h3><div className="fn-detail-actions"><span>{active.period}</span>{onJumpStep&&<button type="button" className="jump-step-btn" onClick={()=>onJumpStep(active.step)}>ไปที่หน้าฝึกปฏิบัติขั้นตอนที่ {active.step} <ArrowRight size={15}/></button>}</div></div>
   <Code code={active.code}/>
   <div className="fn-meta-grid">
    <div><h4>หน้าที่ของคำสั่ง</h4><p>{active.purpose}</p></div>
    <div><h4>ผลลัพธ์จากการรันคำสั่ง</h4><p>{active.result}</p></div>
    <div className="fn-caution"><h4>ข้อควรระวังในการเขียนคำสั่ง</h4><p>{active.caution}</p></div>
   </div>
  </div>
  <div className="etl-impact-grid">
   <div><span>ช่วงที่ 1: ฝึกปฏิบัติเขียนคำสั่ง (90 นาที)</span><strong>ฝึกเขียนคำสั่ง 9 ขั้นตอน (ขั้นตอนที่ 1–9)</strong><small>นำเข้าข้อมูล กำหนดชนิดข้อมูล สำรวจโครงสร้างตาราง และตรวจสอบข้อมูลสูญหายและค่าผิดปกติ</small></div>
   <div><span>ช่วงที่ 2: แบบฝึกหัดท้ายคาบเรียน (30 นาที)</span><strong>ทำแบบฝึกหัดรายบุคคล 5 ข้อ (10 คะแนน)</strong><small>สรุปผลการสำรวจข้อมูลจากตาราง df ลงในส่วนท้ายของไฟล์ Notebook (W01.ipynb)</small></div>
  </div>
 </section>;
}
const w2WarmupItems=[
 {id:1,title:'ข้อที่ 1: การนำเข้าไลบรารี Pandas และการกำหนดชนิดข้อมูลหมายเลขโทรศัพท์',prompt:'ให้ผู้เรียนเขียนคำสั่งนำเข้าไลบรารี pandas ในชื่อย่อ pd และอ่านไฟล์ nvc_tech_store.csv เข้าสู่ตัวแปรตาราง df โดยกำหนดให้คอลัมน์ customer_phone มีชนิดข้อมูลเป็นข้อความ (string) พร้อมทั้งอธิบายเหตุผลที่ต้องกำหนดเป็นข้อความ',functions:['import pandas as pd',"pd.read_csv(..., dtype={'customer_phone': 'string'})"]},
 {id:2,title:'ข้อที่ 2: การตรวจสอบขนาดมิติของตารางข้อมูล (df.shape)',prompt:'ให้ผู้เรียนเขียนคำสั่งตรวจสอบขนาดมิติของตาราง df เพื่อตรวจนับจำนวนแถวและจำนวนคอลัมน์ทั้งหมดของตารางข้อมูลต้นฉบับ',functions:['df.shape']},
 {id:3,title:'ข้อที่ 3: การแสดงและตรวจสอบข้อมูลตัวอย่าง 5 แถวแรก (df.head)',prompt:'ให้ผู้เรียนเขียนคำสั่งแสดงข้อมูลตัวอย่าง 5 แถวแรกของตาราง df สังเกตรหัสคำสั่งซื้อ และตรวจสอบค่าผิดปกติหรือค่าว่างในคอลัมน์ customer_phone ที่แถวดัชนี 3',functions:['df.head(5)']},
 {id:4,title:'ข้อที่ 4: การแสดงและตรวจสอบข้อมูลตัวอย่าง 5 แถวสุดท้าย (df.tail)',prompt:'ให้ผู้เรียนเขียนคำสั่งแสดงข้อมูลตัวอย่าง 5 แถวสุดท้ายของตาราง df สังเกตหมายเลขดัชนีและรหัสคำสั่งซื้อในแถวสุดท้าย และอธิบายหลักการนับดัชนีเริ่มต้นจาก 0 ของ Python',functions:['df.tail(5)']},
 {id:5,title:'ข้อที่ 5: การสำรวจรายชื่อคอลัมน์และการจำแนกบทบาทของข้อมูล (df.columns)',prompt:'ให้ผู้เรียนเขียนคำสั่งแสดงรายชื่อคอลัมน์ทั้งหมดของตาราง df และจำแนกประเภทข้อมูลออกเป็น 3 กลุ่ม: รหัสระบุตัวตน (Identifier), ข้อมูลตัวเลข (Numeric) และข้อมูลข้อความ/จัดกลุ่ม (Categorical)',functions:['df.columns.tolist()']},
 {id:6,title:'ข้อที่ 6: การตรวจสอบชนิดข้อมูลของแต่ละคอลัมน์ (df.dtypes)',prompt:'ให้ผู้เรียนเขียนคำสั่งตรวจสอบชนิดข้อมูลของทุกคอลัมน์ในตาราง df และวิเคราะห์สาเหตุที่คอลัมน์ quantity แสดงชนิดข้อมูลเป็น float64 แทน int64',functions:['df.dtypes']},
 {id:7,title:'ข้อที่ 7: การตรวจสอบโครงสร้างตารางและความครบถ้วนของข้อมูล (df.info)',prompt:'ให้ผู้เรียนเขียนคำสั่งตรวจสอบโครงสร้างภาพรวมของตาราง df สังเกต Non-Null Count และระบุคอลัมน์ที่มีข้อมูลไม่ครบ 36 รายการ',functions:['df.info()']},
 {id:8,title:'ข้อที่ 8: การตรวจนับจำนวนข้อมูลสูญหายแยกตามรายคอลัมน์ (df.isna().sum)',prompt:'ให้ผู้เรียนเขียนคำสั่งตรวจนับจำนวนค่าว่าง (Missing Values) ในแต่ละคอลัมน์ สรุปจำนวนค่าว่างทั้งหมด และวิเคราะห์ผลกระทบต่อการคำนวณยอดขาย',functions:['df.isna().sum()']},
 {id:9,title:'ข้อที่ 9: การคำนวณค่าสถิติเชิงพรรณนาและการตรวจจับค่าผิดปกติ (df.describe)',prompt:'ให้ผู้เรียนเขียนคำสั่งคำนวณค่าสถิติพื้นฐานของคอลัมน์ตัวเลข สำรวจค่าต่ำสุด สูงสุด และค่าเฉลี่ย พร้อมทั้งวิเคราะห์ค่าผิดปกติ (Outlier) ทั้งจำนวนชิ้นติดลบและยอดเงินที่สูงผิดปกติ',functions:['df.describe()']}
];
function WarmupDrillDemo({doneMap,onToggleDone}){
 const[activeId,setActiveId]=useState(1);
 const item=w2WarmupItems.find(x=>x.id===activeId)??w2WarmupItems[0];
 const doneKey=`warmup-${item.id}`;
 const isDone=Boolean(doneMap?.[doneKey]);
 return <section className="demo fn-explorer">
  <p className="demo-caption">เปิดโปรแกรม Google Colab (สร้างNotebook ใหม่ด้วยตนเอง) แล้วเขียนคำสั่งวิเคราะห์สำรวจข้อมูลทั้ง 9 ข้อ เพื่อทบทวนฟังก์ชันที่เรียนเมื่อสัปดาห์ที่ 1 นำโค้ดและผลลัพธ์ที่ได้ไปพิมพ์ตอบในเอกสารใบงาน Google Docs</p>
  <div className="interactive-question-cards">{w2WarmupItems.map(x=>{const k=`warmup-${x.id}`;const checked=Boolean(doneMap?.[k]);return <button key={x.id} className={`q-card ${activeId===x.id?'selected':''} ${checked?'is-done':''}`} onClick={()=>setActiveId(x.id)} aria-pressed={activeId===x.id}><div className="q-card-top"><span className="q-badge">ทบทวนข้อที่ {x.id}</span>{checked?<CheckCircle2 size={18} className="done-icon"/>:<Circle size={18} className="todo-icon"/>}</div><strong>{x.title.replace(/^ข้อที่ \d+: /,'')}</strong><small>{x.functions.join(' · ')}</small></button>})}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>{item.title}</h3><div className="fn-detail-actions"><span>คำสั่งที่ทบทวน: {item.functions.join(' · ')}</span>{onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(doneKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}</div></div>
   <p className="concept-body">{item.prompt}</p>
   <div className="fn-meta-grid">
    <div><h4>ชุดข้อมูลที่ใช้</h4><p>ไฟล์ <code>nvc_tech_store.csv</code> (อัปโหลดเข้าสู่โปรแกรม Google Colab)</p></div>
    <div><h4>พื้นที่ปฏิบัติงาน</h4><p>เปิด Google Colab สร้าง Notebook ใหม่ เขียนคำสั่งภาษา Python ด้วยตนเอง</p></div>
    <div><h4>การบันทึกผลงาน</h4><p>คัดลอกคำสั่งที่รันสำเร็จและผลลัพธ์ นำไปพิมพ์ตอบลงในใบงาน Google Docs (9 ข้อ · 10 คะแนน)</p></div>
   </div>
  </div>
  <div className="google-docs-callout">
   <div className="google-docs-callout-info">
    <FileText size={28}/>
    <div>
     <strong>ชุดแบบฝึกหัดปฏิบัติการวิเคราะห์ข้อมูล 9 ข้อ (Google Colab → Google Docs)</strong>
     <p>1) ดาวน์โหลด Dataset นำไปเขียนโค้ดวิเคราะห์ใน Google Colab  2) นำผลลัพธ์มาพิมพ์ตอบในใบงาน Google Docs</p>
    </div>
   </div>
   <div className="google-docs-callout-actions">
    <a className="google-docs-callout-btn" href="ชุดเรียน/ชุดข้อมูล/nvc_tech_store.csv" download>
     <Download size={15}/> 1. ดาวน์โหลด Dataset (.csv)
    </a>
    <a className="google-docs-callout-btn secondary" href="ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการ_ทบทวนก่อนเรียน_GoogleDocs.docx" download>
     <FileText size={15}/> 2. ดาวน์โหลดใบงานแบบฝึกหัด 9 ข้อ (Google Docs .docx)
    </a>
   </div>
  </div>
 </section>;
}
const w2EtlCatalog=[
 {step:1,group:'diagnose',period:'ขั้นตอนที่ 1 จาก 10 · การเตรียมตารางข้อมูลต้นฉบับ',token:'pd.read_csv(..., dtype=...)',code:"import pandas as pd\ndf = pd.read_csv('nvc_tech_store.csv', dtype={'customer_phone': 'string'})\ndf.shape",purpose:'นำเข้าข้อมูลจากไฟล์ CSV เข้าสู่ตัวแปรตาราง df พร้อมกำหนดชนิดข้อมูลหมายเลขโทรศัพท์เป็นข้อความ และตรวจสอบขนาดตารางต้นฉบับ',result:'(36, 7) หมายถึง ตารางข้อมูลต้นฉบับมี 36 แถว 7 คอลัมน์ พร้อมสำหรับการคัดกรองและจัดเตรียมข้อมูล',caution:'ต้องกำหนด customer_phone เป็น string ตั้งแต่นำเข้าข้อมูล เพื่อรักษาเลข 0 นำหน้าหมายเลขโทรศัพท์'},
 {step:2,group:'diagnose',period:'ขั้นตอนที่ 2 จาก 10 · การคัดกรองแถวที่มีปัญหา',token:'df[df[...].isna()]',code:"df[df['total_price'].isna()]",purpose:'คัดกรองและแสดงเฉพาะแถวข้อมูลที่มีค่าว่าง (Missing Values) ในคอลัมน์ยอดเงินรวม (total_price) เพื่อตรวจสอบรายการที่มีปัญหา',result:'พบ 2 รายการที่มีค่าว่างในคอลัมน์ยอดเงินรวม ได้แก่ รหัส ORD-107 และรหัส ORD-125',caution:'ต้องระบุเครื่องหมายวงเล็บเหลี่ยมให้ครบทั้งส่วนการคัดกรองตารางด้านนอกและการอ้างอิงชื่อคอลัมน์ด้านใน'},
 {step:3,group:'diagnose',period:'ขั้นตอนที่ 3 จาก 10 · การตรวจสอบข้อมูลซ้ำซ้อน',token:'df.duplicated().sum()',code:'df.duplicated().sum()',purpose:'ตรวจนับจำนวนแถวที่มีการบันทึกข้อมูลซ้ำซ้อนกันทุกคอลัมน์ในตารางข้อมูลต้นฉบับ',result:'พบข้อมูลที่บันทึกซ้ำซ้อนเกินจำนวนจริง 2 แถว',caution:'หากไม่ลบแถวที่บันทึกข้อมูลซ้ำซ้อน จะทำให้การคำนวณยอดจำหน่ายรวมและจำนวนคำสั่งซื้อนับซ้ำซ้อนเกินจำนวนจริง'},
 {step:4,group:'diagnose',period:'ขั้นตอนที่ 4 จาก 10 · การตรวจสอบข้อมูลซ้ำซ้อน',token:'df.duplicated(keep=False)',code:'df[df.duplicated(keep=False)]',purpose:'แสดงแถวที่มีการบันทึกข้อมูลซ้ำซ้อนทั้งหมด (ทั้งแถวต้นฉบับและแถวที่ซ้ำ) เพื่อตรวจสอบเปรียบเทียบความถูกต้องก่อนลบข้อมูล',result:'แสดงรายการที่บันทึกข้อมูลซ้ำซ้อนรวม 4 แถว (2 คู่รายการ) ได้แก่ รหัส ORD-105 และรหัส ORD-118',caution:'การกำหนดพารามิเตอร์ keep=False ช่วยให้เห็นทั้งแถวแรกและแถวที่ซ้ำคู่กันอย่างชัดเจน'},
 {step:5,group:'diagnose',period:'ขั้นตอนที่ 5 จาก 10 · การตรวจสอบความสม่ำเสมอของข้อความ',token:'value_counts()',code:"df['category'].value_counts()",purpose:'ตรวจนับความถี่ของข้อมูลในคอลัมน์หมวดหมู่สินค้า (category) เพื่อตรวจสอบความสม่ำเสมอของการสะกดคำและอักขระช่องว่างส่วนเกิน',result:"พบหมวดหมู่ 'อุปกรณ์ต่อพ่วง' (13 รายการ) แยกจาก 'อุปกรณ์ต่อพ่วง ' ที่มีอักขระช่องว่างต่อท้ายข้อความ (2 รายการ)",caution:'อักขระช่องว่างต่อท้ายข้อความทำให้โปรแกรมแยกนับข้อมูลเป็นคนละหมวดหมู่'},
 {step:6,group:'transform',period:'ขั้นตอนที่ 6 จาก 10 · การปรับรูปแบบและการทำความสะอาดข้อมูล',token:'.str.strip()',code:"df['category'] = df['category'].str.strip()\ndf['category'].value_counts()",purpose:'ตัดอักขระช่องว่างส่วนเกินด้านหน้าและด้านหลังข้อความในคอลัมน์หมวดหมู่สินค้า และตรวจสอบผลการนับความถี่อีกครั้ง',result:"หมวดหมู่ 'อุปกรณ์ต่อพ่วง' ถูกรวมเป็นหมวดหมู่เดียวกันจำนวน 15 รายการ ครบ 3 หมวดหมู่มาตรฐาน",caution:'ต้องกำหนดค่ากลับเข้าสู่ df[\'category\'] เพื่อให้ข้อมูลที่ปรับแก้แล้วถูกบันทึกทับในคอลัมน์เดิม'},
 {step:7,group:'transform',period:'ขั้นตอนที่ 7 จาก 10 · การปรับรูปแบบและการทำความสะอาดข้อมูล',token:'drop_duplicates().copy()',code:'df_clean = df.drop_duplicates().copy()\ndf_clean.shape',purpose:'ลบแถวที่บันทึกข้อมูลซ้ำซ้อนออก และแยกจัดเก็บเป็นตารางใหม่ชื่อ df_clean โดยไม่กระทบตารางข้อมูลต้นฉบับ',result:'ขนาดของตารางลดลงจาก (36, 7) เหลือ (34, 7)',caution:'ควรจัดเก็บในตัวแปรตารางใหม่ (df_clean) เพื่อรักษาตารางข้อมูลต้นฉบับ (df) ไว้สำหรับการตรวจสอบเปรียบเทียบ'},
 {step:8,group:'transform',period:'ขั้นตอนที่ 8 จาก 10 · การปรับรูปแบบและการทำความสะอาดข้อมูล',token:'dropna(subset=[...])',code:"df_clean = df_clean.dropna(subset=['quantity', 'total_price'])\ndf_clean.shape",purpose:'ตัดเฉพาะแถวที่มีค่าว่างในคอลัมน์สำคัญที่ใช้คำนวณยอดขาย ได้แก่ จำนวนชิ้น (quantity) และยอดเงินรวม (total_price)',result:'ขนาดของตารางลดลงจาก (34, 7) เหลือ (31, 7) โดยยังคงเก็บรักษาแถวที่ขาดเฉพาะหมายเลขโทรศัพท์ไว้',caution:'ต้องระบุพารามิเตอร์ subset เพื่อไม่ให้โปรแกรมลบแถวที่ขาดเพียงหมายเลขโทรศัพท์แต่ยังมีข้อมูลยอดขายครบถ้วน'},
 {step:9,group:'transform',period:'ขั้นตอนที่ 9 จาก 10 · การคัดกรองค่าที่อยู่นอกเกณฑ์ที่กำหนด',token:'.between(1, 20)',code:"df_clean = df_clean[df_clean['quantity'].between(1, 20) & (df_clean['total_price'] <= 10000)]\nprint(df_clean.shape)\nround(df_clean['total_price'].mean(), 2)",purpose:'คัดกรองเฉพาะรายการที่มีจำนวนชิ้น 1–20 ชิ้น และมียอดเงินรวมไม่เกิน 10,000 บาท เพื่อตัดค่าที่อยู่นอกเกณฑ์ที่กำหนดออก',result:'ได้ตารางข้อมูลที่ผ่านการจัดเตรียมแล้วจำนวน 29 แถว โดยค่าเฉลี่ยปรับจาก 3,613.82 บาท เป็น 754.83 บาท',caution:'การเชื่อมหลายเงื่อนไขในไลบรารี pandas ต้องใช้เครื่องหมาย & และใส่วงเล็บครอบเงื่อนไขเปรียบเทียบ'},
 {step:10,group:'load',period:'ขั้นตอนที่ 10 จาก 10 · การส่งออกข้อมูลที่ผ่านการจัดเตรียมแล้ว',token:'to_csv(..., index=False)',code:"df_clean.to_csv('nvc_tech_store_clean.csv', index=False)\ndf_clean.head()",purpose:'ส่งออกตารางข้อมูลที่ผ่านการจัดเตรียมแล้วเป็นไฟล์ CSV ใหม่สำหรับนำไปใช้งานต่อ โดยไม่บันทึกหมายเลขดัชนีแถวเป็นคอลัมน์เพิ่ม',result:'ได้ไฟล์ nvc_tech_store_clean.csv (ขนาด 29 แถว 7 คอลัมน์) พร้อมสำหรับการวิเคราะห์และนำเสนอข้อมูล',caution:'ต้องระบุพารามิเตอร์ index=False เสมอ เพื่อป้องกันไม่ให้เกิดคอลัมน์ Unnamed: 0 เมื่อนำไฟล์ไปเปิดใช้งานต่อ'}
];
const etlTheoryStages=[
 {id:'E',badge:'ขั้นตอนที่ 1: Extract (E)',title:'Extract — การดึงและนำเข้าข้อมูลจากแหล่งต้นทาง',desc:'การรวบรวมและอ่านข้อมูลจากแหล่งจัดเก็บข้อมูลต้นทาง (เช่น ไฟล์ CSV, ไฟล์ Excel หรือระบบฐานข้อมูล) เข้าสู่โปรแกรมประมวลผลในรูปแบบตารางข้อมูล (DataFrame) พร้อมกำหนดชนิดข้อมูลเบื้องต้นให้เหมาะสม',input:'ไฟล์ข้อมูลต้นฉบับ nvc_tech_store.csv (36 แถว 7 คอลัมน์)',process:'อ่านไฟล์ด้วยคำสั่ง pd.read_csv() และกำหนดชนิดข้อมูลหมายเลขโทรศัพท์ให้เป็นข้อความ (string)',output:'ตารางข้อมูลต้นฉบับ df ในหน่วยความจำ พร้อมสำหรับการตรวจสอบคุณภาพข้อมูล',commands:['import pandas as pd',"pd.read_csv('nvc_tech_store.csv', dtype={'customer_phone': 'string'})",'df.shape']},
 {id:'T',badge:'ขั้นตอนที่ 2: Transform (T)',title:'Transform — การปรับรูปแบบและทำความสะอาดข้อมูล',desc:'ขั้นตอนสำคัญที่สุดในการตรวจสอบ คัดกรอง และแก้ไขข้อผิดพลาดของข้อมูล 4 รูปแบบ ได้แก่ การตัดอักขระช่องว่างส่วนเกิน การลบข้อมูลที่บันทึกซ้ำซ้อน การจัดการข้อมูลสูญหาย และการคัดกรองค่าที่อยู่นอกเกณฑ์ที่กำหนด',input:'ตารางข้อมูลต้นฉบับ df (36 แถว · มีข้อมูลซ้ำ ค่าว่าง ช่องว่างส่วนเกิน และค่าผิดปกติ)',process:'ตรวจสอบแถวที่มีปัญหาและปรับปรุงข้อมูลทีละประเด็น โดยแยกจัดเก็บในตัวแปรตาราง df_clean',output:'ตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว df_clean (29 แถว · ข้อมูลถูกต้องตามเกณฑ์มาตรฐาน)',commands:["df['category'].str.strip()",'df.drop_duplicates()',".dropna(subset=['quantity', 'total_price'])",'.between(1, 20)']},
 {id:'L',badge:'ขั้นตอนที่ 3: Load (L)',title:'Load — การจัดเก็บและส่งออกข้อมูลที่พร้อมใช้งาน',desc:'การนำตารางข้อมูลที่ผ่านการปรับรูปแบบและทำความสะอาดเรียบร้อยแล้ว ไปจัดเก็บเป็นไฟล์ข้อมูลชุดใหม่ที่มีความน่าเชื่อถือ พร้อมสำหรับนำไปคำนวณสถิติหรือสร้างแผนภูมินำเสนอข้อมูล',input:'ตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว df_clean (29 แถว 7 คอลัมน์)',process:'บันทึกออกเป็นไฟล์ CSV ใหม่โดยกำหนดพารามิเตอร์ index=False เพื่อไม่ให้มีคอลัมน์ลำดับแถวเกินมา',output:'ไฟล์ข้อมูล nvc_tech_store_clean.csv ที่พร้อมนำไปใช้วิเคราะห์และสรุปรายงาน',commands:["df_clean.to_csv('nvc_tech_store_clean.csv', index=False)",'df_clean.head()']}
];
const etlIssueCases=[
 {id:'text',label:'1. อักขระช่องว่างส่วนเกินในข้อความ',problemTitle:'ปัญหา: ข้อความมีอักขระช่องว่างต่อท้าย',beforeExample:"'อุปกรณ์ต่อพ่วง' (13 รายการ) แยกจาก 'อุปกรณ์ต่อพ่วง ' (2 รายการ)",impact:'โปรแกรมมองว่าเป็นคนละหมวดหมู่กัน ทำให้สรุปจำนวนหมวดหมู่สินค้าเป็น 4 หมวดหมู่ (จากที่ควรมี 3 หมวดหมู่)',solution:'ใช้คำสั่ง .str.strip() ตัดอักขระช่องว่างส่วนเกินด้านหน้าและด้านหลังข้อความ',afterExample:"รวมเป็นหมวดหมู่ 'อุปกรณ์ต่อพ่วง' เดียวกันจำนวน 15 รายการ ครบ 3 หมวดหมู่มาตรฐาน"},
 {id:'dup',label:'2. การบันทึกข้อมูลซ้ำซ้อน',problemTitle:'ปัญหา: รายการคำสั่งซื้อถูกบันทึกซ้ำทั้งแถว',beforeExample:'รหัส ORD-105 บันทึกซ้ำ 2 แถว และรหัส ORD-118 บันทึกซ้ำ 2 แถว (รวม 36 แถว)',impact:'การนับจำนวนคำสั่งซื้อและยอดจำหน่ายรวมจะนับซ้ำซ้อนเกินจำนวนจริงไป 2 รายการ',solution:'ตรวจสอบแถวซ้ำด้วย df[df.duplicated(keep=False)] แล้วลบแถวที่ซ้ำด้วย .drop_duplicates()',afterExample:'เหลือเฉพาะรายการคำสั่งซื้อที่ไม่ซ้ำกันจำนวน 34 แถว ในตาราง df_clean'},
 {id:'missing',label:'3. ข้อมูลสูญหายหรือค่าว่าง',problemTitle:'ปัญหา: มีค่าว่าง (NaN) ในคอลัมน์ข้อมูล',beforeExample:'ขาดยอดเงินรวม (total_price) 2 แถว, ขาดจำนวนชิ้น (quantity) 1 แถว และขาดหมายเลขโทรศัพท์ 2 แถว',impact:'แถวที่ขาดจำนวนชิ้นหรือยอดเงินรวมไม่สามารถนำไปคำนวณยอดขายได้ แต่แถวที่ขาดเพียงหมายเลขโทรศัพท์ยังมีข้อมูลยอดขายครบถ้วน',solution:"ใช้คำสั่ง .dropna(subset=['quantity', 'total_price']) เพื่อลบเฉพาะแถวที่ขาดข้อมูลสำคัญ",afterExample:'ตัดเฉพาะ 3 แถวที่ขาดจำนวนชิ้นหรือยอดเงินรวม เหลือ 31 แถว (ยังคงเก็บรักษารายการที่ขาดเฉพาะหมายเลขโทรศัพท์ไว้)'},
 {id:'outlier',label:'4. ค่าผิดปกติที่อยู่นอกเกณฑ์ที่กำหนด',problemTitle:'ปัญหา: ตัวเลขติดลบหรือสูงผิดปกติจากการบันทึกผิดพลาด',beforeExample:'พบจำนวนชิ้นเท่ากับ -2 ชิ้น (รหัส ORD-114) และยอดเงินรวมสูงถึง 99,000 บาท (รหัส ORD-122)',impact:'ส่งผลให้ค่าเฉลี่ยยอดสั่งซื้อคลาดเคลื่อนจากความเป็นจริงไปอยู่ที่ 3,613.82 บาทต่อรายการ',solution:'คัดกรองเฉพาะรายการที่มีจำนวนชิ้น 1–20 ชิ้น และยอดเงินรวมไม่เกิน 10,000 บาท',afterExample:'เหลือข้อมูลที่ถูกต้องสมบูรณ์ 29 แถว และค่าเฉลี่ยยอดสั่งซื้อกลับมาอยู่ที่ 754.83 บาทต่อรายการ ตามมูลค่าจริง'}
];
function W2EtlTheoryDemo(){
 const[stageId,setStageId]=useState('E');
 const[issueId,setIssueId]=useState('text');
 const stage=etlTheoryStages.find(s=>s.id===stageId)??etlTheoryStages[0];
 const issue=etlIssueCases.find(c=>c.id===issueId)??etlIssueCases[0];
 return <section className="demo fn-explorer">
  <p className="demo-caption">ส่วนที่ 1: คลิกเลือกแต่ละองค์ประกอบของกระบวนการ ETL (Extract → Transform → Load) เพื่อศึกษาหลักการทำงานตามลำดับ</p>
  <div className="interactive-question-cards">
   {etlTheoryStages.map((s,idx)=>(
    <button key={s.id} type="button" className={'q-card '+(stageId===s.id?'selected':'')} onClick={()=>setStageId(s.id)} aria-pressed={stageId===s.id}>
     <div className="q-card-top"><span className="q-badge">{s.badge}</span></div>
     <strong>{s.title}</strong>
     <small>{s.commands.join(' · ')}</small>
    </button>
   ))}
  </div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>{stage.title}</h3><span>คำสั่งที่ใช้: {stage.commands.join(' · ')}</span></div>
   <p className="concept-body">{stage.desc}</p>
   <div className="fn-meta-grid">
    <div><h4>ข้อมูลขาเข้า (Input)</h4><p>{stage.input}</p></div>
    <div><h4>การดำเนินการ (Process)</h4><p>{stage.process}</p></div>
    <div><h4>ผลลัพธ์ที่ได้ (Output)</h4><p>{stage.output}</p></div>
   </div>
  </div>
  <p className="demo-caption" style={{marginTop:'18px'}}>ส่วนที่ 2: คลิกเลือกกรณีศึกษาปัญหาคุณภาพข้อมูลทั้ง 4 รูปแบบ เพื่อเปรียบเทียบผลกระทบและแนวทางการแก้ไขในชุดข้อมูลจริง</p>
  <div className="choice-row">
   {etlIssueCases.map(c=>(
    <button key={c.id} type="button" className={issueId===c.id?'selected':''} onClick={()=>setIssueId(c.id)} aria-pressed={issueId===c.id}>{c.label}</button>
   ))}
  </div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>{issue.problemTitle}</h3></div>
   <div className="fn-meta-grid">
    <div><h4>ลักษณะข้อมูลก่อนทำ ETL</h4><p>{issue.beforeExample}</p></div>
    <div className="fn-caution"><h4>ผลกระทบหากไม่จัดเตรียมข้อมูล</h4><p>{issue.impact}</p></div>
    <div><h4>แนวทางแก้ไขและผลลัพธ์หลังทำ ETL</h4><p><strong>วิธีแก้ไข:</strong> {issue.solution}<br/><strong>ผลลัพธ์:</strong> {issue.afterExample}</p></div>
   </div>
  </div>
 </section>;
}
function W2EtlExplorerDemo({onJumpStep}){
 const[group,setGroup]=useState('all');const[selectedStep,setSelectedStep]=useState(1);
 const groups=[['all','ทั้งหมดในคาบเรียน (10 ขั้นตอน)'],['diagnose','1. การคัดกรองและระบุปัญหา (5 ขั้นตอน)'],['transform','2. การปรับรูปแบบและทำความสะอาดข้อมูล (4 ขั้นตอน)'],['load','3. การส่งออกไฟล์ข้อมูล (1 ขั้นตอน)']];
 const visible=group==='all'?w2EtlCatalog:w2EtlCatalog.filter(f=>f.group===group);
 const active=visible.find(f=>f.step===selectedStep)??visible[0];
 return <section className="demo fn-explorer">
  <p className="demo-caption">สรุปคำสั่งทั้ง 10 ขั้นตอนในกระบวนการจัดเตรียมข้อมูล (ETL) บนชุดข้อมูล <code>nvc_tech_store.csv</code> · คลิกเลือกแต่ละขั้นตอนเพื่อดูคำอธิบายหรือเข้าสู่หน้าฝึกปฏิบัติ</p>
  <div className="choice-row">{groups.map(([id,label])=><button key={id} className={group===id?'selected':''} onClick={()=>{setGroup(id);const first=(id==='all'?w2EtlCatalog:w2EtlCatalog.filter(f=>f.group===id))[0];if(first)setSelectedStep(first.step)}} aria-pressed={group===id}>{label}</button>)}</div>
  <div className="fn-grid" role="list">{visible.map(item=><button key={item.step} className={active.step===item.step?'selected':''} onClick={()=>setSelectedStep(item.step)} aria-pressed={active.step===item.step}><span>ขั้นตอนที่ {item.step}</span><code>{item.token}</code></button>)}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>ขั้นตอนที่ {active.step}: <code>{active.token}</code></h3><div className="fn-detail-actions"><span>{active.period}</span>{onJumpStep&&<button type="button" className="jump-step-btn" onClick={()=>onJumpStep(active.step)}>ไปที่หน้าฝึกปฏิบัติขั้นตอนที่ {active.step} <ArrowRight size={15}/></button>}</div></div>
   <Code code={active.code}/>
   <div className="fn-meta-grid">
    <div><h4>หน้าที่ของคำสั่ง</h4><p>{active.purpose}</p></div>
    <div><h4>ผลลัพธ์จากการรันคำสั่ง</h4><p>{active.result}</p></div>
    <div className="fn-caution"><h4>ข้อควรระวังในการเขียนคำสั่ง</h4><p>{active.caution}</p></div>
   </div>
  </div>
  <div className="etl-impact-grid">
   <div><span>ตารางข้อมูลต้นฉบับก่อนทำ ETL (df)</span><strong>จำนวน 36 แถว · ค่าเฉลี่ย 3,613.82 บาท/รายการ</strong><small>มีแถวบันทึกข้อมูลซ้ำซ้อน 2 คู่ · หมวดหมู่มีอักขระช่องว่างต่อท้ายข้อความ · มีค่าผิดปกติ 99,000 บาท</small></div>
   <div><span>ตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว (df_clean)</span><strong>จำนวน 29 แถว · ค่าเฉลี่ย 754.83 บาท/รายการ</strong><small>ส่งออกเป็นไฟล์ nvc_tech_store_clean.csv พร้อมสำหรับทำแบบฝึกหัดท้ายคาบเรียน</small></div>
  </div>
 </section>;
}
const w2ClosingQuestions=[
 {id:1,score:'2 คะแนน',title:'ข้อที่ 1: เปรียบเทียบขนาดของตารางก่อนและหลังการจัดเตรียมข้อมูล',task:'ให้ผู้เรียนเขียนคำสั่งแสดงขนาดของตารางข้อมูลต้นฉบับ (df.shape) เปรียบเทียบกับตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว (df_clean.shape) พร้อมระบุว่ามีแถวข้อมูลที่ถูกคัดกรองออกไปทั้งหมดกี่แถว'},
 {id:2,score:'2 คะแนน',title:'ข้อที่ 2: ตรวจสอบจำนวนข้อมูลสูญหายที่คงเหลือในตาราง df_clean',task:'ให้ผู้เรียนเขียนคำสั่ง df_clean.isna().sum() เพื่อตรวจสอบจำนวนค่าว่างคงเหลือ และระบุว่าคอลัมน์ใดที่ยังคงมีค่าว่างเหลืออยู่ จำนวนกี่แถว พร้อมอธิบายเหตุผลที่ไม่ลบแถวดังกล่าวออก'},
 {id:3,score:'2 คะแนน',title:'ข้อที่ 3: สรุปจำนวนรายการแยกตามหมวดหมู่สินค้าหลังทำความสะอาดข้อมูล',task:"ให้ผู้เรียนเขียนคำสั่ง df_clean['category'].value_counts() เพื่อตรวจสอบจำนวนรายการสินค้าในแต่ละหมวดหมู่ และระบุจำนวนรายการของทั้ง 3 หมวดหมู่"},
 {id:4,score:'2 คะแนน',title:'ข้อที่ 4: ตรวจสอบค่าสถิติพื้นฐานของตารางข้อมูลที่ผ่านการจัดเตรียมแล้ว',task:'ให้ผู้เรียนเขียนคำสั่ง df_clean.describe() เพื่อคำนวณค่าสถิติพื้นฐาน และระบุค่าเฉลี่ย (mean) ค่าต่ำสุด (min) และค่าสูงสุด (max) ของคอลัมน์ total_price ภายหลังการจัดเตรียมข้อมูล'},
 {id:5,score:'2 คะแนน',title:'ข้อที่ 5: ตรวจสอบความถูกต้องของไฟล์ CSV ที่ส่งออก',task:"ให้ผู้เรียนเขียนคำสั่ง pd.read_csv('nvc_tech_store_clean.csv').head() เพื่ออ่านไฟล์ที่ส่งออกไว้กลับมาแสดงตัวอย่าง 5 แถวแรก และยืนยันว่าไฟล์มี 7 คอลัมน์ครบถ้วน"}
];
function W2ClosingLabDemo({doneMap,onToggleDone}){
 const[activeQ,setActiveQ]=useState(1);
 const q=w2ClosingQuestions.find(x=>x.id===activeQ)??w2ClosingQuestions[0];
 const doneKey=`w2lab-${q.id}`;
 const isDone=Boolean(doneMap?.[doneKey]);
 const completedCount=w2ClosingQuestions.filter(x=>doneMap?.[`w2lab-${x.id}`]).length;
 return <section className="demo fn-explorer">
  <div className="exercise-header-bar"><p className="demo-caption">เวลาทำแบบฝึกหัด 40 นาที · คะแนนเต็ม 10 คะแนน (5 ข้อ ข้อละ 2 คะแนน) · พิมพ์คำสั่งในโปรแกรม Google Colab และบันทึกคำตอบลงในเอกสารใบงาน</p><span className="progress-pill">ความคืบหน้า: {completedCount}/5 ข้อ</span></div>
  <div className="interactive-question-cards five-cols">{w2ClosingQuestions.map(x=>{const k=`w2lab-${x.id}`;const checked=Boolean(doneMap?.[k]);return <button key={x.id} className={`q-card ${activeQ===x.id?'selected':''} ${checked?'is-done':''}`} onClick={()=>setActiveQ(x.id)} aria-pressed={activeQ===x.id}><div className="q-card-top"><span className="q-badge">ข้อที่ {x.id} ({x.score})</span>{checked?<CheckCircle2 size={18} className="done-icon"/>:<Circle size={18} className="todo-icon"/>}</div><strong>{x.title.replace(/^ข้อที่ \d+: /,'')}</strong></button>})}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>{q.title}</h3><div className="fn-detail-actions"><span>คะแนน {q.score}</span>{onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(doneKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}</div></div>
   <p className="concept-body">{q.task}</p>
   <div className="fn-meta-grid">
    <div><h4>ตารางข้อมูลที่ใช้</h4><p>ใช้ตารางข้อมูล <code>df_clean</code> และไฟล์ <code>nvc_tech_store_clean.csv</code> ที่ได้จากการฝึกปฏิบัติขั้นตอนที่ 1–10</p></div>
    <div><h4>สิ่งที่ต้องบันทึก</h4><p>1) คำสั่งภาษา Python ที่รันผลลัพธ์ใน Google Colab และ 2) คำตอบสรุปผลลัพธ์ในเอกสารใบงาน</p></div>
   </div>
  </div>
  <div className="google-docs-callout">
   <div className="google-docs-callout-info">
    <FileText size={26}/>
    <div>
     <strong>เอกสารแบบฝึกหัดสำหรับ Google Docs / Microsoft Word (.docx)</strong>
     <p>เปิดใช้งานใน Google Docs เพื่อให้นักศึกษาพิมพ์คำสั่งและคำตอบแบบฝึกหัดท้ายคาบ 5 ข้อ (10 คะแนน)</p>
    </div>
   </div>
   <div className="google-docs-callout-actions">
    <a className="google-docs-callout-btn" href="ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการ_สัปดาห์ที่02_จันทร์_GoogleDocs.docx" download>
     <Download size={15}/> ดาวน์โหลดใบงานแบบฝึกหัดท้ายคาบ (.docx)
    </a>
   </div>
  </div>
 </section>;
}

const w2ExcelCatalog = [
  {
    "step": 1,
    "group": "extract",
    "title": "ขั้นตอนที่ 1: การนำเข้าไลบรารี pandas และการสำรวจรายชื่อ Sheetในไฟล์ Excel",
    "code": "import pandas as pd\nexcel_book = pd.ExcelFile('nvc_store_sales.xlsx')\nexcel_book.sheet_names",
    "desc": "เริ่มต้นNotebook ใหม่ด้วยการนำเข้าไลบรารี pandas ในชื่อย่อ pd จากนั้นเปิดอ่านโครงสร้างไฟล์ Excel (nvc_store_sales.xlsx) ด้วยฟังก์ชัน pd.ExcelFile() และตรวจสอบรายชื่อSheetทั้งหมดภายในไฟล์ด้วยแอตทริบิวต์ .sheet_names",
    "target": "ไฟล์ nvc_store_sales.xlsx บรรจุข้อมูลแยกออกเป็น 3 แผ่นงาน ได้แก่ 'Products' (ตารางสินค้าหลัก), 'Daily_Sales' (ยอดขายสาขาหลัก) และ 'Branch_Orders_Dirty' (รายการขายสาขาย่อยที่ต้องทำความสะอาดข้อมูล)"
  },
  {
    "step": 2,
    "group": "extract",
    "title": "ขั้นตอนที่ 2: การนำเข้าชีต Branch_Orders_Dirty และตรวจสอบข้อมูลตัวอย่าง",
    "code": "branch_df = pd.read_excel('nvc_store_sales.xlsx', sheet_name='Branch_Orders_Dirty')\nprint('ขนาดตาราง:', branch_df.shape)\nbranch_df.head(8)",
    "desc": "อ่านเฉพาะแผ่นงาน Branch_Orders_Dirty ซึ่งเป็นข้อมูลที่ใช้ทำความสะอาดในบทเรียนนี้ แล้วตรวจขนาดตารางและข้อมูลตัวอย่าง",
    "target": "ได้ตาราง branch_df จำนวน 22 แถว 6 คอลัมน์ก่อนทำความสะอาด"
  },
  {
    "step": 3,
    "group": "extract",
    "title": "ขั้นตอนที่ 3: การสำรวจชนิดข้อมูล (.dtypes) จำนวนค่าว่าง (.isna().sum) และค่าสถิติพื้นฐาน (.describe)",
    "code": "print(branch_df.dtypes)\nprint('--- จำนวนค่าว่างในแต่ละคอลัมน์ ---')\nprint(branch_df.isna().sum())\nbranch_df.describe()",
    "desc": "ทบทวนขั้นตอนการสำรวจโครงสร้างตารางพื้นฐานตั้งแต่ต้น โดยตรวจสอบชนิดข้อมูลด้วย .dtypes ตรวจนับจำนวนข้อมูลสูญหายแยกตามรายคอลัมน์ด้วย .isna().sum() และคำนวณค่าสถิติเชิงพรรณนาด้วย .describe()",
    "target": "พบว่าคอลัมน์ discount_text มีชนิดเป็น object และมีค่าว่าง 6 แถว ส่วนคอลัมน์ quantity มีค่าว่าง 2 แถว และจากผลลัพธ์ .describe() พบว่า quantity มีค่าต่ำสุด (min) ติดลบที่ -3 แก้ว และค่าสูงสุด (max) สูงถึง 50 แก้ว"
  },
  {
    "step": 4,
    "group": "text",
    "title": "ขั้นตอนที่ 4: เทคนิคที่ 1: การปรับรูปแบบรหัสสินค้าด้วย .str.strip() และ .str.upper()",
    "code": "branch_df['product_id'] = branch_df['product_id'].str.strip().str.upper()\nbranch_df['product_id'].value_counts()",
    "desc": "ตัดอักขระช่องว่างด้านหน้าและด้านหลังรหัสสินค้า แล้วแปลงเป็นตัวพิมพ์ใหญ่เพื่อให้รหัสเดียวกันมีรูปแบบตรงกัน ก่อนตรวจจำนวนด้วย .value_counts()",
    "target": "รหัสสินค้าหลังจัดรูปแบบเป็นมาตรฐาน P001 ถึง P006 ครบ 6 รหัส โดยรหัสเดียวกันไม่ถูกนับแยกเพราะช่องว่างหรือตัวพิมพ์เล็ก–ใหญ่"
  },
  {
    "step": 5,
    "group": "text",
    "title": "ขั้นตอนที่ 5: เทคนิคที่ 2: การจัดกลุ่มคำศัพท์ที่เขียนต่างกันให้เป็นมาตรฐานเดียวด้วย .replace()",
    "code": "payment_map = {'โอน': 'พร้อมเพย์', 'โอนเงิน': 'พร้อมเพย์', 'QR PromptPay': 'พร้อมเพย์', 'สด': 'เงินสด'}\nbranch_df['payment_method'] = branch_df['payment_method'].str.strip().replace(payment_map)\nbranch_df['payment_method'].value_counts()",
    "desc": "สร้างพจนานุกรม (Dictionary) จับคู่คำศัพท์ที่เขียนแตกต่างกันให้เป็นคำมาตรฐานเดียวกัน แล้วใช้ฟังก์ชัน .replace() แทนที่ค่าในคอลัมน์ payment_method พร้อมตรวจสอบจำนวนรายการแต่ละช่องทาง",
    "target": "ช่องทางการชำระเงินที่เคยแยกเป็น 6 รูปแบบ ถูกรวมกลุ่มเป็นมาตรฐานเดียวกันเหลือเพียง 2 ช่องทางหลัก ได้แก่ 'พร้อมเพย์' (14 รายการ) และ 'เงินสด' (8 รายการ)"
  },
  {
    "step": 6,
    "group": "text",
    "title": "ขั้นตอนที่ 6: เทคนิคที่ 3: การจัดการค่าว่างด้วยการเติมค่ามาตรฐาน (.fillna) แทนการลบแถว",
    "code": "branch_df['discount_text'] = branch_df['discount_text'].fillna('0 บาท')\nbranch_df['quantity'] = branch_df['quantity'].fillna(1)\nbranch_df.isna().sum()",
    "desc": "เติมส่วนลดที่ว่างด้วยข้อความ 0 บาท และจำนวนที่ว่างด้วยค่าทดแทน 1 แก้วตามสมมติฐานที่กำหนดเฉพาะชุดฝึกนี้ เพื่อฝึกใช้ .fillna() และคงจำนวนแถวไว้ ต้องแยกค่าทดแทนออกจากค่าที่ตรวจสอบยืนยันแล้วในการใช้งานจริง",
    "target": "จำนวนค่าว่างในทุกคอลัมน์กลายเป็น 0 รายการ โดยที่ตารางยังคงมีข้อมูลครบทั้ง 22 แถว ไม่สูญเสียรายการขายไปจากการลบแถว"
  },
  {
    "step": 7,
    "group": "numeric",
    "title": "ขั้นตอนที่ 7: เทคนิคที่ 4: การตัดหน่วยข้อความออกจากตัวเลขและแปลงชนิดข้อมูล (.str.replace & .astype)",
    "code": "branch_df['discount'] = branch_df['discount_text'].str.replace(' บาท', '', regex=False).astype(float)\nbranch_df[['order_id', 'discount_text', 'discount']].head(6)",
    "desc": "สกัดเฉพาะตัวเลขออกจากคอลัมน์ discount_text โดยใช้ .str.replace() ลบคำว่า ' บาท' ออก แล้วแปลงชนิดข้อมูลจากข้อความให้เป็นตัวเลขทศนิยม (float) ด้วย .astype(float) เก็บในคอลัมน์ใหม่ชื่อ discount",
    "target": "ได้คอลัมน์ใหม่ discount ที่มีชนิดข้อมูลเป็น float64 (เช่น 10.0, 0.0, 5.0) พร้อมสำหรับนำไปหักลบออกจากยอดขายรวมได้อย่างถูกต้อง"
  },
  {
    "step": 8,
    "group": "numeric",
    "title": "ขั้นตอนที่ 8: เทคนิคที่ 5: การแก้ไขค่าติดลบด้วยค่าสัมบูรณ์ (.abs) และการจำกัดเพดานค่า (.clip)",
    "code": "branch_df['quantity'] = branch_df['quantity'].abs().clip(upper=10).astype(int)\nbranch_df['quantity'].describe()",
    "desc": "สาธิต .abs() เพื่อแปลงค่าติดลบเป็นค่าบวก และ .clip(upper=10) เพื่อจำกัดจำนวนไม่เกิน 10 แก้วตามกติกาสมมติของแบบฝึก จากนั้นแปลงเป็นจำนวนเต็มด้วย .astype(int) การจำกัดเพดานไม่ใช่การกู้คืนค่าจริงจากต้นทาง",
    "target": "คอลัมน์ quantity มีค่าต่ำสุด (min) เท่ากับ 1 แก้ว และค่าสูงสุด (max) เท่ากับ 10 แก้ว ค่าเฉลี่ยอยู่ที่ประมาณ 2.55 แก้วต่อรายการ โดยไม่มีค่าติดลบหรือค่าที่สูงเกินเกณฑ์หลงเหลืออยู่"
  },
  {
    "step": 9,
    "group": "numeric",
    "title": "ขั้นตอนที่ 9: เทคนิคที่ 6: การลบข้อมูลซ้ำโดยระบุคอลัมน์คีย์หลัก (.drop_duplicates(subset=...))",
    "code": "branch_clean = branch_df.drop_duplicates(subset=['order_id'], keep='first').copy()\nprint('ขนาดตารางก่อนลบซ้ำ:', branch_df.shape)\nprint('ขนาดตารางหลังลบซ้ำ:', branch_clean.shape)",
    "desc": "ลบแถวที่มีรหัสคำสั่งซื้อ (order_id) ซ้ำซ้อนกัน โดยระบุพารามิเตอร์ subset=['order_id'] เพื่อตรวจสอบการซ้ำเฉพาะคอลัมน์คีย์หลัก และเก็บแถวแรกไว้ด้วย keep='first' ลงในตารางใหม่ชื่อ branch_clean",
    "target": "ขนาดตารางลดลงจาก (22, 7) เหลือ (20, 7) เนื่องจากรหัสคำสั่งซื้อที่ซ้ำกัน 2 คู่ (BR-104 และ BR-112) ถูกลบแถวที่ซ้ำออกเหลือรหัสละ 1 แถว"
  },
  {
    "step": 10,
    "group": "export",
    "title": "ขั้นตอนที่ 10: เทคนิคที่ 7: การแปลงชนิดข้อมูลวันที่ด้วย pd.to_datetime()",
    "code": "branch_clean['sale_date'] = pd.to_datetime(branch_clean['sale_date'])\nprint(branch_clean['sale_date'].dtype)\nbranch_clean[['order_id', 'sale_date']].head(6)",
    "desc": "แปลง sale_date จากข้อความให้เป็นชนิดข้อมูลวันที่ เพื่อให้รูปแบบข้อมูลสม่ำเสมอก่อนส่งออก",
    "target": "คอลัมน์ sale_date เป็นชนิดข้อมูล datetime และมีข้อมูลรายการขาย 20 แถวเท่าเดิม"
  },
  {
    "step": 11,
    "group": "export",
    "title": "ขั้นตอนที่ 11: การตรวจสอบคุณภาพข้อมูลหลังทำความสะอาด",
    "code": "print('ขนาดตาราง:', branch_clean.shape)\nprint('ค่าว่างในแต่ละคอลัมน์:')\nprint(branch_clean.isna().sum())\nprint('รหัสคำสั่งซื้อซ้ำ:', branch_clean.duplicated(subset=['order_id']).sum())\nbranch_clean['quantity'].describe()",
    "desc": "ตรวจจำนวนแถว ค่าว่าง รหัสคำสั่งซื้อซ้ำ และช่วงค่าจำนวนสินค้า เพื่อยืนยันผลตามเงื่อนไขของชุดฝึกก่อนส่งออก",
    "target": "ตารางมี 20 แถว 7 คอลัมน์ ไม่มีค่าว่างหรือรหัสคำสั่งซื้อซ้ำ และ quantity อยู่ในช่วง 1–10 ตามกติกาสมมติของชุดฝึก"
  },
  {
    "step": 12,
    "group": "export",
    "title": "ขั้นตอนที่ 12: การส่งออกตารางข้อมูลที่ผ่านการทำความสะอาดเป็นไฟล์ CSV",
    "code": "output_file = 'nvc_branch_orders_clean.csv'\nbranch_clean.to_csv(output_file, index=False, encoding='utf-8-sig')\nexported_df = pd.read_csv(output_file)\nprint('ขนาดตารางที่อ่านกลับ:', exported_df.shape)\nexported_df.head()",
    "desc": "บันทึก branch_clean เป็นไฟล์ nvc_branch_orders_clean.csv โดยไม่เพิ่มลำดับแถว แล้วอ่านกลับเพื่อตรวจว่าข้อมูลส่งออกครบถ้วน",
    "target": "ได้ไฟล์ nvc_branch_orders_clean.csv จำนวน 20 แถว 7 คอลัมน์ ไม่มีคอลัมน์ลำดับแถวเพิ่มเติม"
  }
];

const w2ExcelConcepts = [
  {
    "id": "0",
    "title": "การจัดการไฟล์ Excel หลายแผ่นงาน (Multi-sheet Workbook) และการสำรวจปัญหาข้อมูลจริง",
    "items": [
      "โครงสร้างไฟล์ Excel: nvc_store_sales.xlsx มี 3 แผ่นงาน ได้แก่ Products, Daily_Sales และ Branch_Orders_Dirty โดยบทเรียนนี้นำเข้าเฉพาะ Branch_Orders_Dirty เพื่อทำความสะอาดและส่งออกข้อมูล ส่วนอีก 2 แผ่นงานยังไม่ใช้",
      "การสำรวจรายชื่อ Sheetก่อนนำเข้าข้อมูล: ใช้คำสั่ง pd.ExcelFile('nvc_store_sales.xlsx').sheet_names เพื่อตรวจสอบรายชื่อ Sheetทั้งหมด จากนั้นใช้ pd.read_excel(..., sheet_name='...') เพื่อเจาะจงนำเข้าเฉพาะแผ่นงานที่ต้องการ",
      "การวิเคราะห์ลักษณะปัญหาข้อมูลที่หลากหลายในชีต Branch_Orders_Dirty: ข้อมูลที่รวบรวมจากหลายสาขามักมีรูปแบบไม่สม่ำเสมอ ทั้งตัวพิมพ์เล็ก-ใหญ่ไม่ตรงกัน คำศัพท์คนละรูปแบบ ตัวเลขปนหน่วยข้อความ ค่าว่างที่ไม่ควรลบทิ้ง และตัวเลขติดลบที่ต้องตรวจสอบความหมายก่อนแก้ไข"
    ]
  },
  {
    "id": "1",
    "title": "เทคนิคการทำความสะอาดข้อมูลขั้นประยุกต์ 7 รูปแบบ (Multi-Technique Data Cleaning)",
    "items": [
      "เทคนิคด้านข้อความและหมวดหมู่ (Text & Categorical Cleaning): 1) ใช้ .str.strip().str.upper() จัดรูปแบบรหัสสินค้าให้เป็นตัวพิมพ์ใหญ่และไม่มีอักขระช่องว่างส่วนเกิน 2) ใช้ .replace({...}) แปลงคำศัพท์ช่องทางชำระเงินที่เขียนต่างกัน (เช่น 'โอน', 'โอนเงิน', 'QR PromptPay') ให้เป็นมาตรฐานเดียวกัน และ 3) ใช้ .str.replace(' บาท', '').astype(float) ตัดหน่วยเงินออกจากตัวเลข",
      "เทคนิคด้านค่าว่างและค่าตัวเลข (Imputation & Numeric Cleaning): 4) ใช้ .fillna() เติมค่าทดแทนตามสมมติฐานของชุดฝึก 5) สาธิต .abs() และ .clip(upper=10) ตามกติกาสมมติ ก่อนใช้กับข้อมูลจริงต้องตรวจสอบต้นทางและบันทึกเหตุผล การจำกัดเพดานไม่ใช่การยืนยันค่าที่ถูกต้อง",
      "เทคนิคด้านคีย์หลักและวันที่ (Key Deduplication & Datetime): 6) ใช้ .drop_duplicates(subset=['order_id'], keep='first') ลบรายการที่รหัสคำสั่งซื้อซ้ำซ้อนโดยยึดคีย์หลักเป็นเกณฑ์ และ 7) ใช้ pd.to_datetime() แปลงข้อความวันที่ให้เป็นชนิดข้อมูล datetime64 มาตรฐาน"
    ]
  },
  {
    "id": "2",
    "title": "การตรวจสอบข้อมูลหลังทำความสะอาดและการส่งออกไฟล์ CSV",
    "items": [
      "ตรวจสอบคุณภาพก่อนส่งออก: ตรวจจำนวนแถว ค่าว่าง รหัสคำสั่งซื้อซ้ำ ชนิดข้อมูลวันที่ และช่วงค่าจำนวนสินค้าตามเงื่อนไขของชุดฝึก",
      "ส่งออกไฟล์ CSV: ใช้ branch_clean.to_csv() พร้อม index=False เพื่อไม่เพิ่มคอลัมน์ลำดับแถว และ encoding=\"utf-8-sig\" สำหรับภาษาไทย",
      "ตรวจสอบไฟล์ที่ส่งออก: อ่านไฟล์กลับด้วย pd.read_csv() แล้วตรวจขนาดตาราง ชื่อคอลัมน์ และข้อมูลตัวอย่างก่อนดาวน์โหลด"
    ]
  }
];

function W2ExcelExplorerDemo({onJumpStep}){
 const[tab,setTab]=useState('steps');
 const[group,setGroup]=useState('all');
 const[selectedConcept,setSelectedConcept]=useState('0');
 const[selectedStep,setSelectedStep]=useState(1);
 const groups=[['all','ทั้งหมด (ขั้นตอนที่ 1–12)'],['extract','1. เริ่มต้นสำรวจและนำเข้า Excel (1–3)'],['text','2. เทคนิค Clean ข้อความและค่าว่าง (4–6)'],['numeric','3. เทคนิค Clean ตัวเลขและคีย์ซ้ำ (7–9)'],['export','4. ตรวจสอบและส่งออกข้อมูล (10–12)']];
 const visible=group==='all'?w2ExcelCatalog:w2ExcelCatalog.filter(s=>s.group===group);
 const concept=w2ExcelConcepts.find(c=>c.id===selectedConcept)??w2ExcelConcepts[0];
 const step=visible.find(s=>s.step===selectedStep)??visible[0];
 return <section className="demo fn-explorer">
  <p className="demo-caption">ภาพรวมเนื้อหาและการฝึกปฏิบัติ (2 ชั่วโมง · 120 นาที): เริ่มต้นNotebook ใหม่จากศูนย์ (ขั้นตอนที่ 1–12) พร้อมเจาะลึก 7 เทคนิคการทำความสะอาดข้อมูลหลายรูปแบบบนไฟล์ Excel หลายชีต</p>
  <div className="choice-row">
   <button type="button" className={tab==='steps'?'selected':''} onClick={()=>setTab('steps')} aria-pressed={tab==='steps'}>1. สรุป 12 ขั้นตอนปฏิบัติการตั้งแต่เริ่มต้น (ขั้นตอนที่ 1–12)</button>
   <button type="button" className={tab==='concepts'?'selected':''} onClick={()=>setTab('concepts')} aria-pressed={tab==='concepts'}>2. ทฤษฎีและสรุป 7 เทคนิคการ Clean ข้อมูล (3 หัวข้อ)</button>
  </div>
  {tab==='concepts'?(
   <>
    <div className="choice-row" style={{marginTop:'12px'}}>
     {w2ExcelConcepts.map(c=>(
      <button key={c.id} type="button" className={selectedConcept===c.id?'selected':''} onClick={()=>setSelectedConcept(c.id)} aria-pressed={selectedConcept===c.id}>{c.title}</button>
     ))}
    </div>
    <div className="fn-detail" aria-live="polite">
     <div className="fn-detail-head"><h3>{concept.title}</h3></div>
     <ul className="concept-list" style={{paddingLeft:'20px',margin:'12px 0'}}>
      {concept.items.map((it,idx)=><li key={idx} style={{marginBottom:'8px'}}>{it}</li>)}
     </ul>
    </div>
   </>
  ):(
   <>
    <div className="choice-row" style={{marginTop:'10px'}}>
     {groups.map(([gid,glabel])=>(
      <button key={gid} type="button" className={group===gid?'selected':''} onClick={()=>{setGroup(gid);const first=(gid==='all'?w2ExcelCatalog:w2ExcelCatalog.filter(s=>s.group===gid))[0];if(first)setSelectedStep(first.step)}} aria-pressed={group===gid}>{glabel}</button>
     ))}
    </div>
    <div className="interactive-question-cards four-cols" style={{marginTop:'10px'}}>
     {visible.map(s=>(
      <button key={s.step} type="button" className={'q-card '+(step.step===s.step?'selected':'')} onClick={()=>setSelectedStep(s.step)} aria-pressed={step.step===s.step}>
       <div className="q-card-top"><span className="q-badge">ขั้นตอนที่ {s.step}</span></div>
       <strong>{s.title}</strong>
       <small>{s.target}</small>
      </button>
     ))}
    </div>
    <div className="fn-detail" aria-live="polite">
     <div className="fn-detail-head"><h3>{step.title}</h3>{onJumpStep&&<button type="button" className="jump-step-btn" onClick={()=>onJumpStep(step.step)}>ไปยังสไลด์ปฏิบัตินี้ <ArrowRight size={14}/></button>}</div>
     <Code code={step.code}/>
     <p className="concept-body">{step.desc}</p>
     <div className="fn-meta-grid">
      <div><h4>ผลลัพธ์ที่ได้จากการรันคำสั่ง</h4><p>{step.target}</p></div>
     </div>
    </div>
   </>
  )}
 </section>;
}

const w2TuesdayLabQuestions = [
  {
    "id": 1,
    "score": "2.0 คะแนน",
    "title": "ข้อที่ 1: การตรวจสอบ Sheetและการปรับรูปแบบรหัสหนังสือ (.str.strip().str.upper())",
    "task": "สร้างNotebook ใหม่ใน Google Colab อัปโหลดไฟล์ชุดข้อมูลใหม่ nvc_bookstore_dirty.xlsx เขียนคำสั่งสำรวจรายชื่อ Sheetด้วย pd.ExcelFile() จากนั้นอ่านชีต Online_Orders_Dirty ลงในตัวแปร orders และปรับรูปแบบคอลัมน์ book_id ด้วย .str.strip().str.upper() พร้อมแสดงจำนวนรายการของแต่ละรหัสหนังสือด้วย .value_counts()",
    "functions": [
      "pd.ExcelFile('nvc_bookstore_dirty.xlsx').sheet_names",
      "orders['book_id'] = orders['book_id'].str.strip().str.upper()",
      "orders['book_id'].value_counts()"
    ]
  },
  {
    "id": 2,
    "score": "2.0 คะแนน",
    "title": "ข้อที่ 2: การจัดกลุ่มช่องทางชำระเงินด้วย .replace() และการสกัดตัวเลขค่าจัดส่ง",
    "task": "เขียนคำสั่งปรับรูปแบบคอลัมน์ payment_channel ด้วย .replace({'โอน': 'พร้อมเพย์', 'โอนเงิน': 'พร้อมเพย์', 'PromptPay': 'พร้อมเพย์', 'ปลายทาง': 'COD', 'เก็บเงินปลายทาง': 'COD'}) และจัดการคอลัมน์ shipping_fee_text โดยเติมค่าว่างด้วย .fillna('0 บาท') ตัดคำว่า ' บาท' ออกด้วย .str.replace() และแปลงเป็นชนิด float เก็บในคอลัมน์ใหม่ชื่อ shipping_fee",
    "functions": [
      "orders['payment_channel'].str.strip().replace(ch_map)",
      "orders['shipping_fee_text'].fillna('0 บาท').str.replace(' บาท', '', regex=False).astype(float)"
    ]
  },
  {
    "id": 3,
    "score": "2.0 คะแนน",
    "title": "ข้อที่ 3: การแก้ไขจำนวนเล่มที่ติดลบและเกินเพดาน (.abs & .clip) และการลบรหัสคำสั่งซื้อซ้ำ",
    "task": "เขียนคำสั่งจัดการคอลัมน์ qty โดยเติมค่าว่างด้วย .fillna(1) แก้ค่าติดลบและจำกัดเพดานสูงสุดไม่เกิน 10 เล่มด้วย .abs().clip(upper=10).astype(int) จากนั้นลบแถวที่มีรหัสคำสั่งซื้อ (order_id) ซ้ำด้วยคำสั่ง .drop_duplicates(subset=['order_id'], keep='first') เก็บในตาราง orders_clean พร้อมระบุจำนวนแถวก่อนและหลังลบซ้ำ",
    "functions": [
      "orders['qty'].fillna(1).abs().clip(upper=10).astype(int)",
      "orders.drop_duplicates(subset=['order_id'], keep='first').copy()"
    ]
  },
  {
    "id": 4,
    "score": "2.0 คะแนน",
    "title": "ข้อที่ 4: การแปลงชนิดข้อมูลวันที่ (pd.to_datetime) และการคำนวณผลรวมหลังทำความสะอาด",
    "task": "เขียนคำสั่งแปลงคอลัมน์ order_date ในตาราง orders_clean ให้เป็นชนิดข้อมูลวันที่ด้วย pd.to_datetime() จากนั้นตรวจสอบจำนวนค่าว่างคงเหลือด้วย .isna().sum() และคำนวณผลรวมจำนวนหนังสือที่สั่งซื้อทั้งหมด (qty) และผลรวมค่าจัดส่งทั้งหมด (shipping_fee)",
    "functions": [
      "pd.to_datetime(orders_clean['order_date'])",
      "orders_clean['qty'].sum()",
      "orders_clean['shipping_fee'].sum()"
    ]
  },
  {
    "id": 5,
    "score": "2.0 คะแนน",
    "title": "ข้อที่ 5: การส่งออกไฟล์ CSV ที่ทำความสะอาดแล้ว และการสรุปเลือกใช้เทคนิคการ Clean ข้อมูล",
    "task": "เขียนคำสั่งส่งออกตาราง orders_clean เป็นไฟล์ชื่อ nvc_bookstore_clean.csv โดยกำหนด index=False พร้อมอธิบายสรุปว่า: เหตุใดในคอลัมน์ shipping_fee_text ที่มีค่าว่าง เราจึงเลือกใช้เทคนิค .fillna('0 บาท') แทนการใช้คำสั่ง .dropna()",
    "functions": [
      "orders_clean.to_csv('nvc_bookstore_clean.csv', index=False)",
      "pd.read_csv('nvc_bookstore_clean.csv').head()"
    ]
  }
];

function W2TuesdayLabDemo({doneMap,onToggleDone}){
 const[activeEx,setActiveEx]=useState(1);
 const currentQ=w2TuesdayLabQuestions.find(q=>q.id===activeEx)??w2TuesdayLabQuestions[0];
 const doneKey=`w2tue-lab-${activeEx}`;
 const isDone=Boolean(doneMap?.[doneKey]);
 const completedCount=w2TuesdayLabQuestions.filter(q=>doneMap?.[`w2tue-lab-${q.id}`]).length;
 return <section className="demo fn-explorer">
  <div className="exercise-header-bar">
   <p className="demo-caption">แบบฝึกหัดปฏิบัติการท้ายคาบเรียนบนชุดข้อมูลใหม่ <code>nvc_bookstore_dirty.xlsx</code> (เวลา 30 นาที · 10 คะแนนดิบ → 2.5 คะแนนเก็บ) · ทำใน Google Colab และบันทึกคำตอบลงในใบงาน Google Docs (.docx)</p>
   <span className="progress-pill">ความคืบหน้า: {completedCount}/{w2TuesdayLabQuestions.length} ข้อ</span>
  </div>
  <div className="interactive-question-cards five-cols">
   {w2TuesdayLabQuestions.map(q=>{
    const checked=Boolean(doneMap?.[`w2tue-lab-${q.id}`]);
    return <button key={q.id} type="button" className={`q-card ${activeEx===q.id?'selected':''} ${checked?'is-done':''}`} onClick={()=>setActiveEx(q.id)} aria-pressed={activeEx===q.id}>
     <div className="q-card-top"><span className="q-badge">{q.score}</span>{checked?<CheckCircle2 size={18} className="done-icon"/>:<Circle size={18} className="todo-icon"/>}</div>
     <strong>ข้อที่ {q.id}</strong>
    </button>;
   })}
  </div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head">
    <h3>{currentQ.title}</h3>
    <div className="fn-detail-actions">
     {onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(doneKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}
    </div>
   </div>
   <p className="concept-body">{currentQ.task}</p><p className="fine-print">แบบฝึกหัดนี้ใช้ชุดข้อมูลใหม่ ร้านหนังสือและเครื่องเขียน NVC Bookstore (nvc_bookstore_dirty.xlsx · 25 แถว) เพื่อให้ผู้เรียนฝึกประยุกต์ใช้เทคนิคการ Clean ข้อมูลทั้ง 7 รูปแบบด้วยตนเอง</p>
   <div className="fn-meta-grid">
    <div><h4>คำสั่ง/แนวทางที่ใช้</h4><code>{currentQ.functions.join('  |  ')}</code></div>
    <div><h4>การส่งงาน</h4><p>บันทึกคำสั่งและสรุปคำตอบตามใบงาน 5 ข้อใน Google Docs (.docx)</p></div>
   </div>
  </div>
  <div className="google-docs-callout">
   <div className="google-docs-callout-info">
    <FileText size={28}/>
    <div>
     <strong>ชุดแบบฝึกหัดปฏิบัติการท้ายคาบเรียน (Dataset ใหม่: ร้านหนังสือ NVC Bookstore)</strong>
     <p>1) ดาวน์โหลด Dataset ใหม่ <code>nvc_bookstore_dirty.xlsx</code> ไปเขียนโค้ดใน Google Colab  2) นำผลลัพธ์มาตอบในใบงาน Google Docs (5 ข้อ · 10 คะแนน)</p>
    </div>
   </div>
   <div className="google-docs-callout-actions">
    <a className="google-docs-callout-btn" href="ชุดเรียน/ชุดข้อมูล/nvc_bookstore_dirty.xlsx" download>
     <Download size={15}/> 1. ดาวน์โหลด Dataset แบบฝึกหัดใหม่ (nvc_bookstore_dirty.xlsx)
    </a>
    <a className="google-docs-callout-btn secondary" href="ชุดเรียน/เรียนย้อนหลัง_สัปดาห์02/ใบงานปฏิบัติการท้ายคาบ_สัปดาห์ที่02_อังคาร_GoogleDocs.docx" download>
     <FileText size={15}/> 2. ดาวน์โหลดใบงานแบบฝึกหัด 5 ข้อ (.docx)
    </a>
   </div>
  </div>
 </section>;
}

const w4ReportCatalog=[
 {step:1,group:'setup',period:'ขั้นตอนที่ 1 จาก 16 · การนำเข้าและกำหนดตัวหาร',token:'import pandas as pd',code:'import pandas as pd',purpose:'นำเข้าไลบรารี pandas ในชื่อย่อ pd สำหรับจัดการตารางข้อมูลและสร้างรายงานคุณภาพข้อมูล',result:'ระบบพร้อมใช้งานคำสั่งภายใต้ชื่อย่อ pd โดยไม่มีข้อความแจ้งข้อผิดพลาด',caution:'ต้องรันคำสั่งนี้ใหม่ทุกครั้งเมื่อเริ่มต้นสภาพแวดล้อมการทำงาน (Runtime) ใหม่ใน Google Colab'},
 {step:2,group:'setup',period:'ขั้นตอนที่ 2 จาก 16 · การนำเข้าและกำหนดตัวหาร',token:"pd.read_csv(..., dtype=...)",code:"df = pd.read_csv('student_register_dirty.csv', dtype={'phone': 'string'})\ndf.head()",purpose:'อ่านไฟล์เข้าสู่ตัวแปร df โดยให้คอลัมน์ phone เป็นข้อความ แล้วแสดงตัวอย่าง 5 แถวแรก',result:'แสดงรหัส S001–S005 หมายเลขโทรศัพท์ยังมีเลข 0 นำหน้า และพบค่าว่างใน gpa ของรหัส S004',caution:'ต้องใช้ไฟล์ข้อมูลต้นฉบับที่ยังไม่ผ่านการลบหรือแก้ไขข้อมูล เพื่อรายงานสภาพปัญหาที่แท้จริง'},
 {step:3,group:'setup',period:'ขั้นตอนที่ 3 จาก 16 · การนำเข้าและกำหนดตัวหาร',token:'row_count = len(df)',code:'row_count = len(df)\nrow_count',purpose:'คำนวณจำนวนแถวทั้งหมดของตารางต้นฉบับเก็บไว้ในตัวแปร row_count เพื่อใช้เป็นตัวหารมาตรฐานของรายงาน',result:'ได้ค่าตัวหารเท่ากับ 42 แถว (รวมแถวที่บันทึกซ้ำซ้อน 2 แถวในไฟล์ต้นฉบับ)',caution:'ต้องระบุในรายงานอย่างชัดเจนว่าตัวหาร 42 มาจากจำนวนแถวทั้งหมดในไฟล์ต้นฉบับ ไม่ใช่จำนวนผู้เรียนที่ไม่ซ้ำกัน'},
 {step:4,group:'report',period:'ขั้นตอนที่ 4 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:'missing = df.isna()',code:'missing = df.isna()\nmissing.head()',purpose:'สร้างตารางตรวจสอบตำแหน่งที่มีค่าว่าง (True = ว่าง, False = มีข้อมูล) เก็บในตัวแปร missing',result:'ปรากฏค่า True ที่คอลัมน์ gpa ในแถวดัชนีที่ 3 (รหัส S004) โดยตาราง missing มีครบ 42 แถว',caution:'ค่า True ในตารางนี้หมายถึงพบข้อมูลสูญหาย (Missing Value) ไม่ได้หมายถึงข้อมูลถูกต้อง'},
 {step:5,group:'report',period:'ขั้นตอนที่ 5 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:'missing_count = missing.sum()',code:'missing_count = missing.sum()\nmissing_count',purpose:'รวมจำนวนค่าว่าง (นับค่า True = 1) แยกตามรายคอลัมน์ เก็บไว้ในตัวแปร Series ชื่อ missing_count',result:'พบค่าว่างในคอลัมน์ age จำนวน 1 แถว, gpa จำนวน 2 แถว และ phone จำนวน 1 แถว (คอลัมน์อื่นเป็น 0)',caution:'ห้ามนำจำนวนค่าว่างแต่ละคอลัมน์มาบวกรวมกันเป็นจำนวนผู้เรียนทันที เพราะผู้เรียน 1 คนอาจมีค่าว่างหลายคอลัมน์'},
 {step:6,group:'report',period:'ขั้นตอนที่ 6 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:'missing_count / row_count * 100',code:'missing_percent = missing_count / row_count * 100\nmissing_percent',purpose:'คำนวณร้อยละของค่าว่างในแต่ละคอลัมน์เทียบกับตัวหาร (42 แถว) แล้วคูณด้วย 100',result:'คอลัมน์ age และ phone มีค่าว่างร้อยละ 2.380952 และคอลัมน์ gpa มีค่าว่างร้อยละ 4.761905',caution:'ระวังไม่คูณ 100 ซ้ำซ้อน และควรแสดงค่าจากผลการคำนวณจริงคู่กับตัวหารเสมอ'},
 {step:7,group:'report',period:'ขั้นตอนที่ 7 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:'pd.DataFrame({...})',code:"quality = pd.DataFrame({'missing_count': missing_count, 'missing_percent': missing_percent})\nquality",purpose:'รวม Series จำนวนค่าว่างและร้อยละของค่าว่างเข้าด้วยกันเป็นตารางรายงาน DataFrame ชื่อ quality',result:'ได้ตารางรายงานขนาด 7 แถว 2 คอลัมน์ โดยมีรายชื่อคอลัมน์ต้นทางเป็นดัชนีแถว (Index) ด้านซ้าย',caution:'รายชื่อคอลัมน์ต้นทางถูกเก็บอยู่ในดัชนี (Index) จึงต้องรักษาดัชนีไว้เมื่อส่งออกเป็นไฟล์ CSV'},
 {step:8,group:'report',period:'ขั้นตอนที่ 8 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:"to_csv(..., index_label='column')",code:"quality.to_csv('quality_report.csv', index_label='column', encoding='utf-8-sig')",purpose:'ส่งออกตารางรายงานเป็นไฟล์ CSV พร้อมกำหนดชื่อหัวคอลัมน์ของดัชนีว่า column',result:'สร้างไฟล์ quality_report.csv ที่มี 3 คอลัมน์ ได้แก่ column, missing_count และ missing_percent',caution:'ห้ามใช้ index=False ในขั้นตอนนี้ เพราะจะทำให้รายชื่อคอลัมน์ต้นทางในดัชนีหายไป'},
 {step:9,group:'report',period:'ขั้นตอนที่ 9 จาก 16 · การคำนวณค่าว่างและสร้างรายงาน',token:"pd.read_csv('quality_report.csv')",code:"quality_saved = pd.read_csv('quality_report.csv')\nquality_saved",purpose:'อ่านไฟล์รายงาน CSV ที่บันทึกไว้กลับมาตรวจสอบความครบถ้วนของแถวและหัวคอลัมน์',result:'แสดงตาราง 7 แถว 3 คอลัมน์ (column, missing_count, missing_percent) ครบถ้วนถูกต้อง',caution:'หากเกิดข้อผิดพลาด FileNotFoundError ต้องตรวจสอบว่าได้รันเซลล์บันทึกไฟล์ในขั้นตอนที่ 9 แล้ว'},
 {step:10,group:'dimension',period:"ขั้นตอนที่ 10 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:".value_counts()",code:"df['major'].value_counts()",purpose:"นับจำนวนแถวของแต่ละชื่อสาขาวิชา เพื่อหาชื่อที่เขียนไม่ตรงกับชื่อมาตรฐาน",result:"มีสาขาวิชามาตรฐาน 3 ชื่อ ได้แก่ เทคโนโลยีสารสนเทศ 15 แถว คอมพิวเตอร์ธุรกิจ 14 แถว และการตลาด 11 แถว แต่พบชื่อที่เขียนไม่ตรงมาตรฐานอีก 2 แบบ คือ IT และ เทคโนโลยี สารสนเทศ (มีช่องว่างกลางคำ) อย่างละ 1 แถว",caution:"คอมพิวเตอร์ถือว่า IT กับ เทคโนโลยีสารสนเทศ เป็นคนละค่า หากนำไปจัดกลุ่มจะได้จำนวนผู้เรียนของสาขาต่ำกว่าความเป็นจริง"},
 {step:11,group:'dimension',period:"ขั้นตอนที่ 11 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:".isin([...])",code:"major_ok = df['major'].isin(['เทคโนโลยีสารสนเทศ', 'คอมพิวเตอร์ธุรกิจ', 'การตลาด'])\nmajor_bad = ~major_ok\ndf.loc[major_bad, ['student_id', 'major']]",purpose:"สร้างรายชื่อสาขาวิชามาตรฐาน แล้วแสดงแถวที่ชื่อสาขาวิชาไม่อยู่ในรายชื่อนั้น",result:"พบ 2 แถว ได้แก่ รหัส S013 (IT) และรหัส S028 (เทคโนโลยี สารสนเทศ)",caution:"ต้องสะกดชื่อสาขาวิชามาตรฐานในรายการให้ตรงทุกตัวอักษร หากพิมพ์ผิด แถวที่ถูกต้องจะถูกนับเป็นปัญหาด้วย"},
 {step:12,group:'dimension',period:"ขั้นตอนที่ 12 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:".str.len()",code:"phone_bad = (df['phone'].str.len() != 10) & df['phone'].notna()\ndf.loc[phone_bad, ['student_id', 'phone']]",purpose:"นับจำนวนตัวอักษรของหมายเลขโทรศัพท์ แล้วแสดงแถวที่ไม่ครบ 10 หลัก โดยไม่นับค่าว่าง",result:"พบ 1 แถว คือรหัส S026 หมายเลขโทรศัพท์ 0812 มีเพียง 4 หลัก จึงไม่สามารถใช้ติดต่อได้",caution:"ขั้นตอนนี้ใช้ได้เพราะอ่าน phone เป็นข้อความตั้งแต่ขั้นตอนที่ 2 หากอ่านเป็นตัวเลข เลข 0 นำหน้าจะหายและการนับหลักจะผิด"},
 {step:13,group:'dimension',period:"ขั้นตอนที่ 13 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:"pd.to_datetime(..., format='%Y-%m-%d')",code:"updated = pd.to_datetime(df['updated_date'], format='%Y-%m-%d')\nold_record = updated < '2026-01-01'\ndf.loc[old_record, ['student_id', 'updated_date']]",purpose:"แปลงคอลัมน์วันที่ให้เป็นชนิดวันที่ แล้วแสดงแถวที่ปรับปรุงข้อมูลก่อนวันที่ 1 มกราคม 2026 ซึ่งเป็นเกณฑ์ความเป็นปัจจุบันของรายงานนี้",result:"พบ 2 แถว ได้แก่ รหัส S031 (2020-06-05) และรหัส S034 (2020-06-02) ซึ่งไม่ได้ปรับปรุงมานานประมาณ 6 ปี ขณะที่แถวอื่นปรับปรุงในเดือนมิถุนายน 2026",caution:"เกณฑ์ความเป็นปัจจุบันต้องกำหนดและเขียนไว้ในรายงานเสมอ ข้อมูลเดียวกันอาจผ่านหรือไม่ผ่าน ขึ้นอยู่กับเกณฑ์ที่หน่วยงานกำหนด"},
 {step:14,group:'dimension',period:"ขั้นตอนที่ 14 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:"df.isna()",code:"missing_rows = df.isna().any(axis=1)\nmissing_rows.sum()",purpose:"ตรวจทีละแถวว่ามีค่าว่างอย่างน้อย 1 ช่องหรือไม่ แล้วนับจำนวนแถวที่ข้อมูลไม่สมบูรณ์",result:"ได้ 4 แถว คือมีผู้เรียน 4 แถวที่ข้อมูลไม่ครบอย่างน้อย 1 ช่อง (รหัส S004, S011, S016 และ S023)",caution:"ขั้นตอนที่ 5 นับค่าว่างแยกตามคอลัมน์ ส่วนขั้นตอนนี้นับเป็นแถว หากแถวเดียวมีค่าว่าง 2 ช่อง จะนับเป็น 1 แถว"},
 {step:15,group:'dimension',period:"ขั้นตอนที่ 15 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:"'dimension': [...]",code:"dimension_report = pd.DataFrame({\n    'dimension': ['ความสมบูรณ์', 'ความสม่ำเสมอ', 'ความถูกต้อง', 'ความเป็นปัจจุบัน'],\n    'issue': ['แถวที่มีค่าว่างอย่างน้อย 1 ช่อง', 'ชื่อสาขาวิชาไม่ตรงมาตรฐาน', 'หมายเลขโทรศัพท์ไม่ครบ 10 หลัก', 'ปรับปรุงข้อมูลก่อนปี 2026'],\n    'count': [missing_rows.sum(), major_bad.sum(), phone_bad.sum(), old_record.sum()],\n    'denominator': row_count\n})\ndimension_report",purpose:"รวมผลการตรวจทั้ง 4 มิติไว้ในตารางเดียว โดยระบุมิติ ปัญหา จำนวน และตัวหาร",result:"ได้ตาราง 4 แถว 4 คอลัมน์ จำนวนที่พบคือ 4, 2, 1 และ 2 แถว ตามลำดับ โดยมีตัวหาร 42 ทุกแถว",caution:"ลำดับรายการในทุกคอลัมน์ต้องตรงกัน และแต่ละรายการต้องมีจำนวนข้อมูลเท่ากัน มิฉะนั้นจะเกิดข้อผิดพลาด ValueError"},
 {step:16,group:'dimension',period:"ขั้นตอนที่ 16 จาก 16 · การตรวจมิติคุณภาพอื่นและสรุปรายงาน",token:".round(2)",code:"dimension_report['percent'] = (dimension_report['count'] / dimension_report['denominator'] * 100).round(2)\ndimension_report.to_csv('quality_dimensions.csv', index=False, encoding='utf-8-sig')\ndimension_report",purpose:"เพิ่มคอลัมน์ร้อยละโดยปัดเป็นทศนิยม 2 ตำแหน่ง แล้วบันทึกรายงานเป็นไฟล์ CSV",result:"ได้ร้อยละ 9.52, 4.76, 2.38 และ 4.76 ตามลำดับ และได้ไฟล์ quality_dimensions.csv ในแถบ Files ข้อมูลไม่สมบูรณ์เป็นปัญหาที่พบมากที่สุด",caution:"ใช้ index=False ในขั้นตอนนี้ เพราะตารางมีคอลัมน์ dimension เก็บชื่อรายการแล้ว ต่างจากขั้นตอนที่ 8 ที่ชื่อคอลัมน์อยู่ในดัชนี"},
];
function W4ReportExplorerDemo({onJumpStep}){
 const[group,setGroup]=useState('all');const[selectedStep,setSelectedStep]=useState(1);
 const groups=[['all','ทั้งหมดในคาบเรียน (16 ขั้นตอน)'],['setup','1. นำเข้าข้อมูลและกำหนดตัวหาร (1–3)'],['report','2. คำนวณค่าว่างและสร้างรายงาน CSV (4–9)'],['dimension','3. ตรวจมิติคุณภาพอื่นและสรุปรายงาน (10–16)']];
 const visible=group==='all'?w4ReportCatalog:w4ReportCatalog.filter(f=>f.group===group);
 const active=visible.find(f=>f.step===selectedStep)??visible[0];
 return <section className="demo fn-explorer">
  <p className="demo-caption">สรุปคำสั่งทั้ง 16 ขั้นตอนสำหรับการจัดทำรายงานคุณภาพข้อมูลบนชุดข้อมูล <code>student_register_dirty.csv</code> · คลิกเลือกแต่ละขั้นตอนเพื่อดูคำอธิบายหรือเข้าสู่หน้าฝึกปฏิบัติ</p>
  <div className="choice-row">{groups.map(([id,label])=><button key={id} type="button" className={group===id?'selected':''} onClick={()=>{setGroup(id);const first=(id==='all'?w4ReportCatalog:w4ReportCatalog.filter(f=>f.group===id))[0];if(first)setSelectedStep(first.step)}} aria-pressed={group===id}>{label}</button>)}</div>
  <div className="fn-grid" role="list">{visible.map(item=><button key={item.step} type="button" className={active.step===item.step?'selected':''} onClick={()=>setSelectedStep(item.step)} aria-pressed={active.step===item.step}><span>ขั้นตอนที่ {item.step}</span><code>{item.token}</code></button>)}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>ขั้นตอนที่ {active.step}: <code>{active.token}</code></h3><div className="fn-detail-actions"><span>{active.period}</span>{onJumpStep&&<button type="button" className="jump-step-btn" onClick={()=>onJumpStep(active.step)}>ไปที่หน้าฝึกปฏิบัติขั้นตอนที่ {active.step} <ArrowRight size={15}/></button>}</div></div>
   <Code code={active.code}/>
   <div className="fn-meta-grid">
    <div><h4>หน้าที่ของคำสั่ง</h4><p>{active.purpose}</p></div>
    <div><h4>ผลลัพธ์จากการรันคำสั่ง</h4><p>{active.result}</p></div>
    <div className="fn-caution"><h4>ข้อควรระวังในการเขียนคำสั่ง</h4><p>{active.caution}</p></div>
   </div>
  </div>
  <div className="etl-impact-grid">
   <div><span>กรณีดัชนี (Index) เก็บชื่อคอลัมน์ต้นทาง (ตาราง quality)</span><strong>ส่งออกด้วย <code>index_label='column'</code></strong><small>รักษาชื่อคอลัมน์ student_id, age, gpa, phone ไว้เป็นคอลัมน์แรกของไฟล์ quality_report.csv</small></div>
   <div><span>กรณีมีคอลัมน์เก็บชื่อรายการอยู่แล้ว (ตาราง missing_report)</span><strong>ส่งออกด้วย <code>index=False</code></strong><small>ป้องกันไม่ให้โปรแกรมบันทึกตัวเลขลำดับแถว 0, 1, 2... เพิ่มเป็นคอลัมน์เกินมาในไฟล์ CSV</small></div>
  </div>
 </section>;
}
const w4ClosingQuestions=[
 {id:1,score:'2 คะแนน',title:'ข้อที่ 1: ระบุจำนวนแถวในชุดข้อมูลและตัวหารที่ใช้คำนวณร้อยละ',task:'ให้ผู้เรียนเขียนคำสั่งตรวจสอบจำนวนแถวทั้งหมดของตาราง df และระบุค่าตัวหารที่ใช้คำนวณร้อยละ พร้อมอธิบายเหตุผลว่าเหตุใดจึงไม่เรียกตัวหารนี้ว่าจำนวนผู้เรียนที่ไม่ซ้ำกัน',functions:['row_count = len(df)','row_count']},
 {id:2,score:'2 คะแนน',title:'ข้อที่ 2: คำนวณจำนวนและร้อยละของค่าว่างในคอลัมน์ age, gpa และ phone',task:'ให้ผู้เรียนเขียนคำสั่งคำนวณจำนวนค่าว่างและร้อยละของค่าว่างเทียบกับตัวหาร (42 แถว) จากนั้นบันทึกจำนวนค่าว่าง ร้อยละ และวิธีคำนวณของคอลัมน์ age, gpa และ phone ลงในใบงาน',functions:['missing_count = df.isna().sum()','missing_percent = missing_count / row_count * 100']},
 {id:3,score:'2 คะแนน',title:'ข้อที่ 3: ออกแบบและสร้างตารางรายงาน missing_report ด้วย pd.DataFrame()',task:'ให้ผู้เรียนสร้างตาราง DataFrame ชื่อ missing_report ให้มี 4 คอลัมน์ ได้แก่ issue (ชื่อคอลัมน์ต้นทาง), count (จำนวนค่าว่าง), denominator (ตัวหาร) และ percent (ร้อยละของค่าว่าง) แล้วนำผลลัพธ์ไปบันทึกในใบงาน',functions:['missing_count.index = รายชื่อคอลัมน์ต้นทาง (ดัชนี)','missing_count.values = จำนวนค่าว่างของแต่ละคอลัมน์','denominator ใช้ row_count ค่าเดียวทุกแถว',"pd.DataFrame({'issue': ..., 'count': ..., 'denominator': ..., 'percent': ...})"]},
 {id:4,score:'2 คะแนน',title:'ข้อที่ 4: บันทึกรายงานเป็นไฟล์ quality_report_practice.csv และอ่านกลับมาตรวจสอบ',task:'ให้ผู้เรียนบันทึกตาราง missing_report เป็นไฟล์ CSV ชื่อ quality_report_practice.csv โดยไม่เพิ่มคอลัมน์เลขลำดับแถว (index=False) จากนั้นเขียนคำสั่งอ่านไฟล์กลับมาตรวจสอบหัวคอลัมน์และค่าภายในตาราง',functions:["missing_report.to_csv('quality_report_practice.csv', index=False, encoding='utf-8-sig')","pd.read_csv('quality_report_practice.csv')"]},
 {id:5,score:'2 คะแนน',title:'ข้อที่ 5: เขียนข้อสรุปผลการตรวจสอบและข้อเสนอแนะก่อนทำความสะอาดข้อมูล',task:'ให้ผู้เรียนเขียนสรุปผลการตรวจสอบคุณภาพข้อมูลจากตารางรายงานและเสนอแนะแนวทางจัดการข้อมูลก่อนนำไปทำความสะอาด (ความยาว 2–3 ประโยค) ลงในเอกสารใบงาน',functions:['อ้างอิงจำนวนและร้อยละจากตารางรายงาน','เสนอให้ตรวจสอบหลักฐานต้นทางก่อนลบหรือแก้ไขข้อมูล']}
];
function W4ClosingLabDemo({doneMap,onToggleDone}){
 const[activeQ,setActiveQ]=useState(1);
 const q=w4ClosingQuestions.find(x=>x.id===activeQ)??w4ClosingQuestions[0];
 const doneKey=`w4lab-${q.id}`;
 const isDone=Boolean(doneMap?.[doneKey]);
 const completedCount=w4ClosingQuestions.filter(x=>doneMap?.[`w4lab-${x.id}`]).length;
 return <section className="demo fn-explorer">
  <div className="exercise-header-bar"><p className="demo-caption">เวลาทำแบบฝึกหัด 30 นาที · คะแนนเต็ม 10 คะแนน (5 ข้อ ข้อละ 2 คะแนน) · เขียนคำสั่งใน Google Colab และบันทึกคำตอบลงในเอกสารใบงาน (.docx)</p><span className="progress-pill">ความคืบหน้า: {completedCount}/5 ข้อ</span></div>
  <div className="interactive-question-cards five-cols">{w4ClosingQuestions.map(x=>{const k=`w4lab-${x.id}`;const checked=Boolean(doneMap?.[k]);return <button key={x.id} type="button" className={`q-card ${activeQ===x.id?'selected':''} ${checked?'is-done':''}`} onClick={()=>setActiveQ(x.id)} aria-pressed={activeQ===x.id}><div className="q-card-top"><span className="q-badge">ข้อที่ {x.id} ({x.score})</span>{checked?<CheckCircle2 size={18} className="done-icon"/>:<Circle size={18} className="todo-icon"/>}</div><strong>{x.title.replace(/^ข้อที่ \d+: /,'')}</strong></button>})}</div>
  <div className="fn-detail" aria-live="polite">
   <div className="fn-detail-head"><h3>{q.title}</h3><div className="fn-detail-actions"><span>คะแนน {q.score}</span>{onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(doneKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}</div></div>
   <p className="concept-body">{q.task}</p>
   <div className="fn-meta-grid">
    <div><h4>คำสั่ง/แนวทางที่ใช้</h4><code>{q.functions.join('  |  ')}</code></div>
    <div><h4>ชุดข้อมูลและไฟล์ที่ต้องส่ง</h4><p>ใช้ไฟล์ <code>student_register_dirty.csv</code> · ส่งใบงาน (.docx), ไฟล์ Notebook และไฟล์ <code>quality_report_practice.csv</code></p></div>
   </div>
  </div>
  <div className="google-docs-callout">
   <div className="google-docs-callout-info">
    <FileText size={26}/>
    <div>
     <strong>เอกสารใบงานแบบฝึกหัดท้ายคาบรายงานคุณภาพข้อมูล (Google Docs / Word .docx)</strong>
     <p>1) ดาวน์โหลดชุดข้อมูล <code>student_register_dirty.csv</code> ไปรันใน Google Colab  2) บันทึกคำตอบและตารางผลลัพธ์ลงในใบงาน (.docx)</p>
    </div>
   </div>
   <div className="google-docs-callout-actions">
    <a className="google-docs-callout-btn" href="ชุดเรียน/ชุดข้อมูล/student_register_dirty.csv" download>
     <Download size={15}/> 1. ดาวน์โหลดชุดข้อมูล (student_register_dirty.csv)
    </a>
    <a className="google-docs-callout-btn secondary" href="ชุดเรียน/เรียนย้อนหลัง_สัปดาห์04/ใบงานแบบฝึกหัดท้ายคาบ_สัปดาห์04_จันทร์.docx" download>
     <FileText size={15}/> 2. ดาวน์โหลดใบงานแบบฝึกหัด 5 ข้อ (.docx)
    </a>
   </div>
  </div>
 </section>;
}

// Light Python colouring so learners can tell names, text values, numbers and functions apart on the projector.
const pyKeywords=new Set(['import','as','from','def','return','if','elif','else','for','while','in','is','and','or','not','True','False','None','lambda','with','try','except']);
const pyToken=/(#[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(?=\s*\()|([A-Za-z_][A-Za-z0-9_]*)/g;
function highlightPython(text,keyBase=0){
 const out=[];let last=0;let m;pyToken.lastIndex=0;
 while((m=pyToken.exec(text))){
  if(m.index>last)out.push(text.slice(last,m.index));
  const k=keyBase+out.length;
  if(m[1])out.push(<span key={k} className="tok-com">{m[1]}</span>);
  else if(m[2])out.push(<span key={k} className="tok-str">{m[2]}</span>);
  else if(m[3])out.push(<span key={k} className="tok-num">{m[3]}</span>);
  else if(m[4])out.push(<span key={k} className={pyKeywords.has(m[4])?'tok-kw':'tok-fn'}>{m[4]}</span>);
  else out.push(pyKeywords.has(m[5])?<span key={k} className="tok-kw">{m[5]}</span>:m[5]);
  last=pyToken.lastIndex;
 }
 if(last<text.length)out.push(text.slice(last));
 return out;
}
function CodeText({code,mark}){
 const at=mark?code.indexOf(mark):-1;
 if(at<0)return highlightPython(code);
 return [...highlightPython(code.slice(0,at),0),<mark key="mark" className="code-mark">{highlightPython(mark,5000)}</mark>,...highlightPython(code.slice(at+mark.length),10000)];
}
// Shows "Shift + Enter" style instructions as keyboard keys.
function withKeys(text){
 if(!text)return text;
 const parts=text.split(/(Shift \+ Enter)/);
 return parts.map((p,i)=>p==='Shift + Enter'?<span key={i} className="key-combo"><kbd>Shift</kbd>+<kbd>Enter</kbd></span>:p);
}
function Code({code,mark}){return <div className="code-block" style={{userSelect:'none'}}><div className="code-toolbar"><span><Code2 size={15}/> คำสั่งภาษา Python (Google Colab)</span><span>พิมพ์คำสั่งด้วยตนเอง (ปิดการคัดลอกอัตโนมัติ)</span></div><pre style={{userSelect:'none'}}><code><CodeText code={code} mark={mark}/></code></pre></div>}
function LessonOutput({output}){
 if(!output)return null;
 return <section className="lesson-output" aria-label={output.title??'ผลลัพธ์อ้างอิง'}>
  {output.kind==='image'?<><p className="output-caption">{output.title}</p><img className="lesson-chart" src={output.url} alt={output.title} loading="lazy"/></>:output.kind==='figure'?<><p className="output-caption">{output.title}</p><iframe className="lesson-figure" title={output.title} src={output.url} loading="lazy"/><a href={output.url} target="_blank" rel="noreferrer">เปิดตัวอย่างกราฟในหน้าต่างแยก</a></>:output.kind==='table'?<div className="table-scroll" tabIndex={0}><table><caption>{output.title??'ตัวอย่างผลลัพธ์จาก students.csv'}</caption><thead><tr>{output.columns.map((c,i)=><th key={i} scope="col">{c}</th>)}</tr></thead><tbody>{output.rows.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{value}</td>)}</tr>)}</tbody></table></div>:<><p className="output-caption">{output.title??'ตัวอย่างผลลัพธ์จาก students.csv'}</p><pre tabIndex={0}>{output.text}</pre></>}
  {output.note&&<p className="fine-print">{output.note}</p>}
 </section>;
}
function LessonDownloads({files}){
 if(!files?.length)return null;
 return <div className="lesson-downloads">{files.map(file=><a className="resource-file" key={file.url} href={file.url} download><Download size={18}/><span>{file.label}</span></a>)}</div>;
}
function InteractiveContentSlide({slide,doneMap,onToggleDone}){
 const isExercise=slide.id==='w1-exercise-1-0';
 const[activeEx,setActiveEx]=useState(1);
 const[activeCard,setActiveCard]=useState(0);
 if(isExercise&&slide.items?.length>1){
  const intro=slide.items[0];
  const questions=slide.items.slice(1);
  const currentText=questions[activeEx-1]??questions[0];
  const doneKey=`w1ex-${activeEx}`;
  const isDone=Boolean(doneMap?.[doneKey]);
  const completedCount=questions.filter((_,idx)=>doneMap?.[`w1ex-${idx+1}`]).length;
  return <>
   <h1>{slide.title}</h1>
   <div className="exercise-header-bar"><p className="demo-caption">{intro}</p><span className="progress-pill">ความคืบหน้า: {completedCount}/{questions.length} ข้อ</span></div>
   <div className="interactive-question-cards five-cols">
    {questions.map((qText,idx)=>{
     const qNum=idx+1;
     const checked=Boolean(doneMap?.[`w1ex-${qNum}`]);
     return <button key={qNum} type="button" className={`q-card ${activeEx===qNum?'selected':''} ${checked?'is-done':''}`} onClick={()=>setActiveEx(qNum)} aria-pressed={activeEx===qNum}>
      <div className="q-card-top"><span className="q-badge">ข้อที่ {qNum} (2 คะแนน)</span>{checked?<CheckCircle2 size={18} className="done-icon"/>:<Circle size={18} className="todo-icon"/>}</div>
      <strong>ข้อที่ {qNum}</strong>
     </button>;
    })}
   </div>
   <div className="fn-detail" aria-live="polite">
    <div className="fn-detail-head"><h3>โจทย์ข้อที่ {activeEx}</h3><div className="fn-detail-actions">{onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(doneKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}</div></div>
    <p className="concept-body">{currentText}</p>
   </div>
   <LessonDownloads files={slide.downloads}/>
  </>;
 }
 const items=(slide.items??[]).map(item=>{
  const colonIdx=item.indexOf(':');
  const hasHeading=colonIdx>0&&colonIdx<56;
  let heading=hasHeading?item.slice(0,colonIdx):null;
  const body=hasHeading?item.slice(colonIdx+1).trim():item;
  // "(20 นาที)" or "(ประมาณ 55 นาที)" at the end of a heading becomes a time chip.
  const time=heading?.match(/\s*\(((?:ประมาณ\s*)?\d+\s*นาที)\)\s*$/);
  if(time)heading=heading.slice(0,time.index);
  return {heading,body,time:time?.[1]};
 });
 // Number markers only when the headings do not already carry their own order (ขั้นที่ 1, ช่วงที่ 2 ...).
 const ordered=!items.some(x=>/^(ขั้นที่|ช่วงที่|หลักการที่|งานที่|ข้อที่|ส่วนที่)\s*\d/.test(x.heading??''));
 const hasLead=items.length>=3&&items.length%2===1;
 const opener=slide.title?.match(/^ส่วนที่\s*(\d+)\s*:\s*(.+?)(?:\s*\((ขั้นตอนที่[^)]*)\))?$/);
 const header=opener?<header className="section-opener">
   <span className="title-tile is-large" aria-hidden="true"><small>ส่วนที่</small><b>{opener[1]}</b></span>
   <div><h1><span className="sr-only">ส่วนที่ {opener[1]}: </span>{opener[2]}</h1>{opener[3]&&<p className="section-opener-steps">{opener[3]}</p>}</div>
  </header>:null;
 if(slide.visual)return <VisualSlide slide={slide} header={header} slots={{motion:slide.motion?<TableMotion config={slide.motion} revealed/>:null,tables:<DataPreview tables={slide.preview}/>}}/>;
 return <>
  {opener?<header className="section-opener">
   <span className="title-tile is-large" aria-hidden="true"><small>ส่วนที่</small><b>{opener[1]}</b></span>
   <div><h1><span className="sr-only">ส่วนที่ {opener[1]}: </span>{opener[2]}</h1>{opener[3]&&<p className="section-opener-steps">{opener[3]}</p>}</div>
  </header>:<h1>{slide.title}</h1>}
  <DataPreview tables={slide.preview}/>
  <ol className={'topic-board'+(hasLead?' has-lead':'')+(ordered?' is-ordered':'')}>
   {items.map(({heading,body,time},i)=>(
    <li key={i} className={'topic-item'+(activeCard===i?' is-focused':'')+(hasLead&&i===0?' is-lead':'')}>
     <div className="topic-item-inner" onClick={()=>setActiveCard(i)} role="button" tabIndex={0} aria-pressed={activeCard===i} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();setActiveCard(i)}}}>
      <span className="topic-marker" aria-hidden="true">{ordered?i+1:''}</span>
      <div className="topic-text">
       {heading&&<strong className="topic-heading">{heading}{time&&<span className="topic-time">{time}</span>}</strong>}
       <p>{body}</p>
      </div>
     </div>
    </li>
   ))}
  </ol>
  <LessonDownloads files={slide.downloads}/>
  <LessonOutput output={slide.output}/>
  {slide.animation&&<StepMotion config={slide.animation}/>}
  {slide.motion&&<TableMotion config={slide.motion} revealed/>}
 </>;
}
function InteractiveStepStudio({slide,pairSlide,onSwitchTab,doneMap,onToggleDone,projecting}){
 const isCheckView=slide.type==='guided-check';
 const writeSlide=isCheckView?(pairSlide??slide):slide;
 const checkSlide=isCheckView?slide:pairSlide;
 const[activePart,setActivePart]=useState(0);
 const[partsOpen,setPartsOpen]=useState(!projecting);
 const stepKey=`step-${writeSlide.id}`;
 const isDone=Boolean(doneMap?.[stepKey]);
 useEffect(()=>setActivePart(0),[writeSlide.id]);
 useEffect(()=>setPartsOpen(!projecting),[projecting,writeSlide.id]);
 // Steps with a "think" prompt hide the command until the instructor reveals it, so learners plan first.
 const revealed=true;
 
 const markedPart=partsOpen?writeSlide.parts?.[activePart]?.token:null;
 const stepTitle=writeSlide.title?.match(/^ขั้นตอนที่\s*(\d+(?:–\d+)?)\s*:\s*(.+)$/);
 return <>
  {stepTitle?<h1 className="step-title"><span className="title-tile" aria-hidden="true"><small>ขั้นตอนที่</small><b>{stepTitle[1]}</b></span><span><span className="sr-only">ขั้นตอนที่ {stepTitle[1]}: </span>{stepTitle[2]}</span></h1>:<h1>{projecting?writeSlide.title.replace(/เทคนิคที่ \d+: /, ''):writeSlide.title}</h1>}
  <div className="step-studio">
   <div className="step-studio-top">
    <div className="step-badge-row">
     {!stepTitle&&<span className="step-pill">ขั้นตอนที่ <b>{slide.step}</b></span>}
     {checkSlide&&<div className="studio-view-tabs" role="tablist" aria-label="สลับมุมมองคำสั่งและผลลัพธ์">
      <button type="button" role="tab" aria-selected={!isCheckView} className={!isCheckView?'active':''} onClick={()=>onSwitchTab('write')}><Code2 size={16}/> 1. คำสั่งและคำอธิบาย</button>
      <button type="button" role="tab" aria-selected={isCheckView} className={isCheckView?'active':''} onClick={()=>onSwitchTab('check')}><Eye size={16}/> 2. ผลลัพธ์จากการรันคำสั่ง</button>
     </div>}
     {onToggleDone&&<button type="button" className={'check-done-btn '+(isDone?'is-done':'')} onClick={()=>onToggleDone(stepKey)}>{isDone?<CheckCircle2 size={16}/>:<Circle size={16}/>}{isDone?'สถานะ: ดำเนินการเสร็จแล้ว':'บันทึกว่าดำเนินการเสร็จแล้ว'}</button>}
    </div>
   </div>

   {!isCheckView?(
    <div className="studio-workspace">
     <div className="studio-main-col">
      {writeSlide.decisionRule&&<aside className="decision-rule"><strong>เงื่อนไขก่อนใช้คำสั่ง</strong><p>{writeSlide.decisionRule}</p></aside>}
      {writeSlide.motion&&<TableMotion config={writeSlide.motion} revealed={revealed}/>}
      {revealed&&<>
      <Code code={writeSlide.code} mark={markedPart}/>
      <div className="studio-instruction-banner">
       <div><Keyboard size={18} aria-hidden="true"/><span><strong>การปฏิบัติ:</strong> {writeSlide.instruction}</span></div>
       <span className="run-badge">{withKeys(writeSlide.run)}</span>
      </div>
      {writeSlide.parts?.length>0&&(
       <details className="interactive-parts-box" open={partsOpen} onToggle={e=>setPartsOpen(e.currentTarget.open)}>
        <summary>คำอธิบายส่วนประกอบของคำสั่ง <span>{writeSlide.parts.length} ส่วน · คลิกเลือกเพื่อเน้นในคำสั่งด้านบน</span></summary>
        <div className="token-pill-row" role="tablist" aria-label="ส่วนประกอบของคำสั่ง">
         {writeSlide.parts.map((part,i)=>(
          <button key={part.token} type="button" role="tab" aria-selected={activePart===i} className={'token-pill '+(activePart===i?'selected':'')} onClick={()=>setActivePart(i)}>
           <span className="token-idx">{i+1}</span>
           <code>{part.token}</code>
          </button>
         ))}
        </div>
        {writeSlide.parts[activePart]&&(
         <div className="parts-meaning-card" aria-live="polite">
          <code>{writeSlide.parts[activePart].token}</code>
          <p>{writeSlide.parts[activePart].meaning}</p>
         </div>
        )}
       </details>
      )}
      </>}
     </div>
     <div className="studio-side-col">
      {revealed?<details className="studio-card meaning-card" open={projecting?undefined:true}>
       <summary><Lightbulb size={18} aria-hidden="true"/> ความหมายของคำสั่ง</summary>
       <p>{writeSlide.meaning}</p>
      </details>:<div className="studio-card think-side"><p>ให้ผู้เรียนเขียนแผนเป็นข้อความหรือลองพิมพ์คำสั่งเองใน Colab ก่อน จากนั้นผู้สอนจึงกดปุ่ม แสดงคำสั่ง เพื่อเปรียบเทียบ</p></div>}
      {checkSlide&&(
       <div className="studio-next-prompt">
        <p>เมื่อพิมพ์คำสั่งและกด {withKeys('Shift + Enter')} ใน Google Colab แล้ว คลิกปุ่มด้านล่างเพื่อตรวจสอบผลลัพธ์</p>
        <button type="button" className="primary-switch-btn" onClick={()=>onSwitchTab('check')}>
         <Eye size={18}/> ดูผลลัพธ์จากการรันคำสั่งขั้นตอนที่ {slide.step} <ArrowRight size={16}/>
        </button>
       </div>
      )}
     </div>
    </div>
   ):(
    <div className="studio-workspace is-check">
     <div className="studio-main-col">
      {slide.code&&<div className="checked-command-bar"><span>คำสั่งที่ใช้</span><code><CodeText code={slide.code}/></code></div>}
      <LessonOutput output={slide.output}/>
      <LessonDownloads files={slide.downloads}/>
     </div>
     <div className="studio-side-col">
      <section className="studio-card result-card">
       <h2><CheckCircle2 size={18} aria-hidden="true"/> คำอธิบายผลลัพธ์</h2>
       <p>{slide.interpretation??slide.expected}</p>
      </section>
      <section className="studio-card caution-card">
       <h2><TriangleAlert size={18} aria-hidden="true"/> ข้อควรระวังในการเขียนคำสั่ง</h2>
       <p>{slide.mistake}</p>
      </section>
      <section className="studio-card checkpoint-card">
       <h2><CircleHelp size={18} aria-hidden="true"/> ประเด็นตรวจสอบความเข้าใจ</h2>
       <p>{slide.checkpoint??'เปรียบเทียบผลลัพธ์ในไฟล์ Notebook กับตัวอย่างด้านซ้ายมือ หากผลลัพธ์ยังไม่ตรงกัน ให้กลับไปตรวจสอบการสะกดคำสั่งอีกครั้ง'}</p>
      </section>
      <button type="button" className="secondary-switch-btn" onClick={()=>onSwitchTab('write')}>
       <ChevronLeft size={16}/> กลับไปดูคำสั่งและคำอธิบายของขั้นตอนที่ {slide.step}
      </button>
     </div>
    </div>
   )}
  </div>
 </>;
}
function PracticeLab({slide}){
 const[active,setActive]=useState(0);
 const q=slide.questions[active]??slide.questions[0];
 return <><h1>{slide.title}</h1><p className="demo-caption">{slide.intro}</p><LessonDownloads files={slide.downloads}/><div className="choice-row" aria-label="เลือกข้อแบบฝึกหัด">{slide.questions.map((item,i)=><button key={item.title} aria-pressed={active===i} className={active===i?'selected':''} onClick={()=>setActive(i)}>ข้อที่ {i+1}</button>)}</div><section className="fn-detail"><h2>ข้อที่ {active+1}: {q.title}</h2><p className="concept-body">{q.task}</p><p>บันทึกคำสั่ง ผลลัพธ์ และคำอธิบายใน Notebook หรือใบงาน โดยใช้ผลจากการรันจริง</p></section><details className="lab-rules"><summary>เงื่อนไขของชุดข้อมูล</summary><ol>{slide.rules.map(rule=><li key={rule}>{rule}</li>)}</ol></details></>;
}
function Slide({slide,pairSlide,onSwitchTab,onJumpStep,doneMap,onToggleDone,projecting}){
 switch(slide.type){
 case 'practice-lab':return <PracticeLab slide={slide}/>;
 case 'knowledge-check':return <><h1>{slide.title}</h1><p>ตอบคำถามและอธิบายเหตุผลด้วยตนเอง แล้วร่วมกันอภิปรายในชั้นเรียน</p><div className="knowledge-checks">{slide.questions.map((q,i)=><section key={q.question}><h2>{i+1}. {q.question}</h2></section>)}</div></>;
 case 'cover':return <div className="cover-slide"><BookOpen size={42} strokeWidth={1.4}/><h1>{slide.title}</h1><p className="cover-subtitle">{slide.subtitle}</p><p>{slide.body}</p></div>;
 case 'content':case 'summary':return <InteractiveContentSlide slide={slide} doneMap={doneMap} onToggleDone={onToggleDone}/>;
 case 'concept':return <><h1>{slide.title}</h1><p className="concept-body">{slide.body}</p><div className="think-prompt"><h2>คำถามชวนคิดก่อนลงมือปฏิบัติ</h2><p>{slide.question}</p></div></>;
 case 'command':return <><h1>{slide.title}</h1><Code code={slide.command}/><div className="syntax-parts">{slide.parts.map(p=><div key={p.token}><code>{p.token}</code><p>{p.meaning}</p></div>)}</div><div className="think-prompt"><h2>ข้อควรระวังก่อนรันคำสั่ง</h2><p>{slide.caution}</p></div></>;
 case 'guided':case 'guided-check':return <InteractiveStepStudio projecting={projecting} slide={slide} pairSlide={pairSlide} onSwitchTab={onSwitchTab} doneMap={doneMap} onToggleDone={onToggleDone}/>;
 case 'code':return <><h1>{slide.title}</h1><p>อัปโหลดไฟล์ {slide.files.join(', ')||'ข้อมูลของกลุ่ม'} เข้าสู่โปรแกรม Google Colab แล้วรันคำสั่งตามลำดับ</p><Code code={slide.code}/><p className="fine-print">ตัวอย่างนี้ใช้สำหรับฝึกปฏิบัติ ผู้เรียนสามารถปรับเงื่อนไขให้สอดคล้องกับข้อมูลของตนเองได้</p></>;
 case 'lab':return <><h1>{slide.title}</h1><p className="lab-task">{slide.task}</p><h2>ผลงานที่ต้องส่ง</h2><p>{slide.deliverable}</p><div className="table-scroll"><table><thead><tr><th>เกณฑ์การประเมิน</th><th>คะแนน</th></tr></thead><tbody>{slide.rubric.map(([label,score])=><tr key={label}><td>{label}</td><td>{score}</td></tr>)}</tbody></table></div></>;
 case 'pipeline':return <><h1>{slide.title}</h1><Pipeline/></>;
 case 'function-explorer':return <><h1>{slide.title}</h1><FunctionExplorerDemo onJumpStep={onJumpStep}/></>;
 case 'warmup-drill':return <><h1>{slide.title}</h1><WarmupDrillDemo doneMap={doneMap} onToggleDone={onToggleDone}/></>;
 case 'w2-etl-theory':return <><h1>{slide.title}</h1><W2EtlTheoryDemo/></>;
 case 'w2-etl-explorer':return <><h1>{slide.title}</h1><W2EtlExplorerDemo onJumpStep={onJumpStep}/></>;
 case 'w2-closing-lab':return <><h1>{slide.title}</h1><W2ClosingLabDemo doneMap={doneMap} onToggleDone={onToggleDone}/></>;
 case 'w2-excel-explorer':return <><h1>{slide.title}</h1><W2ExcelExplorerDemo onJumpStep={onJumpStep}/></>;
 case 'w2-tuesday-lab':return <><h1>{slide.title}</h1><W2TuesdayLabDemo doneMap={doneMap} onToggleDone={onToggleDone}/></>;
 case 'w4-report-explorer':return <><h1>{slide.title}</h1><W4ReportExplorerDemo onJumpStep={onJumpStep}/></>;
 case 'w4-closing-lab':return <><h1>{slide.title}</h1><W4ClosingLabDemo doneMap={doneMap} onToggleDone={onToggleDone}/></>;
 case 'w4-syntax-visualizer':return <><h1>{slide.title}</h1><W4SyntaxVisualizerDemo/></>;
 case 'w4-fn-lab':return <><h1>{slide.title}</h1><W4FunctionLabDemo/></>;
 case 'w4-pandas-game':return <><h1>{slide.title}</h1><W4PandasGameDemo/></>;
 case 'w4-thu-assignment':return <><h1>{slide.title}</h1><W4ThursdayAssignmentDemo doneMap={doneMap} onToggleDone={onToggleDone}/></>;
 case 'quality':return <><h1>{slide.title}</h1><QualityDemo/></>;
 case 'merge':return <><h1>{slide.title}</h1><MergeDemo/></>;
 case 'forecast':return <><h1>{slide.title}</h1><ForecastDemo/></>;
 case 'chart':return <><h1>{slide.title}</h1><ChartDemo/></>;
 case 'dashboard':return <><h1>{slide.title}</h1><p>ผลลัพธ์จากไฟล์ Notebook สัปดาห์ที่ 13 · เลือกเงื่อนไขบนตัวกรองข้อมูลเพื่อตรวจสอบการแสดงผล</p><iframe title="ตัวอย่าง Dashboard ร้านเครื่องดื่มพร้อมตัวกรอง" className="dashboard-frame" src="ชุดเรียน/ตัวอย่าง/dashboard.html"/><a href="ชุดเรียน/ตัวอย่าง/dashboard.html" target="_blank" rel="noreferrer">เปิด Dashboard ในหน้าต่างใหม่</a></>;
 default:return <p>ไม่พบเนื้อหา กรุณาเลือกหัวข้อจากสารบัญด้านซ้าย</p>;
 }
}
function buildSessionModules(slides,weekNum,dayNum,weekData){
 const specModules=weekData?.modules?.[String(dayNum)];
 if(specModules?.length){
  return specModules.map(m=>{const indices=slides.flatMap((s,i)=>s.module===m.id?[i]:[]);return {...m,indices,firstIndex:indices[0]??0}}).filter(m=>m.indices.length);
 }
 if(weekNum===4&&dayNum===1){
  return [
   {id:'syntax',label:'ส่วนที่ 1: โครงสร้าง Function & Parameter',sub:'แผนการเรียนออนไลน์ · ผ่าโครงสร้างคำสั่ง · 4 กฎเหล็กป้องกันบั๊ก',match:(_,s)=>['w4-thu-overview','w4-syntax-visualizer'].includes(s.id)},
   {id:'fnlab',label:'ส่วนที่ 2: คลัง 16 ฟังก์ชัน & ทดลอง Parameter',sub:'เจาะลึก 16 ฟังก์ชันหลัก 5 หมวดหมู่ พร้อมกดสลับ Parameter ดูตารางผลลัพธ์',match:(_,s)=>s.id==='w4-fn-lab'},
   {id:'game',label:'ส่วนที่ 3: เกมพิชิตภารกิจ Pandas (3 ด่าน)',sub:'Function Hunter · Parameter Debugger · Output Predictor (15 ภารกิจ)',match:(_,s)=>s.id==='w4-pandas-game'},
   {id:'assignment',label:'ส่วนที่ 4: ภารกิจใบงานส่งสัปดาห์หน้า (10 คะแนน)',sub:'ใบงานประยุกต์ใช้ Function & Parameter 10 ข้อ (.docx) และสรุปบทเรียน',match:(_,s)=>['w4-thu-assignment','w4-thu-summary','w4-summary'].includes(s.id)}
  ].map(m=>{const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);return {...m,indices,firstIndex:indices[0]??0}}).filter(m=>m.indices.length);
 }
 if(weekNum===4&&dayNum===0){
  return [
   {id:'intro',label:'ส่วนที่ 1: เป้าหมายและเตรียมความพร้อม',sub:'จุดประสงค์ · เตรียมไฟล์ · รู้จักชุดข้อมูล · ภาพรวมการทำงาน',match:(_,s)=>['w4-goals','w4-files','w4-data','w4-procedure'].includes(s.id)},
   {id:'lesson',label:'ส่วนที่ 2: หลักการรายงานคุณภาพข้อมูลและฝึกปฏิบัติ',sub:'ทฤษฎี · สรุป 16 ขั้นตอน · ฝึกเขียนคำสั่งทีละขั้นตอน (1–16)',match:(_,s)=>s.id.startsWith('w4-concept-0-')||s.id==='w4-report-explorer'||s.type==='guided'||s.type==='guided-check'},
   {id:'exercise',label:'ส่วนที่ 3: แบบฝึกหัดท้ายคาบและสรุปบทเรียน',sub:'แบบฝึกหัดรายบุคคล 5 ข้อ (10 คะแนน) และตรวจสอบความเข้าใจ',match:(_,s)=>['w4-closing-lab','w4-monday-summary'].includes(s.id)||s.id.startsWith('w4-exercise-')}
  ].map(m=>{const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);return {...m,indices,firstIndex:indices[0]??0}}).filter(m=>m.indices.length);
 }
 if(weekNum===3&&dayNum===1){
  return [
   {id:'prep',label:'ส่วนที่ 1: เตรียมไฟล์',sub:'ดาวน์โหลด Excel และอัปโหลดเข้า Google Colab'},
   {id:'practice',label:'ส่วนที่ 2: วิเคราะห์ข้อมูลและสร้างกราฟ',sub:'เปิดไฟล์ · สรุปข้อมูล · กราฟแท่งขั้นที่ 11'},
   {id:'final',label:'ส่วนที่ 3: แบบฝึกหัดท้ายคาบ',sub:'ใบงานวิเคราะห์ 5 ข้อ · ส่งใน Google Docs'},
  ].map(m=>{
   const indices=slides.flatMap((slide,i)=>slide.module===m.id?[i]:[]);
   return {...m,indices,firstIndex:indices[0]};
  }).filter(m=>m.indices.length);
 }
 if(weekNum===3&&dayNum===0){
  return [
   {id:'review',label:'ส่วนที่ 1: แบบฝึกหัดทบทวนก่อนเรียน',sub:'นำเข้า จัดเตรียมข้อมูล และส่งออก CSV',module:'review'},
   {id:'practice',label:'ส่วนที่ 2: Cleansing ขั้นประยุกต์จากศูนย์',sub:'Get Data · ค่าว่าง · ข้อความ · ราคา · วันที่ · Export',module:'practice'},
   {id:'final',label:'ส่วนที่ 3: แบบฝึกหัดท้ายคาบ',sub:'ชุดข้อมูลใหม่ 5 ข้อ 10 คะแนน และสรุปบทเรียน',module:'final'}
  ].map(m=>{const indices=slides.flatMap((slide,i)=>slide.module===m.module?[i]:[]);return {...m,indices,firstIndex:indices[0]??0}}).filter(m=>m.indices.length);
 }

  if(weekNum===2&&dayNum===1){
  return [
   {id:'prep',label:'ส่วนที่ 1: เริ่มต้นNotebook ใหม่และทฤษฎีไฟล์ Excel หลายชีต',sub:'สร้าง Notebook ใหม่จากศูนย์ ดาวน์โหลดชุดข้อมูล และสรุป 7 เทคนิคการ Clean ข้อมูล',match:(_,s)=>['w2-tuesday','w2-excel-explorer'].includes(s.id)||s.id.startsWith('w2-concept-1-')},
   {id:'practice',label:'ส่วนที่ 2: ฝึกปฏิบัติเขียนคำสั่งตั้งแต่เริ่มต้น (ขั้นตอนที่ 1–12)',sub:'เริ่มตั้งแต่ import pandas สำรวจตาราง ทำความสะอาด 7 รูปแบบ ตรวจคุณภาพ และส่งออก CSV',match:(_,s)=>s.type==='guided'||s.type==='guided-check'},
   {id:'lab',label:'ส่วนที่ 3: แบบฝึกหัดท้ายคาบเรียนและสรุปบทเรียน',sub:'แบบฝึกหัดท้ายคาบวันพฤหัสบดี (30 นาที · 10 คะแนน) และสรุปบทเรียน',match:(_,s)=>['w2-tuesday-lab','w2-summary'].includes(s.id)||s.id.startsWith('w2-exercise-1-')}
  ].map(m=>{
   const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);
   return {...m,indices,firstIndex:indices[0]??0};
  }).filter(m=>m.indices.length>0);
 }
 if(weekNum===2&&dayNum===0){
  return [
   {id:'prep',label:'ส่วนที่ 1: เตรียมความพร้อมและทบทวนก่อนเรียน',sub:'จุดประสงค์ ไฟล์ข้อมูล และแบบฝึกหัดทบทวน 9 ข้อ',match:(_,s)=>['w2-goals','w2-files','w2-data','w2-procedure','w2-warmup'].includes(s.id)},
   {id:'concept',label:'ส่วนที่ 2: ทฤษฎีและภาพรวมคำสั่ง ETL',sub:'ความหมาย ความสำคัญ ปัญหาข้อมูล 4 รูปแบบ และสรุปคำสั่ง 10 ขั้นตอน',match:(_,s)=>s.id.startsWith('w2-concept-0-')||['w2-etl-theory','w2-etl-explorer'].includes(s.id)},
   {id:'practice',label:'ส่วนที่ 3: ฝึกปฏิบัติเขียนคำสั่ง (ขั้นตอนที่ 1–10)',sub:'เขียนคำสั่งและตรวจสอบผลลัพธ์ทีละขั้นตอน',match:(_,s)=>s.type==='guided'||s.type==='guided-check'},
   {id:'lab',label:'ส่วนที่ 4: แบบฝึกหัดท้ายคาบเรียน (10 คะแนน)',sub:'ทำแบบฝึกหัดรายบุคคล 5 ข้อ และบันทึกไฟล์ส่งงาน',match:(_,s)=>['w2-closing-lab','w2-exercise-0-1'].includes(s.id)}
  ].map(m=>{
   const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);
   return {...m,indices,firstIndex:indices[0]??0};
  }).filter(m=>m.indices.length>0);
 }
 if(weekNum===1&&dayNum===1){
  return [
   {id:'prep',label:'ส่วนที่ 1: เตรียมความพร้อมและภาพรวมคำสั่ง',sub:'ดาวน์โหลดไฟล์ข้อมูลและดูสรุปคำสั่ง 9 ขั้นตอน',match:(_,s)=>['w1-tuesday','w1-concept-1-0','w1-concept-1-1','w1-function-explorer'].includes(s.id)},
   {id:'practice',label:'ส่วนที่ 2: ฝึกปฏิบัติเขียนคำสั่ง (ขั้นตอนที่ 1–9)',sub:'เขียนคำสั่งและตรวจสอบผลลัพธ์ทีละขั้นตอน',match:(_,s)=>s.type==='guided'||s.type==='guided-check'},
   {id:'lab',label:'ส่วนที่ 3: แบบฝึกหัดท้ายคาบเรียนและสรุปบทเรียน',sub:'แบบฝึกหัดรายบุคคล 5 ข้อ (30 นาที)',match:(_,s)=>['w1-exercise-1-0','w1-exercise-1-1','w1-summary'].includes(s.id)}
  ].map(m=>{
   const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);
   return {...m,indices,firstIndex:indices[0]??0};
  }).filter(m=>m.indices.length>0);
 }
 if(weekNum===1&&dayNum===0){
  return [
   {id:'overview',label:'ส่วนที่ 1: แนะนำรายวิชาและจุดประสงค์รายวิชา',sub:'ความสำคัญ จุดประสงค์ และสมรรถนะรายวิชา',match:(i)=>i<=2},
   {id:'pipeline',label:'ส่วนที่ 2: กระบวนการวิเคราะห์ข้อมูล 4 ขั้นตอน',sub:'การนำเข้าข้อมูล การจัดเตรียมข้อมูล การวิเคราะห์ และการนำเสนอ',match:(i)=>i>=3&&i<=7},
   {id:'tools',label:'ส่วนที่ 3: เครื่องมือที่ใช้และการเริ่มต้นใช้งาน',sub:'การใช้งานโปรแกรม Google Colab ภาษา Python และไลบรารี pandas',match:(i)=>i>=8}
  ].map(m=>{
   const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);
   return {...m,indices,firstIndex:indices[0]??0};
  }).filter(m=>m.indices.length>0);
 }
 // Any other day without its own section list: group by page type, so a week never shows another week's section names.
 const isStep=s=>s.type==='guided'||s.type==='guided-check';
 const stepIdx=slides.flatMap((s,i)=>isStep(s)?[i]:[]);
 if(!stepIdx.length)return [{id:'all',label:'ส่วนที่ 1: เนื้อหาประจำคาบ',sub:`${slides.length} หน้า`,indices:slides.map((_,i)=>i),firstIndex:0}];
 const first=stepIdx[0],last=stepIdx[stepIdx.length-1];
 const nums=slides.filter(s=>s.type==='guided'&&Number.isFinite(s.step)).map(s=>s.step);
 const range=nums.length?` (ขั้นตอนที่ ${Math.min(...nums)}–${Math.max(...nums)})`:'';
 return [
  {id:'prep',title:'ภาพรวมและเตรียมความพร้อม',sub:'จุดประสงค์ · เตรียมไฟล์ · หลักการสำคัญ',match:i=>i<first},
  {id:'practice',title:'ฝึกปฏิบัติเขียนคำสั่ง'+range,sub:'เขียนคำสั่งและตรวจสอบผลลัพธ์ทีละขั้นตอน',match:i=>i>=first&&i<=last},
  {id:'wrap',title:'สรุปบทเรียน',sub:'ทบทวนสิ่งที่ได้ปฏิบัติและตอบคำถามทบทวน',match:i=>i>last}
 ].map(m=>{
  const indices=slides.map((s,i)=>m.match(i,s)?i:-1).filter(i=>i!==-1);
  return {...m,indices,firstIndex:indices[0]??0};
 }).filter(m=>m.indices.length>0).map((m,n)=>({...m,label:`ส่วนที่ ${n+1}: ${m.title}`}));
}
export default function App(){
 const[weekIndex,setWeekIndex]=useState(()=>teachingDeck.findIndex(w=>w.week===startLesson.week));const[day,setDay]=useState(startLesson.day);const[index,setIndex]=useState(0);const[sidebar,setSidebar]=useState(false);const[full,setFull]=useState(false);const[notice,setNotice]=useState('');
 const[projecting,setProjecting]=useState(false);
 const[doneMap,setDoneMap]=useState(()=>{try{return JSON.parse(localStorage.getItem('dva_interactive_done')||'{}')}catch{return {}}});
 function toggleDone(key){setDoneMap(prev=>{const next={...prev,[key]:!prev[key]};try{localStorage.setItem('dva_interactive_done',JSON.stringify(next))}catch{}return next})}
 const week=teachingDeck[weekIndex];const session=sessionsFor(week)[day];const slides=session.slides;const slide=slides[index]??slides[0];
 const modules=useMemo(()=>buildSessionModules(slides,week.week,day,week),[slides,week,day]);
 const activeModule=modules.find(m=>m.indices.includes(index))??modules[0];
 // Each part of the day carries its own colour (like binder tabs) so the class can see where they are.
 const sectionIndex=Math.max(0,modules.indexOf(activeModule))%4;
 const guidedSteps=useMemo(()=>{
  const map=new Map();
  slides.forEach((s,idx)=>{
   if((s.type==='guided'||s.type==='guided-check')&&s.step!=null){
    if(!map.has(s.step))map.set(s.step,{step:s.step,title:s.title,writeIdx:idx,checkIdx:null,writeId:s.id});
    const entry=map.get(s.step);
    if(s.type==='guided'){entry.writeIdx=idx;entry.title=s.title;entry.writeId=s.id;}
    if(s.type==='guided-check'){entry.checkIdx=idx;}
   }
  });
  return Array.from(map.values());
 },[slides]);
 const pairSlide=useMemo(()=>{
  if(slide.type==='guided'){const st=guidedSteps.find(g=>g.step===slide.step);return st?.checkIdx!=null?slides[st.checkIdx]:null;}
  if(slide.type==='guided-check'){const st=guidedSteps.find(g=>g.step===slide.step);return st?.writeIdx!=null?slides[st.writeIdx]:null;}
  return null;
 },[slide,guidedSteps,slides]);
 function handleSwitchStudioTab(target){
  const st=guidedSteps.find(g=>g.step===slide.step);
  if(!st)return;
  if(target==='write'&&st.writeIdx!=null)setIndex(st.writeIdx);
  if(target==='check'&&st.checkIdx!=null)setIndex(st.checkIdx);
 }
 function jumpToStep(stepNum){
  const st=guidedSteps.find(g=>g.step===stepNum);
  if(st?.writeIdx!=null){setIndex(st.writeIdx);}
 }
 useEffect(()=>{document.getElementById('lesson-content')?.scrollTo({top:0})},[weekIndex,day,index,projecting]);
 const go=(delta)=>setIndex(i=>Math.max(0,Math.min(slides.length-1,i+delta)));
 function selectSession(i,d){setWeekIndex(i);setDay(d);setIndex(0);setSidebar(false)}
 async function toggleFull(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{setNotice('เบราว์เซอร์นี้ไม่รองรับการแสดงผลเต็มหน้าจอ สามารถปรับขยายขนาดหน้าต่างเบราว์เซอร์แทนได้')}}
 // Learners must type every command themselves: block copying, cutting and dragging text out of the slides.
 useEffect(()=>{function block(e){if(e.target instanceof Element&&e.target.closest('input, textarea, [contenteditable="true"]'))return;e.preventDefault()}const events=['copy','cut','dragstart','selectstart'];events.forEach(t=>document.addEventListener(t,block));return()=>events.forEach(t=>document.removeEventListener(t,block))},[]);
 useEffect(()=>{function change(){setFull(Boolean(document.fullscreenElement))}document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change)},[]);
 useEffect(()=>{function keys(e){if(e.target.closest('input, textarea, select, [contenteditable="true"]'))return;if(e.key===' '&&e.target.closest('button, a, summary'))return;if(e.key==='Escape'){setSidebar(false);setProjecting(false)}if(e.key.toLowerCase()==='p')setProjecting(v=>!v);if(['ArrowRight','ArrowLeft',' ','PageDown','PageUp'].includes(e.key)){e.preventDefault();go(['ArrowRight',' ','PageDown'].includes(e.key)?1:-1)}if(e.key.toLowerCase()==='f')toggleFull()}window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)},[weekIndex,day,slides.length]);
 const isPracticeSlide=slide.type==='guided'||slide.type==='guided-check';
 const moduleSteps=guidedSteps.filter(step=>activeModule?.indices.includes(step.writeIdx));
 const isGuidedModule=moduleSteps.length>0;
 const introductoryIndices=activeModule?.indices.filter(i=>!['guided','guided-check'].includes(slides[i].type))??[];
 return <div className={'teaching-app '+(projecting?'is-projecting':'')} data-section={sectionIndex}><a className="skip-link" href="#lesson-content">ข้ามไปยังเนื้อหาบทเรียน</a><button className="mobile-menu icon-button" onClick={()=>setSidebar(true)} aria-label="เปิดสารบัญบทเรียน"><Menu/></button>{sidebar&&<button className="sidebar-backdrop" aria-label="ปิดสารบัญ" onClick={()=>setSidebar(false)}/>}
 <aside className={'lesson-sidebar '+(sidebar?'open':'')} aria-label="สารบัญบทเรียน"><div className="sidebar-brand"><BookOpen size={29}/><div><strong>รหัสวิชา 31901-2012</strong><span>การวิเคราะห์และนำเสนอข้อมูล</span></div><button className="sidebar-close icon-button" onClick={()=>setSidebar(false)} aria-label="ปิดสารบัญ"><X size={18}/></button></div><nav>{Object.entries(unitNames).filter(([unit])=>teachingDeck.some(w=>w.week<=visibleLesson.week&&w.unit===Number(unit))).map(([unit,name])=><details key={unit} open={week.unit===Number(unit)}><summary>{unitLabel(Number(unit))}</summary>{teachingDeck.map((w,i)=>w.week<=visibleLesson.week&&w.unit===Number(unit)&&<details className="week-group" key={w.week} open={i===weekIndex}><summary className={i===weekIndex?'active':''}><span>สัปดาห์ที่ {displayWeek(w.week)}</span><strong>{w.title}</strong></summary><div className="day-links">{sessionsFor(w).filter(d=>w.week<visibleLesson.week||d.day<=visibleLesson.day).map(d=><button key={d.day} className={'day-button '+(i===weekIndex&&day===d.day?'active':'')} aria-label={`สัปดาห์ที่ ${displayWeek(w.week)} ${d.label}: ${d.title}`} onClick={()=>selectSession(i,d.day)} aria-current={i===weekIndex&&day===d.day?'page':undefined}><strong>{d.label} · {d.periods} ชั่วโมง</strong><span>{d.title}</span></button>)}</div></details>)}</details>)}</nav><div className="sidebar-progress">สัปดาห์ที่ {displayWeek(week.week)} · {session.label} · หัวข้อที่ {index+1} จาก {slides.length}<progress value={index+1} max={slides.length}/></div></aside>
 <main className="lesson-main"><header className="lesson-header"><div className="header-title"><span>{unitLabel(week.unit,false)} · สัปดาห์ที่ {displayWeek(week.week)} · {session.label}</span><strong>{week.week===3&&day===1?session.title:week.title}</strong></div><div className="header-controls"><button className="projection-toggle" aria-pressed={projecting} onClick={()=>{setProjecting(v=>!v);setSidebar(false)}}><Eye size={18}/>{projecting?'ออกจากโหมดฉายสอน':'โหมดฉายสอน'}</button><button className="icon-button" onClick={toggleFull} aria-label={full?'ออกจากโหมดเต็มหน้าจอ':'แสดงผลเต็มหน้าจอ'}>{full?<Minimize/>:<Maximize/>}</button></div></header>
 <div className="interactive-module-bar" aria-label="ส่วนของเนื้อหาในคาบเรียน">
  <div className="module-tabs">
   {modules.map((m,mi)=>{
    const part=m.label.match(/^ส่วนที่\s*(\d+)\s*:\s*(.+)$/);
    return <button key={m.id} type="button" data-section={mi%4} className={'module-tab '+(activeModule?.id===m.id?'active':'')} aria-current={activeModule?.id===m.id?'true':undefined} title={m.sub} onClick={()=>setIndex(m.firstIndex)}>
     <span className="module-num" aria-hidden="true">{part?part[1]:mi+1}</span>
     <span className="module-text"><strong>{part?<><span className="sr-only">ส่วนที่ {part[1]}: </span>{part[2]}</>:m.label}</strong><small>{m.sub}</small></span>
    </button>;
   })}
  </div>
  {week.week===3&&day===0&&(
   <div className="session-dataset" aria-label="ดาวน์โหลด Dataset สำหรับส่วนนี้">
    <strong>Dataset ที่ใช้ในส่วนนี้</strong>
    <a href={`ชุดเรียน/ชุดข้อมูล/${{review:'w03_review_basic.csv',practice:'w03_online_orders_dirty.csv',final:'w03_final_orders_dirty.csv'}[activeModule?.id]??'w03_review_basic.csv'}`} download><Download size={18}/>{ {review:'ทบทวน: w03_review_basic.csv',practice:'ฝึก Clean: w03_online_orders_dirty.csv',final:'ท้ายคาบ: w03_final_orders_dirty.csv'}[activeModule?.id]??'w03_review_basic.csv'}<span>ดาวน์โหลด CSV</span></a>
   </div>
  )}
  {!isPracticeSlide&&introductoryIndices.length>0&&(
   <div className="subtopic-pills" aria-label="หัวข้อย่อยในส่วนนี้">
    {introductoryIndices.map((sIdx,pos)=>{
     const s=slides[sIdx];
     return <button key={s.id} type="button" className={'subtopic-pill '+(index===sIdx?'active':'')} onClick={()=>setIndex(sIdx)}>
      <span>{isGuidedModule?'':`${pos+1}. `}{s.title}</span>
     </button>;
    })}
   </div>
  )}
  {isGuidedModule&&guidedSteps.length>0&&(
   <div className="step-Interactive-strip" aria-label="ตัวเลือกขั้นตอนการฝึกปฏิบัติ">
    <span className="strip-label">ขั้นตอนที่</span>
    <div className="step-Direct-buttons">
     {moduleSteps.map(g=>{
      const active=slide.step===g.step;
      const done=Boolean(doneMap[`step-${g.writeId}`]);
      return <button key={g.step} type="button" className={`step-num-btn ${active?'active':''} ${done?'is-done':''}`} onClick={()=>setIndex(slides[g.checkIdx]?.output?.kind==='figure'&&week.week===3&&day===1?g.checkIdx:g.writeIdx)} title={g.title} aria-label={`${g.title}${done?' (ดำเนินการเสร็จแล้ว)':''}`} aria-current={active?'step':undefined}>
       {g.step}{done&&<Check size={11} strokeWidth={3} className="step-done-mark" aria-hidden="true"/>}
      </button>;
     })}
    </div>
   </div>
  )}
 </div>
 {notice&&<p role="status" className="notice">{notice}<button onClick={()=>setNotice('')} aria-label="ปิดข้อความ"><X size={16}/></button></p>}
 <div className="lesson-scroll" id="lesson-content" tabIndex={-1}>
 <article className={'slide-paper '+(slide.type==='cover'?'is-cover':isPracticeSlide?'is-studio':'')} key={slide.id}><Slide projecting={projecting} slide={slide} pairSlide={pairSlide} onSwitchTab={handleSwitchStudioTab} onJumpStep={jumpToStep} doneMap={doneMap} onToggleDone={toggleDone}/></article>
 </div>
 <footer className="lesson-footer"><div className="footer-navigation"><div className="footer-status"><span className="projection-position"><b>{index+1}</b> / {slides.length}</span><span className="footer-meter" aria-hidden="true"><i style={{transform:`scaleX(${(index+1)/slides.length})`}}/></span><span className="keyboard-hint"><kbd>←</kbd><kbd>→</kbd> เปลี่ยนหน้า<span aria-hidden="true">·</span><kbd>P</kbd> โหมดฉายสอน</span></div><button className="nav-prev" onClick={()=>go(-1)} disabled={index===0}><ChevronLeft size={18}/>หน้าที่แล้ว</button><label className="slide-jump"><span>หัวข้อที่</span><select aria-label="เลือกหัวข้อ" value={index} onChange={e=>{setIndex(Number(e.target.value))}}>{slides.map((s,i)=><option key={s.id} value={i}>{i+1}. {s.title}</option>)}</select></label><button className="nav-next" onClick={()=>go(1)} disabled={index===slides.length-1}>หน้าถัดไป<ChevronRight size={18}/></button><button className="icon-button" onClick={()=>setIndex(0)} aria-label="กลับไปยังหัวข้อแรก" title="กลับไปยังหัวข้อแรก"><RotateCcw size={17}/></button></div></footer></main></div>
}
