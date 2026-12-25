import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { SpaceelevatorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spaceelevator";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY,
  figures,
  GEO_KM,
  LOAD_T,
  MARGIN,
  STRENGTH_GPA,
  TOP_KM,
  type Figures,
  type Rope,
} from "./simulate/spaceelevator";
import { SpaceelevatorComputed, SpaceelevatorModel, SpaceelevatorTrick } from "./spaceelevator-sections";
import { RopeView, StressChart } from "./spaceelevator-views";
import { amount, MATERIALS, thickness, written } from "./spaceelevator-words";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's cabin goes up the whole rope in this many seconds. */
const CLIMB_S = 14;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The rope into space (`experiments.spaceelevator`): a rope from the equator past the geostationary orbit, of a material as
 * strong and as light as the reader likes, thick enough at every height to carry itself, with a cabin on it, from the
 * browser port (`simulate/spaceelevator.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SpaceelevatorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spaceelevator as SpaceelevatorRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spaceelevator"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spaceelevator.at.rope")}</p>
          <p>{t("experiments.spaceelevator.at.you")}</p>
        </>
      }
      whatHappens={<SpaceelevatorModel />}
      computed={<SpaceelevatorComputed />}
      sweetSpot={<SpaceelevatorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpaceelevatorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cabin climbing the rope, for the overview. */
export function SpaceelevatorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spaceelevator as SpaceelevatorRequest | undefined;
  return start ? <ClimbingCabin start={start} paused={paused} /> : <PreviewPending />;
}

function ClimbingCabin({ start, paused = false }: { start: Rope } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % CLIMB_S));
  const rope = { ...start, place_km: (start.top_km * clock) / CLIMB_S };
  return <RopeView rope={rope} shown={figures(rope)} />;
}

function Status({ rope, shown }: { rope: Rope; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const kind = shown.earths >= 1 ? "earth" : shown.even_km === null ? "even" : "tapered";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.spaceelevator.play.status.${kind}`, {
        times: written(amount(shown.taper, ""), locale),
        load: formatSig(rope.load_t, locale, 3),
        rope: written(amount(shown.rope_kg / 1000, "t"), locale),
      })}
    </p>
  );
}

/** The four materials to choose from. */
function Choices({ onChange }: { onChange: (next: Partial<Rope>) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-2">
      {MATERIALS.map(({ key, strength_gpa, density }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange({ strength_gpa, density })}>
          {t(`experiments.spaceelevator.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

/** What the rope is made of and how hard it is loaded. */
function MaterialSliders({ rope, onChange }: { rope: Rope; onChange: (next: Partial<Rope>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spaceelevator.play.${key}`);
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="GPa"
        value={rope.strength_gpa}
        min={STRENGTH_GPA[0]}
        max={STRENGTH_GPA[1]}
        step={0.1}
        digits={1}
        log
        marks={[5, 43, 130]}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength_gpa: clamp(v, STRENGTH_GPA) })}
      />
      <SliderField
        label={p("density")}
        unit="kg/m³"
        value={rope.density}
        min={DENSITY[0]}
        max={DENSITY[1]}
        step={10}
        digits={0}
        marks={[1300, 7900]}
        hint={p("density_hint")}
        onChange={(v) => onChange({ density: clamp(v, DENSITY) })}
      />
      <SliderField
        label={p("margin")}
        unit=""
        value={rope.margin}
        min={MARGIN[0]}
        max={MARGIN[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("margin_hint")}
        onChange={(v) => onChange({ margin: clamp(v, MARGIN) })}
      />
    </>
  );
}

/** The load, the rope's end and the cabin's place on it. */
function PlaceSliders({ rope, onChange }: { rope: Rope; onChange: (next: Partial<Rope>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spaceelevator.play.${key}`);
  return (
    <>
      <SliderField
        label={p("place")}
        unit="km"
        value={rope.place_km}
        min={0}
        max={rope.top_km}
        step={100}
        digits={0}
        marks={[GEO_KM]}
        hint={p("place_hint")}
        onChange={(v) => onChange({ place_km: clamp(v, [0, rope.top_km]) })}
      />
      <SliderField
        label={p("top")}
        unit="km"
        value={rope.top_km}
        min={TOP_KM[0]}
        max={TOP_KM[1]}
        step={1000}
        digits={0}
        marks={[100_000]}
        hint={p("top_hint")}
        onChange={(v) => {
          const top_km = clamp(v, TOP_KM);
          onChange({ top_km, place_km: Math.min(rope.place_km, top_km) });
        }}
      />
      <SliderField
        label={p("load")}
        unit="t"
        value={rope.load_t}
        min={LOAD_T[0]}
        max={LOAD_T[1]}
        step={0.1}
        digits={1}
        log
        marks={[1]}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_t: clamp(v, LOAD_T) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.spaceelevator.play.${key}`, o);
  return (
    <FigureTiles
      tiles={[
        { key: "taper", label: p("taper"), ...amount(shown.taper, "") },
        { key: "foot", label: p("foot"), ...thickness(shown.foot_m) },
        { key: "middle", label: p("middle"), ...thickness(shown.middle_m) },
        { key: "rope", label: p("rope"), ...amount(shown.rope_kg / 1000, "t") },
        { key: "counter", label: p("counter"), ...amount(shown.counter_kg / 1000, "t") },
        {
          key: "even",
          label: p("even"),
          value: shown.even_gpa,
          digits: 1,
          unit: "GPa",
          note: p("even_note", { gpa: formatNumber(shown.work_gpa, 1, locale) }),
        },
        {
          key: "hangs",
          label: p("hangs"),
          value: shown.even_km,
          digits: 0,
          unit: "km",
          note: shown.even_km === null ? p("hangs_all") : undefined,
        },
      ]}
    />
  );
}

function SpaceelevatorPlay({ start }: { start: Rope }) {
  const { t } = useTranslation();
  const [rope, setRope] = useState<Rope>(start);
  const shown = figures(rope);
  const change = (next: Partial<Rope>) => setRope((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its rope, load and cabin.
  useCheckSetting("spaceelevator", (setting) => {
    setRope({
      strength_gpa: settingNumber(setting, "strength_gpa", rope.strength_gpa),
      density: settingNumber(setting, "density", rope.density),
      margin: settingNumber(setting, "margin", rope.margin),
      load_t: settingNumber(setting, "load_t", rope.load_t),
      top_km: settingNumber(setting, "top_km", rope.top_km),
      place_km: settingNumber(setting, "place_km", rope.place_km),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.spaceelevator.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RopeView rope={rope} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <StressChart rope={rope} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spaceelevator.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status rope={rope} shown={shown} />
          <MaterialSliders rope={rope} onChange={change} />
          <PlaceSliders rope={rope} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
