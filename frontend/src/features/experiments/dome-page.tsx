import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DomeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dome";
import { DomeComputed, DomeModel, DomeTrick } from "./dome-sections";
import { DomeView, SectionView } from "./dome-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY,
  figures,
  FOOT_DEG,
  HOLE_DEG,
  LEAST_SPAN_DEG,
  RADIUS_M,
  THICK_M,
  type Dome,
  type Figures,
} from "./simulate/dome";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Rings = "stone" | "iron";

/** Two more domes beside the page's own: a flat cap of it, and one with a hole and a thin top. */
const FLAT: Partial<Dome> = { foot_deg: 45 };
const HOLED: Partial<Dome> = { hole_deg: 15, top_m: 0.25, base_m: 1 };
/** The preview's dome grows from a flat cap to a half sphere and back: its foot's middle and swing, degrees, a round, s. */
const PREVIEW = { middle: 62, swing: 28, round_s: 12 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The dome with a change made: the hole gives way where the foot comes too near. */
function changed(dome: Dome, change: Partial<Dome>): Dome {
  const next = { ...dome, ...change };
  return { ...next, hole_deg: Math.min(next.hole_deg, next.foot_deg - LEAST_SPAN_DEG) };
}

/**
 * The stone dome (`experiments.dome`): a dome whose stones show what they bear round it, cracked where they are pulled
 * or held by iron rings, and its section, from the browser port (`simulate/dome.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DomePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dome as DomeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dome"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dome.at.dome")}</p>
          <p>{t("experiments.dome.at.you")}</p>
        </>
      }
      whatHappens={<DomeModel />}
      computed={<DomeComputed />}
      sweetSpot={<DomeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DomePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The dome reaching further and less far down, for the overview. */
export function DomePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dome as DomeRequest | undefined;
  return start ? <GrowingDome start={start} paused={paused} /> : <PreviewPending />;
}

function GrowingDome({ start, paused = false }: { start: Dome } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.round_s));
  const foot = PREVIEW.middle + PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.round_s);
  const dome = changed(start, { foot_deg: foot });
  return <DomeView dome={dome} shown={figures(dome)} iron={false} />;
}

function Status({ dome, shown, rings }: { dome: Dome; shown: Figures; rings: Rings }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const kind = shown.change_deg === null ? "pressed" : "pulled";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.dome.play.status.${kind}_${rings}`, {
        deg: n(shown.change_deg ?? dome.foot_deg, 1),
        kn: n(shown.iron_kn, 0),
      })}
    </p>
  );
}

/** The three domes to choose from, and whether iron holds them. */
function Choices({
  start,
  rings,
  onDome,
  onRings,
}: {
  start: Dome;
  rings: Rings;
  onDome: (next: Dome) => void;
  onRings: (next: Rings) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dome.play.${key}`);
  const domes: [string, Dome][] = [
    ["half", start],
    ["flat", { ...start, ...FLAT }],
    ["holed", { ...start, ...HOLED }],
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {domes.map(([key, dome]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onDome(dome)}>
            {p(key)}
          </Button>
        ))}
      </div>
      <ToggleGroup
        label={p("rings")}
        labelPlacement="above"
        size="sm"
        value={rings}
        onChange={(v: Rings) => onRings(v)}
        options={[
          { value: "stone", label: p("rings_stone") },
          { value: "iron", label: p("rings_iron") },
        ]}
      />
    </div>
  );
}

function Sliders({ dome, onChange }: { dome: Dome; onChange: (next: Partial<Dome>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dome.play.${key}`);
  return (
    <>
      <SliderField
        label={p("foot")}
        unit="°"
        value={dome.foot_deg}
        min={FOOT_DEG[0]}
        max={FOOT_DEG[1]}
        step={1}
        digits={0}
        marks={[52]}
        hint={p("foot_hint")}
        onChange={(v) => onChange({ foot_deg: clamp(v, FOOT_DEG) })}
      />
      <SliderField
        label={p("hole")}
        unit="°"
        value={dome.hole_deg}
        min={HOLE_DEG[0]}
        max={Math.min(HOLE_DEG[1], dome.foot_deg - LEAST_SPAN_DEG)}
        step={1}
        digits={0}
        hint={p("hole_hint")}
        onChange={(v) => onChange({ hole_deg: clamp(v, HOLE_DEG) })}
      />
      {(["top_m", "base_m"] as const).map((key) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="m"
          value={dome[key]}
          min={THICK_M[0]}
          max={THICK_M[1]}
          step={0.05}
          digits={2}
          marks={[0.5]}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ [key]: clamp(v, THICK_M) })}
        />
      ))}
      <SliderField
        label={p("radius")}
        unit="m"
        value={dome.radius_m}
        min={RADIUS_M[0]}
        max={RADIUS_M[1]}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v, RADIUS_M) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={dome.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={50}
        digits={0}
        marks={[2000]}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density: clamp(v, DENSITY) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dome.play.${key}`, o);
  const load = (kpa: number) => p(kpa > 0 ? "is_pulled" : "is_pressed");
  return (
    <FigureTiles
      tiles={[
        {
          key: "change",
          label: p("change"),
          value: shown.change_deg,
          digits: 1,
          unit: "°",
          note: p(shown.change_deg === null ? "change_none" : "change_note"),
        },
        {
          key: "at_top",
          label: p("at_top"),
          value: Math.abs(shown.top_kpa),
          digits: 0,
          unit: "kPa",
          note: load(shown.top_kpa),
        },
        {
          key: "at_foot",
          label: p("at_foot"),
          value: Math.abs(shown.foot_kpa),
          digits: 0,
          unit: "kPa",
          note: load(shown.foot_kpa),
        },
        {
          key: "iron",
          label: p("iron"),
          value: shown.iron_kn,
          digits: 0,
          unit: "kN",
          note: p("iron_note", { t: formatNumber(shown.iron_t, 1, locale) }),
        },
        {
          key: "edge",
          label: p("edge"),
          value: shown.foot_kn,
          digits: 0,
          unit: "kN",
          note: p("edge_note"),
        },
        { key: "weight", label: p("weight"), value: shown.weight_t, digits: 0, unit: "t" },
      ]}
    />
  );
}

function DomePlay({ start }: { start: Dome }) {
  const { t } = useTranslation();
  const [dome, setDome] = useState<Dome>(start);
  const [rings, setRings] = useState<Rings>("stone");
  const shown = figures(dome);

  // A check case's "Set it up": its dome, with or without the iron.
  useCheckSetting("dome", (setting) => {
    setDome({
      radius_m: settingNumber(setting, "radius_m", dome.radius_m),
      foot_deg: settingNumber(setting, "foot_deg", dome.foot_deg),
      hole_deg: settingNumber(setting, "hole_deg", dome.hole_deg),
      top_m: settingNumber(setting, "top_m", dome.top_m),
      base_m: settingNumber(setting, "base_m", dome.base_m),
      density: settingNumber(setting, "density", dome.density),
    });
    setRings(setting.rings === "iron" ? "iron" : "stone");
    return true;
  });

  const p = (key: string) => t(`experiments.dome.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} rings={rings} onDome={setDome} onRings={setRings} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <DomeView dome={dome} shown={shown} iron={rings === "iron"} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SectionView dome={dome} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("section_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status dome={dome} shown={shown} rings={rings} />
          <Sliders dome={dome} onChange={(change) => setDome(changed(dome, change))} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
