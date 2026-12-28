import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DidgeridooRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/didgeridoo";
import { useSlidingTones, type Voice } from "./consonance-sound";
import { DidgeridooComputed, DidgeridooModel, DidgeridooTrick } from "./didgeridoo-sections";
import { BreathChart, END_S, PlayerView } from "./didgeridoo-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  droneHz,
  figures,
  moment,
  partialsDb,
  RANGES,
  TOP_HZ,
  type Figures as PlayerFigures,
  type Moment,
  type Player,
} from "./simulate/didgeridoo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.25, 1];
type Part = "breath" | "mouth" | "pipe";
const PARTS: readonly Part[] = ["breath", "mouth", "pipe"];
/** The buttons: what each changes of the page's start, and which sliders it shows. */
const PICTURES: readonly { key: string; part: Part; change: Partial<Player> }[] = [
  { key: "tongue_up", part: "mouth", change: {} },
  { key: "tongue_down", part: "mouth", change: { passage_mm: 20 } },
  { key: "slow_sniff", part: "breath", change: { sniff_s: 0.5 } },
  { key: "long_blow", part: "breath", change: { blow_s: 4 } },
];
/** The sliders by part: unit, step, digits and marks. */
const SLIDERS: Record<Part, readonly { key: keyof Player; unit: string; step: number; digits: number }[]> = {
  breath: [
    { key: "sniff_s", unit: "s", step: 0.05, digits: 2 },
    { key: "blow_s", unit: "s", step: 0.1, digits: 1 },
    { key: "cheeks_ml", unit: "ml", step: 5, digits: 0 },
    { key: "flow_l_s", unit: "l/s", step: 0.01, digits: 2 },
  ],
  mouth: [
    { key: "passage_mm", unit: "mm", step: 0.5, digits: 1 },
    { key: "formant_hz", unit: "Hz", step: 10, digits: 0 },
  ],
  pipe: [
    { key: "length_m", unit: "m", step: 0.05, digits: 2 },
    { key: "bell_mm", unit: "mm", step: 1, digits: 0 },
  ],
};
/** As many voices as the lowest drone the sliders reach has partials: a higher one leaves some silent. */
const VOICES = 68;

/** From here on, s, the lungs' time is told in minutes: a shortfall of a millilitre lasts for hours. */
const LONG_S = 120;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The player a check case asks for, over the page's. */
function playerFrom(current: Player, setting: CheckSetting): Player {
  const next = { ...current };
  for (const key of Object.keys(RANGES) as (keyof Player)[])
    next[key] = clamp(settingNumber(setting, key, current[key]), RANGES[key]);
  return next;
}

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.didgeridoo.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * One pipe, one tone, a hundred colours (`experiments.didgeridoo`): a tone that goes on while the player inhales, and the mouth that
 * colours it, from the browser port (`simulate/didgeridoo.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. The sound is silent until switched on, and nothing is stored.
 */
export function DidgeridooPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.didgeridoo as DidgeridooRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="didgeridoo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.didgeridoo.at.tone")}</p>
          <p>{t("experiments.didgeridoo.at.you")}</p>
        </>
      }
      whatHappens={<DidgeridooModel player={start ?? null} />}
      computed={<DidgeridooComputed />}
      sweetSpot={<DidgeridooTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DidgeridooPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Blow, sniff, blow, for the overview. */
export function DidgeridooPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.didgeridoo as DidgeridooRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Player } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + SPEEDS[0] * dt) % END_S));
  return <PlayerView player={start} now={moment(start, clock)} />;
}

/** What the breath and the mouth make of the tone, in two sentences. */
function useVerdict(shown: PlayerFigures): string {
  const { p, n } = useWords();
  const lasts = shown.lasts_s === null ? "" : n(shown.lasts_s, 0);
  const gapAndEmpty = shown.breath === "gap" && shown.lasts_s !== null;
  const slowly = shown.lasts_s !== null && shown.lasts_s >= LONG_S ? "_slowly" : "";
  const breath = p(`status.${gapAndEmpty ? "gap_drains" : shown.breath}${slowly}`, {
    gap: n(shown.gap_s, 2),
    time: lasts,
    minutes: shown.lasts_s === null ? "" : n(shown.lasts_s / 60, 0),
    short: n(1000 * shown.short_l, 0),
  });
  const mouth = p(shown.clear ? "status.clear" : "status.faint", {
    peak: n(shown.peak_hz, 0),
    rise: n(shown.rise_db, 1),
  });
  return `${breath} ${mouth}`;
}

function Tiles({ shown }: { shown: PlayerFigures }) {
  const { p, n } = useWords();
  const tile = (key: string, value: number, digits: number, unit: string, note?: Record<string, string>) => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
    note: p(`tiles.${key}_note`, note),
  });
  return (
    <Figures
      tiles={[
        tile("cheeks", shown.cheeks_need_ml, 0, "ml"),
        tile("nose", shown.nose_l_s, 1, "l/s"),
        // Rounded down to the slider's step: rounded up, the figure itself would not be made good.
        tile("longest", Math.floor(10 * shown.longest_s + 1e-9) / 10, 1, "s"),
        tile("drone", shown.drone_hz, 0, "Hz"),
        tile("ratio", shown.ratio, 2, ""),
        tile("peak", shown.peak_hz, 0, "Hz", { partial: String(shown.partial) }),
        tile("rise", shown.rise_db, 1, "dB"),
        tile("swing", shown.swing_db, 1, "dB", { valley: n(shown.valley_hz, 0) }),
      ]}
    />
  );
}

/** The partials as computed, each a sine; silent until switched on, and wherever the tone breaks off. */
function Sound({ player, phase }: { player: Player; phase: Moment["phase"] }) {
  const { p } = useWords();
  const [on, setOn] = useState(false);
  const voices = useMemo<Voice[]>(() => {
    const drone = droneHz(player);
    const levels = phase === "blow" || phase === "sniff" ? partialsDb(player, phase === "sniff") : [];
    // Where the tone has no partial the voice keeps a place in the range, silent.
    return Array.from({ length: VOICES }, (_, i) => ({
      hz: Math.min((i + 1) * drone, TOP_HZ),
      level: i < levels.length ? 10 ** (levels[i] / 20) : 0,
    }));
  }, [player, phase]);
  const { available } = useSlidingTones(on, voices);
  return <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />;
}

function Sliders({ part, player, onChange }: { part: Part; player: Player; onChange: (to: Partial<Player>) => void }) {
  const { p } = useWords();
  return (
    <>
      {SLIDERS[part].map(({ key, unit, step, digits }) => (
        <SliderField
          key={key}
          label={p(`sliders.${key}`)}
          hint={p(`sliders.${key}_hint`)}
          unit={unit}
          value={player[key]}
          min={RANGES[key][0]}
          max={RANGES[key][1]}
          step={step}
          digits={digits}
          onChange={(v) => onChange({ [key]: clamp(v, RANGES[key]) })}
        />
      ))}
    </>
  );
}

function DidgeridooPlay({ start }: { start: Player }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({ initially: startsRunning });
  const [player, setPlayer] = useState<Player>(start);
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const [part, setPart] = useState<Part>("breath");
  const shown = useMemo(() => figures(player), [player]);
  const verdict = useVerdict(shown);
  const now = moment(player, clock);

  useFrameLoop(running, (dt) => {
    const next = clock + speed * dt;
    if (next >= END_S) setRunning(false);
    setClock(Math.min(next, END_S));
  });

  const run = (on: boolean) => {
    if (on && clock >= END_S) setClock(0);
    setRunning(on);
  };
  /** Another breath begins with full lungs; the mouth and the tube change while the player plays on. */
  const change = (to: Partial<Player>) => {
    setPlayer({ ...player, ...to });
    if (SLIDERS.breath.some(({ key }) => key in to)) setClock(0);
  };

  // A check case's "Set it up": its player, from the first blow.
  useCheckSetting("didgeridoo", (setting) => {
    setPlayer(playerFrom(player, setting));
    setClock(0);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < END_S} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {PICTURES.map(({ key, part: its, change: to }) => (
              <Button
                key={key}
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPlayer({ ...start, ...to });
                  setClock(0);
                  setPart(its);
                }}
              >
                {p(`pictures.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PlayerView player={player} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BreathChart player={player} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.didgeridoo.chart.breath_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p role="status" className="text-sm font-medium text-primary tabular-nums">
            {verdict}
          </p>
          <ToggleGroup<Part>
            label={p("part")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={part}
            onChange={setPart}
            options={PARTS.map((value) => ({ value, label: p(`parts.${value}`) }))}
          />
          <Sliders part={part} player={player} onChange={change} />
          <Tiles shown={shown} />
          <Sound player={player} phase={now.phase} />
        </div>
      </div>
    </WidgetCard>
  );
}
