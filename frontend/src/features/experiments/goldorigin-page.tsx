import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GoldoriginRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/goldorigin";
import { ExhibitFrame } from "./exhibit-frame";
import { GoldoriginComputed, GoldoriginModel, GoldoriginTrick } from "./goldorigin-sections";
import { ChartView, EndView, nuclideText, useTimeParts, useTimeText } from "./goldorigin-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CAUGHT, POWERS, figures, flow, track, type Shower, type ShowerFigures } from "./simulate/goldorigin";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The neutrons in an old giant star and in two neutron stars' collision, as powers of ten per cm³. */
const PLACES = { giant: 7, merger: 24 } as const;
type Place = keyof typeof PLACES;
/** One nucleus walks its whole way in so many seconds, however long it took; the preview then rests at the end. */
const WALK_S = 10;
const REST_S = 3;
/** A share this near to all is told as all. */
const ALL = 0.995;

const whole = (v: number, [lo, hi]: readonly [number, number]) => Math.round(Math.min(hi, Math.max(lo, v)));

/**
 * Where gold comes from (`experiments.goldorigin`): iron nuclei catch neutrons on the chart of nuclides, slowly or fast, from
 * the browser port (`simulate/goldorigin.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function GoldoriginPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.goldorigin as GoldoriginRequest | undefined) ?? null;
  const [chosen, setShower] = useState<Shower | null>(null);
  const shower = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="goldorigin"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.goldorigin.at.ring")}</p>
          <p>{t("experiments.goldorigin.at.page")}</p>
        </>
      }
      whatHappens={<GoldoriginModel />}
      computed={<GoldoriginComputed />}
      sweetSpot={<GoldoriginTrick />}
    >
      {defaults.isPending || !shower ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GoldoriginPlay shower={shower} onShower={setShower} />
      )}
    </ExhibitFrame>
  );
}

/** A nucleus on the fast way to gold, for the overview. */
export function GoldoriginPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.goldorigin as GoldoriginRequest | undefined;
  return start ? (
    <GoldoriginPlay shower={{ ...start, power: PLACES.merger }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how many neutrons in what time, what the nucleus is then, and what it ends as. */
function useStatus(shower: Shower, shown: ShowerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useTimeText();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.goldorigin.play.status.${key}`, values);
  if (shower.caught === 0) return s("none");
  const caught = s("caught", { k: formatNumber(shower.caught, 0, locale), time: time(shown.seconds) });
  const last = s("last", {
    nuclide: nuclideText(shown.last_z, shown.last_n),
    d: formatNumber(shown.decays, 0, locale),
  });
  const [first, second] = shown.ends;
  const name = nuclideText(first.z, first.n);
  if (first.share < ALL && second) {
    const percent = (share: number) => formatNumber(100 * share, 0, locale);
    const other = nuclideText(second.z, second.n);
    return `${caught} ${last} ${s("mixed", { p: percent(first.share), name, q: percent(second.share), other })}`;
  }
  const known: Record<string, string> = { "Au-197": "gold", "Hg-198": "mercury", "Pt-198": "platinum" };
  return `${caught} ${last} ${name in known ? s(known[name]) : s("other", { name })}`;
}

/** How many neutrons there are, and how many of them each nucleus catches. */
function ShowerSliders({ shower, onShower }: { shower: Shower; onShower: (next: Shower) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.goldorigin.play.${key}`);
  return (
    <>
      <SliderField
        label={p("power")}
        unit=""
        value={shower.power}
        min={POWERS[0]}
        max={POWERS[1]}
        step={1}
        digits={0}
        marks={Object.values(PLACES)}
        hint={p("power_hint")}
        onChange={(v) => onShower({ ...shower, power: whole(v, POWERS) })}
      />
      <SliderField
        label={p("caught")}
        unit=""
        value={shower.caught}
        min={CAUGHT[0]}
        max={CAUGHT[1]}
        step={1}
        digits={0}
        marks={[141]}
        hint={p("caught_hint")}
        onChange={(v) => onShower({ ...shower, caught: whole(v, CAUGHT) })}
      />
    </>
  );
}

function ShowerTiles({ shown }: { shown: ShowerFigures }) {
  const { t } = useTranslation();
  const time = useTimeParts();
  const p = (key: string) => t(`experiments.goldorigin.play.${key}`);
  const life = shown.last_half_life_s;
  return (
    <Figures
      tiles={[
        { key: "wait", label: p("wait"), ...time(shown.wait_s) },
        { key: "time", label: p("time"), ...time(shown.seconds) },
        ...(life === null ? [] : [{ key: "life", label: p("life"), ...time(life) }]),
        { key: "protons", label: p("protons"), value: shown.last_z, digits: 0 },
        { key: "neutrons", label: p("neutrons"), value: shown.last_n, digits: 0 },
        { key: "decays", label: p("decays"), value: shown.decays, digits: 0 },
        { key: "unseen", label: p("unseen"), value: shown.unseen, digits: 0 },
      ]}
    />
  );
}

function PlaceChoice({ shower, onShower }: { shower: Shower; onShower: (next: Shower) => void }) {
  const { t } = useTranslation();
  const places = Object.keys(PLACES) as Place[];
  return (
    <ToggleGroup
      label={t("experiments.goldorigin.play.places")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={places.find((place) => PLACES[place] === shower.power) ?? ""}
      onChange={(v: string) => onShower({ ...shower, power: PLACES[v as Place] })}
      options={places.map((place) => ({ value: place, label: t(`experiments.goldorigin.play.place_${place}`) }))}
    />
  );
}

function GoldoriginPlay({
  shower,
  onShower,
  preview = false,
  paused = false,
}: { shower: Shower; onShower?: (next: Shower) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  // The page opens on the whole way, its nucleus at the end; the preview walks it.
  const [clock, setClock] = useState(preview ? 0 : WALK_S);
  const { power, caught } = shower;
  const way = useMemo(() => track({ power, caught }), [power, caught]);
  const cells = useMemo(() => flow({ power, caught }).cells, [power, caught]);
  const shown = useMemo(() => figures({ power, caught }), [power, caught]);
  const time = useTimeText();
  const status = useStatus(shower, shown);
  const walking = running && (preview || clock < WALK_S);

  useFrameLoop(walking, (dt) => setClock((c) => (preview ? (c + dt) % (WALK_S + REST_S) : Math.min(WALK_S, c + dt))));

  /** Another shower: its whole way at once. */
  const change = (next: Shower) => {
    setRunning(false);
    setClock(WALK_S);
    onShower?.(next);
  };

  // A check case's "Set it up": its neutrons and how many are caught.
  useCheckSetting("goldorigin", (setting) => {
    if (preview || !onShower) return false;
    change({
      power: whole(settingNumber(setting, "power", power), POWERS),
      caught: whole(settingNumber(setting, "caught", caught), CAUGHT),
    });
    return true;
  });

  const step = Math.floor(Math.min(1, clock / WALK_S) * (way.z.length - 1));
  const chart = <ChartView shower={shower} cells={cells} way={way} step={step} time={time(shown.seconds)} />;
  if (preview || !onShower) return chart;

  const p = (key: string) => t(`experiments.goldorigin.play.${key}`);
  const run = (on: boolean) => {
    if (on && clock >= WALK_S) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={walking} onRunningChange={run} started={clock > 0 && clock < WALK_S} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <PlaceChoice shower={shower} onShower={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {chart}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EndView cells={cells} way={way} step={step} />
            <figcaption className="text-center text-caption text-muted">{p("end_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShowerSliders shower={shower} onShower={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShowerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
