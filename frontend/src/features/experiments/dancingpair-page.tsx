import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DancingpairRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dancingpair";
import { DancingpairComputed, DancingpairModel, DancingpairTrick } from "./dancingpair-sections";
import { BorderChart, SceneView, type Seen } from "./dancingpair-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCE,
  PAIRS,
  PAIR_NAMES,
  RATIO,
  figures,
  type DancingpairFigures,
  type PairName,
  type Setup,
} from "./simulate/dancingpair";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the drawn round begins, in turns, and how long one takes on the page, whatever it takes in truth, s. */
const FROM = 0.06;
const ROUND_S = 8;
const YEAR_D = 365.25;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
/** A pair as it is in truth. */
const real = (pair: PairName): Setup => ({ pair, ratio: PAIRS[pair].ratio, distance: 1 });

/**
 * Two bodies about their common point (`experiments.dancingpair`): Pluto and Charon, the Earth and the Moon, the Sun and Jupiter or the
 * Earth, seen from the point or from the heavier body, from the browser port (`simulate/dancingpair.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DancingpairPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dancingpair as DancingpairRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dancingpair"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dancingpair.at.pluto")}</p>
          <p>{t("experiments.dancingpair.at.page")}</p>
        </>
      }
      whatHappens={<DancingpairModel />}
      computed={<DancingpairComputed />}
      sweetSpot={<DancingpairTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DancingpairPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Pluto and Charon about their point, again and again, for the overview. */
export function DancingpairPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dancingpair as DancingpairRequest | undefined;
  return start ? <DancingpairPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The digits a share in percent is shown with: about four that count, down to a ten-thousandth. */
const percentDigits = (percent: number) => (percent < 0.01 ? 6 : percent < 1 ? 4 : 3);

function DancingpairSliders({
  setup,
  seen,
  onChange,
  onSeen,
}: {
  setup: Setup;
  seen: Seen;
  onChange: (next: Setup) => void;
  onSeen: (seen: Seen) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dancingpair.play.${key}`);
  const percent = 100 * setup.ratio;
  return (
    <>
      <ToggleGroup
        label={p("pair")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.pair}
        onChange={(v: string) => onChange(real(PAIR_NAMES.find((name) => name === v) ?? setup.pair))}
        options={PAIR_NAMES.map((name) => ({ value: name, label: p(`pairs.${name}`) }))}
      />
      <ToggleGroup
        label={p("seen")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={seen}
        onChange={(v: string) => onSeen(v === "heavy" ? "heavy" : "point")}
        options={(["point", "heavy"] as const).map((from) => ({ value: from, label: p(`seen_from.${from}`) }))}
      />
      <SliderField
        label={p("ratio")}
        unit="%"
        value={percent}
        min={100 * RATIO[0]}
        max={100 * RATIO[1]}
        step={0.001}
        digits={percentDigits(percent)}
        log
        marks={[100 * PAIRS[setup.pair].ratio]}
        hint={p("ratio_hint")}
        // To five digits, so that the track's end is exactly the same mass.
        onChange={(v) => onChange({ ...setup, ratio: clamp(Number((v / 100).toPrecision(5)), RATIO) })}
      />
      <SliderField
        label={p("distance")}
        unit="×"
        value={setup.distance}
        min={DISTANCE[0]}
        max={DISTANCE[1]}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ ...setup, distance: clamp(Math.round(100 * v) / 100, DISTANCE) })}
      />
    </>
  );
}

/** What the reader is told: where the point lies, and who goes round what; then from which distance on it lies outside. */
function DancingpairStatus({ setup, shown, seen }: { setup: Setup; shown: DancingpairFigures; seen: Seen }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.dancingpair.play.${key}`, values);
  const km = (value: number) => formatNumber(value, 0, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${shown.state}`, {
          pair: p(`pairs.${setup.pair}`),
          height: km(Math.abs(shown.height_km)),
        })}
      </p>
      <p className="text-sm text-secondary">{p(`seen_note.${seen}`)}</p>
      <p className="text-sm text-secondary">{p("edge", { edge: km(Number(shown.edge_km.toPrecision(3))) })}</p>
    </>
  );
}

/** A speed as the tiles have it: metres a second up to a kilometre. */
const speedTile = (value: number) =>
  value < 999.5 ? { value, digits: value < 1 ? 3 : 1, unit: "m/s" } : { value: value / 1000, digits: 2, unit: "km/s" };

function DancingpairTiles({ shown }: { shown: DancingpairFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dancingpair.play.tiles.${key}`);
  const years = shown.round_d >= 1000;
  return (
    <Figures
      tiles={[
        { key: "heavy_path", label: p("heavy_path"), value: shown.heavy_path_km, digits: 0, unit: "km" },
        { key: "light_path", label: p("light_path"), value: shown.light_path_km, digits: 0, unit: "km" },
        { key: "heavy_speed", label: p("heavy_speed"), ...speedTile(shown.heavy_m_s) },
        { key: "light_speed", label: p("light_speed"), ...speedTile(shown.light_m_s) },
        {
          key: "round",
          label: p("round"),
          value: years ? shown.round_d / YEAR_D : shown.round_d,
          digits: years ? 1 : 2,
          unit: t(`experiments.dancingpair.play.${years ? "years" : "days"}`),
        },
        {
          key: "share",
          label: p("share"),
          value: 100 * shown.momentum_share,
          digits: shown.momentum_share < 0.01 ? 4 : 1,
          unit: "%",
        },
      ]}
    />
  );
}

/** A case's setting taken over. */
function setupOf(setting: CheckSetting, now: Setup): Setup {
  return {
    pair: PAIR_NAMES.find((name) => name === setting.pair) ?? now.pair,
    ratio: settingNumber(setting, "ratio", now.ratio),
    distance: settingNumber(setting, "distance", now.distance),
  };
}

function DancingpairPlay({ start, preview = false, paused = false }: { start: DancingpairRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => ({ ...start }));
  const [seen, setSeen] = useState<Seen>("point");
  const [round, setRound] = useState(FROM);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setRound((now) => (now + dt / ROUND_S) % 1));

  // A check case's "Set it up".
  useCheckSetting("dancingpair", (setting) => {
    if (preview) return false;
    setSetup(setupOf(setting, setup));
    return true;
  });

  const scene = <SceneView pair={setup.pair} shown={shown} seen={seen} round={round} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.dancingpair.play.${key}`);
  const isReal = setup.distance === 1 && setup.ratio === PAIRS[setup.pair].ratio;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRound(FROM)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={isReal} onClick={() => setSetup(real(setup.pair))}>
            {p("real")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <BorderChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dancingpair.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DancingpairSliders setup={setup} seen={seen} onChange={setSetup} onSeen={setSeen} />
          <DancingpairStatus setup={setup} shown={shown} seen={seen} />
          <DancingpairTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
