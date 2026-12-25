import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tornado";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_MAX_DEG,
  FIT_HIGH,
  FIT_LOW,
  POWER_MAX_KW,
  POWER_MIN_KW,
  angleDeg,
  figures,
  type Whirl,
} from "./simulate/tornado";
import { SIDE } from "./stage";
import { TornadoComputed, TornadoModel, TornadoTrick } from "./tornado-sections";
import { SideView, TopView, cmText } from "./tornado-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The preview's slats, from radial to 65° and back in this long, s. */
const PREVIEW = { most_deg: 65, period_s: 8 } as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The whirl a check case's setting asks for, the rest as `whirl`. */
function whirlOf(whirl: Whirl, setting: CheckSetting): Whirl {
  return {
    angle_deg: clamp(settingNumber(setting, "angle_deg", whirl.angle_deg), 0, ANGLE_MAX_DEG),
    power_kw: clamp(settingNumber(setting, "power_kw", whirl.power_kw), POWER_MIN_KW, POWER_MAX_KW),
  };
}

/**
 * The fire whirl (`experiments.tornado`): a flame in a ring of slanted slats,
 * from the browser port (`simulate/tornado.ts`, held to the engine by
 * `simulate.test.ts`). No route: the slats and the fire come with the defaults.
 */
export function TornadoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.tornado;
  const [built, setBuilt] = useState<Whirl | null>(null);
  const whirl = built ?? data ?? null;
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="tornado"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tornado.at.ring")}</p>
          <p>{t("experiments.tornado.at.whirl")}</p>
        </>
      }
      whatHappens={<TornadoModel />}
      computed={<TornadoComputed />}
      sweetSpot={whirl ? <TornadoTrick whirl={whirl} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !whirl ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TornadoPlay whirl={whirl} onWhirl={setBuilt} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's fire, the slats turning from radial to 65° and back. */
export function TornadoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.tornado;
  return data ? <TornadoPlay whirl={data} preview paused={paused} /> : <PreviewPending />;
}

function TornadoPlay({
  whirl,
  onWhirl,
  held,
  preview = false,
  paused = false,
}: { whirl: Whirl; onWhirl?: (next: Whirl) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [clock, setClock] = useState(0);
  const { running, setRunning } = useRunning({ preview, paused });
  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": the slats and the fire.
  useCheckSetting("tornado", (setting) => {
    if (preview) return false;
    onWhirl?.(whirlOf(whirl, setting));
    return true;
  });

  const shown: Whirl = preview
    ? { ...whirl, angle_deg: (PREVIEW.most_deg * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.period_s))) / 2 }
    : whirl;
  const side = <SideView whirl={shown} clock={clock} />;
  if (preview) return side;

  return (
    <WidgetCard
      title={t("experiments.tornado.play.title")}
      hint={t("experiments.tornado.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <div className="view-group grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <figure className="space-y-2">
              {side}
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.tornado.play.caption_side")}
              </figcaption>
            </figure>
            <figure className="space-y-2">
              <TopView whirl={whirl} clock={clock} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.tornado.play.caption_top", { angle: formatNumber(whirl.angle_deg, 0, locale) })}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <TornadoControls whirl={whirl} onWhirl={onWhirl} held={held} />
          <TornadoStatus whirl={whirl} held={held} />
          <TornadoTiles whirl={whirl} shown={held?.shown ?? false} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The slats' angle, the measurements' range marked under its track, and the
 *  fire's power. */
function TornadoControls({ whirl, onWhirl, held }: { whirl: Whirl; onWhirl?: (next: Whirl) => void; held?: Held }) {
  const { t } = useTranslation();
  const marks = [FIT_LOW, FIT_HIGH].map((star) => {
    const value = Math.round(angleDeg(star));
    return { value, label: `${value}°` };
  });
  return (
    <>
      <SliderField
        label={t("experiments.tornado.play.angle")}
        unit="°"
        value={whirl.angle_deg}
        min={0}
        max={ANGLE_MAX_DEG}
        step={1}
        digits={0}
        marks={marks}
        hint={t("experiments.tornado.play.angle_hint")}
        onChange={(v) => {
          onWhirl?.({ ...whirl, angle_deg: clamp(v, 0, ANGLE_MAX_DEG) });
          // Tried: the slats turned, the whirl's height is the reader's to see.
          held?.show();
        }}
      />
      <SliderField
        label={t("experiments.tornado.play.power")}
        unit="kW"
        value={whirl.power_kw}
        min={POWER_MIN_KW}
        max={POWER_MAX_KW}
        step={0.1}
        digits={1}
        hint={t("experiments.tornado.play.power_hint")}
        onChange={(v) => onWhirl?.({ ...whirl, power_kw: clamp(v, POWER_MIN_KW, POWER_MAX_KW) })}
      />
    </>
  );
}

/** Whether the swirl makes a whirl, whether the law was measured there, and
 *  the answer, held until the slats turn or the reader asks. */
function TornadoStatus({ whirl, held }: { whirl: Whirl; held?: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(whirl);
  const whirling = f.law_m > f.plain_m;
  return (
    <div className="space-y-1 text-sm">
      <p className="font-medium text-primary" role="status">
        {t(whirling ? "experiments.tornado.play.whirling" : "experiments.tornado.play.weak", {
          circulation: formatNumber(f.circulation_m2_s, 2, locale),
          plain: cmText(f.plain_m, locale),
        })}
      </p>
      {!f.in_fit && <p className="text-secondary">{t("experiments.tornado.play.outside")}</p>}
      {held && (
        <HeldAnswer held={held}>
          <p>
            {t("experiments.tornado.play.answer", {
              flame: cmText(f.flame_m, locale),
              plain: cmText(f.plain_m, locale),
              ratio: formatNumber(f.ratio, 1, locale),
            })}
          </p>
        </HeldAnswer>
      )}
    </div>
  );
}

function TornadoTiles({ whirl, shown }: { whirl: Whirl; shown: boolean }) {
  const { t } = useTranslation();
  const f = figures(whirl);
  return (
    <Figures
      tiles={[
        {
          key: "circulation",
          label: t("experiments.tornado.figures.circulation"),
          value: f.circulation_m2_s,
          digits: 2,
          unit: "m²/s",
        },
        {
          key: "swirl",
          label: t("experiments.tornado.figures.swirl"),
          value: f.core_swirl_m_s,
          digits: 2,
          unit: "m/s",
        },
        { key: "pull", label: t("experiments.tornado.figures.pull"), value: f.core_pull_g, digits: 0, unit: "g" },
        { key: "plain", label: t("experiments.tornado.figures.plain"), value: f.plain_m * 100, digits: 0, unit: "cm" },
        {
          key: "flame",
          label: t("experiments.tornado.figures.flame"),
          value: f.flame_m * 100,
          digits: 0,
          unit: "cm",
          held: !shown,
        },
        {
          key: "ratio",
          label: t("experiments.tornado.figures.ratio"),
          value: f.ratio,
          digits: 2,
          unit: "×",
          held: !shown,
        },
      ]}
    />
  );
}
