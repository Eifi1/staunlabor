import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwinkleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twinkle";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALTITUDES_DEG,
  APERTURES_M,
  FRIEDS_M,
  SIZES_ARCSEC,
  figures,
  waves,
  type Setup,
  type TwinkleFigures,
} from "./simulate/twinkle";
import { SIDE } from "./stage";
import { TwinkleComputed, TwinkleModel, TwinkleTrick } from "./twinkle-sections";
import { BODIES, LightChart, SkyView, percentDigits, sizeDigits, widthDigits } from "./twinkle-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The page shows everything a hundred times slower than it is, and always the same stretch of air. */
const SLOWER = 100;
const SEED = 1;
/** From this share of the star's fluctuation on, a disc twinkles like a star. */
const ALIKE = 0.9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Why stars twinkle and planets do not (`experiments.twinkle`): a star and a disc through the same
 * layer of restless air, the pattern each throws on the ground and the light that falls into the
 * eye, from the browser port (`simulate/twinkle.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function TwinklePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twinkle as TwinkleRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twinkle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twinkle.at.sky")}</p>
          <p>{t("experiments.twinkle.at.page")}</p>
        </>
      }
      whatHappens={<TwinkleModel />}
      computed={<TwinkleComputed />}
      sweetSpot={<TwinkleTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwinklePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The star dancing beside a steady Jupiter, for the overview. */
export function TwinklePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twinkle as TwinkleRequest | undefined;
  return start ? <TwinklePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the disc compares with the star, and whether the formula still holds. */
function useStatus(shown: TwinkleFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (share: number) => formatNumber(100 * share, percentDigits(share), locale);
  const cm = (metres: number) => formatNumber(100 * metres, widthDigits(metres), locale);
  // Through a wide mirror a disc of several patches varies as the star does, too: no "only" there.
  const key = shown.disc > ALIKE * shown.star && shown.width_m < shown.patch_m ? "alike" : "calmer";
  const said = t(`experiments.twinkle.play.status.${key}`, {
    width: cm(shown.width_m),
    patch: cm(shown.patch_m),
    disc: percent(shown.disc),
    star: percent(shown.star),
  });
  return shown.weak ? said : `${said} ${t("experiments.twinkle.play.status.strong")}`;
}

/** The disc, its height in the sky, the opening and the air. */
function TwinkleSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twinkle.play.${key}`);
  const opening = 100 * setup.aperture_m;
  return (
    <>
      <SliderField
        label={p("size")}
        unit="″"
        value={setup.size_arcsec}
        min={SIZES_ARCSEC[0]}
        max={SIZES_ARCSEC[1]}
        step={0.1}
        digits={sizeDigits(setup.size_arcsec)}
        log
        marks={BODIES.map((body) => body.size)}
        hint={p("size_hint")}
        onChange={(v) => onChange({ size_arcsec: clamp(v, SIZES_ARCSEC) })}
      />
      <SliderField
        label={p("altitude")}
        unit="°"
        value={setup.altitude_deg}
        min={ALTITUDES_DEG[0]}
        max={ALTITUDES_DEG[1]}
        step={1}
        digits={0}
        hint={p("altitude_hint")}
        onChange={(v) => onChange({ altitude_deg: clamp(v, ALTITUDES_DEG) })}
      />
      <SliderField
        label={p("aperture")}
        unit="cm"
        value={opening}
        min={100 * APERTURES_M[0]}
        max={100 * APERTURES_M[1]}
        step={0.1}
        digits={opening < 10 ? 1 : 0}
        log
        marks={[0.6]}
        hint={p("aperture_hint")}
        onChange={(v) => onChange({ aperture_m: clamp(v / 100, APERTURES_M) })}
      />
      <SliderField
        label={p("fried")}
        unit="cm"
        value={100 * setup.fried_m}
        min={100 * FRIEDS_M[0]}
        max={100 * FRIEDS_M[1]}
        step={1}
        digits={0}
        hint={p("fried_hint")}
        onChange={(v) => onChange({ fried_m: clamp(v / 100, FRIEDS_M) })}
      />
    </>
  );
}

function TwinkleTiles({ shown }: { shown: TwinkleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twinkle.play.${key}`);
  const share = (key: string, value: number) => ({
    key,
    label: p(key),
    value: 100 * value,
    digits: percentDigits(value),
    unit: "%",
  });
  const cm = (key: string, metres: number) => ({
    key,
    label: p(key),
    value: 100 * metres,
    digits: widthDigits(metres),
    unit: "cm",
  });
  return (
    <Figures
      tiles={[
        share("star", shown.star),
        share("disc", shown.disc),
        cm("patch", shown.patch_m),
        cm("width", shown.width_m),
        { key: "distance", label: p("distance"), value: shown.distance_m / 1000, digits: 1, unit: "km" },
      ]}
    />
  );
}

function TwinklePlay({ start, preview = false, paused = false }: { start: TwinkleRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [timeS, setTimeS] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const pattern = useMemo(() => waves(setup, SEED), [setup]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => setTimeS((time) => time + dt / SLOWER));

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its disc, height, opening and air.
  useCheckSetting("twinkle", (setting) => {
    if (preview) return false;
    change({
      size_arcsec: settingNumber(setting, "size_arcsec", setup.size_arcsec),
      altitude_deg: settingNumber(setting, "altitude_deg", setup.altitude_deg),
      aperture_m: settingNumber(setting, "aperture_m", setup.aperture_m),
      fried_m: settingNumber(setting, "fried_m", setup.fried_m),
    });
    return true;
  });

  const scene = <SkyView setup={setup} shown={shown} pattern={pattern} timeS={timeS} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.twinkle.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setTimeS(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {BODIES.map((body) => (
            <Button key={body.key} variant="secondary" size="sm" onClick={() => change({ size_arcsec: body.size })}>
              {t(`experiments.twinkle.bodies.${body.key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LightChart pattern={pattern} timeS={timeS} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twinkle.curve.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TwinkleSliders setup={setup} onChange={change} />
          <TwinkleTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
