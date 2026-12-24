import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LightningrodRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lightningrod";
import { ExhibitFrame } from "./exhibit-frame";
import { LightningrodComputed, LightningrodModel, LightningrodTrick } from "./lightningrod-sections";
import { SceneView, ShareChart } from "./lightningrod-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLASSES,
  HOUSE_M,
  LEADER_M,
  RADIUS_M,
  RODS,
  ROD_M,
  figures,
  type LightningFigures,
  type Setup,
} from "./simulate/lightningrod";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the ball rolls, metres a second of the reader's: across the scene in 12.5 s. */
const ROLL_M_S = 8;
/** The weak flash and the two rods the buttons set. */
const WEAK_M = CLASSES[0][1];
const PAIR = { rods: 2, rod_m: 3 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(v * 10) / 10;

/**
 * What a lightning rod protects (`experiments.lightningrod`): a ball as large
 * as lightning's last jump rolled over a house with rods, from the browser
 * port (`simulate/lightningrod.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function LightningrodPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lightningrod as LightningrodRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="lightningrod"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lightningrod.at.storm")}</p>
          <p>{t("experiments.lightningrod.at.page")}</p>
        </>
      }
      whatHappens={<LightningrodModel />}
      computed={<LightningrodComputed />}
      sweetSpot={<LightningrodTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LightningrodPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ball rolling over the house again and again, for the overview. */
export function LightningrodPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lightningrod as LightningrodRequest | undefined;
  return start ? <LightningrodPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what this leader strikes, and whether any of its strength comes to the roof. */
function useStatus(shown: LightningFigures, rods: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) =>
    t(`experiments.lightningrod.play.status.${key}`, values ?? {});
  const share = 100 * shown.roof_share;
  const roof = () => {
    if (shown.safe) return s("safe");
    if (rods === 0) return s("bare");
    return share < 1 ? s("few") : s("open", { share: formatNumber(share, 0, locale) });
  };
  return `${s(shown.rest.struck)} ${roof()}`;
}

function LightningrodSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightningrod.play.${key}`);
  return (
    <>
      <SliderField
        label={p("radius")}
        unit="m"
        value={now.radius_m}
        min={RADIUS_M[0]}
        max={RADIUS_M[1]}
        step={1}
        digits={0}
        marks={CLASSES.map(([, radius]) => radius)}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ ...now, radius_m: clamp(v, RADIUS_M) })}
      />
      <SliderField
        label={p("rods")}
        unit=""
        value={now.rods}
        min={RODS[0]}
        max={RODS[1]}
        step={1}
        digits={0}
        hint={p("rods_hint")}
        onChange={(v) => onChange({ ...now, rods: clamp(Math.round(v), RODS) })}
      />
      <SliderField
        label={p("rod")}
        unit="m"
        value={now.rod_m}
        min={ROD_M[0]}
        max={ROD_M[1]}
        step={0.1}
        digits={1}
        disabled={now.rods === 0}
        onChange={(v) => onChange({ ...now, rod_m: clamp(tenth(v), ROD_M) })}
      />
      <SliderField
        label={p("house")}
        unit="m"
        value={now.house_m}
        min={HOUSE_M[0]}
        max={HOUSE_M[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ ...now, house_m: clamp(v, HOUSE_M) })}
      />
      <SliderField
        label={p("leader")}
        unit="m"
        value={tenth(now.leader_m)}
        min={LEADER_M[0]}
        max={LEADER_M[1]}
        step={1}
        digits={0}
        hint={p("leader_hint")}
        onChange={(v) => onChange({ ...now, leader_m: clamp(v, LEADER_M) })}
      />
    </>
  );
}

function LightningrodTiles({ now, shown }: { now: Setup; shown: LightningFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lightningrod.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "current", label: p("current_tile"), value: shown.current_ka, digits: 1, unit: "kA" },
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed_m,
          digits: 1,
          unit: "m",
          note: shown.needed_m === null ? p(now.rods === 0 ? "needed_none" : "needed_never") : p("needed_note"),
        },
        { key: "share", label: p("share_tile"), value: 100 * shown.roof_share, digits: 0, unit: "%" },
        { key: "catch", label: p("catch_tile"), value: shown.catch_m, digits: 0, unit: "m", note: p("catch_note") },
      ]}
    />
  );
}

function LightningrodPlay({ start, preview = false, paused = false }: { start: LightningrodRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is one flash at the roof's edge, standing still.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Setup>(() => (preview ? { ...start, leader_m: LEADER_M[0] } : { ...start }));
  const shown = useMemo(() => figures(now), [now]);
  const status = useStatus(shown, now.rods);

  useFrameLoop(running, (dt) => {
    const leader_m = now.leader_m + ROLL_M_S * dt;
    if (leader_m < LEADER_M[1]) setNow({ ...now, leader_m });
    else if (preview) setNow({ ...now, leader_m: LEADER_M[0] });
    else {
      setNow({ ...now, leader_m: LEADER_M[1] });
      setRunning(false);
    }
  });

  /** Another house or flash: the ball stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setNow(next);
  };
  /** Run at the right end begins at the left again. */
  const run = (on: boolean) => {
    if (on && now.leader_m >= LEADER_M[1]) setNow({ ...now, leader_m: LEADER_M[0] });
    setRunning(on);
  };

  // A check case's "Set it up": its flash, rods, house and leader.
  useCheckSetting("lightningrod", (setting) => {
    if (preview) return false;
    set({
      radius_m: settingNumber(setting, "radius_m", now.radius_m),
      rods: settingNumber(setting, "rods", now.rods),
      rod_m: settingNumber(setting, "rod_m", now.rod_m),
      house_m: settingNumber(setting, "house_m", now.house_m),
      leader_m: settingNumber(setting, "leader_m", now.leader_m),
    });
    return true;
  });

  const scene = <SceneView setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.lightningrod.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setNow({ ...now, leader_m: LEADER_M[0] })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setNow({ ...now, ...PAIR })}>
            {p("pair")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setNow({ ...now, radius_m: WEAK_M })}>
            {p("weak")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart setup={now} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lightningrod.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LightningrodSliders now={now} onChange={set} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LightningrodTiles now={now} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
