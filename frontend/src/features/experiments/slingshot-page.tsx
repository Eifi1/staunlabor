import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SlingshotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/slingshot";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  MOST_AIM_MKM,
  RADIUS_KM,
  SPEED_KM_S,
  type Flyby,
  type FlybyFigures,
} from "./simulate/slingshot";
import { SlingshotComputed, SlingshotModel, SlingshotTrick } from "./slingshot-sections";
import { FlightView, SpeedChart } from "./slingshot-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Half a flight on the screen, seconds, and how far past its end, in the same shares, it rests before the next. */
const HALF_S = 5;
const REST = 1.3;
/** Where a flight stands that does not start by itself: well on its way out. */
const STILL = 0.5;
/** Aimed in front of Jupiter, where at the page's speed and direction the probe leaves slowest. */
const FRONT_MKM = -4.8;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * A boost from Jupiter (`experiments.slingshot`): one flight past the planet, seen from Jupiter and
 * from the Sun side by side, from the browser port (`simulate/slingshot.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SlingshotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.slingshot as SlingshotRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="slingshot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.slingshot.at.probe")}</p>
          <p>{t("experiments.slingshot.at.puzzle")}</p>
          <p>{t("experiments.slingshot.at.you")}</p>
        </>
      }
      whatHappens={<SlingshotModel />}
      computed={<SlingshotComputed />}
      sweetSpot={<SlingshotTrick flyby={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SlingshotPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The start's flight again and again, for the overview. */
export function SlingshotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.slingshot as SlingshotRequest | undefined;
  return start ? <SlingshotPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: where the closest point lies, and the speed before and after. */
function useStatus(shown: FlybyFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.slingshot.play.status.${key}`, values);
  if (shown.after_km_s === null) return s("hits");
  const before = formatNumber(shown.before_km_s, 1, locale);
  const after = formatNumber(shown.after_km_s, 1, locale);
  if (before === after) return s("same", { after });
  return s(shown.after_km_s > shown.before_km_s ? "gained" : "lost", { before, after });
}

/** Where the probe aims, how fast and from where it comes. */
function SlingshotSliders({ flyby, onChange }: { flyby: Flyby; onChange: (next: Flyby) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.slingshot.play.${key}`);
  return (
    <>
      <SliderField
        label={p("aim")}
        unit={p("mkm")}
        readoutClassName="w-40"
        value={flyby.aim_mkm}
        min={-MOST_AIM_MKM}
        max={MOST_AIM_MKM}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("aim_hint")}
        onChange={(v) => onChange({ ...flyby, aim_mkm: clamp(v, [-MOST_AIM_MKM, MOST_AIM_MKM]) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={flyby.speed_km_s}
        min={SPEED_KM_S[0]}
        max={SPEED_KM_S[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ ...flyby, speed_km_s: clamp(v, SPEED_KM_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={flyby.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ ...flyby, angle_deg: clamp(v, ANGLE_DEG) })}
      />
    </>
  );
}

function SlingshotTiles({ shown }: { shown: FlybyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.slingshot.play.${key}`, o);
  const loss = shown.planet_loss_m_s * 1e21;
  return (
    <Figures
      tiles={[
        { key: "before", label: p("before_tile"), value: shown.before_km_s, digits: 1, unit: "km/s" },
        { key: "after", label: p("after_tile"), value: shown.after_km_s, digits: 1, unit: "km/s" },
        { key: "turn", label: p("turn_tile"), value: shown.hits ? null : shown.turn_deg, digits: 0, unit: "°" },
        {
          key: "nearest",
          label: p("nearest_tile"),
          value: shown.hits ? null : 1000 * Math.round(shown.nearest_km / 1000),
          digits: 0,
          unit: "km",
          note: shown.hits
            ? undefined
            : p("nearest_note", { radii: formatNumber(shown.nearest_km / RADIUS_KM, 1, locale) }),
        },
        { key: "peak", label: p("peak_tile"), value: shown.nearest_km_s, digits: 1, unit: "km/s" },
        {
          key: "planet",
          label: p(loss < 0 ? "planet_gains" : "planet_loses"),
          value: shown.hits ? null : Math.abs(loss),
          digits: 1,
          unit: "10⁻²¹ m/s",
          note: p("planet_note"),
        },
      ]}
    />
  );
}

function SlingshotPlay({ start, preview = false, paused = false }: { start: SlingshotRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [flyby, setFlyby] = useState<Flyby>(start);
  const [clock, setClock] = useState(() => (preview || !startsRunning() ? STILL : -1));
  const shown = useMemo(() => figures(flyby), [flyby]);
  const status = useStatus(shown);
  const share = Math.min(1, clock);

  useFrameLoop(running, (dt) => setClock((was) => (was >= REST ? -1 : was + dt / HALF_S)));

  // A check case's "Set it up": its aim, speed and direction.
  useCheckSetting("slingshot", (setting) => {
    if (preview) return false;
    setFlyby({
      aim_mkm: settingNumber(setting, "aim_mkm", flyby.aim_mkm),
      speed_km_s: settingNumber(setting, "speed_km_s", flyby.speed_km_s),
      angle_deg: settingNumber(setting, "angle_deg", flyby.angle_deg),
    });
    return true;
  });

  const scene = <FlightView flyby={flyby} share={share} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.slingshot.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(-1)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setFlyby(start)}>
            {p("behind")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setFlyby({ ...start, aim_mkm: FRONT_MKM })}>
            {p("front")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart flyby={flyby} shown={shown} share={share} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.slingshot.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SlingshotSliders flyby={flyby} onChange={setFlyby} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SlingshotTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
