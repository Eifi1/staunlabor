import { useMemo, useState } from "react";
import { SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DunesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dunes";
import { DunesComputed, DunesModel, DunesTrick } from "./dunes-sections";
import { ChaseView, YEARS_PER_SECOND, type Which } from "./dunes-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, gap, HEIGHT_M, type Chase, type ChaseFigures } from "./simulate/dunes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the preview stands at the meeting before it begins anew, in years of the drawing. */
const PREVIEW_REST = 1;

const clamp = (v: number) => Math.min(HEIGHT_M[1], Math.max(HEIGHT_M[0], v));

/** The chase a check case asks for, over the reader's. */
function chaseFrom(current: Chase, setting: CheckSetting): Chase {
  return {
    wind: setting.wind === "hastenrath" ? "hastenrath" : "finkel",
    rear_m: settingNumber(setting, "rear_m", current.rear_m),
    front_m: settingNumber(setting, "front_m", current.front_m),
  };
}

/**
 * The dune that walks (`experiments.dunes`): two dunes from above, the low one behind the high one, and one of them cut
 * open with marked grains going round in it. From the browser port (`simulate/dunes.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DunesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dunes as DunesRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dunes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dunes.at.desert")}</p>
          <p>{t("experiments.dunes.at.page")}</p>
        </>
      }
      whatHappens={<DunesModel />}
      computed={<DunesComputed />}
      sweetSpot={<DunesTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DunesPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The low dune catching up, over and over, for the overview. */
export function DunesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dunes as DunesRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Chase } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [passed, setPassed] = useState(0);
  useFrameLoop(running, (dt) => setPassed((years) => years + dt * YEARS_PER_SECOND));
  const meets = figures(start).meets ?? Infinity;
  return <ChaseView chase={start} years={Math.min(meets, passed % (meets + PREVIEW_REST))} look="rear" />;
}

function DuneSliders({ chase, onChange }: { chase: Chase; onChange: (next: Partial<Chase>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dunes.play.${key}`);
  const field = (key: "rear_m" | "front_m") => (
    <SliderField
      label={p(key)}
      unit="m"
      value={chase[key]}
      min={HEIGHT_M[0]}
      max={HEIGHT_M[1]}
      step={0.5}
      digits={1}
      onChange={(v) => onChange({ [key]: clamp(v) })}
    />
  );
  return (
    <>
      {field("rear_m")}
      {field("front_m")}
    </>
  );
}

/** How the chase stands, in a sentence. */
function useStatus(chase: Chase, shown: ChaseFigures, years: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.dunes.play.status.${key}`, o);
  if (shown.meets === null) {
    const left = { gap: n(gap(chase, years), 0) };
    return chase.rear_m === chase.front_m ? s("equal", left) : s("behind", left);
  }
  if (years < shown.meets) return s("chasing", { gap: n(gap(chase, years), 0), years: n(shown.meets, 1) });
  return `${s("met", { years: n(shown.meets, 1) })} ${s(shown.outcome, { share: n(100 * shown.volumes, 1) })}`;
}

function DuneTiles({ shown }: { shown: ChaseFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dunes.play.${key}`);
  const pair = (which: Which) => [
    { key: "speed", label: p("speed"), value: shown[`${which}_speed` as const], digits: 1, unit: p("metres_a_year") },
    { key: "sand", label: p("sand"), value: shown[`${which}_sand` as const], digits: 0, unit: p("cubes_a_year") },
    { key: "turnover", label: p("turnover"), value: shown[`${which}_turnover` as const], digits: 1, unit: p("years") },
  ];
  return (
    <>
      <Figures title={p("rear")} tiles={pair("rear")} />
      <Figures title={p("front")} tiles={pair("front")} />
    </>
  );
}

function DunesPlay({ start }: { start: DunesRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [chase, setChase] = useState<Chase>(start);
  const [passed, setPassed] = useState(0);
  const [look, setLook] = useState<Which>("rear");
  const shown = useMemo(() => figures(chase), [chase]);
  // What follows the meeting is not computed: the clock stands there.
  const years = Math.min(passed, shown.meets ?? Infinity);
  const met = shown.meets !== null && years >= shown.meets;
  const moving = running && !met;
  const status = useStatus(chase, shown, years);
  useFrameLoop(moving, (dt) => setPassed((now) => now + dt * YEARS_PER_SECOND));

  /** Other dunes start anew, 60 m apart. */
  const change = (next: Partial<Chase>) => {
    setChase((now) => ({ ...now, ...next }));
    setPassed(0);
  };

  // A check case's "Set it up": the case's wind and heights.
  useCheckSetting("dunes", (setting) => {
    change(chaseFrom(chase, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.dunes.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={moving}
            onRunningChange={(on) => {
              if (on && met) setPassed(0);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setPassed(0)} />
          <Button size="sm" disabled={shown.meets === null || met} onClick={() => setPassed(shown.meets ?? 0)}>
            <SkipForward className="size-4" aria-hidden />
            {p("skip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("look")}
            labelPlacement="above"
            size="sm"
            value={look}
            onChange={(which: Which) => setLook(which)}
            options={(["rear", "front"] as const).map((value) => ({ value, label: p(value) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ChaseView chase={chase} years={years} look={look} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DuneSliders chase={chase} onChange={change} />
          <ToggleGroup
            label={p("wind")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chase.wind}
            onChange={(wind: Chase["wind"]) => change({ wind })}
            options={(["finkel", "hastenrath"] as const).map((value) => ({ value, label: p(value) }))}
          />
          <DuneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
