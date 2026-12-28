import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { XrayvisionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/xrayvision";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction } from "./play-controls";
import { PreviewPending } from "./preview-mode";
import {
  ENERGIES_KEV,
  figures,
  LIMBS_CM,
  MOST_SEED,
  RAYS,
  type Setup,
  type XrayvisionFigures,
} from "./simulate/xrayvision";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { XrayvisionComputed, XrayvisionModel, XrayvisionTrick } from "./xrayvision-sections";
import { AtomsView, FilmView, percent } from "./xrayvision-views";

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.xrayvision.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
    share: (value: number) => percent(value, locale),
  };
}

/**
 * Why bones show in an X-ray (`experiments.xrayvision`): a film of counted rays behind flesh, a bone and the same bone without calcium,
 * from the browser port (`simulate/xrayvision.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function XrayvisionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.xrayvision as XrayvisionRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="xrayvision"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.xrayvision.at.film")}</p>
          <p>{t("experiments.xrayvision.at.bones")}</p>
          <p>{t("experiments.xrayvision.at.you")}</p>
        </>
      }
      whatHappens={<XrayvisionModel />}
      computed={<XrayvisionComputed />}
      sweetSpot={<XrayvisionTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <XrayvisionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The film at the page's start, for the overview: nothing moves on it. */
export function XrayvisionPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.xrayvision as XrayvisionRequest | undefined;
  return start ? <PreviewFilm start={start} /> : <PreviewPending />;
}

function PreviewFilm({ start }: { start: Setup }) {
  const shown = useMemo(() => figures(start), [start]);
  return <FilmView setup={start} shown={shown} />;
}

/** What is missing behind the two bones, and whether a single pixel can show it. */
function useStatus(shown: XrayvisionFigures): string {
  const { p, n, share } = useWords();
  if (shown.beside < 1) return p("status.empty");
  const so = p("status.missing", { bone: share(shown.missing), swapped: share(shown.missing_swapped) });
  // Under 0.95 it reads as less than once, so the words and the figure agree.
  if (shown.clarity < 0.95) return `${so} ${p("status.grainy")}`;
  return `${so} ${p("status.clear", { times: n(shown.clarity, 1) })}`;
}

/** The rays' energy, the limb and the number of rays. */
function XrayvisionSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("energy")}
        unit="keV"
        value={setup.energy_kev}
        min={ENERGIES_KEV[0]}
        max={ENERGIES_KEV[1]}
        step={1}
        digits={0}
        marks={[30, 60, 100]}
        hint={p("energy_hint")}
        onChange={(v) => onChange({ energy_kev: clamp(v, ENERGIES_KEV) })}
      />
      <SliderField
        label={p("limb")}
        unit="cm"
        value={setup.limb_cm}
        min={LIMBS_CM[0]}
        max={LIMBS_CM[1]}
        step={1}
        digits={0}
        marks={[5, 20]}
        hint={p("limb_hint")}
        onChange={(v) => onChange({ limb_cm: clamp(v, LIMBS_CM) })}
      />
      <SliderField
        label={p("rays")}
        unit=""
        value={setup.rays}
        min={RAYS[0]}
        max={RAYS[1]}
        step={1}
        digits={0}
        log
        hint={p("rays_hint")}
        onChange={(v) => onChange({ rays: Math.round(clamp(v, RAYS)) })}
      />
    </>
  );
}

/** Atom against atom, bone against flesh, and what is left to see. */
function XrayvisionTiles({ shown }: { shown: XrayvisionFigures }) {
  const { p } = useWords();
  const hundred = (share: number) => 100 * share;
  return (
    <Figures
      tiles={[
        { key: "atoms", label: p("tiles.atoms"), value: shown.atom_ratio, digits: 0, unit: "×" },
        { key: "power", label: p("tiles.power"), value: shown.power, digits: 1, unit: "" },
        { key: "bone", label: p("tiles.bone_stops"), value: hundred(shown.bone_stops), digits: 1, unit: "%" },
        { key: "flesh", label: p("tiles.flesh_stops"), value: hundred(shown.flesh_stops), digits: 1, unit: "%" },
        {
          key: "in_bone",
          label: p("tiles.bone_swallowed"),
          value: hundred(shown.bone_swallowed),
          digits: 0,
          unit: "%",
        },
        {
          key: "in_flesh",
          label: p("tiles.flesh_swallowed"),
          value: hundred(shown.flesh_swallowed),
          digits: 0,
          unit: "%",
        },
        { key: "beside", label: p("tiles.beside"), value: shown.beside, digits: 1, unit: "" },
        { key: "behind", label: p("tiles.behind"), value: shown.behind, digits: 1, unit: "" },
        { key: "behind_swapped", label: p("tiles.behind_swapped"), value: shown.behind_swapped, digits: 1, unit: "" },
        { key: "clarity", label: p("tiles.clarity"), value: shown.clarity, digits: 1, unit: "×" },
        {
          key: "clarity_swapped",
          label: p("tiles.clarity_swapped"),
          value: shown.clarity_swapped,
          digits: 1,
          unit: "×",
        },
        { key: "best", label: p("tiles.best"), value: shown.best_kev, digits: 0, unit: "keV" },
      ]}
    />
  );
}

function XrayvisionPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));

  // A check case's "Set it up": its energy, limb and rays, on the draw that stands.
  useCheckSetting("xrayvision", (setting) => {
    change({
      energy_kev: settingNumber(setting, "energy_kev", setup.energy_kev),
      limb_cm: settingNumber(setting, "limb_cm", setup.limb_cm),
      rays: settingNumber(setting, "rays", setup.rays),
    });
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
            variant="secondary"
            disabled={setup.energy_kev === shown.best_kev}
            onClick={() => change({ energy_kev: shown.best_kev })}
          >
            {p("best")}
          </Button>
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <FilmView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.xrayvision.film.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <AtomsView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.xrayvision.atoms.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <XrayvisionSliders setup={setup} onChange={change} />
          <XrayvisionTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
