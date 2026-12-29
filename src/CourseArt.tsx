import { useEffect, useState } from 'react'

const drawings = {
  course: <><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16" /></>,
  train: <path d="m4 10-2 2 1 1-1 1 8 8 1-1 1 1 2-2-10-10Zm6 4 5-5m-4 9 6-6m-7-8 2-2 1 1 1-1 8 8-1 1 1 1-2 2L10 4Z" />,
  words: <path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15" />,
  user: <><circle cx="12" cy="8" r="4.3" /><path d="M4 21q0-7 8-7t8 7"/></>,
  next: <path d="m9 6 6 6-6 6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  list: <><path d="M8 5h13M8 12h13M8 19h13"/><path d="M3 5h.1M3 12h.1M3 19h.1" strokeWidth="3.3"/></>,
  route: <><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 18h9a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h9"/></>,
  play: <path d="M6 4q0-3 3-1l12 8q1 1 0 2L9 21q-3 2-3-1Z" stroke="none" fill="currentColor"/>,
  trophy: <><path d="M6 4h12v5c0 10-12 10-12 0ZM6 6H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v4m-4 0h8"/></>,
  sound: <path d="M3 9h4l5-4v14l-5-4H3zm13 0q2 3 0 6m3-9q5 6 0 12"/>,
  done: <path d="m4 12 5 5 11-11" strokeWidth="3"/>,
  plus: <path d="M5 12h14M12 5v14"/>,
  refresh: <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>,
  star: <path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.4-6 3.4 1-7-5-5 7-1z"/>,
}

export function Glyph({ name }: { name: keyof typeof drawings }) {
  return <svg className="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[name]}</svg>
}

export function Coast() {
  const [greeting, setGreeting] = useState(0)
  useEffect(() => {
    if (!greeting) return
    const timer = window.setTimeout(() => setGreeting(0), 1800)
    return () => window.clearTimeout(timer)
  }, [greeting])
  return <div className="coast">
    <img className="coast__view" src="/tallinn.svg" alt="" />
    <button type="button" className="coast__pup" aria-label="Поздороваться с Такку"
      onClick={() => setGreeting(value => value + 1)}>
      <img src="/traveler.svg" alt="" />
      <span role="status" lang="et">{greeting > 0 && <b key={greeting}>Tere!</b>}</span>
    </button>
  </div>
}

export function Avatar() {
  return <span className="pup-avatar" aria-hidden="true"><img src="/traveler.svg" alt="" /></span>
}

export function Deck() {
  return <svg viewBox="0 0 108 98" fill="none" className="word-deck" aria-hidden="true">
    <g transform="rotate(-16 50 50)">
      <rect x="14" y="12" width="57" height="73" rx="10" fill="#ec993a"/>
      <rect x="14" y="8" width="57" height="73" rx="10" fill="#ffbf3f"/>
      <path d="M25 25h34m-34 9h21" stroke="#fff1bc" strokeWidth="5" strokeLinecap="round"/>
    </g>
    <g transform="rotate(12 60 50)">
      <rect x="33" y="17" width="58" height="73" rx="10" fill="#298ad9"/>
      <rect x="33" y="13" width="58" height="73" rx="10" fill="#43b6ff"/>
      <path d="M43 69h36M44 76h22" stroke="#86d5ff" strokeWidth="4" strokeLinecap="round"/>
      <path d="M50 56 60 32h3l10 24m-19-7h15" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="56" cy="24" r="3" fill="white"/><circle cx="66" cy="24" r="3" fill="white"/>
    </g>
  </svg>
}

export function Pines() {
  return <svg className="pines" viewBox="0 0 132 95" aria-hidden="true">
    <ellipse cx="70" cy="82" rx="57" ry="7" fill="#ddf4e3"/>
    {[{ x: 39, y: 82, size: .73 }, { x: 77, y: 82, size: 1 }].map(({ x, y, size }, index) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        <rect x="-4" y="-25" width="8" height="25" fill="#c59b75" rx="3"/>
        <path d="M-27-23-15-41h-3q-6 0-3-5l11-16h-3q-4 0-2-4L-3-84q3-5 6 0l13 18q3 4-2 4h-3l11 16q3 5-3 5h-3l12 18q4 6-4 6h-48q-7 0-3-6" fill={index ? '#86d5b9' : '#b4e6a3'}/>
        <path d="M0-85 16-65q2 3-2 3h-3l11 16q3 5-3 5h-3l12 18q4 6-4 6H0" fill="#459f91" opacity=".22"/>
      </g>)}
    <path d="M84 81q-4-12 9-12 7-20 21-4 13-1 13 16" fill="#bce9a5"/>
    <path d="M14 83q-10-9 0-6 3-14 7-1 14-7 3 7" fill="#79c9a7"/>
    <g fill="#ffd261"><circle cx="109" cy="73" r="3"/><circle cx="100" cy="78" r="2"/><circle cx="114" cy="84" r="2"/></g>
  </svg>
}
