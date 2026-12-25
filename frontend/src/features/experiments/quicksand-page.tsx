import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuicksandRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quicksand";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QuicksandComputed, QuicksandModel, QuicksandTrick } from "./quicksand-sections";
import { BeachView } from "./quicksand-views";
import {
  BODY,
  figures,
  GRADIENT,
  GRAIN,
  LOAD_KG,
  PEOPLE,
  SOLIDS,
  type QuicksandFigures,
  type Setup,
  type Who,
} from "./simulate/quicksand";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WHO = Object.keys(PEOPLE) as Who[];
/** The drawn sinking: in so many seconds all but a third of the way is done. Chosen for the eye; the model has no time. */
const PACE_S = 1.1;
/** Nearer than this to where it stops, metres, the figure is there. */
const THERE_M = 0.002;
/** The preview sinks again every so many seconds, and begins so many seconds in. */
const PREVIEW = { loop: 7, from: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    solids: settingNumber(setting, "solids", now.solids),
    grain_kg_m3: settingNumber(setting, "grain_kg_m3", now.grain_kg_m3),
    gradient: settingNumber(setting, "gradient", now.gradient),
    who: WHO.find((who) => who === setting.who) ?? now.who,
    body_kg_m3: settingNumber(setting, "body_kg_m3", now.body_kg_m3),
    load_kg: settingNumber(setting, "load_kg", now.load_kg),
  };
}

/** The play's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.quicksand.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Quicksand (`experiments.quicksand`): sand that water from below turns into a heavy liquid, and a person
 * who sinks in it to the waist, from the browser port (`simulate/quicksand.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function QuicksandPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quicksand as QuicksandRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="quicksand"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quicksand.at.beach")}</p>
          <p>{t("experiments.quicksand.at.page")}</p>
          <p>{t("experiments.quicksand.at.danger")}</p>
        </>
      }
      whatHappens={<QuicksandModel />}
      computed={<QuicksandComputed />}
      sweetSpot={<QuicksandTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuicksandPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The figure sinking to the waist, again and again, for the overview. */
export function QuicksandPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quicksand as QuicksandRequest | undefined;
  return start ? <SinkingPreview start={start} paused={paused} /> : <PreviewPending />;
}

function SinkingPreview({ start, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.loop));
  return <BeachView setup={start} shown={shown} depth={shown.depth_m * (1 - Math.exp(-clock / PACE_S))} />;
}

/** What the reader is told: whether the ground carries (or only the model says so, of too few grains), and if not,
 *  where the sinking ends. */
function useStatus(setup: Setup, shown: QuicksandFigures): string {
  const { p, n } = useWords();
  if (shown.thin) return p("status.thin");
  if (!shown.quick) {
    return p("status.firm", { need: n(shown.critical_gradient, 2), left: n(100 * shown.contact, 0) });
  }
  if (shown.under) return p(setup.solids === 0 ? "status.under_water" : "status.under");
  // A figure all but under is not said to be under "100 %".
  const digits = shown.share > 0.995 ? 1 : 0;
  const values = { depth: n(shown.depth_m, 2), share: n(100 * shown.share, digits) };
  return `${p("status.floats", values)} ${p(`status.at.${shown.part}`)}`;
}

/** Who stands there, and the three grounds: firm sand, quicksand, water. */
function QuicksandChoices({
  setup,
  start,
  onChange,
}: {
  setup: Setup;
  start: Setup;
  onChange: (change: Partial<Setup>) => void;
}) {
  const { p } = useWords();
  const { solids, grain_kg_m3, gradient } = start;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("who")}
        labelPlacement="above"
        size="sm"
        value={setup.who}
        onChange={(who: Who) => onChange({ who })}
        options={WHO.map((who) => ({ value: who, label: p(`people.${who}`) }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange({ solids, grain_kg_m3, gradient: 0 })}>
          {p("firm")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ solids, grain_kg_m3, gradient })}>
          {p("quick")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ solids: 0 })}>
          {p("water")}
        </Button>
      </div>
    </div>
  );
}

/** The water's push, the mixture, and what the figure weighs. */
function QuicksandSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("gradient")}
        unit=""
        value={setup.gradient}
        min={GRADIENT[0]}
        max={GRADIENT[1]}
        step={0.01}
        digits={2}
        hint={p("gradient_hint")}
        onChange={(v) => onChange({ gradient: clamp(v, GRADIENT) })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={setup.load_kg}
        min={LOAD_KG[0]}
        max={LOAD_KG[1]}
        step={1}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_kg: clamp(v, LOAD_KG) })}
      />
      <SliderField
        label={p("solids")}
        unit="%"
        value={setup.solids * 100}
        min={SOLIDS[0] * 100}
        max={SOLIDS[1] * 100}
        step={1}
        digits={0}
        marks={[60]}
        hint={p("solids_hint")}
        onChange={(v) => onChange({ solids: clamp(v / 100, SOLIDS) })}
      />
      <SliderField
        label={p("grain")}
        unit="kg/m³"
        readoutClassName="w-40"
        value={setup.grain_kg_m3}
        min={GRAIN[0]}
        max={GRAIN[1]}
        step={10}
        digits={0}
        marks={[2650]}
        hint={p("grain_hint")}
        onChange={(v) => onChange({ grain_kg_m3: clamp(v, GRAIN) })}
      />
      <SliderField
        label={p("body")}
        unit="kg/m³"
        readoutClassName="w-40"
        value={setup.body_kg_m3}
        min={BODY[0]}
        max={BODY[1]}
        step={5}
        digits={0}
        marks={[1000]}
        hint={p("body_hint")}
        onChange={(v) => onChange({ body_kg_m3: clamp(v, BODY) })}
      />
    </>
  );
}

function QuicksandTiles({ shown }: { shown: QuicksandFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "depth", label: p("depth_tile"), value: shown.depth_m, digits: 2, unit: "m" },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "density", label: p("density_tile"), value: shown.density, digits: 0, unit: "kg/m³" },
        { key: "most", label: p("most_tile"), value: shown.most_load_kg, digits: 0, unit: "kg" },
        { key: "need", label: p("need_tile"), value: shown.critical_gradient, digits: 2, note: p("need_note") },
        { key: "contact", label: p("contact_tile"), value: 100 * shown.contact, digits: 0, unit: "%" },
      ]}
    />
  );
}

function QuicksandPlay({ start }: { start: Setup }) {
  const { running, setRunning } = useRunning({});
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const [sunk, setSunk] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);
  const moving = running && shown.quick && Math.abs(shown.depth_m - sunk) > THERE_M;

  useFrameLoop(moving, (dt) => setSunk((was) => was + (shown.depth_m - was) * (1 - Math.exp(-dt / PACE_S))));

  /** Another setup: the figure goes on from where it is, or stands on the ground again if that is firm. */
  const show = (next: Setup) => {
    if (!figures(next).quick) setSunk(0);
    setSetup(next);
  };
  const change = (next: Partial<Setup>) => show({ ...setup, ...next });

  // A check case's "Set it up": its mixture, push, figure and load.
  useCheckSetting("quicksand", (setting) => {
    show(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton onClick={() => setSunk(0)} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <QuicksandChoices setup={setup} start={start} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BeachView setup={setup} shown={shown} depth={moving ? sunk : shown.depth_m} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QuicksandSliders setup={setup} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <QuicksandTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
