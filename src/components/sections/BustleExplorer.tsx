"use client";

import { analytics } from "@/lib/analytics";
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { fill } from "@/lib/text/fill";
import type { Text } from "@/lib/text";
import { BackView, SideView, bustleSteps, stepFor, GOLD, FOLD_FILL, TRAIN_ORDER } from "./bustleDrawing";

/**
 * An interactive drawing of a gown from the back. Pick a bustle and a train
 * length, then bustle it: the train lifts into that style, the way it would
 * after the ceremony. Everything is drawn from a handful of numbers, so one
 * value, t (0 = train down, 1 = bustled), drives every shape, and the slider
 * and the button simply move t.
 *
 * Nothing ever jumps. A new style lets the old one down, swaps while the
 * train is on the floor (where every style looks the same), then bustles the
 * new one. A new train length grows or shrinks the train in place. On
 * phones, Back and Side pan across one drawing rather than cutting.
 *
 * The copy for each style defaults to what is written here and is replaced by
 * the Studio's Bustle Styles once those are published. Everything else it
 * says (buttons, captions, the "how it works" lines) comes from the Studio's
 * Guides & tools wording, passed in by the page.
 */

export type BustleStyleId = "american" | "french" | "austrian" | "ballroom" | "detachable-train";
export type TrainId = "sweep" | "chapel" | "cathedral";

/** The explorer's own wording from the Studio (Guides & tools): every "bustle" field. */
export type BustleText = Pick<Text<"tools">, Extract<keyof Text<"tools">, `bustle${string}`>>;

export interface BustleCopy {
  slug: string;
  name?: string;
  alsoCalled?: string;
  typicalPoints?: string;
  bestFor?: string;
  fabricNotes?: string;
}

interface StyleInfo {
  name: string;
  alsoCalled: string;
  typicalPoints: string;
  bestFor: string;
  fabricNotes: string;
  /** The Guides & tools field with the "how it works" line. */
  how: keyof BustleText;
  /** How the points are drawn: hooks on top, ties underneath, or none. */
  points: Record<TrainId, number>;
}

const STYLES: Record<BustleStyleId, StyleInfo> = {
  american: {
    name: "American",
    alsoCalled: "Over-bustle, pickup bustle",
    typicalPoints: "2 to 7 points",
    how: "bustleHowAmerican",
    bestFor: "Most skirts. It is the workhorse and the one I use most often.",
    fabricNotes: "Works on almost anything. Heavy satins hold the folds crisply; very soft chiffon can look limp.",
    points: { sweep: 1, chapel: 3, cathedral: 5 },
  },
  french: {
    name: "French",
    alsoCalled: "Under-bustle, Victorian bustle",
    typicalPoints: "2 to 5 points",
    how: "bustleHowFrench",
    bestFor: "Skirts where you want the train to disappear underneath rather than sit on top.",
    fabricNotes: "Lovely on lace and layered tulle. Needs enough structure underneath to carry the weight.",
    points: { sweep: 2, chapel: 3, cathedral: 5 },
  },
  austrian: {
    name: "Austrian",
    alsoCalled: "Ruched bustle, gathered bustle",
    typicalPoints: "One continuous gather",
    how: "bustleHowAustrian",
    bestFor: "Simple skirts with no beading down the center back seam.",
    fabricNotes: "Draws the train up on a drawstring. Best on lighter fabrics; heavy satin fights it.",
    points: { sweep: 1, chapel: 1, cathedral: 1 },
  },
  ballroom: {
    name: "Ballroom",
    alsoCalled: "Floor-length bustle",
    typicalPoints: "3 to 9 points",
    how: "bustleHowBallroom",
    bestFor: "Formal gowns where you want the hem to sit level all the way round after bustling.",
    fabricNotes: "Takes the most points and the most time, and it is worth it on a long cathedral train.",
    points: { sweep: 3, chapel: 5, cathedral: 7 },
  },
  "detachable-train": {
    name: "Detachable train",
    alsoCalled: "Removable train, convertible train",
    typicalPoints: "Not applicable",
    how: "bustleHowDetachable",
    bestFor: "Gowns designed for it, or where a bustle would be too heavy.",
    fabricNotes: "The train comes off entirely at the reception. Needs to be planned, not retrofitted to any dress.",
    points: { sweep: 0, chapel: 0, cathedral: 0 },
  },
};

const ORDER: BustleStyleId[] = ["american", "french", "austrian", "ballroom", "detachable-train"];
const TRAINS: { id: TrainId; label: keyof BustleText }[] = [
  { id: "sweep", label: "bustleTrainSweep" },
  { id: "chapel", label: "bustleTrainChapel" },
  { id: "cathedral", label: "bustleTrainCathedral" },
];

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// Timings, in milliseconds. Bustling is slow enough to follow each point;
// letting down is quicker, and the let-down before a new style is quicker still.
const UP_MS = 1900;
const DOWN_MS = 1100;
const RESET_MS = 520;
const TRAIN_MS = 560;
/** A beat on the floor so the new train length or style registers before it lifts. */
const PAUSE_MS = 260;
const PAN_MS = 420;

/** Phones show one view at a time; these are the two framings it pans between. */
const NARROW_VIEW = { back: 10, side: 350, top: 8, width: 340, height: 508 };

const NO_COPY: BustleCopy[] = [];

// ── Component ───────────────────────────────────────────────────────────────

export default function BustleExplorer({
  copy = NO_COPY,
  text,
  footer,
  initialStyle = "american",
  initialTrain = "chapel",
  fixed = false,
  points,
}: {
  /** Published Bustle Styles from the Studio; their wording wins. */
  copy?: BustleCopy[];
  /** Wording from the Studio (Guides & tools). */
  text: BustleText;
  footer?: React.ReactNode;
  initialStyle?: BustleStyleId;
  initialTrain?: TrainId;
  /**
   * One particular dress (a care card): the style and train are set, so the
   * choices are hidden and only the bustle and let-down controls remain.
   */
  fixed?: boolean;
  /** This dress's number of points, drawn instead of the style's usual count. */
  points?: number | null;
}) {
  const uid = useId();
  // What the visitor picked (drives the notes and the chips at once)...
  const [style, setStyle] = useState<BustleStyleId>(initialStyle);
  const [train, setTrain] = useState<TrainId>(initialTrain);
  // ...and what the drawing shows, which catches up once the train is down.
  const [shown, setShown] = useState<{ style: BustleStyleId; train: TrainId }>({ style: initialStyle, train: initialTrain });

  const [t, setTState] = useState(0);
  const [trainK, setKState] = useState(() => TRAIN_ORDER.indexOf(initialTrain));
  /** Where the train is headed: the button offers the opposite. */
  const [goal, setGoal] = useState<0 | 1>(0);
  const tRef = useRef(0);
  const kRef = useRef(trainK);
  const setT = useCallback((v: number) => {
    tRef.current = v;
    setTState(v);
  }, []);
  const setK = useCallback((v: number) => {
    kRef.current = v;
    setKState(v);
  }, []);

  const raf = useRef(0);
  const timer = useRef(0);
  /** Bumped by every new request, so a superseded sequence stops where it is. */
  const run = useRef(0);
  const drawingRef = useRef<HTMLDivElement>(null);
  const reduced = useRef(false);

  // Phones show one view at a time, big enough to follow; wider screens show both.
  const [narrow, setNarrow] = useState(false);
  const [view, setView] = useState<"back" | "side">("side");
  const [viewX, setViewX] = useState(NARROW_VIEW.side);
  const viewXRef = useRef(NARROW_VIEW.side);
  const panRaf = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setNarrow(mq.matches);
      reduced.current = rm.matches;
    };
    update();
    mq.addEventListener("change", update);
    rm.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      rm.removeEventListener("change", update);
    };
  }, []);

  const stop = useCallback(() => {
    run.current += 1;
    cancelAnimationFrame(raf.current);
    window.clearTimeout(timer.current);
  }, []);

  /** Eases t and/or the train length to new values, then calls `done`. */
  const tween = useCallback(
    (to: { t?: number; k?: number }, ms: number, id: number, done?: () => void) => {
      cancelAnimationFrame(raf.current);
      const from = { t: tRef.current, k: kRef.current };
      const finish = () => {
        if (to.t !== undefined) setT(to.t);
        if (to.k !== undefined) setK(to.k);
        if (id === run.current) done?.();
      };
      if (reduced.current || ms <= 0) return finish();
      const start = performance.now();
      const step = (now: number) => {
        if (id !== run.current) return;
        const p = Math.min(1, (now - start) / ms);
        const e = ease(p);
        if (to.t !== undefined) setT(lerp(from.t, to.t, e));
        if (to.k !== undefined) setK(lerp(from.k, to.k, e));
        if (p < 1) raf.current = requestAnimationFrame(step);
        else finish();
      };
      raf.current = requestAnimationFrame(step);
    },
    [setT, setK]
  );

  const wait = useCallback((ms: number, id: number, then: () => void) => {
    if (reduced.current) return then();
    timer.current = window.setTimeout(() => id === run.current && then(), ms);
  }, []);

  /** Bustle (1) or let down (0) from wherever the train is now. */
  const go = useCallback(
    (target: 0 | 1) => {
      stop();
      setGoal(target);
      const d = Math.abs(target - tRef.current);
      tween({ t: target }, (target ? UP_MS : DOWN_MS) * (0.25 + 0.75 * d), run.current);
    },
    [stop, tween]
  );

  /**
   * On phones the choices sit under the drawing, so tapping one can leave the
   * top of the gown under the header. Bring it back down so the change is seen;
   * the choices still fit underneath.
   */
  const keepInView = useCallback(() => {
    const el = drawingRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 72;
    if (top < header - 24) {
      window.scrollBy({ top: top - header - 8, behavior: reduced.current ? "auto" : "smooth" });
    }
  }, []);

  /** Lets the train down, swaps what's drawn while it's on the floor, then bustles again. */
  const replay = useCallback(
    (next: { style: BustleStyleId; train: TrainId }) => {
      stop();
      const id = run.current;
      setGoal(1);
      const k = TRAIN_ORDER.indexOf(next.train);
      const lengthChanges = Math.abs(k - kRef.current) > 0.001;
      const down = tRef.current > 0.001;
      const ms = Math.max(down ? RESET_MS * (0.4 + 0.6 * tRef.current) : 0, lengthChanges ? TRAIN_MS : 0);
      tween({ t: 0, k }, ms, id, () => {
        setShown(next);
        wait(down || lengthChanges ? PAUSE_MS : 0, id, () => tween({ t: 1 }, UP_MS, id));
      });
    },
    [stop, tween, wait]
  );

  // Bustle it once, the first time the drawing is properly in view.
  useEffect(() => {
    // Watch the drawing, not the whole block: on phones the block is taller
    // than the screen, so half of it can never be in view at once.
    const el = drawingRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pending = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const id = run.current;
        pending = window.setTimeout(() => id === run.current && go(1), 400);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(pending);
      stop();
      cancelAnimationFrame(panRaf.current);
    };
  }, [go, stop]);

  const pick = useCallback(
    (next: BustleStyleId) => {
      if (next === style) return;
      analytics.toolUse("bustle", next);
      setStyle(next);
      keepInView();
      replay({ style: next, train });
    },
    [style, train, keepInView, replay]
  );

  const pickTrain = useCallback(
    (next: TrainId) => {
      if (next === train) return;
      analytics.toolUse("bustle_train", next);
      setTrain(next);
      keepInView();
      replay({ style, train: next });
    },
    [style, train, keepInView, replay]
  );

  const pickView = (next: "back" | "side") => {
    setView(next);
    cancelAnimationFrame(panRaf.current);
    const from = viewXRef.current;
    const to = NARROW_VIEW[next];
    const set = (v: number) => {
      viewXRef.current = v;
      setViewX(v);
    };
    if (reduced.current) return set(to);
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / PAN_MS);
      set(lerp(from, to, ease(p)));
      if (p < 1) panRaf.current = requestAnimationFrame(step);
    };
    panRaf.current = requestAnimationFrame(step);
  };

  const onScrub = useCallback(
    (v: number) => {
      stop();
      setT(v);
      setGoal(v > 0.5 ? 1 : 0);
    },
    [stop, setT]
  );

  const toggle = useCallback(() => go(goal === 1 ? 0 : 1), [go, goal]);

  const selected = useMemo(() => styleInfo(style, copy, text), [style, copy, text]);
  const drawn = useMemo(() => styleInfo(shown.style, copy, text), [shown.style, copy, text]);
  // Austrian gathers on one cord, and a detachable train has no points to draw.
  const pointsFor = (s: BustleStyleId, tr: TrainId) =>
    points && s !== "austrian" && s !== "detachable-train"
      ? Math.min(9, Math.max(1, Math.round(points)))
      : STYLES[s].points[tr];
  const n = pointsFor(shown.style, shown.train);
  const bustled = t > 0.5;
  const steps = bustleSteps(text)[shown.style];
  const stage = stepFor(t);
  const stages = [text.bustleStageCeremony, text.bustleStageBustling, text.bustleStageReception];

  const state = bustled ? text.bustleStateUp : text.bustleStateDown;
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12 lg:items-start">
      {/* ── Drawing and what is happening ── */}
      <div className="min-w-0 bg-[#1f1b1b] border border-ivory/10 scroll-mt-20">
        {/* A tap on the drawing bustles it too. The button beside the
            slider does the same for keyboards and screen readers. */}
        <div
          ref={drawingRef}
          className="relative cursor-pointer [-webkit-tap-highlight-color:transparent]"
          onClick={toggle}
          data-testid="bustle-drawing"
          data-style={shown.style}
          data-train={shown.train}
        >
          <svg
            viewBox={
              narrow
                ? `${viewX.toFixed(1)} ${NARROW_VIEW.top} ${NARROW_VIEW.width} ${NARROW_VIEW.height}`
                : "0 0 680 520"
            }
            className="block w-full h-auto max-h-[50vh] sm:max-h-[60vh] lg:max-h-[70vh] mx-auto"
            role="img"
            aria-labelledby={`${titleId} ${descId}`}
          >
            <title id={titleId}>{fill(text.bustleDrawingName, { style: drawn.name, state })}</title>
            <desc id={descId}>{`${drawn.how} ${steps.join(" ")}`}</desc>
            <defs>
              <radialGradient id={`${uid}-glow`} cx="50%" cy="40%" r="65%">
                <stop offset="0%" stopColor="#3a3230" />
                <stop offset="100%" stopColor="#1f1b1b" />
              </radialGradient>
              <radialGradient id={`${uid}-pouf`} cx="50%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor={FOLD_FILL} />
              </radialGradient>
              <linearGradient id={`${uid}-silk`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#E9E1D6" />
                <stop offset="35%" stopColor="#FFFDF9" />
                <stop offset="65%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#E4DBCF" />
              </linearGradient>
              {/* Side view: light from the front (left), shadow toward the back. */}
              <linearGradient id={`${uid}-silk-side`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="55%" stopColor="#F6F0E8" />
                <stop offset="100%" stopColor="#E2D8CA" />
              </linearGradient>
              {/* Phones: only the view being shown, even where the drawing is
                  letterboxed and the next one would peek in at the side. */}
              <clipPath id={`${uid}-frame`}>
                <rect x={viewX} y="0" width={NARROW_VIEW.width} height="520" />
              </clipPath>
              <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 Z" fill={GOLD} />
              </marker>
            </defs>
            {/* Wider than the drawing, so a phone's pan never shows an edge. */}
            <rect x="-40" y="0" width="760" height="520" fill="#1f1b1b" />
            <rect x="-20" y="0" width="720" height="520" fill={`url(#${uid}-glow)`} />
            {!narrow && <line x1="360" y1="40" x2="360" y2="480" stroke="rgba(250,247,242,0.08)" />}

            <g clipPath={narrow ? `url(#${uid}-frame)` : undefined}>
              <BackView style={shown.style} trainK={trainK} t={t} n={n} uid={uid} />
              <g transform="translate(360 0)">
                <SideView style={shown.style} trainK={trainK} t={t} uid={uid} />
              </g>
            </g>

            {!narrow && (
              <>
                <text x="20" y="34" fill="rgba(250,247,242,0.6)" fontSize="11" letterSpacing="2.2" fontFamily="sans-serif">{text.bustleBack.toUpperCase()}</text>
                <text x="380" y="34" fill="rgba(250,247,242,0.6)" fontSize="11" letterSpacing="2.2" fontFamily="sans-serif">{text.bustleSide.toUpperCase()}</text>
              </>
            )}
          </svg>

          {/* Phones: one view at a time, top right where the drawing is empty. */}
          {narrow && (
            <div className="absolute right-3 top-3 flex border border-ivory/25 bg-[#1f1b1b]/70" onClick={(e) => e.stopPropagation()}>
              {(["back", "side"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => pickView(v)}
                  className={`font-jost text-xs tracking-[0.18em] uppercase px-3 py-2 min-h-[40px] transition-colors duration-200 ${
                    view === v ? "bg-ivory text-near_black" : "text-ivory/80"
                  }`}
                >
                  {v === "side" ? text.bustleSide : text.bustleBack}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* What is happening right now, step by step. Under the drawing rather
            than over it, so a cathedral train is never hidden behind it; the
            height is held so the page doesn't jump as the words change. */}
        <div className="px-4 sm:px-6 pb-4 pt-1" aria-hidden="true">
          <p className="font-jost text-xs tracking-[0.18em] uppercase text-gold">
            {stages[stage]} · {fill(text.bustleStepCount, { step: stage + 1, total: stages.length })}
          </p>
          <p
            key={`${shown.style}-${stage}`}
            className="font-cormorant italic text-ivory text-lg sm:text-xl leading-snug mt-0.5 min-h-[2.75em] motion-safe:animate-fade-in"
            data-testid="bustle-step"
          >
            {steps[stage]}
          </p>
        </div>
      </div>

      {/* ── Controls and notes ── */}
      <div className="min-w-0">
        <Scrubber
          t={t}
          goal={goal}
          state={state}
          text={text}
          onToggle={toggle}
          onScrub={onScrub}
        />

        {!fixed && (
          <Choices
            uid={uid}
            copy={copy}
            text={text}
            style={style}
            train={train}
            onStyle={pick}
            onTrain={pickTrain}
          />
        )}

        <p className="sr-only" aria-live="polite">
          {fill(text.bustleSpokenUpdate, { style: drawn.name, state })}
        </p>

        <Notes info={selected} n={pointsFor(style, train)} text={text} footer={footer} />
      </div>
    </div>
  );
}

function styleInfo(id: BustleStyleId, copy: BustleCopy[], text: BustleText) {
  const base = STYLES[id];
  const cms = copy.find((c) => c.slug === id);
  return {
    name: cms?.name || base.name,
    alsoCalled: cms?.alsoCalled || base.alsoCalled,
    typicalPoints: cms?.typicalPoints || base.typicalPoints,
    bestFor: cms?.bestFor || base.bestFor,
    fabricNotes: cms?.fabricNotes || base.fabricNotes,
    how: text[base.how],
  };
}

// ── Pieces that don't need to redraw every frame ────────────────────────────

/** The bustle button and the slider, with the two ends named underneath. */
function Scrubber({
  t,
  goal,
  state,
  text,
  onToggle,
  onScrub,
}: {
  t: number;
  goal: 0 | 1;
  state: string;
  text: BustleText;
  onToggle: () => void;
  onScrub: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-4">
      <button type="button" className="btn-gold shrink-0 whitespace-nowrap min-w-[9.5rem]" onClick={onToggle}>
        {goal === 1 ? text.bustleButtonDown : text.bustleButtonUp}
      </button>
      <label className="flex-1 min-w-0">
        <span className="sr-only">{text.bustleSliderLabel}</span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(t * 100)}
          aria-valuetext={state}
          onChange={(e) => onScrub(Number(e.target.value) / 100)}
          className="block w-full accent-[#7A5F1E] h-8 cursor-pointer touch-pan-y"
        />
        <span aria-hidden="true" className="flex justify-between gap-3 font-jost text-[0.6875rem] leading-none tracking-[0.08em] uppercase text-charcoal/75 mt-0.5">
          <span>{text.bustleStageCeremony}</span>
          <span>{text.bustleStageReception}</span>
        </span>
      </label>
    </div>
  );
}

const chip = (on: boolean) =>
  `cursor-pointer select-none border px-3 lg:px-4 py-2 min-h-[44px] inline-flex items-center justify-center whitespace-nowrap font-jost text-sm transition-colors duration-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold_ink ${
    on ? "border-charcoal bg-charcoal text-ivory" : "border-charcoal/25 text-charcoal hover:border-charcoal/60"
  }`;

const Choices = memo(function Choices({
  uid,
  copy,
  text,
  style,
  train,
  onStyle,
  onTrain,
}: {
  uid: string;
  copy: BustleCopy[];
  text: BustleText;
  style: BustleStyleId;
  train: TrainId;
  onStyle: (id: BustleStyleId) => void;
  onTrain: (id: TrainId) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);

  // On phones the styles sit in one scrolling row; keep the chosen one in sight.
  useEffect(() => {
    const row = rowRef.current;
    const el = row?.querySelector<HTMLElement>(`[data-style="${style}"]`);
    if (!row || !el || row.scrollWidth <= row.clientWidth) return;
    const left = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
    row.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [style]);

  return (
    <>
      <fieldset className="mt-6 lg:mt-8 min-w-0">
        <legend className="font-jost font-medium text-charcoal text-xs tracking-[0.22em] uppercase mb-2 lg:mb-3">
          {text.bustleStyleLegend}
        </legend>
        {/* Phones: one row that scrolls sideways, fading at the edge so it's
            clear there's more. Wider screens wrap. */}
        <div
          ref={rowRef}
          className="relative -mx-6 px-6 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto sm:overflow-visible sm:flex-wrap snap-x scroll-px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,transparent,#000_1.5rem,#000_calc(100%_-_2.5rem),transparent)] sm:[mask-image:none]"
        >
          {ORDER.map((id) => (
            <label key={id} data-style={id} className={`${chip(style === id)} snap-start shrink-0`}>
              <input
                type="radio"
                name={`${uid}-style`}
                value={id}
                checked={style === id}
                onChange={() => onStyle(id)}
                className="sr-only"
              />
              {copy.find((c) => c.slug === id)?.name || STYLES[id].name}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-4 lg:mt-6">
        <legend className="font-jost font-medium text-charcoal text-xs tracking-[0.22em] uppercase mb-2 lg:mb-3">
          {text.bustleTrainLegend}
        </legend>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {TRAINS.map(({ id, label }) => (
            <label key={id} className={chip(train === id)}>
              <input
                type="radio"
                name={`${uid}-train`}
                value={id}
                checked={train === id}
                onChange={() => onTrain(id)}
                className="sr-only"
              />
              {text[label]}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
});

const Notes = memo(function Notes({
  info,
  n,
  text,
  footer,
}: {
  info: ReturnType<typeof styleInfo>;
  n: number;
  text: BustleText;
  footer?: React.ReactNode;
}) {
  return (
    <div className="mt-8 border-t border-blush pt-7">
      <h2 className="font-cormorant italic text-charcoal text-3xl">{info.name}</h2>
      <p className="font-jost text-charcoal/75 text-xs mt-1">{fill(text.bustleAlsoCalled, { names: info.alsoCalled })}</p>
      <p className="font-jost text-charcoal text-base leading-[1.7] mt-5 max-w-[60ch]">{info.how}</p>
      <dl className="mt-5 space-y-2.5 font-jost text-sm text-charcoal/75 leading-[1.65] max-w-[60ch]">
        <div>
          <dt className="inline font-medium text-charcoal">{text.bustleTypicalPoints}: </dt>
          <dd className="inline">
            {info.typicalPoints}
            {n > 1 && ` ${fill(text.bustlePointsInDrawing, { count: n })}`}
          </dd>
        </div>
        <div>
          <dt className="inline font-medium text-charcoal">{text.bustleBestFor}: </dt>
          <dd className="inline">{info.bestFor}</dd>
        </div>
        <div>
          <dt className="inline font-medium text-charcoal">{text.bustleFabric}: </dt>
          <dd className="inline">{info.fabricNotes}</dd>
        </div>
      </dl>
      <p className="font-jost text-charcoal/75 text-xs mt-6 flex items-center gap-4 flex-wrap">
        <span className="inline-flex items-center gap-2">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="3.5" fill={GOLD} /></svg>
          {text.bustleKeyHook}
        </span>
        <span className="inline-flex items-center gap-2">
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.2" fill="none" stroke={GOLD} strokeWidth="1.4" strokeDasharray="2.2 2" /></svg>
          {text.bustleKeyTie}
        </span>
        <span className="inline-flex items-center gap-2">
          <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true">
            <path d="M1,5 L15,5" stroke={GOLD} strokeWidth="1.4" strokeDasharray="4 3" />
            <path d="M14,1.5 L21,5 L14,8.5 Z" fill={GOLD} />
          </svg>
          {text.bustleKeyPull}
        </span>
      </p>
      {footer && <div className="mt-8">{footer}</div>}
    </div>
  );
});
