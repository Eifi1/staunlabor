/**
 * The drawings of the page on the words of a list: `RunView` (the card with the words, and which places of the visitor's lists came
 * back), `CurveView` (the model's list, place by place) and `PauseView` (the same list at once and after half a minute of counting).
 *
 * Apart from `wordlist-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the port's
 * (`simulate/wordlist.ts`) or the visitor's own answer.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { LIST, MEASURED, curve, type Setup, type Tally } from "./simulate/wordlist";
import { STAGE, VIEW_FRAME } from "./stage";

/** When the visitor writes the words down: at once, or after counting backwards. */
export type Mode = "now" | "pause";

/** The card is dark in both appearances, as the other pages' cards. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";

const NOW_HUE = 2;
const PAUSE_HUE = 4;
const FOUND_HUE = 0;

const W = 400;
const LEFT = 40;
const RIGHT = 392;

/** The shares' axis: three lines from 0 to 100 %, `y` where a share stands. */
function ShareAxis({ y }: { y: (share: number) => number }) {
  return (
    <g>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line x1={LEFT} y1={y(share)} x2={RIGHT} y2={y(share)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={LEFT - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${100 * share}\u00a0%`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The places' numbers: the first, every fifth and the last, the fifths too near the last left out. */
function PlaceNumbers({ words, x, y }: { words: number; x: (place: number) => number; y: number }) {
  const step = words > 20 ? 10 : 5;
  const places = Array.from({ length: words }, (_, k) => k + 1).filter(
    (place) => place === 1 || place === words || (place % step === 0 && words - place > step / 3),
  );
  return (
    <g>
      {places.map((place) => (
        <text key={place} x={x(place)} y={y} fontSize={11} textAnchor="middle" className="fill-current">
          {place}
        </text>
      ))}
    </g>
  );
}

const RUN = { height: 250, card: 104, top: 146, bottom: 214 } as const;

/** The test: the card on top; under it which places came back, or while a list is on only how far it is. */
export function RunView({
  face,
  progress,
  tallies,
}: {
  /** What the card shows, and how large. */
  face: { text: string; size: number };
  /** While a list is on: what is happening now, in words. */
  progress: string | null;
  tallies: Record<Mode, Tally | null>;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const slot = (RIGHT - LEFT) / LIST;
  const x = (place: number) => LEFT + (place - 0.5) * slot;
  const y = (share: number) => RUN.bottom - share * (RUN.bottom - RUN.top);
  const modes = [
    { mode: "now", colour: hue(NOW_HUE), at: 0 },
    { mode: "pause", colour: hue(PAUSE_HUE), at: 1 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${W} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.wordlist.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={16} y={8} width={W - 32} height={RUN.card} rx={8} fill={PAPER} />
      <text
        x={W / 2}
        y={8 + RUN.card / 2 + face.size * 0.35}
        fontSize={face.size}
        fontWeight={600}
        textAnchor="middle"
        fill={PRINT}
      >
        {face.text}
      </text>
      {progress !== null ? (
        <text x={W / 2} y={180} fontSize={17} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      ) : (
        <g>
          {modes.map(({ mode, colour, at }) => (
            <g key={mode}>
              <rect x={LEFT + at * 176} y={124} width={9} height={9} fill={colour} />
              <text x={LEFT + 14 + at * 176} y={133} fontSize={11} className="fill-current">
                {t(`experiments.wordlist.chart.${mode}`)}
              </text>
            </g>
          ))}
          <ShareAxis y={y} />
          <PlaceNumbers words={LIST} x={x} y={229} />
          <text x={RIGHT} y={244} fontSize={11} textAnchor="end" className="fill-current">
            {t("experiments.wordlist.chart.place")}
          </text>
          {modes.map(({ mode, colour, at }) => (
            <g key={mode} data-testid={tallies[mode] ? `places-${mode}` : undefined}>
              {tallies[mode]?.places.map((share, k) => (
                <rect key={k} x={x(k + 1) - 9 + at * 9} y={y(share)} width={8} height={y(0) - y(share)} fill={colour} />
              ))}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

const CURVE = { height: 250, top: 52, bottom: 212 } as const;

/** The curve measured with this very list, if there is one. */
const measuredOf = ({ words, pace_s, pause_s }: Setup) =>
  MEASURED.find(([n, pace, pause]) => n === words && pace === pace_s && pause === pause_s)?.[3] ?? null;

/** The model's list: at every place how likely the word is still being repeated, and how likely it is found though it is not. */
export function CurveView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = curve(setup);
  const measured = measuredOf(setup);
  const slot = (RIGHT - LEFT) / setup.words;
  const x = (place: number) => LEFT + (place - 0.5) * slot;
  const y = (share: number) => CURVE.bottom - share * (CURVE.bottom - CURVE.top);
  const wide = slot * 0.78;
  const legend = [
    { key: "kept", colour: hue(NOW_HUE), at: LEFT, line: 0 },
    { key: "found", colour: hue(FOUND_HUE), at: LEFT, line: 1 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${W} ${CURVE.height}`}
      role="img"
      aria-label={t("experiments.wordlist.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {legend.map(({ key, colour, at, line }) => (
        <g key={key}>
          <rect x={at} y={9 + line * 16} width={9} height={9} fill={colour} />
          <text x={at + 14} y={18 + line * 16} fontSize={11} className="fill-current">
            {t(`experiments.wordlist.chart.${key}`)}
          </text>
        </g>
      ))}
      {measured && (
        <g>
          <circle cx={272} cy={13.5} r={3.4} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.8} />
          <text x={282} y={18} fontSize={11} className="fill-current">
            {t("experiments.wordlist.chart.measured")}
          </text>
        </g>
      )}
      <ShareAxis y={y} />
      <PlaceNumbers words={setup.words} x={x} y={227} />
      <text x={RIGHT} y={243} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.wordlist.chart.place")}
      </text>
      {words.map((word, k) => (
        <g key={k}>
          <rect
            x={x(k + 1) - wide / 2}
            y={y(word.found)}
            width={wide}
            height={y(0) - y(word.found)}
            fill={hue(FOUND_HUE)}
          />
          <rect
            x={x(k + 1) - wide / 2}
            y={y(word.recall)}
            width={wide}
            height={y(word.found) - y(word.recall)}
            fill={hue(NOW_HUE)}
          />
        </g>
      ))}
      <rect
        x={x(setup.place) - wide / 2 - 1.5}
        y={y(words[setup.place - 1].recall) - 1.5}
        width={wide + 3}
        height={y(0) - y(words[setup.place - 1].recall) + 3}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={1.8}
        data-testid="looked-at"
      />
      {measured?.map((share, k) => (
        <circle
          key={k}
          cx={x(k + 1)}
          cy={y(share)}
          r={3.4}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.8}
          data-testid="measured"
        />
      ))}
    </svg>
  );
}

const PAUSE = { height: 236, top: 48, bottom: 200 } as const;

/** Twenty words recalled at once and after 30 s of counting backwards: measured as dots, the model as lines. */
export function PauseView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = MEASURED.filter(([words]) => words === 20).map(([words, pace_s, pause_s, shares]) => ({
    mode: pause_s === 0 ? ("now" as const) : ("pause" as const),
    colour: hue(pause_s === 0 ? NOW_HUE : PAUSE_HUE),
    shares,
    model: curve({ words, pace_s, pause_s, place: 1 }).map((word) => word.recall),
  }));
  const x = (place: number) => LEFT + 10 + ((place - 1) / 19) * (RIGHT - LEFT - 20);
  const y = (share: number) => PAUSE.bottom - share * (PAUSE.bottom - PAUSE.top);
  return (
    <svg
      viewBox={`0 0 ${W} ${PAUSE.height}`}
      role="img"
      aria-label={t("experiments.wordlist.view_pause")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {curves.map(({ mode, colour }, k) => (
        <g key={mode}>
          <rect x={LEFT} y={9 + k * 16} width={9} height={9} fill={colour} />
          <text x={LEFT + 14} y={18 + k * 16} fontSize={11} className="fill-current">
            {t(`experiments.wordlist.chart.${mode}`)}
          </text>
        </g>
      ))}
      <ShareAxis y={y} />
      <PlaceNumbers words={20} x={x} y={215} />
      <text x={RIGHT} y={230} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.wordlist.chart.place")}
      </text>
      {curves.map(({ mode, colour, shares, model }) => (
        <g key={mode}>
          <polyline
            points={model.map((share, k) => `${x(k + 1).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2}
          />
          {shares.map((share, k) => (
            <circle key={k} cx={x(k + 1)} cy={y(share)} r={3.4} fill={colour} />
          ))}
        </g>
      ))}
    </svg>
  );
}
