/** The log ends echo the rings of the WoodYard mark. */
export default function YardArt() {
  return <svg viewBox="0 0 480 245" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"
    strokeLinecap="round" aria-hidden="true" className="w-full text-ring">
    <defs>
      <g id="pine">
        <path d="M0 0 -17 32 -9 30 -25 55 -14 53 -30 79 Q0 87 30 79 L14 53 25 55 9 30 17 32Z" />
        <path d="M0 24V103 M-10 45 0 52 10 45 M-16 66 0 75 16 66" />
      </g>
      <g id="log">
        <path d="M0 -30 94 -54a30 30 0 0 1 15 58L8 29Z" className="fill-hero-mid" />
        <path d="M14 -24 89 -43 M35 -10 111 -29 M58 1 99 -10 M16 15 40 9" />
        <circle r="30" className="fill-hero-mid" /><circle r="22" /><circle r="14" /><circle r="5" />
      </g>
    </defs>
    <g opacity=".45">
      <circle cx="316" cy="62" r="34" />
      <path d="M0 102 111 44 223 104 273 78 329 103 411 51 480 88 M0 133Q105 77 211 127T480 118 M0 150Q130 114 246 154T480 145" />
      <path d="M182 37q7 -2 13 5 3 -8 11 -9 M224 55q6 0 11 5 4 -7 12 -7" />
    </g>
    <use href="#pine" transform="translate(52 96) scale(.85)" />
    <use href="#pine" transform="translate(106 49) scale(1.45)" />
    <use href="#pine" transform="translate(426 91) scale(.95)" />
    <path d="M14 199H421 M90 215H370 M285 231H330" opacity=".6"/>
    <use href="#log" x="265" y="174"/><use href="#log" x="201" y="181"/><use href="#log" x="232" y="129"/>
  </svg>;
}
