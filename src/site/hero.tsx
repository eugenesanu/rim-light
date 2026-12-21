'use client';

import { useEffect, useState } from 'react';
import { Dices } from 'lucide-react';

import { RimLight, type Shape } from '@/light/rim-light';

/** Agent Parts' three accents. The halo drifts from one to the next while the soft side travels round. */
const ACCENTS = ['#ff8a7e', '#f5b544', '#6ee7a0'];
const HOLD = 9000;
/** Shapes with room for the title inside. */
const TURNS: Shape[] = ['ring', 'squircle', 'hexagon', 'blob', 'pill'];

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const accentAt = (time: number) => {
  const at = (time / HOLD) % ACCENTS.length;
  const from = ACCENTS[Math.floor(at)];
  const to = ACCENTS[(Math.floor(at) + 1) % ACCENTS.length];
  const t = at % 1;
  const eased = t * t * (3 - 2 * t);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * eased)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

export function Hero({ onSurprise }: { onSurprise: () => void }) {
  const [glow, setGlow] = useState(ACCENTS[0]);
  const [turn, setTurn] = useState(0);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const phone = window.matchMedia('(max-width: 700px)');
    const fit = () => setNarrow(phone.matches);
    fit();
    phone.addEventListener('change', fit);
    return () => phone.removeEventListener('change', fit);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    const colour = window.setInterval(() => {
      if (!document.hidden) setGlow(accentAt(performance.now() - start));
    }, 80);
    const shape = window.setInterval(() => {
      if (!document.hidden) setTurn((at) => at + 1);
    }, 6000);
    return () => {
      window.clearInterval(colour);
      window.clearInterval(shape);
    };
  }, []);

  return (
    <section className="hero">
      <div className="hero-art">
        <RimLight
          shape={TURNS[turn % TURNS.length]}
          morph={1600}
          {...(narrow ? { width: 860, height: 1080 } : { width: 1240, height: 720 })}
          y={-14}
          tilt={0}
          line={9}
          blur={46}
          soft={180}
          halo={80}
          tint={78}
          grain={0}
          top="#121212"
          bottom="#121212"
          glow={glow}
          rim="#f2f2f2"
          turn={36}
        />
      </div>
      <div className="hero-words">
        <h1>
          Glowing shapes
          <br />
          for dark pages
        </h1>
        <p>Take one as a prompt for your&nbsp;AI, as code or as a picture.</p>
        <div className="hero-keys">
          <a className="key" data-main href="#make">
            Make one
          </a>
          <button type="button" className="key" onClick={onSurprise}>
            <Dices aria-hidden />
            Surprise me
          </button>
        </div>
      </div>
    </section>
  );
}
