import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PolarwaterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polarwater";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PolarwaterComputed, PolarwaterModel, PolarwaterTrick } from "./polarwater-sections";
import { IonsView, JetView, PullView } from "./polarwater-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  fall,
  figures,
  LEAST_DISTANCE_CM,
  LEAST_LOG_SIGMA,
  liquid,
  LIQUID_NAMES,
  MOST_CHARGE_NC,
  MOST_DISTANCE_CM,
  MOST_LOG_SIGMA,
  type JetFigures,
  type LiquidName,
  type Setup,
} from "./simulate/polarwater";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The liquid the setup began as, and the engine's setup; the reader may change how well it conducts. */
interface Chosen {
  liquid: LiquidName;
  setup: Setup;
}

/** How many times slower than in truth the drops fall. */
const SLOWER = 20;
/** From this shift on the jet is called bent, cm. */
const BENT_CM = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isLiquid = (name: unknown): name is LiquidName => LIQUID_NAMES.includes(name as LiquidName);

const chosenOf = (start: PolarwaterRequest): Chosen => ({
  liquid: start.liquid,
  setup: { ...liquid(start.liquid), charge_nc: start.charge_nc, distance_cm: start.distance_cm },
});

/** Another liquid in the same jet: what is its own, the comb and the tube kept. */
function poured(name: LiquidName, setup: Setup): Chosen {
  const { eps, density, log_sigma } = liquid(name);
  return { liquid: name, setup: { ...setup, eps, density, log_sigma } };
}

/** The setup a check case asks for: one of the liquids, the comb and the tube. */
function chosenFrom(now: Chosen, setting: CheckSetting): Chosen {
  const name = isLiquid(setting.liquid) ? setting.liquid : now.liquid;
  return poured(name, {
    ...now.setup,
    charge_nc: settingNumber(setting, "charge_nc", now.setup.charge_nc),
    distance_cm: settingNumber(setting, "distance_cm", now.setup.distance_cm),
    shielded: setting.shield === "on",
  });
}

const isOwn = ({ liquid: name, setup }: Chosen) => setup.log_sigma !== liquid(name).log_sigma;

/**
 * The jet that bends (`experiments.polarwater`): a charged comb beside a falling
 * thread of water or lamp oil, the pull on the drops' charge beside the pull on the
 * molecules' dipoles, and how far apart ions come free, from the browser port
 * (`simulate/polarwater.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PolarwaterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.polarwater as PolarwaterRequest | undefined;
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const shown = chosen ?? (request ? chosenOf(request) : null);
  return (
    <ExhibitFrame
      exhibit="polarwater"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polarwater.at.comb")}</p>
          <p>{t("experiments.polarwater.at.story")}</p>
          <p>{t("experiments.polarwater.at.page")}</p>
        </>
      }
      whatHappens={<PolarwaterModel />}
      computed={<PolarwaterComputed />}
      sweetSpot={<PolarwaterTrick />}
    >
      {defaults.isPending || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PolarwaterPlay chosen={shown} onChosen={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The water jet beside the comb, dripping on, for the overview. */
export function PolarwaterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const request = defaults.data?.polarwater as PolarwaterRequest | undefined;
  if (!request) return <PreviewPending />;
  return <PolarwaterPlay chosen={chosenOf(request)} preview paused={paused} />;
}

/** What the reader is told: whether the jet bends, how far, and what it is for. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: JetFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.polarwater.play.status.${key}`, o);
  const mm = (cm: number, digits: number) => formatNumber(10 * cm, digits, locale);
  if (setup.charge_nc === 0) return s("no_charge");
  if (setup.shielded) return s("shielded", { shift: mm(shown.shift_cm, 2) });
  if (shown.shift_cm >= BENT_CM) return s("bent", { shift: mm(shown.shift_cm, 1) });
  if (shown.share < 0.5) return s("insulates", { shift: mm(shown.shift_cm, 2) });
  return s("weak", { shift: mm(shown.shift_cm, 2) });
}

/** The liquid, and the tube round the place where the drops form. */
function PolarwaterChoices({ chosen, onChosen }: { chosen: Chosen; onChosen: (next: Chosen) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.polarwater.play.${key}`);
  const { setup } = chosen;
  return (
    <>
      <Select
        label={p("liquid")}
        value={isOwn(chosen) ? "own" : chosen.liquid}
        onChange={(e) => {
          if (isLiquid(e.target.value)) onChosen(poured(e.target.value, setup));
        }}
      >
        {LIQUID_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.polarwater.liquids.${name}`)}
          </option>
        ))}
        {isOwn(chosen) && <option value="own">{t(`experiments.polarwater.own.${chosen.liquid}`)}</option>}
      </Select>
      <ToggleGroup
        label={p("shield")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.shielded ? "on" : "off"}
        onChange={(v: string) => onChosen({ ...chosen, setup: { ...setup, shielded: v === "on" } })}
        options={[
          { value: "off", label: p("shield_off") },
          { value: "on", label: p("shield_on") },
        ]}
      />
    </>
  );
}

/** The comb's charge and distance, and how well the liquid conducts. */
function PolarwaterSliders({ chosen, onChosen }: { chosen: Chosen; onChosen: (next: Chosen) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.polarwater.play.${key}`);
  const { setup } = chosen;
  const change = (by: Partial<Setup>) => onChosen({ ...chosen, setup: { ...setup, ...by } });
  return (
    <>
      <SliderField
        label={p("charge")}
        unit="nC"
        value={setup.charge_nc}
        min={-MOST_CHARGE_NC}
        max={MOST_CHARGE_NC}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("charge_hint")}
        onChange={(v) => change({ charge_nc: clamp(v, -MOST_CHARGE_NC, MOST_CHARGE_NC) })}
      />
      <SliderField
        label={p("distance")}
        unit="cm"
        value={setup.distance_cm}
        min={LEAST_DISTANCE_CM}
        max={MOST_DISTANCE_CM}
        step={0.5}
        digits={1}
        hint={p("distance_hint")}
        onChange={(v) => change({ distance_cm: clamp(v, LEAST_DISTANCE_CM, MOST_DISTANCE_CM) })}
      />
      <SliderField
        label={p("conductivity")}
        unit=""
        value={setup.log_sigma}
        min={LEAST_LOG_SIGMA}
        max={MOST_LOG_SIGMA}
        step={0.1}
        digits={1}
        marks={LIQUID_NAMES.map((name) => liquid(name).log_sigma)}
        hint={p("conductivity_hint")}
        onChange={(v) => change({ log_sigma: clamp(v, LEAST_LOG_SIGMA, MOST_LOG_SIGMA) })}
      />
    </>
  );
}

function PolarwaterFigureTiles({ shown }: { shown: JetFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.polarwater.play.${key}_tile`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("shift", 10 * shown.shift_cm, 2, "mm"),
        tile("dipole_shift", 10 * shown.dipole_shift_cm, 2, "mm"),
        tile("ratio", shown.ratio, 1, "×"),
        tile("share", 100 * shown.share, 3, "%"),
        tile("drop", shown.charge_uc_kg, 3, "µC/kg"),
        tile("ions", 1e9 * shown.ions_mol_l, 3, "nmol/L"),
        tile("field", shown.field_kv_m, 0, "kV/m"),
      ]}
    />
  );
}

function PolarwaterPlay({
  chosen,
  onChosen,
  preview = false,
  paused = false,
}: { chosen: Chosen; onChosen?: (next: Chosen) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  /** Milliseconds of the jet's own time. */
  const [clock, setClock] = useState(0);
  const { setup } = chosen;
  // The way changes with the sliders alone, not with the drops running down it.
  const path = useMemo(() => fall(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setClock((now) => now + (1000 * dt) / SLOWER));

  // A check case's "Set it up": its liquid, comb and tube; the drops run on.
  useCheckSetting("polarwater", (setting) => {
    if (preview || !onChosen) return false;
    onChosen(chosenFrom(chosen, setting));
    return true;
  });

  const name = t(`experiments.polarwater.${isOwn(chosen) ? "own" : "liquids"}.${chosen.liquid}`);
  const scene = <JetView setup={setup} path={path} shown={shown} name={name} clock={clock} />;
  if (preview || !onChosen) return scene;

  const p = (key: string) => t(`experiments.polarwater.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <PolarwaterChoices chosen={chosen} onChosen={onChosen} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1">
              <PullView shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption_pulls")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <IonsView shown={shown} />
              <figcaption className="text-center text-caption text-muted">{p("caption_ions")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <PolarwaterSliders chosen={chosen} onChosen={onChosen} />
          <p className="text-sm font-medium text-primary" role="status" aria-live="polite">
            {statusOf(t, setup, shown, locale)}
          </p>
          <PolarwaterFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
