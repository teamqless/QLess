// Original two-colour campus illustration. The sample stub is decorative.
const series = (length: number) => Array.from({ length }, (_, i) => i)
function Campus() {
  return (
    <g stroke="#182957" strokeWidth="1.6" fill="#e4ecff" strokeLinejoin="round">
      <circle cx="266" cy="99" r="67" stroke="none" fill="#ff9954" />
      <g fill="none">
        <path d="M26 101h111M19 106h80M76 67h52M58 71h83M303 61h49M290 65h78" />
        {[
          [69, 39],
          [112, 56],
          [317, 72],
          [92, 30],
        ].map(([x, y]) => (
          <path key={x} transform={'translate(' + x + ' ' + y + ')'} d="M-11 -3Q-4 -3 0 3Q3 -3 10 -5" />
        ))}
      </g>
      <rect x="25" y="143" width="350" height="79" />
      <path d="M19 143l13-25H368l13 25z" fill="url(#hatch)" />
      {series(14).map((i) => (
        <g key={i} transform={'translate(' + (33 + 24 * i) + ' 149)'}>
          <path d="M0 24V7a7 7 0 0 1 14 0V24Z M0 66V43a7 7 0 0 1 14 0V66Z" fill="#182957" />
          <path d="M7 5v20M7 40v26M0 11H14M0 48h14" strokeWidth="1" stroke="#e4ecff" />
        </g>
      ))}
      <path d="M20 177H380v4H20zM20 142H380v4H20z" />
      <path d="M165 154V65h70v89Z" />
      <path d="M210 65H235V146H210Z" fill="url(#hatch)" />
      <path d="M160 66V60H240V66Z M165 60Q165 30 200 19Q235 30 235 60Z M200 20V2" />
      <path
        d="M173 59Q173 31 200 20Q183 43 184 59M228 59Q225 30 200 20Q212 36 212 59M200 20V60"
        fill="none"
      />
      <path d="M200 2l24 5-24 6z" fill="#182957" />
      <circle cx="200" cy="94" r="21" />
      <circle cx="200" cy="94" r="17" />
      <path d="M200 81V94L209 100" strokeWidth="3" />
      <path d="M158 120H242v7H158zM123 158L200 118L277 158Z M120 158H280V165H120Z M145 153L200 126L255 153Z" />
      <path d="M126 165H274V218H126Z" fill="#182957" />
      {series(6).map((i) => (
        <path
          key={i}
          transform={'translate(' + (128 + i * 27) + ' 166)'}
          d="M-3 0H13V5H10L11 44H14V50H-4V44H-1L0 5H-3ZM6 6V44"
        />
      ))}
      <path d="M115 217H285V223H115Z M100 223H300V229H100Z" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(400 0) scale(-1 1)' : ''}>
          {series(5).map((j) => (
            <g
              key={j}
              transform={'translate(' + (15 + j * 16) + ' ' + (112 + (j % 3) * 16 + j * 3) + ')'}
            >
              <path d="M0 83Q-21 78 -11 46Q-15 16 0 0Q15 16 11 48Q22 76 0 83" fill="#182957" />
              <path d="M0 97V21M0 68L8 55M0 50L-6 37" stroke="#e4ecff" fill="none" strokeWidth="1" />
            </g>
          ))}
          <path d="M0 217Q27 184 58 211Q77 192 109 226H0Z" fill="#182957" />
        </g>
      ))}
      <path d="M0 228H400M43 234H363M82 240H297" />
    </g>
  )
}
function Code() {
  return (
    <g fill="#182957">
      {series(58).map((i) => (
        <rect key={i} x={i * 4} y="0" width={[1, 3, 2, 1, 2, 3, 1][(i * 5 + (i % 3)) % 7]} height="43" />
      ))}
    </g>
  )
}
export default function Tickets() {
  return (
    <svg
      viewBox="0 0 640 510"
      className="tickets"
      role="img"
      aria-label="Illustrated campus festival tickets with a clock tower, sunset and perforated admission stub"
    >
      <defs>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#bbcefb" />
          <path d="M0 4L4 0" stroke="#182957" strokeWidth="1.3" />
        </pattern>
        <path
          id="ticket"
          d="M10 0H402a11 11 0 0 0 22 0H520Q530 0 530 10V149a16 16 0 0 0 0 32V320Q530 330 520 330H424a11 11 0 0 0-22 0H10Q0 330 0 320V181a16 16 0 0 0 0-32V10Q0 0 10 0"
        />
      </defs>
      <g transform="translate(110 20) rotate(12)" className="ticket">
        <use href="#ticket" fill="#ff9954" />
        <rect x="14" y="14" width="502" height="302" fill="none" stroke="currentColor" />
        <text x="30" y="48" fontWeight="800" fontSize="20" letterSpacing="4">
          QLess / ADMIT ONE
        </text>
        <path d="M412 11V319" stroke="currentColor" strokeDasharray="5 4" />
        <g transform="translate(491 42) rotate(90)">
          <Code />
        </g>
      </g>
      <g transform="translate(27 136) rotate(-9)" className="ticket">
        <use href="#ticket" fill="#c8dafd" />
        <path d="M413 12V318" stroke="#182957" strokeWidth="2" strokeDasharray="6 5" />
        <text x="26" y="37" fontSize="17" letterSpacing="3" fontWeight="750">
          QLESS
        </text>
        <text x="389" y="37" textAnchor="end" fontSize="14" letterSpacing="2">
          EVENT PASS
        </text>
        <path d="M24 50H390M24 269H390" stroke="#182957" strokeWidth="2" />
        <g transform="translate(31 54) scale(.88)">
          <Campus />
        </g>
        <text x="24" y="310" fontFamily="Fraunces, Georgia, serif" fontWeight="650" fontSize="38">
          Campus Fest
        </text>
        <text x="390" y="306" textAnchor="end" fontSize="15" letterSpacing="2" fontWeight="700">
          GATE 01
        </text>
        <g transform="translate(499 29) rotate(90)">
          <text fontSize="15" fontWeight="700" letterSpacing="4">
            ADMIT ONE
          </text>
          <text x="270" textAnchor="end" fontSize="14">
            Nº 02418
          </text>
          <g transform="translate(0 16) scale(1.16 1)">
            <Code />
          </g>
        </g>
      </g>
    </svg>
  )
}
