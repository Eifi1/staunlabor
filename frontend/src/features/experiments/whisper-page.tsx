import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/whisper";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  SOUNDS,
  fan,
  figures,
  reachM,
  wavelengthM,
  type Dishes,
  type Mouth,
  type SoundName,
  type WhisperFigures,
} from "./simulate/whisper";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { FOCUS, NAMES, WhisperBuild, WhisperComputed, WhisperModel, WhisperTrick } from "./whisper-sections";
import { DishesView, OPEN_HUE, RAY_HUE } from "./whisper-views";

/** The rays drawn from the mouth. */
const RAYS = 15;
/** The speaker plays a level of this many dB at full volume, a tenth of the
 *  swing for every 20 dB less; nothing below the threshold of hearing. */
const LOUDEST_DB = 70;
/** The meter's scale, dB. */
const METER_DB = 80;
/** The preview's mouth swings this far aside, in the reach, and back in this long, s. */
const PREVIEW = { share: 0.24, cycle_s: 8 } as const;

/** The engine's bounds, kept as the reader moves one slider: the depth a
 *  sixteenth to a quarter of the width. */
function fitted(next: Dishes): Dishes {
  const d = next.diameter_m;
  return { ...next, depth_m: Math.min(d / 4, Math.max(d / 16, next.depth_m)) };
}

/** The mouth kept within its reach of the focus. */
function kept(d: Dishes, mouth: Mouth): Mouth {
  const reach = reachM(d);
  const clamp = (v: number) => Math.min(reach, Math.max(-reach, v));
  return { forward_m: clamp(mouth.forward_m), aside_m: clamp(mouth.aside_m) };
}

/**
 * The whispering dishes (`experiments.whisper`): two dishes facing each
 * other far apart, the mouth at one focus and the ear at the other; the rays,
 * the aim and the levels from the browser port (`simulate/whisper.ts`, held to
 * the engine by `simulate.test.ts`). No route.
 */
export function WhisperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.whisper as Dishes | undefined) ?? null;
  const [built, setBuilt] = useState<Dishes | null>(null);
  const dishes = built ?? start;
  const build = (next: Dishes) => setBuilt(fitted(next));
  return (
    <ExhibitFrame
      exhibit="whisper"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whisper.at.dishes")}</p>
          <p>{t("experiments.whisper.at.whisper")}</p>
        </>
      }
      whatHappens={<WhisperModel />}
      computed={<WhisperComputed />}
      sweetSpot={
        dishes ? <WhisperTrick dishes={dishes} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !dishes ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WhisperPlay dishes={dishes} onDishes={build} />
          <WhisperBuild dishes={dishes} onDishes={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The mouth swaying across the focus, a whisper: its rays gather at the far
 *  focus and swing off the far dish. */
export function WhisperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const dishes = defaults.data?.whisper as Dishes | undefined;
  return dishes ? <WhisperPlay dishes={dishes} preview paused={paused} /> : <PreviewPending />;
}

/** The levels at the far ear, realistically and ideally, with the dishes and
 *  without, as bars on a scale from the threshold of hearing up. */
function LevelMeter({ shown, standing }: { shown: WhisperFigures; standing: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = 340;
  const left = 132;
  const span = width - left - 40;
  const at = (db: number) => left + (Math.min(METER_DB, Math.max(0, db)) / METER_DB) * span;
  const db = (v: number) => `${formatNumber(v, 1, locale)} dB`;
  const m = (key: string) => t(`experiments.whisper.meter.${key}`);
  const rows = [
    { key: "real_with", value: shown.real_with_db, colour: hue(RAY_HUE), dim: !standing },
    { key: "real_open", value: shown.real_open_db, colour: hue(OPEN_HUE), dim: false },
    { key: "ideal_with", value: shown.with_db, colour: hue(RAY_HUE), dim: true },
    { key: "ideal_open", value: shown.open_db, colour: hue(OPEN_HUE), dim: true },
  ];
  const bottom = 8 + 24 * rows.length;
  return (
    <svg
      viewBox={`0 0 ${width} ${bottom + 18}`}
      role="img"
      aria-label={t("experiments.whisper.meter.view", {
        real_with: db(shown.real_with_db),
        real_open: db(shown.real_open_db),
        ideal_with: db(shown.with_db),
        ideal_open: db(shown.open_db),
      })}
      className="mx-auto w-full max-w-sm text-muted"
    >
      {[0, 20, 40, 60, 80].map((v) => (
        <g key={v}>
          <line x1={at(v)} y1={4} x2={at(v)} y2={bottom} stroke="currentColor" strokeOpacity={0.25} />
          <text x={at(v)} y={bottom + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {v}
          </text>
        </g>
      ))}
      {rows.map((row, i) => (
        <g key={row.key}>
          <text x={0} y={20 + 24 * i} fontSize={10} className="fill-current">
            {m(row.key)}
          </text>
          <rect
            x={left}
            y={8 + 24 * i}
            width={Math.max(0, at(row.value) - left)}
            height={16}
            fill={row.colour}
            fillOpacity={row.dim ? 0.35 : 0.85}
          />
          <text x={at(row.value) + 4} y={20 + 24 * i} fontSize={10} className="fill-current">
            {formatNumber(row.value, 1, locale)}
          </text>
        </g>
      ))}
      <text x={width} y={bottom + 12} fontSize={9} textAnchor="end" className="fill-current">
        dB
      </text>
    </svg>
  );
}

function WhisperPlay({
  dishes: d,
  onDishes,
  preview = false,
  paused = false,
}: {
  dishes: Dishes;
  onDishes?: (next: Dishes) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [name, setName] = useState<SoundName>("whisper");
  const [standing, setStanding] = useState(true);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [time, setTime] = useState(0);
  const held = useHeld();
  // The page opens on the whisper, the dishes standing: heard already.
  const heard = useRef(new Set<SoundName>(["whisper"]));

  // The mouth's place is the play card's own, so a drag redraws the card and
  // not the page's equations and charts; kept within the reach of the dishes
  // as they are built.
  const [placed, setPlaced] = useState<Mouth>(FOCUS);
  const onMouth = (next: Mouth) => setPlaced(kept(d, next));
  // Only a preview runs a clock; on the page the reader moves the mouth.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => (s + dt) % PREVIEW.cycle_s));
  const mouth: Mouth = useMemo(
    () =>
      preview
        ? { forward_m: 0, aside_m: PREVIEW.share * reachM(d) * Math.sin((2 * Math.PI * time) / PREVIEW.cycle_s) }
        : kept(d, placed),
    [preview, placed, d, time],
  );

  /** Notes a sound heard with the dishes standing: once the whisper and the
   *  hum have both been heard, the answer is out. */
  const hear = (next: SoundName, up: boolean) => {
    if (!up) return;
    heard.current.add(next);
    if (heard.current.has("whisper") && heard.current.has("hum")) held.show();
  };

  // A check case's "Set it up": the dishes, the distance, the sound, the mouth.
  useCheckSetting("whisper", (setting) => {
    if (preview) return false;
    onDishes?.({
      diameter_m: settingNumber(setting, "diameter_m", d.diameter_m),
      depth_m: settingNumber(setting, "depth_m", d.depth_m),
      efficiency: settingNumber(setting, "efficiency", d.efficiency),
      distance_m: settingNumber(setting, "distance_m", d.distance_m),
    });
    const next = typeof setting.sound === "string" && setting.sound in SOUNDS ? (setting.sound as SoundName) : name;
    setName(next);
    setStanding(true);
    setPlaced({
      forward_m: settingNumber(setting, "forward_m", 0),
      aside_m: settingNumber(setting, "aside_m", 0),
    });
    return true;
  });

  const shown = useMemo(() => figures(d, name, mouth), [d, name, mouth]);
  // The answer: both sounds from the focus, at the distance set.
  const verdict = useMemo(() => ({ whisper: figures(d, "whisper", FOCUS), hum: figures(d, "hum", FOCUS) }), [d]);
  const drawn = useMemo(() => fan(d, mouth, RAYS), [d, mouth]);
  // The speaker plays the realistic estimate.
  const level = standing ? shown.real_with_db : shown.real_open_db;
  const tones = useGlidingTones(
    soundOn && !preview,
    [{ hz: SOUNDS[name][0], level: level > 0 ? Math.min(1, 10 ** ((level - LOUDEST_DB) / 20)) : 0 }],
    volume / 100,
  );
  const cm = (metres: number) => formatNumber(metres * 100, 1, locale);
  const readout = t("experiments.whisper.mouth_at", { aside: cm(mouth.aside_m), forward: cm(mouth.forward_m) });
  const view = (
    <DishesView
      dishes={d}
      mouth={mouth}
      name={name}
      rays={drawn}
      standing={standing}
      readout={readout}
      onMouth={preview ? undefined : onMouth}
    />
  );
  if (preview) return view;

  const db = (v: number) => formatNumber(v, 1, locale);
  const reach = reachM(d);
  const [hz, atMouth] = SOUNDS[name];
  const { whisper, hum } = verdict;
  return (
    <WidgetCard title={t("experiments.whisper.play.title")} hint={t("experiments.whisper.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={t("experiments.whisper.play.sound")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={name}
            onChange={(v: SoundName) => {
              setName(v);
              hear(v, standing);
            }}
            options={NAMES.map((n) => ({ value: n, label: t(`experiments.whisper.play.sounds.${n}`) }))}
          />
          <p className="text-sm text-secondary">
            {t("experiments.whisper.play.sound_is", {
              hz: formatNumber(hz, 0, locale),
              level: formatNumber(atMouth, 0, locale),
              wave: cm(wavelengthM(hz)),
            })}
          </p>
          <SliderField
            label={t("experiments.whisper.play.distance")}
            unit="m"
            value={d.distance_m}
            min={5}
            max={100}
            step={1}
            digits={0}
            hint={t("experiments.whisper.play.distance_hint")}
            onChange={(v) => onDishes?.({ ...d, distance_m: Math.min(100, Math.max(5, v)) })}
          />
          <Switch
            label={t("experiments.whisper.play.dishes")}
            description={t("experiments.whisper.play.dishes_hint")}
            checked={standing}
            onCheckedChange={(on) => {
              setStanding(on);
              hear(name, on);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.whisper.play.caption")}
            </figcaption>
          </figure>
          <LevelMeter shown={shown} standing={standing} />
          <p className="text-sm font-medium text-primary" role="status">
            {standing
              ? t("experiments.whisper.play.status_on", {
                  real: db(shown.real_with_db),
                  ideal: db(shown.with_db),
                  real_open: db(shown.real_open_db),
                })
              : t("experiments.whisper.play.status_off", {
                  real_open: db(shown.real_open_db),
                  ideal_open: db(shown.open_db),
                })}
            {shown.real_open_db < 0 ? ` ${t("experiments.whisper.play.below")}` : ""}
            {standing && shown.caught === 0 ? ` ${t("experiments.whisper.play.missed")}` : ""}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.whisper.play.aside")}
            unit="cm"
            value={mouth.aside_m * 100}
            min={-reach * 100}
            max={reach * 100}
            step={0.1}
            digits={1}
            hint={t("experiments.whisper.play.aside_hint")}
            onChange={(v) => onMouth({ ...mouth, aside_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.whisper.play.forward")}
            unit="cm"
            value={mouth.forward_m * 100}
            min={-reach * 100}
            max={reach * 100}
            step={0.1}
            digits={1}
            hint={t("experiments.whisper.play.forward_hint")}
            onChange={(v) => onMouth({ ...mouth, forward_m: v / 100 })}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.whisper.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.whisper.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <WhisperTiles shown={shown} dishes={d} />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">
          {t("experiments.whisper.play.verdict", {
            whisper: db(whisper.real_with_db),
            whisper_ideal: db(whisper.with_db),
            hum: db(hum.real_with_db),
            hum_ideal: db(hum.with_db),
            quieter: formatNumber(SOUNDS.hum[1] - SOUNDS.whisper[1], 0, locale),
            gain_whisper: db(whisper.gain_db),
            gain_hum: db(hum.gain_db),
          })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}

/** The levels at the ear, with and without the dishes, estimated and ideal; and where the estimate loses against the ideal. */
function WhisperTiles({ shown, dishes: d }: { shown: WhisperFigures; dishes: Dishes }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <Figures
        tiles={[
          {
            key: "real_with",
            label: t("experiments.whisper.figures.real_with"),
            value: shown.real_with_db,
            digits: 1,
            unit: "dB",
          },
          {
            key: "with",
            label: t("experiments.whisper.figures.with"),
            value: shown.with_db,
            digits: 1,
            unit: "dB",
          },
          {
            key: "real_open",
            label: t("experiments.whisper.figures.real_open"),
            value: shown.real_open_db,
            digits: 1,
            unit: "dB",
          },
          {
            key: "open",
            label: t("experiments.whisper.figures.open"),
            value: shown.open_db,
            digits: 1,
            unit: "dB",
          },
          { key: "aim", label: t("experiments.whisper.figures.aim"), value: shown.aim_db, digits: 1, unit: "dB" },
          {
            key: "caught",
            label: t("experiments.whisper.figures.caught"),
            value: shown.caught * 100,
            digits: 0,
            unit: "%",
          },
        ]}
      />
      <Figures
        title={t("experiments.whisper.figures.losses")}
        tiles={[
          {
            key: "point",
            label: t("experiments.whisper.figures.loss_point", {
              point: formatNumber(shown.point_efficiency, 2, locale),
              ideal: formatNumber(d.efficiency, 2, locale),
            }),
            value: 20 * Math.log10(shown.point_efficiency / d.efficiency),
            digits: 1,
            unit: "dB",
          },
          {
            key: "ear",
            label: t("experiments.whisper.figures.loss_ear"),
            value: shown.ear_db,
            digits: 1,
            unit: "dB",
          },
          {
            key: "air",
            label: t("experiments.whisper.figures.loss_air"),
            value: -shown.air_db,
            digits: 1,
            unit: "dB",
          },
        ]}
      />
    </>
  );
}
