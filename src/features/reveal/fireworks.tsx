import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import { Sparkles } from "lucide-react";
import { useLanguage } from "../i18n/language";
import styles from "./fireworks.module.css";

const preference = "ornami-fireworks";
const Celebration = createContext<{ on: boolean; toggle: () => void } | null>(
  null,
);
type Clock = { revealAt: string; serverNow: number };

export function ChristmasDay({
  tree,
  children,
}: {
  tree?: Clock;
  children: ReactNode;
}) {
  const [day, setDay] = useState<string>();
  const [motion, setMotion] = useState(false);
  const [on, setOn] = useState(true);
  const server = tree?.serverNow;
  const reveal = tree?.revealAt;
  useEffect(() => {
    if (!reveal || server === undefined || !Number.isFinite(server)) return;
    // Christmas Day in Manila runs from 16:00 UTC on Dec 24 to 16:00 UTC on Dec 25.
    const year = new Date(Date.parse(reveal) + 8 * 3600000).getUTCFullYear();
    const start = Date.UTC(year, 11, 24, 16);
    const end = start + 86400000;
    const baseline = performance.now() - server;
    let timer: number;
    function sync() {
      clearTimeout(timer);
      const now = performance.now() - baseline;
      setDay(now >= start && now < end ? reveal : undefined);
      const delay = (now < start ? start : end) - now;
      if (delay > 0)
        timer = window.setTimeout(sync, Math.min(2147483647, Math.ceil(delay)));
    }
    timer = window.setTimeout(sync, 0);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [server, reveal]);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      setMotion(!media.matches);
      try {
        setOn(localStorage.getItem(preference) !== "off");
      } catch {
        /* In-memory preference only. */
      }
    }
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const active = !!reveal && day === reveal && motion;
  function toggle() {
    setOn(!on);
    try {
      localStorage.setItem(preference, on ? "off" : "on");
    } catch {
      // Keep the in-memory preference when browser storage is blocked.
    }
  }
  return (
    <Celebration value={active ? { on, toggle } : null}>{children}</Celebration>
  );
}

export function FireworksControls({ welcome = false }: { welcome?: boolean }) {
  const { tr } = useLanguage();
  const controls = useContext(Celebration);
  if (!controls) return null;
  return (
    <>
      {welcome && (
        <span className="font-heading text-lg italic text-primary">
          Maligayang Pasko!
        </span>
      )}
      <button
        type="button"
        aria-label={tr("Fireworks")}
        aria-pressed={controls.on}
        className="inline-flex min-h-11 items-center gap-1 rounded-full border border-gold bg-background px-3 text-sm font-semibold focus-visible:outline-primary"
        onClick={controls.toggle}
      >
        <Sparkles aria-hidden size={16} />
        {tr(controls.on ? "Fireworks on" : "Fireworks off")}
      </button>
    </>
  );
}

function Burst({
  raysId,
  right,
  delay,
  red,
}: {
  raysId: string;
  right: boolean;
  delay: number;
  red: boolean;
}) {
  return (
    <svg
      className={styles.burst}
      viewBox="-50 -50 100 100"
      style={{
        left: right ? "82%" : "18%",
        top: red ? "var(--height,34%)" : "var(--height,19%)",
        animationDelay: delay + "ms",
        color: red ? "#c73238" : "#13846b",
      }}
    >
      <use href={"#" + raysId} />
    </svg>
  );
}

export function Fireworks({ gift = false }: { gift?: boolean }) {
  const enabled = useContext(Celebration)?.on;
  return enabled ? <Show gift={gift} /> : null;
}

const opening = [0, 640, 1690, 2470, 3650, 4500, 5530, 6500];
function Show({ gift }: { gift: boolean }) {
  const raysId = useId();
  const [finished, setFinished] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (gift) return;
    let timer: number;
    function schedule() {
      timer = window.setTimeout(
        () => {
          if (!document.hidden) {
            setFinished(false);
            setRound((n) => n + 1);
          }
          schedule();
        },
        30000 + Math.random() * 30000,
      );
    }
    schedule();
    return () => clearTimeout(timer);
  }, [gift]);
  const delays = gift ? [0, 180] : round ? [0, 510] : opening;
  if (finished) return null;
  return (
    <div
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget.lastElementChild)
          setFinished(true);
      }}
      key={round}
      aria-hidden="true"
      data-fireworks={gift ? "gift" : round ? "repeat" : "opening"}
      className={gift ? styles.gift : styles.sky}
    >
      <svg width="0" height="0" className="absolute">
        <defs>
          <g id={raysId}>
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 30})`}>
                <path
                  d="M0 -14 Q1 -25 0 -34"
                  fill="none"
                  stroke={i % 2 ? "currentColor" : "#d98a19"}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M0 -39 L1 -42 L4 -43 L1 -44 L0 -48 L-1 -44 L-4 -43 L-1 -42Z"
                  fill={i % 2 ? "#ffce57" : "currentColor"}
                />
                <circle
                  cx="6"
                  cy="-23"
                  r="1.7"
                  fill="#fff9df"
                  stroke="#e4aa42"
                  strokeWidth=".6"
                />
              </g>
            ))}
          </g>
        </defs>
      </svg>
      {delays.map((delay, i) => (
        <Burst
          raysId={raysId}
          key={delay}
          delay={delay}
          right={!!(i % 2)}
          red={!!((i + Math.floor(i / 2)) % 2)}
        />
      ))}
    </div>
  );
}
