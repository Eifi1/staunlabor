import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SweetspotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sweetspot";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, HAND_AT_M, HAND_KG, type Rod, type SweetspotFigures } from "./simulate/sweetspot";
import { SIDE } from "./stage";
import { SweetspotComputed, SweetspotModel, SweetspotTrick } from "./sweetspot-sections";
import { HandChart, SceneView, SHOWN_S } from "./sweetspot-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, in cm along the rod and grams; the blow and the weight go to the rod's own end. */
const GRIP_CM = { lowest: 0, highest: 20 } as const;
const WEIGHT_G = { lowest: 0, highest: 500 } as const;
/** How much slower than life the rod is drawn: 15 thousandths of a second in three seconds. */
const SLOWER = 200;
/** How long each of the preview's three blows stands once it is shown, s. */
const PREVIEW_STANDS_S = 1.2;
/** Under this the grip is said to stay, or the rod to be still, m/s. */
const STILL_M_S = 0.05;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));

/**
 * Where the blow does not sting (`experiments.sweetspot`): a loose rod struck
 * along its length, the two places that spare the hand, and how a weight (or
 * the hand's own) moves them, from the browser port (`simulate/sweetspot.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function SweetspotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sweetspot as SweetspotRequest | undefined) ?? null;
  const [chosen, setRod] = useState<Rod | null>(null);
  const rod = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sweetspot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sweetspot.at.rod")}</p>
          <p>{t("experiments.sweetspot.at.blow")}</p>
          <p>{t("experiments.sweetspot.at.weight")}</p>
        </>
      }
      whatHappens={<SweetspotModel />}
      computed={<SweetspotComputed />}
      sweetSpot={<SweetspotTrick rod={start} />}
    >
      {defaults.isPending || !rod ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SweetspotPlay rod={rod} onRod={setRod} />
      )}
    </ExhibitFrame>
  );
}

/** Three blows again and again, for the overview: near the tip, on the centre of percussion, on the node. */
export function SweetspotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sweetspot as SweetspotRequest | undefined;
  const [clock, setClock] = useState(0);
  const each = SHOWN_S * SLOWER + PREVIEW_STANDS_S;
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % (3 * each)));
  if (!start) return <PreviewPending />;
  const { percussion_m, node_m } = figures(start);
  const hit = [start.hit_m, percussion_m ?? start.hit_m, node_m][Math.floor(clock / each)];
  return <SceneView rod={{ ...start, hit_m: hit }} t={Math.min(SHOWN_S, (clock % each) / SLOWER)} />;
}

/** What the reader is told: which way the grip is thrown, and whether it quivers. */
function throwKey(shown: SweetspotFigures): "with" | "against" | "still" {
  if (Math.abs(shown.jolt_m_s) < STILL_M_S) return "still";
  return shown.jolt_m_s > 0 ? "with" : "against";
}

/** Where the blow falls, where the hand feels it, and the weight. */
function SweetspotSliders({ rod, onRod }: { rod: Rod; onRod: (next: Rod) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sweetspot.play.${key}`);
  const set = (next: Partial<Rod>) => onRod({ ...rod, ...next });
  const end = rod.length_m * 100;
  const handOn = rod.weight_kg === HAND_KG && rod.weight_at_m === HAND_AT_M;
  return (
    <>
      <SliderField
        label={p("hit")}
        unit="cm"
        value={rod.hit_m * 100}
        min={0}
        max={end}
        step={0.5}
        digits={1}
        hint={p("hit_hint")}
        onChange={(v) => set({ hit_m: clamp(v, 0, end) / 100 })}
      />
      <SliderField
        label={p("grip")}
        unit="cm"
        value={rod.grip_m * 100}
        min={GRIP_CM.lowest}
        max={GRIP_CM.highest}
        step={0.5}
        digits={1}
        hint={p("grip_hint")}
        onChange={(v) => set({ grip_m: clamp(v, GRIP_CM.lowest, GRIP_CM.highest) / 100 })}
      />
      <SliderField
        label={p("weight")}
        unit="g"
        value={rod.weight_kg * 1000}
        min={WEIGHT_G.lowest}
        max={WEIGHT_G.highest}
        step={10}
        digits={0}
        hint={p("weight_hint")}
        onChange={(v) => set({ weight_kg: clamp(v, WEIGHT_G.lowest, WEIGHT_G.highest) / 1000 })}
      />
      <SliderField
        label={p("weight_at")}
        unit="cm"
        value={rod.weight_at_m * 100}
        min={0}
        max={end}
        step={0.5}
        digits={1}
        disabled={rod.weight_kg === 0}
        hint={p("weight_at_hint")}
        onChange={(v) => set({ weight_at_m: clamp(v, 0, end) / 100 })}
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => set(handOn ? { weight_kg: 0 } : { weight_kg: HAND_KG, weight_at_m: HAND_AT_M })}
      >
        {p(handOn ? "hand_off" : "hand_on")}
      </Button>
    </>
  );
}

function SweetspotTiles({ shown }: { shown: SweetspotFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sweetspot.play.${key}`);
  const cm = (m: number | null) => (m === null ? null : m * 100);
  return (
    <Figures
      tiles={[
        {
          key: "percussion",
          label: p("percussion_tile"),
          value: cm(shown.percussion_m),
          digits: 1,
          unit: "cm",
          note: shown.percussion_m === null ? p("off_rod") : undefined,
        },
        { key: "node", label: p("node_tile"), value: cm(shown.node_m), digits: 1, unit: "cm" },
        {
          key: "jolt",
          label: p("jolt_tile"),
          value: Math.abs(shown.jolt_m_s),
          digits: 2,
          unit: "m/s",
          note: p(`${throwKey(shown)}_note`),
        },
        { key: "buzz", label: p("buzz_tile"), value: shown.buzz_m_s, digits: 2, unit: "m/s" },
        { key: "pitch", label: p("pitch_tile"), value: shown.buzz_hz, digits: 0, unit: "Hz" },
        { key: "axle", label: p("axle_tile"), value: Math.abs(shown.axle_ns), digits: 2, unit: "N·s" },
        {
          key: "swing",
          label: p("swing_tile"),
          value: shown.swing_s,
          digits: 2,
          unit: "s",
          note: shown.swing_s === null ? p("no_swing") : undefined,
        },
      ]}
    />
  );
}

function SweetspotPlay({ rod, onRod }: { rod: Rod; onRod: (next: Rod) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  // Seconds since the blow, the rod's own; the drawing runs them SLOWER times slower.
  const [time, setTime] = useState(0);
  const shown = useMemo(() => figures(rod), [rod]);

  useFrameLoop(running, (dt) => {
    const next = time + dt / SLOWER;
    setTime(Math.min(SHOWN_S, next));
    if (next >= SHOWN_S) setRunning(false);
  });

  const strike = () => {
    setTime(0);
    setRunning(true);
  };
  const strikeAt = (hit: number) => {
    onRod({ ...rod, hit_m: hit });
    strike();
  };

  // A check case's "Set it up": its rod, weight, grip and blow, struck at once.
  useCheckSetting("sweetspot", (setting) => {
    const n = (key: keyof Rod) => settingNumber(setting, key, rod[key]);
    onRod({
      length_m: n("length_m"),
      mass_kg: n("mass_kg"),
      weight_kg: n("weight_kg"),
      weight_at_m: n("weight_at_m"),
      grip_m: n("grip_m"),
      hit_m: n("hit_m"),
    });
    strike();
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.sweetspot.play.${key}`, o);
  const speed = (v: number) => formatNumber(Math.abs(v), 2, locale);
  const quiet = shown.buzz_m_s < STILL_M_S;
  const status = [
    p(`status.${throwKey(shown)}`, { v: speed(shown.jolt_m_s) }),
    p(quiet ? "status.quiet" : "status.buzzes", { v: speed(shown.buzz_m_s) }),
  ].join(" ");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={time > 0 && time < SHOWN_S}
            // Run to its end, the button strikes again.
            onRunningChange={(on: boolean) => (on && time >= SHOWN_S ? strike() : setRunning(on))}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.percussion_m === null}
            onClick={() => shown.percussion_m !== null && strikeAt(shown.percussion_m)}
          >
            {p("to_percussion")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => strikeAt(shown.node_m)}>
            {p("to_node")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView rod={rod} t={time} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HandChart rod={rod} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sweetspot.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SweetspotSliders rod={rod} onRod={onRod} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SweetspotTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
