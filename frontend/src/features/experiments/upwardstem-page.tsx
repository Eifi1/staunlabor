import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { UpwardstemRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/upwardstem";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DAY_H,
  DISC_H,
  LENGTH_CM,
  NEAR_DEG,
  POTS,
  STRAIGHTEN_H,
  TILT_DEG,
  figures,
  run,
  type Pot,
  type Setup,
  type StemFigures,
} from "./simulate/upwardstem";
import { SIDE } from "./stage";
import { UpwardstemComputed, UpwardstemModel, UpwardstemTrick } from "./upwardstem-sections";
import { StemView, TipView } from "./upwardstem-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons: what each sets. */
const SCENES = [
  ["feels", { straighten_h: 0.3, pot: "still" }],
  ["blind", { straighten_h: 0, pot: "still" }],
  ["turned", { straighten_h: 0.3, pot: "disc", disc_h: 2 }],
] as const satisfies readonly (readonly [string, Partial<Setup>])[];
/** Hours of the plant's day in a second of ours. */
const PACE_H_S = 1.5;
/** Less than this past upright is not called going past, degrees. */
const OVER_DEG = 0.5;
/** Further than this from where it would come to rest, the tip has not settled when the day is over, degrees. */
const SETTLED_DEG = 1;
/** The preview: the hours it shows, and how long it rests at their end, s. */
const PREVIEW = { until_h: 12, rest_s: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** Whole and half hours, as the engine takes the disc's. */
const halves = (hours: number) => Math.round(2 * clamp(hours, DISC_H)) / 2;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.upwardstem.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The reader's day, and the same stem's without a feeling for its own bend. */
function useDays(setup: Setup) {
  return useMemo(() => {
    const rows = run(setup);
    return { rows, blind: run({ ...setup, straighten_h: 0 }), shown: figures(setup, rows) };
  }, [setup]);
}

/**
 * The stem that finds its way up (`experiments.upwardstem`): a potted plant laid on its side bends until its tip points up again, from
 * the browser port (`simulate/upwardstem.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function UpwardstemPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.upwardstem as UpwardstemRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="upwardstem"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.upwardstem.at.pot")}</p>
          <p>{t("experiments.upwardstem.at.you")}</p>
        </>
      }
      whatHappens={<UpwardstemModel />}
      computed={<UpwardstemComputed />}
      sweetSpot={<UpwardstemTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <UpwardstemPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The plant laid level finding its way up, again and again, for the overview. */
export function UpwardstemPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.upwardstem as UpwardstemRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const { rows, blind } = useDays(start);
  const [clock, setClock] = useState(0);
  const round = PREVIEW.until_h / PACE_H_S + PREVIEW.rest_s;
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % round));
  return <StemView setup={start} rows={rows} blind={blind} hour={Math.min(PREVIEW.until_h, clock * PACE_H_S)} />;
}

type Outcome =
  | "endless"
  | "over"
  | "swinging"
  | "short"
  | "late"
  | "slow"
  | "upright"
  | "leaning"
  | "disc_first"
  | "disc_kept"
  | "disc";

/** How far from the vertical the tip is when the day is over, degrees. */
const lastOf = (setup: Setup, shown: StemFigures) => setup.tilt_deg - shown.day_deg;

/** Which sentence is true of this day. */
function outcomeOf(setup: Setup, shown: StemFigures): Outcome {
  if (setup.pot === "disc") {
    if (setup.disc_h === 0) return "disc_first";
    return shown.rest_deg === null ? "disc_kept" : "disc";
  }
  if (shown.rest_deg === null) return "endless";
  // The resting angle is that of unlimited time; a slow stem is not there when the drawing's day ends.
  const settled = Math.abs(lastOf(setup, shown) - shown.rest_deg) <= SETTLED_DEG;
  if (shown.over_deg >= OVER_DEG) return settled ? "over" : "swinging";
  if (shown.rest_deg >= NEAR_DEG) return settled ? "short" : "late";
  if (shown.near_h === 0) return "leaning";
  return shown.near_h === null ? "slow" : "upright";
}

function StatusLine({ setup, shown }: { setup: Setup; shown: StemFigures }) {
  const { p, n } = useWords();
  const values = {
    near: n(shown.near_h ?? 0, 1),
    vertical: n(shown.vertical_h ?? 0, 1),
    over: n(shown.over_deg, 1),
    rest: n(shown.rest_deg ?? 0, 1),
    now: n(Math.abs(lastOf(setup, shown)), 1),
    disc: n(setup.disc_h, 1),
    put: n(shown.put_deg, 1),
    day: n(shown.day_deg, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${outcomeOf(setup, shown)}`, values)}
    </p>
  );
}

function Controls({
  setup,
  hour,
  onChange,
  onHour,
  onHold,
}: {
  setup: Setup;
  hour: number;
  onChange: (change: Partial<Setup>) => void;
  onHour: (hour: number) => void;
  onHold: () => void;
}) {
  const { p } = useWords();
  return (
    <>
      {/* A number typed while the clock runs would be overwritten by the next frame: the reader in the field stops it. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("hour")}
          unit="h"
          value={hour}
          min={0}
          max={DAY_H}
          step={0.1}
          digits={1}
          onChange={(v) => onHour(clamp(v, [0, DAY_H]))}
        />
      </div>
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={5}
        digits={0}
        marks={[90]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("straighten")}
        unit="1/h"
        value={setup.straighten_h}
        min={STRAIGHTEN_H[0]}
        max={STRAIGHTEN_H[1]}
        step={0.05}
        digits={2}
        hint={p("straighten_hint")}
        onChange={(v) => onChange({ straighten_h: clamp(v, STRAIGHTEN_H) })}
      />
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.length_cm}
        min={LENGTH_CM[0]}
        max={LENGTH_CM[1]}
        step={0.5}
        digits={1}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_cm: clamp(v, LENGTH_CM) })}
      />
      {setup.pot === "disc" && (
        <SliderField
          label={p("disc_after")}
          unit="h"
          value={setup.disc_h}
          min={DISC_H[0]}
          max={DISC_H[1]}
          step={0.5}
          digits={1}
          onChange={(v) => onChange({ disc_h: halves(v) })}
        />
      )}
    </>
  );
}

function Tiles({ setup, shown }: { setup: Setup; shown: StemFigures }) {
  const { p, n } = useWords();
  const own: Tile[] =
    setup.pot === "disc"
      ? [
          { key: "put", label: p("put_tile"), value: shown.put_deg, digits: 1, unit: "°" },
          {
            key: "day",
            label: p("day_tile"),
            value: shown.day_deg,
            digits: 1,
            unit: "°",
            note: p("tremble_note", { tremble: n(shown.tremble_deg, 1) }),
          },
        ]
      : [
          {
            key: "vertical",
            label: p("vertical_tile"),
            value: shown.vertical_h,
            digits: 1,
            unit: "h",
            note: shown.vertical_h === null ? p("not_today") : undefined,
          },
          { key: "over", label: p("over_tile"), value: shown.over_deg, digits: 1, unit: "°" },
          { key: "places", label: p("places_tile"), value: shown.places, digits: 0, note: p("places_note") },
          {
            key: "rest",
            label: p("rest_tile"),
            value: shown.rest_deg,
            digits: 1,
            unit: "°",
            note: shown.rest_deg === null ? p("never") : undefined,
          },
        ];
  return (
    <Figures
      tiles={[
        { key: "start", label: p("start_tile"), value: shown.start_deg_h, digits: 1, unit: "°/h" },
        {
          key: "bending",
          label: p("bending_tile"),
          value: shown.bending,
          digits: 1,
          note: shown.bending === null ? p("no_end") : undefined,
        },
        ...own,
      ]}
    />
  );
}

/** A check case's plant. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  return {
    tilt_deg: clamp(settingNumber(setting, "tilt_deg", was.tilt_deg), TILT_DEG),
    length_cm: clamp(settingNumber(setting, "length_cm", was.length_cm), LENGTH_CM),
    straighten_h: clamp(settingNumber(setting, "straighten_h", was.straighten_h), STRAIGHTEN_H),
    pot: POTS.find((pot) => pot === setting.pot) ?? was.pot,
    disc_h: halves(settingNumber(setting, "disc_h", was.disc_h)),
  };
}

function UpwardstemPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  // The plant lies there until the reader lets the day pass.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** Since the pot was laid down, h. */
  const [hour, setHour] = useState(0);
  const { rows, blind, shown } = useDays(setup);

  useFrameLoop(running, (dt) => {
    const next = Math.min(DAY_H, hour + dt * PACE_H_S);
    setHour(next);
    if (next >= DAY_H) setRunning(false);
  });

  /** Run and Pause; a day that is over begins anew. */
  const go = (on: boolean) => {
    if (on && hour >= DAY_H) setHour(0);
    setRunning(on);
  };
  /** Another plant or pot: just laid down, it waits. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setHour(0);
    setRunning(false);
  };
  /** An hour chosen by hand ends the run, or the next frame would overwrite it. */
  const pick = (chosen: number) => {
    setHour(chosen);
    setRunning(false);
  };

  useCheckSetting("upwardstem", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={hour > 0 && hour < DAY_H} onRunningChange={go} />
          <RestartButton onClick={() => setHour(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {SCENES.map(([key, scene]) => (
              <Button
                key={key}
                variant="secondary"
                size="sm"
                onClick={() => {
                  change(scene);
                  setRunning(true);
                }}
              >
                {p(key)}
              </Button>
            ))}
          </div>
          <ToggleGroup
            label={p("pot")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.pot}
            onChange={(pot: Pot) => change({ pot })}
            options={POTS.map((pot) => ({ value: pot, label: p(`pots.${pot}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StemView setup={setup} rows={rows} blind={blind} hour={hour} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.pot}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <TipView setup={setup} rows={rows} blind={blind} hour={hour} />
            <figcaption className="text-center text-caption text-muted">{p("caption_tip")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine setup={setup} shown={shown} />
          <Controls setup={setup} hour={hour} onChange={change} onHour={pick} onHold={() => setRunning(false)} />
          <Tiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
