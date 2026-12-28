import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { EmptyforceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/emptyforce";
import { EmptyforceComputed, EmptyforceModel, EmptyforceTrick } from "./emptyforce-sections";
import { carried, ForceChart, gapText, MirrorView, pressureText, scaled } from "./emptyforce-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, GAP_NM, MIRRORS, THICK_UM, type ForceFigures, type Mirror, type Setup } from "./simulate/emptyforce";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's gap goes to and fro round this one, nm, by this power of e either way, once in so many seconds. */
const PREVIEW = { middle_nm: 150, reach: 1.6, period_s: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The mirrors a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    mirror: MIRRORS.find((mirror) => mirror === setting.mirror) ?? current.mirror,
    gap_nm: settingNumber(setting, "gap_nm", current.gap_nm),
    thick_um: settingNumber(setting, "thick_um", current.thick_um),
  };
}

/** How hard the mirrors press together at this gap, and whether that carries the lower one. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: ForceFigures,
  locale: string,
): string {
  const state = carried(shown.times);
  return t(`experiments.emptyforce.play.status.${state}`, {
    gap: gapText(setup.gap_nm, locale),
    pressure: pressureText(shown.pressure_pa, locale),
    times: formatSig(state === "falls" ? 1 / shown.times : shown.times, locale, 3),
  });
}

/**
 * Two uncharged mirrors in empty space (`experiments.emptyforce`): the force that draws them together by their gap, and the gap at which
 * it carries the lower one, from the browser port (`simulate/emptyforce.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function EmptyforcePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.emptyforce as EmptyforceRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="emptyforce"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.emptyforce.at.mirrors")}</p>
          <p>{t("experiments.emptyforce.at.closer")}</p>
        </>
      }
      whatHappens={<EmptyforceModel />}
      computed={<EmptyforceComputed />}
      sweetSpot={<EmptyforceTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EmptyforcePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The mirrors drawing near and apart, the lower one now hanging, now propped up, for the overview. */
export function EmptyforcePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.emptyforce as EmptyforceRequest | undefined;
  return start ? <EmptyforcePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The mirrors' matter, the gap, the lower one's thickness, what comes of it and the figures, in the column beside the views. */
function EmptyforceControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ForceFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.emptyforce.play.${key}`);
  return (
    <>
      <SliderField
        label={p("gap")}
        hint={p("gap_hint")}
        unit="nm"
        min={GAP_NM[0]}
        max={GAP_NM[1]}
        step={1}
        digits={1}
        log
        marks={[100, 1000]}
        value={setup.gap_nm}
        onChange={(v) => onSetup({ ...setup, gap_nm: clamp(v, GAP_NM) })}
      />
      <SliderField
        label={p("thickness")}
        hint={p("thickness_hint")}
        unit="µm"
        min={THICK_UM[0]}
        max={THICK_UM[1]}
        step={1}
        digits={0}
        log
        marks={[100, 1000]}
        value={setup.thick_um}
        onChange={(v) => onSetup({ ...setup, thick_um: Math.round(clamp(v, THICK_UM)) })}
      />
      <ToggleGroup
        label={p("mirror")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.mirror}
        onChange={(v: Mirror) => onSetup({ ...setup, mirror: v })}
        options={MIRRORS.map((mirror) => ({ value: mirror, label: t(`experiments.emptyforce.mirrors.${mirror}`) }))}
      />
      <p role="status" className="min-h-[3lh] lg:min-h-[2lh] 2xl:min-h-[3lh] text-sm font-medium text-primary">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "force", label: p("force_tile"), ...scaled(shown.force_n, "N") },
          { key: "hold", label: p("hold_tile"), value: shown.hold_nm, digits: 1, unit: "nm" },
          { key: "kept", label: p("kept_tile"), value: 100 * shown.kept, digits: 0, unit: "%" },
          { key: "longest", label: p("longest_tile"), value: shown.longest_nm, digits: 0, unit: "nm" },
        ]}
      />
    </>
  );
}

function EmptyforcePlay({
  setup: set,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));

  // A check case's "Set it up": its mirrors, its gap and the thickness.
  useCheckSetting("emptyforce", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(set, setting));
    return true;
  });

  const swing = PREVIEW.reach * Math.sin((2 * Math.PI * clock) / PREVIEW.period_s);
  const setup = preview ? { ...set, gap_nm: PREVIEW.middle_nm * Math.exp(swing) } : set;
  const shown = figures(setup);
  const scene = <MirrorView setup={setup} shown={shown} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.emptyforce.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            disabled={setup.gap_nm / 2 < GAP_NM[0]}
            onClick={() => onSetup({ ...setup, gap_nm: setup.gap_nm / 2 })}
          >
            {p("halve")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onSetup({ ...setup, gap_nm: shown.hold_nm })}>
            {p("balance")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.emptyforce.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EmptyforceControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
