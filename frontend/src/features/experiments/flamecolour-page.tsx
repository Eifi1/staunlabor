import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FlamecolourRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flamecolour";
import { ExhibitFrame } from "./exhibit-frame";
import { FlamecolourComputed, FlamecolourModel, FlamecolourTrick } from "./flamecolour-sections";
import { FlameView } from "./flamecolour-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COOLEST_K,
  HOTTEST_K,
  METALS,
  MOST_PANES,
  MOST_SODIUM,
  figures,
  type FlameFigures,
  type Look,
  type Metal,
} from "./simulate/flamecolour";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the two buttons put in: sodium's part of the brightness, and the panes. */
const PINCH = 0.99;
const GLASSES = 12;
/** The preview: so many seconds for each metal, then as long with salt in the last one. */
const PREVIEW_S = 1.3;
const PREVIEW_METALS: readonly Metal[] = ["strontium", "calcium", "barium", "copper", "copper_chloride"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Many panes leave a ten-thousandth of a per cent: decimals only where they say something. */
const throughDigits = (share: number) => (share < 0.01 ? 4 : 1);

/** The setup a check case asks for, over the reader's. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  return {
    metal: METALS.find((metal) => metal === setting.metal) ?? current.metal,
    sodium: settingNumber(setting, "sodium", current.sodium),
    panes: Math.round(settingNumber(setting, "panes", current.panes)),
    kelvin: settingNumber(setting, "kelvin", current.kelvin),
  };
}

/**
 * A pinch of salt turns the flame yellow (`experiments.flamecolour`): a metal's flame, the
 * salt that drowns it and the blue glass that takes the salt's yellow away, with the light
 * taken apart beside it, from the browser port (`simulate/flamecolour.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FlamecolourPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flamecolour as FlamecolourRequest | undefined;
  const [chosen, setLook] = useState<Look | null>(null);
  const look = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="flamecolour"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flamecolour.at.flame")}</p>
          <p>{t("experiments.flamecolour.at.salt")}</p>
          <p>{t("experiments.flamecolour.at.page")}</p>
        </>
      }
      whatHappens={<FlamecolourModel />}
      computed={<FlamecolourComputed />}
      sweetSpot={<FlamecolourTrick />}
    >
      {defaults.isPending || !look ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlamecolourPlay look={look} onLook={setLook} />
      )}
    </ExhibitFrame>
  );
}

/** One metal's flame after the other, and salt in the last, for the overview. */
export function FlamecolourPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flamecolour as FlamecolourRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const at = Math.floor(clock / PREVIEW_S) % (PREVIEW_METALS.length + 1);
  const salted = at === PREVIEW_METALS.length;
  const metal = PREVIEW_METALS[Math.min(at, PREVIEW_METALS.length - 1)];
  const look: Look = { ...start, metal, sodium: salted ? 0.999 : 0 };
  return <FlameView look={look} shown={figures(look)} />;
}

/** What the reader is told: whose light it is, then what the glass makes of it. */
function useStatus(look: Look, shown: FlameFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.flamecolour.play.status.${key}`, values);
  const percent = (share: number) => formatNumber(100 * share, 1, locale);
  const metal = t(`experiments.flamecolour.metals.${look.metal}`);
  const mixed = look.metal !== "sodium" && look.sodium > 0;
  const words = [
    look.metal === "sodium"
      ? s("sodium")
      : mixed
        ? s("mixed", { p: percent(shown.sodium), metal })
        : s("pure", { metal }),
  ];
  if (look.panes > 0) {
    words.push(
      mixed
        ? s("behind", { p: percent(shown.sodium_behind) })
        : s("through", { p: formatNumber(100 * shown.through, throughDigits(shown.through), locale) }),
    );
  }
  return words.join(" ");
}

/** The metals to choose from and what the flame then is, above the views: on a phone the
 *  answer stands right under the buttons it answers. It keeps its lines (three on a phone), or the view
 *  under it would jump at a tap. */
function MetalChoice({ look, onLook, shown }: { look: Look; onLook: (next: Look) => void; shown: FlameFigures }) {
  const { t } = useTranslation();
  const label = t("experiments.flamecolour.play.metal");
  const status = useStatus(look, shown);
  return (
    <>
      <div>
        <p className="mb-1 text-sm font-medium">{label}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
          {METALS.map((metal) => (
            <Button
              key={metal}
              variant={metal === look.metal ? "accent" : "secondary"}
              size="sm"
              aria-pressed={metal === look.metal}
              onClick={() => onLook({ ...look, metal })}
            >
              {t(`experiments.flamecolour.metals.${metal}`)}
            </Button>
          ))}
        </div>
      </div>
      <p className="min-h-15 text-sm font-medium text-primary sm:min-h-10" role="status">
        {status}
      </p>
    </>
  );
}

/** The salt, the panes, the flame's temperature and the figures, in the column beside the view. */
function FlamecolourControls({
  look,
  onLook,
  shown,
}: {
  look: Look;
  onLook: (next: Look) => void;
  shown: FlameFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flamecolour.play.${key}`);
  return (
    <>
      <SliderField
        label={p("sodium")}
        unit="%"
        value={100 * shown.sodium}
        min={0}
        max={100 * MOST_SODIUM}
        step={0.1}
        digits={1}
        marks={[50, 99]}
        hint={p("sodium_hint")}
        disabled={look.metal === "sodium"}
        onChange={(v) => onLook({ ...look, sodium: clamp(v / 100, 0, MOST_SODIUM) })}
      />
      <SliderField
        label={p("panes")}
        unit=""
        value={look.panes}
        min={0}
        max={MOST_PANES}
        step={1}
        digits={0}
        marks={[GLASSES]}
        hint={p("panes_hint")}
        onChange={(v) => onLook({ ...look, panes: Math.round(clamp(v, 0, MOST_PANES)) })}
      />
      <SliderField
        label={p("kelvin")}
        unit="K"
        value={look.kelvin}
        min={COOLEST_K}
        max={HOTTEST_K}
        step={10}
        digits={0}
        marks={[1800]}
        hint={p("kelvin_hint")}
        onChange={(v) => onLook({ ...look, kelvin: clamp(v, COOLEST_K, HOTTEST_K) })}
      />
      <Figures
        tiles={[
          { key: "sodium", label: p("tile_sodium"), value: 100 * shown.sodium, digits: 1, unit: "%" },
          { key: "behind", label: p("tile_behind"), value: 100 * shown.sodium_behind, digits: 1, unit: "%" },
          {
            key: "through",
            label: p("tile_through"),
            value: 100 * shown.through,
            digits: throughDigits(shown.through),
            unit: "%",
          },
          { key: "excited", label: p("tile_excited"), value: 1e6 * shown.excited, digits: 1, note: p("per_million") },
          {
            key: "atoms",
            label: p("tile_atoms"),
            value: shown.atoms,
            digits: (shown.atoms ?? 0) < 100 ? 2 : 0,
            note: p("atoms_note"),
          },
        ]}
      />
    </>
  );
}

function FlamecolourPlay({ look, onLook }: { look: Look; onLook: (next: Look) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.flamecolour.play.${key}`);
  const shown = figures(look);
  const salted = look.sodium > 0;
  const glazed = look.panes > 0;

  // A check case's "Set it up": its metal, its salt, its panes and its flame.
  useCheckSetting("flamecolour", (setting) => {
    onLook(lookFrom(look, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            variant={salted ? "accent" : "secondary"}
            aria-pressed={salted}
            disabled={look.metal === "sodium"}
            onClick={() => onLook({ ...look, sodium: salted ? 0 : PINCH })}
          >
            {p("salt")}
          </Button>
          <Button
            size="sm"
            variant={glazed ? "accent" : "secondary"}
            aria-pressed={glazed}
            onClick={() => onLook({ ...look, panes: glazed ? 0 : GLASSES })}
          >
            {p("glass")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <MetalChoice look={look} onLook={onLook} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FlameView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlamecolourControls look={look} onLook={onLook} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
