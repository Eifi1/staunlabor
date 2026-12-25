import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CrownRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/crown";
import { CrownComputed, CrownModel, CrownTrick } from "./crown-sections";
import { BalanceView, LevelView } from "./crown-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_CM3,
  figures,
  GOLD,
  MASS_G,
  OPENING_CM,
  SEEN_MM,
  type Crown,
  type CrownFigures,
  type Metal,
} from "./simulate/crown";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const CHOICES: Metal[] = ["silver", "copper", "both", "tungsten"];
/** How long the tank takes up or down, seconds. */
const LIFT_S = 1.4;
/** The preview: up after a second, down again after 5.5, over at 8. */
const PREVIEW = { up: 1, down: 5.5, loop: 8 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** How far up the tank is at `clock` seconds of the preview. */
function previewRaise(clock: number): number {
  const at = clock % PREVIEW.loop;
  return clamp(at < PREVIEW.down ? (at - PREVIEW.up) / LIFT_S : 1 - (at - PREVIEW.down) / LIFT_S, [0, 1]);
}

/** The crown a check case asks for, over the visitor's. */
function crownFrom(current: Crown, setting: CheckSetting): Crown {
  const n = (key: "mass_g" | "share" | "air_cm3" | "opening_cm") => settingNumber(setting, key, current[key]);
  return {
    mass_g: n("mass_g"),
    metal: CHOICES.find((metal) => metal === setting.metal) ?? current.metal,
    share: n("share"),
    air_cm3: n("air_cm3"),
    opening_cm: n("opening_cm"),
  };
}

/**
 * Is the crown gold? (`experiments.crown`): a crown and as much pure gold on a balance, in air and under water, and the
 * story's way with the water's edge, from the browser port (`simulate/crown.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CrownPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crown as CrownRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="crown"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.crown.at.story")}</p>
          <p>{t("experiments.crown.at.you")}</p>
        </>
      }
      whatHappens={<CrownModel />}
      computed={<CrownComputed />}
      sweetSpot={<CrownTrick crown={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CrownPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tank coming up and going down again, for the overview. */
export function CrownPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.crown as CrownRequest | undefined;
  return start ? <CrownPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds: what the balance shows, against what the crown is made of. */
function statusKind(crown: Crown, raise: number, wet: CrownFigures): string {
  if (raise === 0) return "dry";
  if (raise < 1) return "moving";
  const pure = crown.share === 0;
  if (pure && crown.air_cm3 === 0) return "same";
  if (wet.end_mm < SEEN_MM) return pure ? "hidden_air" : "hidden";
  return pure ? "rises_air" : "rises";
}

function Status({ crown, raise, wet }: { crown: Crown; raise: number; wet: CrownFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.crown.play.status.${statusKind(crown, raise, wet)}`, {
        mass: n(crown.mass_g, 0),
        g: n(wet.lighter_g, 1),
        mm: n(wet.end_mm, 0),
      })}
    </p>
  );
}

function Sliders({ crown, onChange }: { crown: Crown; onChange: (next: Partial<Crown>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crown.play.${key}`);
  return (
    <>
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * crown.share}
        min={0}
        max={100}
        step={1}
        digits={1}
        marks={[30]}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("air")}
        unit="cm³"
        value={crown.air_cm3}
        min={AIR_CM3[0]}
        max={AIR_CM3[1]}
        step={0.5}
        digits={1}
        marks={[5]}
        hint={p("air_hint")}
        onChange={(v) => onChange({ air_cm3: clamp(v, AIR_CM3) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={crown.mass_g}
        min={MASS_G[0]}
        max={MASS_G[1]}
        step={10}
        digits={0}
        marks={[1000]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_g: clamp(v, MASS_G) })}
      />
      <SliderField
        label={p("opening")}
        unit="cm"
        value={crown.opening_cm}
        min={OPENING_CM[0]}
        max={OPENING_CM[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("opening_hint")}
        onChange={(v) => onChange({ opening_cm: clamp(v, OPENING_CM) })}
      />
    </>
  );
}

/** What balance and water's edge show once both are under water. */
function Tiles({ wet }: { wet: CrownFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.crown.play.${key}`, o);
  const most = wet.as_silver > 1;
  const percent = (share: number | null) => (share === null ? null : 100 * share);
  const never = (share: number | null) => (share === null ? p("never") : p("without_air"));
  return (
    <Figures
      tiles={[
        { key: "lighter", label: p("lighter"), value: wet.lighter_g, digits: 2, unit: "g" },
        { key: "end", label: p("end"), value: wet.end_mm, digits: 1, unit: "mm" },
        { key: "level", label: p("level"), value: wet.level_mm, digits: 2, unit: "mm" },
        {
          key: "density",
          label: p("density"),
          value: wet.density,
          digits: 2,
          unit: "g/cm³",
          note: p("density_note", { gold: formatNumber(GOLD, 1, locale) }),
        },
        {
          key: "silver",
          label: p("silver"),
          value: most ? null : 100 * wet.as_silver,
          digits: 1,
          unit: "%",
          note: most ? p("silver_more") : p("silver_note"),
        },
        {
          key: "least_balance",
          label: p("least_balance"),
          value: percent(wet.least_balance),
          digits: 1,
          unit: "%",
          note: never(wet.least_balance),
        },
        {
          key: "least_level",
          label: p("least_level"),
          value: percent(wet.least_level),
          digits: 0,
          unit: "%",
          note: never(wet.least_level),
        },
      ]}
    />
  );
}

function CrownPlay({ start, preview = false, paused = false }: { start: Crown } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [crown, setCrown] = useState<Crown>(start);
  /** Whether the tank is to be up, and how far up it is. */
  const [up, setUp] = useState(false);
  const [raise, setRaise] = useState(0);
  const target = up ? 1 : 0;

  useFrameLoop(preview ? running : raise !== target, (dt) => {
    if (preview) setClock((was) => was + dt);
    else setRaise((was) => (up ? Math.min(1, was + dt / LIFT_S) : Math.max(0, was - dt / LIFT_S)));
  });

  /** The tank up or down; for a reader who asked for reduced motion at once. */
  const lift = (next: boolean) => {
    setUp(next);
    if (!startsRunning()) setRaise(next ? 1 : 0);
  };

  // A check case's "Set it up": its crown, under water.
  useCheckSetting("crown", (setting) => {
    if (preview) return false;
    const wet = settingNumber(setting, "dipped", 1) > 0;
    setCrown(crownFrom(crown, setting));
    setUp(wet);
    setRaise(wet ? 1 : 0);
    return true;
  });

  if (preview) return <BalanceView crown={crown} raise={previewRaise(clock)} />;

  const p = (key: string) => t(`experiments.crown.${key}`);
  const wet = figures(crown, 1);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <Button size="sm" onClick={() => lift(!up)}>
          {p(up ? "play.out" : "play.in")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.metal")}
            labelPlacement="above"
            size="sm"
            value={crown.metal}
            onChange={(metal: Metal) => setCrown({ ...crown, metal })}
            options={CHOICES.map((metal) => ({ value: metal, label: p(`metals.${metal}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BalanceView crown={crown} raise={raise} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LevelView shown={wet} />
            <figcaption className="text-center text-caption text-muted">{p("level.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status crown={crown} raise={raise} wet={wet} />
          <Sliders crown={crown} onChange={(next) => setCrown({ ...crown, ...next })} />
          <Tiles wet={wet} />
        </div>
      </div>
    </WidgetCard>
  );
}
