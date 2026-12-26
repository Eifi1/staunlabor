import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { DrawersRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/drawers";
import { DrawersComputed, DrawersModel, DrawersTrick } from "./drawers-sections";
import { SceneView, useChestWords, verdictOf } from "./drawers-views";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BODY_KG,
  CHILD_KG,
  CLOTHES_KG,
  DEPTH_M,
  DRAWERS,
  figures,
  REACH_M,
  type ChestFigures,
  type Child,
  type Setup,
} from "./simulate/drawers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Strap = "none" | "wall";

/** The preview's round: a drawer a second, and how long the chest then lies, s. */
const PREVIEW_S = 8;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The chest and the child a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "child">) => settingNumber(setting, key, current[key]);
  return {
    open: n("open"),
    reach_m: n("reach_m"),
    clothes_kg: n("clothes_kg"),
    depth_m: n("depth_m"),
    body_kg: n("body_kg"),
    child_kg: n("child_kg"),
    child: setting.child === "climbs" ? "climbs" : "still",
  };
}

/**
 * One drawer too many (`experiments.drawers`): what holds a chest of drawers over its front edge and what pulls it forward, from the
 * browser port (`simulate/drawers.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DrawersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.drawers as DrawersRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="drawers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drawers.at.chest")}</p>
          <p>{t("experiments.drawers.at.page")}</p>
          <p>{t("experiments.drawers.at.safety")}</p>
        </>
      }
      whatHappens={<DrawersModel />}
      computed={<DrawersComputed />}
      sweetSpot={<DrawersTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DrawersPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Drawer after drawer comes out until the chest falls, again and again, for the overview; it starts with all of them out. */
export function DrawersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drawers as DrawersRequest | undefined;
  const [clock, setClock] = useState<number>(DRAWERS);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt) % PREVIEW_S));
  if (!start) return <PreviewPending />;
  const setup: Setup = { ...start, open: Math.min(DRAWERS, Math.floor(clock)) };
  return <SceneView setup={setup} f={figures(setup)} strap={false} />;
}

/** What the reader is told: whether the chest stands, tips or hangs on its strap. */
function useStatus(f: ChestFigures, strap: Strap): string {
  const { say, locale } = useChestWords();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const values = { hold: n(f.hold_nm, 1), pull: n(f.pull_nm, 1) };
  const verdict = verdictOf(f);
  if (f.pull_nm === 0) return say("play.status.calm");
  if (verdict === "tips" && strap === "wall") {
    return say("play.status.strapped", { newton: n(f.strap_n, f.strap_n < 10 ? 1 : 0) });
  }
  return say(`play.status.${verdict}`, values);
}

interface PartProps {
  setup: Setup;
  onSetup: (next: Partial<Setup>) => void;
}

/** The drawers, what is in them, the chest, and the child. */
function ChestSliders({ setup, onSetup }: PartProps) {
  const { say } = useChestWords();
  const slider = (
    key: Exclude<keyof Setup, "child">,
    unit: string,
    range: readonly [number, number],
    step: number,
    digits: number,
  ) => (
    <SliderField
      label={say(`play.${key}`)}
      unit={unit}
      value={setup[key]}
      min={range[0]}
      max={range[1]}
      step={step}
      digits={digits}
      hint={say(`play.${key}_hint`)}
      onChange={(v) => onSetup({ [key]: clamp(key === "open" ? Math.round(v) : v, range) })}
    />
  );
  return (
    <>
      {slider("open", "", [0, DRAWERS], 1, 0)}
      {slider("child_kg", "kg", CHILD_KG, 0.5, 1)}
      {slider("reach_m", "m", REACH_M, 0.01, 2)}
      {slider("clothes_kg", "kg", CLOTHES_KG, 0.5, 1)}
      {slider("depth_m", "m", DEPTH_M, 0.01, 2)}
      {slider("body_kg", "kg", BODY_KG, 1, 0)}
    </>
  );
}

function ChestTiles({ f }: { f: ChestFigures }) {
  const { say } = useChestWords();
  const p = (key: string) => say(`play.${key}`);
  const child = (key: string, value: number | null) => {
    const note = value === null ? p("child_shut") : value === 0 ? p("child_none") : undefined;
    return { key, label: p(`${key}_tile`), value, digits: 1, unit: "kg", note };
  };
  return (
    <Figures
      tiles={[
        {
          key: "centre",
          label: p("centre_tile"),
          value: 100 * f.centre_m,
          digits: 1,
          unit: "cm",
          note: f.centre_m < 0 ? p("centre_before") : undefined,
        },
        { key: "pull", label: p("pull_tile"), value: f.child_nm, digits: 1, unit: "N·m" },
        child("climbing", f.climbing_kg),
        child("still", f.still_kg),
        {
          key: "tips",
          label: p("tips_tile"),
          value: f.tips_at,
          digits: 0,
          note: f.tips_at === null ? p("tips_none") : undefined,
        },
        {
          key: "even",
          label: p("even_tile"),
          value: f.even,
          digits: 1,
          note: f.even > DRAWERS ? p("even_never") : undefined,
        },
        { key: "clothes", label: p("clothes_tile"), value: f.clothes_l, digits: 1, unit: "L" },
        { key: "strap", label: p("strap_tile"), value: f.strap_n, digits: 1, unit: "N" },
      ]}
    />
  );
}

function DrawersPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { say } = useChestWords();
  const [strap, setStrap] = useState<Strap>("none");
  const f = useMemo(() => figures(setup), [setup]);
  const status = useStatus(f, strap);
  const p = (key: string) => say(`play.${key}`);
  const set = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": its chest and child, without the strap.
  useCheckSetting("drawers", (setting) => {
    onSetup(setupFrom(setup, setting));
    setStrap("none");
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-2`}>
          <ToggleGroup
            label={p("child")}
            labelPlacement="above"
            size="sm"
            value={setup.child}
            onChange={(child: Child) => set({ child })}
            options={[
              { value: "still", label: p("child_still") },
              { value: "climbs", label: p("child_climbs") },
            ]}
          />
          <ToggleGroup
            label={p("strap")}
            labelPlacement="above"
            size="sm"
            value={strap}
            onChange={(next: Strap) => setStrap(next)}
            options={[
              { value: "none", label: p("strap_none") },
              { value: "wall", label: p("strap_wall") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} f={f} strap={strap === "wall"} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ChestSliders setup={setup} onSetup={set} />
          <ChestTiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
