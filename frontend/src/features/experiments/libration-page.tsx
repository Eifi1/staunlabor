import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LibrationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/libration";
import { ExhibitFrame } from "./exhibit-frame";
import { LibrationComputed, LibrationModel, LibrationTrick } from "./libration-sections";
import { MapView, SceneView, SeenChart } from "./libration-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANOMALISTIC_D,
  ECCENTRICITIES,
  ECCENTRICITY,
  LAST_D,
  TILTS_DEG,
  TILT_DEG,
  figures,
  type LibrationFigures,
  type Setup,
} from "./simulate/libration";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days a second: a round of the moon in five and a half seconds. */
const DAYS_A_SECOND = 5;
/** The preview starts after almost three years, when most has been seen. */
const PREVIEW_D = 1078;
/** Under this many degrees the moon counts as not turned that way: the drawing shows 0.0. */
const LEVEL_DEG = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The moon that shakes its head (`experiments.libration`): the moon on its path and as the earth
 * sees it, what of it has been seen so far, from the browser port (`simulate/libration.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LibrationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.libration as LibrationRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="libration"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.libration.at.sky")}</p>
          <p>{t("experiments.libration.at.page")}</p>
        </>
      }
      whatHappens={<LibrationModel />}
      computed={<LibrationComputed />}
      sweetSpot={<LibrationTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LibrationPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The moon swaying in its third year, for the overview. */
export function LibrationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.libration as LibrationRequest | undefined;
  return start ? <LibrationPlay start={{ ...start, days: PREVIEW_D }} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: which way the moon is turned now, and how much has been seen. */
function useStatus(setup: Setup, shown: LibrationFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.libration.play.status.${key}`, o);
  const deg = (value: number) => ({ deg: formatNumber(Math.abs(value), 1, locale) });
  const sideways = Math.abs(shown.lon_deg) >= LEVEL_DEG;
  const upDown = Math.abs(shown.lat_deg) >= LEVEL_DEG;
  const parts = [s("day", { n: formatNumber(Math.floor(setup.days), 0, locale) })];
  if (sideways) parts.push(s(shown.lon_deg > 0 ? "east" : "west", deg(shown.lon_deg)));
  if (upDown) parts.push(s(shown.lat_deg > 0 ? "north" : "south", deg(shown.lat_deg)));
  if (!sideways && !upDown) parts.push(s("level"));
  parts.push(s("seen", { percent: formatNumber(100 * shown.share_earth, 1, locale) }));
  return parts.join(" ");
}

function LibrationSliders({
  setup,
  onChange,
  onHold,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.libration.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("days")}
          unit={p("days_unit")}
          value={setup.days}
          min={0}
          max={LAST_D}
          step={0.5}
          digits={1}
          marks={[ANOMALISTIC_D, 365.25]}
          hint={p("days_hint")}
          onChange={(v) => {
            onHold();
            onChange({ days: clamp(v, 0, LAST_D) });
          }}
        />
      </div>
      <SliderField
        label={p("eccentricity")}
        unit=""
        value={setup.eccentricity}
        min={ECCENTRICITIES[0]}
        max={ECCENTRICITIES[1]}
        step={0.0001}
        digits={4}
        marks={[ECCENTRICITY]}
        hint={p("eccentricity_hint")}
        onChange={(v) => onChange({ eccentricity: clamp(v, ECCENTRICITIES[0], ECCENTRICITIES[1]) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILTS_DEG[0]}
        max={TILTS_DEG[1]}
        step={0.001}
        digits={3}
        marks={[TILT_DEG]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILTS_DEG[0], TILTS_DEG[1]) })}
      />
      <ToggleGroup
        label={p("pull")}
        labelPlacement="above"
        size="sm"
        value={setup.sun ? "both" : "earth"}
        onChange={(v: string) => onChange({ sun: v === "both" })}
        options={[
          { value: "earth", label: p("pull_earth") },
          { value: "both", label: p("pull_both") },
        ]}
      />
    </>
  );
}

function LibrationTiles({ shown }: { shown: LibrationFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.libration.play.${key}`);
  const percent = (key: string, share: number, digits: number) => ({
    key,
    label: p(key),
    value: 100 * share,
    digits,
    unit: "%",
  });
  const degrees = (key: string, value: number) => ({ key, label: p(key), value, digits: 1, unit: "°" });
  return (
    <Figures
      tiles={[
        percent("share_earth", shown.share_earth, 1),
        percent("share_middle", shown.share_middle, 1),
        degrees("most_lon", shown.most_lon_deg),
        degrees("most_lat", shown.most_lat_deg),
        percent("crisium", shown.crisium_gap, 0),
        {
          ...degrees("orientale", shown.orientale_deg),
          note: p(shown.orientale_deg > 0 ? "orientale_in" : "orientale_out"),
        },
      ]}
    />
  );
}

function LibrationPlay({ start, preview = false, paused = false }: { start: LibrationRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const over = setup.days >= LAST_D;

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  useFrameLoop(running, (dt) => {
    if (!over) change({ days: Math.min(LAST_D, setup.days + dt * DAYS_A_SECOND) });
    else if (preview) change({ days: 0 });
    else setRunning(false);
  });
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) change({ days: 0 });
    setRunning(on);
  };
  const toTheEnd = () => {
    change({ days: LAST_D });
    setRunning(false);
  };

  // A check case's "Set it up": its path, its axis, the sun's pull, six years gone.
  useCheckSetting("libration", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      eccentricity: settingNumber(setting, "eccentricity", setup.eccentricity),
      tilt_deg: settingNumber(setting, "tilt_deg", setup.tilt_deg),
      sun: settingNumber(setting, "sun", setup.sun ? 1 : 0) === 1,
      days: settingNumber(setting, "days", LAST_D),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.libration.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => change({ days: 0 })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={toTheEnd}>
            {p("six_years")}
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
            <MapView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.libration.map.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SeenChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.libration.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LibrationSliders setup={setup} onChange={change} onHold={() => setRunning(false)} />
          <LibrationTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
