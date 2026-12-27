import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whitedwarf";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_SUNS,
  limitSuns,
  MEASURED,
  MOST_SUNS,
  SUN_KM,
  type Dwarf,
  type DwarfFigures,
  type Matter,
  type Measured,
} from "./simulate/whitedwarf";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhitedwarfComputed, WhitedwarfModel, WhitedwarfTrick } from "./whitedwarf-sections";
import { RadiusChart, SceneView } from "./whitedwarf-views";

/** How fast matter is poured on, suns a second: from the page's start to the limit in some seven seconds. */
const POUR = 0.12;
/** The preview begins with a star of so many suns, shows the end so long, s, and begins again. */
const PREVIEW = { from: 0.4, holds: 2 } as const;
/** The electrons are called fast in the status from this share of the limit on. */
const NEAR = 0.93;
const STARS: readonly Measured[] = ["eridani", "procyon", "stein", "sirius"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The first mass past the limit the page shows, to a hundredth: where the pouring ends. */
const pastLimit = (matter: Matter) => Math.ceil(limitSuns(matter) * 100) / 100;

/** The star with `seconds` more of matter on it: at the limit it stops, just past it. */
function poured(dwarf: Dwarf, seconds: number): Dwarf {
  const next = dwarf.mass_suns + POUR * seconds;
  return { ...dwarf, mass_suns: next < limitSuns(dwarf.matter) ? next : pastLimit(dwarf.matter) };
}
/** The fastest electrons' speed in per cent of light's, cut, not rounded: it never is 100. */
const percent = (share: number) => Math.floor(share * 1e4) / 100;

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The heavier, the smaller (`experiments.whitedwarf`): a white dwarf beside the Earth, matter
 * poured onto it until it can no longer stand. From the browser port (`simulate/whitedwarf.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WhitedwarfPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.whitedwarf as Dwarf | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="whitedwarf"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whitedwarf.at.star")}</p>
          <p>{t("experiments.whitedwarf.at.pour")}</p>
        </>
      }
      whatHappens={<WhitedwarfModel />}
      computed={<WhitedwarfComputed />}
      sweetSpot={<WhitedwarfTrick dwarf={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhitedwarfPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Matter pouring onto the star until it falls in, again and again, for the overview. */
export function WhitedwarfPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const { matter } = defaults.data.whitedwarf as Dwarf;
  const end = pastLimit(matter);
  const at = clock % ((end - PREVIEW.from) / POUR + PREVIEW.holds);
  const dwarf: Dwarf = { matter, mass_suns: Math.min(end, PREVIEW.from + POUR * at) };
  const shown = figures(dwarf);
  return <SceneView dwarf={dwarf} shown={shown} clock={shown.stands ? clock : null} />;
}

/** The measured star whose mass the page's star has just now, if any. */
const measuredAt = (mass: number) => STARS.find((star) => MEASURED[star][0] === mass) ?? null;

/** What the reader is told: the star's size and what its middle weighs, how near the limit it is, what a
 *  measured star of this mass has; past the limit that none stands. */
function statusOf(p: Say, dwarf: Dwarf, shown: DwarfFigures, locale: string): string {
  const mass = formatNumber(dwarf.mass_suns, 2, locale);
  const limit = formatNumber(shown.limit_suns, 2, locale);
  if (shown.radius_km === null || shown.middle_t_cm3 === null || shown.speed_share === null) {
    return p(`status.over_${dwarf.matter}`, { mass, limit });
  }
  const lines = [
    p("status.stands", {
      mass,
      km: formatNumber(shown.radius_km, 0, locale),
      tonnes: formatSig(shown.middle_t_cm3, locale, 2),
    }),
  ];
  if (dwarf.mass_suns > NEAR * shown.limit_suns) {
    lines.push(p("status.near", { speed: formatNumber(percent(shown.speed_share), 2, locale), limit }));
  }
  const star = measuredAt(dwarf.mass_suns);
  if (star) {
    const [, , radius, error] = MEASURED[star];
    lines.push(
      p("status.measured", {
        star: p(`stars.${star}`),
        km: formatNumber(radius * SUN_KM, 0, locale),
        error: formatNumber(error * SUN_KM, 0, locale),
      }),
    );
  }
  return lines.join(" ");
}

/** The matter and the measured stars to begin with, over the views. */
function WhitedwarfChoices({ dwarf, onDwarf }: { dwarf: Dwarf; onDwarf: (next: Dwarf) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whitedwarf.play.${key}`);
  return (
    <>
      <ToggleGroup<Measured | "">
        label={p("star")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={measuredAt(dwarf.mass_suns) ?? ""}
        onChange={(star) => star && onDwarf({ ...dwarf, mass_suns: MEASURED[star][0] })}
        options={STARS.map((star) => ({ value: star, label: t(`experiments.whitedwarf.stars.${star}`) }))}
      />
      <ToggleGroup<Matter>
        label={p("matter")}
        labelPlacement="above"
        size="sm"
        value={dwarf.matter}
        onChange={(matter) => onDwarf({ ...dwarf, matter })}
        options={(["carbon", "iron"] as const).map((matter) => ({ value: matter, label: p(`matters.${matter}`) }))}
      />
    </>
  );
}

function WhitedwarfReadings({ shown }: { shown: DwarfFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.whitedwarf.play.${key}`);
  const middle = shown.middle_t_cm3;
  const speed = shown.speed_share === null ? null : percent(shown.speed_share);
  return (
    <Figures
      tiles={[
        { key: "radius", label: p("radius"), value: shown.radius_km, digits: 0, unit: "km" },
        { key: "earths", label: p("earths"), value: shown.earths, digits: 2 },
        { key: "middle", label: p("middle"), value: middle, digits: middle !== null && middle < 10 ? 1 : 0, unit: "t" },
        { key: "speed", label: p("speed"), value: speed, digits: speed !== null && speed > 90 ? 2 : 0, unit: "%" },
        { key: "gravity", label: p("gravity"), value: shown.gravity_earths, digits: 0 },
        { key: "limit", label: p("limit"), value: shown.limit_suns, digits: 2, unit: "M☉" },
      ]}
    />
  );
}

function WhitedwarfPlay({ start }: { start: Dwarf }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState(0);
  const [dwarf, setDwarf] = useState(start);
  const shown = figures(dwarf);
  const pouring = running && shown.stands;

  useFrameLoop(pouring, (dt) => {
    setClock((s) => s + dt);
    setDwarf((d) => poured(d, dt));
  });

  // The reader's own mass, star or matter stops the pouring.
  const set = (next: Dwarf) => {
    setRunning(false);
    setDwarf(next);
  };
  const again = () => setDwarf((d) => ({ ...d, mass_suns: start.mass_suns }));

  // A check case's "Set it up": its mass and its matter.
  useCheckSetting("whitedwarf", (setting) => {
    set({
      mass_suns: settingNumber(setting, "mass_suns", dwarf.mass_suns),
      matter: setting.matter === "iron" ? "iron" : setting.matter === "carbon" ? "carbon" : dwarf.matter,
    });
    return true;
  });

  const p: Say = (key, o) =>
    key.startsWith("stars.") ? t(`experiments.whitedwarf.${key}`) : t(`experiments.whitedwarf.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={pouring}
            onRunningChange={(on) => {
              if (on && !shown.stands) again();
              setRunning(on);
            }}
            started={dwarf.mass_suns !== start.mass_suns}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <WhitedwarfChoices dwarf={dwarf} onDwarf={set} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView dwarf={dwarf} shown={shown} clock={pouring ? clock : null} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RadiusChart dwarf={dwarf} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.whitedwarf.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("mass")}
            unit="M☉"
            value={dwarf.mass_suns}
            min={LEAST_SUNS}
            max={MOST_SUNS}
            step={0.01}
            digits={2}
            marks={[1, shown.limit_suns]}
            hint={p("mass_hint")}
            onChange={(v) => set({ ...dwarf, mass_suns: clamp(v, LEAST_SUNS, MOST_SUNS) })}
          />
          <StatusLine className="min-h-16 text-sm font-medium text-primary">
            {statusOf(p, dwarf, shown, locale)}
          </StatusLine>
          <WhitedwarfReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
