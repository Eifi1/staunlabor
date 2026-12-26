import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { LumensRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lumens";
import { ExhibitFrame } from "./exhibit-frame";
import { LumensComputed, LumensModel, LumensTrick } from "./lumens-sections";
import { LampView, SpectrumChart, useLumensWords } from "./lumens-views";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, LIGHT_SHARE, LINE_NM, WIRE_K, type Kind, type Lamp, type LampFigures } from "./simulate/lumens";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const KINDS: readonly Kind[] = ["wire", "led", "line"];
/** The buttons' lamps: a household bulb, a halogen one from the shop, a diode, and the eye's best green. */
const BULB_K = 2700;
const HALOGEN_K = 2920;
const DIODE_SHARE = 0.4;
const BEST_NM = 555;
/** From here on a single colour counts as the best there is. */
const FULL = 0.9995;
/** The preview's wire warms up and cools down between these, K, once in this time, s. */
const PREVIEW_K = [1800, 3600] as const;
const PREVIEW_S = 10;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The lamp a check case asks for, over the reader's. */
function lampFrom(current: Lamp, setting: CheckSetting): Lamp {
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    temperature_k: settingNumber(setting, "temperature_k", current.temperature_k),
    light_share: settingNumber(setting, "light_share", current.light_share),
    wavelength_nm: settingNumber(setting, "wavelength_nm", current.wavelength_nm),
  };
}

/**
 * Bright on little power (`experiments.lumens`): a glowing wire, a light-emitting diode and one single colour, where a watt goes in
 * each and how many lumens the eye gets; from the browser port (`simulate/lumens.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults. Nothing moves by itself but the overview's preview.
 */
export function LumensPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lumens as LumensRequest | undefined) ?? null;
  const [chosen, setLamp] = useState<Lamp | null>(null);
  const lamp = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="lumens"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lumens.at.lamps")}</p>
          <p>{t("experiments.lumens.at.page")}</p>
        </>
      }
      whatHappens={<LumensModel />}
      computed={<LumensComputed />}
      sweetSpot={<LumensTrick lamp={lamp} />}
    >
      {defaults.isPending || !lamp ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LumensPlay lamp={lamp} onLamp={setLamp} />
      )}
    </ExhibitFrame>
  );
}

/** A bulb whose wire grows hotter and cooler, for the overview; still, it is the page's bulb. */
export function LumensPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lumens as LumensRequest | undefined;
  const [turn, setTurn] = useState(0);
  useFrameLoop(!paused, (dt) => setTurn((at) => (at + dt / PREVIEW_S) % 1));
  if (!start) return <PreviewPending />;
  // Half the span is 900 K about the bulb's 2700, so the turn begins and ends there.
  const half = (PREVIEW_K[1] - PREVIEW_K[0]) / 2;
  const lamp: Lamp = { ...start, temperature_k: PREVIEW_K[0] + half * (1 + Math.sin(2 * Math.PI * turn)) };
  return <LampView lamp={lamp} f={figures(lamp)} />;
}

/** What the reader is told: where 100 W go, and what 800 lumens take. */
function useStatus(lamp: Lamp, f: LampFigures): string {
  const { say, locale } = useLumensWords();
  const one = (value: number) => formatNumber(value, 1, locale);
  const watts = one(f.watts);
  if (lamp.kind === "wire") {
    const seen = one(100 * f.visible);
    const unseen = one(100 * (f.infrared + f.ultraviolet));
    return say(f.melts ? "play.status.wire_melts" : "play.status.wire", { seen, unseen, watts });
  }
  if (lamp.kind === "led") {
    return say("play.status.led", { light: one(100 * lamp.light_share), kept: one(100 * f.kept), watts });
  }
  const nm = formatNumber(lamp.wavelength_nm, 0, locale);
  if (f.of_most >= FULL) return say("play.status.line_best", { nm, watts: formatNumber(f.watts, 2, locale) });
  return say("play.status.line", { nm, share: one(100 * f.of_most), watts });
}

interface ControlsProps {
  lamp: Lamp;
  onLamp: (next: Partial<Lamp>) => void;
  f: LampFigures;
}

/** The one slider that belongs to the kind of lamp. */
function LampSlider({ lamp, onLamp }: Omit<ControlsProps, "f">) {
  const { say } = useLumensWords();
  const p = (key: string) => say(`play.${key}`);
  if (lamp.kind === "wire") {
    return (
      <SliderField
        label={p("temperature")}
        unit="K"
        value={lamp.temperature_k}
        min={WIRE_K[0]}
        max={WIRE_K[1]}
        step={10}
        digits={0}
        marks={[BULB_K, HALOGEN_K]}
        hint={p("temperature_hint")}
        onChange={(v) => onLamp({ temperature_k: clamp(v, WIRE_K) })}
      />
    );
  }
  if (lamp.kind === "led") {
    return (
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * lamp.light_share}
        min={100 * LIGHT_SHARE[0]}
        max={100 * LIGHT_SHARE[1]}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onLamp({ light_share: clamp(v / 100, LIGHT_SHARE) })}
      />
    );
  }
  return (
    <SliderField
      label={p("wavelength")}
      unit="nm"
      value={lamp.wavelength_nm}
      min={LINE_NM[0]}
      max={LINE_NM[1]}
      step={1}
      digits={0}
      marks={[BEST_NM]}
      hint={p("wavelength_hint")}
      onChange={(v) => onLamp({ wavelength_nm: clamp(v, LINE_NM) })}
    />
  );
}

/** The kind of lamp, its slider, what follows and the figures. */
function LampControls({ lamp, onLamp, f }: ControlsProps) {
  const { say } = useLumensWords();
  const status = useStatus(lamp, f);
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        value={lamp.kind}
        onChange={(kind: Kind) => onLamp({ kind })}
        options={KINDS.map((value) => ({ value, label: p(value) }))}
      />
      <LampSlider lamp={lamp} onLamp={onLamp} />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "lm_w", label: p("lm_w_tile"), value: f.lm_w, digits: 1, unit: "lm/W" },
          { key: "of_most", label: p("of_most_tile"), value: 100 * f.of_most, digits: 1, unit: "%" },
          { key: "sent", label: p("sent_tile"), value: f.lm_sent_w, digits: 1, unit: "lm/W" },
          { key: "watts", label: p("watts_tile"), value: f.watts, digits: f.watts < 10 ? 2 : 0, unit: "W" },
          ...(f.peak_nm === null
            ? []
            : [{ key: "peak", label: p("peak_tile"), value: f.peak_nm, digits: 0, unit: "nm" }]),
        ]}
      />
    </>
  );
}

function LumensPlay({ lamp, onLamp }: { lamp: Lamp; onLamp: (next: Lamp) => void }) {
  const { say } = useLumensWords();
  const f = useMemo(() => figures(lamp), [lamp]);
  const p = (key: string) => say(`play.${key}`);
  const set = (next: Partial<Lamp>) => onLamp({ ...lamp, ...next });

  // A check case's "Set it up": its lamp.
  useCheckSetting("lumens", (setting) => {
    onLamp(lampFrom(lamp, setting));
    return true;
  });

  const lamps: { key: string; lamp: Partial<Lamp> }[] = [
    { key: "bulb", lamp: { kind: "wire", temperature_k: BULB_K } },
    { key: "halogen", lamp: { kind: "wire", temperature_k: HALOGEN_K } },
    { key: "diode", lamp: { kind: "led", light_share: DIODE_SHARE } },
    { key: "best", lamp: { kind: "line", wavelength_nm: BEST_NM } },
  ];
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {lamps.map(({ key, lamp: next }) => (
            <Button key={key} variant="secondary" size="sm" onClick={() => set(next)}>
              {p(key)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <LampView lamp={lamp} f={f} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SpectrumChart lamp={lamp} />
            <figcaption className="text-center text-caption text-muted">{say("spectrum.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LampControls lamp={lamp} onLamp={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
