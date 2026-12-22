import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { initials } from '../../data/format';
import type { PrintReport } from '../../data/print';

export type PrintLook = 'Statement' | 'Phone page';
export interface PrintBusiness { name: string; phone: string; address: string; logo: string | null }

/** A formal A5 statement, or one long phone-wide page. Colours and layout follow the app's PDFs (styles in index.css). */
export function Paper({ report: r, business, look }: { report: PrintReport; business: PrintBusiness; look: PrintLook }) {
  const phone = look === 'Phone page';
  return <article className={`paper ${phone ? 'paper-phone' : ''}`} dir={r.urdu ? 'rtl' : 'ltr'} lang={r.urdu ? 'ur' : 'en'}>
    <header>
      {business.logo ? <img src={business.logo} alt="" /> : <span className="mark">{initials(business.name)}</span>}
      <div><strong>{business.name}</strong><small><bdi>{[business.phone, business.address].filter(Boolean).join(' · ')}</bdi></small></div>
      <p><b>{r.kind}</b><small>{r.printed}</small></p>
    </header>
    <h1>{r.title}</h1>
    <p className="details">{r.details}</p>
    <section className="figures">{r.figures.map((f) => <div key={f.label} data-tone={f.tone} data-big={f.big || undefined}><small>{f.label}</small><b dir="ltr">{f.value}</b></div>)}</section>
    <table>
      <thead><tr>{r.header.map((h, i) => <th key={i} className={i >= r.textColumns ? 'n' : ''}>{h}</th>)}</tr></thead>
      <tbody>{r.rows.map((row, i) => <tr key={i}>{row.map((c, k) => <td key={k} className={k >= r.textColumns ? 'n' : ''} data-tone={c.tone}>{k >= r.textColumns ? <bdi dir="ltr">{c.text}</bdi> : <bdi>{c.text}</bdi>}{c.sub && <small><bdi>{c.sub}</bdi></small>}</td>)}</tr>)}</tbody>
      {r.totals && <tbody className="totals"><tr>{r.totals.map((c, i) => <td key={i} className={i >= r.textColumns ? 'n' : ''}><bdi>{c}</bdi></td>)}</tr></tbody>}
    </table>
    {r.extra && <><h2>{r.extra.title}</h2><table>
      <thead><tr><th>{r.extra.header[0]}</th><th className="n">{r.extra.header[1]}</th></tr></thead>
      <tbody>{r.extra.rows.map(([name, value]) => <tr key={name}><td>{name}</td><td className="n">{value}</td></tr>)}</tbody>
    </table></>}
    <footer><span>{r.note}</span><span>{r.made}</span></footer>
  </article>;
}

/** Draws the paper out of sight and opens the browser's print window, where "Save as PDF" makes the file to share. */
export async function printReport(report: PrintReport, business: PrintBusiness, look: PrintLook, fileName: string) {
  const host = document.createElement('div');
  host.className = 'print-root print-measure';
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<Paper report={report} business={business} look={look} />));
  await Promise.all([document.fonts.ready, ...[...host.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined))]);
  const height = Math.ceil(host.getBoundingClientRect().height) + 8;
  host.classList.remove('print-measure');
  const page = document.createElement('style');
  page.textContent = look === 'Phone page' ? `@page { size: 360px ${height}px; margin: 0 }` : '@page { size: A5; margin: 9mm }';
  document.head.append(page);
  // Browsers offer the page title as the file name.
  const title = document.title;
  document.title = fileName;
  const clean = () => { document.title = title; page.remove(); root.unmount(); host.remove(); };
  window.addEventListener('afterprint', clean, { once: true });
  window.print();
}
