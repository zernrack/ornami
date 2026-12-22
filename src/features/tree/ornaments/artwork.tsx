import { palette, type Finish, type Palette } from "./finish";
import type { Ornament } from "./catalog";

// Small vector counterparts keep the picker independent of the WebGL camera.
export function Artwork({
  item,
  finish,
  wrap,
}: {
  item: Ornament;
  finish?: Finish;
  wrap?: Palette;
}) {
  const { color, trim } = palette(wrap ?? item, finish);
  return (
    <svg
      viewBox="0 0 64 64"
      className="size-10 shrink-0 sm:size-12 lg:size-16"
      aria-hidden
    >
      <ellipse cx="32" cy="59" rx="18" ry="3" fill="#754019" opacity=".1" />
      <circle
        cx="32"
        cy="9"
        r="6"
        fill="none"
        stroke="#b6731d"
        strokeWidth="2"
      />
      {item.id === "bauble" && (
        <>
          <rect x="24" y="11" width="16" height="10" fill={trim} rx="2" />
          <circle cx="32" cy="37" r="22" fill="#972124" />
          <circle cx="30" cy="35" r="20" fill={color} />
          <path d="M10 34Q32 42 54 34V39Q32 47 10 39Z" fill={trim} />
          <ellipse
            cx="23"
            cy="25"
            rx="6"
            ry="3"
            transform="rotate(-35 23 25)"
            fill="#ffb6a2"
          />
        </>
      )}
      {item.id === "bell" && (
        <>
          <circle cx="32" cy="51" r="8" fill="#ac611b" />
          <path
            d="M8 49C19 39 9 15 32 14C55 15 45 39 56 49Q32 59 8 49"
            fill={color}
          />
          <path d="M32 14C55 15 45 39 56 49L44 52Q38 20 32 14" fill="#dc841c" />
          <path
            d="M15 40Q32 45 49 40"
            stroke={trim}
            fill="none"
            strokeWidth="4"
          />
          <path
            d="M23 34Q23 26 27 24"
            stroke="#fff1bc"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M32 14Q11 -5 16 17Q18 23 32 14Q53 -5 48 17Q46 23 32 14"
            fill={trim}
          />
        </>
      )}
      {item.id === "gift" && (
        <>
          <path
            d="M32 19C0 16 24 -7 32 19C64 16 40 -7 32 19"
            fill="none"
            stroke={trim}
            strokeWidth="5"
          />
          <rect x="11" y="24" width="42" height="33" rx="3" fill={color} />
          <rect x="7" y="18" width="50" height="14" rx="3" fill={color} />
          {finish?.pattern === "stripes" && (
            <path d="M11 43h42M11 50h42" stroke={trim} strokeWidth="2.5" />
          )}
          {finish?.pattern === "diamonds" && (
            <path d="M20 41l6 6-6 6-6-6ZM44 41l6 6-6 6-6-6Z" fill={trim} />
          )}
          <path d="M32 18V57M11 35H53" stroke={trim} strokeWidth="7" />
        </>
      )}
      {item.id === "parol" && (
        <>
          <path
            d="M19 38L10 60L16 57L20 62L24 39M45 38L54 60L48 57L44 62L40 39"
            fill={trim}
          />
          <circle
            cx="32"
            cy="29"
            r="22"
            stroke="#b97718"
            strokeWidth="3"
            fill="#fff3bf"
          />
          <path
            d="M32 3L39 21L59 22L43 34L49 53L32 42L15 53L21 34L5 22L25 21Z"
            stroke={trim}
            strokeWidth="2"
            fill={color}
          />
          <path
            d="M32 29V4L39 21ZM32 29L58 22L43 34ZM32 29L48 52L32 42ZM32 29L16 52L21 34ZM32 29L6 22L25 21Z"
            fill={trim}
          />
        </>
      )}
      {item.id === "envelope" && (
        <>
          <path d="M32 12V20" stroke="#b6731d" strokeWidth="2" />
          <rect
            x="5"
            y="17"
            width="54"
            height="38"
            rx="4"
            fill="#f7ce84"
            stroke="#bd7725"
            strokeWidth="2"
          />
          <path
            d="M6 53L32 31L58 53M6 19L32 40L58 19"
            stroke="#bd7725"
            strokeWidth="2"
            fill={color}
          />
          <circle cx="32" cy="38" r="8" fill={trim} />
          <path d="M32 43C21 34 31 33 32 37C33 33 43 34 32 43" fill={color} />
        </>
      )}
      {item.id === "bibingka" && (
        <>
          <path
            fill={trim}
            d="M32 8 44 13 55 21 59 35 53 49 44 57 30 60 15 55 6 44 5 28 16 14Z"
          />
          <circle cx="32" cy="34" r="22" fill="#b36227" />
          <circle cx="32" cy="33" r="20" fill={color} />
          {[0, 120, 240].map((a) => (
            <g key={a} transform={`rotate(${a} 32 33)`}>
              <ellipse cx="32" cy="23" rx="7" ry="5" fill="#fff7da" />
              <circle cx="32" cy="23" r="3" fill="#d75820" />
            </g>
          ))}
        </>
      )}
      {item.id === "puto-bumbong" && (
        <g transform="rotate(-8 32 34)">
          <rect x="9" y="11" width="46" height="46" rx="6" fill={trim} />
          {[19, 32, 45].map((x) => (
            <g key={x}>
              <rect
                x={x - 6}
                y="14"
                width="12"
                height="40"
                rx="5"
                fill={color}
                stroke="#713895"
              />
              <path
                d={`M${x - 3} 21l6 2m-6 8 6-3m-6 10 6 2m-6 8 6-3`}
                stroke="#fff3d7"
                strokeWidth="2.6"
              />
            </g>
          ))}
          <rect
            x="28"
            y="25"
            width="11"
            height="9"
            rx="2"
            fill="#ffc843"
            transform="rotate(-18 32 29)"
          />
        </g>
      )}
      {item.id === "capiz-star" && (
        <>
          <circle
            cx="32"
            cy="33"
            r="21"
            fill="none"
            stroke="#b57a29"
            strokeWidth="2"
          />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`rotate(${45 * i} 32 33)`}>
              <path
                d={
                  i % 2
                    ? "M32 33 26 19 32 9 38 19Z"
                    : "M32 33 26 19 32 4 38 19Z"
                }
                fill={color}
                stroke="#ae772a"
                strokeWidth="1.5"
              />
              <path
                d={i % 2 ? "M32 33V10L37 19Z" : "M32 33V6L37 19Z"}
                fill={trim}
              />
            </g>
          ))}
          <circle cx="32" cy="33" r="4" fill="#ffcd62" />
        </>
      )}
      {item.id === "cookie" && (
        <>
          <circle cx="32" cy="34" r="25" fill={color} />
          <circle
            cx="32"
            cy="33"
            r="20"
            fill={finish?.color ? color : "#dc8b43"}
            stroke={trim}
            strokeWidth="3"
          />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle
              key={a}
              transform={`rotate(${a} 32 33)`}
              cx="32"
              cy="20"
              r="3.5"
              fill="#623722"
            />
          ))}
          <circle cx="32" cy="33" r="5" fill={trim} />
        </>
      )}
    </svg>
  );
}
