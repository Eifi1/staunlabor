import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpacejunkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spacejunk";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALTITUDE_KM,
  figures,
  FLEETS,
  FRAGMENTS,
  fragmentsAfter,
  SATELLITES,
  YEARS,
  type Fleet,
  type Shell,
  type ShellFigures,
} from "./simulate/spacejunk";
import { SpacejunkComputed, SpacejunkModel, SpacejunkTrick } from "./spacejunk-sections";
import { SceneView, TimeChart, type Stretch } from "./spacejunk-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Years a second, on the page and in the preview; how long the star of a crash is drawn, seconds. */
const PACE = 40;
const PREVIEW_PACE = 100;
const CRASH_S = 1;
/** The preview starts this far into its thousand years: its first frame is the still of a list's card. */
const PREVIEW_FROM = 300;
/** The authors' own run: the 400 satellites of 1999 between 900 and 1000 km, and 200 heavy fragments. */
const IN_1999: Shell = { altitude_km: 900, satellites: 400, fragments: 200, fleet: "all_1999" };
/** The satellites' track is one of powers of ten: its least number over the stop at naught. */
const LEAST_SATELLITES = 10;
const FLEET_NAMES: readonly Fleet[] = ["all_1999", "payloads_1999", "all_2025"];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Junk that makes junk (`experiments.spacejunk`): a band round the Earth with satellites kept at their number, the
 * fragments of their collisions and the thin air that clears them away, from the browser port (`simulate/spacejunk.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpacejunkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spacejunk as SpacejunkRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spacejunk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spacejunk.at.crash")}</p>
          <p>{t("experiments.spacejunk.at.bullet")}</p>
          <p>{t("experiments.spacejunk.at.you")}</p>
        </>
      }
      whatHappens={<SpacejunkModel />}
      computed={<SpacejunkComputed />}
      sweetSpot={<SpacejunkTrick shell={IN_1999} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpacejunkPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The band of 1999 filling up over a thousand years, again and again, for the overview. */
export function SpacejunkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <SpacejunkPlay start={IN_1999} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(shell: Shell, shown: ShellFigures): string {
  if (shell.satellites === 0) return "empty";
  if (shown.ceiling === null) return "runaway";
  if (Math.abs(shown.ceiling - shell.fragments) < 0.5) return "steady";
  return shown.ceiling > shell.fragments ? "grows" : "shrinks";
}

function Status({ shell, shown }: { shell: Shell; shown: ShellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.spacejunk.play.status.${statusKind(shell, shown)}`, {
        satellites: n(shell.satellites),
        critical: n(Math.ceil(shown.critical)),
        ceiling: n(shown.ceiling ?? 0),
      })}
    </p>
  );
}

function Sliders({
  shell,
  fragments,
  onChange,
  onFragments,
}: {
  shell: Shell;
  /** The heavy fragments at the start, not those of now. */
  fragments: number;
  onChange: (next: Partial<Shell>) => void;
  onFragments: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spacejunk.play.${key}`);
  return (
    <>
      <SliderField
        label={p("satellites")}
        unit=""
        value={shell.satellites}
        min={LEAST_SATELLITES}
        max={SATELLITES[1]}
        step={1}
        digits={0}
        log
        zeroStop
        hint={p("satellites_hint")}
        onChange={(v) => onChange({ satellites: Math.round(clamp(v, SATELLITES)) })}
      />
      <SliderField
        label={p("altitude")}
        unit="km"
        value={shell.altitude_km}
        min={ALTITUDE_KM[0]}
        max={ALTITUDE_KM[1]}
        step={10}
        digits={0}
        marks={[600, 900]}
        hint={p("altitude_hint")}
        onChange={(v) => onChange({ altitude_km: clamp(v, ALTITUDE_KM) })}
      />
      <SliderField
        label={p("fragments")}
        unit=""
        value={fragments}
        min={FRAGMENTS[0]}
        max={FRAGMENTS[1]}
        step={10}
        digits={0}
        hint={p("fragments_hint")}
        onChange={(v) => onFragments(Math.round(clamp(v, FRAGMENTS)))}
      />
    </>
  );
}

function Tiles({ shown }: { shown: ShellFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spacejunk.play.${key}`);
  const years = (key: string, value: number | null, note: string) => ({
    key,
    label: p(key),
    value,
    digits: value !== null && value < 100 ? 1 : 0,
    unit: p("years"),
    note,
  });
  return (
    <Figures
      tiles={[
        {
          key: "critical",
          label: p("critical"),
          value: Math.ceil(shown.critical),
          digits: 0,
          note: p("critical_note"),
        },
        { key: "offspring", label: p("offspring"), value: shown.offspring, digits: 2, note: p("offspring_note") },
        {
          key: "ceiling",
          label: p("ceiling"),
          value: shown.ceiling,
          digits: 0,
          note: p(shown.ceiling === null ? "ceiling_none" : "ceiling_note"),
        },
        {
          key: "change",
          label: p("change"),
          // A band that has run away gains more a year than anyone reads.
          value: shown.change_per_year > 1e6 ? null : shown.change_per_year,
          digits: Math.abs(shown.change_per_year) < 100 ? 1 : 0,
          note: p(shown.change_per_year > 1e6 ? "change_over" : "change_note"),
        },
        {
          key: "in_1000",
          label: p("in_1000"),
          value: shown.in_1000_years > 1e6 ? null : shown.in_1000_years,
          digits: 0,
          note: p(shown.in_1000_years > 1e6 ? "change_over" : "in_1000_note"),
        },
        years("doubles", shown.double_years, p(shown.double_years === null ? "doubles_never" : "doubles_note")),
        { key: "chance", label: p("chance"), value: 100 * shown.chance, digits: 1, unit: "%", note: p("chance_note") },
        years("lifetime", shown.lifetime_years, p("lifetime_note")),
        {
          key: "air",
          label: p("air"),
          value: shown.air_mg_km3,
          digits: shown.air_mg_km3 < 100 ? 1 : 0,
          unit: "mg/km³",
          note: p("air_note"),
        },
      ]}
    />
  );
}

/** Which objects are up there, the threshold and the band of 1999, above the sliders. */
function Choices({
  fleet,
  critical,
  onChange,
  onYear1999,
}: {
  fleet: Fleet;
  critical: number;
  onChange: (next: Partial<Shell>) => void;
  onYear1999: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spacejunk.play.${key}`);
  const tip = Math.ceil(critical);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("fleet")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={fleet}
        onChange={(v: Fleet) => onChange({ fleet: v })}
        options={FLEET_NAMES.map((name) => ({ value: name, label: p(`fleets.${name}`) }))}
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={tip > SATELLITES[1]}
        onClick={() => onChange({ satellites: tip })}
      >
        {p("tip")}
      </Button>
      <Button variant="secondary" size="sm" onClick={onYear1999}>
        {p("year_1999")}
      </Button>
    </div>
  );
}

function SpacejunkPlay({ start, preview = false, paused = false }: { start: Shell } & PreviewMode) {
  const { t } = useTranslation();
  // The visitor sets the band up first, so on the page the years stand still until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [fragments, setFragments] = useState(start.fragments);
  const [history, setHistory] = useState<Stretch[]>([{ year: 0, shell: start }]);
  const [year, setYear] = useState(preview ? PREVIEW_FROM : 0);
  const [star, setStar] = useState(0);

  const last = history[history.length - 1];
  const shell: Shell = { ...last.shell, fragments: fragmentsAfter(last.shell, year - last.year) };
  const shown = figures(shell);

  useFrameLoop(running || star > 0, (dt) => {
    setStar(Math.max(0, star - dt));
    if (preview) setYear((year + PREVIEW_PACE * dt) % YEARS);
    else if (running) {
      const next = Math.min(YEARS, year + PACE * dt);
      setYear(next);
      if (next >= YEARS) setRunning(false);
    }
  });

  /** Back to the year 0, with this band and its fragments. */
  const begin = (next: Shell) => {
    setFragments(next.fragments);
    setHistory([{ year: 0, shell: next }]);
    setYear(0);
    setStar(0);
  };
  const restart = () => begin({ ...last.shell, fragments });
  /** A change by hand holds from this year on: a new stretch, or the last one's if it began this very year. */
  const change = (next: Partial<Shell>) => {
    const kept = last.year === year ? history.slice(0, -1) : history;
    setHistory([...kept, { year, shell: { ...shell, ...next } }]);
  };
  const crash = () => {
    // Two satellites are gone, and each leaves its pieces; both are replaced.
    change({ fragments: shell.fragments + 2 * FLEETS[shell.fleet].pieces });
    setStar(CRASH_S);
    setRunning(true);
  };
  const set = (next: Shell) => {
    setRunning(false);
    begin(next);
  };

  // A check case's "Set it up": its band, satellites, fragments and objects, at the year 0.
  useCheckSetting("spacejunk", (setting) => {
    if (preview) return false;
    set({
      altitude_km: settingNumber(setting, "altitude_km", shell.altitude_km),
      satellites: Math.round(settingNumber(setting, "satellites", shell.satellites)),
      fragments: settingNumber(setting, "fragments", fragments),
      fleet: FLEET_NAMES.find((name) => name === setting.fleet) ?? shell.fleet,
    });
    return true;
  });

  const scene = <SceneView shell={shell} year={year} crashed={star > 0} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.spacejunk.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={year > 0}
            onRunningChange={(on) => {
              if (on && year >= YEARS) restart();
              setRunning(on);
            }}
          />
          <RestartButton onClick={restart} />
          <Button size="sm" disabled={shell.satellites < 2 || year >= YEARS} onClick={crash}>
            {p("play.crash")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices fleet={shell.fleet} critical={shown.critical} onChange={change} onYear1999={() => set(IN_1999)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart history={history} year={year} ceiling={shown.ceiling} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shell={shell} shown={shown} />
          <Sliders
            shell={shell}
            fragments={fragments}
            onChange={change}
            onFragments={(v) => begin({ ...last.shell, fragments: v })}
          />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
