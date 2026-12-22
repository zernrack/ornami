"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const key = "ornami-sound";
const controls =
  'button, a[href], summary, [role="button"], [role="option"], [role="tab"], [role="radio"], input[type="submit"]';

export function SoundToggle({ label }: { label: string }) {
  const [enabled, setEnabled] = useState(true);
  const audio = useRef<AudioContext | null>(null);

  function chime() {
    try {
      // Start within the gesture. No audio download, autoplay or render loop.
      const context = (audio.current ??= new AudioContext());
      if (context.state !== "running") void context.resume().catch(() => {});
      const start = context.currentTime;
      const bell = context.createOscillator();
      const gain = context.createGain();
      bell.frequency.value = 880;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
      bell.connect(gain).connect(context.destination);
      bell.onended = () => {
        bell.disconnect();
        gain.disconnect();
      };
      bell.start(start);
      bell.stop(start + 0.14);
    } catch {
      // Audio may be unavailable or blocked. Never interrupt the action.
    }
  }

  useEffect(() => {
    function sync() {
      try {
        setEnabled(localStorage.getItem(key) !== "off");
      } catch {
        /* Session only. */
      }
    }
    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", sync);
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    function play(event: Event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // Native choices fire change as well as click. Play only on a committed choice.
      const control =
        event.type === "change"
          ? target.closest(
              'select, input[type="radio"], input[type="checkbox"]',
            )
          : target.closest(controls);
      if (
        control &&
        !control.matches(
          ':disabled, [aria-disabled="true"], [data-sound-toggle]',
        )
      )
        chime();
    }
    document.addEventListener("click", play, true);
    document.addEventListener("change", play, true);
    return () => {
      document.removeEventListener("click", play, true);
      document.removeEventListener("change", play, true);
    };
  }, [enabled]);

  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      data-sound-toggle=""
      aria-label={label}
      aria-pressed={enabled}
      className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted focus-visible:outline-primary"
      onClick={() => {
        if (!enabled) chime();
        setEnabled(!enabled);
        try {
          localStorage.setItem(key, enabled ? "off" : "on");
        } catch {
          /* Session only. */
        }
      }}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
