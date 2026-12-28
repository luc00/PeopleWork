import { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

interface MiniWalkerConfig {
  id: number;
  startOffset: number;
  speed: number;
  phase: number;
  strideFreq: number;
  scale: number;
  hasBriefcase: boolean;
  tone: string;
  farTone: string;
}

const LINE_LEFT = 12;
const LINE_RIGHT = 348;
const LINE_WIDTH = LINE_RIGHT - LINE_LEFT;
const LINE_Y = 44;
const DURATION_MS = 2600;
const CONTENT_FADE_MS = 240;
const BACKDROP_FADE_MS = 320;

const WALKERS: MiniWalkerConfig[] = [
  { id: 0, startOffset: 24, speed: 38, phase: 0.0, strideFreq: 7.4, scale: 0.6, hasBriefcase: true, tone: '#000000', farTone: '#525252' },
  { id: 1, startOffset: 76, speed: 34, phase: 1.5, strideFreq: 6.7, scale: 0.54, hasBriefcase: false, tone: '#262626', farTone: '#737373' },
  { id: 2, startOffset: 128, speed: 40, phase: 3.1, strideFreq: 7.8, scale: 0.62, hasBriefcase: true, tone: '#000000', farTone: '#525252' },
  { id: 3, startOffset: 184, speed: 33, phase: 4.4, strideFreq: 6.5, scale: 0.52, hasBriefcase: false, tone: '#333333', farTone: '#7a7a7a' },
  { id: 4, startOffset: 236, speed: 37, phase: 2.2, strideFreq: 7.2, scale: 0.58, hasBriefcase: true, tone: '#141414', farTone: '#5c5c5c' },
  { id: 5, startOffset: 288, speed: 35, phase: 0.8, strideFreq: 6.9, scale: 0.55, hasBriefcase: false, tone: '#262626', farTone: '#737373' },
  { id: 6, startOffset: 328, speed: 39, phase: 3.9, strideFreq: 7.6, scale: 0.59, hasBriefcase: true, tone: '#000000', farTone: '#525252' },
];

interface WalkerNodeRefs {
  real: SVGGElement | null;
  refl: SVGGElement | null;
  body: SVGGElement | null;
  reflBody: SVGGElement | null;
  frontHip: SVGGElement | null;
  frontKnee: SVGGElement | null;
  backHip: SVGGElement | null;
  backKnee: SVGGElement | null;
  frontShoulder: SVGGElement | null;
  frontElbow: SVGGElement | null;
  backShoulder: SVGGElement | null;
  backElbow: SVGGElement | null;
  briefcase: SVGGElement | null;
  rFrontHip: SVGGElement | null;
  rFrontKnee: SVGGElement | null;
  rBackHip: SVGGElement | null;
  rBackKnee: SVGGElement | null;
  rFrontShoulder: SVGGElement | null;
  rFrontElbow: SVGGElement | null;
  rBackShoulder: SVGGElement | null;
  rBackElbow: SVGGElement | null;
  rBriefcase: SVGGElement | null;
}

function createEmptyRefs(): WalkerNodeRefs {
  return {
    real: null,
    refl: null,
    body: null,
    reflBody: null,
    frontHip: null,
    frontKnee: null,
    backHip: null,
    backKnee: null,
    frontShoulder: null,
    frontElbow: null,
    backShoulder: null,
    backElbow: null,
    briefcase: null,
    rFrontHip: null,
    rFrontKnee: null,
    rBackHip: null,
    rBackKnee: null,
    rFrontShoulder: null,
    rFrontElbow: null,
    rBackShoulder: null,
    rBackElbow: null,
    rBriefcase: null,
  };
}

function applyPose(
  refs: WalkerNodeRefs,
  cfg: MiniWalkerConfig,
  x: number,
  t: number
) {
  const cycle = t * cfg.strideFreq + cfg.phase;
  const swing = Math.sin(cycle);

  // Natural bipedal angles (degrees, SVG +rot rotates clockwise = backward for downward limbs)
  const frontHipDeg = -swing * 28;
  const backHipDeg = swing * 28;
  const frontKneeDeg = Math.max(0, Math.cos(cycle + 0.35)) * 38 + 3;
  const backKneeDeg = Math.max(0, -Math.cos(cycle + 0.35)) * 38 + 3;

  const frontArmDeg = swing * (cfg.hasBriefcase ? 18 : 26);
  const backArmDeg = -swing * 26;
  const frontElbowDeg = cfg.hasBriefcase
    ? -(10 + Math.max(0, -swing) * 12)
    : -(16 + Math.max(0, -swing) * 24);
  const backElbowDeg = -(16 + Math.max(0, swing) * 24);

  const bob = Math.abs(Math.cos(cycle)) * 1.4;
  const leanDeg = 6 + Math.abs(swing) * 2;
  const caseDeg = -(frontArmDeg + frontElbowDeg) * 0.8 + Math.sin(cycle - 0.5) * 6;

  // Base local foot rests at y = 0, hip at y = -16.5
  const realTransform = `translate(${x.toFixed(2)}, ${(LINE_Y - bob * cfg.scale).toFixed(2)}) scale(${cfg.scale})`;
  const reflTransform = `translate(${x.toFixed(2)}, ${(LINE_Y + 0.8 + bob * cfg.scale).toFixed(2)}) scale(${cfg.scale}, ${-cfg.scale})`;

  refs.real?.setAttribute('transform', realTransform);
  refs.refl?.setAttribute('transform', reflTransform);

  const setJoints = (
    body: SVGGElement | null,
    fHip: SVGGElement | null,
    fKnee: SVGGElement | null,
    bHip: SVGGElement | null,
    bKnee: SVGGElement | null,
    fSh: SVGGElement | null,
    fEl: SVGGElement | null,
    bSh: SVGGElement | null,
    bEl: SVGGElement | null,
    bCase: SVGGElement | null
  ) => {
    body?.setAttribute('transform', `translate(0, -16.5) rotate(${leanDeg.toFixed(1)})`);
    fHip?.setAttribute('transform', `translate(0, -16.5) rotate(${frontHipDeg.toFixed(1)})`);
    fKnee?.setAttribute('transform', `translate(0, 8.2) rotate(${frontKneeDeg.toFixed(1)})`);
    bHip?.setAttribute('transform', `translate(0, -16.5) rotate(${backHipDeg.toFixed(1)})`);
    bKnee?.setAttribute('transform', `translate(0, 8.2) rotate(${backKneeDeg.toFixed(1)})`);
    fSh?.setAttribute('transform', `translate(0.5, -10.5) rotate(${frontArmDeg.toFixed(1)})`);
    fEl?.setAttribute('transform', `translate(0, 6.2) rotate(${frontElbowDeg.toFixed(1)})`);
    bSh?.setAttribute('transform', `translate(0.5, -10.5) rotate(${backArmDeg.toFixed(1)})`);
    bEl?.setAttribute('transform', `translate(0, 6.2) rotate(${backElbowDeg.toFixed(1)})`);
    bCase?.setAttribute('transform', `translate(0, 6.2) rotate(${caseDeg.toFixed(1)})`);
  };

  setJoints(
    refs.body,
    refs.frontHip,
    refs.frontKnee,
    refs.backHip,
    refs.backKnee,
    refs.frontShoulder,
    refs.frontElbow,
    refs.backShoulder,
    refs.backElbow,
    refs.briefcase
  );
  setJoints(
    refs.reflBody,
    refs.rFrontHip,
    refs.rFrontKnee,
    refs.rBackHip,
    refs.rBackKnee,
    refs.rFrontShoulder,
    refs.rFrontElbow,
    refs.rBackShoulder,
    refs.rBackElbow,
    refs.rBriefcase
  );
}

interface WalkerFigureSvgProps {
  cfg: MiniWalkerConfig;
  isReflection?: boolean;
  nodeRefs: WalkerNodeRefs;
}

function WalkerFigureSvg({ cfg, isReflection = false, nodeRefs }: WalkerFigureSvgProps) {
  const tone = isReflection ? '#000000' : cfg.tone;
  const farTone = isReflection ? '#000000' : cfg.farTone;

  return (
    <g
      ref={(el) => {
        if (isReflection) nodeRefs.refl = el;
        else nodeRefs.real = el;
      }}
      opacity={isReflection ? 0.16 : 1}
    >
      {/* Back leg */}
      <g
        ref={(el) => {
          if (isReflection) nodeRefs.rBackHip = el;
          else nodeRefs.backHip = el;
        }}
      >
        <line x1="0" y1="0" x2="0" y2="8.2" stroke={farTone} strokeWidth="3.2" strokeLinecap="round" />
        <g
          ref={(el) => {
            if (isReflection) nodeRefs.rBackKnee = el;
            else nodeRefs.backKnee = el;
          }}
        >
          <line x1="0" y1="0" x2="0" y2="8.2" stroke={farTone} strokeWidth="3.0" strokeLinecap="round" />
        </g>
      </g>

      {/* Upper body: back arm, torso, head, front arm */}
      <g
        ref={(el) => {
          if (isReflection) nodeRefs.reflBody = el;
          else nodeRefs.body = el;
        }}
      >
        {/* Back arm */}
        <g
          ref={(el) => {
            if (isReflection) nodeRefs.rBackShoulder = el;
            else nodeRefs.backShoulder = el;
          }}
        >
          <line x1="0" y1="0" x2="0" y2="6.2" stroke={farTone} strokeWidth="2.6" strokeLinecap="round" />
          <g
            ref={(el) => {
              if (isReflection) nodeRefs.rBackElbow = el;
              else nodeRefs.backElbow = el;
            }}
          >
            <line x1="0" y1="0" x2="0" y2="5.6" stroke={farTone} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>

        {/* Rounded pill torso */}
        <rect x="-3.5" y="-12.5" width="7" height="14.5" rx="3.5" fill={tone} />

        {/* Iconic round floating head */}
        <circle cx="0.6" cy="-18.2" r="4.0" fill={tone} />

        {/* Front arm */}
        <g
          ref={(el) => {
            if (isReflection) nodeRefs.rFrontShoulder = el;
            else nodeRefs.frontShoulder = el;
          }}
        >
          <line x1="0" y1="0" x2="0" y2="6.2" stroke={tone} strokeWidth="2.6" strokeLinecap="round" />
          <g
            ref={(el) => {
              if (isReflection) nodeRefs.rFrontElbow = el;
              else nodeRefs.frontElbow = el;
            }}
          >
            <line x1="0" y1="0" x2="0" y2="5.6" stroke={tone} strokeWidth="2.4" strokeLinecap="round" />
            {cfg.hasBriefcase && (
              <g
                ref={(el) => {
                  if (isReflection) nodeRefs.rBriefcase = el;
                  else nodeRefs.briefcase = el;
                }}
              >
                {/* Tiny briefcase with handle */}
                <path
                  d="M-4.2 2.2 H4.2 V8.0 H-4.2 Z M-2.0 2.2 V0.4 H2.0 V2.2"
                  fill={tone}
                  stroke={tone}
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
                <rect x="-1.1" y="0.9" width="2.2" height="1.2" fill="#FFFFFF" />
              </g>
            )}
          </g>
        </g>
      </g>

      {/* Front leg */}
      <g
        ref={(el) => {
          if (isReflection) nodeRefs.rFrontHip = el;
          else nodeRefs.frontHip = el;
        }}
      >
        <line x1="0" y1="0" x2="0" y2="8.2" stroke={tone} strokeWidth="3.2" strokeLinecap="round" />
        <g
          ref={(el) => {
            if (isReflection) nodeRefs.rFrontKnee = el;
            else nodeRefs.frontKnee = el;
          }}
        >
          <line x1="0" y1="0" x2="0" y2="8.2" stroke={tone} strokeWidth="3.0" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [percent, setPercent] = useState(0);
  const [contentExiting, setContentExiting] = useState(false);
  const [backdropExiting, setBackdropExiting] = useState(false);

  const progressLineRef = useRef<SVGLineElement | null>(null);
  const walkerRefs = useRef<WalkerNodeRefs[]>(WALKERS.map(() => createEmptyRefs()));
  const completedRef = useRef(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let backdropTimer = 0;
    let exitTimer = 0;
    let reducedTimer = 0;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      setPercent(100);
      progressLineRef.current?.setAttribute('x2', String(LINE_RIGHT));
      // First fade the tiny walkers/wordmark out cleanly against solid white,
      // then lift the white curtain so nothing clashes behind the headline.
      setContentExiting(true);
      backdropTimer = window.setTimeout(() => {
        setBackdropExiting(true);
        exitTimer = window.setTimeout(onComplete, BACKDROP_FADE_MS);
      }, CONTENT_FADE_MS);
    };

    // Initial crisp frame
    WALKERS.forEach((cfg, i) => {
      applyPose(walkerRefs.current[i], cfg, LINE_LEFT + cfg.startOffset, 0);
    });

    if (prefersReducedMotion) {
      progressLineRef.current?.setAttribute('x2', String(LINE_RIGHT));
      setPercent(100);
      reducedTimer = window.setTimeout(finish, 650);
      return () => {
        clearTimeout(reducedTimer);
        clearTimeout(backdropTimer);
        clearTimeout(exitTimer);
      };
    }

    const startTime = performance.now();
    let lastShownPct = -1;

    const step = (now: number) => {
      const elapsedMs = now - startTime;
      const elapsedSec = elapsedMs / 1000;
      const linearProgress = Math.min(1, elapsedMs / DURATION_MS);
      // Smooth ease-in-out curve for the progress bar
      const eased =
        linearProgress < 0.5
          ? 2 * linearProgress * linearProgress
          : 1 - Math.pow(-2 * linearProgress + 2, 2) / 2;

      const x2 = LINE_LEFT + LINE_WIDTH * eased;
      progressLineRef.current?.setAttribute('x2', x2.toFixed(2));

      const pctInt = Math.round(eased * 100);
      if (pctInt !== lastShownPct) {
        lastShownPct = pctInt;
        setPercent(pctInt);
      }

      const wrapSpan = LINE_WIDTH + 32;
      WALKERS.forEach((cfg, i) => {
        const localX = ((cfg.startOffset + elapsedSec * cfg.speed) % wrapSpan) - 16;
        applyPose(walkerRefs.current[i], cfg, LINE_LEFT + localX, elapsedSec);
      });

      if (linearProgress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(backdropTimer);
      clearTimeout(exitTimer);
      clearTimeout(reducedTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Caricamento di PeopleWork in corso"
      className={`fixed inset-0 z-50 bg-white flex flex-col items-center justify-center px-6 transition-opacity duration-300 ease-out ${
        backdropExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`w-full max-w-[360px] flex flex-col items-center gap-5 transition-opacity duration-200 ease-out ${
          contentExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <p className="font-[var(--font-display)] text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-black">
          PeopleWork
        </p>

        <svg
          viewBox="0 0 360 72"
          className="w-full h-auto select-none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="pw-line-clip">
              <rect x={LINE_LEFT} y="0" width={LINE_WIDTH} height="72" />
            </clipPath>
            <linearGradient id="pw-fade-left" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="pw-fade-right" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Tiny articulated walkers and subtle mirror reflections clipped to the line */}
          <g clipPath="url(#pw-line-clip)">
            {WALKERS.map((cfg, i) => (
              <WalkerFigureSvg
                key={`refl-${cfg.id}`}
                cfg={cfg}
                isReflection
                nodeRefs={walkerRefs.current[i]}
              />
            ))}
            {WALKERS.map((cfg, i) => (
              <WalkerFigureSvg
                key={`real-${cfg.id}`}
                cfg={cfg}
                nodeRefs={walkerRefs.current[i]}
              />
            ))}
          </g>

          {/* Soft white entrance/exit masks on both ends of the baseline */}
          <rect x={LINE_LEFT} y="0" width="24" height="72" fill="url(#pw-fade-left)" />
          <rect x={LINE_RIGHT - 24} y="0" width="24" height="72" fill="url(#pw-fade-right)" />

          {/* Crisp baseline track + active black progress line */}
          <line
            x1={LINE_LEFT}
            y1={LINE_Y}
            x2={LINE_RIGHT}
            y2={LINE_Y}
            stroke="#D4D4D4"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <line
            ref={progressLineRef}
            x1={LINE_LEFT}
            y1={LINE_Y}
            x2={LINE_LEFT}
            y2={LINE_Y}
            stroke="#000000"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>

        <p className="text-xs font-medium text-neutral-600 tabular-nums tracking-[0.04em]">
          {percent}%
        </p>
      </div>
    </div>
  );
}
