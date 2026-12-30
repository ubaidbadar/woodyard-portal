import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { UserError } from '../../data/model';
import { pagesOf } from '../../data/paper_pages';
import { picturePdf } from '../../data/pdf';
import type { PrintReport } from '../../data/print';

export type PrintLook = 'Statement' | 'Phone page';
/** A picture opens on every phone; a PDF is better to print. */
export type SendAs = 'Picture' | 'PDF';
export interface PrintBusiness { name: string; phone: string; address: string; logo: string | null }

const count = (r: PrintReport, n: number, all: number) => r.page.replace('{n}', String(n)).replace('{all}', String(all));

/** A formal A5 statement, or one long phone-wide page. Colours and layout follow the app's papers (styles in index.css). What has `data-piece` is never cut in two, and `data-keep` stays with what follows: a heading, or the last row with its total. */
export function Paper({ report: r, business, look }: { report: PrintReport; business: PrintBusiness; look: PrintLook }) {
  const phone = look === 'Phone page';
  return <article className={`paper ${phone ? 'paper-phone' : ''}`} dir={r.urdu ? 'rtl' : 'ltr'} lang={r.urdu ? 'ur' : 'en'}>
    <header>
      <img src={business.logo ?? '/logo.svg'} alt="" />
      <div><strong><bdi>{business.name}</bdi></strong><small className="contact"><bdi>{[business.phone, business.address].filter(Boolean).join(' · ')}</bdi></small><small className="next"><bdi>{r.next}</bdi></small></div>
      <p><b>{r.kind}</b><small>{r.period}</small></p>
    </header>
    <h1 data-piece><bdi>{r.title}</bdi></h1>
    {r.details && <p className="details" data-piece>{r.details}</p>}
    {phone ? <PhoneBody report={r} /> : <StatementBody report={r} />}
    <footer><span>{phone ? r.made : r.note}</span><span className="count">{phone && count(r, 1, 1)}</span></footer>
  </article>;
}

/** The big figure in a green card, then a card with a row for each thing, which ends with a green line. */
function PhoneBody({ report: { summary, cards } }: { report: PrintReport }) {
  return <>
    {summary && <section className="paper-sum" data-piece>
      {summary.label && <small>{summary.label}</small>}
      {summary.value && <b data-tone={summary.tone}><bdi>{summary.value}</bdi></b>}
      {summary.bar !== undefined && <i><i style={{ width: `${summary.bar * 100}%` }} /></i>}
      {summary.lines.map((line, i) => <p key={i} data-dot={(i === 0 && summary.bar !== undefined) || undefined}><span>{line.label}</span><b data-tone={line.tone}><bdi>{line.value}</bdi></b></p>)}
    </section>}
    {cards.filter((card) => card.rows.length).map((card, i) => <section key={i} className="paper-card">
      {card.title && <h2 data-piece data-keep>{card.title}</h2>}
      <div>
        {card.rows.map((row, k) => <div key={k} data-piece data-keep={(card.total && k === card.rows.length - 1) || undefined}>
          {row.day && <time><b>{row.day.split(' ')[0]}</b>{row.day.split(' ')[1]}</time>}
          <p><b><bdi>{row.title}</bdi></b>{row.detail && <small><bdi>{row.detail}</bdi></small>}</p>
          <p><b data-tone={row.tone}><bdi>{row.amount}</bdi></b>{row.note && <small><bdi>{row.note}</bdi></small>}</p>
        </div>)}
        {card.total && <div data-piece className="total"><p><b><bdi>{card.total[0]}</bdi></b></p><p><b><bdi>{card.total[1]}</bdi></b></p></div>}
      </div>
    </section>)}
  </>;
}

function StatementBody({ report: r }: { report: PrintReport }) {
  return <>
    {r.figures.length > 0 && <section className="figures" data-piece>{r.figures.map((f, i) => <div key={i} data-tone={f.tone}><small>{f.label}</small><b><bdi>{f.value}</bdi></b></div>)}</section>}
    <table>
      <thead><tr>{r.header.map((h, i) => <th key={i} className={i >= r.textColumns ? 'n' : ''}>{h}</th>)}</tr></thead>
      <tbody>{r.rows.map((row, i) => <tr key={i} data-piece data-keep={(r.totals && i === r.rows.length - 1) || undefined}>{row.map((c, k) => <td key={k} className={k >= r.textColumns ? 'n' : ''} data-tone={c.tone}><bdi>{c.text}</bdi>{c.sub && <small><bdi>{c.sub}</bdi></small>}</td>)}</tr>)}</tbody>
      {r.totals && <tbody className="totals"><tr data-piece>{r.totals.map((c, i) => <td key={i} className={i >= r.textColumns ? 'n' : ''}><bdi>{c}</bdi></td>)}</tr></tbody>}
    </table>
    {r.extras?.map((extra, i) => <section key={i}><h2 data-piece data-keep>{extra.title}</h2><table>
      <thead><tr><th>{extra.header[0]}</th><th className="n">{extra.header[1]}</th></tr></thead>
      <tbody>{extra.rows.map(([name, value], k) => <tr key={k} data-piece data-keep={(extra.total && k === extra.rows.length - 1) || undefined}><td>{name.split('\n').map((line, at) => (at ? <small key={at}><bdi>{line}</bdi></small> : <bdi key={at}>{line}</bdi>))}</td><td className="n"><bdi>{value}</bdi></td></tr>)}</tbody>
      {extra.total && <tbody className="totals"><tr data-piece><td>{extra.total[0]}</td><td className="n"><bdi>{extra.total[1]}</bdi></td></tr></tbody>}
    </table></section>)}
  </>;
}

/** Draws the paper out of sight, with its pictures and fonts ready. */
async function draw(report: PrintReport, business: PrintBusiness, look: PrintLook, asFile = false) {
  const host = document.createElement('div');
  host.className = `print-root print-measure ${asFile ? 'print-file' : ''}`;
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<Paper report={report} business={business} look={look} />));
  await Promise.all([document.fonts.ready, ...[...host.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined))]);
  return { host, clean: () => { root.unmount(); host.remove(); } };
}

/** Opens the browser's print window, where "Save as PDF" makes a file too. */
export async function printReport(report: PrintReport, business: PrintBusiness, look: PrintLook, fileName: string) {
  const { host, clean } = await draw(report, business, look);
  const height = Math.ceil(host.getBoundingClientRect().height) + 8;
  host.classList.remove('print-measure');
  const page = document.createElement('style');
  page.textContent = look === 'Phone page' ? `@page { size: 360px ${height}px; margin: 0 }` : '@page { size: A5; margin: 9mm }';
  document.head.append(page);
  // Browsers offer the page title as the file name.
  const title = document.title;
  document.title = fileName;
  window.addEventListener('afterprint', () => { document.title = title; page.remove(); clean(); }, { once: true });
  window.print();
}

/** An A5 page is this tall, in pixels. */
const A5 = 794;
/** A chat makes a tall picture small, so a picture is never much taller than a phone. A PDF can be longer. */
const LONGEST: Record<SendAs, number> = { Picture: 720, PDF: 1250 };
const SPARE = 90;
/** The empty line above the footer. */
const ABOVE_FOOTER = 16;

/** The paper as pages of the right length: copies of it, each with its own part. */
function cut(paper: HTMLElement, report: PrintReport, look: PrintLook, sendAs: SendAs): HTMLElement[] {
  const phone = look === 'Phone page';
  const longest = phone ? LONGEST[sendAs] : A5;
  const found = [...paper.querySelectorAll<HTMLElement>('[data-piece]')];
  const topOf = (element: HTMLElement) => element.getBoundingClientRect().top - paper.getBoundingClientRect().top;
  const under = ABOVE_FOOTER + paper.querySelector('footer')!.offsetHeight + parseFloat(getComputedStyle(paper).paddingBottom);
  const room = () => longest - topOf(found[0]!) - under;
  const first = room();
  const pieces = found.map((element) => ({
    top: topOf(element), bottom: topOf(element) + element.offsetHeight, keep: element.dataset.keep !== undefined, repeat: element.closest('table')?.tHead?.offsetHeight ?? 0,
  }));
  paper.dataset.next = '';
  const next = room();
  delete paper.dataset.next;
  const pages = pagesOf(pieces, [first, next], phone ? SPARE : 0);
  return pages.map(([from, to], i) => {
    const page = paper.cloneNode(true) as HTMLElement;
    page.querySelectorAll('[data-piece]').forEach((piece, at) => { if (at < from || at >= to) piece.remove(); });
    page.querySelectorAll('table, .paper-card').forEach((group) => { if (!group.querySelector('[data-piece]')) group.remove(); });
    if (i > 0) page.dataset.next = '';
    page.querySelector('.count')!.textContent = count(report, i + 1, pages.length);
    return page;
  });
}

/** The paper as files to send without the print window: a picture of each page, or one PDF with all of them. */
export async function reportFiles(report: PrintReport, business: PrintBusiness, look: PrintLook, sendAs: SendAs, fileName: string): Promise<File[]> {
  const { host, clean } = await draw(report, business, look, true);
  const sheets = document.createElement('div');
  sheets.className = host.className;
  document.body.append(sheets);
  try {
    const pages = cut(host.firstElementChild as HTMLElement, report, look, sendAs);
    sheets.append(...pages);
    const { getFontEmbedCSS, toCanvas } = await import('html-to-image');
    const fontEmbedCSS = await getFontEmbedCSS(sheets);
    const drawn = [];
    for (const page of pages) {
      const { width, height } = page.getBoundingClientRect();
      const canvas = await toCanvas(page, { pixelRatio: 3, backgroundColor: 'white', fontEmbedCSS });
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, sendAs === 'PDF' ? 'image/jpeg' : 'image/png', 0.92));
      if (!blob) throw new UserError('Could not prepare it.');
      drawn.push({ blob, canvas, width, height });
    }
    if (sendAs === 'Picture') return drawn.map(({ blob }, i) => new File([blob], `${fileName}${drawn.length > 1 ? `-${i + 1}` : ''}.png`, { type: 'image/png' }));
    // A5 is measured in points on paper; the phone page is as wide as a phone.
    const points = look === 'Phone page' ? 1 : 0.75;
    const pdf = picturePdf(await Promise.all(drawn.map(async ({ blob, canvas, width, height }) => ({
      jpeg: new Uint8Array(await blob.arrayBuffer()), pixels: { width: canvas.width, height: canvas.height }, width: Math.round(width * points), height: Math.round(height * points),
    }))));
    return [new File([pdf], `${fileName}.pdf`, { type: 'application/pdf' })];
  } finally { sheets.remove(); clean(); }
}
