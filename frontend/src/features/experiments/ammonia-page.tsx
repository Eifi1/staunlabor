import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { AmmoniaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AmmoniaComputed, AmmoniaModel, AmmoniaTrick } from "./ammonia-sections";
import { GasView, percentOf, PORTIONS, WarmthView } from "./ammonia-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ammonia";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  conversionAfter,
  fallApart,
  figures,
  LEAST_ATM,
  LEAST_C,
  MOST_ATM,
  MOST_C,
  passage,
  type AmmoniaFigures,
  type Plant,
} from "./simulate/ammonia";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The contact time's slider, s: the engine takes a little more on both sides. */
const CONTACT = { lowest: 0.05, highest: 10 } as const;
/** Pressures worth knowing: the air's own, and Haber's plants'. */
const PRESSURE_MARKS = [1, 200] as const;
/** The picture's pace: seconds for a pass, however short the real one, and for the look at its end. */
const PASS_S = 8;
const END_S = 2.5;
/** Portions that fall apart a second in the picture, once as much falls apart as is made. */
const SWAPS_PER_S = 2;
/** So close to the best temperature, °C, the status says there is hardly a better one. */
const NEAR_BEST_C = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The plant a check case asks for, over the reader's. */
const plantFrom = (current: Plant, setting: CheckSetting): Plant => ({
  celsius: settingNumber(setting, "celsius", current.celsius),
  atm: settingNumber(setting, "atm", current.atm),
  contact_s: settingNumber(setting, "contact_s", current.contact_s),
});

const plantOf = ({ celsius, atm, contact_s }: AmmoniaRequest): Plant => ({ celsius, atm, contact_s });

/**
 * Bread from the air (`experiments.ammonia`): nitrogen and hydrogen become ammonia
 * over hot iron, and ammonia falls apart again; the reader sets heat, pressure and
 * time and looks for the best temperature. From the browser port
 * (`simulate/ammonia.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function AmmoniaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ammonia as AmmoniaRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="ammonia"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ammonia.at.air")}</p>
          <p>{t("experiments.ammonia.at.play")}</p>
          <p>{t("experiments.ammonia.at.real")}</p>
        </>
      }
      whatHappens={<AmmoniaModel />}
      computed={<AmmoniaComputed />}
      sweetSpot={<AmmoniaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AmmoniaPlay start={plantOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The gas at the best temperature for the page's pressure and time, for the overview. */
export function AmmoniaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ammonia as AmmoniaRequest | undefined;
  if (!start) return <PreviewPending />;
  const plant = plantOf(start);
  return <AmmoniaPlay start={{ ...plant, celsius: figures(plant).best_c }} preview paused={paused} />;
}

/** On which side of the best temperature the plant is. */
function sideOf({ celsius }: Plant, best: number) {
  if (Math.abs(celsius - best) <= NEAR_BEST_C) return "best";
  return celsius < best ? "cold" : "hot";
}

/** The temperature, the pressure and the time, what is seen and the figures, beside the views. */
function AmmoniaControls({
  plant,
  onPlant,
  shown,
}: {
  plant: Plant;
  onPlant: (next: Plant) => void;
  shown: AmmoniaFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.ammonia.play.${key}`, o);
  const tile = (share: number) => ({ value: 100 * share, digits: share < 0.01 ? 2 : 1, unit: "%" });
  return (
    <>
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={plant.celsius}
        min={LEAST_C}
        max={MOST_C}
        step={1}
        digits={0}
        hint={p("celsius_hint")}
        onChange={(v) => onPlant({ ...plant, celsius: Math.round(clamp(v, LEAST_C, MOST_C)) })}
      />
      <SliderField
        label={p("atm")}
        unit="atm"
        value={plant.atm}
        min={LEAST_ATM}
        max={MOST_ATM}
        step={1}
        digits={0}
        log
        marks={[...PRESSURE_MARKS]}
        hint={p("atm_hint")}
        onChange={(v) => onPlant({ ...plant, atm: Math.round(clamp(v, LEAST_ATM, MOST_ATM)) })}
      />
      <SliderField
        label={p("contact")}
        unit="s"
        value={plant.contact_s}
        min={CONTACT.lowest}
        max={CONTACT.highest}
        step={0.01}
        digits={2}
        log
        hint={p("contact_hint")}
        onChange={(v) =>
          onPlant({ ...plant, contact_s: Math.round(100 * clamp(v, CONTACT.lowest, CONTACT.highest)) / 100 })
        }
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${sideOf(plant, shown.best_c)}`, {
          share: percentOf(shown.share, locale),
          most: percentOf(shown.most_share, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "share", label: p("share_tile"), ...tile(shown.share) },
          { key: "most", label: p("most_tile"), ...tile(shown.most_share) },
          { key: "turned", label: p("turned_tile"), ...tile(shown.conversion) },
          { key: "rounds", label: p("rounds_tile"), value: shown.rounds, digits: 0, note: p("rounds_note") },
        ]}
      />
    </>
  );
}

/** The picture's clock: in its pass, 0 to `PASS_S` and the look at the end, and the portions fallen apart. */
const BEGIN = { clock: 0, pass: 0, fallen: 0 };

function AmmoniaPlay({ start, preview = false, paused = false }: { start: Plant } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [plant, setPlant] = useState(start);
  const [play, setPlay] = useState(BEGIN);
  const shown = useMemo(() => figures(plant), [plant]);
  const way = useMemo(() => passage(plant.celsius, plant.atm), [plant.celsius, plant.atm]);

  const passed_s = plant.contact_s * Math.min(1, play.pass / PASS_S);
  const conversion = conversionAfter(way, passed_s);
  const apart = fallApart(way, conversion);

  useFrameLoop(running, (dt) => {
    const pass = play.pass + dt;
    // The gas has left the iron after the pass: nothing joins or falls apart in the look at its end.
    const fallen = play.fallen + (play.pass < PASS_S ? dt * SWAPS_PER_S * apart : 0);
    setPlay({ clock: play.clock + dt, pass: pass > PASS_S + END_S ? 0 : pass, fallen: fallen % PORTIONS });
  });

  /** Another plant: fresh gas over the iron. */
  const change = (next: Plant) => {
    setPlant(next);
    setPlay({ ...BEGIN, clock: play.clock });
  };

  // A check case's "Set it up".
  useCheckSetting("ammonia", (setting) => {
    if (preview) return false;
    change(plantFrom(plant, setting));
    return true;
  });

  const scene = (
    <GasView
      moment={{
        passed_s,
        contact_s: plant.contact_s,
        conversion,
        apart,
        clock: play.clock,
        fallen: Math.floor(play.fallen),
      }}
    />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.ammonia.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={play.pass > 0} />
          <RestartButton onClick={() => change(plant)} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={plant.celsius === shown.best_c}
            onClick={() => change({ ...plant, celsius: shown.best_c })}
          >
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WarmthView plant={plant} share={shown.share} best={shown.best_share} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ammonia.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AmmoniaControls plant={plant} onPlant={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
