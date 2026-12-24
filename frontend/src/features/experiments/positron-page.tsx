import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PositronRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/positron";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PositronComputed, PositronModel, PositronTrick } from "./positron-sections";
import { CutChart, DRAWN, SceneView } from "./positron-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLOCK_PS,
  FEW_PAIRS,
  MOST_PAIRS,
  MOST_SEED,
  flashKev,
  look,
  pairsOf,
  sourcesOf,
  type PositronFigures,
  type Scene,
  type Setup,
  type Way,
} from "./simulate/positron";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SCENES: readonly Scene[] = ["spot", "three", "ring"];
const WAYS: readonly Way[] = ["lines", "sharp", "timed"];
/** The pairs come one by one at first, then ever faster: so many a second, and so many more for each one seen. */
const PACE = { first: 1.2, more: 0.9 } as const;
/** How long the preview rests on its full picture, seconds. */
const REST_S = 4;

/** The setup with the pairs seen so far as a number that runs on between two of them, whether the sources are
 *  shown, and how long the preview has rested. */
interface Play extends Setup {
  seen: number;
  shown: boolean;
  rested: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The play `dt` seconds on. */
function further(now: Play, dt: number): Play {
  if (now.seen >= MOST_PAIRS) return { ...now, rested: now.rested + dt };
  const seen = Math.min(MOST_PAIRS, now.seen + (PACE.first + PACE.more * now.seen) * dt);
  return { ...now, seen, pairs: Math.floor(seen) };
}

/** The play a check case asks for, over the reader's: its run at rest. */
function playFrom(now: Play, setting: CheckSetting): Play {
  const pairs = clamp(Math.round(settingNumber(setting, "pairs", now.pairs)), 0, MOST_PAIRS);
  return {
    scene: SCENES.find((s) => s === setting.scene) ?? now.scene,
    way: WAYS.find((w) => w === setting.way) ?? now.way,
    seed: settingNumber(setting, "seed", now.seed),
    clock_ps: settingNumber(setting, "clock_ps", now.clock_ps),
    pairs,
    seen: pairs,
    shown: true,
    rested: 0,
  };
}

/**
 * Two flashes, one place (`experiments.positron`): a hidden source sends out
 * pairs of flashes, each pair names a line, and many lines make a picture, from
 * the browser port (`simulate/positron.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PositronPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.positron as PositronRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="positron"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.positron.at.pair")}</p>
          <p>{t("experiments.positron.at.page")}</p>
        </>
      }
      whatHappens={<PositronModel />}
      computed={<PositronComputed />}
      sweetSpot={<PositronTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PositronPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Three sources found from sharpened lines, again and again, for the overview. */
export function PositronPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.positron as PositronRequest | undefined;
  if (!start) return <PreviewPending />;
  return <PositronPlay start={{ ...start, scene: "three", way: "sharp", pairs: 0 }} preview paused={paused} />;
}

/** What the reader is told: what the pairs seen so far say about the place. */
function useStatus(setup: Setup, found: PositronFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.positron.play.status.${key}`, values);
  const n = formatNumber(setup.pairs, 0, locale);
  if (setup.pairs === 0) return s("none");
  if (setup.pairs === 1) {
    return setup.way === "timed" ? s("one_timed", { mm: formatNumber(found.piece_mm, 0, locale) }) : s("one");
  }
  if (found.hole_share !== null) {
    return s("ring", { n, share: formatNumber(100 * found.hole_share, 0, locale) });
  }
  if (found.miss_mm !== null) return s("found", { n, mm: formatNumber(found.miss_mm, 0, locale) });
  return s("few", { n });
}

/** Which sources, and the way from pairs to a picture, above the views. */
function PositronChoices({ now, onChange }: { now: Play; onChange: (next: Partial<Play>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.positron.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("scene")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={now.scene}
        onChange={(scene: Scene) => onChange({ scene })}
        options={SCENES.map((value) => ({ value, label: p(`scenes.${value}`) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={now.way}
        onChange={(way: Way) => onChange({ way })}
        options={WAYS.map((value) => ({ value, label: p(`ways.${value}`) }))}
      />
    </div>
  );
}

/** The pairs, the clock, what is seen and the figures, in the column beside the views. */
function PositronControls({
  now,
  found,
  onChange,
}: {
  now: Play;
  found: PositronFigures;
  onChange: (next: Partial<Play>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.positron.play.${key}`);
  const status = useStatus(now, found);
  const percent = (share: number | null) => (share === null ? null : 100 * share);
  return (
    <>
      <SliderField
        label={p("pairs")}
        unit=""
        value={Math.max(1, now.pairs)}
        min={1}
        max={MOST_PAIRS}
        step={1}
        digits={0}
        log
        marks={[FEW_PAIRS, 100, 1000]}
        hint={p("pairs_hint")}
        onChange={(v) => {
          const pairs = clamp(Math.round(v), 1, MOST_PAIRS);
          onChange({ pairs, seen: pairs });
        }}
      />
      <SliderField
        label={p("clock")}
        unit="ps"
        value={now.clock_ps}
        min={CLOCK_PS[0]}
        max={CLOCK_PS[1]}
        step={1}
        digits={0}
        marks={[26, 179]}
        disabled={now.way !== "timed"}
        hint={p("clock_hint")}
        onChange={(v) => onChange({ clock_ps: clamp(v, CLOCK_PS[0], CLOCK_PS[1]) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "energy", label: p("energy_tile"), value: flashKev(), digits: 0, unit: "keV" },
          { key: "late", label: p("late_tile"), value: found.late_ps, digits: 0, unit: "ps" },
          { key: "off", label: p("off_tile"), value: found.off_mm, digits: 0, unit: "mm" },
          {
            key: "piece",
            label: p("piece_tile"),
            value: found.piece_mm,
            digits: 0,
            unit: "mm",
            note: now.way === "timed" ? undefined : p("piece_note"),
          },
          { key: "inside", label: p("inside_tile"), value: percent(found.inside_share), digits: 0, unit: "%" },
          now.scene === "ring"
            ? { key: "hole", label: p("hole_tile"), value: percent(found.hole_share), digits: 0, unit: "%" }
            : { key: "miss", label: p("miss_tile"), value: found.miss_mm, digits: 0, unit: "mm" },
        ]}
      />
    </>
  );
}

function PositronPlay({ start, preview = false, paused = false }: { start: PositronRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Waits for Run: the first thing a reader sees is one pair and its line.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Play>(() => ({ ...start, seen: start.pairs, shown: true, rested: 0 }));
  const { scene, seed, pairs, way, clock_ps } = now;
  const setup = useMemo(() => ({ scene, seed, pairs, way, clock_ps }), [scene, seed, pairs, way, clock_ps]);
  const run = useMemo(() => pairsOf(scene, seed, MOST_PAIRS), [scene, seed]);
  const { shown, figures: found } = useMemo(() => look(setup, run), [setup, run]);
  const all = useMemo(() => sourcesOf(scene, seed), [scene, seed]);
  const sources = now.shown ? all : null;

  useFrameLoop(running, (dt) => {
    const next = further(now, dt);
    setNow(next.rested > REST_S ? { ...next, seen: 0, pairs: 0, rested: 0 } : next);
    if (!preview && next.seen >= MOST_PAIRS) setRunning(false);
  });

  /** Another number of pairs by hand stops the run; everything else keeps the pairs seen. */
  const change = (next: Partial<Play>) => {
    if (next.pairs !== undefined) setRunning(false);
    setNow({ ...now, ...next, rested: 0 });
  };
  /** New sources in new places, hidden, and their pairs from the first on. */
  const hide = () => {
    const another = Math.floor(Math.random() * MOST_SEED);
    setNow({ ...now, seed: another, seen: 0, pairs: 0, shown: false, rested: 0 });
    if (startsRunning()) setRunning(true);
  };

  // A check case's "Set it up": its sources, its pairs, its way to a picture and its clock.
  useCheckSetting("positron", (setting) => {
    if (preview) return false;
    setRunning(false);
    setNow(playFrom(now, setting));
    return true;
  });

  const view = (
    <SceneView
      setup={setup}
      run={run}
      shown={shown}
      piece={found.piece_mm}
      sources={sources}
      share={now.seen - now.pairs}
    />
  );
  if (preview) return view;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.positron.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // From a full picture, Run begins anew.
              if (on && now.seen >= MOST_PAIRS) setNow({ ...now, seen: 0, pairs: 0 });
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setNow({ ...now, seen: 0, pairs: 0 })} onRunningChange={setRunning} />
          <IconAction icon={Dices} label={p("dice")} variant="secondary" onClick={hide} />
          <Button variant="secondary" size="sm" onClick={() => setNow({ ...now, shown: !now.shown })}>
            {p(now.shown ? "conceal" : "reveal")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <PositronChoices now={now} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { n: formatNumber(DRAWN, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CutChart shown={shown} figures={found} sources={sources} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.positron.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PositronControls now={now} found={found} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
