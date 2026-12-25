import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { MoveRight } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hover";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { HoverComputed, HoverModel, HoverTrick } from "./hover-sections";
import { LaneView, SideView } from "./hover-views";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LEAST_DIAMETER_M,
  LEAST_MASS_KG,
  LEAST_SUPPLY_PA,
  LEAST_THICKNESS_M,
  MOST_DIAMETER_M,
  MOST_MASS_KG,
  MOST_PUSH_M_S,
  MOST_SUPPLY_PA,
  MOST_THICKNESS_M,
  PRESETS,
  figures,
  motion,
  slideAt,
  type Disc,
  type HoverFigures,
  type Preset,
} from "./simulate/hover";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the disc, the table's pressure, the push. */
interface Setup {
  disc: Disc;
  supply_pa: number;
  push_m_s: number;
}

/** Whether the disc has been pushed, and the time since, on the page's clock. */
interface Run {
  pushed: boolean;
  t_s: number;
}

/** Real time, five and twenty times as fast: the puck takes two minutes to lose nine tenths of its speed. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The slowest push the slider gives: a push of naught is no push. */
const LEAST_PUSH_M_S = 0.05;
/** The preview pushes the page's puck again every so many seconds. */
const PREVIEW_S = 8;
const PRESET_KEYS = Object.keys(PRESETS) as Preset[];
const STILL: Run = { pushed: false, t_s: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b));

/** Which of the page's three the disc is, if it is one. */
function presetOf(d: Disc): Preset | null {
  const found = PRESET_KEYS.find((key) => {
    const p = PRESETS[key];
    return same(p.diameter_m, d.diameter_m) && same(p.mass_kg, d.mass_kg) && same(p.thickness_m, d.thickness_m);
  });
  return found ?? null;
}

function startOf(start: Disc & { supply_pa: number; push_m_s: number }): Setup {
  const { diameter_m, mass_kg, thickness_m, supply_pa, push_m_s } = start;
  return { disc: { diameter_m, mass_kg, thickness_m }, supply_pa, push_m_s };
}

/** The setup a check case asks for, its fields over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    disc: {
      diameter_m: n("diameter_m", current.disc.diameter_m),
      mass_kg: n("mass_kg", current.disc.mass_kg),
      thickness_m: n("thickness_m", current.disc.thickness_m),
    },
    supply_pa: n("supply_pa", current.supply_pa),
    push_m_s: n("push_m_s", current.push_m_s),
  };
}

/**
 * Floating on air (`experiments.hover`): a disc on a table that blows air
 * through its holes, floating where the air under it carries its weight, and
 * pushed beside the same disc on a bare table, from the browser port
 * (`simulate/hover.ts`, held to the engine by `simulate.test.ts`). No route:
 * the disc comes with the defaults.
 */
export function HoverPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hover ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const held = useHeld();
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="hover"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hover.at.table")}</p>
          <p>{t("experiments.hover.at.lift")}</p>
          <p>{t("experiments.hover.at.glide")}</p>
        </>
      }
      whatHappens={<HoverModel />}
      computed={<HoverComputed />}
      sweetSpot={<HoverTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HoverPlay setup={setup} onSetup={setSetup} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's puck pushed again and again beside the bare table's, for the overview. */
export function HoverPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hover;
  return start ? <HoverPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

function HoverPlay({
  setup,
  onSetup,
  held,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [run, setRun] = useState<Run>(preview ? { pushed: true, t_s: 0 } : STILL);
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const { disc, supply_pa: supply, push_m_s: push } = setup;
  const shown = figures(disc, supply, push);
  const since = run.pushed ? run.t_s : 0;
  const air = motion(disc, supply, push, since);
  const bare = slideAt(push, since);

  useFrameLoop(running, (dt) => {
    setRun((r) => {
      if (!r.pushed) return r;
      const next = r.t_s + dt * speed;
      return { pushed: true, t_s: preview && next > PREVIEW_S ? 0 : next };
    });
    // Tried: the pushed disc has lost nine tenths of its speed, or, lying, has stopped.
    const tried = shown.lifts ? (shown.tenth_s ?? 0) : shown.slide_s;
    if (held && !held.shown && run.pushed && run.t_s >= tried) held.show();
  });

  /** A new disc, table or push: both discs back at the start. */
  const change = (next: Setup) => {
    onSetup?.(next);
    setRun(STILL);
  };
  const pushNow = () => {
    setRun({ pushed: true, t_s: 0 });
    setRunning(true);
  };

  useCheckSetting("hover", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    pushNow();
    return true;
  });

  const lane = <LaneView disc={disc} airX={air.x_m} bareX={bare.x_m} lifts={shown.lifts} />;
  if (preview || !onSetup || !held) return lane;

  const p = (key: string) => t(`experiments.hover.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={pushNow}>
            <MoveRight className="size-4" aria-hidden />
            {p("push")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          {/* None pressed once the sliders build a disc of the reader's own; a press on the
              pressed one sends nothing, which changes nothing. */}
          <ToggleGroup
            label={p("object")}
            labelPlacement="above"
            size="sm"
            allowEmpty
            value={presetOf(disc)}
            onChange={(v: Preset | null) => v && change({ ...setup, disc: { ...PRESETS[v] } })}
            options={PRESET_KEYS.map((key) => ({ value: key, label: p(`objects.${key}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl space-y-3`}>
          <figure className="space-y-2">
            {/* The lanes stick on a phone, the cut docks beside them (`phone-stage.ts`). */}
            {lane}
            <figcaption className="text-center text-caption text-muted">{p("caption_lane")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SideView disc={disc} supplyPa={supply} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption_side")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HoverSliders setup={setup} onSetup={change} need={shown.cushion_pa} />
          <Status setup={setup} shown={shown} />
          <PlayFigures shown={shown} x={air.x_m} v={air.v_m_s} held={held} />
        </div>
      </div>
      <HeldAnswer held={held}>
        <Answer setup={setup} shown={shown} />
      </HeldAnswer>
    </WidgetCard>
  );
}

/** The disc's size, mass and rim, the table's pressure and the push, all logarithmic. */
function HoverSliders({ setup, onSetup, need }: { setup: Setup; onSetup: (next: Setup) => void; need: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hover.play.${key}`);
  const { disc } = setup;
  const withDisc = (field: keyof Disc, value: number, lo: number, hi: number) =>
    onSetup({ ...setup, disc: { ...disc, [field]: clamp(value, lo, hi) } });
  return (
    <>
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={disc.diameter_m * 100}
        min={LEAST_DIAMETER_M * 100}
        max={MOST_DIAMETER_M * 100}
        step={0.1}
        digits={1}
        log
        marks={[6]}
        hint={p("diameter_hint")}
        onChange={(v) => withDisc("diameter_m", v / 100, LEAST_DIAMETER_M, MOST_DIAMETER_M)}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={disc.mass_kg * 1000}
        min={LEAST_MASS_KG * 1000}
        max={MOST_MASS_KG * 1000}
        step={0.1}
        digits={disc.mass_kg < 0.01 ? 2 : 1}
        log
        marks={[15]}
        hint={p("mass_hint")}
        onChange={(v) => withDisc("mass_kg", v / 1000, LEAST_MASS_KG, MOST_MASS_KG)}
      />
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={disc.thickness_m * 1000}
        min={LEAST_THICKNESS_M * 1000}
        max={MOST_THICKNESS_M * 1000}
        step={0.01}
        digits={2}
        log
        hint={p("thickness_hint")}
        onChange={(v) => withDisc("thickness_m", v / 1000, LEAST_THICKNESS_M, MOST_THICKNESS_M)}
      />
      <SliderField
        label={p("supply")}
        unit="Pa"
        value={setup.supply_pa}
        min={LEAST_SUPPLY_PA}
        max={MOST_SUPPLY_PA}
        step={1}
        digits={setup.supply_pa < 10 ? 1 : 0}
        log
        marks={need >= LEAST_SUPPLY_PA && need <= MOST_SUPPLY_PA ? [need] : []}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ ...setup, supply_pa: clamp(v, LEAST_SUPPLY_PA, MOST_SUPPLY_PA) })}
      />
      <SliderField
        label={p("speed_push")}
        unit="m/s"
        value={setup.push_m_s}
        min={LEAST_PUSH_M_S}
        max={MOST_PUSH_M_S}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("push_hint")}
        onChange={(v) => onSetup({ ...setup, push_m_s: clamp(v, LEAST_PUSH_M_S, MOST_PUSH_M_S) })}
      />
    </>
  );
}

const paDigits = (v: number) => (v < 10 ? 2 : v < 100 ? 1 : 0);

/** Whether the disc floats, how high, and what it needs against what the table gives. */
function Status({ setup, shown }: { setup: Setup; shown: HoverFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const values = {
    need: n(shown.cushion_pa, paDigits(shown.cushion_pa)),
    supply: n(setup.supply_pa, paDigits(setup.supply_pa)),
    gap: n(shown.gap_m * 1000, 3),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.hover.play.status.${shown.lifts ? "floats" : "lies"}`, values)}
    </p>
  );
}

/** The figures beside the play: the cushion, the gap, the air, where the disc is
 *  and how fast; how far it glides in all and its time held until tried. */
function PlayFigures({ shown, x, v, held }: { shown: HoverFigures; x: number; v: number; held: Held }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.hover.figures.${key}`);
  const hidden = !held.shown;
  return (
    <Figures
      tiles={[
        { key: "need", label: n("need"), value: shown.cushion_pa, digits: paDigits(shown.cushion_pa), unit: "Pa" },
        { key: "gap", label: n("gap"), value: shown.gap_m * 1000, digits: 3, unit: "mm" },
        { key: "flow", label: n("flow"), value: shown.flow_l_min, digits: 2, unit: "L/min" },
        { key: "rim", label: n("rim"), value: shown.rim_speed_m_s, digits: 2, unit: "m/s" },
        { key: "x", label: n("x"), value: x, digits: 2, unit: "m" },
        { key: "v", label: n("v"), value: v, digits: 3, unit: "m/s" },
        { key: "slide", label: n("slide"), value: shown.slide_m * 100, digits: 1, unit: "cm" },
        { key: "glide", label: n("glide"), value: shown.glide_m, digits: 1, unit: "m", held: hidden },
        { key: "tau", label: n("tau"), value: shown.tau_s, digits: 0, unit: "s", held: hidden },
        {
          key: "shorter",
          label: n("shorter"),
          value: shown.shorter === null ? null : shown.shorter * 100,
          digits: 0,
          unit: "%",
        },
      ]}
    />
  );
}

/** The answer: how far the disc glides in all, against the bare table; or that it lies. */
function Answer({ setup, shown }: { setup: Setup; shown: HoverFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const values = {
    push: n(setup.push_m_s, 2),
    glide: n(shown.glide_m ?? 0, 1),
    slide: n(shown.slide_m * 100, 1),
    times: n((shown.glide_m ?? 0) / shown.slide_m, 0),
    shorter: n((shown.shorter ?? 0) * 100, 0),
    need: n(shown.cushion_pa, paDigits(shown.cushion_pa)),
  };
  return (
    <p className="mt-4 text-sm text-secondary">
      {t(`experiments.hover.answer.${shown.lifts ? "glides" : "lies"}`, values)}
    </p>
  );
}
