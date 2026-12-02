import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useFrameLoop } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FAN_LEAST,
  FAN_MOST,
  FIRST,
  REACH,
  SECOND,
  bottomY,
  coinPoints,
  fan,
  figures,
  heightM,
  holeRimY,
  imageOf,
  mirrorImageY,
  rimM,
  topY,
  type Coin,
  type Image,
  type Mirage,
  type MirageFigures,
  type Point,
  type Ray,
} from "./simulate/mirage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The dark of the room the light exhibits are drawn in, both themes alike. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const MIRROR = "#e4e8ef";
/** The coin's two halves, so the image shows it turned round. */
const COIN_LEFT = "#f0c24b";
const COIN_RIGHT = "#b5652b";
/** The rays by their way: to the image, straight out, to the second image, lost. */
const RAY = { image: "#ffe08a", straight: "#8b93a3", second: "#7fd1ff", other: "#e07a5f" } as const;
/** The drawing: its width, and the heights it shows, in the focal length. */
const VIEW = { width: 400, above: 1.95, below: 0.24, margin: 1.06 } as const;
/** A ray out through the hole drawn on this far, in the focal length. */
const OUT_DRAWN = 0.6;
/** The lift's slider, in the focal length; the chart's points over it. */
const LIFT_MOST = 0.5;
const CHART_POINTS = 41;
/** The coin moves by this much a key press, m. */
const KEY_STEP_M = 0.001;
/** The preview's coin swings out this far, m, and back in this long, s. */
const PREVIEW = { reach: 0.028, cycle_s: 9 } as const;
const FIRST_HUE = 0;
const MIRROR_HUE = 3;
const SECOND_HUE = 1;

interface Shown {
  points: [Point, Point, Point];
  /** The images of the coin's left edge, middle and right edge. */
  images: [Image | null, Image | null, Image | null];
  second: Image | null;
  figures: MirageFigures;
}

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

/** The coin moved to `x`, kept on the mirror as wide as it is. */
function placed(m: Mirage, coin: Coin, x: number): Coin {
  const most = REACH * rimM(m) - coin.width_m / 2;
  return { ...coin, x_m: Math.min(most, Math.max(-most, x)) };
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

/** The two mirrors in section, the coin, its fan of rays and its image. */
function SectionView({
  mirage: m,
  coin,
  rays,
  shown,
  onCoin,
  readout,
}: {
  mirage: Mirage;
  coin: Coin;
  rays: Ray[];
  shown: Shown;
  onCoin?: (coin: Coin) => void;
  readout: string;
}) {
  const { t } = useTranslation();
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const f = m.focal_m;
  const w = rimM(m);
  // The scale is the build's, not the lift's: the drawing stays put while the mirror rises.
  const scale = VIEW.width / (2 * w * VIEW.margin);
  const height = scale * f * (VIEW.above + VIEW.below);
  const at = (x: number, y: number): [number, number] => [VIEW.width / 2 + scale * x, scale * (f * VIEW.above - y)];
  const line = (points: [number, number][]) => points.map((p) => p.join(",")).join(" ");
  const steps = 60;
  const bottom = Array.from({ length: steps + 1 }, (_, i) =>
    at(-w + (2 * w * i) / steps, bottomY(m, -w + (2 * w * i) / steps)),
  );
  const hole = m.hole_m / 2;
  const topSide = (side: number) =>
    Array.from({ length: steps / 2 + 1 }, (_, i) => {
      const x = side * (hole + ((w - hole) * i) / (steps / 2));
      return at(x, topY(m, x));
    });
  const [left, middle, right] = shown.points;
  const [imgLeft, imgMiddle, imgRight] = shown.images;
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onCoin) return;
    onCoin(placed(m, coin, (p[0] - VIEW.width / 2) / scale));
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 * KEY_STEP_M : KEY_STEP_M;
    const move = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    if (!move || !onCoin) return;
    e.preventDefault();
    onCoin(placed(m, coin, Math.round((coin.x_m + move) * 1e4) / 1e4));
  };
  const colour = (ray: Ray) =>
    ray.end !== "hole"
      ? RAY.other
      : ray.reflections === 0
        ? RAY.straight
        : ray.reflections === FIRST
          ? RAY.image
          : ray.reflections === SECOND
            ? RAY.second
            : RAY.other;
  const [lx, ly] = at(...left);
  const [mx, my] = at(...middle);
  const [rx, ry] = at(...right);
  const [hx, hy] = at(hole, holeRimY(m));
  const [gx] = at(-hole, holeRimY(m));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      // A group while the coin in it is a slider: an image's parts are hidden from a screen reader.
      role={onCoin ? "group" : "img"}
      aria-label={t("experiments.mirage.section_view")}
      className={`w-full select-none rounded-lg border border-subtle ${held ? "cursor-grabbing" : ""}`}
      style={{ background: ROOM }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="mirage-room">
          <rect width={VIEW.width} height={height} />
        </clipPath>
      </defs>
      <g clipPath="url(#mirage-room)" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {rays.map((ray) => {
          const points = ray.xs.map((x, i) => at(x, ray.ys[i]));
          const n = ray.xs.length - 1;
          const reach = ray.end === "trapped" ? 0 : OUT_DRAWN * f;
          points.push(at(ray.xs[n] + reach * ray.out[0], ray.ys[n] + reach * ray.out[1]));
          const c = colour(ray);
          return (
            <polyline
              key={ray.angle_rad}
              points={line(points)}
              stroke={c}
              strokeOpacity={c === RAY.image ? 0.8 : 0.4}
              strokeWidth={1}
            />
          );
        })}
        {/* The mirrors: the lower whole, the upper with its hole. */}
        <polyline points={line(bottom)} stroke={MIRROR} strokeWidth={3} />
        <polyline points={line(topSide(-1))} stroke={MIRROR} strokeWidth={3} />
        <polyline points={line(topSide(1))} stroke={MIRROR} strokeWidth={3} />
        <line x1={gx} y1={hy - 10} x2={gx} y2={hy + 4} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 2" />
        <line x1={hx} y1={hy - 10} x2={hx} y2={hy + 4} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 2" />
        {/* The image: the coin's halves where they are seen, turned round. */}
        {imgLeft && imgMiddle && imgRight ? (
          <g strokeWidth={4} strokeOpacity={0.85}>
            <line
              x1={at(imgLeft.x, imgLeft.y)[0]}
              y1={at(imgLeft.x, imgLeft.y)[1]}
              x2={at(imgMiddle.x, imgMiddle.y)[0]}
              y2={at(imgMiddle.x, imgMiddle.y)[1]}
              stroke={COIN_LEFT}
            />
            <line
              x1={at(imgMiddle.x, imgMiddle.y)[0]}
              y1={at(imgMiddle.x, imgMiddle.y)[1]}
              x2={at(imgRight.x, imgRight.y)[0]}
              y2={at(imgRight.x, imgRight.y)[1]}
              stroke={COIN_RIGHT}
            />
          </g>
        ) : (
          imgMiddle && (
            <circle
              cx={at(imgMiddle.x, imgMiddle.y)[0]}
              cy={at(imgMiddle.x, imgMiddle.y)[1]}
              r={3}
              fill={COIN_LEFT}
              fillOpacity={0.85}
            />
          )
        )}
        {shown.second && (
          <circle
            cx={at(shown.second.x, shown.second.y)[0]}
            cy={at(shown.second.x, shown.second.y)[1]}
            r={4}
            fill="none"
            stroke={RAY.second}
            strokeWidth={1.5}
          />
        )}
        {imgMiddle && (
          <text
            x={at(imgMiddle.x, imgMiddle.y)[0]}
            y={at(imgMiddle.x, imgMiddle.y)[1] - 10}
            fill={INK}
            fontSize={10}
            textAnchor="middle"
          >
            {t("experiments.mirage.play.image_label")}
          </text>
        )}
      </g>
      {/* The coin, the handle the hand drags. */}
      <g
        role={onCoin ? "slider" : undefined}
        tabIndex={onCoin ? 0 : undefined}
        aria-label={onCoin ? t("experiments.mirage.coin") : undefined}
        aria-valuetext={onCoin ? readout : undefined}
        aria-valuenow={onCoin ? Math.round(coin.x_m * 1000) : undefined}
        aria-valuemin={onCoin ? Math.round(-(REACH * rimM(m) - coin.width_m / 2) * 1000) : undefined}
        aria-valuemax={onCoin ? Math.round((REACH * rimM(m) - coin.width_m / 2) * 1000) : undefined}
        className={onCoin && !held ? "cursor-grab outline-none" : "outline-none"}
        ref={onCoin ? holdTouch : undefined}
        onKeyDown={keys}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onCoin || !svg) return;
          e.stopPropagation();
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
      >
        <rect x={lx - 10} y={Math.min(ly, ry) - 18} width={rx - lx + 20} height={30} fill="transparent" />
        {coin.raised_m > 0 && (
          <line
            x1={mx}
            y1={my}
            x2={mx}
            y2={at(middle[0], bottomY(m, middle[0]))[1]}
            stroke={INK}
            strokeOpacity={0.5}
            strokeWidth={2}
          />
        )}
        <line x1={lx} y1={ly} x2={mx} y2={my} stroke={COIN_LEFT} strokeWidth={4} />
        <line x1={mx} y1={my} x2={rx} y2={ry} stroke={COIN_RIGHT} strokeWidth={4} />
        <text x={mx} y={Math.max(ly, ry) + 14} fill={INK} fontSize={10} textAnchor="middle">
          {t("experiments.mirage.play.coin_label")}
        </text>
      </g>
    </svg>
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

function MirageBuild({
  mirage: m,
  coin,
  onMirage,
  onCoin,
}: {
  mirage: Mirage;
  coin: Coin;
  onMirage: (next: Mirage) => void;
  onCoin: (next: Coin) => void;
}) {
  const { t } = useTranslation();
  const f = m.focal_m;
  const paraxial = mirrorImageY(m, coinPoints(m, coin)[1][1]);
  return (
    <WidgetCard title={t("experiments.mirage.change.title")} hint={t("experiments.mirage.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.mirage.change.hole")}
          unit="cm"
          value={m.hole_m * 100}
          min={Math.ceil(100 * f) / 10}
          max={Math.floor(1500 * f) / 10}
          step={0.1}
          digits={1}
          hint={t("experiments.mirage.change.hole_hint")}
          onChange={(v) => onMirage({ ...m, hole_m: Math.min(1.5 * f, Math.max(0.1 * f, v / 100)) })}
        />
        <SliderField
          label={t("experiments.mirage.change.width")}
          unit="mm"
          value={coin.width_m * 1000}
          min={5}
          max={Math.floor(500 * f)}
          step={0.5}
          digits={1}
          hint={t("experiments.mirage.change.width_hint")}
          onChange={(v) => {
            const width = Math.min(f / 2, Math.max(0.005, v / 1000));
            onCoin(placed(m, { ...coin, width_m: width }, coin.x_m));
          }}
        />
        <SliderField
          label={t("experiments.mirage.change.stand")}
          unit="cm"
          value={coin.raised_m * 100}
          min={0}
          max={Math.floor(50 * f * 10) / 10}
          step={0.1}
          digits={1}
          hint={t("experiments.mirage.change.stand_hint")}
          onChange={(v) => onCoin({ ...coin, raised_m: Math.min(f / 2, Math.max(0, v / 100)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "width",
            label: t("experiments.mirage.figures.width"),
            value: 2 * rimM(m) * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "height",
            label: t("experiments.mirage.figures.height"),
            value: heightM(m) * 100,
            digits: 2,
            unit: "cm",
          },
          {
            key: "mirror",
            label: t("experiments.mirage.figures.mirror"),
            value: paraxial === null ? null : (paraxial - holeRimY(m)) * 1000,
            digits: 1,
            unit: "mm",
          },
        ]}
      />
    </WidgetCard>
  );
}

function MirageModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.mirage.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.mirage.model.intro")}</p>
      <Equation
        tex={String.raw`y = \frac{x^2}{4f}, \qquad y = d - \frac{x^2}{4f}, \qquad d = f`}
        reads={t("experiments.mirage.model.mirrors")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{c^2}{16\,h}`}
        reads={t("experiments.mirage.model.chord")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\vec u\,' = \vec u - 2\,(\vec u\cdot\vec n)\,\vec n`}
        reads={t("experiments.mirage.model.reflection")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "1" },
          { tex: String.raw`\vec u\,'`, meaning: s("u_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{1}{s} + \frac{1}{s'} = \frac{1}{f}`}
        reads={t("experiments.mirage.model.mirror_equation")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "s'", meaning: s("s_image"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The image's height over the hole's edge as the upper mirror rises: traced, by the mirror equation, and the second image. */
function MirageTrick({ mirage: m, coin }: { mirage: Mirage; coin: Coin }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { focal_m: focal, hole_m: hole } = m;
  const { width_m: width, raised_m: raised } = coin;
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS }, (_, k) => {
        const lifted: Mirage = { focal_m: focal, hole_m: hole, lift_m: (LIFT_MOST * focal * k) / (CHART_POINTS - 1) };
        const middle = coinPoints(lifted, { x_m: 0, width_m: width, raised_m: raised })[1];
        const rim = holeRimY(lifted);
        const first = imageOf(lifted, ...middle);
        const second = imageOf(lifted, ...middle, SECOND);
        const paraxial = mirrorImageY(lifted, middle[1]);
        return {
          lift: lifted.lift_m * 100,
          first: first ? (first.y - rim) * 1000 : null,
          mirror: paraxial === null ? null : (paraxial - rim) * 1000,
          second: second ? (second.y - rim) * 1000 : null,
        };
      }),
    [focal, hole, width, raised],
  );
  return (
    <>
      <p>{t("experiments.mirage.sweet.focus")}</p>
      <p>{t("experiments.mirage.sweet.distance")}</p>
      <p className="text-sm text-secondary">{t("experiments.mirage.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "first", label: t("experiments.mirage.chart.first"), color: hue(FIRST_HUE) },
          { key: "mirror", label: t("experiments.mirage.chart.mirror"), color: hue(MIRROR_HUE), dashed: true },
          { key: "second", label: t("experiments.mirage.chart.second"), color: hue(SECOND_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mirage.chart.above")} (mm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "lift",
          title: `${t("experiments.mirage.chart.lift")} (cm)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </>
  );
}

function MirageComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.mirage.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("image")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
