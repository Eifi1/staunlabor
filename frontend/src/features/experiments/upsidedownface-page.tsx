import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { UpsidedownfaceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/upsidedownface";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import type { PreviewProps } from "./preview-mode";
import { figures, type Turning, type TurningFigures } from "./simulate/upsidedownface";
import { SIDE } from "./stage";
import { UpsidedownfaceComputed, UpsidedownfaceModel, UpsidedownfaceTrick } from "./upsidedownface-sections";
import { UpsidedownfaceTurn } from "./upsidedownface-turn";
import { FaceView, ModelChart } from "./upsidedownface-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own. */
const CENTRE = [60, 120] as const;
const OVERLAP = [0, 40] as const;
const SPEED = [4, 30] as const;
const DELAY = [0, 1] as const;
/** The preview rests upside down, turns upright, rests there longer and turns back: seconds, and degrees a second. */
const PREVIEW = { below: 1, above: 2, speed: 45 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The face with its eyes and mouth turned over (`experiments.upsidedownface`): the visitor turns it and marks where its
 * expression tips; below, a model of what a late hand adds, from the browser port (`simulate/upsidedownface.ts`, held to the
 * engine by `simulate.test.ts`). No route: the model's start comes with the defaults; the marks stay on the page.
 */
export function UpsidedownfacePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.upsidedownface as UpsidedownfaceRequest | undefined) ?? null;
  const [chosen, setTurning] = useState<Turning | null>(null);
  const turning = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="upsidedownface"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.upsidedownface.at.face")}</p>
          <p>{t("experiments.upsidedownface.at.do")}</p>
          <p>{t("experiments.upsidedownface.at.private")}</p>
        </>
      }
      whatHappens={<UpsidedownfaceModel />}
      computed={<UpsidedownfaceComputed />}
      sweetSpot={<UpsidedownfaceTrick />}
    >
      {defaults.isPending || !turning ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <UpsidedownfaceTurn speed={turning.speed_deg_s} />
          <ModelCard turning={turning} onTurning={setTurning} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The face turning upright and back, for the overview. */
export function UpsidedownfacePreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const { below, above, speed } = PREVIEW;
  const half = 180 / speed;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (below + above + 2 * half)));
  const up = clamp((clock - below) * speed, [0, 180]);
  const back = clamp((clock - below - half - above) * speed, [0, 180]);
  return <FaceView angle={180 - up + back} parts="both" />;
}

/** The model's sentence: where the hand marks the two ways, and what of their distance is the hand's. */
function useModelStatus(turning: Turning, shown: TurningFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (degrees: number) => formatNumber(degrees, 1, locale);
  const values = { apart: n(shown.marked_overlap_deg), hand: n(shown.hand_deg) };
  const real = turning.overlap_deg > 0;
  const key = shown.hand_deg > 0 ? (real ? "both" : "hand_only") : real ? "real_only" : "nothing";
  return t(`experiments.upsidedownface.play.status.${key}`, values);
}

/** Where it tips, how far apart, how fast it turns and how late the hand is, and what follows. */
function ModelControls({
  turning,
  shown,
  onTurning,
}: {
  turning: Turning;
  shown: TurningFigures;
  onTurning: (next: Turning) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upsidedownface.play.${key}`);
  return (
    <>
      <SliderField
        label={p("centre")}
        unit="°"
        value={turning.centre_deg}
        min={CENTRE[0]}
        max={CENTRE[1]}
        step={1}
        digits={0}
        marks={[72, 97]}
        hint={p("centre_hint")}
        onChange={(v) => onTurning({ ...turning, centre_deg: clamp(v, CENTRE) })}
      />
      <SliderField
        label={p("overlap")}
        unit="°"
        value={turning.overlap_deg}
        min={OVERLAP[0]}
        max={OVERLAP[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("overlap_hint")}
        onChange={(v) => onTurning({ ...turning, overlap_deg: clamp(v, OVERLAP) })}
      />
      <SliderField
        label={p("speed")}
        unit="°/s"
        value={turning.speed_deg_s}
        min={SPEED[0]}
        max={SPEED[1]}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onTurning({ ...turning, speed_deg_s: clamp(v, SPEED) })}
      />
      <SliderField
        label={p("delay")}
        unit="s"
        value={turning.delay_s}
        min={DELAY[0]}
        max={DELAY[1]}
        step={0.05}
        digits={2}
        hint={p("delay_hint")}
        onChange={(v) => onTurning({ ...turning, delay_s: clamp(v, DELAY) })}
      />
      <Figures
        tiles={[
          { key: "toward", label: p("marked_toward"), value: shown.marked_toward_deg, digits: 1, unit: "°" },
          { key: "away", label: p("marked_away"), value: shown.marked_away_deg, digits: 1, unit: "°" },
          { key: "apart", label: p("apart"), value: shown.marked_overlap_deg, digits: 1, unit: "°" },
          { key: "hand", label: p("hand"), value: shown.hand_deg, digits: 1, unit: "°" },
          { key: "sweep", label: p("sweep"), value: shown.sweep_s, digits: 0, unit: "s" },
        ]}
      />
    </>
  );
}

/** The model: where the expression tips on the two ways, and where a hand that is late marks it. */
function ModelCard({ turning, onTurning }: { turning: Turning; onTurning: (next: Turning) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.upsidedownface.play.${key}`);
  const shown = useMemo(() => figures(turning), [turning]);
  const status = useModelStatus(turning, shown);

  // A check case's "Set it up"; the two that set the face are the card's above.
  useCheckSetting("upsidedownface", (setting) => {
    if (!("centre_deg" in setting)) return false;
    const n = (key: keyof Turning) => settingNumber(setting, key, turning[key]);
    onTurning({
      centre_deg: n("centre_deg"),
      overlap_deg: n("overlap_deg"),
      speed_deg_s: n("speed_deg_s"),
      delay_s: n("delay_s"),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1" data-no-dock>
            <ModelChart turning={turning} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" aria-live="polite">
            {status}
          </p>
          <ModelControls turning={turning} shown={shown} onTurning={onTurning} />
        </div>
      </div>
    </WidgetCard>
  );
}
