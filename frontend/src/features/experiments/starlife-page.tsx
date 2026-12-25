import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/starlife";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CLUSTERS_MYR,
  figures,
  UNIVERSE_MYR,
  YOUNGEST_MYR,
  type Setup,
  type StarlifeFigures,
} from "./simulate/starlife";
import { SIDE } from "./stage";
import { StarlifeComputed, StarlifeModel, StarlifeTrick } from "./starlife-sections";
import { ClusterView, LifeChart, MASSES } from "./starlife-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The cluster's age is multiplied by e in so many seconds: from one million years to the universe's age in nineteen. */
const TIMES_E_S = 2;
/** The preview begins at this age, 10⁶ years, holds the end so long and begins again, s. */
const PREVIEW = { from: 10, holds: 2 } as const;
/** The stars to choose, in the Sun's masses. */
const STARS = { dwarf: 0.2, sun: 1, ten: 10, forty: 40 } as const;
type StarName = keyof typeof STARS;
type ClusterName = keyof typeof CLUSTERS_MYR;
const STAR_NAMES = Object.keys(STARS) as StarName[];
const CLUSTER_NAMES = Object.keys(CLUSTERS_MYR) as ClusterName[];
/** From here on the rule gives a heavy star far too little, and under there a light one too little: where the
 *  status says so, in the Sun's masses. */
const HEAVY_FROM = 15;
const LIGHT_BELOW = 0.43;

const aged = (myr: number, seconds: number) => Math.min(UNIVERSE_MYR, myr * Math.exp(seconds / TIMES_E_S));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/** A time in the unit that suits it, millions or thousands of millions of years, and its decimals. */
function inUnits(myr: number): { n: number; digits: number; unit: "myr" | "gyr" } {
  const [n, unit] = myr < 1000 ? ([myr, "myr"] as const) : ([myr / 1000, "gyr"] as const);
  return { n, digits: n < 9.95 ? 1 : 0, unit };
}

function spanOf(p: Say, myr: number, locale: string): string {
  const { n, digits, unit } = inUnits(myr);
  return p(`span.${unit}`, { n: formatNumber(n, digits, locale) });
}

/**
 * Big stars live short lives (`experiments.starlife`): a made-up star cluster on the map of
 * brightness over temperature, growing old, and a star of the reader's own. From the browser
 * port (`simulate/starlife.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function StarlifePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.starlife as Setup | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="starlife"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.starlife.at.cluster")}</p>
          <p>{t("experiments.starlife.at.play")}</p>
          <p>{t("experiments.starlife.at.made_up")}</p>
        </>
      }
      whatHappens={<StarlifeModel />}
      computed={<StarlifeComputed />}
      sweetSpot={<StarlifeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StarlifePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cluster growing old, its heavy stars going out first, again and again, for the overview. */
export function StarlifePreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const round = TIMES_E_S * Math.log(UNIVERSE_MYR / PREVIEW.from) + PREVIEW.holds;
  const setup: Setup = { ...(defaults.data.starlife as Setup), age_myr: aged(PREVIEW.from, clock % round) };
  const p: Say = (key, o) => t(`experiments.starlife.play.${key}`, o);
  return <ClusterView setup={setup} shown={figures(setup)} age={spanOf(p, setup.age_myr, locale)} />;
}

/** What the reader is told: how bright the star is and how long it lasts, whether by the rule it still burns in
 *  this cluster, where the rule fails, and where the detailed calculation has it the other way. */
function statusOf(p: Say, setup: Setup, shown: StarlifeFigures, locale: string): string {
  const mass = setup.mass_sun;
  const span = spanOf(p, shown.lifetime_myr, locale);
  const lines = [
    mass === 1
      ? p("status.sun", { span })
      : p("status.star", {
          mass: formatSig(mass, locale, 3),
          light: formatSig(shown.luminosity_sun, locale, 2),
          span,
        }),
    p(shown.burning ? "status.burning" : "status.burnt"),
  ];
  if (mass > HEAVY_FROM && shown.computed_myr !== null) {
    lines.push(p("status.heavy", { span: spanOf(p, shown.computed_myr, locale) }));
  }
  if (shown.computed_myr !== null && setup.age_myr < shown.computed_myr !== shown.burning) {
    lines.push(p(shown.burning ? "status.detailed_burnt" : "status.detailed_burning"));
  }
  if (mass < LIGHT_BELOW) lines.push(p("status.small"));
  return lines.join(" ");
}

/** A figure that runs over many powers of ten: some two digits of it. */
const loose = (value: number) => ({ value, digits: value >= 10 ? 0 : value >= 0.1 ? 1 : value >= 0.01 ? 3 : 4 });

function StarlifeReadings({ shown }: { shown: StarlifeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.starlife.play.${key}`);
  const time = (myr: number | null): Pick<Tile, "value" | "digits" | "unit"> => {
    if (myr === null) return { value: null, digits: 0 };
    const { n, digits, unit } = inUnits(myr);
    return { value: n, digits, unit: p(unit) };
  };
  return (
    <Figures
      tiles={[
        { key: "light", label: p("light"), ...loose(shown.luminosity_sun) },
        { key: "temperature", label: p("temperature"), value: shown.temperature_k, digits: 0, unit: "K" },
        { key: "radius", label: p("radius"), value: shown.radius_sun, digits: shown.radius_sun < 1 ? 2 : 1 },
        { key: "lasts", label: p("lasts"), ...time(shown.lifetime_myr) },
        {
          key: "computed",
          label: p("computed"),
          ...time(shown.computed_myr),
          note: shown.computed_myr === null ? p("computed_none") : undefined,
        },
        { key: "turnoff", label: p("turnoff"), value: shown.turnoff_sun, digits: 2, unit: "M☉" },
      ]}
    />
  );
}

/** A star and a cluster to begin with, over the views. */
function StarlifeChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.starlife.play.${key}`);
  const star = STAR_NAMES.find((name) => STARS[name] === setup.mass_sun) ?? "";
  const cluster = CLUSTER_NAMES.find((name) => CLUSTERS_MYR[name] === setup.age_myr) ?? "";
  return (
    <>
      <ToggleGroup<StarName | "">
        label={p("star")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={star}
        onChange={(name) => name && onSetup({ ...setup, mass_sun: STARS[name] })}
        options={STAR_NAMES.map((name) => ({ value: name, label: p(`stars.${name}`) }))}
      />
      <ToggleGroup<ClusterName | "">
        label={p("cluster")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={cluster}
        onChange={(name) => name && onSetup({ ...setup, age_myr: CLUSTERS_MYR[name] })}
        options={CLUSTER_NAMES.map((name) => ({ value: name, label: p(`clusters.${name}`) }))}
      />
    </>
  );
}

function StarlifePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);
  const atEnd = setup.age_myr >= UNIVERSE_MYR;
  const ageing = running && !atEnd;

  useFrameLoop(ageing, (dt) => setSetup((s) => ({ ...s, age_myr: aged(s.age_myr, dt) })));

  // The reader's own age stops the clock; another star does not.
  const set = (next: Setup) => {
    if (next.age_myr !== setup.age_myr) setRunning(false);
    setSetup(next);
  };
  const young = () => setSetup((s) => ({ ...s, age_myr: YOUNGEST_MYR }));

  // A check case's "Set it up": its star or its cluster's age.
  useCheckSetting("starlife", (setting) => {
    set({
      mass_sun: settingNumber(setting, "mass_sun", setup.mass_sun),
      age_myr: settingNumber(setting, "age_myr", setup.age_myr),
    });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.starlife.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={ageing}
            onRunningChange={(on) => {
              if (on && atEnd) young();
              setRunning(on);
            }}
            started={setup.age_myr !== start.age_myr}
          />
          <RestartButton onClick={young} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <StarlifeChoices setup={setup} onSetup={set} />
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {statusOf(p, setup, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ClusterView setup={setup} shown={shown} age={spanOf(p, setup.age_myr, locale)} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LifeChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.starlife.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("mass")}
            unit="M☉"
            value={setup.mass_sun}
            min={MASSES.least}
            max={MASSES.most}
            step={0.1}
            digits={2}
            log
            marks={STAR_NAMES.map((name) => STARS[name])}
            hint={p("mass_hint")}
            onChange={(v) => set({ ...setup, mass_sun: clamp(v, MASSES.least, MASSES.most) })}
          />
          <SliderField
            label={p("age")}
            unit={p("myr")}
            value={setup.age_myr}
            min={YOUNGEST_MYR}
            max={UNIVERSE_MYR}
            step={1}
            digits={0}
            log
            marks={CLUSTER_NAMES.map((name) => CLUSTERS_MYR[name])}
            hint={p("age_hint")}
            onChange={(v) => set({ ...setup, age_myr: clamp(v, YOUNGEST_MYR, UNIVERSE_MYR) })}
          />
          <StarlifeReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
