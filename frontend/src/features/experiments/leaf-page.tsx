import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LeafRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/leaf";
import { ExhibitFrame } from "./exhibit-frame";
import { LeafComputed, LeafModel, LeafTrick } from "./leaf-sections";
import { CurveChart, LeafView } from "./leaf-views";
import { IconAction } from "./play-controls";
import { PreviewPending } from "./preview-mode";
import { DAY_H, figures, MOST_LIGHT, UMOL_PER_LUX, type Kind, type LeafFigures, type Setup } from "./simulate/leaf";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The dimmest light on the slider, µmol/(m²·s): some 30 lux of daylight. */
const DIMMEST = 0.5;
/** The places one can choose, by what a lux meter shows there (Wikipedia, "Lux"). */
const PLACES = [
  { key: "lamp", lux: 50 },
  { key: "office", lux: 500 },
  { key: "overcast", lux: 1000 },
  { key: "daylight", lux: 10_000 },
  { key: "sunlight", lux: 100_000 },
] as const;
/** A day's sum smaller than this, g/m², is even: it shows as naught. */
const EVEN_G = 0.05;
/** Under this share of its worth in weak light a photon is said to be mostly wasted. */
const WASTED = 0.5;
/** What the overview's small picture shows: the sun's leaf on a bright day. */
const PREVIEW: Setup = { kind: "sun", light_umol: 300, hours: 14 };

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const setupOf = ({ kind, light_umol, hours }: LeafRequest): Setup => ({ kind, light_umol, hours });

/** The leaf and the light a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    kind: setting.kind === "sun" || setting.kind === "shade" ? setting.kind : current.kind,
    light_umol: settingNumber(setting, "light_umol", current.light_umol),
    hours: settingNumber(setting, "hours", current.hours),
  };
}

/**
 * How much light a leaf needs (`experiments.leaf`): a leaf of the sun or of the shade in a light
 * one chooses, a day's making against a day's burning, from the browser port (`simulate/leaf.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing
 * moves by itself, so there is nothing to run or to stop.
 */
export function LeafPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.leaf as LeafRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="leaf"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.leaf.at.leaf")}</p>
          <p>{t("experiments.leaf.at.play")}</p>
        </>
      }
      whatHappens={<LeafModel />}
      computed={<LeafComputed />}
      sweetSpot={<LeafTrick />}
    >
      {defaults.isPending || !sent ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LeafPlay start={setupOf(sent)} />
      )}
    </ExhibitFrame>
  );
}

/** The sun's leaf on a bright day, for the overview. */
export function LeafPreview() {
  const defaults = useExperimentsDefaults();
  if (!defaults.data) return <PreviewPending />;
  return <LeafView setup={PREVIEW} shown={figures(PREVIEW)} />;
}

/** What the reader is told: whether the leaf lives, and why. */
function statusOf(s: Say, setup: Setup, shown: LeafFigures, locale: string): string {
  const g = (v: number) => formatNumber(Math.abs(v), 1, locale);
  const left = g(shown.left_g);
  if (setup.light_umol === 0 || setup.hours === 0) return s("dark", { g: left });
  if (Math.abs(shown.left_g) < EVEN_G) return s("even");
  if (shown.left_g > 0) {
    const grows = s("grows", { g: left });
    if (shown.worth === null || shown.worth >= WASTED) return grows;
    return `${grows} ${s("wasted", { worth: formatNumber(100 * shown.worth, 0, locale) })}`;
  }
  const starves = s(shown.net > 0 ? "night" : "day", { g: left });
  return shown.other_g >= EVEN_G ? `${starves} ${s("shade_would", { g: g(shown.other_g) })}` : starves;
}

/** Where the leaf grew, and a place whose light it gets. */
function LeafChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.leaf.play.${key}`);
  const place = PLACES.find(({ lux }) => Math.abs(setup.light_umol / UMOL_PER_LUX / lux - 1) < 1e-9);
  return (
    <>
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.kind}
        onChange={(v: string) => onSetup({ ...setup, kind: v as Kind })}
        options={(["sun", "shade"] as const).map((kind) => ({
          value: kind,
          label: t(`experiments.leaf.kinds.${kind}`),
        }))}
      />
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={place?.key ?? ""}
        onChange={(v: string) => {
          const chosen = PLACES.find(({ key }) => key === v);
          if (chosen) onSetup({ ...setup, light_umol: chosen.lux * UMOL_PER_LUX });
        }}
        options={PLACES.map(({ key }) => ({ value: key, label: p(`places.${key}`) }))}
      />
    </>
  );
}

/** The light and its hours. */
function LeafSliders({ setup, onSetup, shown }: { setup: Setup; onSetup: (next: Setup) => void; shown: LeafFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.leaf.play.${key}`);
  return (
    <>
      <SliderField
        label={p("light")}
        unit="µmol/(m²·s)"
        value={setup.light_umol}
        min={DIMMEST}
        max={MOST_LIGHT}
        step={0.1}
        digits={1}
        log
        marks={shown.need_umol === null ? [] : [shown.need_umol]}
        readoutClassName="w-40"
        hint={p("light_hint")}
        onChange={(v) => onSetup({ ...setup, light_umol: clamp(v, 0, MOST_LIGHT) })}
      />
      <SliderField
        label={p("hours")}
        unit="h"
        value={setup.hours}
        min={0}
        max={DAY_H}
        step={0.5}
        digits={1}
        hint={p("hours_hint")}
        onChange={(v) => onSetup({ ...setup, hours: clamp(v, 0, DAY_H) })}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function LeafReadout({ setup, shown }: { setup: Setup; shown: LeafFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.leaf.play.${key}`, o);
  const worth = shown.worth === null ? null : 100 * shown.worth;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "left", label: p("left_tile"), value: shown.left_g, digits: 1, unit: "g/m²" },
          { key: "need", label: p("need_tile"), value: shown.need_umol, digits: 0, unit: "µmol/(m²·s)" },
          { key: "net", label: p("net_tile"), value: shown.net, digits: 1, unit: "µmol/(m²·s)" },
          { key: "worth", label: p("worth_tile"), value: worth, digits: 0, unit: "%" },
          { key: "other", label: p("other_tile"), value: shown.other_g, digits: 1, unit: "g/m²" },
          { key: "level", label: p("level_tile"), value: shown.level_umol, digits: 0, unit: "µmol/(m²·s)" },
          { key: "lux", label: p("lux_tile"), value: shown.lux, digits: 0, unit: "lx" },
          { key: "photons", label: p("photons_tile"), value: shown.photons_mol, digits: 2, unit: "mol/m²" },
        ]}
      />
    </>
  );
}

function LeafPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const shown = figures(setup);
  const need = shown.need_umol;

  // A check case's "Set it up": its leaf, its light and its hours.
  useCheckSetting("leaf", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.leaf.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={need === null}
            onClick={() => need !== null && setSetup({ ...setup, light_umol: need })}
          >
            {p("to_need")}
          </Button>
          <IconAction icon={RotateCcw} label={p("to_start")} variant="secondary" onClick={() => setSetup(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <LeafChoices setup={setup} onSetup={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LeafView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurveChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.leaf.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LeafSliders setup={setup} onSetup={setSetup} shown={shown} />
          <LeafReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
