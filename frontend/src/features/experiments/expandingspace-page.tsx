import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ExpandingspaceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/expandingspace";
import { ExhibitFrame } from "./exhibit-frame";
import { ExpandingspaceComputed, ExpandingspaceModel, ExpandingspaceTrick } from "./expandingspace-sections";
import { SupernovaView, UniverseMap } from "./expandingspace-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALLOWED,
  bestFlat,
  DARK,
  figures,
  HARDLY,
  MATTER,
  measured,
  POINT_COUNT,
  ROUNDING,
  type ExpandingspaceFigures,
  type Setup,
} from "./simulate/expandingspace";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The universes a button sets. */
const PRESETS = [
  { key: "matter", matter: 1, dark: 0 },
  { key: "empty", matter: 0, dark: 0 },
  { key: "mix", matter: 0.3, dark: 0.7 },
] as const;

/** The preview goes from matter alone to 70 percent dark energy and back: so long still, on the way, still, and back, s. */
const PREVIEW = { rest: 1, there: 3, stay: 3, back: 1 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A share as percent and back, without the last digits' dust. */
const percentOf = (share: number) => Math.round(1e6 * share) / 1e4;

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.expandingspace.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * The stars that were too faint (`experiments.expandingspace`): 31 measured points of exploding stars against universes of
 * matter and dark energy, from the browser port (`simulate/expandingspace.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function ExpandingspacePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.expandingspace as ExpandingspaceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="expandingspace"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.expandingspace.at.lamp")}</p>
          <p>{t("experiments.expandingspace.at.points")}</p>
          <p>{t("experiments.expandingspace.at.guess")}</p>
        </>
      }
      whatHappens={<ExpandingspaceModel />}
      computed={<ExpandingspaceComputed />}
      sweetSpot={<ExpandingspaceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ExpandingspacePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Dark energy added until the curve runs through the points, for the overview. */
export function ExpandingspacePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.expandingspace as ExpandingspaceRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

/** The preview's dark energy `seconds` after its start. */
function previewDark(seconds: number): number {
  const { rest, there, stay, back } = PREVIEW;
  const at = seconds % (rest + there + stay + back);
  const share = at < rest + there + stay ? (at - rest) / there : 1 - (at - rest - there - stay) / back;
  return 0.7 * clamp(share, [0, 1]);
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const dark = previewDark(seconds);
  return <SupernovaView setup={{ ...start, matter: 1 - dark, dark }} />;
}

/** The line that says what becomes of this universe and whether the points allow it. */
function useStatus({ matter }: Setup, { slowing, worse }: ExpandingspaceFigures): string {
  const { p } = useWords();
  const speeds = matter > 0 ? "turned" : "always";
  const pace = Math.abs(slowing) <= ROUNDING ? "coasts" : slowing > 0 ? "brakes" : speeds;
  const fit = worse <= ALLOWED ? "fits" : worse <= HARDLY ? "hardly" : "not";
  return `${p(`pace.${pace}`)} ${p(`fit.${fit}`)}`;
}

/**
 * A slider of whole numbers that keeps to its ends. Someone who types 40 where 31 is the last and already chosen changes
 * nothing, so the field would go on saying 40: it is drawn anew then.
 */
function WholeSlider({
  label,
  unit,
  hint,
  value,
  ends,
  onChange,
}: {
  label: string;
  unit: string;
  hint: string;
  value: number;
  ends: readonly [number, number];
  onChange: (v: number) => void;
}) {
  const [refused, setRefused] = useState(0);
  return (
    <SliderField
      key={refused}
      label={label}
      unit={unit}
      value={value}
      min={ends[0]}
      max={ends[1]}
      step={1}
      digits={0}
      hint={hint}
      onChange={(v) => {
        const kept = clamp(Math.round(v), ends);
        if (kept === value) setRefused((n) => n + 1);
        else onChange(kept);
      }}
    />
  );
}

/** What it is made of, and the point looked at. */
function ExpandingspaceControls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <WholeSlider
        label={p("matter")}
        unit="%"
        value={percentOf(setup.matter)}
        ends={[percentOf(MATTER[0]), percentOf(MATTER[1])]}
        hint={p("matter_hint")}
        onChange={(v) => onChange({ matter: clamp(v / 100, MATTER) })}
      />
      <WholeSlider
        label={p("dark")}
        unit="%"
        value={percentOf(setup.dark)}
        ends={[percentOf(DARK[0]), percentOf(DARK[1])]}
        hint={p("dark_hint")}
        onChange={(v) => onChange({ dark: clamp(v / 100, DARK) })}
      />
      <WholeSlider
        label={p("point")}
        unit=""
        value={setup.point + 1}
        ends={[1, POINT_COUNT]}
        hint={p("point_hint")}
        onChange={(v) => onChange({ point: v - 1 })}
      />
    </>
  );
}

/** What the model says about this universe and the point looked at. */
function ExpandingspaceTiles({ setup, shown }: { setup: Setup; shown: ExpandingspaceFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share_tile"), value: shown.share_pct, digits: 0, unit: "%" },
        { key: "farther", label: p("farther_tile"), value: shown.farther_pct, digits: 1, unit: "%" },
        { key: "misfit", label: p("misfit_tile"), value: shown.misfit, digits: 0 },
        { key: "slowing", label: p("slowing_tile"), value: shown.slowing, digits: 2 },
        { key: "turn", label: p("turn_tile"), value: shown.turn_gyr, digits: 1, unit: p("gyr") },
        { key: "redshift", label: p("redshift_tile"), value: measured()[setup.point].z, digits: 3 },
        { key: "travel", label: p("travel_tile"), value: shown.travel_gyr, digits: 1, unit: p("gyr") },
      ]}
    />
  );
}

function ExpandingspacePlay({ start }: { start: Setup }) {
  const { p, locale } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));

  useCheckSetting("expandingspace", (setting) => {
    change({
      matter: settingNumber(setting, "matter", setup.matter),
      dark: settingNumber(setting, "dark", setup.dark),
      point: settingNumber(setting, "point", setup.point),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={PRESETS.map(({ key, matter, dark }) => (
        <Button
          key={key}
          size="sm"
          variant="secondary"
          aria-label={p(`presets.${key}_name`)}
          onClick={() => change({ matter, dark })}
        >
          {p(`presets.${key}`)}
        </Button>
      ))}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SupernovaView setup={setup} onPoint={(point) => change({ point })} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <UniverseMap setup={setup} onUniverse={(matter, dark) => change({ matter, dark })} />
            <figcaption className="text-center text-caption text-muted">
              {p("map_caption", { matter: formatNumber(100 * bestFlat(), 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <ExpandingspaceControls setup={setup} onChange={change} />
          <ExpandingspaceTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
