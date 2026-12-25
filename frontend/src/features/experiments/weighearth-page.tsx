import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WeighearthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/weighearth";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CASE_MM,
  GAPS_CM,
  KEPT,
  LEADS_KG,
  PUSHES_NN,
  RUN_SWINGS,
  SWINGS_MIN,
  figures,
  restMm,
  run as runArm,
  weigh,
  type Balance,
  type Run,
  type Side,
} from "./simulate/weighearth";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeighearthComputed, WeighearthModel, WeighearthTrick } from "./weighearth-sections";
import { SceneView, TraceChart } from "./weighearth-views";

/** A whole swing is shown in this many seconds, however long it takes. */
const SWING_SHOWN_S = 6;
/** The kept moments of a run, counted from 0. */
const LAST = RUN_SWINGS * KEPT;
/** In the preview the lead changes sides after two swings. */
const PREVIEW_MOMENTS = 2 * KEPT;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The places of rest read with the lead on side −1 and on side 1. */
interface Readings {
  below: number | null;
  above: number | null;
}

/** Where the lead stands, the arm's run since it was brought there, how far it has come, and what was read before. */
interface Play {
  side: Side;
  run: Run | null;
  moment: number;
  kept: Readings;
}

const AT_REST: Play = { side: 0, run: null, moment: 0, kept: { below: null, above: null } };

/** The arm's place at this moment of the run; between two kept moments on the line between them. */
function placeOf(balance: Balance, { run, moment }: Play): number {
  if (!run) return restMm(balance, 0) ?? 0;
  const k = Math.min(LAST, Math.floor(moment));
  const next = Math.min(LAST, k + 1);
  return run.s_mm[k] + (moment - k) * (run.s_mm[next] - run.s_mm[k]);
}

/** How many of the first three turning points have passed. */
function turnsSeen(balance: Balance, { run, moment }: Play): number {
  const seconds = (moment / KEPT) * 60 * balance.swing_min;
  return (run?.turns ?? []).slice(0, 3).filter(([at]) => at <= seconds).length;
}

/** What has been read so far, this side's place included once its three turning points are there. */
function readingsOf(balance: Balance, play: Play): Readings {
  if (play.side === 0 || turnsSeen(balance, play) < 3) return play.kept;
  const read = play.run?.reading_mm ?? null;
  return play.side === 1 ? { ...play.kept, above: read } : { ...play.kept, below: read };
}

/** The lead brought to another side; the arm goes on from where it is and as fast as it goes. */
function moved(balance: Balance, play: Play, side: Side): Play {
  const k = Math.min(LAST, Math.floor(play.moment));
  const [s, v] = play.run ? [play.run.s_mm[k], play.run.v_mm_s[k]] : [restMm(balance, 0) ?? 0, 0];
  return { side, run: runArm(balance, side, s, v), moment: 0, kept: readingsOf(balance, play) };
}

/** Both sides read, the lead on side 1: what a check case sets up. */
function weighedOut(balance: Balance): Play {
  const first = { ...moved(balance, AT_REST, -1), moment: LAST };
  return { ...moved(balance, first, 1), moment: LAST };
}

/**
 * Weighing the Earth (`experiments.weighearth`): Cavendish's balance, two lead balls that draw two small ones aside, from
 * the browser port (`simulate/weighearth.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function WeighearthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighearth as WeighearthRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="weighearth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.weighearth.at.arm")}</p>
          <p>{t("experiments.weighearth.at.lead")}</p>
          <p>{t("experiments.weighearth.at.cavendish")}</p>
        </>
      }
      whatHappens={<WeighearthModel />}
      computed={<WeighearthComputed />}
      sweetSpot={<WeighearthTrick balance={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WeighearthPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lead changing sides and the arm swinging after it, for the overview. */
export function WeighearthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighearth as WeighearthRequest | undefined;
  return start ? <WeighearthPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the lead stands, how far the reading has come, and in the end the Earth. */
function useStatus(balance: Balance, play: Play, place: number, readings: Readings): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.weighearth.play.status.${key}`, o);
  const mm = (value: number) => formatNumber(value, Math.abs(value) < 0.1 ? 3 : 1, locale);
  const { below, above } = readings;
  if (below !== null && above !== null) {
    const earth = weigh(balance, below, above);
    return s("both", {
      way: mm(above - below),
      density: formatNumber(earth?.density_g_cm3 ?? 0, 2, locale),
      mass: formatNumber((earth?.earth_kg ?? 0) / 1e24, 2, locale),
    });
  }
  if (play.side === 0 && !play.run) return balance.push_nn === 0 ? s("rest") : s("pushed", { way: mm(place) });
  if (Math.abs(place) >= CASE_MM - 1e-6) return s("touches");
  if (play.side === 0) return s("away");
  const seen = turnsSeen(balance, play);
  if (seen === 3) return s("one", { place: mm((play.side === 1 ? above : below) ?? 0) });
  return play.moment >= LAST ? s("none") : s("swings", { n: String(seen) });
}

function WeighearthSliders({ balance, onChange }: { balance: Balance; onChange: (next: Partial<Balance>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.weighearth.play.${key}`);
  return (
    <>
      <SliderField
        label={p("swing")}
        unit="min"
        value={balance.swing_min}
        min={SWINGS_MIN[0]}
        max={SWINGS_MIN[1]}
        step={0.1}
        digits={1}
        marks={[13.9, 29.4]}
        hint={p("swing_hint")}
        onChange={(v) => onChange({ swing_min: clamp(v, SWINGS_MIN) })}
      />
      <SliderField
        label={p("lead")}
        unit="kg"
        value={balance.lead_kg}
        min={LEADS_KG[0]}
        max={LEADS_KG[1]}
        step={1}
        digits={0}
        marks={[158]}
        hint={p("lead_hint")}
        onChange={(v) => onChange({ lead_kg: clamp(v, LEADS_KG) })}
      />
      <SliderField
        label={p("gap")}
        unit="cm"
        value={balance.gap_cm}
        min={GAPS_CM[0]}
        max={GAPS_CM[1]}
        step={0.5}
        digits={1}
        marks={[22.5]}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_cm: clamp(v, GAPS_CM) })}
      />
      <SliderField
        label={p("push")}
        unit="nN"
        value={balance.push_nn}
        min={PUSHES_NN[0]}
        max={PUSHES_NN[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("push_hint")}
        onChange={(v) => onChange({ push_nn: clamp(v, PUSHES_NN) })}
      />
    </>
  );
}

function WeighearthTiles({ balance, readings }: { balance: Balance; readings: Readings }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.weighearth.play.${key}`);
  const shown = figures(balance);
  const { below, above } = readings;
  const both = below !== null && above !== null ? weigh(balance, below, above) : null;
  const single = above !== null || below !== null;
  const one = single ? weigh(balance, above === null ? below : null, above) : null;
  const digits = (mm: number | null) => (mm !== null && Math.abs(mm) < 0.1 ? 3 : 2);
  return (
    <Figures
      tiles={[
        { key: "below", label: p("below_tile"), value: below, digits: digits(below), unit: "mm" },
        { key: "above", label: p("above_tile"), value: above, digits: digits(above), unit: "mm" },
        { key: "both", label: p("both_tile"), value: both?.density_g_cm3 ?? null, digits: 2, unit: "g/cm³" },
        {
          key: "one",
          label: p("one_tile"),
          value: one?.density_g_cm3 ?? null,
          digits: 2,
          unit: "g/cm³",
          note: single && one === null ? p("wrong_way") : undefined,
        },
        { key: "mass", label: p("mass_tile"), value: both ? both.earth_kg / 1e24 : null, digits: 2, unit: "10²⁴ kg" },
        {
          key: "constant",
          label: p("constant_tile"),
          value: both ? both.g_m3_kg_s2 * 1e11 : null,
          digits: 2,
          unit: "10⁻¹¹ m³/(kg·s²)",
        },
        { key: "pull", label: p("pull_tile"), value: shown.pull_nn, digits: 0, unit: "nN" },
        { key: "weight", label: p("weight_tile"), value: shown.weight_millions, digits: 0 },
        { key: "wire", label: p("wire_tile"), value: shown.wire_unm_rad, digits: 1, unit: "µN·m/rad" },
        { key: "far", label: p("far_tile"), value: 100 * shown.far_share, digits: 2, unit: "%" },
        { key: "built", label: p("built_tile"), value: shown.earth.density_g_cm3, digits: 2, unit: "g/cm³" },
      ]}
    />
  );
}

function WeighearthPlay({ start, preview = false, paused = false }: { start: WeighearthRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [balance, setBalance] = useState<Balance>(start);
  const [play, setPlay] = useState<Play>(() => (preview ? moved(start, AT_REST, 1) : AT_REST));
  const place = useMemo(() => placeOf(balance, play), [balance, play]);
  const readings = readingsOf(balance, play);
  const status = useStatus(balance, play, place, readings);
  const over = play.run === null || play.moment >= LAST;

  // From the state before it, not from this render's: two frames may come between two renders.
  useFrameLoop(running && (preview || !over), (dt) =>
    setPlay((before) => {
      const next = { ...before, moment: Math.min(LAST, before.moment + (dt * KEPT) / SWING_SHOWN_S) };
      if (!preview || next.moment < PREVIEW_MOMENTS) return next;
      return moved(balance, next, next.side === 1 ? -1 : 1);
    }),
  );

  const bring = (side: Side) => {
    if (side === play.side) return;
    const next = moved(balance, play, side);
    const moves = startsRunning();
    // Who asked for reduced motion sees the whole run at once.
    setPlay(moves ? next : { ...next, moment: LAST });
    setRunning(moves);
  };
  /** Another balance begins at rest: what was read on the old one does not hold for it. */
  const rebuild = (next: Balance) => {
    setBalance(next);
    setPlay(AT_REST);
    setRunning(false);
  };

  // A check case's "Set it up": its balance, with both sides read.
  useCheckSetting("weighearth", (setting) => {
    if (preview) return false;
    const n = (key: keyof Balance) => settingNumber(setting, key, balance[key]);
    const next = { lead_kg: n("lead_kg"), gap_cm: n("gap_cm"), swing_min: n("swing_min"), push_nn: n("push_nn") };
    setBalance(next);
    setPlay(weighedOut(next));
    setRunning(false);
    return true;
  });

  const scene = (
    <SceneView
      balance={balance}
      side={play.side}
      place={place}
      minutes={(play.moment / KEPT) * balance.swing_min}
      below={readings.below}
      above={readings.above}
    />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.weighearth.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={play.moment > 0}
            disabled={over}
          />
          <RestartButton onClick={() => rebuild(balance)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.where")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(play.side)}
            onChange={(v: string) => bring(v === "1" ? 1 : v === "-1" ? -1 : 0)}
            options={[
              { value: "-1", label: p("play.side_a") },
              { value: "0", label: p("play.across") },
              { value: "1", label: p("play.side_b") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TraceChart balance={balance} run={play.run} moment={play.moment} rest={place} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WeighearthSliders balance={balance} onChange={(next) => rebuild({ ...balance, ...next })} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WeighearthTiles balance={balance} readings={readings} />
        </div>
      </div>
    </WidgetCard>
  );
}
