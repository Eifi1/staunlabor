import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PisaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pisa";
import { ExhibitFrame } from "./exhibit-frame";
import { PisaComputed, PisaModel, PisaTrick } from "./pisa-sections";
import { LeanChart, TowerView } from "./pisa-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EASED_ARCSEC,
  figures,
  FLAW_DEG,
  FULL_M,
  GROUND_MPA,
  HEIGHT_M,
  WIDTH_M,
  type Figures,
  type Tower,
} from "./simulate/pisa";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Three more towers beside the page's own: 2001's, turned back by 1800 arc seconds; one five metres higher; one on a
 *  ground twice as stiff. */
const SAVED: Partial<Tower> = { eased_arcsec: 1800 };
const HIGHER: Partial<Tower> = { height_m: FULL_M + 5 };
const STIFFER: Partial<Tower> = { ground_mpa: 5.7 };
/** The preview's tower grows and shrinks and leans with it: its height's middle and swing, m, a round, s. */
const PREVIEW = { middle: 50, swing: 10.5, round_s: 12 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The leaning tower of Pisa (`experiments.pisa`): a tower on ground that gives, as high and on as stiff a ground as the
 * reader likes, its centre's plumb line and the ground's push drawn with it, from the browser port (`simulate/pisa.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PisaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pisa as PisaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pisa"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pisa.at.tower")}</p>
          <p>{t("experiments.pisa.at.you")}</p>
        </>
      }
      whatHappens={<PisaModel />}
      computed={<PisaComputed />}
      sweetSpot={<PisaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PisaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tower growing and leaning, for the overview. */
export function PisaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pisa as PisaRequest | undefined;
  return start ? <GrowingTower start={start} paused={paused} /> : <PreviewPending />;
}

function GrowingTower({ start, paused = false }: { start: Tower } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.round_s));
  const height = PREVIEW.middle + PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.round_s);
  const tower = { ...start, height_m: height };
  return <TowerView tower={tower} shown={figures(tower)} />;
}

/** Which of the status lines holds: why it falls, or how it stands. */
function kindOf(shown: Figures): string {
  if (shown.now_deg === null) return shown.outcome;
  if (shown.now_deg < 0.05) return "upright";
  return shown.north_kpa === null ? "lifted" : "leaning";
}

function Status({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.pisa.play.status.${kindOf(shown)}`, {
        deg: n(shown.now_deg ?? 0, 1),
        edge: n(shown.edge_deg, 1),
      })}
    </p>
  );
}

/** The four towers to choose from. */
function Choices({ start, onTower }: { start: Tower; onTower: (next: Tower) => void }) {
  const { t } = useTranslation();
  const towers: [string, Tower][] = [
    ["year_1990", start],
    ["year_2001", { ...start, ...SAVED }],
    ["higher", { ...start, ...HIGHER }],
    ["stiffer", { ...start, ...STIFFER }],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {towers.map(([key, tower]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onTower(tower)}>
          {t(`experiments.pisa.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({ tower, onChange }: { tower: Tower; onChange: (next: Partial<Tower>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pisa.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={tower.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.1}
        digits={1}
        marks={[FULL_M]}
        hint={p("height_hint")}
        onChange={(v) => onChange({ height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("ground")}
        unit="MPa"
        value={tower.ground_mpa}
        min={GROUND_MPA[0]}
        max={GROUND_MPA[1]}
        step={0.05}
        digits={2}
        marks={[2.85]}
        hint={p("ground_hint")}
        onChange={(v) => onChange({ ground_mpa: clamp(v, GROUND_MPA) })}
      />
      <SliderField
        label={p("width")}
        unit="m"
        value={tower.width_m}
        min={WIDTH_M[0]}
        max={WIDTH_M[1]}
        step={0.1}
        digits={1}
        marks={[19.6]}
        hint={p("width_hint")}
        onChange={(v) => onChange({ width_m: clamp(v, WIDTH_M) })}
      />
      <SliderField
        label={p("flaw")}
        unit="°"
        value={tower.flaw_deg}
        min={FLAW_DEG[0]}
        max={FLAW_DEG[1]}
        step={0.01}
        digits={2}
        marks={[0.58]}
        hint={p("flaw_hint")}
        onChange={(v) => onChange({ flaw_deg: clamp(v, FLAW_DEG) })}
      />
      <SliderField
        label={p("eased")}
        unit="″"
        value={tower.eased_arcsec}
        min={EASED_ARCSEC[0]}
        max={EASED_ARCSEC[1]}
        step={50}
        digits={0}
        marks={[1800]}
        hint={p("eased_hint")}
        onChange={(v) => onChange({ eased_arcsec: clamp(v, EASED_ARCSEC) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.pisa.play.${key}`, o);
  const lifted = shown.now_deg !== null && shown.north_kpa === null;
  return (
    <FigureTiles
      tiles={[
        {
          key: "safety",
          label: p("safety"),
          value: shown.safety,
          digits: 2,
          note: p(shown.safety > 1 ? "safety_more" : "safety_less"),
        },
        { key: "critical", label: p("critical"), value: shown.critical_m, digits: 1, unit: "m" },
        {
          key: "offset",
          label: p("offset"),
          value: shown.offset_m,
          digits: 1,
          unit: "m",
          note: shown.room_m === null ? undefined : p("offset_note", { m: formatNumber(shown.room_m, 1, locale) }),
        },
        { key: "edge", label: p("edge"), value: shown.edge_deg, digits: 1, unit: "°" },
        {
          key: "moment",
          label: p("moment"),
          value: shown.moment_mnm,
          digits: 0,
          unit: "MNm",
          note: p("moment_note", { mn: formatNumber(shown.weight_mn, 0, locale) }),
        },
        {
          key: "north",
          label: p("north"),
          value: shown.north_kpa,
          digits: 0,
          unit: "kPa",
          note: lifted ? p("lifts") : undefined,
        },
        { key: "south", label: p("south"), value: shown.south_kpa, digits: 0, unit: "kPa" },
      ]}
    />
  );
}

function PisaPlay({ start }: { start: Tower }) {
  const { t } = useTranslation();
  const [tower, setTower] = useState<Tower>(start);
  const shown = figures(tower);

  // A check case's "Set it up": its tower and its ground.
  useCheckSetting("pisa", (setting) => {
    setTower({
      height_m: settingNumber(setting, "height_m", tower.height_m),
      width_m: settingNumber(setting, "width_m", tower.width_m),
      ground_mpa: settingNumber(setting, "ground_mpa", tower.ground_mpa),
      flaw_deg: settingNumber(setting, "flaw_deg", tower.flaw_deg),
      eased_arcsec: settingNumber(setting, "eased_arcsec", tower.eased_arcsec),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.pisa.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} onTower={setTower} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <TowerView tower={tower} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LeanChart tower={tower} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pisa.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} />
          <Sliders tower={tower} onChange={(change) => setTower((was) => ({ ...was, ...change }))} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
