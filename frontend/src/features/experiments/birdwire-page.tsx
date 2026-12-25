import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BirdwireRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BirdwireComputed, BirdwireModel, BirdwireTrick } from "./birdwire-sections";
import { quantity, scaled } from "./birdwire-units";
import { SceneView, VoltageView } from "./birdwire-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/birdwire";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BATTERY_V,
  BIRD_KOHM,
  BREATH_A,
  CRAMP_A,
  FEET_CM,
  figures,
  LINE_KV,
  TOUCHES,
  WIRES,
  type Perch,
  type PerchFigures,
  type Touch,
  type Wire,
} from "./simulate/birdwire";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WIRE_NAMES: readonly Wire[] = ["thin", "middle", "thick"];
/** The preview: so many seconds on the wire alone, then as many touching the mast too. */
const PREVIEW_S = 6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Another conductor carries no more than it may. */
const withWire = (perch: Perch, wire: Wire): Perch => ({
  ...perch,
  wire,
  current_a: Math.min(perch.current_a, WIRES[wire][1]),
});

/** The perch a check case asks for, over the reader's. */
function perchFrom(perch: Perch, setting: CheckSetting): Perch {
  const n = (key: "current_a" | "feet_cm" | "line_kv" | "bird_kohm") => settingNumber(setting, key, perch[key]);
  return {
    wire: WIRE_NAMES.find((w) => w === setting.wire) ?? perch.wire,
    touch: TOUCHES.find((v) => v === setting.touch) ?? perch.touch,
    current_a: n("current_a"),
    feet_cm: n("feet_cm"),
    line_kv: n("line_kv"),
    bird_kohm: n("bird_kohm"),
  };
}

/** The page's words, a number and a quantity in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.birdwire.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    q: (value: number, unit: string) => quantity(value, unit, locale),
  };
}

/**
 * The bird on the wire (`experiments.birdwire`): both feet on one conductor, the voltage between them, and what happens
 * once the bird touches a second thing, from the browser port (`simulate/birdwire.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BirdwirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.birdwire as BirdwireRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="birdwire"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.birdwire.at.bird")}</p>
          <p>{t("experiments.birdwire.at.turn")}</p>
        </>
      }
      whatHappens={<BirdwireModel />}
      computed={<BirdwireComputed />}
      sweetSpot={<BirdwireTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BirdwirePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bird on its wire, then with its beak at the mast, and back, for the overview. */
export function BirdwirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.birdwire as BirdwireRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (2 * PREVIEW_S)));
  if (!start) return <PreviewPending />;
  const perch: Perch = { ...start, touch: clock < PREVIEW_S ? "wire" : "earth" };
  return <SceneView perch={perch} shown={figures(perch)} />;
}

/** What flows through the bird, in words, and how that compares with the eagle's marks. */
function useStatus(perch: Perch, shown: PerchFigures): string {
  const { p, n, q } = useWords();
  if (perch.touch === "wire") {
    return p("status.wire", {
      feet: q(shown.feet_v, "V"),
      amps: q(shown.feet_a, "A"),
      charge: q(shown.charge_a, "A"),
    });
  }
  const across = p("status.across", {
    volts: q(perch.touch === "earth" ? shown.earth_v : shown.other_v, "V"),
    amps: q(shown.bird_a, "A"),
  });
  const than = p(`status.${shown.level}`, {
    breath: `${n(1000 * BREATH_A, 1)}\u00a0mA`,
    cramp: `${n(1000 * CRAMP_A, 0)}\u00a0mA`,
  });
  return `${across} ${than}`;
}

/** What the bird touches, and which conductor it sits on. */
function BirdwireChoices({ perch, onChange }: { perch: Perch; onChange: (next: Perch) => void }) {
  const { p, n } = useWords();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("touch")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={perch.touch}
        onChange={(touch: Touch) => onChange({ ...perch, touch })}
        options={TOUCHES.map((touch) => ({ value: touch, label: p(`touch_${touch}`) }))}
      />
      <ToggleGroup
        label={p("wire")}
        labelPlacement="above"
        size="sm"
        value={perch.wire}
        onChange={(wire: Wire) => onChange(withWire(perch, wire))}
        options={WIRE_NAMES.map((wire) => ({
          value: wire,
          label: `${n(figures(withWire(perch, wire)).wire_mm, 0)}\u00a0mm`,
        }))}
      />
    </div>
  );
}

/** The current in the wire, the feet's distance, the line's voltage, the bird's resistance. */
function BirdwireSliders({ perch, onChange }: { perch: Perch; onChange: (change: Partial<Perch>) => void }) {
  const { p } = useWords();
  const most = WIRES[perch.wire][1];
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={perch.current_a}
        min={0}
        max={most}
        step={5}
        digits={0}
        hint={p("current_hint")}
        onChange={(v) => onChange({ current_a: clamp(v, [0, most]) })}
      />
      <SliderField
        label={p("feet")}
        unit="cm"
        value={perch.feet_cm}
        min={FEET_CM[0]}
        max={FEET_CM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ feet_cm: clamp(v, FEET_CM) })}
      />
      <SliderField
        label={p("line")}
        unit="kV"
        value={perch.line_kv}
        min={LINE_KV[0]}
        max={LINE_KV[1]}
        step={0.1}
        digits={1}
        log
        hint={p("line_hint")}
        onChange={(v) => onChange({ line_kv: clamp(v, LINE_KV) })}
      />
      <SliderField
        label={p("bird")}
        unit="kΩ"
        value={perch.bird_kohm}
        min={BIRD_KOHM[0]}
        max={BIRD_KOHM[1]}
        step={0.1}
        digits={1}
        log
        hint={p("bird_hint")}
        onChange={(v) => onChange({ bird_kohm: clamp(v, BIRD_KOHM) })}
      />
    </>
  );
}

function BirdwireTiles({ shown }: { shown: PerchFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "feet_v", label: p("feet_tile"), ...scaled(shown.feet_v, "V") },
        { key: "feet_a", label: p("amps_tile"), ...scaled(shown.feet_a, "A") },
        { key: "charge", label: p("charge_tile"), ...scaled(shown.charge_a, "A") },
        { key: "ohm", label: p("ohm_tile"), ...scaled(shown.between_ohm, "Ω") },
        {
          key: "battery",
          label: p("battery_tile", { volts: `${n(BATTERY_V, 1)}\u00a0V` }),
          value: shown.battery_m,
          digits: 1,
          unit: "m",
        },
      ]}
    />
  );
}

function BirdwirePlay({ start }: { start: Perch }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const [perch, setPerch] = useState<Perch>(start);
  const shown = useMemo(() => figures(perch), [perch]);
  const status = useStatus(perch, shown);

  // A check case's "Set it up": its conductor, current, feet, voltage, bird and contact.
  useCheckSetting("birdwire", (setting) => {
    setPerch(perchFrom(perch, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <BirdwireChoices perch={perch} onChange={setPerch} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView perch={perch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <VoltageView perch={perch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.birdwire.volts.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BirdwireSliders perch={perch} onChange={(change) => setPerch({ ...perch, ...change })} />
          <BirdwireTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
