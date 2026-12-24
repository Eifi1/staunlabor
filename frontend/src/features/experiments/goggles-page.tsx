import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GogglesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/goggles";
import { ExhibitFrame } from "./exhibit-frame";
import { GogglesComputed, GogglesModel, GogglesTrick } from "./goggles-sections";
import { MissChart, SceneView, type Flight } from "./goggles-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  asideM,
  figures,
  MOST_THROWS,
  SCATTER_DEG,
  throws,
  type Goggles,
  type GogglesFigures,
  type Run,
} from "./simulate/goggles";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the goggles and the ring's distance, whether the
 *  goggles are on now, the throws so far (each with the goggles on or off), and
 *  the seed of their scatter. A slider replays the same throws with the new
 *  goggles; only "Restart" forgets them, for a new thrower's scatter. */
interface Setup {
  goggles: Goggles;
  worn: boolean;
  history: boolean[];
  seed: number;
}

/** The sliders' ends: the prisms in prism dioptres, the ring's distance in m. */
const DIOPTRES = { lowest: 0, highest: 40 } as const;
const DISTANCE_M = { lowest: 1, highest: 5 } as const;
/** How long a ball flies on the drawing, s. */
const FLIGHT_S = 0.45;
/** The preview: a throw every 0.3 s, thirty with the goggles, twenty without, a pause, again. */
const PREVIEW = { every: 0.3, on: 30, off: 20, rest: 8 } as const;
const PREVIEW_THROWS = [
  ...Array.from({ length: PREVIEW.on }, () => true),
  ...Array.from({ length: PREVIEW.off }, () => false),
];
const SEEDS = 2 ** 32;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: GogglesRequest): Setup {
  return {
    goggles: { dioptres: start.dioptres, distance_m: start.distance_m },
    worn: start.worn,
    history: [],
    seed: start.seed,
  };
}

/** The setup a check case asks for, over the reader's: its goggles and ring, its
 *  throws with the goggles and then without them, the reader's seed. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const on = Math.round(n("on", 0));
  const off = Math.round(n("off", 0));
  return {
    goggles: {
      dioptres: n("dioptres", current.goggles.dioptres),
      distance_m: n("distance_m", current.goggles.distance_m),
    },
    worn: off === 0,
    history: [...Array.from({ length: on }, () => true), ...Array.from({ length: off }, () => false)],
    seed: current.seed,
  };
}

/**
 * Throwing through prism goggles (`experiments.goggles`): a ring on a wall, a
 * thrower with goggles whose prisms shift the view, the throws one by one,
 * from the browser port (`simulate/goggles.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GogglesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.goggles as GogglesRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="goggles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.goggles.at.goggles")}</p>
          <p>{t("experiments.goggles.at.learn")}</p>
          <p>{t("experiments.goggles.at.off")}</p>
        </>
      }
      whatHappens={<GogglesModel />}
      computed={<GogglesComputed />}
      sweetSpot={<GogglesTrick goggles={start ? startOf(start).goggles : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GogglesPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Thirty throws with the goggles and twenty without, again and again, for the overview. */
export function GogglesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goggles as GogglesRequest | undefined;
  return start ? <GogglesPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the goggles show the ring, or where the last ball went. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: GogglesFigures,
  run: Run,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.goggles.play.status.${key}`, o);
  const last = run.throws.at(-1);
  if (!last) {
    if (!setup.worn) return s("none_off");
    if (setup.goggles.dioptres === 0) return s("plain");
    return s("none_on", { shift: formatNumber(100 * shown.shift_m, 0, locale) });
  }
  const values = { n: String(run.throws.length), x: formatNumber(100 * Math.abs(last.aside_m), 0, locale) };
  const where = last.through ? s("through", values) : s(last.aside_m > 0 ? "right" : "left", values);
  const hits = run.throws.filter((k) => k.through).length;
  return `${where} ${s("hits", { hits: String(hits), n: values.n })}`;
}

/** The goggles and the ring, what is seen and the figures, in the column beside the views. */
function GogglesControls({
  setup,
  onSetup,
  shown,
  run,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: GogglesFigures;
  run: Run;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.goggles.play.${key}`, o);
  const { goggles } = setup;
  const withGoggles = (next: Partial<Goggles>) => onSetup({ ...setup, goggles: { ...goggles, ...next } });
  const hits = run.throws.filter((k) => k.through).length;
  const distance = goggles.distance_m;
  return (
    <>
      <SliderField
        label={p("dioptres")}
        unit="Δ"
        value={goggles.dioptres}
        min={DIOPTRES.lowest}
        max={DIOPTRES.highest}
        step={1}
        digits={0}
        marks={[10, 20, 30]}
        hint={p("dioptres_hint")}
        onChange={(v) => withGoggles({ dioptres: clamp(v, DIOPTRES.lowest, DIOPTRES.highest) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={goggles.distance_m}
        min={DISTANCE_M.lowest}
        max={DISTANCE_M.highest}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("distance_hint")}
        onChange={(v) => withGoggles({ distance_m: clamp(v, DISTANCE_M.lowest, DISTANCE_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, run, locale)}
      </p>
      <Figures
        tiles={[
          { key: "shift", label: p("shift_tile"), value: 100 * shown.shift_m, digits: 1, unit: "cm" },
          { key: "angle", label: p("angle_tile"), value: shown.deviation_deg, digits: 2, unit: "°" },
          {
            key: "scatter",
            label: p("scatter_tile"),
            value: 100 * asideM(SCATTER_DEG, distance),
            digits: 1,
            unit: "cm",
          },
          { key: "halving", label: p("halving_tile"), value: shown.halving, digits: 1 },
          {
            key: "ring",
            label: p("ring_tile"),
            value: shown.ring_throw,
            digits: 0,
            note: shown.ring_throw === null ? p("never") : undefined,
          },
          {
            key: "settled",
            label: p("settled_tile"),
            value: 100 * asideM(shown.settled_deg, distance),
            digits: 1,
            unit: "cm",
          },
          {
            key: "learned",
            label: p("learned_tile"),
            value: 100 * asideM(run.correction_deg, distance),
            digits: 1,
            unit: "cm",
          },
          {
            key: "hits",
            label: p("hits_tile"),
            value: hits,
            digits: 0,
            note: p("hits_note", { n: String(run.throws.length) }),
          },
          { key: "apex", label: p("apex_tile"), value: shown.apex_deg, digits: 1, unit: "°" },
        ]}
      />
    </>
  );
}

/** The preview's throws at `clock` seconds: how many are thrown, and whether the goggles are on. */
function previewAt(clock: number): { history: boolean[]; worn: boolean; flight: Flight } {
  const all = PREVIEW.on + PREVIEW.off;
  const k = Math.floor(clock / PREVIEW.every) % (all + PREVIEW.rest);
  const count = Math.min(k, all);
  const flight = k > 0 && k <= all ? (clock % PREVIEW.every) / PREVIEW.every : null;
  return { history: PREVIEW_THROWS.slice(0, count), worn: count < PREVIEW.on, flight };
}

function GogglesPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [flight, setFlight] = useState<Flight>(null);
  const shown = figures(setup.goggles);
  const now = preview ? previewAt(clock) : { history: setup.history, worn: setup.worn, flight };
  const run = throws(setup.goggles, now.history, setup.seed);

  useFrameLoop(preview ? running : flight !== null, (dt) => {
    if (preview) setClock((c) => c + dt);
    else setFlight((f) => (f === null || f + dt / FLIGHT_S >= 1 ? null : f + dt / FLIGHT_S));
  });

  const change = (next: Setup) => {
    setFlight(null);
    onSetup?.(next);
  };
  /** `count` throws with the goggles as they are now; one flies across the drawing first. */
  const throwSome = (count: number) => {
    const room = MOST_THROWS - setup.history.length;
    change({
      ...setup,
      history: [...setup.history, ...Array.from({ length: Math.min(count, room) }, () => setup.worn)],
    });
    if (count === 1 && startsRunning()) setFlight(0);
  };

  // A check case's "Set it up": its goggles, ring and throws.
  useCheckSetting("goggles", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = (
    <SceneView shown={shown} run={run} worn={now.worn} distance={setup.goggles.distance_m} flight={now.flight} />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.goggles.play.${key}`);
  const full = setup.history.length >= MOST_THROWS;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={full} onClick={() => throwSome(1)}>
            {p("throw")}
          </Button>
          {/* Ten at once as a number, as the other pages' "+10" (its words the name). */}
          <Button variant="secondary" size="sm" disabled={full} aria-label={p("throw10")} onClick={() => throwSome(10)}>
            +10
          </Button>
          {setup.history.length > 0 && (
            <RestartButton
              onClick={() => change({ ...setup, history: [], seed: (setup.seed + 1) % SEEDS })}
              labels={{ restart: p("again") }}
            />
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("worn")}
            labelPlacement="above"
            size="sm"
            value={setup.worn ? "on" : "off"}
            onChange={(v: "on" | "off") => change({ ...setup, worn: v === "on" })}
            options={[
              { value: "on", label: p("on") },
              { value: "off", label: p("off") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <MissChart run={run} expected={throws(setup.goggles, setup.history, null)} clear={shown.clear_m} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.goggles.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GogglesControls setup={setup} onSetup={change} shown={shown} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
