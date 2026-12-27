import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CardhouseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CardhouseComputed, CardhouseModel, CardhouseTrick } from "./cardhouse-sections";
import { HouseView, NeedChart } from "./cardhouse-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cardhouse";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  FRICTION,
  LEAN_DEG,
  MOST_STOREYS,
  WIDEST_DEG,
  type CardhouseFigures,
  type Setup,
} from "./simulate/cardhouse";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a house stands before the next storey is built, and how long the drawn fall takes, s. */
const BUILD_S = 1.2;
const FALL_S = 1.1;
/** The preview's cards lie this many falls long before it begins again. */
const REST = 2.5;
/** The three tables to choose from: assumed, no measured one's. */
const TABLES: [string, number][] = [
  ["slippery", 0.2],
  ["middle", 0.35],
  ["grippy", 0.6],
];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The house of cards (`experiments.cardhouse`): storey by storey until its feet need more friction than there is, from
 * the browser port (`simulate/cardhouse.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function CardhousePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cardhouse as CardhouseRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cardhouse"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cardhouse.at.house")}</p>
          <p>{t("experiments.cardhouse.at.you")}</p>
        </>
      }
      whatHappens={<CardhouseModel />}
      computed={<CardhouseComputed />}
      sweetSpot={<CardhouseTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CardhousePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A house growing until it falls, again and again, for the overview. */
export function CardhousePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cardhouse as CardhouseRequest | undefined;
  return start ? <CardhousePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds. */
function statusKind(setup: Setup, at: CardhouseFigures): string {
  if (at.tallest === 0) return "none";
  if (at.gives) return at.gives;
  if (setup.lean_deg > WIDEST_DEG) return "wide";
  if (at.any_height) return "any";
  if (at.tallest === MOST_STOREYS) return "eight";
  return setup.storeys === at.tallest ? "last" : "holds";
}

function Status({ setup, at }: { setup: Setup; at: CardhouseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, 3, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.cardhouse.play.status.${statusKind(setup, at)}`, {
        need: n(at.needed),
        bare: n(at.bare),
        upstairs: n(at.upstairs ?? 0),
        ceiling: n(at.ceiling),
        table: n(setup.table),
        card: n(setup.card),
        tallest: formatNumber(at.tallest, 0, locale),
      })}
    </p>
  );
}

/** Three tables, and the lean at which these frictions hold any height. */
function Choices({ at, onChange }: { at: CardhouseFigures; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Rounded down to the slider's step: rounded up, the highest house would slide.
  const enough = Math.floor(at.any_deg * 2) / 2;
  return (
    <div className="flex flex-wrap gap-2">
      {TABLES.map(([key, table]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange({ table })}>
          {t(`experiments.cardhouse.play.${key}`, { mu: formatNumber(table, 2, locale) })}
        </Button>
      ))}
      <Button
        variant="secondary"
        size="sm"
        disabled={enough < LEAN_DEG[0]}
        onClick={() => onChange({ lean_deg: enough })}
      >
        {t("experiments.cardhouse.play.enough")}
      </Button>
    </div>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cardhouse.play.${key}`);
  return (
    <>
      <SliderField
        label={p("storeys")}
        unit=""
        value={setup.storeys}
        min={1}
        max={MOST_STOREYS}
        step={1}
        digits={0}
        hint={p("storeys_hint")}
        onChange={(v) => {
          const storeys = clamp(Math.round(v), [1, MOST_STOREYS]);
          // A second storey needs a laid card that reaches: the pairs are pushed together for it.
          onChange({ storeys, lean_deg: storeys > 1 ? Math.min(WIDEST_DEG, setup.lean_deg) : setup.lean_deg });
        }}
      />
      <SliderField
        label={p("lean")}
        unit="°"
        value={setup.lean_deg}
        min={LEAN_DEG[0]}
        max={LEAN_DEG[1]}
        step={0.5}
        digits={1}
        marks={[WIDEST_DEG]}
        hint={p("lean_hint")}
        onChange={(v) => {
          const lean = clamp(v, LEAN_DEG);
          onChange({ lean_deg: lean, storeys: lean > WIDEST_DEG ? 1 : setup.storeys });
        }}
      />
      <SliderField
        label={p("table")}
        unit=""
        value={setup.table}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        hint={p("table_hint")}
        onChange={(v) => onChange({ table: clamp(v, FRICTION) })}
      />
      <SliderField
        label={p("card")}
        unit=""
        value={setup.card}
        min={FRICTION[0]}
        max={FRICTION[1]}
        step={0.01}
        digits={2}
        hint={p("card_hint")}
        onChange={(v) => onChange({ card: clamp(v, FRICTION) })}
      />
    </>
  );
}

function Tiles({ setup, at }: { setup: Setup; at: CardhouseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.cardhouse.play.${key}`, o);
  return (
    <Figures
      tiles={[
        {
          key: "need",
          label: p("need"),
          value: at.needed,
          digits: 3,
          tone: at.needed > setup.table ? "warning" : "neutral",
          note: p("need_note"),
        },
        {
          key: "upstairs",
          label: p("upstairs"),
          value: at.upstairs,
          digits: 3,
          tone: (at.upstairs ?? 0) > setup.card ? "warning" : "neutral",
          note: p("upstairs_note"),
        },
        {
          key: "push",
          label: p("push"),
          value: at.push,
          digits: 2,
          note: p("push_note", { press: formatNumber(at.press, 2, locale) }),
        },
        { key: "ceiling", label: p("ceiling"), value: at.ceiling, digits: 3, note: p("ceiling_note") },
        { key: "any", label: p("any"), value: at.any_deg, digits: 1, unit: "°", note: p("any_note") },
      ]}
    />
  );
}

function CardhousePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  // The visitor builds, so on the page the first pair waits until the run button is pressed.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // Seconds since the last storey was built; under a house that does not hold, since it began to fall.
  const [clock, setClock] = useState(0);
  const at = figures(setup);
  const most = setup.lean_deg <= WIDEST_DEG ? MOST_STOREYS : 1;
  const fallen = clock / FALL_S;
  // Not running, a house that does not hold lies on the table: nobody watches it fall.
  const over = at.holds ? setup.storeys >= most : fallen >= 1 || !running;

  const build = (storeys: number) => {
    setSetup((was) => ({ ...was, storeys }));
    setClock(0);
  };
  useFrameLoop(running && (preview || !over), (dt) => {
    if (at.holds && setup.storeys < most && clock >= BUILD_S) build(setup.storeys + 1);
    else if (preview && over && fallen >= REST) build(1);
    else setClock((was) => was + dt);
  });

  const show = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(0);
    setRunning(false);
  };
  /** Run: on from here, or once more from a single pair where the house is down or at its highest. */
  const run = (on: boolean) => {
    if (on && over) build(1);
    setRunning(on);
  };

  // A check case's "Set it up": its house, standing or not.
  useCheckSetting("cardhouse", (setting) => {
    if (preview) return false;
    show({
      lean_deg: settingNumber(setting, "lean_deg", setup.lean_deg),
      table: settingNumber(setting, "table", setup.table),
      card: settingNumber(setting, "card", setup.card),
      storeys: settingNumber(setting, "storeys", setup.storeys),
    });
    return true;
  });

  const fall = at.holds ? 0 : running ? Math.min(1, fallen) : 1;
  const scene = <HouseView setup={setup} at={at} fall={fall} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.cardhouse.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={run}
            started={setup.storeys > 1 && !over}
            disabled={at.holds && most === 1}
          />
          <RestartButton onClick={() => build(1)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices at={at} onChange={show} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NeedChart setup={setup} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} at={at} />
          <Sliders setup={setup} onChange={show} />
          <Tiles setup={setup} at={at} />
        </div>
      </div>
    </WidgetCard>
  );
}
