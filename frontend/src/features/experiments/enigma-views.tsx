/**
 * The drawings of the Enigma's page: `MachineView`, the rotors' windows and the lamps; `Paper`, what was typed and what lit up; `PathView`,
 * the current's way in and back; `TallyView`, how often each lamp lights up for one letter; `CribView`, the guessed word under the message.
 *
 * Apart from `enigma-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `enigma-sections.tsx` the text below it. Every letter and number drawn is the port's (`simulate/enigma.ts`).
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { LETTERS, PRESSES, type Drag, type Look } from "./simulate/enigma";
import { STAGE, VIEW_FRAME } from "./stage";

const FORTH_HUE = 0;
const BACK_HUE = 3;
/** A bulb behind its letter, the same by day and by night. */
const LIT = { glass: "#ffd166", ink: "#1f2937" } as const;

/** The rotors' names, as they are engraved. */
export const ROMAN: Readonly<Record<string, string>> = { "1": "I", "2": "II", "3": "III", "4": "IV", "5": "V" };

const MACHINE = {
  width: 364,
  height: 206,
  pitch: 38,
  radius: 16,
  rows: [94, 136, 178],
  windows: [138, 182, 226],
} as const;
const BOARD = ["QWERTZUIO", "ASDFGHJK", "PYXCVBNML"] as const;

/** The three windows with the rotors' letters, and the 26 lamps: the lit one yellow, the pressed key's ringed. */
export function MachineView({ look, rotors, pressed }: { look: Look; rotors: string; pressed: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const lit = look.cipher.slice(-1);
  return (
    <svg
      viewBox={`0 0 ${MACHINE.width} ${MACHINE.height}`}
      role="img"
      aria-label={t("experiments.enigma.view_machine")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MACHINE.windows.map((x, i) => (
        <g key={x}>
          <text x={x} y={20} fontSize={13} textAnchor="middle" className="fill-current">
            {ROMAN[rotors[i]]}
          </text>
          <rect x={x - 16} y={28} width={32} height={34} rx={4} fill="none" stroke="currentColor" />
          <text x={x} y={52} fontSize={20} fontWeight={700} textAnchor="middle" className="fill-current font-mono">
            {look.windows[i]}
          </text>
        </g>
      ))}
      {BOARD.map((row, r) =>
        [...row].map((letter, i) => {
          const x = MACHINE.width / 2 + (i - (row.length - 1) / 2) * MACHINE.pitch;
          const on = letter === lit;
          return (
            <g key={letter} data-testid={on ? "lit" : undefined}>
              <circle
                cx={x}
                cy={MACHINE.rows[r]}
                r={MACHINE.radius}
                fill={on ? LIT.glass : "none"}
                stroke={letter === pressed ? hue(BACK_HUE) : "currentColor"}
                strokeWidth={letter === pressed ? 3 : 1}
                strokeOpacity={letter === pressed ? 1 : 0.5}
              />
              <text
                x={x}
                y={MACHINE.rows[r] + 5}
                fontSize={14}
                fontWeight={on ? 700 : 400}
                textAnchor="middle"
                fill={on ? LIT.ink : "currentColor"}
              >
                {letter}
              </text>
            </g>
          );
        }),
      )}
    </svg>
  );
}

/** A line of the sheet, in the groups of five the machine's messages were sent in. */
export function Paper({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-caption text-muted">{label}</p>
      <p className="flex min-h-5 flex-wrap gap-x-2 font-mono text-sm" data-testid="paper">
        {(text.match(/.{1,5}/g) ?? []).map((group, i) => (
          <span key={i}>{group}</span>
        ))}
      </p>
    </div>
  );
}

/** The upright lines are the borders between the parts, from the reflector's side to the keys'. */
const PATH = { width: 364, height: 306, top: 34, step: 10.2, borders: [82, 142, 202, 262, 322], bend: 40 } as const;

/** The last letter's current: from the key at the right through the plugboard and the rotors to the reflector, and back another way. */
export function PathView({ path, rotors }: { path: string; rotors: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const y = (letter: string) => PATH.top + PATH.step * LETTERS.indexOf(letter);
  const line = (letters: string, xs: readonly number[]) =>
    [...letters].map((letter, i) => `${xs[i]},${y(letter).toFixed(1)}`).join(" ");
  const inward = [...PATH.borders].reverse();
  const heads = [
    { x: PATH.bend, says: t("experiments.enigma.chart.reflector") },
    ...[...rotors].map((rotor, i) => ({ x: (PATH.borders[i] + PATH.borders[i + 1]) / 2, says: ROMAN[rotor] })),
    { x: (PATH.borders[3] + PATH.borders[4]) / 2, says: t("experiments.enigma.chart.board") },
  ];
  return (
    <svg
      viewBox={`0 0 ${PATH.width} ${PATH.height}`}
      role="img"
      aria-label={t("experiments.enigma.view_path")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heads.map(({ x, says }, i) => (
        <text key={i} x={x} y={19} fontSize={12} textAnchor="middle" className="fill-current">
          {says}
        </text>
      ))}
      {PATH.borders.map((x) => (
        <g key={x}>
          {[...LETTERS].map((letter) => (
            <circle key={letter} cx={x} cy={y(letter)} r={1.4} fill="currentColor" fillOpacity={0.5} />
          ))}
        </g>
      ))}
      {path && (
        <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
          <polyline points={line(path.slice(0, 5), inward)} stroke={hue(FORTH_HUE)} data-testid="forth" />
          <polyline
            points={`${PATH.borders[0]},${y(path[4])} ${PATH.bend},${y(path[4])} ${PATH.bend},${y(path[5])} ${PATH.borders[0]},${y(path[5])}`}
            stroke="currentColor"
          />
          <polyline points={line(path.slice(5), PATH.borders)} stroke={hue(BACK_HUE)} data-testid="back" />
        </g>
      )}
      {path && (
        <g fontSize={14} fontWeight={700} textAnchor="middle">
          <text x={334} y={y(path[0]) + 5} fill={hue(FORTH_HUE)}>
            {path[0]}
          </text>
          <text x={351} y={y(path[9]) + 5} fill={hue(BACK_HUE)}>
            {path[9]}
          </text>
        </g>
      )}
    </svg>
  );
}

const TALLY = { width: 364, height: 226, left: 34, top: 34, foot: 180, pitch: 12.4, least: 70 } as const;

/** How often each lamp lit up while one letter was typed a thousand times; dashed, an even share among the 25 others. */
export function TallyView({ counts, letter }: { counts: readonly number[]; letter: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = Math.max(TALLY.least, ...counts);
  const y = (count: number) => TALLY.foot - ((TALLY.foot - TALLY.top) * count) / most;
  const x = (i: number) => TALLY.left + 4 + TALLY.pitch * i;
  const right = x(LETTERS.length);
  const even = PRESSES / (LETTERS.length - 1);
  return (
    <svg
      viewBox={`0 0 ${TALLY.width} ${TALLY.height}`}
      role="img"
      aria-label={t("experiments.enigma.view_tally")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {t("experiments.enigma.chart.lit")}
      </text>
      {[0, 20, 40, 60].map((tick) => (
        <text key={tick} x={TALLY.left - 6} y={y(tick) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {tick}
        </text>
      ))}
      {counts.map((count, i) => (
        <g key={LETTERS[i]}>
          <rect
            x={x(i) + 1.5}
            y={y(count)}
            width={TALLY.pitch - 3}
            height={TALLY.foot - y(count)}
            fill={hue(FORTH_HUE)}
          />
          <text
            x={x(i) + TALLY.pitch / 2}
            y={TALLY.foot + 16}
            fontSize={11}
            fontWeight={LETTERS[i] === letter ? 700 : 400}
            textAnchor="middle"
            fill={LETTERS[i] === letter ? hue(BACK_HUE) : "currentColor"}
          >
            {LETTERS[i]}
          </text>
        </g>
      ))}
      <path d={`M${TALLY.left},${TALLY.top} V${TALLY.foot} H${right}`} fill="none" stroke="currentColor" />
      <line x1={TALLY.left} y1={y(even)} x2={right} y2={y(even)} stroke="currentColor" strokeDasharray="5 4" />
      <text x={(TALLY.left + right) / 2} y={TALLY.foot + 37} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.enigma.chart.lamp")}
      </text>
    </svg>
  );
}

const CRIB = { width: 364, height: 164, left: 12, cell: 13.6, rows: [46, 68], strip: 124 } as const;

/** The stretch of the message above the guessed word, the letters that meet themselves boxed; below, a box for every place of the word:
 *  filled where it cannot stand, the one looked at marked. */
export function CribView({ drag, word, place }: { drag: Drag; word: string; place: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const places = drag.clashes.length;
  const wide = (CRIB.width - 2 * CRIB.left) / Math.max(places, 1);
  const above = drag.message.slice(place, place + word.length);
  const rows = [
    { key: "message", letters: above, y: CRIB.rows[0], says: 21 },
    { key: "word", letters: word, y: CRIB.rows[1], says: 93 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CRIB.width} ${CRIB.height}`}
      role="img"
      aria-label={t("experiments.enigma.view_crib")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[...word].map(
        (letter, i) =>
          letter === above[i] && (
            <rect
              key={i}
              x={CRIB.left + CRIB.cell * i}
              y={CRIB.rows[0] - 14}
              width={CRIB.cell}
              height={CRIB.rows[1] - CRIB.rows[0] + 20}
              rx={3}
              fill={hue(BACK_HUE)}
              fillOpacity={0.2}
              stroke={hue(BACK_HUE)}
              data-testid="clash"
            />
          ),
      )}
      {rows.map(({ key, letters, y, says }) => (
        <g key={key}>
          <text x={CRIB.left} y={says} fontSize={12} className="fill-current">
            {t(`experiments.enigma.chart.${key}`)}
          </text>
          {[...letters].map((letter, i) => (
            <text
              key={i}
              x={CRIB.left + CRIB.cell * (i + 0.5)}
              y={y}
              fontSize={14}
              textAnchor="middle"
              className="fill-current font-mono"
            >
              {letter}
            </text>
          ))}
        </g>
      ))}
      {drag.clashes.map((count, k) => (
        <rect
          key={k}
          x={CRIB.left + wide * k + 0.5}
          y={CRIB.strip}
          width={wide - 1}
          height={14}
          fill={count ? "currentColor" : "none"}
          fillOpacity={0.45}
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
      {places > 0 && (
        <path
          d={`M${(CRIB.left + wide * (place + 0.5)).toFixed(1)},${CRIB.strip - 2} l-5,-8 h10 z`}
          fill={hue(BACK_HUE)}
        />
      )}
      {places > 0 && (
        <g fontSize={12} className="fill-current">
          <text x={CRIB.left} y={CRIB.strip + 29}>
            1
          </text>
          <text x={CRIB.width - CRIB.left} y={CRIB.strip + 29} textAnchor="end">
            {places}
          </text>
          <text x={CRIB.width / 2} y={CRIB.strip + 29} textAnchor="middle">
            {t("experiments.enigma.chart.place")}
          </text>
        </g>
      )}
    </svg>
  );
}
