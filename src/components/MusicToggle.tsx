"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./MusicToggle.module.css";

/** Bande son, coupée par défaut. Rien n'est téléchargé tant qu'on n'appuie pas. */
export function MusicToggle() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => () => audio.current?.pause(), []);

  const fade = (el: HTMLAudioElement, to: number, ms: number) => {
    const from = el.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      el.volume = from + (to - from) * k;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  async function toggle() {
    if (!audio.current) {
      audio.current = new Audio("/audio/santtana.mp3");
      audio.current.loop = true;
      audio.current.volume = 0;
    }
    const el = audio.current;
    if (on) {
      fade(el, 0, 500);
      window.setTimeout(() => el.pause(), 500);
      setOn(false);
      return;
    }
    try {
      await el.play();
      fade(el, 0.55, 900);
      setOn(true);
    } catch {
      setOn(false);
    }
  }

  return (
    <button type="button" className={`${styles.toggle}${on ? ` ${styles.on}` : ""}`} onClick={toggle} aria-pressed={on}
      aria-label={on ? "Couper la bande son" : "Activer la bande son"}>
      <span className={styles.bars} aria-hidden="true"><span /><span /><span /><span /></span>
      Son
    </button>
  );
}
