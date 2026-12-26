import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpacefillRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spacefill";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, KITS, PULL, type KitName, type Setup, type SpacefillFigures } from "./simulate/spacefill";
import { SpacefillComputed, SpacefillModel, SpacefillTrick } from "./spacefill-sections";
import { EdgeView, PiecesView } from "./spacefill-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The view goes round the pieces so many degrees a second: once in twenty seconds. */
const PACE_DEG_S = 18;
/** From where the pieces are seen at first, degrees round the edge: almost straight into the crack, so that one of its sides shows. */
const YAW = { start: 98, range: [0, 360] } as const;
const FULL = 360;
/** How far apart a block is shown at first, in edges: closed, nobody would see its middle. */
const BLOCK_PULL = 0.4;
/** The preview's block opens and closes once in so many seconds. */
const PREVIEW_ROUND_S = 9;
const KIT_NAMES = [
  "tetrahedron",
  "cube",
  "octahedron",
  "dodecahedron",
  "icosahedron",
  "rhombic",
  "truncated",
  "mixed",
] as const satisfies readonly KitName[];

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const kitOf = (name: unknown) => KIT_NAMES.find((one) => one === name);

/**
 * Solids that fill space (`experiments.spacefill`): pieces set round one edge until they close or leave a crack, and the solids that
 * close built in on every side; from the browser port (`simulate/spacefill.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SpacefillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spacefill as SpacefillRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="spacefill"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spacefill.at.blocks")}</p>
          <p>{t("experiments.spacefill.at.here")}</p>
        </>
      }
      whatHappens={<SpacefillModel />}
      computed={<SpacefillComputed />}
      sweetSpot={<SpacefillTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpacefillCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A block of truncated octahedra opening and closing, for the overview. */
export function SpacefillPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  const defaults = useExperimentsDefaults();
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  if (!defaults.data?.spacefill) return <PreviewPending />;
  const open = (1 + Math.cos((2 * Math.PI * time) / PREVIEW_ROUND_S)) / 2;
  const setup: Setup = { kit: "truncated", count: 3, pull: PULL[1] * open, build: "block" };
  return <PiecesView setup={setup} yaw={(YAW.start + PACE_DEG_S * time) % FULL} />;
}

/** Which line tells what the pieces do; its words are `experiments.spacefill.play.status.<key>`. */
function statusKey(setup: Setup, shown: SpacefillFigures): string {
  if (setup.build === "block") return setup.kit === "mixed" ? "block_mixed" : "block";
  if (shown.left_deg === 0) return "closed";
  return setup.count === shown.fits ? "crack" : "room";
}

/** The line itself, how many pieces, how far apart, the way round them, and what follows. */
function Controls({
  setup,
  onSetup,
  yaw,
  onYaw,
  onHold,
  shown,
}: {
  setup: Setup;
  onSetup: (change: Partial<Setup>) => void;
  yaw: number;
  onYaw: (yaw: number) => void;
  /** The view stands still, for a hand on its angle. */
  onHold: () => void;
  shown: SpacefillFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spacefill.play.${key}`);
  const values: Record<string, string> = {
    n: formatNumber(setup.count, 0, locale),
    left: formatNumber(shown.left_deg, 2, locale),
    next: formatNumber(shown.next_deg, 2, locale),
  };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {t(`experiments.spacefill.play.status.${statusKey(setup, shown)}`, values)}
        {setup.pull > 0 && ` ${p("status.pulled")}`}
      </p>
      <SliderField
        label={p("count")}
        unit=""
        value={setup.count}
        min={1}
        max={shown.fits}
        step={1}
        digits={0}
        hint={p("count_hint")}
        disabled={setup.build === "block"}
        onChange={(v) => onSetup({ count: Math.round(clamp(v, [1, shown.fits])) })}
      />
      <SliderField
        label={p("pull")}
        unit=""
        value={setup.pull}
        min={PULL[0]}
        max={PULL[1]}
        step={0.05}
        digits={2}
        hint={p("pull_hint")}
        onChange={(v) => onSetup({ pull: clamp(v, PULL) })}
      />
      {/* A reader who types an angle is not overtaken by the turning pieces. */}
      <div onFocus={onHold}>
        <SliderField
          label={p("yaw")}
          unit="°"
          value={yaw}
          min={YAW.range[0]}
          max={YAW.range[1]}
          step={1}
          digits={0}
          hint={p("yaw_hint")}
          onChange={(v) => onYaw(clamp(v, YAW.range))}
        />
      </div>
      <Figures
        tiles={[
          { key: "filled", label: p("filled_tile"), value: shown.filled_deg, digits: 2, unit: "°" },
          { key: "left", label: p("left_tile"), value: shown.left_deg, digits: 2, unit: "°" },
          ...(shown.surface === null
            ? []
            : [{ key: "surface", label: p("surface_tile"), value: shown.surface, digits: 3, unit: "" }]),
        ]}
      />
    </>
  );
}

function SpacefillCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spacefill.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [yaw, setYaw] = useState<number>(YAW.start);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const block = setup.build === "block";

  useFrameLoop(running, (dt) => setYaw((before) => (before + dt * PACE_DEG_S) % FULL));

  const change = (part: Partial<Setup>) => setSetup((s) => ({ ...s, ...part }));
  /** Another solid, as many of it as fit; a block stays one only if the new solid makes one. */
  const choose = (kit: KitName) => {
    const count = KITS[kit].ring.length;
    if (block && !KITS[kit].fills) change({ kit, count, pull: 0, build: "ring" });
    else change({ kit, count });
  };
  const toggleBlock = () =>
    block ? change({ build: "ring", pull: 0 }) : change({ build: "block", count: shown.fits, pull: BLOCK_PULL });

  useCheckSetting("spacefill", (setting) => {
    const kit = kitOf(setting.kit) ?? setup.kit;
    setSetup({
      kit,
      count: settingNumber(setting, "count", KITS[kit].ring.length),
      pull: settingNumber(setting, "pull", 0),
      build: setting.build === "block" ? "block" : "ring",
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={yaw !== YAW.start}
            labels={{ start: p("start") }}
          />
          <Button size="sm" variant="secondary" disabled={!KITS[setup.kit].fills} onClick={toggleBlock}>
            {p(block ? "to_ring" : "to_block")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kit")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.kit}
            onChange={(v: string) => {
              const kit = kitOf(v);
              if (kit) choose(kit);
            }}
            options={KIT_NAMES.map((name) => ({ value: name, label: p(`kits.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PiecesView setup={setup} yaw={yaw} />
            <figcaption className="text-center text-caption text-muted">
              {p(block ? "caption_block" : "caption_ring")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <EdgeView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_edge")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls
            setup={setup}
            onSetup={change}
            yaw={yaw}
            onYaw={(to) => {
              // Or the next frame would write over it.
              setRunning(false);
              setYaw(to);
            }}
            onHold={() => setRunning(false)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
