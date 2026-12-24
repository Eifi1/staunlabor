import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DrumComputed, DrumModel, DrumTrick } from "./drum-sections";
import { LadderView, MeshView, TopView, type Picture } from "./drum-views";
import { CHECKS } from "./checks/drum";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  STILL,
  STRIKE_MOST,
  drivenWeight,
  figures,
  lastFlashS,
  ladder,
  nodalCircles,
  nodalDiameters,
  shares,
  struck,
  struckWeights,
  type DrumFigures,
  type Membrane,
  type Mode,
} from "./simulate/drum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The page's start, as the defaults carry it: the membrane, the mode it swings in, the lamp. */
type DrumStart = Membrane & { m: number; n: number; lamp_hz: number };

/** Where the membrane was struck, a share of the radius from the middle and an angle; none while a mode is driven. */
type Strike = { rho: number; angle: number } | null;

/** Everything the reader sets: the tension (the membrane), the mode looked at, the lamp, the strike. */
interface Setup {
  membrane: Membrane;
  mode: Mode;
  lamp_hz: number;
  strike: Strike;
}

/** The lamp's dial, flashes a second (a logarithmic slider), and the tension's, N a metre. */
const LAMP = { lowest: 2, highest: 1200 } as const;
const TENSION = { lowest: 100, highest: 1600 } as const;
/** "1 Hz slower": the lamp a hertz under the mode's tone, so it seems to swing once a second. */
const NUDGE_HZ = 1;
/** Where a strike lands when the reader picks "Struck" without tapping: halfway out. */
const FIRST_STRIKE = { rho: 0.5, angle: 0 };
/** The status names how fast the lowest few others seem to swing after a strike. */
const OTHERS_NAMED = 3;

const keyOf = ([m, n]: Mode) => `${m},${n}`;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: DrumStart): Setup {
  const { radius_m, tension_n_m, density_kg_m2 } = start;
  return {
    membrane: { radius_m, tension_n_m, density_kg_m2 },
    mode: [start.m, start.n],
    lamp_hz: start.lamp_hz,
    strike: null,
  };
}

/** The setup a check case asks for, over the reader's: a mode driven, its tension, its lamp. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const mode: Mode = [settingNumber(setting, "m", current.mode[0]), settingNumber(setting, "n", current.mode[1])];
  return {
    membrane: { ...current.membrane, tension_n_m: settingNumber(setting, "tension_n_m", current.membrane.tension_n_m) },
    mode,
    lamp_hz: settingNumber(setting, "lamp_hz", current.lamp_hz),
    strike: setting.excitation === "strike" ? current.strike : null,
  };
}

/** One list per mode driven alone, kept: a view works its shapes out again only for a new list. */
const ALONE = new Map<string, readonly Mode[]>();

function alone(mode: Mode): readonly Mode[] {
  const key = keyOf(mode);
  const kept = ALONE.get(key) ?? [mode];
  ALONE.set(key, kept);
  return kept;
}

/** The membrane at `t_s` as the lamp shows it: the mode driven, or every mode of the ladder after the strike. */
function pictureOf(setup: Setup, tS: number): Picture {
  const flash = lastFlashS(tS, setup.lamp_hz);
  if (!setup.strike) {
    const [m, n] = setup.mode;
    return { modes: alone(setup.mode), weights: [drivenWeight(setup.membrane, m, n, flash)], amps: [1], axis: 0 };
  }
  return {
    modes: ladder(),
    weights: struckWeights(setup.membrane, setup.strike.rho, flash),
    amps: struck(setup.strike.rho).map(Math.abs),
    axis: setup.strike.angle,
  };
}

/**
 * The vibrating drumhead (`experiments.drum`): a round membrane under a
 * flashing lamp, swinging in one of its modes or struck, drawn as the flashes
 * show it, from the browser port (`simulate/drum.ts`, held to the engine by
 * `simulate.test.ts`). No route: the membrane comes with the defaults.
 */
export function DrumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.drum as DrumStart | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="drum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drum.at.membrane")}</p>
          <p>{t("experiments.drum.at.lamp")}</p>
          <p>{t("experiments.drum.at.strike")}</p>
        </>
      }
      whatHappens={<DrumModel />}
      computed={<DrumComputed />}
      sweetSpot={<DrumTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DrumPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The membrane as the page starts, creeping through its mode under the lamp, for the overview. */
export function DrumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drum as DrumStart | undefined;
  return start ? <DrumPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The excitation and the mode looked at, above the views (beside them from `2xl` up). */
function DrumChoices({
  setup,
  onSetup,
  onStrike,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  onStrike: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.drum.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("excitation")}
        labelPlacement="above"
        size="sm"
        value={setup.strike ? "strike" : "mode"}
        onChange={(v: "mode" | "strike") => {
          if (v === "mode") onSetup({ ...setup, strike: null });
          else if (!setup.strike) onStrike();
        }}
        options={[
          { value: "mode", label: p("excitations.mode") },
          { value: "strike", label: p("excitations.strike") },
        ]}
      />
      <ToggleGroup
        label={p("mode")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={keyOf(setup.mode)}
        onChange={(v: string) => {
          const [m, n] = v.split(",").map(Number);
          onSetup({ ...setup, mode: [m, n] });
        }}
        options={ladder().map(([m, n]) => ({ value: keyOf([m, n]), label: `${m},${n}` }))}
      />
    </>
  );
}

/** What the reader is told: the mode under the lamp, or after a strike what stands and how fast the others seem. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  f: DrumFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const [m, nn] = setup.mode;
  if (!setup.strike) {
    const values = {
      m: String(m),
      n: String(nn),
      hz: n(f.frequency_hz, 2),
      lamp: n(setup.lamp_hz, Number.isInteger(setup.lamp_hz) ? 0 : 2),
    };
    return f.still
      ? t("experiments.drum.play.status.still", values)
      : t("experiments.drum.play.status.mode", { ...values, seen: n(f.seen_hz, 2) });
  }
  const stands = f.ladder_seen_hz.map((seen) => seen < STILL * setup.lamp_hz);
  const standing = ladder().filter((_, k) => stands[k]);
  const others = f.ladder_seen_hz.filter((_, k) => !stands[k]).slice(0, OTHERS_NAMED);
  return t("experiments.drum.play.status.struck", {
    at: n(setup.strike.rho * 100, 0),
    still: standing.length ? standing.map(([a, b]) => `(${a}, ${b})`).join(", ") : t("experiments.drum.play.none"),
    others: others.map((v) => n(v, 1)).join(", "),
  });
}

/** The lamp, the tension, the strike's place, what is seen and the figures, in the column beside the views. */
function DrumControls({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: DrumFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.drum.play.${key}`);
  const { membrane, strike } = setup;
  return (
    <>
      <SliderField
        label={p("lamp")}
        unit="Hz"
        value={setup.lamp_hz}
        min={LAMP.lowest}
        max={LAMP.highest}
        step={0.01}
        digits={2}
        log
        marks={shown.frequency_hz <= LAMP.highest ? [shown.frequency_hz] : []}
        hint={p("lamp_hint")}
        onChange={(v) => onSetup({ ...setup, lamp_hz: clamp(v, LAMP.lowest, LAMP.highest) })}
      />
      <SliderField
        label={p("tension")}
        unit="N/m"
        value={membrane.tension_n_m}
        min={TENSION.lowest}
        max={TENSION.highest}
        step={1}
        digits={0}
        log
        marks={[400]}
        hint={p("tension_hint")}
        onChange={(v) =>
          onSetup({ ...setup, membrane: { ...membrane, tension_n_m: clamp(v, TENSION.lowest, TENSION.highest) } })
        }
      />
      {strike && (
        <SliderField
          label={p("strike_at")}
          unit="%"
          value={strike.rho * 100}
          min={0}
          max={STRIKE_MOST * 100}
          step={0.5}
          digits={1}
          marks={[0, nodalCircles(0, 2)[0] * 100, 50]}
          hint={p("strike_hint")}
          onChange={(v) => onSetup({ ...setup, strike: { ...strike, rho: clamp(v, 0, STRIKE_MOST * 100) / 100 } })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "tone", label: p("tone"), value: shown.frequency_hz, digits: 2, unit: "Hz" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 3 },
          {
            key: "seen",
            label: p("seen"),
            value: shown.seen_hz,
            digits: 2,
            unit: "Hz",
            note: shown.still ? p("still") : undefined,
          },
          { key: "speed", label: p("speed"), value: shown.wave_speed_m_s, digits: 1, unit: "m/s" },
        ]}
      />
    </>
  );
}

function DrumPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const picture = pictureOf(setup, clock);
  const shown = figures(setup.membrane, setup.mode[0], setup.mode[1], setup.lamp_hz);
  const [m, n] = setup.mode;
  const nodal = setup.strike ? null : { circles: nodalCircles(m, n), diameters: nodalDiameters(m) };
  const heights = useMemo(() => (setup.strike ? shares(setup.strike.rho) : null), [setup.strike]);

  /** A blow here: the clock from the strike on, and the membrane moving. */
  const strikeAt = (rho: number, angle: number) => {
    onSetup?.({ ...setup, strike: { rho, angle } });
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": the case's mode driven, its tension and its lamp.
  useCheckSetting("drum", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const top = (
    <TopView
      picture={picture}
      nodal={nodal}
      strike={setup.strike}
      onStrike={preview || !onSetup ? undefined : strikeAt}
    />
  );
  if (preview || !onSetup) return top;

  const p = (key: string) => t(`experiments.drum.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, lamp_hz: shown.frequency_hz })}>
            {p("in_time")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSetup({ ...setup, lamp_hz: Math.max(LAMP.lowest, shown.frequency_hz - NUDGE_HZ) })}
          >
            {p("slower")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <DrumChoices
            setup={setup}
            onSetup={onSetup}
            onStrike={() => strikeAt(FIRST_STRIKE.rho, FIRST_STRIKE.angle)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The view from above sticks on a phone, the slanted one docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              {top}
              <MeshView picture={picture} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LadderView ladder={ladder()} chosen={setup.mode} heights={heights} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.drum.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DrumControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
