import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/mirage";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { LIFT_MOST, MirageBuild, MirageComputed, MirageModel, MirageTrick } from "./mirage-sections";
import { SectionView, type Shown, placed } from "./mirage-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FAN_LEAST,
  FAN_MOST,
  SECOND,
  coinPoints,
  fan,
  figures,
  imageOf,
  type Coin,
  type Mirage,
} from "./simulate/mirage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's coin swings out this far, m, and back in this long, s. */
const PREVIEW = { reach: 0.028, cycle_s: 9 } as const;

function shownOf(m: Mirage, coin: Coin): Shown {
  const points = coinPoints(m, coin);
  const [left, middle, right] = points;
  return {
    points,
    images: [imageOf(m, ...left), imageOf(m, ...middle), imageOf(m, ...right)],
    second: imageOf(m, ...middle, SECOND),
    figures: figures(m, coin),
  };
}

/**
 * The floating image (`experiments.mirage`): two parabolic mirrors face to
 * face, a coin on the lower one and its image in the upper one's hole, the
 * rays traced between them by the browser port (`simulate/mirage.ts`, held to
 * the engine by `simulate.test.ts`). No route.
 */
export function MiragePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mirage;
  const [built, setBuilt] = useState<Mirage | null>(null);
  const [placedCoin, setCoin] = useState<Coin | null>(null);
  const [rays, setRays] = useState(15);
  const mirage: Mirage | null =
    built ?? (data ? { focal_m: data.focal_m, hole_m: data.hole_m, lift_m: data.lift_m } : null);
  const coin = placedCoin ?? data?.coin ?? null;
  return (
    <ExhibitFrame
      exhibit="mirage"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mirage.at.toy")}</p>
          <p>{t("experiments.mirage.at.grasp")}</p>
          <p>{t("experiments.mirage.at.why")}</p>
        </>
      }
      whatHappens={<MirageModel />}
      computed={<MirageComputed />}
      sweetSpot={
        mirage && coin ? (
          <MirageTrick mirage={mirage} coin={coin} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !mirage || !coin ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MiragePlay mirage={mirage} coin={coin} rays={rays} onMirage={setBuilt} onCoin={setCoin} onRays={setRays} />
          <MirageBuild mirage={mirage} coin={coin} onMirage={setBuilt} onCoin={setCoin} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The coin sliding out and back: its image slides the other way, then sinks under the upper mirror. */
export function MiragePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mirage;
  return data ? (
    <MiragePlay
      mirage={{ focal_m: data.focal_m, hole_m: data.hole_m, lift_m: data.lift_m }}
      coin={data.coin}
      rays={15}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

function MiragePlay({
  mirage: m,
  coin,
  rays,
  onMirage,
  onCoin,
  onRays,
  preview = false,
  paused = false,
}: {
  mirage: Mirage;
  coin: Coin;
  rays: number;
  onMirage?: (next: Mirage) => void;
  onCoin?: (next: Coin) => void;
  onRays?: (count: number) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // A check case's "Set it up" takes the whole case here: the toy, the lift and the coin's place.
  useCheckSetting("mirage", (setting) => {
    if (preview) return false;
    const next = {
      focal_m: settingNumber(setting, "focal_m", m.focal_m),
      hole_m: settingNumber(setting, "hole_m", m.hole_m),
      lift_m: settingNumber(setting, "lift_m", m.lift_m),
    };
    onMirage?.(next);
    onCoin?.(placed(next, { ...coin, raised_m: 0 }, settingNumber(setting, "coin_x_m", coin.x_m)));
    return true;
  });
  const [time, setTime] = useState(0);
  // Only a preview runs a clock; on the page the reader moves the coin.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shownCoin = preview ? placed(m, coin, PREVIEW.reach * Math.sin((2 * Math.PI * time) / PREVIEW.cycle_s)) : coin;
  const shown = useMemo(() => shownOf(m, shownCoin), [m, shownCoin]);
  const middle = shown.points[1];
  const drawn = useMemo(() => fan(m, middle[0], middle[1], rays), [m, middle, rays]);
  const fig = shown.figures;
  const cm = (metres: number) => formatNumber(metres * 100, 1, locale);
  const readout = t("experiments.mirage.coin_at", { x: cm(shownCoin.x_m) });
  const scene = (
    <SectionView
      mirage={m}
      coin={shownCoin}
      rays={drawn}
      shown={shown}
      onCoin={preview ? undefined : onCoin}
      readout={readout}
    />
  );
  if (preview) return scene;

  const mm = (metres: number) => formatNumber(Math.abs(metres) * 1000, 1, locale);
  const status =
    fig.above_hole_m === null
      ? t("experiments.mirage.play.none")
      : fig.above_hole_m >= 0
        ? t("experiments.mirage.play.floats", { above: mm(fig.above_hole_m) })
        : t("experiments.mirage.play.sunk", { below: mm(fig.above_hole_m) });
  const second =
    fig.second_above_hole_m === null
      ? null
      : fig.second_above_hole_m >= 0
        ? t("experiments.mirage.play.second_above", { above: mm(fig.second_above_hole_m) })
        : t("experiments.mirage.play.second_below", { below: mm(fig.second_above_hole_m) });
  return (
    <WidgetCard title={t("experiments.mirage.play.title")} hint={t("experiments.mirage.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.mirage.play.lift")}
            unit="cm"
            value={m.lift_m * 100}
            min={0}
            max={LIFT_MOST * m.focal_m * 100}
            step={0.05}
            digits={2}
            hint={t("experiments.mirage.play.lift_hint")}
            onChange={(v) => onMirage?.({ ...m, lift_m: Math.min(LIFT_MOST * m.focal_m, Math.max(0, v / 100)) })}
          />
          <SliderField
            label={t("experiments.mirage.play.rays")}
            unit=""
            value={rays}
            min={FAN_LEAST}
            max={FAN_MOST}
            step={1}
            digits={0}
            hint={t("experiments.mirage.play.rays_hint")}
            onChange={(v) => onRays?.(Math.round(v))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mirage.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {second && <p className="text-sm text-secondary">{second}</p>}
          <Figures
            tiles={[
              {
                key: "coin",
                label: t("experiments.mirage.figures.coin"),
                value: shownCoin.x_m * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "image",
                label: t("experiments.mirage.figures.image"),
                value: fig.image_x_m === null ? null : fig.image_x_m * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "above",
                label: t("experiments.mirage.figures.above"),
                value: fig.above_hole_m === null ? null : fig.above_hole_m * 1000,
                digits: 1,
                unit: "mm",
              },
              {
                key: "size",
                label: t("experiments.mirage.figures.size"),
                value: fig.magnification,
                digits: 2,
              },
              {
                key: "blur",
                label: t("experiments.mirage.figures.blur"),
                value: fig.spread_m === null ? null : fig.spread_m * 1000,
                digits: 3,
                unit: "mm",
              },
              {
                key: "share",
                label: t("experiments.mirage.figures.share"),
                value: fig.share * 100,
                digits: 0,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
