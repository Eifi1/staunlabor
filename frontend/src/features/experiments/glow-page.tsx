import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glow";
import { ExhibitFrame } from "./exhibit-frame";
import { GlowComputed, GlowModel, GlowTrick } from "./glow-sections";
import { CurveView, SceneView } from "./glow-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { BODIES, figures, type Glow, type GlowFigures } from "./simulate/glow";
import { ZERO_C } from "./simulate/thermal";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The slider's ends, K, and where heating up begins, still dark. */
const HEAT = { lowest: 300, highest: 12_000, cold: 700 } as const;
/** Heating up multiplies the temperature by e in so many seconds: from dark to the top in fourteen. */
const TIMES_E_S = 5;
/** The preview heats up from here, K, holds the top so long and begins again, s. */
const PREVIEW = { from: 1500, holds: 2 } as const;

type Body = keyof typeof BODIES;
const BODY_NAMES = Object.keys(BODIES) as Body[];
const LAWS = ["planck", "old"] as const;

const heated = (tK: number, seconds: number) => Math.min(HEAT.highest, tK * Math.exp(seconds / TIMES_E_S));

/** The body a check case asks for, over the reader's. */
function glowFrom(current: Glow, setting: CheckSetting): Glow {
  return {
    temperature_k: settingNumber(setting, "temperature_k", current.temperature_k),
    law: LAWS.find((law) => law === setting.law) ?? current.law,
  };
}

/**
 * First red, then white, never green (`experiments.glow`): a body that shines because it
 * is hot, its light behind a prism and the whole of it over the wavelength, by Planck's
 * law or by the account before the quanta. From the browser port (`simulate/glow.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GlowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.glow as Glow | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="glow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glow.at.body")}</p>
          <p>{t("experiments.glow.at.play")}</p>
          <p>{t("experiments.glow.at.smith")}</p>
        </>
      }
      whatHappens={<GlowModel />}
      computed={<GlowComputed />}
      sweetSpot={<GlowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The body heating up from red to bluish white, again and again, for the overview. */
export function GlowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const round = TIMES_E_S * Math.log(HEAT.highest / PREVIEW.from) + PREVIEW.holds;
  const glow: Glow = { temperature_k: heated(PREVIEW.from, clock % round), law: "planck" };
  return <SceneView glow={glow} shown={figures(glow)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: which of red, green and blue leads and how far, and what that adds up to. */
function statusOf(s: Say, shown: GlowFigures, locale: string): string {
  const times = (n: number) => formatSig(n, locale, 2);
  switch (shown.stage) {
    case "old":
      return s("old", { n: times(shown.of_the_sun) });
    case "cold":
      return s("cold", { peak: formatNumber((shown.peak_nm ?? 0) / 1000, 1, locale) });
    case "red":
    case "warm":
      return s(shown.stage, { n: times(1 / shown.blue) });
    case "blue":
      return s("blue", { n: times(1 / shown.red) });
    case "white": {
      const share = formatNumber(Math.min(shown.red, shown.green, shown.blue) * 100, 0, locale);
      return s(shown.green === 1 ? "green" : "white", { share });
    }
  }
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A figure that may be next to nothing: two digits or so, before a power of ten where there
 *  would be only noughts. */
function small(value: number | null, unit: string): Pick<Tile, "value" | "digits" | "unit"> {
  if (value === null) return { value: null, digits: 0 };
  if (value >= 0.01) return { value, digits: value < 1 ? 2 : value < 10 ? 1 : 0, unit };
  const exponent = Math.floor(Math.log10(value));
  const raised = [...String(-exponent)].map((d) => SUPERSCRIPTS[Number(d)]).join("");
  return { value: value / 10 ** exponent, digits: 1, unit: `·10⁻${raised} ${unit}` };
}

/** All the light of a square metre, in the unit that suits it. */
function power(watts: number | null): Pick<Tile, "value" | "digits" | "unit"> {
  if (watts === null) return { value: null, digits: 0 };
  const [value, unit] = watts < 1e6 ? [watts / 1e3, "kW/m²"] : [watts / 1e6, "MW/m²"];
  return { value, digits: value < 10 ? 2 : value < 100 ? 1 : 0, unit };
}

/** Where the light is strongest: nanometres where one sees it, micrometres beyond. */
function wave(nm: number | null): Pick<Tile, "value" | "digits" | "unit"> {
  if (nm === null) return { value: null, digits: 0 };
  return nm < 1000 ? { value: nm, digits: 0, unit: "nm" } : { value: nm / 1000, digits: 2, unit: "µm" };
}

/** The page's figures; the old account has no hill and no end, and the tiles say so. */
function GlowReadings({ glow, shown }: { glow: Glow; shown: GlowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.glow.play.${key}`, o);
  const old = glow.law === "old";
  return (
    <Figures
      tiles={[
        { key: "peak", label: p("peak"), ...wave(shown.peak_nm), note: old ? p("peak_old") : undefined },
        {
          key: "visible",
          label: p("visible"),
          ...small(shown.visible_share === null ? null : shown.visible_share * 100, "%"),
        },
        {
          key: "power",
          label: p("power"),
          ...power(shown.exitance_w_m2),
          note: old ? p("power_old") : undefined,
        },
        { key: "lumens", label: p("lumens"), ...small(shown.efficacy_lm_w, "lm/W") },
        {
          key: "portion",
          label: p("portion"),
          value: shown.blue_portion,
          digits: 1,
          unit: "kT",
          note: p("portion_red", { red: formatNumber(shown.red_portion, 1, locale) }),
        },
      ]}
    />
  );
}

/** Which body and which account, over the views. */
function GlowChoices({ glow, onGlow }: { glow: Glow; onGlow: (next: Glow) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glow.play.${key}`);
  const body = BODY_NAMES.find((name) => BODIES[name] === glow.temperature_k) ?? "";
  return (
    <>
      <ToggleGroup<Body | "">
        label={p("body")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={body}
        onChange={(name) => name && onGlow({ ...glow, temperature_k: BODIES[name] })}
        options={BODY_NAMES.map((name) => ({ value: name, label: p(`bodies.${name}`) }))}
      />
      <ToggleGroup<Glow["law"]>
        label={p("law")}
        labelPlacement="above"
        size="sm"
        value={glow.law}
        onChange={(law) => onGlow({ ...glow, law })}
        options={LAWS.map((law) => ({ value: law, label: p(`laws.${law}`) }))}
      />
    </>
  );
}

function GlowPlay({ start }: { start: Glow }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [glow, setGlow] = useState(start);
  const shown = figures(glow);
  const atTop = glow.temperature_k >= HEAT.highest;
  const heating = running && !atTop;

  useFrameLoop(heating, (dt) => setGlow((g) => ({ ...g, temperature_k: heated(g.temperature_k, dt) })));

  // The reader's own temperature stops the heating; another account does not.
  const set = (next: Glow) => {
    if (next.temperature_k !== glow.temperature_k) setRunning(false);
    setGlow(next);
  };
  const heatUp = () => {
    setGlow({ ...glow, temperature_k: HEAT.cold });
    setRunning(true);
  };

  // A check case's "Set it up": its temperature and its account.
  useCheckSetting("glow", (setting) => {
    setRunning(false);
    setGlow(glowFrom(glow, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.glow.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={heating}
            onRunningChange={(on) => (on && atTop ? heatUp() : setRunning(on))}
            started={glow.temperature_k !== start.temperature_k}
          />
          <Button size="sm" onClick={heatUp}>
            {p("heat")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <GlowChoices glow={glow} onGlow={set} />
          <StatusLine className="min-h-10 text-sm font-medium text-primary">
            {statusOf((key, o) => p(`status.${key}`, o), shown, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView glow={glow} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveView glow={glow} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.glow.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("temperature")}
            unit="K"
            value={glow.temperature_k}
            min={HEAT.lowest}
            max={HEAT.highest}
            step={1}
            digits={0}
            log
            marks={BODY_NAMES.map((name) => BODIES[name])}
            hint={p("temperature_hint", { c: formatNumber(ZERO_C, 0, locale) })}
            onChange={(v) => set({ ...glow, temperature_k: Math.min(HEAT.highest, Math.max(HEAT.lowest, v)) })}
          />
          <GlowReadings glow={glow} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
