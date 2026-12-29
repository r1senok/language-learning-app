import { Deck } from './CourseArt'

/** Decorative artwork uses no external images or global SVG IDs. */
function Sailboat() {
  return <g className="boat">
    <path d="M37 0v57" stroke="#357aaa" strokeWidth="3" strokeLinecap="round"/>
    <path d="M34 7C30 24 11 31 5 46h29z" fill="#fff"/>
    <path d="M41 16c2 11 4 22 0 30h25z" fill="#ffb02d"/>
    <path d="M39 0v10l13-5z" fill="#ff6c54"/>
    <path d="M0 51h70l-9 12H12z" fill="#296cb0"/>
    <path d="M0 51h70l-3 4H4z" fill="#fff"/>
  </g>
}

export function Sea() {
  return <svg className="card-sea" viewBox="0 0 400 124" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <g fill="#fff"><path d="M0 28c21-27 49-7 51 9 18-7 30 1 36 11H0zM327 47c2-9 11-14 19-11 0-19 31-25 38-5q10-2 16 4v12z"/></g>
    <g stroke="#74b9df" strokeWidth="3" strokeLinecap="round" fill="none">
      <path d="M111 42q9-1 13 6 2-9 10-10m-40-18q7 0 10 5 1-7 8-8"/>
    </g>
    <path fill="#bbe8fa" d="M-600 77H0q35-25 68-14t96 20q93 14 148-5t88-18H1000v64H-600z"/>
    <path fill="#84d6fc" d="M-600 90H0q80 11 169-2t231-6H1000v42H-600z"/>
    <g transform="translate(255 19)"><Sailboat/></g>
    <path d="M-600 95H-130q80 16 130 0t115 0 150-4 135 3 135 0H1000v30H-600z" fill="#53c1f6"/>
    <path d="M-600 112H-140q80 13 140 0t117-6 132-3 151 7 138 2H1000v12H-600z" fill="#33acec"/>
    <path d="M54 102h23m8 0h8m138-7h23m26-7h40m-23 12h16m6 0h6M175 114h14" stroke="#d4f7ff" strokeWidth="3" strokeLinecap="round"/>
  </svg>
}

export function Beacon() {
  return <svg className="beacon" viewBox="0 0 350 238" fill="none" aria-hidden="true">
    <circle cx="238" cy="122" r="95" fill="#ffffff" opacity=".39"/>
    <circle cx="163" cy="83" r="32" fill="#ffdc72"/>
    <path fill="white" d="M89 110a14 14 0 0 1 17-11 25 25 0 0 1 48 0 13 13 0 0 1 15 11zm196-49q3-13 16-11a19 19 0 0 1 36-2q8-2 13 2v11z"/>
    <path d="M69 70q11-1 15 5 1-9 10-11m7-21q10-1 13 4 1-8 9-9m189 62q9-2 12 4 1-8 9-10" stroke="#519ac0" strokeWidth="3.3" strokeLinecap="round"/>
    <path d="M10 183q91-17 153-15c77 3 98-30 187-32v102H0z" fill="#9be0ff"/>
    <path d="M0 203c97-40 116-6 191-18s115-11 159-30v83H0z" fill="#55c9fa"/>
    <g transform="translate(74 131) scale(.8)"><Sailboat/></g>
    <path d="M245 5v27" stroke="#235d8c" strokeWidth="4" strokeLinecap="round"/>
    <path d="M247 5q7-5 15 0t16-2l-4 16q-7 4-13 1t-14 1" fill="#ff6956"/>
    <path d="M219 76h52l14 110h-80z" fill="white"/>
    <path d="M214 111l4-29h54l4 29zm-8 59 4-31h70l4 31z" fill="#ff705d"/>
    <path d="M251 76h20l14 110h-37q19-19 3-110" fill="#224774" opacity=".14"/>
    <path d="M239 107v-9a6 6 0 0 1 12 0v9zm0 26v-9a6 6 0 0 1 12 0v9zm-4 52v-23a10 10 0 0 1 20 0v23z" fill="#24537c"/>
    <path d="M221 48h48v24h-48z" fill="#ffd465"/>
    <path className="beacon-light" d="M245 57l-100-20v40zm0 0 105-20v40z" fill="#fff9cd"/>
    <path d="M221 47v25m48-25v25m-32-25v25m16-25v25m-43-14v16m70-16v16m-70-14h70" stroke="#285886" strokeWidth="3"/>
    <path d="M212 47q33-45 66 0z" fill="#328bc4"/>
    <path d="M242 25q17-1 36 22h-16q-8-17-20-22" fill="#1e6ba2"/>
    <path d="M213 47h64m-67 27h70" stroke="#214f7c" strokeWidth="8" strokeLinecap="round"/>
    <path d="M149 222l12-24 29-8 14-15 47 7 28-10 42 17 29-7v56H141z" fill="#547d9c"/>
    <path d="M156 207q10-24 37-26 3-22 20-12 15 9 31 5t34-4q12-19 25-6c8-20 23-25 47-20v65q-64-23-98-17t-96 15" fill="#55bd93"/>
    <path d="M156 207q10-24 37-26 3-22 20-12 15 9 31 5t34-4q12-19 25-6 9-18 25-19-24 28-41 34-32 10-54 6t-76 21" fill="#98d976"/>
    <path d="M0 211q50-19 111-2t119 7 120 3v19H0z" fill="#28adee"/>
    <path d="M65 193h19m11 1h40m-29 7h12m60 21h41m11 0h10m52 8h21" stroke="#e4faff" strokeWidth="4" strokeLinecap="round"/>
  </svg>
}

export function Sparkles() {
  return <svg className="sparks" viewBox="0 0 160 110" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
    <path d="M17 16q2 13 13 15-11 2-13 16-2-14-14-16 12-2 14-15M139 55q2 13 13 15-11 2-13 16-2-14-14-16 12-2 14-15"/>
    <path d="M132 2q2 10 10 11-8 2-10 12-1-10-10-12 9-1 10-11M29 79q1 10 10 12-9 2-10 11-2-9-10-11 8-2 10-12" fill="#34bafc"/>
    <circle cx="8" cy="63" r="3" fill="#fb8265"/><circle cx="150" cy="40" r="3.5" fill="#67d1a2"/>
  </svg>
}

type Kind = 'deck' | 'flight' | 'book' | 'cup'
export function BadgeArt({ kind }: { kind: Kind }) {
  if (kind === 'deck') return <Deck/>
  return <svg viewBox="0 0 108 98" fill="none" aria-hidden="true">
    {kind === 'flight' ? <>
      <circle cx="54" cy="52" r="39" fill="#ded4ff"/>
      <path d="M8 82q20 16 19-1t-12-5q-2 11 14 9t27-24" stroke="#9572f2" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="3 9"/>
      <path d="M16 40 95 8q6-2 4 5L77 80q-2 6-7 3L49 67 34 78l-1-23-18-9q-5-3 1-6" fill="#9976ff"/>
      <path d="M33 55 95 12 47 63 34 78z" fill="#6a45c7"/>
      <path d="M46 64 96 12 42 58 34 78l15-11z" fill="#c6aeff"/>
      <path d="M60 70 48 61l47-49-33 53z" fill="#ae97ff"/>
    </> : kind === 'book' ? <g transform="rotate(10 54 49)">
      <rect x="18" y="12" width="72" height="78" rx="12" fill="#177b86"/>
      <path d="M31 60h56v25H31a10 10 0 0 1 0-20" fill="white"/>
      <path d="M44 76h42" stroke="#c3e6ee" strokeWidth="4"/>
      <path d="M19 76V22q0-12 12-12h53q6 0 6 6v48q0 5-6 5H30q-9 0-11 7" fill="#31ceae"/>
      <path d="M32 10q-13 0-13 13v53q2-7 13-7z" fill="#15aa99"/>
      <rect x="43" y="23" width="35" height="21" rx="5" fill="white"/>
      <path d="M51 34h18" stroke="#31ceae" strokeWidth="4" strokeLinecap="round"/>
      <path d="M58 70h16v23l-8-6-8 6" fill="#ffab31"/>
    </g> : <g strokeLinejoin="round">
      <path d="M38 20H13q-4 32 29 32M70 20h25q4 32-29 32" stroke="#ffa531" strokeWidth="9"/>
      <path d="M48 54h12l4 23H44z" fill="#ec8a21"/>
      <path d="M26 12h56v22q0 31-28 31T26 34z" fill="#ffc638"/>
      <path d="M73 12h9v22q0 31-28 31 23-7 19-53" fill="#ffac17"/>
      <rect x="22" y="6" width="64" height="10" rx="5" fill="#ffdc66"/>
      <path d="m54 20 6 11 13 2-10 10 2 13-11-7-12 7 3-13-10-10 13-2z" fill="#fffce5"/>
      <rect x="32" y="73" width="44" height="19" rx="6" fill="#285880"/>
      <rect x="41" y="78" width="26" height="8" rx="2" fill="#ffca42"/>
    </g>}
  </svg>
}

export function Award({ kind = 'cup' }: {kind?: Kind}) {
  return <div className="mini-award"><Sparkles/><BadgeArt kind={kind}/></div>
}

export function Milestones({ learning, learned }: {learning:number; learned:number}) {
  const badges = [
    { kind:'deck', title:'Первый шаг', detail:'Начни учить слово', earned:learning + learned > 0 },
    { kind:'flight', title:'Взлёт', detail:'Выучи одно слово', earned:learned >= 1 },
    { kind:'cup', title:'Десятка', detail:'Выучи 10 слов', earned:learned >= 10 },
  ] as const
  return <section className="milestones">
    <h2>Мои значки</h2>
    <ul>{badges.map(b => <li key={b.kind} data-earned={b.earned}>
      <BadgeArt kind={b.kind}/><b>{b.title}</b><span>{b.earned ? 'Получено' : b.detail}</span>
    </li>)}</ul>
  </section>
}

export function wordCount(n:number) {
  const ending = n % 10
  return n + ' ' + (n % 100 >= 11 && n % 100 <= 14 ? 'слов' : ending === 1 ? 'слово' : ending >= 2 && ending <= 4 ? 'слова' : 'слов')
}
