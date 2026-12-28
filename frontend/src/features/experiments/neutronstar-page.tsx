import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NeutronstarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/neutronstar";
import { ExhibitFrame } from "./exhibit-frame";
import { NeutronstarComputed, NeutronstarModel, NeutronstarTrick } from "./neutronstar-sections";
import { SpoonChart, SpoonView, useAmounts } from "./neutronstar-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  MASS_SUNS,
  RADIUS_KM,
  STARS,
  type Star,
  type StarFigures,
  type StarName,
} from "./simulate/neutronstar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.neutronstar.play.status",
  widest: {
    thin: { spoon: "000'000" },
    dense: { spoon: "0.00" },
  },
};

const STAR_NAMES = ["sun", "sirius", "typical", "heavy"] as const;
/** Where the squeezing ends, km, and how long it takes from the sun's size, s: every second the same share of the radius. */
const SQUEEZED_KM = STARS.typical.radius_km;
const SQUEEZE_S = 10;
const FULL_KM = STARS.sun.radius_km;
/** How long the squeezed star stands before the preview begins again, s. */
const REST_S = 4;

const clamp = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/** The radius `seconds` after `from`, as the squeezing goes, km; never below its end. */
function squeezed(from: number, seconds: number): number {
  const next = from * Math.exp((-seconds / SQUEEZE_S) * Math.log(FULL_KM / SQUEEZED_KM));
  // The last step counts as the end, whatever the rounding leaves.
  return next <= SQUEEZED_KM * (1 + 1e-9) ? SQUEEZED_KM : next;
}

/**
 * A teaspoon like a mountain (`experiments.neutronstar`): a star squeezed to the size of a town and what a teaspoon of it weighs,
 * from the browser port (`simulate/neutronstar.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function NeutronstarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutronstar as NeutronstarRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="neutronstar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.neutronstar.at.star")}</p>
          <p>{t("experiments.neutronstar.at.task")}</p>
        </>
      }
      whatHappens={<NeutronstarModel />}
      computed={<NeutronstarComputed />}
      sweetSpot={<NeutronstarTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NeutronstarPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The star squeezed again and again, for the overview; it opens squeezed. */
export function NeutronstarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neutronstar as NeutronstarRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Star } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(SQUEEZE_S);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (SQUEEZE_S + REST_S)));
  return <SpoonView star={{ ...start, radius_km: squeezed(start.radius_km, clock) }} />;
}

function NeutronstarSliders({ star, onChange }: { star: Star; onChange: (change: Partial<Star>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neutronstar.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onChange({})}>
        <SliderField
          label={p("radius")}
          unit="km"
          value={star.radius_km}
          min={RADIUS_KM[0]}
          max={RADIUS_KM[1]}
          step={1}
          digits={star.radius_km < 100 ? 2 : 0}
          log
          marks={[STARS.typical.radius_km, STARS.sirius.radius_km, STARS.sun.radius_km]}
          hint={p("radius_hint")}
          readoutClassName="w-40"
          onChange={(v) => onChange({ radius_km: clamp(v, RADIUS_KM) })}
        />
      </div>
      <SliderField
        label={p("mass")}
        unit="M☉"
        value={star.mass_suns}
        min={MASS_SUNS[0]}
        max={MASS_SUNS[1]}
        step={0.01}
        digits={2}
        marks={[STARS.typical.mass_suns, STARS.heavy.mass_suns]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_suns: clamp(v, MASS_SUNS) })}
      />
    </>
  );
}

function NeutronstarTiles({ shown }: { shown: StarFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neutronstar.play.${key}`);
  const { split } = useAmounts();
  const { standing } = shown;
  const none = { value: null, digits: 0, unit: "" };
  return (
    <Figures
      tiles={[
        { key: "spoon", label: p("spoon_tile"), ...(standing ? split("mass", standing.spoon_kg) : none) },
        { key: "cube", label: p("cube_tile"), ...(standing ? split("length", standing.cube_m) : none) },
        { key: "gravity", label: p("gravity_tile"), ...(standing ? split("count", standing.gravity_earths) : none) },
        { key: "drop", label: p("drop_tile"), ...(standing ? split("speed", standing.drop_m_s) : none) },
        {
          key: "pressure",
          label: p("pressure_tile"),
          // For a sun or a white dwarf, far denser in the middle than on average, the even ball's pressure would mislead.
          value: standing && shown.outcome === "dense" ? standing.pressure_pa / 1e33 : null,
          digits: 1,
          unit: "10³³ Pa",
        },
        { key: "nucleus", label: p("nucleus_tile"), value: shown.nucleus_km, digits: 1, unit: "km" },
      ]}
    />
  );
}

function NeutronstarPlay({ start }: { start: Star }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { say } = useAmounts();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.neutronstar.play.${key}`, o);
  // The sun waits in its own size, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [star, setStar] = useState<Star>(start);
  const shown = useMemo(() => figures(star), [star]);

  useFrameLoop(running, (dt) => {
    const next = squeezed(star.radius_km, dt);
    setStar({ ...star, radius_km: next });
    if (next === SQUEEZED_KM) setRunning(false);
  });

  const change = (next: Partial<Star>) => {
    setRunning(false);
    setStar((was) => ({ ...was, ...next }));
  };

  /** Squeezes on, from the sun's size if the star is already small; at once for a reader who asked for reduced motion. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      setStar({ ...star, radius_km: SQUEEZED_KM });
      return;
    }
    if (on && star.radius_km <= SQUEEZED_KM) setStar({ ...star, radius_km: FULL_KM });
    setRunning(on);
  };

  // A check case's "Set it up": its star, standing still.
  useCheckSetting("neutronstar", (setting) => {
    change({
      mass_suns: settingNumber(setting, "mass_suns", star.mass_suns),
      radius_km: settingNumber(setting, "radius_km", star.radius_km),
    });
    return true;
  });

  const { standing } = shown;
  const says = p(`status.${shown.outcome}`, {
    spoon: standing ? say("mass", standing.spoon_kg) : "",
    cube: standing ? say("length", standing.cube_m) : "",
    times: standing ? formatNumber(standing.nuclei, 1, locale) : "",
    limit: formatNumber(shown.limit_km, 1, locale),
  });
  const named = STAR_NAMES.find(
    (name: StarName) => STARS[name].mass_suns === star.mass_suns && STARS[name].radius_km === star.radius_km,
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={star.radius_km < FULL_KM && star.radius_km > SQUEEZED_KM}
            onRunningChange={run}
          />
          <RestartButton onClick={() => setStar({ ...star, radius_km: FULL_KM })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("stars")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={named ?? ""}
            onChange={(v: string) => {
              const next = STAR_NAMES.find((name) => name === v);
              if (next) change(STARS[next]);
            }}
            options={STAR_NAMES.map((name) => ({ value: name as string, label: p(`star_names.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SpoonView star={star} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpoonChart star={star} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.neutronstar.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{says}</StatusLine>
          <NeutronstarSliders star={star} onChange={change} />
          <NeutronstarTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
