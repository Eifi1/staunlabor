import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ContactBuild, ContactComputed, ContactModel, ContactTrick, cm, perCm2 } from "./contact-sections";
import { type ContactTable, IceView, TouchView } from "./contact-views";
import { CHECKS } from "./checks/contact";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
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
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's clock, faster than real time: the aluminium's cube is gone in some four and a half minutes. */
const SPEEDS = [1, 10, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock: the aluminium's cube half gone after three seconds. */
const PREVIEW_SPEED = 20;
/** How long the preview holds the empty aluminium before laying new cubes, s. */
const PREVIEW_HOLD_S = 1.5;
/** The ice chart's rows: every 5 s of the ten minutes. */
const ICE_STEP_S = 5;
const mm = (m: number) => m * 1000;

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
      checks={CHECKS}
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
