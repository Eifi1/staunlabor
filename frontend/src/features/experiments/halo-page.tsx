import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HaloRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/halo";
import { ExhibitFrame } from "./exhibit-frame";
import { HaloComputed, HaloModel, HaloTrick } from "./halo-sections";
import { CrystalView, SkyView } from "./halo-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  glints,
  INCIDENCE_DEG,
  MOST_GLINTS,
  SEEN_NM,
  SUN_DEG,
  type HaloFigures,
  type Kind,
  type Setup,
} from "./simulate/halo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const KINDS: readonly Kind[] = ["tumbling", "flat"];
/** So many crystals glint as the page opens, and so many more come each second. */
const AT_FIRST = 600;
const PER_SECOND = 240;
/** The draw of the crystals: the same sky at every visit. */
const SEED = 22;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "kind">) => settingNumber(setting, key, current[key]);
  return {
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    incidence_deg: n("incidence_deg"),
    sun_deg: n("sun_deg"),
    nm: n("nm"),
  };
}

/**
 * The ring round the Sun (`experiments.halo`): a crystal of ice turned in the light and the sky full of such crystals, from the browser
 * port (`simulate/halo.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HaloPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halo as HaloRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="halo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.halo.at.sky")}</p>
          <p>{t("experiments.halo.at.you")}</p>
          <p>{t("experiments.halo.at.eyes")}</p>
        </>
      }
      whatHappens={<HaloModel />}
      computed={<HaloComputed />}
      sweetSpot={start && <HaloTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HaloPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ring filling up, crystal by crystal, for the overview. */
export function HaloPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.halo as HaloRequest | undefined;
  return start ? <HaloPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how far the crystal in hand turns the light, and whether it could do with less. */
function useStatus(setup: Setup, shown: HaloFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.halo.play.status.${key}`, values);
  const { nearest_deg, steady_deg, first_deg, away_deg } = shown;
  if (nearest_deg === null || steady_deg === null || first_deg === null) {
    return s("high", { sun: n(setup.sun_deg, 0), limit: n(shown.highest_deg) });
  }
  if (away_deg === null) return s("lost", { first: n(first_deg) });
  if (Math.round(10 * away_deg) === Math.round(10 * nearest_deg)) {
    return s(setup.kind === "flat" ? "edge_flat" : "edge", { away: n(away_deg) });
  }
  return s("out", { away: n(away_deg), least: n(nearest_deg), met: n(steady_deg, 0) });
}

function HaloSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.halo.play.${key}`);
  const fields = [
    { key: "incidence_deg", word: "met", unit: "°", ends: INCIDENCE_DEG, step: 1 },
    { key: "sun_deg", word: "sun", unit: "°", ends: SUN_DEG, step: 1 },
    { key: "nm", word: "colour", unit: "nm", ends: SEEN_NM, step: 10 },
  ] as const;
  return (
    <>
      {fields.map(({ key, word, unit, ends, step }) => (
        <SliderField
          key={key}
          label={p(word)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={0}
          hint={p(`${word}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: Math.round(clamp(v, ends)) })}
        />
      ))}
    </>
  );
}

function HaloTiles({ setup, shown, drawn }: { setup: Setup; shown: HaloFigures; drawn: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.halo.play.${key}`, values);
  const { steady_deg, violet_deg, near } = shown;
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "edge",
          label: p("edge_tile"),
          value: shown.nearest_deg,
          digits: 1,
          unit: "°",
          note: steady_deg === null ? p("edge_none") : p("edge_note", { met: n(steady_deg) }),
        },
        { key: "away", label: p("away_tile"), value: shown.away_deg, digits: 1, unit: "°" },
        {
          key: "red",
          label: p("red_tile"),
          value: shown.red_deg,
          digits: 1,
          unit: "°",
          note: violet_deg === null ? undefined : p("red_note", { violet: n(violet_deg) }),
        },
        {
          key: "near",
          label: p("near_tile"),
          value: near === null ? null : 100 * near,
          digits: 0,
          unit: "%",
          note: p("near_note"),
        },
        {
          key: "far",
          label: p("far_tile"),
          value: shown.farthest_deg,
          digits: 1,
          unit: "°",
          note: p("far_note"),
        },
        {
          key: "share",
          label: p("share_tile"),
          value: 100 * shown.share,
          digits: 0,
          unit: "%",
          note: p("share_note"),
        },
        {
          key: "index",
          label: p("index_tile"),
          value: shown.index,
          digits: 3,
          note: p("index_note", { nm: n(setup.nm, 0) }),
        },
        { key: "drawn", label: p("drawn_tile"), value: drawn, digits: 0, note: p("drawn_note") },
      ]}
    />
  );
}

function HaloPlay({ start, preview = false, paused = false }: { start: HaloRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [count, setCount] = useState(AT_FIRST);
  const [started, setStarted] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const all = useMemo(() => glints(setup.kind, setup.sun_deg, SEED, MOST_GLINTS), [setup.kind, setup.sun_deg]);
  const drawn = useMemo(() => all.slice(0, Math.floor(count)), [all, count]);
  const status = useStatus(setup, shown);

  useFrameLoop(running && count < MOST_GLINTS, (dt) => {
    const next = Math.min(MOST_GLINTS, count + dt * PER_SECOND);
    setCount(next);
    if (next >= MOST_GLINTS && !preview) setRunning(false);
  });
  /** Started again with the sky full, the crystals begin anew. */
  const go = (on: boolean) => {
    if (on) {
      setStarted(true);
      if (count >= MOST_GLINTS) setCount(0);
    }
    setRunning(on);
  };

  useCheckSetting("halo", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <SkyView setup={setup} shown={null} glints={drawn} />;

  const p = (key: string) => t(`experiments.halo.${key}`);
  const least = shown.steady_deg === null ? null : Math.round(shown.steady_deg);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={started} onRunningChange={go} />
          <RestartButton onClick={() => setCount(0)} onRunningChange={go} />
          <Button
            size="sm"
            disabled={least === null || least === setup.incidence_deg}
            onClick={() => least !== null && setSetup({ ...setup, incidence_deg: least })}
          >
            {p("play.least")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.kind")}
            labelPlacement="above"
            size="sm"
            value={setup.kind}
            onChange={(kind: Kind) => setSetup({ ...setup, kind })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`play.kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SkyView setup={setup} shown={shown} glints={drawn} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CrystalView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {p(`crystal.${setup.kind === "flat" ? "caption_flat" : "caption"}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HaloSliders setup={setup} onSetup={setSetup} />
          <HaloTiles setup={setup} shown={shown} drawn={drawn.length} />
        </div>
      </div>
    </WidgetCard>
  );
}
