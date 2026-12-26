/** Drawings. They are decoration, so screen readers skip them. */

/** A medical cross made of livery squares. */
export function Logo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
      <rect width="36" height="36" rx="8" fill="#00664a" />
      <path d="M13.5 6h9v7.5H30v9h-7.5V30h-9v-7.5H6v-9h7.5z" fill="#ffd42e" />
      <path d="M13.5 13.5h9v9h-9z" fill="#00664a" />
    </svg>
  );
}

const SQUARES = Array.from({ length: 13 }, (_, n) => n);

/** An ambulance from the side, facing right. */
export function AmbulanceArt({ className = "", moving = true }: ArtProps) {
  const go = (name: string) => (moving ? name : "");
  return (
    <svg viewBox="0 0 240 124" aria-hidden="true" className={className}>
      <defs>
        <clipPath id="ambulance-side">
          <path d="M10 58h206l8 6v20H10z" />
        </clipPath>
      </defs>
      <ellipse cx="118" cy="114" rx="108" ry="5" fill="#000" opacity="0.28" />
      <g className={go("animate-suspension")}>
        <rect x="48" y="9" width="26" height="9" rx="3" fill="#3f8cff" />
        <rect
          x="48"
          y="9"
          width="26"
          height="9"
          rx="3"
          fill="#cfe3ff"
          className={go("animate-beacon")}
        />
        <rect x="150" y="17" width="20" height="8" rx="3" fill="#3f8cff" />
        <path
          d="M18 17h128a6 6 0 0 1 6 6v2h24c7 0 12 3 16 9l14 22 18 5c5 1 8 5 8 10v26a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V25a8 8 0 0 1 8-8z"
          fill="#fbfdfc"
        />
        <path d="M10 88h222v9a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="#c9d6d2" />
        <g clipPath="url(#ambulance-side)">
          {SQUARES.map((n) => (
            <g key={n}>
              <rect
                x={10 + n * 17}
                y="58"
                width="17"
                height="13"
                fill={n % 2 ? "#ffd42e" : "#00794f"}
              />
              <rect
                x={10 + n * 17}
                y="71"
                width="17"
                height="13"
                fill={n % 2 ? "#00794f" : "#ffd42e"}
              />
            </g>
          ))}
        </g>
        <path d="M160 32h15c5 0 8 2 11 6l11 18h-37z" fill="#17323d" />
        <path d="M166 35h8l-9 18h-3V39z" fill="#fff" opacity="0.18" />
        <path d="M154 26v74M108 22v78" stroke="#9fb2ad" strokeWidth="1.5" />
        <rect x="118" y="30" width="26" height="20" rx="3" fill="#17323d" />
        <path d="M52 26h11v8h8v11h-8v8H52v-8h-8V34h8z" fill="#c4201d" />
        <rect x="222" y="72" width="9" height="8" rx="2" fill="#fff3bf" />
        <rect x="9" y="66" width="4" height="12" rx="1" fill="#c4201d" />
        <path d="M30 102a21 21 0 0 1 42 0zM170 102a21 21 0 0 1 42 0z" fill="#10211f" />
      </g>
      {[51, 191].map((x) => (
        <g key={x} transform={`translate(${x} 101)`}>
          <circle r="16" fill="#1a2b31" />
          <g className={go("animate-wheel")}>
            <circle r="8.5" fill="#c9d6d2" />
            <path d="M-8 0H8M0-8V8" stroke="#5d7078" strokeWidth="2.5" />
          </g>
        </g>
      ))}
    </svg>
  );
}
type ArtProps = { className?: string; moving?: boolean };

/** One stretch of an old city at night: domes, arches and flat roofs. Drawn twice to loop. */
function Skyline({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path
        fill="#143038"
        d="M0 200v-70h40v-26h36v40h30v-60h14c0-14 9-20 18-24 9 4 18 10 18 24h14v52h34v-34h46v26h28v-52h10c0-20 13-28 26-34 13 6 26 14 26 34h10v52h36v-38h44v24h30v-44h50v60h36v-28h24c0-12 8-18 16-22 8 4 16 10 16 22h24v36h44v-52h40v40h36v65z"
      />
      <path
        fill="#1c4048"
        d="M0 200v-38h60v-16h44v22h52v-34h12c0-10 7-15 14-18 7 3 14 8 14 18h12v30h70v-20h48v26h64v-40h36v26h50v-18h12c0-9 6-13 12-16 6 3 12 7 12 16h12v26h56v-22h44v18h70v-14h60v36z"
      />
      <g fill="#ffd42e" opacity="0.7">
        {WINDOWS.map(([left, top]) => (
          <path key={`${left}-${top}`} d={`M${left} ${top}v-6a3 3 0 0 1 6 0v6z`} />
        ))}
      </g>
    </g>
  );
}
const WINDOWS = [
  [52, 122],
  [84, 160],
  [118, 100],
  [152, 100],
  [168, 176],
  [214, 134],
  [262, 122],
  [296, 118],
  [320, 118],
  [346, 170],
  [398, 118],
  [452, 126],
  [500, 118],
  [548, 142],
  [590, 164],
  [628, 116],
  [660, 150],
];

const STARS = [
  [6, 14],
  [15, 30],
  [27, 9],
  [38, 24],
  [52, 12],
  [63, 33],
  [74, 8],
  [83, 22],
  [94, 13],
];

/** An ambulance crossing the city at night. */
export function NightDrive({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${className}`}>
      {STARS.map(([left, top]) => (
        <span
          key={left}
          className="absolute size-0.5 rounded-full bg-white/60"
          style={{ left: `${left}%`, top: `${top}%` }}
        />
      ))}
      <svg
        aria-hidden="true"
        viewBox="0 0 1492 200"
        preserveAspectRatio="xMinYMax slice"
        className="absolute bottom-[18%] left-0 h-[70%] w-[200%] animate-skyline"
      >
        <Skyline x={0} />
        <Skyline x={746} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-[18%] bg-[#0d1f26]">
        <div className="absolute inset-y-0 left-0 -right-20 flex animate-road items-center">
          <div className="h-1 w-full bg-[repeating-linear-gradient(90deg,#ffd42e_0_40px,transparent_40px_80px)] opacity-60" />
        </div>
      </div>
      <AmbulanceArt className="absolute bottom-[7%] left-1/2 h-[46%] -translate-x-1/2" />
    </div>
  );
}
