import React from 'react';
import { Store, Receipt, CalendarDays, TrendingUp, Repeat, CloudRain, Layers, Sigma, Hash, ArrowDownUp, CalendarX, Copy, ChartLine, ChartColumn, Thermometer, Zap, Users, ShoppingBag, MessageCircle, TriangleAlert, Orbit, Waves, Calculator, Target, Coffee, CircleCheck, CircleX, Telescope, Clock, Eye, Lightbulb, ArrowRight, Divide, Gauge, Ruler, Scan, CircleHelp, Smartphone } from 'lucide-react';

// Picture-style content slides: a lesson spec gives `visual: [blocks]` and this draws them.
const ICONS = { Store, Receipt, CalendarDays, TrendingUp, Repeat, CloudRain, Layers, Sigma, Hash, ArrowDownUp, CalendarX, Copy, ChartLine, ChartColumn, Thermometer, Zap, Users, ShoppingBag, MessageCircle, TriangleAlert, Orbit, Waves, Calculator, Target, Coffee, CircleCheck, CircleX, Telescope, Clock, Eye, Lightbulb, Divide, Gauge, Ruler, Scan, CircleHelp, Smartphone };
const Icon = ({ name, size = 26 }) => { const C = ICONS[name]; return C ? <C size={size} strokeWidth={1.9} aria-hidden="true" /> : null; };
const tone = t => 'vs-tone-' + (t || 'brand');

function VTable({ t }) {
  return <figure className={'vs-table' + (t.tone ? ' is-' + t.tone : '')}>
    {t.name && <figcaption>{t.name}</figcaption>}
    <table><thead><tr>{t.cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{t.rows.map((r, i) => <tr key={i} className={t.marks?.[i] ? 'is-' + t.marks[i] : ''}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table>
    {t.note && <p className="vs-table-note">{t.note}</p>}
  </figure>;
}

function Lead({ b }) {
  return <div className="vs-lead">{b.kicker && <span className="vs-kicker">{b.kicker}</span>}<p>{b.text}</p></div>;
}

function Compare({ b }) {
  return <div className="vs-compare">
    {[b.left, b.right].map((p, i) => <React.Fragment key={i}>
      {i === 1 && <span className="vs-versus" aria-hidden="true">{b.joiner || 'กับ'}</span>}
      <section className={'vs-panel ' + tone(p.tone)}>
        <header><span className="vs-icon"><Icon name={p.icon} /></span><div>{p.label && <span className="vs-tag">{p.label}</span>}<h3>{p.title}</h3></div></header>
        {p.text && <p className="vs-panel-text">{p.text}</p>}
        {p.points && <ul className="vs-points">{p.points.map((x, k) => <li key={k} className={x.good === false ? 'is-bad' : 'is-good'}>{x.good === false ? <CircleX size={20} aria-hidden="true" /> : <CircleCheck size={20} aria-hidden="true" />}<span>{x.text}</span></li>)}</ul>}
        {p.table && <VTable t={p.table} />}
        {p.example && <p className="vs-example"><b>ตัวอย่าง</b>{p.example}</p>}
      </section>
    </React.Fragment>)}
  </div>;
}

function Flow({ b }) {
  return <div className="vs-block">{b.title && <h2 className="vs-block-title">{b.title}</h2>}
    <ol className="vs-flow" style={{ '--n': b.columns || b.items.length }}>
      {b.items.map((s, i) => <li key={i} className={tone(s.tone)} style={{ '--i': i }}>
        <span className="vs-step-no">{i + 1}</span>
        <span className="vs-icon"><Icon name={s.icon} /></span>
        <strong>{s.title}</strong>
        {s.text && <p>{s.text}</p>}
        {i < b.items.length - 1 && (!b.columns || i % b.columns !== b.columns - 1) && <ArrowRight className="vs-flow-arrow" size={22} aria-hidden="true" />}
      </li>)}
    </ol></div>;
}

function Cards({ b }) {
  return <div className="vs-block">{b.title && <h2 className="vs-block-title">{b.title}</h2>}
    <div className={'vs-cards' + (b.columns ? ' cols-' + b.columns : '')}>
      {b.items.map((c, i) => <article key={i} className={'vs-card ' + tone(c.tone)} style={{ '--i': i }}>
        <div className="vs-card-head"><span className="vs-icon"><Icon name={c.icon} /></span><h3>{c.title}</h3></div>
        {c.text && <p>{c.text}</p>}
        {c.example && <p className="vs-example"><b>{c.exampleLabel || 'ตัวอย่าง'}</b>{c.example}</p>}
        {c.warn && <p className="vs-warn"><TriangleAlert size={18} aria-hidden="true" />{c.warn}</p>}
        {c.tag && <span className="vs-tag">{c.tag}</span>}
      </article>)}
    </div></div>;
}

function Formula({ b }) {
  return <div className="vs-block">{b.title && <h2 className="vs-block-title">{b.title}</h2>}
    <div className="vs-formula">
      {b.parts.map((p, i) => typeof p === 'string' && /^[+−×÷=()]$/.test(p) ? <span key={i} className="vs-op">{p}</span> : <span key={i} className="vs-term">{p}</span>)}
      {b.result && <><span className="vs-op">=</span><span className="vs-term is-result">{b.result}</span></>}
    </div>
    {b.example && <p className="vs-formula-example"><b>ลองแทนค่า</b>{b.example}</p>}
  </div>;
}

function Figure({ b }) {
  return <figure className={'vs-figure' + (b.callouts?.length ? '' : ' is-wide')}>
    <div className="vs-figure-img"><img src={b.src} alt={b.alt || b.caption} loading="lazy" />{b.caption && <figcaption>{b.caption}</figcaption>}</div>
    {b.callouts?.length > 0 && <ol className="vs-callouts">{b.callouts.map((c, i) => <li key={i} className={tone(c.tone)}><span>{i + 1}</span><p>{c.title && <b>{c.title}</b>}{c.text}</p></li>)}</ol>}
  </figure>;
}

function Chips({ b }) {
  return <div className="vs-block">{b.title && <h2 className="vs-block-title">{b.title}</h2>}
    <ul className="vs-chips">{b.items.map((c, i) => <li key={i}><Icon name={c.icon} size={20} />{c.text}</li>)}</ul></div>;
}

function Questions({ b }) {
  return <div className="vs-questions">{b.items.map((q, i) => <article key={i} className={'vs-question ' + tone(q.tone)} style={{ '--i': i }}>
    <span className="vs-q-no">คำถามที่ {i + 1}</span>
    <span className="vs-icon"><Icon name={q.icon} /></span>
    <p>{q.text}</p>
    {q.hint && <span className="vs-tag"><Lightbulb size={15} aria-hidden="true" />{q.hint}</span>}
  </article>)}</div>;
}

function Remember({ b }) {
  return <aside className="vs-remember"><span className="vs-icon"><Lightbulb size={26} aria-hidden="true" /></span><div><b>{b.label || 'จำง่าย ๆ'}</b><p>{b.text}</p></div></aside>;
}

const BLOCKS = { lead: Lead, compare: Compare, flow: Flow, cards: Cards, formula: Formula, figure: Figure, chips: Chips, questions: Questions, remember: Remember };

export function VisualSlide({ slide, header, slots = {} }) {
  return <div className="visual-slide">
    {slide.kicker && <span className="vs-slide-kicker">{slide.kicker}</span>}
    {header || <h1>{slide.title}</h1>}
    {slide.visual.map((b, i) => {
      if (slots[b.type] !== undefined) return <React.Fragment key={i}>{slots[b.type]}</React.Fragment>;
      const B = BLOCKS[b.type];
      return B ? <div key={i} className="vs-enter" style={{ '--d': i }}><B b={b} /></div> : null;
    })}
  </div>;
}
