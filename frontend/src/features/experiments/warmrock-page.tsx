import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WarmrockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/warmrock";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CONDUCTS_W_MK,
  DEPTH_M,
  FLOW_MW_M2,
  RELIEF_M,
  WIDTH_KM,
  figures,
  type Setup,
  type WarmrockFigures,
} from "./simulate/warmrock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WarmrockComputed, WarmrockModel, WarmrockTrick } from "./warmrock-sections";
import { MountainView, TunnelChart, steeper } from "./warmrock-views";

/** How long the thermometer takes from valley to valley, s. */
const PASSAGE_S = 14;
/** The mountain's shape is told to make the rock cooler or warmer than flat land from this difference on, °C. */
const TELLS_C = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Three degrees warmer every hundred metres (`experiments.warmrock`): a mountain between two valleys cut open, and a thermometer
 * that runs through the tunnel under it, from the browser port (`simulate/warmrock.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WarmrockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.warmrock as WarmrockRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="warmrock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.warmrock.at.tunnel")}</p>
          <p>{t("experiments.warmrock.at.page")}</p>
        </>
      }
      whatHappens={<WarmrockModel />}
      computed={<WarmrockComputed />}
      sweetSpot={<WarmrockTrick setup={setup ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WarmrockPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The thermometer on its way through the mountain, for the overview: at first beneath the summit. */
export function WarmrockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.warmrock as WarmrockRequest | undefined;
  return start ? <WarmrockPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** How warm the rock is here, and what the rule of thumb and flat land would give. */
function useStatus(shown: WarmrockFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.warmrock.play.status.${key}`, values);
  const { rock_c: rock, rule_c: rule, flat_c: flat } = shown;
  if (rock === null || rule === null || flat === null) return s("open", { air: n(shown.top_c) });
  const more = rock - flat;
  const key = more > TELLS_C ? "warmer" : more < -TELLS_C ? "cooler" : "same";
  const here = s("here", { cover: n(shown.cover_m, 0), rock: n(rock), rule: n(rule) });
  return `${here} ${s(key, { flat: n(flat) })}`;
}

function WarmrockSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.warmrock.play.${key}`);
  return (
    <>
      <SliderField
        label={p("place")}
        unit="km"
        value={setup.place * setup.width_km}
        min={0}
        max={setup.width_km}
        step={0.1}
        digits={1}
        hint={p("place_hint")}
        onChange={(v) => onChange({ place: clamp(v / setup.width_km, [0, 1]) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={10}
        digits={0}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_m: clamp(v, DEPTH_M) })}
      />
      <SliderField
        label={p("relief")}
        unit="m"
        value={setup.relief_m}
        min={RELIEF_M[0]}
        max={RELIEF_M[1]}
        step={10}
        digits={0}
        hint={p("relief_hint")}
        onChange={(v) => onChange({ relief_m: clamp(v, RELIEF_M) })}
      />
      <SliderField
        label={p("width")}
        unit="km"
        value={setup.width_km}
        min={WIDTH_KM[0]}
        max={WIDTH_KM[1]}
        step={1}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_km: clamp(v, WIDTH_KM) })}
      />
      <SliderField
        label={p("flow")}
        unit="mW/m²"
        value={setup.flow_mw_m2}
        min={FLOW_MW_M2[0]}
        max={FLOW_MW_M2[1]}
        step={1}
        digits={0}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_mw_m2: clamp(v, FLOW_MW_M2) })}
      />
      <SliderField
        label={p("conducts")}
        unit="W/(m·K)"
        value={setup.conducts_w_mk}
        min={CONDUCTS_W_MK[0]}
        max={CONDUCTS_W_MK[1]}
        step={0.1}
        digits={1}
        hint={p("conducts_hint")}
        onChange={(v) => onChange({ conducts_w_mk: clamp(v, CONDUCTS_W_MK) })}
      />
    </>
  );
}

function WarmrockTiles({ shown }: { shown: WarmrockFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.warmrock.play.${key}`);
  const tiles: Tile[] = [];
  if (shown.rock_c !== null) {
    tiles.push(
      { key: "rock", label: p("rock_tile"), value: shown.rock_c, digits: 1, unit: "°C" },
      { key: "per", label: p("per_tile"), value: shown.per_100_m_k, digits: 2, unit: "°C" },
      { key: "cover", label: p("cover_tile"), value: shown.cover_m, digits: 0, unit: "m" },
    );
  }
  tiles.push(
    {
      key: "top",
      label: p(shown.rock_c === null ? "air_tile" : "top_tile"),
      value: shown.top_c,
      digits: 1,
      unit: "°C",
    },
    { key: "gradient", label: p("gradient_tile"), value: shown.gradient_k_km / 10, digits: 2, unit: "°C" },
    { key: "tunnel", label: p("tunnel_tile"), value: shown.tunnel_m, digits: 0, unit: "m" },
    { key: "hectare", label: p("hectare_tile"), value: shown.hectare_w, digits: 0, unit: "W" },
  );
  return <Figures title={p("tiles")} tiles={tiles} />;
}

function WarmrockPlay({
  setup: given,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // It waits beneath the summit, where the mountain is warmest at this level.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [place, setPlace] = useState(given.place);
  const setup = useMemo(() => ({ ...given, place }), [given, place]);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => {
    const next = place + dt / PASSAGE_S;
    if (preview) setPlace(next % 1);
    else if (next < 1) setPlace(next);
    else {
      setPlace(1);
      setRunning(false);
    }
  });

  const change = ({ place: there, ...rest }: Partial<Setup>) => {
    if (there !== undefined) setPlace(there);
    if (Object.keys(rest).length > 0) onSetup?.({ ...given, ...rest });
  };

  // A check case's "Set it up": the mountain, its rock and the place in the tunnel.
  useCheckSetting("warmrock", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      depth_m: settingNumber(setting, "depth_m", setup.depth_m),
      relief_m: settingNumber(setting, "relief_m", setup.relief_m),
      width_km: settingNumber(setting, "width_km", setup.width_km),
      flow_mw_m2: settingNumber(setting, "flow_mw_m2", setup.flow_mw_m2),
      conducts_w_mk: settingNumber(setting, "conducts_w_mk", setup.conducts_w_mk),
      place: settingNumber(setting, "place", setup.place),
    });
    return true;
  });

  const scene = <MountainView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.warmrock.play.${key}`, values);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // From the far valley it sets out again at the near one.
              if (on && place >= 1) setPlace(0);
              setRunning(on);
            }}
            started={place !== given.place}
          />
          <RestartButton onClick={() => setPlace(0)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" disabled={setup.relief_m === 0} onClick={() => change({ relief_m: 0 })}>
            {p("fill")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: formatNumber(steeper(setup), 1, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TunnelChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.warmrock.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WarmrockSliders setup={setup} onChange={change} />
          <WarmrockTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
