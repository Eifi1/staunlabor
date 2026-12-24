import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TowershapeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/towershape";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BASE_M,
  BOW,
  LEVEL_M,
  SHAPES,
  TOP_M,
  WINDS,
  figures,
  windBow,
  type Shape,
  type Tower,
  type TowerFigures,
  type Wind,
} from "./simulate/towershape";
import { SIDE } from "./stage";
import { TowershapeComputed, TowershapeModel, TowershapeTrick } from "./towershape-sections";
import { ProfileView, TowerView } from "./towershape-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's round, seconds: from straight legs to the wind's curve and back. */
const ROUND_S = 8;
/** As near to all or to nothing as a whole percent shows. */
const NEAR = 0.005;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The tower a check case asks for, over the reader's. */
function towerFrom(now: Tower, setting: CheckSetting): Tower {
  const n = (key: "top_m" | "base_m" | "bow" | "level_m") => settingNumber(setting, key, now[key]);
  return {
    shape: SHAPES.find((shape) => shape === setting.shape) ?? now.shape,
    top_m: n("top_m"),
    base_m: n("base_m"),
    bow: n("bow"),
    tip: settingNumber(setting, "tip", now.tip ? 1 : 0) === 1,
    wind: WINDS.find((wind) => wind === setting.wind) ?? now.wind,
    level_m: n("level_m"),
  };
}

/**
 * The tower the wind has drawn (`experiments.towershape`): a tower in the wind, cut at any height, whose legs the
 * visitor bends, beside the wind's bending moment turned on its side, from the browser port
 * (`simulate/towershape.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TowershapePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.towershape as TowershapeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="towershape"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.towershape.at.tower")}</p>
          <p>{t("experiments.towershape.at.wind")}</p>
          <p>{t("experiments.towershape.at.page")}</p>
        </>
      }
      whatHappens={<TowershapeModel />}
      computed={<TowershapeComputed />}
      sweetSpot={<TowershapeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TowershapePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The legs bend from straight to the wind's curve and back. */
export function TowershapePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.towershape as TowershapeRequest | undefined;
  return start ? <Bending start={start} paused={paused} /> : <PreviewPending />;
}

function Bending({ start, paused }: { start: Tower; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const bent = (1 - Math.cos((2 * Math.PI * clock) / ROUND_S)) / 2;
  const tower: Tower = { ...start, tip: true, bow: windBow(start) * bent };
  return <TowerView tower={tower} shown={figures(tower)} />;
}

/** What the legs' lean carries of the wind at the cut, and what is left to the diagonals. */
function useStatus(tower: Tower, shown: TowerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.towershape.play.status.${key}`, values);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const level = whole(tower.level_m);
  const share = shown.lean_share;
  if (share < NEAR) return s("upright", { level });
  if (Math.abs(share - 1) < NEAR) return s("free", { level });
  const values = { level, share: whole(100 * share), rest: whole(Math.abs(100 - Math.round(100 * share))) };
  return s(share < 1 ? "less" : "more", values);
}

function TowershapeTiles({ shown }: { shown: TowerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.towershape.play.${key}`);
  // Under half its last digit a force is nought, never "−0.0".
  const mega = (n: number) => (Math.abs(n) < 5e4 ? 0 : n / 1e6);
  return (
    <Figures
      tiles={[
        { key: "mean", label: p("mean"), value: 100 * shown.mean_share, digits: 0, unit: "%" },
        { key: "lean", label: p("lean"), value: 100 * shown.lean_share, digits: 0, unit: "%" },
        { key: "force", label: p("force"), value: mega(shown.force_n), digits: 1, unit: "MN" },
        { key: "trellis", label: p("trellis"), value: mega(shown.trellis_n), digits: 1, unit: "MN" },
        { key: "centre", label: p("centre"), value: shown.centre_m, digits: 0, unit: "m" },
        {
          key: "apex",
          label: p("apex"),
          value: shown.apex_m,
          digits: 0,
          unit: "m",
          note: shown.apex_m === null ? p("never") : undefined,
        },
        { key: "leg", label: p("leg"), value: mega(shown.leg_n), digits: 1, unit: "MN" },
      ]}
    />
  );
}

/** The curve, the two widths and what lies above the top: the visitor's own tower only. */
function OwnControls({ tower, onChange }: { tower: Tower; onChange: (next: Partial<Tower>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.towershape.play.${key}`);
  return (
    <>
      <SliderField
        label={p("bow")}
        unit=""
        value={tower.bow}
        min={BOW[0]}
        max={BOW[1]}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("bow_hint")}
        onChange={(v) => onChange({ bow: clamp(v, BOW) })}
      />
      <SliderField
        label={p("top")}
        unit="m"
        value={tower.top_m}
        min={TOP_M[0]}
        max={TOP_M[1]}
        step={1}
        digits={0}
        marks={[10]}
        onChange={(v) => onChange({ top_m: clamp(v, TOP_M) })}
      />
      <SliderField
        label={p("base")}
        unit="m"
        value={tower.base_m}
        min={BASE_M[0]}
        max={BASE_M[1]}
        step={1}
        digits={0}
        marks={[107]}
        onChange={(v) => onChange({ base_m: clamp(v, BASE_M) })}
      />
      <ToggleGroup
        label={p("tip")}
        labelPlacement="above"
        size="sm"
        value={tower.tip ? "on" : "off"}
        onChange={(v: string) => onChange({ tip: v === "on" })}
        options={[
          { value: "off", label: p("tip_off") },
          { value: "on", label: p("tip_on") },
        ]}
      />
    </>
  );
}

/** The tower, the wind, the cut and the own tower's curve, with what they give, beside the views. */
function TowershapeControls({
  tower,
  shown,
  onChange,
}: {
  tower: Tower;
  shown: TowerFigures;
  onChange: (next: Partial<Tower>) => void;
}) {
  const { t } = useTranslation();
  const status = useStatus(tower, shown);
  const p = (key: string) => t(`experiments.towershape.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        value={tower.shape}
        onChange={(v: Shape) => onChange({ shape: v })}
        options={SHAPES.map((shape) => ({ value: shape, label: p(`shape_${shape}`) }))}
      />
      <SliderField
        label={p("level")}
        unit="m"
        value={tower.level_m}
        min={LEVEL_M[0]}
        max={LEVEL_M[1]}
        step={1}
        digits={0}
        hint={p("level_hint")}
        onChange={(v) => onChange({ level_m: clamp(v, LEVEL_M) })}
      />
      {tower.shape === "own" && <OwnControls tower={tower} onChange={onChange} />}
      <ToggleGroup
        label={p("wind")}
        labelPlacement="above"
        size="sm"
        value={tower.wind}
        onChange={(v: Wind) => onChange({ wind: v })}
        options={WINDS.map((wind) => ({ value: wind, label: p(`wind_${wind}`) }))}
      />
      <TowershapeTiles shown={shown} />
    </>
  );
}

function TowershapePlay({ start }: { start: Tower }) {
  const { t } = useTranslation();
  const [tower, setTower] = useState<Tower>(start);
  const shown = figures(tower);
  const p = (key: string) => t(`experiments.towershape.play.${key}`);
  const change = (next: Partial<Tower>) => setTower((now) => ({ ...now, ...next }));

  // A check case's "Set it up": its tower, its wind and its cut.
  useCheckSetting("towershape", (setting) => {
    setTower((now) => towerFrom(now, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ shape: "own", bow: 0, tip: false })}>
            {p("straight")}
          </Button>
          <Button size="sm" onClick={() => change({ shape: "own", bow: shown.wind_bow, tip: true, wind: "even" })}>
            {p("drawn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TowerView tower={tower} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.towershape.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <ProfileView tower={tower} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.towershape.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TowershapeControls tower={tower} shown={shown} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
