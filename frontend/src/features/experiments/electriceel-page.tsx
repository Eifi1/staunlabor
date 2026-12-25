import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElectriceelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/electriceel";
import { ElectriceelComputed, ElectriceelModel, ElectriceelTrick } from "./electriceel-sections";
import { amountOf, SceneView, SEA_US_CM, StackChart, written } from "./electriceel-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST, type Contact, type Eel, type EelFigures } from "./simulate/electriceel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Catania's 40 cm eel: 198 V are 1320 cells of 0.15 V, and 50.9 Ω each make its 960 Ω. */
const SMALL = { cells: 1320, columns: 70, cell_ohm: 50.9, return_ohm: 2400, target_ohm: 2100 } as const;
const CONTACTS: readonly Contact[] = ["water", "leap", "arm"];
/** The sliders' ends: one cell's resistance, Ω, the water's conductivity, µS/cm. */
const CELL_OHM = [1, 1000] as const;
const WATER_US_CM = [10, 60_000] as const;
const FRESH_US_CM = 100;
/** How often a second a dot of the current goes from head to tail: slowed down for the eye. */
const TURNS = 0.12;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const count = (value: number) => Math.round(clamp(value, 1, MOST));

/** The eel a check case asks for, over the reader's. */
function eelFrom(current: Eel, setting: CheckSetting): Eel {
  const n = (key: Exclude<keyof Eel, "contact">) => settingNumber(setting, key, current[key]);
  return {
    cells: count(n("cells")),
    columns: count(n("columns")),
    cell_ohm: n("cell_ohm"),
    water_us_cm: n("water_us_cm"),
    contact: CONTACTS.find((one) => one === setting.contact) ?? current.contact,
    return_ohm: n("return_ohm"),
    target_ohm: n("target_ohm"),
  };
}

/**
 * A battery made of cells (`experiments.electriceel`): an electric eel's cells in rows and rows side by side, and the
 * current they drive through fresh water, salt water or an arm, from the browser port (`simulate/electriceel.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ElectriceelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electriceel as ElectriceelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="electriceel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electriceel.at.fish")}</p>
          <p>{t("experiments.electriceel.at.you")}</p>
          <p>{t("experiments.electriceel.at.real")}</p>
        </>
      }
      whatHappens={<ElectriceelModel />}
      computed={<ElectriceelComputed />}
      sweetSpot={<ElectriceelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElectriceelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The eel in fresh water, its current running, for the overview. */
export function ElectriceelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electriceel as ElectriceelRequest | undefined;
  return start ? <ElectriceelPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the row's voltage, where the current goes, and how well the stacking suits it. */
function useStatus(eel: Eel, shown: EelFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.electriceel.play.status.${key}`, o);
  const share = Math.min(100, (100 * shown.outside_w) / shown.best_w);
  return [
    s("row", { cells: formatNumber(eel.cells, 0, locale), open: written(shown.open_v, "V", locale) }),
    s(eel.contact, {
      current: written(shown.current_a, "A", locale),
      left: written(shown.eel_v, "V", locale),
      contact: written(shown.contact_v, "V", locale),
      target: written(shown.target_a, "A", locale),
    }),
    s("share", {
      power: written(shown.outside_w, "W", locale),
      share: formatNumber(share, share < 9.95 ? 1 : 0, locale),
    }),
  ].join(" ");
}

/** The fish, the water, the current's way and the button that stacks the cells anew, above the views. */
function ElectriceelChoices({
  eel,
  own,
  shown,
  onEel,
}: {
  eel: Eel;
  own: Eel;
  shown: EelFigures;
  onEel: (next: Eel) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electriceel.play.${key}`);
  const { cells, columns, cell_ohm, return_ohm, target_ohm } = own;
  const fishes = { large: { cells, columns, cell_ohm, return_ohm, target_ohm }, small: SMALL };
  const names = ["large", "small"] as const;
  const same = (fish: Partial<Eel>) => Object.entries(fish).every(([key, value]) => eel[key as keyof Eel] === value);
  return (
    <>
      <ToggleGroup
        label={p("fish")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={names.find((name) => same(fishes[name])) ?? ""}
        onChange={(v: string) => {
          const name = names.find((one) => one === v);
          if (name) onEel({ ...eel, ...fishes[name] });
        }}
        options={names.map((name) => ({ value: name, label: p(`fishes.${name}`) }))}
      />
      <ToggleGroup
        label={p("contact")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={eel.contact}
        onChange={(contact: Contact) => onEel({ ...eel, contact })}
        options={CONTACTS.map((one) => ({ value: one, label: p(`contacts.${one}`) }))}
      />
      <ToggleGroup
        label={p("kind")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={eel.water_us_cm === FRESH_US_CM ? "fresh" : eel.water_us_cm === SEA_US_CM ? "sea" : ""}
        onChange={(v: string) => onEel({ ...eel, water_us_cm: v === "sea" ? SEA_US_CM : FRESH_US_CM })}
        options={["fresh", "sea"].map((one) => ({ value: one, label: p(`kinds.${one}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={shown.outside_w > 0.99 * shown.best_w}
        onClick={() => onEel({ ...eel, cells: shown.best_cells, columns: shown.best_columns })}
      >
        {p("restack")}
      </Button>
    </>
  );
}

/** The stack's and the water's sliders. */
function ElectriceelSliders({ eel, onEel }: { eel: Eel; onEel: (next: Eel) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electriceel.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cells")}
        unit=""
        value={eel.cells}
        min={1}
        max={MOST}
        step={1}
        digits={0}
        log
        hint={p("cells_hint")}
        onChange={(v) => onEel({ ...eel, cells: count(v) })}
      />
      <SliderField
        label={p("columns")}
        unit=""
        value={eel.columns}
        min={1}
        max={MOST}
        step={1}
        digits={0}
        log
        hint={p("columns_hint")}
        onChange={(v) => onEel({ ...eel, columns: count(v) })}
      />
      <SliderField
        label={p("water")}
        unit="µS/cm"
        value={eel.water_us_cm}
        min={WATER_US_CM[0]}
        max={WATER_US_CM[1]}
        step={1}
        digits={0}
        log
        hint={p("water_hint")}
        onChange={(v) => onEel({ ...eel, water_us_cm: clamp(v, ...WATER_US_CM) })}
      />
      <SliderField
        label={p("cell_ohm")}
        unit="Ω"
        value={eel.cell_ohm}
        min={CELL_OHM[0]}
        max={CELL_OHM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("cell_ohm_hint")}
        onChange={(v) => onEel({ ...eel, cell_ohm: clamp(v, ...CELL_OHM) })}
      />
    </>
  );
}

function ElectriceelTiles({ shown }: { shown: EelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.electriceel.play.tiles.${key}`);
  const tile = (key: string, value: number, unit: string) => ({ key, label: p(key), ...amountOf(value, unit) });
  return (
    <Figures
      tiles={[
        tile("open", shown.open_v, "V"),
        tile("left", shown.eel_v, "V"),
        tile("current", shown.current_a, "A"),
        tile("inner", shown.inner_ohm, "Ω"),
        tile("outer", shown.outer_ohm, "Ω"),
        tile("outside", shown.outside_w, "W"),
        tile("inside", shown.inside_w, "W"),
        tile("pulse", shown.pulse_j, "J"),
      ]}
    />
  );
}

function ElectriceelPlay({ start, preview = false, paused = false }: { start: ElectriceelRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [eel, setEel] = useState<Eel>(start);
  const [phase, setPhase] = useState(0);
  const shown = useMemo(() => figures(eel), [eel]);
  const status = useStatus(eel, shown);

  useFrameLoop(running, (dt) => setPhase((now) => (now + dt * TURNS) % 1));

  // A check case's "Set it up": its stack, its water and where the current goes.
  useCheckSetting("electriceel", (setting) => {
    if (preview) return false;
    setEel(eelFrom(eel, setting));
    return true;
  });

  const scene = <SceneView eel={eel} shown={shown} phase={phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.electriceel.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ElectriceelChoices eel={eel} own={start} shown={shown} onEel={setEel} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <StackChart eel={eel} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ElectriceelSliders eel={eel} onEel={setEel} />
          <ElectriceelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
