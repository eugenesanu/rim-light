'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Copy, Dices, Download, Link2, Undo2 } from 'lucide-react';

import { cssCode } from '@/light/css';
import { createLight, DEFAULT_LIGHT, RimLight, settle, SHAPES, type Light } from '@/light/rim-light';
import { blend, LOOKS, reshape, shuffle } from '@/light/looks';
import { promptText, reactUse } from '@/light/recipes';
import { pack, RANGES, unpack } from '@/light/share';
import { shapePath } from '@/light/shapes';

import { Code } from './code';
import { DoKey, Fader, Switch, Well } from './controls';
import { Hero } from './hero';
import { Picture, saveImage } from './picture';

const icon = (shape: (typeof SHAPES)[number]) => (
  <svg viewBox="-12 -12 24 24" aria-hidden>
    <path d={shapePath(shape, shape === 'pill' ? 20 : 17, shape === 'pill' ? 11 : 17)} />
  </svg>
);
const OUTLINES = SHAPES.map((shape) => ({
  value: shape,
  label: shape[0].toUpperCase() + shape.slice(1),
  icon: icon(shape),
}));

const FADERS = [
  ['width', 'Width', ''],
  ['height', 'Height', ''],
  ['y', 'Position', ''],
  ['tilt', 'Tilt', '°'],
  ['line', 'Line', ''],
  ['blur', 'Blur', ''],
  ['soft', 'Soft side', '°'],
  ['tint', 'Tint', '%'],
  ['halo', 'Halo', '%'],
  ['grain', 'Grain', '%'],
] as const;

const WELLS = [
  ['top', 'Top'],
  ['bottom', 'Bottom'],
  ['glow', 'Halo'],
  ['rim', 'Line'],
] as const;

const FRAMES = [
  { value: '4:3', label: '4:3' },
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
];
const ratioOf = (frame: string) => {
  const [w, h] = frame.split(':').map(Number);
  return w / h;
};

const MOTION = [
  { value: 0, label: 'Still' },
  { value: 40, label: 'Slow' },
  { value: 14, label: 'Fast' },
];

const TAKES = [
  { value: 'prompt', label: 'Prompt' },
  { value: 'react', label: 'React' },
  { value: 'css', label: 'CSS' },
];

/** The picture built up one layer at a time, from whatever is on the stage. */
const steps = (g: Light): { title: string; text: string; light: Light }[] => {
  const still = { ...g, turn: 0 };
  return [
    {
      title: 'Background',
      text: 'A straight fade between two dark colours.',
      light: { ...still, line: 0, blur: 0, halo: 0, grain: 0 },
    },
    { title: 'Outline', text: 'One shape, drawn as a thin line.', light: { ...still, blur: 0, halo: 0, grain: 0 } },
    {
      title: 'Uneven blur',
      text: 'Nearly none on one side, a lot on the other. The line thickens with it, so the soft side stays bright.',
      light: { ...still, halo: 0, tint: 0, grain: 0 },
    },
    {
      title: 'Halo',
      text: 'A coloured, blurrier copy behind. White alone looks grey.',
      light: { ...still, halo: Math.max(still.halo, 40), grain: 0 },
    },
    {
      title: 'Grain',
      text: 'Noise that hides the bands dark fades get on screens. Turned up here so it shows.',
      light: { ...still, grain: 12 },
    },
  ];
};

const same = (a: Light, b: Light) => pack({ ...a, turn: 0 }) === pack({ ...b, turn: 0 });

/** The stage's picture. A jump (a ready-made light, a surprise, an undo) is travelled to; a fader is followed at once. */
function Stage({ light, jump }: { light: Light; jump: number }) {
  const [shown, setShown] = useState(light);
  const at = useRef(light);
  const lastJump = useRef(jump);

  useEffect(() => {
    const show = (next: Light) => {
      at.current = next;
      setShown(next);
    };
    const jumped = jump !== lastJump.current;
    lastJump.current = jump;
    if (!jumped || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return show(light);
    const from = at.current;
    const began = performance.now();
    let frame = requestAnimationFrame(function run(now) {
      const t = Math.max(0, (now - began) / 700);
      show(t < 1 ? blend(from, light, settle(t)) : light);
      if (t < 1) frame = requestAnimationFrame(run);
    });
    return () => cancelAnimationFrame(frame);
  }, [light, jump]);

  return <RimLight {...shown} />;
}

export function Studio({ source }: { source: string }) {
  const [light, setLight] = useState(DEFAULT_LIGHT);
  const [past, setPast] = useState<Light[]>([]);
  const [frame, setFrame] = useState('4:3');
  const [jump, setJump] = useState(0);
  const [take, setTake] = useState('prompt');
  const [ready, setReady] = useState(false);
  const [drawable, setDrawable] = useState(true);
  const now = useRef(light);
  const lastEdit = useRef({ key: '', time: 0 });

  /** `key` names what is being changed: one long drag is one step back. */
  const change = useCallback((next: Partial<Light>, key: string) => {
    const time = Date.now();
    const going = key === lastEdit.current.key && time - lastEdit.current.time < 800;
    lastEdit.current = { key, time };
    const before = now.current;
    now.current = { ...before, ...next };
    if (pack(before) === pack(now.current)) return;
    if (!going) setPast((list) => [...list.slice(-49), before]);
    setLight(now.current);
  }, []);

  const undo = useCallback(() => {
    setPast((list) => {
      if (!list.length) return list;
      now.current = list[list.length - 1];
      lastEdit.current = { key: '', time: 0 };
      setLight(now.current);
      setJump((count) => count + 1);
      return list.slice(0, -1);
    });
  }, []);

  const leap = useCallback(
    (next: Light) => {
      change(next, `leap ${Date.now()}`);
      setJump((count) => count + 1);
    },
    [change],
  );
  const surprise = () => leap(shuffle(now.current));

  // A shared link opens on its own light.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const sent = unpack(query.get('r'));
    if (sent) {
      now.current = sent;
      setLight(sent);
    }
    const sentFrame = query.get('f');
    if (FRAMES.some((option) => option.value === sentFrame)) setFrame(sentFrame!);
    setDrawable(Boolean(createLight(document.createElement('canvas'))));
    setReady(true);
  }, []);

  const query = `?r=${pack(light)}&f=${frame}`;
  useEffect(() => {
    if (!ready || (same(light, DEFAULT_LIGHT) && !light.turn && frame === '4:3' && !window.location.search)) return;
    const timer = window.setTimeout(() => window.history.replaceState(null, '', query), 300);
    return () => window.clearTimeout(timer);
  }, [light, query, ready, frame]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'z' || !(event.metaKey || event.ctrlKey) || event.shiftKey) return;
      event.preventDefault();
      undo();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [undo]);

  const aim = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2 - (now.current.y / 1000) * Math.min(box.width, box.height);
    if (Math.hypot(x, y) < 12) return;
    change({ soft: Math.round((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360 }, 'aim');
  };

  const ratio = ratioOf(frame);
  const prompt = useMemo(() => promptText(light), [light]);
  const css = useMemo(() => cssCode(light), [light]);
  const built = useMemo(() => steps(light), [light]);

  return (
    <>
      <Hero
        onSurprise={() => {
          surprise();
          document.getElementById('make')?.scrollIntoView();
        }}
      />

      <section className="studio" id="make" aria-label="Generator">
        <div className="left">
          <div className="stage" style={{ '--ratio': ratio } as CSSProperties}>
            {drawable ? (
              <div
                className="art"
                data-ready={ready}
                onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                onPointerMove={aim}
              >
                <Stage light={light} jump={jump} />
              </div>
            ) : (
              <p className="no-art">
                This browser has WebGL switched off, so there is no picture. The code still works.
              </p>
            )}
          </div>

          <div className="strip">
            <Switch label="Picture size" options={FRAMES} value={frame} onChange={setFrame} />
            <span className="hint">Drag the picture to move the soft side</span>
            <div className="strip-keys">
              <DoKey
                tip="Copy link"
                icon={<Link2 aria-hidden />}
                act={() => navigator.clipboard.writeText(window.location.origin + window.location.pathname + query)}
                done="Link copied"
                failed="The browser blocked the copy"
              />
              <button
                type="button"
                className="key"
                onClick={undo}
                aria-label="Undo"
                data-tip="Undo"
                data-off={!past.length}
              >
                <Undo2 aria-hidden />
              </button>
              <button type="button" className="key" onClick={surprise}>
                <Dices aria-hidden />
                Surprise me
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="looks" role="group" aria-label="Ready-made lights">
            {LOOKS.map((look) => (
              <button
                key={look.name}
                type="button"
                className="look"
                aria-label={look.name}
                aria-pressed={same(look.light, light)}
                data-tip={look.name}
                onClick={() => leap({ ...look.light, turn: light.turn })}
              >
                <Picture light={look.light} />
              </button>
            ))}
          </div>

          <Switch
            label="Shape"
            options={OUTLINES}
            value={light.shape}
            onChange={(shape) => change(reshape(now.current, shape), `shape ${shape}`)}
          />

          <div className="faders">
            {FADERS.map(([key, label, unit]) => (
              <Fader
                key={key}
                label={label}
                unit={unit}
                range={RANGES[key]}
                value={light[key]}
                onChange={(value) => change({ [key]: value }, key)}
              />
            ))}
          </div>

          <div className="wells">
            {WELLS.map(([key, label]) => (
              <Well key={key} label={label} value={light[key]} onChange={(value) => change({ [key]: value }, key)} />
            ))}
          </div>

          <div>
            <Switch
              label="Motion"
              options={MOTION}
              value={light.turn}
              onChange={(turn) => change({ turn }, `turn ${turn}`)}
            />
            {light.turn > 0 && <p className="calm">Your system asks for less motion, so it stands still here.</p>}
          </div>

          <div className="actions">
            <DoKey
              main
              icon={<Copy aria-hidden />}
              act={() => navigator.clipboard.writeText(prompt)}
              done="Prompt copied"
              failed="The browser blocked the copy"
            >
              Copy prompt
            </DoKey>
            {drawable && (
              <DoKey
                icon={<Download aria-hidden />}
                act={() => saveImage(light, ratio)}
                done="Image saved"
                failed="The image could not be saved"
              >
                Save image
              </DoKey>
            )}
          </div>
        </div>
      </section>

      <section className="take">
        <div className="take-head">
          <h2>Take it with you</h2>
          <Switch label="Kind of code" options={TAKES} value={take} onChange={setTake} />
        </div>
        {take === 'prompt' && <Code text={prompt} label="Prompt" name="Paste into your coding agent" />}
        {take === 'react' && (
          <>
            <Code text={reactUse(light)} label="How to use the component" name="Your light" />
            <Code text={source} label="The component" name="rim-light.tsx" />
          </>
        )}
        {take === 'css' && (
          <Code
            text={css}
            label="HTML and CSS"
            name={light.turn ? 'This version stands still. React has the motion.' : 'HTML and CSS'}
          />
        )}
      </section>

      <section className="made" id="made">
        <h2>How it’s made</h2>
        <ol>
          {built.map((step) => (
            <li key={step.title}>
              <Picture light={step.light} />
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
