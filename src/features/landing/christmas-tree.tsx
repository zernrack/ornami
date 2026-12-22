"use client";
import { useLanguage } from "@/features/i18n/language";
import { Pause, Play } from "lucide-react";
import styles from "./tree.module.css";

const stars = [
  [-202,163,15],[152,82,10],[-123,68,8],[210,231,18],[-242,313,10],
  [247,367,9],[-146,219,6],[138,161,7],[-68,113,5],[85,54,5],
  [-257,438,6],[185,311,5],[-192,261,4],[244,153,4],
];

function Garland({ width, y }: { width: number; y: number }) {
  const count = Math.round(width / 13);
  return (
    <g transform={`translate(0 ${y})`}>
      <path d={`M-${width} 0 Q0 76 ${width} 0`} fill="none" stroke="#efbc62" strokeWidth="2" />
      {Array.from({ length: count + 1 }, (_, i) => {
        const t = 2 * i / count - 1;
        return (
          <g key={i} transform={`translate(${(width*t).toFixed(2)} ${(38*(1-t*t)).toFixed(2)})`}>
            <circle r="19" fill="url(#light)" className={styles.twinkle} style={{ animationDelay: `-${i%5 * 0.7}s` }} />
            <circle r="4" fill="#fff8bb" />
          </g>
        );
      })}
    </g>
  );
}

export function ChristmasTree() {
  const { tr } = useLanguage();

  return (
    <div className={`${styles.scene} relative mx-auto w-full max-w-xl`}>
      <svg viewBox="-300 0 600 600" role="img" aria-label={tr("A Filipino parol lights up a Christmas tree hung with sealed letters and golden lights.")}>
        <defs>
          <linearGradient id="pine" x2="0.3" y2="1">
            <stop stopColor="#217459" />
            <stop offset="1" stopColor="#063d32" />
          </linearGradient>
          <radialGradient id="light">
            <stop stopColor="#fffbc1" />
            <stop offset=".36" stopColor="#ffbe36" stopOpacity=".6" />
            <stop offset="1" stopColor="#ffb526" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="berry" cx=".3" cy=".25" r=".76">
            <stop stopColor="#ff8060" />
            <stop offset=".55" stopColor="#db3827" />
            <stop offset="1" stopColor="#8e171b" />
          </radialGradient>
          <path id="branch" d="M0 -225 Q-92 -47 -218 -10 Q-198 18 -140 5 Q-112 39 -58 18 Q0 56 58 18 Q112 39 140 5 Q198 18 218 -10 Q92 -47 0 -225Z" />
          <g id="layer">
            <use href="#branch" y="9" fill="#062f26" />
            <use href="#branch" fill="url(#pine)" />
            <path d="M-195 -8 Q-145 -18 -90 -71 Q-124 -17 -195 -8 M195 -8 Q145 -18 90 -71 Q124 -17 195 -8 M-69 5 Q-21 -23 0 -85 Q-4 -18 -69 5" fill="#64a773" opacity=".36" />
          </g>
          <g id="ball">
            <rect x="-6" y="-21" width="12" height="9" rx="2" fill="#ffc763" />
            <circle r="17" fill="url(#berry)" />
            <ellipse cx="-6" cy="-7" rx="4" ry="3" fill="#fff2d0" />
          </g>
          <g id="letter">
            <path d="M0 0v23" stroke="#fdcf78" strokeWidth="2" />
            <rect x="-29" y="20" width="58" height="40" rx="4" fill="#fff1ce" />
            <path d="M-28 58 0 36 28 58 M-28 22 0 43 28 22" stroke="#da994c" strokeWidth="2" fill="#ffdf9f" />
            <path d="M0 49C-19 37 -5 31 0 37C5 31 19 37 0 49" fill="#b52222" />
          </g>
          <g id="gift">
            <rect x="-46" y="-71" width="92" height="71" rx="5" />
            <path d="M-46 -50h92" stroke="#431812" strokeOpacity=".22" strokeWidth="6" />
            <rect x="-51" y="-75" width="102" height="22" rx="4" />
            <path d="M0 -75 Q-44 -107 -29 -82 Q-26 -76 0 -75 Q44 -107 29 -82 Q26 -76 0 -75" fill="none" stroke="#ffcf6d" strokeWidth="6" />
            <path d="M0 -75V0" stroke="#ffcf6d" strokeWidth="15" />
          </g>
        </defs>
        <ellipse cy="552" rx="225" ry="25" fill="#d6a950" opacity=".2" />
        {stars.map(([x,y,r],i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
            <path d="M0 -1.5Q.1 -.1 1 0Q.1 .1 0 1.5Q-.1 .1 -1 0Q-.1 -.1 0 -1.5" fill="#d4932d" className={styles.twinkle} style={{ animationDelay: `-${i*.47}s` }} />
          </g>
        ))}
        <path d="M-31 480h62v74h-62z" fill="#854426" />
        <use href="#layer" transform="translate(0 465) scale(1.07 1)" />
        <use href="#layer" transform="translate(0 365) scale(.87 .9)" />
        <use href="#layer" transform="translate(0 267) scale(.65 .77)" />
        <use href="#layer" transform="translate(0 180) scale(.43 .5)" />
        <Garland width={55} y={156} />
        <Garland width={101} y={242} />
        <Garland width={141} y={334} />
        <Garland width={175} y={429} />
        {[[0,142],[-61,214],[71,229],[-36,316],[96,313],[-124,401],[41,408],[133,403]].map(([x,y],i) => (
          <use key={x} href="#ball" transform={`translate(${x} ${y}) scale(${i%2 ? .87 : 1})`} />
        ))}
        {[[-6,187],[-87,268],[44,275],[-61,366],[114,360]].map(([x,y],i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className={styles.swing} style={{ animationDelay: `-${i*1.8}s` }}>
              <use href="#letter" />
            </g>
          </g>
        ))}
        <circle cy="66" r="66" fill="url(#light)" className={styles.twinkle} />
        <image href="/parol.svg" x="-48" y="13" width="96" height="112" />
        <use href="#gift" transform="translate(-113 552) scale(1.1)" fill="#b32326" />
        <use href="#gift" transform="translate(95 554) scale(1.24 1)" fill="#dd432d" />
        <use href="#gift" transform="translate(-41 570) scale(.88 .76)" fill="#13735c" />
        <use href="#gift" transform="translate(165 563) scale(.64)" fill="#18604b" />
      </svg>
      <label className="absolute right-0 bottom-0 grid size-11 cursor-pointer place-items-center rounded-full border bg-background has-focus-visible:ring-2 motion-reduce:hidden">
        <input type="checkbox" className="peer sr-only" aria-label={tr("Pause tree animation")} />
        <Pause aria-hidden size={18} className="peer-checked:hidden" />
        <Play aria-hidden size={18} className="hidden peer-checked:block" />
      </label>
    </div>
  );
}
