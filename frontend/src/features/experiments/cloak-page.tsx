import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CloakRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CloakComputed, CloakModel, CloakTrick } from "./cloak-sections";
import { RaysView, TankView } from "./cloak-views";
import { CHECKS } from "./checks/cloak";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GLASSES,
  LIGHTS,
  LIQUIDS,
  SODIUM_D_NM,
  figures,
  matchedIndex,
  type CloakFigures,
  type Light,
  type RodFigures,
  type Tank,
} from "./simulate/cloak";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's state: the engine's tank and the light, white or one colour. */
interface Play {
  tank: Tank;
  light: Light;
}

/** The liquids to pick: the engine's four, and one matched in yellow to each glass. */
const PRESETS = {
  ...LIQUIDS,
  boro: matchedIndex(GLASSES.boro, SODIUM_D_NM),
  soda: matchedIndex(GLASSES.soda, SODIUM_D_NM),
} as const;
type Preset = keyof typeof PRESETS;
/** The sliders' ends: the liquid's index, the light's colour, nm, and the eye's acuity, minutes of arc. */
const INDEX = { lowest: 1.0, highest: 1.6 } as const;
const COLOUR_NM = { lowest: 400, highest: 700 } as const;
const ACUITY = { lowest: 0.1, highest: 5, vernier: 0.13 } as const;
/** Less than this much of its width seen, a rod counts as gone but for its edges. */
const EDGES_ONLY = 0.5;
/** The preview: from water to the borosilicate's own liquid and back in this many seconds. */
const PREVIEW_PERIOD_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLight = (v: unknown): v is Light => LIGHTS.includes(v as Light);
const presetOf = (n: number): Preset | "custom" =>
  (Object.keys(PRESETS) as Preset[]).find((p) => Math.abs(PRESETS[p] - n) < 1e-9) ?? "custom";
/** Three significant digits of a share in per cent, however small. */
const pctDigits = (v: number) => (v <= 0 ? 0 : Math.min(8, Math.max(1, 2 - Math.floor(Math.log10(v)))));

function startOf(start: CloakRequest): Play {
  const { liquid_n, wavelength_nm, radius_mm, wall_mm, eye_m, acuity_arcmin, light } = start;
  return { tank: { liquid_n, wavelength_nm, radius_mm, wall_mm, eye_m, acuity_arcmin }, light };
}

/** The tank a check case asks for, over the reader's. */
function playFrom(current: Play, setting: CheckSetting): Play {
  const n = (key: keyof Tank) => settingNumber(setting, key, current.tank[key]);
  return {
    tank: {
      liquid_n: n("liquid_n"),
      wavelength_nm: n("wavelength_nm"),
      radius_mm: n("radius_mm"),
      wall_mm: n("wall_mm"),
      eye_m: n("eye_m"),
      acuity_arcmin: n("acuity_arcmin"),
    },
    light: isLight(setting.light) ? setting.light : current.light,
  };
}

/** The figures as the page shows them: in white light at sodium's yellow, else in the light's colour. */
const shownOf = (play: Play): CloakFigures =>
  figures(play.light === "white" ? { ...play.tank, wavelength_nm: SODIUM_D_NM } : play.tank);

/**
 * The glass that vanishes in oil (`experiments.cloak`): glass rods in a tank of
 * a liquid whose index the reader sets, the borosilicate ones gone where it
 * matches theirs, from the browser port (`simulate/cloak.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CloakPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cloak as CloakRequest | undefined) ?? null;
  const [chosen, setPlay] = useState<Play | null>(null);
  const play = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="cloak"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cloak.at.tank")}</p>
          <p>{t("experiments.cloak.at.pour")}</p>
          <p>{t("experiments.cloak.at.colour")}</p>
        </>
      }
      whatHappens={<CloakModel />}
      computed={<CloakComputed />}
      sweetSpot={<CloakTrick tank={play ? play.tank : null} light={play ? play.light : "white"} />}
    >
      {defaults.isPending || !play ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CloakPlay play={play} onPlay={setPlay} />
      )}
    </ExhibitFrame>
  );
}

/** The liquid rising from water to the borosilicate's own index and back, five rods fading, for the overview. */
export function CloakPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloak as CloakRequest | undefined;
  return start ? <CloakPlay play={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** One glass's state in words: seen, seen at its edges only, or gone. */
function rodWords(
  t: (key: string, o?: Record<string, string>) => string,
  glass: string,
  rod: RodFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.cloak.play.status.${key}`, values);
  if (rod.share === 0) return s(`${glass}_gone`);
  const n = formatNumber(100 * rod.share, 1, locale);
  return s(rod.share < EDGES_ONLY ? `${glass}_edges` : `${glass}_seen`, { n });
}

/** The liquid, the light and the eye, the status and the figures, beside the views. */
function CloakControls({ play, onPlay, shown }: { play: Play; onPlay: (next: Play) => void; shown: CloakFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.cloak.play.${key}`);
  const { tank } = play;
  const setTank = (next: Partial<Tank>) => onPlay({ ...play, tank: { ...tank, ...next } });
  const preset = presetOf(tank.liquid_n);
  const crossing = shown.boro.crossing_nm;
  const visible = crossing !== null && crossing >= 380 && crossing <= 780;
  const pct = (v: number) => 100 * v;
  return (
    <>
      <Select
        label={p("liquid")}
        value={preset}
        onChange={(e) => {
          const name = e.target.value as Preset;
          if (name in PRESETS) setTank({ liquid_n: PRESETS[name] });
        }}
      >
        {(Object.keys(PRESETS) as Preset[]).map((name) => (
          <option key={name} value={name}>
            {p(`liquids.${name}`)}
          </option>
        ))}
        {preset === "custom" && (
          <option value="custom" disabled>
            {p("liquids.custom")}
          </option>
        )}
      </Select>
      <SliderField
        label={p("index")}
        unit=""
        value={tank.liquid_n}
        min={INDEX.lowest}
        max={INDEX.highest}
        step={0.0001}
        digits={4}
        marks={[LIQUIDS.water, PRESETS.boro, PRESETS.soda]}
        hint={p("index_hint")}
        onChange={(v) => setTank({ liquid_n: clamp(v, INDEX.lowest, INDEX.highest) })}
      />
      {play.light === "one" && (
        <SliderField
          label={p("wavelength")}
          unit="nm"
          value={tank.wavelength_nm}
          min={COLOUR_NM.lowest}
          max={COLOUR_NM.highest}
          step={1}
          digits={0}
          marks={[486, 589, 656]}
          hint={p("wavelength_hint")}
          onChange={(v) => setTank({ wavelength_nm: clamp(v, COLOUR_NM.lowest, COLOUR_NM.highest) })}
        />
      )}
      <SliderField
        label={p("acuity")}
        unit="′"
        value={tank.acuity_arcmin}
        min={ACUITY.lowest}
        max={ACUITY.highest}
        step={0.01}
        log
        digits={2}
        marks={[ACUITY.vernier, 1]}
        hint={p("acuity_hint")}
        onChange={(v) => setTank({ acuity_arcmin: clamp(v, ACUITY.lowest, ACUITY.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {`${rodWords(t, "boro", shown.boro, locale)} ${rodWords(t, "soda", shown.soda, locale)}`}
      </p>
      <Figures
        tiles={[
          { key: "n_liquid", label: p("n_liquid_tile"), value: shown.liquid_index, digits: 4 },
          { key: "n_boro", label: p("n_boro_tile"), value: shown.boro.index, digits: 4 },
          {
            key: "r_boro",
            label: p("r_boro_tile"),
            value: pct(shown.boro.reflectance),
            digits: pctDigits(pct(shown.boro.reflectance)),
            unit: "%",
          },
          {
            key: "r_soda",
            label: p("r_soda_tile"),
            value: pct(shown.soda.reflectance),
            digits: pctDigits(pct(shown.soda.reflectance)),
            unit: "%",
          },
          { key: "share_boro", label: p("share_boro_tile"), value: pct(shown.boro.share), digits: 1, unit: "%" },
          { key: "share_soda", label: p("share_soda_tile"), value: pct(shown.soda.share), digits: 1, unit: "%" },
          { key: "m_boro", label: p("m_boro_tile"), value: shown.boro.magnification, digits: 2, unit: "×" },
          { key: "m_soda", label: p("m_soda_tile"), value: shown.soda.magnification, digits: 2, unit: "×" },
          {
            key: "cross",
            label: p("cross_tile"),
            value: visible ? crossing : null,
            digits: 0,
            unit: "nm",
            note: visible ? undefined : p("cross_none"),
          },
        ]}
      />
    </>
  );
}

function CloakPlay({
  play,
  onPlay,
  preview = false,
  paused = false,
}: { play: Play; onPlay?: (next: Play) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  // The preview: water at first, the borosilicate's own liquid from 2.3 to 5.7 s, and back.
  const level = Math.min(1, 1.6 * (0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / PREVIEW_PERIOD_S)));
  const shownPlay: Play = preview
    ? { ...play, tank: { ...play.tank, liquid_n: LIQUIDS.water + (PRESETS.boro - LIQUIDS.water) * level } }
    : play;
  const shown = shownOf(shownPlay);

  // A check case's "Set it up": its liquid, its light and its eye.
  useCheckSetting("cloak", (setting) => {
    if (preview || !onPlay) return false;
    onPlay(playFrom(play, setting));
    return true;
  });

  const tank = <TankView tank={shownPlay.tank} light={shownPlay.light} />;
  if (preview || !onPlay) return tank;

  const p = (key: string) => t(`experiments.cloak.play.${key}`);
  const target = clamp(shown.boro.matched_n, INDEX.lowest, INDEX.highest);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={Math.abs(play.tank.liquid_n - target) < 1e-9}
          onClick={() => onPlay({ ...play, tank: { ...play.tank, liquid_n: target } })}
        >
          {p("match")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("light")}
            labelPlacement="above"
            size="sm"
            value={play.light}
            onChange={(v: Light) => onPlay({ ...play, light: v })}
            options={LIGHTS.map((name) => ({ value: name, label: p(`lights.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {tank}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RaysView tank={play.tank} light={play.light} />
            <figcaption className="text-center text-caption text-muted">{p("rays_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CloakControls play={play} onPlay={onPlay} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
