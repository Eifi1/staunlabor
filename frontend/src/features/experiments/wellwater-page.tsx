import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WellwaterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wellwater";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  APART_KM,
  FURTHEST_KM,
  MOST_L_S,
  NEAREST_KM,
  NEIGHBOUR_KM,
  figures,
  sandTopM,
  type Setup,
  type WellFigures,
} from "./simulate/wellwater";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WellwaterComputed, WellwaterModel, WellwaterTrick } from "./wellwater-sections";
import { LandView, NeighbourChart } from "./wellwater-views";

/** The three sands to choose from, by how easily they let water through, m/s. */
const SANDS = [
  { key: "fine", sand: 2e-5 },
  { key: "middle", sand: 1e-4 },
  { key: "coarse", sand: 5e-4 },
] as const;
type SandKey = (typeof SANDS)[number]["key"];

/** The preview's tap: the take it starts at and its swing, l/s, and how long a swing lasts, s. */
const TAP = { middle: 20, swing: 20, lasts: 14 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const same = (a: Setup, b: Setup) =>
  a.place_km === b.place_km && a.take_l_s === b.take_l_s && a.sand_m_s === b.sand_m_s;
/** A place the engine takes: within the slider, and beside the neighbour's well where it was set onto it. */
const placeOf = (km: number) => {
  const inside = clamp(km, NEAREST_KM, FURTHEST_KM);
  if (Math.abs(inside - NEIGHBOUR_KM) >= APART_KM) return inside;
  return NEIGHBOUR_KM + (inside < NEIGHBOUR_KM ? -0.05 : 0.05);
};

/**
 * The well that flows by itself (`experiments.wellwater`): a layer of sand under a valley, filled by the rain of a hill,
 * a well the reader places and opens, and the neighbour's beside it, from the browser port (`simulate/wellwater.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WellwaterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wellwater as WellwaterRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="wellwater"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wellwater.at.place")}</p>
          <p>{t("experiments.wellwater.at.page")}</p>
        </>
      }
      whatHappens={<WellwaterModel />}
      computed={<WellwaterComputed />}
      sweetSpot={<WellwaterTrick />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WellwaterPlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's well with its tap turned up and down, for the overview. */
export function WellwaterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wellwater as WellwaterRequest | undefined;
  return start ? <WellwaterTap start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview's view: both wells flowing at first, the still too; then what is taken swings down to nothing and up to
 *  more than comes up by itself. */
function WellwaterTap({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % TAP.lasts));
  const turn = Math.sin((2 * Math.PI * seconds) / TAP.lasts);
  const setup = { ...start, take_l_s: TAP.middle - TAP.swing * turn };
  return <LandView setup={setup} shown={figures(setup)} />;
}

/** What the reader is told: whether the water comes up by itself, and what is left of the neighbour's. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: WellFigures,
  locale: string,
) {
  const n = (v: number) => formatNumber(v, 1, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.wellwater.play.status.${key}`, values);
  const over = shown.level_m - shown.ground_m;
  const own = () => {
    if (setup.take_l_s > shown.limit_l_s) return s("limit", { limit: n(shown.limit_l_s) });
    if (shown.by_itself) return s("self", { q: n(shown.given_l_s), free: n(shown.free_l_s) });
    if (shown.given_l_s > 0) return s("pump", { q: n(shown.given_l_s), m: n(-over) });
    return over > 0 ? s("shut", { m: n(over), free: n(shown.free_l_s) }) : s("low", { m: n(-over) });
  };
  const next =
    shown.neighbour_l_s > 0
      ? s("next", { q: n(shown.neighbour_l_s), alone: n(shown.neighbour_alone_l_s) })
      : s("dry", { alone: n(shown.neighbour_alone_l_s) });
  return `${own()} ${next}`;
}

/** The well's place and its take, what is seen and the figures, in the column beside the views. */
function WellwaterControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: WellFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.wellwater.play.${key}`);
  const stops = shown.stops_l_s <= shown.limit_l_s ? shown.stops_l_s : null;
  return (
    <>
      <SliderField
        label={p("place")}
        unit="km"
        value={setup.place_km}
        min={NEAREST_KM}
        max={FURTHEST_KM}
        step={0.1}
        digits={1}
        marks={[NEIGHBOUR_KM]}
        hint={p("place_hint")}
        onChange={(v) => onSetup({ ...setup, place_km: placeOf(v) })}
      />
      <SliderField
        label={p("take")}
        unit="l/s"
        value={setup.take_l_s}
        min={0}
        max={MOST_L_S}
        step={0.5}
        digits={1}
        hint={p("take_hint")}
        onChange={(v) => onSetup({ ...setup, take_l_s: clamp(v, 0, MOST_L_S) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "over", label: p("over"), value: shown.level_m - shown.ground_m, digits: 1, unit: "m" },
          { key: "free", label: p("free"), value: shown.free_l_s, digits: 1, unit: "l/s" },
          { key: "next", label: p("next"), value: shown.neighbour_l_s, digits: 1, unit: "l/s" },
          { key: "stops", label: p("stops"), value: stops, digits: 1, unit: "l/s" },
          { key: "limit", label: p("limit"), value: shown.limit_l_s, digits: 1, unit: "l/s" },
          { key: "deep", label: p("deep"), value: shown.ground_m - sandTopM(setup.place_km), digits: 0, unit: "m" },
          { key: "speed", label: p("speed"), value: shown.speed_m_year, digits: 0, unit: p("a_year") },
          { key: "years", label: p("years"), value: shown.years, digits: 0, unit: p("year") },
        ]}
      />
    </>
  );
}

function WellwaterPlay({ setup, start, onSetup }: { setup: Setup; start: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const shown = figures(setup);

  // A check case's "Set it up": its well and its sand.
  useCheckSetting("wellwater", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    onSetup({ place_km: n("place_km"), take_l_s: n("take_l_s"), sand_m_s: n("sand_m_s") });
    return true;
  });

  const p = (key: string) => t(`experiments.wellwater.play.${key}`);
  const open = Math.min(shown.free_l_s, MOST_L_S);
  const sand = SANDS.find((each) => each.sand === setup.sand_m_s)?.key ?? "middle";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={open === 0 || setup.take_l_s === open}
            onClick={() => onSetup({ ...setup, take_l_s: open })}
          >
            {p("to_open")}
          </Button>
          <Button variant="secondary" size="sm" disabled={same(setup, start)} onClick={() => onSetup(start)}>
            {p("to_start")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("sand")}
            labelPlacement="above"
            size="sm"
            value={sand}
            onChange={(key: SandKey) =>
              onSetup({ ...setup, sand_m_s: SANDS.find((each) => each.key === key)?.sand ?? setup.sand_m_s })
            }
            options={SANDS.map(({ key }) => ({ value: key, label: p(`sands.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <LandView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <NeighbourChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wellwater.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WellwaterControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
