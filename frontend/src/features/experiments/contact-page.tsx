import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LoadingState,
  StaticLegend,
  ToggleGroup,
  seriesLegendEntries,
  useFrameLoop,
  RestartButton,
  RunPauseButton,
} from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ContactTableRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ICE_SPAN_S,
  MATERIAL_NAMES,
  depthM,
  effusivity,
  fingerC,
  fingerHeatJM2,
  meltTimeS,
  meltedM,
  meltedShare,
  type MaterialName,
} from "./simulate/contact";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

type ContactTable = ContactTableRequest;

/** The page's clock, faster than real time: the aluminium's cube is gone in some four and a half minutes. */
const SPEEDS = [1, 10, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock: the aluminium's cube half gone after three seconds. */
const PREVIEW_SPEED = 20;
/** How long the preview holds the empty aluminium before laying new cubes, s. */
const PREVIEW_HOLD_S = 1.5;
/** The ice chart's rows: every 5 s of the ten minutes. */
const ICE_STEP_S = 5;
/** The trick's chart: the fingertip's first five seconds, every tenth. */
const TOUCH_SPAN_S = 5;

/** The blocks' colours, the same in light and dark: what each material looks like. */
const BLOCK_FILL: Record<MaterialName, string> = {
  aluminium: "#c3cad1",
  steel: "#7f8a95",
  glass: "#a9d8e4",
  plastic: "#ece6d2",
  wood: "#b4804c",
  foam: "#f6f3ea",
};
const SKIN_FILL = "#e8b796";
const SKIN_LINE = "#9c6a52";
const ICE_FILL = "#dff3fb";
const WATER_FILL = "#7fb8e0";
const MERCURY = "#d64541";

/** A temperature as a colour, blue at 10 °C to red at 40 °C: the fingertip as warm as it is. */
function warmth(c: number): string {
  const f = Math.min(1, Math.max(0, (c - 10) / 30));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * f);
  return `rgb(${mix(70, 220)}, ${mix(130, 90)}, ${mix(220, 60)})`;
}

const cm = (m: number) => m * 100;
const mm = (m: number) => m * 1000;
/** J/m² as J/cm²: a fingertip touches about a square centimetre. */
const perCm2 = (jM2: number) => jM2 / 1e4;

/** A setting's block, if it names one of the exhibit's. */
function blockOf(setting: CheckSetting, key: string): MaterialName | null {
  const name = setting[key];
  return typeof name === "string" && (MATERIAL_NAMES as readonly string[]).includes(name)
    ? (name as MaterialName)
    : null;
}

/**
 * Cold or warm? (`experiments.contact`): blocks at room temperature under a
 * hand, and two ice cubes on two of them, from the browser port
 * (`simulate/contact.ts`, held to the engine by `simulate.test.ts`). No route:
 * the blocks and the table come with the defaults.
 */
export function ContactPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.contact;
  const [built, setBuilt] = useState<ContactTable | null>(null);
  const table = built ?? data ?? null;
  return (
    <ExhibitFrame
      exhibit="contact"
      atTheExhibit={
        <>
          <p>{t("experiments.contact.at.blocks")}</p>
          <p>{t("experiments.contact.at.ice")}</p>
        </>
      }
      whatHappens={<ContactModel />}
      computed={<ContactComputed />}
      sweetSpot={table ? <ContactTrick table={table} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !table ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ContactTouch table={table} onTable={setBuilt} />
          <ContactIce table={table} onTable={setBuilt} />
          <ContactBuild table={table} onTable={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The aluminium's and the plastic's ice side by side, melting at twenty times real time, then laid anew. */
export function ContactPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.contact;
  return data ? <ContactIce table={data} preview paused={paused} /> : <PreviewPending />;
}

/** The blocks in a row on the table, the finger on one of them, a thermometer at its tip. */
const TOUCH = {
  width: 400,
  height: 230,
  blockW: 56,
  gap: 8,
  left: 14,
  top: 160,
  bottom: 210,
  tubeTop: 20,
  tubeBottom: 140,
  /** The thermometer's scale, °C: the room's 5 °C to a hand's 42 °C fit in it. */
  scale: [0, 45] as const,
} as const;

function blockX(i: number) {
  return TOUCH.left + i * (TOUCH.blockW + TOUCH.gap);
}

function TouchView({
  table,
  block,
  onBlock,
}: {
  table: ContactTable;
  block: MaterialName;
  onBlock?: (name: MaterialName) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = MATERIAL_NAMES.indexOf(block);
  const cx = blockX(at) + TOUCH.blockW / 2;
  const finger = fingerC(table.materials[block], table);
  // The thermometer beside the finger, on whichever side has room.
  const tube = at >= 4 ? cx - 30 : cx + 30;
  const [low, high] = TOUCH.scale;
  const level = (c: number) =>
    TOUCH.tubeBottom - ((Math.min(high, Math.max(low, c)) - low) / (high - low)) * (TOUCH.tubeBottom - TOUCH.tubeTop);
  const mark = (c: number, label: string, key: string) => (
    <g key={key}>
      <line x1={tube - 9} x2={tube + 9} y1={level(c)} y2={level(c)} stroke="currentColor" strokeDasharray="3 2" />
      <text
        x={at >= 4 ? tube - 12 : tube + 12}
        y={level(c) + 4}
        fontSize={13}
        fill="currentColor"
        textAnchor={at >= 4 ? "end" : "start"}
      >
        {label}
      </text>
    </g>
  );
  return (
    <svg
      viewBox={`0 0 ${TOUCH.width} ${TOUCH.height}`}
      role="img"
      aria-label={t("experiments.contact.touch.view", {
        block: t(`experiments.contact.in_text.${block}`),
        finger: formatNumber(finger, 1, locale),
      })}
      className={`${VIEW_FRAME} select-none`}
    >
      <rect
        x={0}
        y={TOUCH.bottom}
        width={TOUCH.width}
        height={TOUCH.height - TOUCH.bottom}
        fill="currentColor"
        opacity={0.15}
      />
      {MATERIAL_NAMES.map((name, i) => (
        <rect
          key={name}
          x={blockX(i)}
          y={TOUCH.top}
          width={TOUCH.blockW}
          height={TOUCH.bottom - TOUCH.top}
          rx={3}
          fill={BLOCK_FILL[name]}
          fillOpacity={name === "glass" ? 0.75 : 1}
          stroke="currentColor"
          strokeWidth={name === block ? 2 : 1}
          className={onBlock ? "cursor-pointer" : undefined}
          onClick={onBlock ? () => onBlock(name) : undefined}
        />
      ))}
      {/* Wood's grain and foam's cells, so the two read as what they are. */}
      {[0, 1, 2].map((k) => (
        <line
          key={`grain-${k}`}
          x1={blockX(4) + 6}
          x2={blockX(4) + TOUCH.blockW - 6}
          y1={TOUCH.top + 12 + 13 * k}
          y2={TOUCH.top + 14 + 13 * k}
          stroke="#7a5230"
          strokeWidth={1}
          pointerEvents="none"
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle
          key={`cell-${k}`}
          cx={blockX(5) + 10 + (k % 3) * 18}
          cy={TOUCH.top + 15 + Math.floor(k / 3) * 20}
          r={4}
          fill="none"
          stroke="#c9c1a8"
          pointerEvents="none"
        />
      ))}
      {/* The finger, pressed on the block; its tip as warm as it is. */}
      <rect x={cx - 11} y={-12} width={22} height={TOUCH.top + 12} rx={11} fill={SKIN_FILL} stroke={SKIN_LINE} />
      <ellipse cx={cx} cy={TOUCH.top - 3} rx={10} ry={4} fill={warmth(finger)} />
      {/* The thermometer at the fingertip. */}
      <rect
        x={tube - 4}
        y={TOUCH.tubeTop}
        width={8}
        height={TOUCH.tubeBottom - TOUCH.tubeTop + 6}
        rx={4}
        fill="none"
        stroke="currentColor"
      />
      <rect x={tube - 2} y={level(finger)} width={4} height={TOUCH.tubeBottom + 4 - level(finger)} fill={MERCURY} />
      <circle cx={tube} cy={TOUCH.tubeBottom + 10} r={7} fill={MERCURY} stroke="currentColor" />
      <line x1={tube} x2={cx} y1={TOUCH.tubeBottom + 10} y2={TOUCH.top - 3} stroke="currentColor" strokeWidth={1} />
      {mark(table.hand_c, t("experiments.contact.touch.mark_hand"), "hand")}
      {mark(table.room_c, t("experiments.contact.touch.mark_room"), "room")}
      {/* The reading beside the bulb, on the side away from the finger. */}
      <text
        x={at >= 4 ? tube - 12 : tube + 12}
        y={TOUCH.tubeBottom + 15}
        fontSize={15}
        fontWeight={600}
        fill="currentColor"
        textAnchor={at >= 4 ? "end" : "start"}
      >
        {`${formatNumber(finger, 1, locale)} °C`}
      </text>
    </svg>
  );
}

function ContactTouch({ table, onTable }: { table: ContactTable; onTable: (next: ContactTable) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [block, setBlock] = useState<MaterialName>("aluminium");
  // A check case's "Set it up" for the hand: the block, the hand's and the room's warmth.
  useCheckSetting("contact", (setting) => {
    const name = blockOf(setting, "material");
    if (!name) return false;
    setBlock(name);
    if ("hand_c" in setting || "room_c" in setting) {
      onTable({
        ...table,
        hand_c: settingNumber(setting, "hand_c", table.hand_c),
        room_c: settingNumber(setting, "room_c", table.room_c),
      });
    }
    return true;
  });
  const m = table.materials[block];
  const finger = fingerC(m, table);
  const name = t(`experiments.contact.in_text.${block}`);
  return (
    <WidgetCard title={t("experiments.contact.touch.title")} hint={t("experiments.contact.touch.hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={t("experiments.contact.touch.block")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={block}
            onChange={(v: string) => setBlock(v as MaterialName)}
            options={MATERIAL_NAMES.map((n) => ({ value: n, label: t(`experiments.contact.blocks.${n}`) }))}
          />
          <SliderField
            label={t("experiments.contact.touch.hand")}
            unit="°C"
            value={table.hand_c}
            min={20}
            max={42}
            step={0.5}
            digits={1}
            hint={t("experiments.contact.touch.hand_hint")}
            onChange={(v) => onTable({ ...table, hand_c: Math.min(42, Math.max(20, v)) })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <TouchView table={table} block={block} onBlock={setBlock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.contact.touch.caption", { room: formatNumber(table.room_c, 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t("experiments.contact.touch.status", {
              block: name,
              finger: formatNumber(finger, 1, locale),
              hand: formatNumber(table.hand_c, 1, locale),
              room: formatNumber(table.room_c, 0, locale),
            })}
          </p>
          <Figures
            tiles={[
              { key: "finger", label: t("experiments.contact.figures.finger"), value: finger, digits: 1, unit: "°C" },
              {
                key: "effusivity",
                label: t("experiments.contact.figures.effusivity"),
                value: effusivity(m),
                digits: 0,
                unit: "W·s½/(m²·K)",
              },
              {
                key: "first",
                label: t("experiments.contact.figures.first_second"),
                value: perCm2(fingerHeatJM2(m, table, 1)),
                digits: 2,
                unit: "J/cm²",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The ice card's two plates, as its tiles and legend name them: two plates of
 *  one material would otherwise read twice the same (Marcel, 2026-12-03). */
const SIDES = ["left", "right"] as const;

/** Two plates side by side on the table, an ice cube on each, melted from below. */
const ICE = { width: 400, height: 200, plateTop: 150, plateBottom: 185, plateW: 170, scale: 2400 } as const;

function IceView({
  table,
  plates,
  melted,
}: {
  table: ContactTable;
  plates: [MaterialName, MaterialName];
  /** The layer melted off each cube, m. */
  melted: [number, number];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const side = table.cube_m * ICE.scale;
  return (
    <svg
      viewBox={`0 0 ${ICE.width} ${ICE.height}`}
      role="img"
      aria-label={t("experiments.contact.ice.view", {
        left: t(`experiments.contact.in_text.${plates[0]}`),
        right: t(`experiments.contact.in_text.${plates[1]}`),
        leftShare: formatNumber((100 * melted[0]) / table.cube_m, 0, locale),
        rightShare: formatNumber((100 * melted[1]) / table.cube_m, 0, locale),
      })}
      className={VIEW_FRAME}
    >
      <rect
        x={0}
        y={ICE.plateBottom}
        width={ICE.width}
        height={ICE.height - ICE.plateBottom}
        fill="currentColor"
        opacity={0.15}
      />
      {plates.map((name, i) => {
        const x = 20 + i * (ICE.plateW + 20);
        const mid = x + ICE.plateW / 2;
        const left = side - melted[i] * ICE.scale;
        const puddle = side + (ICE.plateW - side - 10) * Math.min(1, melted[i] / table.cube_m);
        return (
          <g key={i}>
            <rect
              x={x}
              y={ICE.plateTop}
              width={ICE.plateW}
              height={ICE.plateBottom - ICE.plateTop}
              rx={3}
              fill={BLOCK_FILL[name]}
              fillOpacity={name === "glass" ? 0.75 : 1}
              stroke="currentColor"
            />
            {melted[i] > 0 && (
              <rect x={mid - puddle / 2} y={ICE.plateTop - 3} width={puddle} height={3} rx={1.5} fill={WATER_FILL} />
            )}
            {left > 0.2 && (
              <rect
                x={mid - side / 2}
                y={ICE.plateTop - 3 - left}
                width={side}
                height={left}
                rx={3}
                fill={ICE_FILL}
                stroke="#8fb8c9"
              />
            )}
            <text x={mid} y={ICE.plateBottom - 12} fontSize={12} fill="#3a3a3a" textAnchor="middle">
              {t(`experiments.contact.blocks.${name}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ContactIce({
  table,
  onTable,
  preview = false,
  paused = false,
}: {
  table: ContactTable;
  onTable?: (next: ContactTable) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [plates, setPlates] = useState<[MaterialName, MaterialName]>(["aluminium", "plastic"]);
  const [clock, setClock] = useState(0);
  const sim = useRef({ clock: 0, held: 0 });
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(10);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const [a, b] = plates.map((n) => table.materials[n]);

  const lay = () => {
    sim.current = { clock: 0, held: 0 };
    setClock(0);
  };
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (preview && meltedShare(a, table, s.clock) >= 1) {
      s.held += dt;
      if (s.held > PREVIEW_HOLD_S) lay();
      return;
    }
    s.clock = Math.min(ICE_SPAN_S, s.clock + dt * speed);
    setClock(s.clock);
    if (!preview && s.clock >= ICE_SPAN_S) setRunning(false);
  });

  // A check case's "Set it up" for the ice: the two plates, and the clock at the case's time, held there.
  useCheckSetting("contact", (setting) => {
    const left = blockOf(setting, "left");
    if (preview || !left) return false;
    setPlates([left, blockOf(setting, "right") ?? plates[1]]);
    if ("room_c" in setting) onTable?.({ ...table, room_c: settingNumber(setting, "room_c", table.room_c) });
    const at = settingNumber(setting, "time_s", 0);
    sim.current = { clock: at, held: 0 };
    setClock(at);
    setRunning(false);
    return true;
  });

  const melted: [number, number] = [meltedM(a, table, clock), meltedM(b, table, clock)];
  const view = <IceView table={table} plates={plates} melted={melted} />;

  const rows = useMemo(
    () =>
      Array.from({ length: ICE_SPAN_S / ICE_STEP_S + 1 }, (_, k) => {
        const s = k * ICE_STEP_S;
        return { t: s / 60, left: 100 * meltedShare(a, table, s), right: 100 * meltedShare(b, table, s) };
      }),
    [a, b, table],
  );
  if (preview) return view;

  const names = plates.map((n) => t(`experiments.contact.blocks.${n}`));
  const inText = plates.map((n) => t(`experiments.contact.in_text.${n}`));
  const iceSeries = [
    { key: "left", label: t("experiments.contact.ice.legend_left", { block: names[0] }), color: hue(0) },
    {
      key: "right",
      label: t("experiments.contact.ice.legend_right", { block: names[1] }),
      color: hue(4),
      dash: plates[0] === plates[1] ? 1 : undefined,
    },
  ];
  // For one and the same layer, a millimetre: the slower plate's time over the faster's, (e_fast/e_slow)².
  const both = [a, b];
  const [fast, slow] = effusivity(a) >= effusivity(b) ? [0, 1] : [1, 0];
  const times = meltTimeS(both[slow], table, 1e-3) / meltTimeS(both[fast], table, 1e-3);
  const status =
    clock === 0
      ? t("experiments.contact.ice.ready")
      : clock >= ICE_SPAN_S
        ? t("experiments.contact.ice.stopped")
        : t("experiments.contact.ice.running", { time: formatNumber(clock, 0, locale) });
  return (
    <WidgetCard
      title={t("experiments.contact.ice.title")}
      hint={t("experiments.contact.ice.hint")}
      actions={
        <>
          <RunPauseButton running={running} disabled={clock >= ICE_SPAN_S} onRunningChange={setRunning} />
          <RestartButton
            labels={{ restart: t("experiments.contact.ice.lay") }}
            onClick={() => {
              lay();
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          {([0, 1] as const).map((i) => (
            <ToggleGroup
              key={i}
              label={t(i === 0 ? "experiments.contact.ice.left" : "experiments.contact.ice.right")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={plates[i]}
              onChange={(v: string) => {
                const next: [MaterialName, MaterialName] = [...plates];
                next[i] = v as MaterialName;
                setPlates(next);
              }}
              options={MATERIAL_NAMES.map((n) => ({ value: n, label: t(`experiments.contact.blocks.${n}`) }))}
            />
          ))}
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.contact.ice.caption", {
                cube: formatNumber(cm(table.cube_m), 1, locale),
                room: formatNumber(table.room_c, 0, locale),
              })}
            </figcaption>
          </figure>
          <SeriesChart
            rows={rows}
            series={iceSeries}
            axes={[
              {
                id: "y",
                title: `${t("experiments.contact.chart.melted")} (%)`,
                // Fitted to the two plates shown, not pinned at 0–100: foam on both
                // melts a quarter of a per cent in ten minutes, a flat line on a
                // 100 % scale (Marcel, 2026-12-03: "autoscale"). Both lines share
                // this one axis, so the comparison stays true. Ticks as small as
                // 0.05 need their digits.
                format: (v) => formatSig(v, locale, 2),
                includeZero: true,
              },
            ]}
            x={{
              key: "t",
              title: `${t("experiments.contact.chart.time")} (min)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
          <StaticLegend entries={seriesLegendEntries(iceSeries)} />
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              { key: "time", label: t("experiments.contact.figures.time"), value: clock, digits: 0, unit: "s" },
              ...([0, 1] as const).map((i) => ({
                key: `melted-${i}`,
                label: t(`experiments.contact.figures.melted_${SIDES[i]}`, { block: names[i] }),
                value: mm(melted[i]),
                digits: melted[i] < 1e-3 ? 2 : 1,
                unit: "mm",
              })),
              ...([0, 1] as const).map((i) => ({
                key: `depth-${i}`,
                label: t(`experiments.contact.figures.depth_${SIDES[i]}`, { block: names[i] }),
                value: cm(depthM(i === 0 ? a : b, clock)),
                digits: depthM(i === 0 ? a : b, clock) < 0.01 ? 2 : 1,
                unit: "cm",
              })),
            ]}
          />
          <p className="text-sm text-secondary">
            {plates[0] === plates[1] || Math.abs(times - 1) < 1e-9
              ? t("experiments.contact.ice.same")
              : t("experiments.contact.ice.ratio", {
                  slow: inText[slow],
                  fast: inText[fast],
                  times: formatNumber(times, times < 10 ? 1 : 0, locale),
                })}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}

function ContactBuild({ table, onTable }: { table: ContactTable; onTable: (next: ContactTable) => void }) {
  const { t } = useTranslation();
  const name = (n: MaterialName) => t(`experiments.contact.blocks.${n}`);
  return (
    <WidgetCard title={t("experiments.contact.change.title")} hint={t("experiments.contact.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.contact.change.room")}
          unit="°C"
          value={table.room_c}
          min={5}
          max={40}
          step={1}
          digits={0}
          hint={t("experiments.contact.change.room_hint")}
          onChange={(v) => onTable({ ...table, room_c: Math.min(40, Math.max(5, v)) })}
        />
        <SliderField
          label={t("experiments.contact.change.cube")}
          unit="cm"
          value={cm(table.cube_m)}
          min={1}
          max={6}
          step={0.5}
          digits={1}
          hint={t("experiments.contact.change.cube_hint")}
          onChange={(v) => onTable({ ...table, cube_m: Math.min(0.06, Math.max(0.01, v / 100)) })}
        />
      </div>
      <Figures
        title={t("experiments.contact.change.fingers")}
        tiles={MATERIAL_NAMES.map((n) => ({
          key: `finger-${n}`,
          label: name(n),
          value: fingerC(table.materials[n], table),
          digits: 1,
          unit: "°C",
        }))}
      />
      <Figures
        title={t("experiments.contact.change.melts")}
        tiles={(["aluminium", "steel"] as const).map((n) => ({
          key: `melt-${n}`,
          label: name(n),
          value: meltTimeS(table.materials[n], table) / 60,
          digits: 1,
          unit: "min",
        }))}
      />
    </WidgetCard>
  );
}

function ContactModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.contact.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.contact.model.intro")}</p>
      <Equation
        tex={String.raw`e = \sqrt{k\,\rho\,c}`}
        reads={t("experiments.contact.model.effusivity")}
        symbols={[
          { tex: "e", meaning: s("e"), unit: "W·s½/(m²·K)" },
          { tex: "k", meaning: s("k"), unit: "W/(m·K)" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "J/(kg·K)" },
        ]}
      />
      <Equation
        tex={String.raw`T_c = \frac{e_H\,T_H + e_B\,T_B}{e_H + e_B}`}
        reads={t("experiments.contact.model.contact")}
        symbols={[
          { tex: "T_c", meaning: s("tc"), unit: "°C" },
          { tex: "T_H", meaning: s("th"), unit: "°C" },
          { tex: "T_B", meaning: s("tb"), unit: "°C" },
          { tex: "e_H, e_B", meaning: s("eh_eb"), unit: "W·s½/(m²·K)" },
        ]}
      />
      <Equation
        tex={String.raw`q(t) = \frac{e\,(T_B - T_0)}{\sqrt{\pi\,t}}, \qquad Q(t) = 2\,e\,(T_B - T_0)\sqrt{\frac{t}{\pi}}`}
        reads={t("experiments.contact.model.flux")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "W/m²" },
          { tex: "Q", meaning: s("Q"), unit: "J/m²" },
          { tex: "T_0", meaning: s("t0"), unit: "°C" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`s(t) = \frac{Q(t)}{\rho_E\,L} = \frac{2\,e\,(T_B - 0\,^\circ\mathrm{C})}{\rho_E\,L}\sqrt{\frac{t}{\pi}}`}
        reads={t("experiments.contact.model.ice")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\rho_E`, meaning: s("rho_ice"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "J/kg" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{t_2}{t_1} = \left(\frac{e_1}{e_2}\right)^2`}
        reads={t("experiments.contact.model.ratio")}
        symbols={[
          { tex: "t_1, t_2", meaning: s("t12"), unit: "s" },
          { tex: "e_1, e_2", meaning: s("e12"), unit: "W·s½/(m²·K)" },
        ]}
      />
      <Equation
        tex={String.raw`\delta \approx 2\sqrt{\alpha\,t}, \qquad \alpha = \frac{k}{\rho\,c}`}
        reads={t("experiments.contact.model.depth")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "m²/s" },
        ]}
      />
    </>
  );
}

/** The heat the fingertip has lost into each block over its first seconds: the same √t, scaled by the blocks' e. */
function ContactTrick({ table }: { table: ContactTable }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: TOUCH_SPAN_S * 10 + 1 }, (_, k) => {
        const s = k / 10;
        return {
          t: s,
          ...Object.fromEntries(MATERIAL_NAMES.map((n) => [n, perCm2(fingerHeatJM2(table.materials[n], table, s))])),
        };
      }),
    [table],
  );
  const series = MATERIAL_NAMES.map((n, i) => ({
    key: n,
    label: t(`experiments.contact.blocks.${n}`),
    color: hue(i),
  }));
  return (
    <>
      <p>{t("experiments.contact.sweet.finger")}</p>
      <p>{t("experiments.contact.sweet.ice")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.contact.sweet.chart_hint", { hand: formatNumber(table.hand_c, 1, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.contact.chart.heat")} (J/cm²)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "t", title: `${t("experiments.contact.chart.time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

function ContactComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.contact.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
