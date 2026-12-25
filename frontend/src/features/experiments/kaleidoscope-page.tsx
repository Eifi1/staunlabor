import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kaleidoscope";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { KaleidoscopeComputed, KaleidoscopeModel, KaleidoscopeTrick } from "./kaleidoscope-sections";
import {
  ANGLE,
  BLOCK_EDGE_DEG,
  BLOCK_STEP_DEG,
  EYE_EDGE_DEG,
  KaleidoscopeView,
  blockAt,
  clamp,
  eyeAt,
  opened,
} from "./kaleidoscope-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { extremes, figures, images, wholeParts, type Hinge } from "./simulate/kaleidoscope";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the mirrors close from 120° to 30° and open again in this long, s. */
const PREVIEW_CYCLE_S = 16;

/**
 * The mirror angle (`experiments.kaleidoscope`): two mirrors hinged on the
 * floor, seen from above, the block between them, its images round the hinge
 * and the eye's sight lines to them, from the browser port
 * (`simulate/kaleidoscope.ts`, held to the engine by `simulate.test.ts`).
 * No route: the hinge comes with the defaults.
 */
export function KaleidoscopePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setHinge] = useState<Hinge | null>(null);
  const hinge = built ?? defaults.data?.kaleidoscope ?? null;
  const held = useHeld();
  const change = (next: Hinge) => {
    setHinge(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="kaleidoscope"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kaleidoscope.at.mirrors")}</p>
          <p>{t("experiments.kaleidoscope.at.close")}</p>
          <p>{t("experiments.kaleidoscope.at.between")}</p>
        </>
      }
      whatHappens={<KaleidoscopeModel />}
      computed={<KaleidoscopeComputed />}
      sweetSpot={<KaleidoscopeTrick />}
    >
      {defaults.isPending || !hinge ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KaleidoscopePlay hinge={hinge} onHinge={change} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The mirrors closing and opening, the images coming and going round the hinge. */
export function KaleidoscopePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.kaleidoscope;
  return data ? <KaleidoscopePlay hinge={data} preview paused={paused} /> : <PreviewPending />;
}

function KaleidoscopePlay({
  hinge,
  onHinge,
  held,
  preview = false,
  paused = false,
}: { hinge: Hinge; onHinge?: (next: Hinge) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [paths, setPaths] = useState(true);
  const [time, setTime] = useState(0);
  // A check case's "Set it up": the case's angle and block, the eye on the middle line.
  useCheckSetting("kaleidoscope", (setting) => {
    if (preview) return false;
    const angle = clamp(settingNumber(setting, "angle_deg", hinge.angle_deg), ANGLE.min, ANGLE.max);
    onHinge?.({
      ...hinge,
      angle_deg: angle,
      block_deg: blockAt(angle, settingNumber(setting, "block_deg", hinge.block_deg)),
      eye_deg: eyeAt(angle, angle / 2),
    });
    return true;
  });
  // Only a preview runs a clock: the mirrors close and open again.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shown: Hinge = useMemo(() => {
    if (!preview) return hinge;
    const angle = 75 + 45 * Math.cos((2 * Math.PI * time) / PREVIEW_CYCLE_S);
    return { ...hinge, angle_deg: angle, block_deg: angle / 3, eye_deg: angle / 2 };
  }, [preview, hinge, time]);
  const found = useMemo(() => images(shown), [shown]);
  const view = <KaleidoscopeView hinge={shown} found={found} paths={paths && !preview} onHinge={onHinge} />;
  if (preview) return view;

  const f = figures(shown, found);
  const whole = wholeParts(shown.angle_deg);
  const [fewest, most] = extremes(shown.angle_deg);
  const status =
    whole !== null && whole % 2 === 0
      ? t("experiments.kaleidoscope.play.even", { count: f.images, parts: whole })
      : whole !== null
        ? t(
            Math.abs(shown.block_deg - shown.angle_deg / 2) < 1e-9
              ? "experiments.kaleidoscope.play.odd_middle"
              : "experiments.kaleidoscope.play.odd",
            { images: f.images, parts: whole },
          )
        : t("experiments.kaleidoscope.play.between", {
            images: f.images,
            parts: formatNumber(f.parts, 2, locale),
            fewest,
            most,
          });
  const seenLine =
    f.seen === f.images
      ? t("experiments.kaleidoscope.play.seen_all")
      : t("experiments.kaleidoscope.play.seen_some", { seen: f.seen });
  const answer = !(held?.shown ?? true);
  return (
    <WidgetCard title={t("experiments.kaleidoscope.play.title")} hint={t("experiments.kaleidoscope.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.kaleidoscope.play.angle")}
            unit="°"
            value={shown.angle_deg}
            min={ANGLE.min}
            max={ANGLE.max}
            step={1}
            digits={0}
            hint={t("experiments.kaleidoscope.play.angle_hint")}
            onChange={(v) => onHinge?.(opened(hinge, v))}
          />
          <SliderField
            label={t("experiments.kaleidoscope.play.block")}
            unit="°"
            value={shown.block_deg}
            min={BLOCK_EDGE_DEG}
            max={shown.angle_deg - BLOCK_EDGE_DEG}
            step={BLOCK_STEP_DEG}
            digits={1}
            hint={t("experiments.kaleidoscope.play.block_hint")}
            onChange={(v) => onHinge?.({ ...hinge, block_deg: blockAt(hinge.angle_deg, v) })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.kaleidoscope.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.kaleidoscope.play.eye")}
            unit="°"
            value={shown.eye_deg}
            min={EYE_EDGE_DEG}
            max={shown.angle_deg - EYE_EDGE_DEG}
            step={1}
            digits={0}
            hint={t("experiments.kaleidoscope.play.eye_hint")}
            onChange={(v) => onHinge?.({ ...hinge, eye_deg: eyeAt(hinge.angle_deg, v) })}
          />
          <Switch
            label={t("experiments.kaleidoscope.play.paths")}
            description={t("experiments.kaleidoscope.play.paths_hint")}
            checked={paths}
            onCheckedChange={setPaths}
          />
          {held ? (
            <HeldAnswer held={held}>
              <div className="space-y-1" role="status">
                <p className="text-sm font-medium text-primary">{status}</p>
                <p className="text-sm text-secondary">{seenLine}</p>
              </div>
            </HeldAnswer>
          ) : null}
          <Figures
            tiles={[
              {
                key: "images",
                label: t("experiments.kaleidoscope.figures.images"),
                value: f.images,
                digits: 0,
                held: answer,
              },
              {
                key: "seen",
                label: t("experiments.kaleidoscope.figures.seen"),
                value: f.seen,
                digits: 0,
                held: answer,
              },
              { key: "parts", label: t("experiments.kaleidoscope.figures.parts"), value: f.parts, digits: 2 },
              {
                key: "most",
                label: t("experiments.kaleidoscope.figures.most"),
                value: f.most_reflections,
                digits: 0,
                held: answer,
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
