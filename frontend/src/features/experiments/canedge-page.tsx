import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CanedgeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CanedgeComputed, CanedgeModel, CanedgeTrick } from "./canedge-sections";
import { CentreChart, EdgeView } from "./canedge-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/canedge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CANS, figures, SHELL_G, TILT_DEG, type CanSize, type EdgeFigures, type Setup } from "./simulate/canedge";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the can takes from its edge to its side, s: drawn, not computed. */
const FALL_S = 0.7;
/** The preview's can is filled and emptied between these, ml, in this many seconds: it stands all the time. */
const PREVIEW = { least: 40, most: 200, seconds: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** What the can is doing: held on its edge, standing there alone, or falling, for `t` seconds, and lying at the end. */
type Doing = { kind: "held" } | { kind: "alone" } | { kind: "falling"; t: number };

const HELD: Doing = { kind: "held" };

/** The can once no one holds it: it stands, or it falls, at once for a reader who asked for reduced motion. */
function letGo(setup: Setup): Doing {
  if (figures(setup).stands) return { kind: "alone" };
  return { kind: "falling", t: prefersReducedMotion(false) ? FALL_S : 0 };
}

const leanOf = (doing: Doing) =>
  doing.kind === "falling" ? TILT_DEG + (90 - TILT_DEG) * Math.min(1, doing.t / FALL_S) ** 2 : TILT_DEG;

/** What a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  const can = String(setting.can ?? now.can);
  return {
    can: can in CANS ? (can as CanSize) : now.can,
    water_ml: settingNumber(setting, "water_ml", now.water_ml),
    shell_g: settingNumber(setting, "shell_g", now.shell_g),
  };
}

/**
 * The can on its edge (`experiments.canedge`): a drinks can held slanting on the step round its bottom, filled as the reader
 * likes and let go, from the browser port (`simulate/canedge.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CanedgePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.canedge as CanedgeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="canedge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.canedge.at.trick")}</p>
          <p>{t("experiments.canedge.at.here")}</p>
        </>
      }
      whatHappens={<CanedgeModel />}
      computed={<CanedgeComputed />}
      sweetSpot={<CanedgeTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CanedgePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The can standing while the water in it rises and falls, for the overview. */
export function CanedgePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.canedge as CanedgeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const { least, most, seconds } = PREVIEW;
  const setup = {
    ...start,
    water_ml: (least + most) / 2 + ((most - least) / 2) * Math.sin((2 * Math.PI * clock) / seconds),
  };
  return <EdgeView setup={setup} shown={figures(setup)} leanDeg={TILT_DEG} />;
}

/** Which of the page's sentences holds. */
function verdict(setup: Setup, shown: EdgeFigures, doing: Doing): string {
  if (doing.kind === "held") return shown.stands ? "held_over" : "held_beside";
  if (shown.stands) return "stands";
  if (shown.lowest_ml === null) return "never";
  return setup.water_ml < shown.lowest_ml ? "too_little" : "too_much";
}

function Status({ setup, shown, doing }: { setup: Setup; shown: EdgeFigures; doing: Doing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = { mm: formatNumber(Math.abs(shown.centre_mm - shown.contact_mm), 1, locale) };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.canedge.play.status.${verdict(setup, shown, doing)}`, values)}
    </p>
  );
}

function CanSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.canedge.play.${key}`);
  const printed = CANS[setup.can][0];
  return (
    <>
      <SliderField
        label={p("water")}
        unit="ml"
        value={setup.water_ml}
        min={0}
        max={printed}
        step={1}
        digits={0}
        marks={[100, 200]}
        hint={p("water_hint")}
        onChange={(v) => onChange({ water_ml: clamp(v, 0, printed) })}
      />
      <SliderField
        label={p("shell")}
        unit="g"
        value={setup.shell_g}
        min={SHELL_G[0]}
        max={SHELL_G[1]}
        step={1}
        digits={0}
        marks={[14]}
        hint={p("shell_hint")}
        onChange={(v) => onChange({ shell_g: clamp(v, ...SHELL_G) })}
      />
    </>
  );
}

function EdgeTiles({ shown }: { shown: EdgeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.canedge.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "lowest", label: p("lowest"), value: shown.lowest_ml, digits: 0, unit: "ml" },
        { key: "highest", label: p("highest"), value: shown.highest_ml, digits: 0, unit: "ml" },
        { key: "share", label: p("share"), value: 100 * shown.share, digits: 0, unit: "%" },
        { key: "tilt", label: p("tilt"), value: shown.lean_deg, digits: 1, unit: "°" },
        { key: "contact", label: p("contact"), value: shown.contact_mm, digits: 1, unit: "mm" },
        { key: "brim", label: p("brim"), value: shown.brim_ml, digits: 0, unit: "ml" },
      ]}
    />
  );
}

function CanedgePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.canedge.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [doing, setDoing] = useState<Doing>(HELD);
  const shown = figures(setup);

  // A can that stands alone is filled where it stands, and falls once it no longer can; one that fell is taken up again.
  const change = (some: Partial<Setup>) => {
    const next = { ...setup, ...some };
    setSetup(next);
    setDoing(doing.kind === "alone" ? letGo(next) : HELD);
  };

  useFrameLoop(doing.kind === "falling" && doing.t < FALL_S, (dt) =>
    setDoing((was) => (was.kind === "falling" ? { kind: "falling", t: was.t + dt } : was)),
  );

  // A check case's "Set it up": its can and water, held on its edge.
  useCheckSetting("canedge", (setting) => {
    setSetup((was) => setupFrom(was, setting));
    setDoing(HELD);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={() => setDoing(doing.kind === "held" ? letGo(setup) : HELD)}>
          {p(doing.kind === "held" ? "let_go" : "hold")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("can")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.can}
            onChange={(can: string) => {
              if (can in CANS)
                change({ can: can as CanSize, water_ml: Math.min(setup.water_ml, CANS[can as CanSize][0]) });
            }}
            options={Object.keys(CANS).map((can) => ({ value: can, label: `${can}\u00a0ml` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <EdgeView setup={setup} shown={shown} leanDeg={leanOf(doing)} held={doing.kind === "held"} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CentreChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.canedge.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} doing={doing} />
          <CanSliders setup={setup} onChange={change} />
          <EdgeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
