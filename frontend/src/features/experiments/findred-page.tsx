import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FindredRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/findred";
import { ExhibitFrame } from "./exhibit-frame";
import { FindredRun, type Runs } from "./findred-run";
import { FindredComputed, FindredModel, FindredTrick } from "./findred-sections";
import { FieldView, TimesView } from "./findred-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { field, figures, way, type Answer, type Search, type SearchFigures } from "./simulate/findred";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own or within them. */
const THINGS = { lowest: 2, highest: 48 } as const;
const RED_PCT = { lowest: 0, highest: 100 } as const;
const LOOK_MS = { lowest: 20, highest: 150 } as const;
/** The model's looks are shown this many times slower than they are reckoned. */
const SLOWER = 10;
/** The field the model's card opens with. */
const FIRST_SEED = 2041;
/** The preview: its field, the moment it opens at and how long it rests on the T, ms of the model's clock. */
const PREVIEW = { seed: 2024, from_ms: 490, rest_ms: 300 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The one red thing pops out (`experiments.findred`): the visitor looks for a red T among blue, mixed
 * or red letters, against the clock, and sees what one letter more costs him; beside it a model that
 * looks only at the red ones, one after another. From the browser port (`simulate/findred.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults; the visitor's times
 * stay on the page.
 */
export function FindredPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.findred as FindredRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="findred"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.findred.at.field")}</p>
          <p>{t("experiments.findred.at.do")}</p>
          <p>{t("experiments.findred.at.private")}</p>
        </>
      }
      whatHappens={<FindredModel />}
      computed={<FindredComputed />}
      sweetSpot={<FindredTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FindredPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The model at work among red letters, for the overview. */
export function FindredPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.findred as FindredRequest | undefined;
  return start ? <PreviewSearch start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewSearch({ start, paused }: { start: Search; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_ms);
  const things = useMemo(() => field(start, true, PREVIEW.seed), [start]);
  const looks = useMemo(() => way(things, PREVIEW.seed), [things]);
  const whole = looks.length * start.look_ms + PREVIEW.rest_ms;
  useFrameLoop(running, (dt) => setClock((c) => (c + (dt * 1000) / SLOWER) % whole));
  const at = Math.min(looks.length - 1, Math.floor(clock / start.look_ms));
  return <FieldView things={things} seen={looks.slice(0, at)} at={looks[at]} />;
}

/** The visitor's run and the model, on one mix of colours. */
function FindredPlay({ start }: { start: Search }) {
  const [search, setSearch] = useState<Search>(start);
  const [runs, setRuns] = useState<Runs>({});

  // A check case's "Set it up": the model's three settings.
  useCheckSetting("findred", (setting) => {
    const n = (key: "things" | "red_share" | "look_ms") => settingNumber(setting, key, search[key]);
    setSearch({ ...search, things: n("things"), red_share: n("red_share"), look_ms: n("look_ms") });
    return true;
  });

  const follow = useCallback((red_share: number) => setSearch((s) => ({ ...s, red_share })), []);
  const keep = useCallback(
    (share: number, answers: readonly Answer[]) => {
      setRuns((all) => ({ ...all, [String(share)]: answers }));
      follow(share);
    },
    [follow],
  );
  return (
    <>
      {/* The run takes only the page's start: what its fields hold is its own choice. */}
      <FindredRun search={start} runs={runs} onShare={follow} onRun={keep} />
      <ModelCard search={search} mine={runs[String(search.red_share)] ?? []} onSearch={setSearch} />
    </>
  );
}

/** The things, the red share, how long a look takes, and the model's figures. */
function ModelControls({
  search,
  shown,
  onSearch,
}: {
  search: Search;
  shown: SearchFigures;
  onSearch: (next: Search) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.findred.play.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const each = (ms: number) => p("each", { ms: n(ms, 1) });
  return (
    <>
      <SliderField
        label={p("things")}
        unit=""
        value={search.things}
        min={THINGS.lowest}
        max={THINGS.highest}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("things_hint")}
        onChange={(v) => onSearch({ ...search, things: Math.round(clamp(v, THINGS)) })}
      />
      <SliderField
        label={p("red")}
        unit="%"
        value={search.red_share * 100}
        min={RED_PCT.lowest}
        max={RED_PCT.highest}
        step={5}
        digits={0}
        marks={[50]}
        hint={p("red_hint")}
        onChange={(v) => onSearch({ ...search, red_share: clamp(v, RED_PCT) / 100 })}
      />
      <SliderField
        label={p("look")}
        unit="ms"
        value={search.look_ms}
        min={LOOK_MS.lowest}
        max={LOOK_MS.highest}
        step={5}
        digits={0}
        marks={[60]}
        hint={p("look_hint")}
        onChange={(v) => onSearch({ ...search, look_ms: clamp(v, LOOK_MS) })}
      />
      <Figures
        tiles={[
          {
            key: "there",
            label: p("there_tile"),
            value: shown.there_ms,
            digits: 0,
            unit: "ms",
            note: each(shown.slope_ms),
          },
          {
            key: "gone",
            label: p("gone_tile"),
            value: shown.gone_ms,
            digits: 0,
            unit: "ms",
            note: each(shown.slope_gone_ms),
          },
          { key: "candidates", label: p("candidates_tile"), value: shown.candidates, digits: 0, unit: "" },
          {
            key: "spread",
            label: p("spread_tile"),
            value: shown.spread_ms,
            digits: 0,
            unit: "ms",
            note: p("spread_note", { soonest: n(shown.soonest_ms), latest: n(shown.latest_ms) }),
          },
        ]}
      />
    </>
  );
}

/** The model: its way through a drawn field, its times over the number of things, and what they hang on. */
function ModelCard({
  search,
  mine,
  onSearch,
}: {
  search: Search;
  mine: readonly Answer[];
  onSearch: (next: Search) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.findred.play.${key}`, values);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [there, setThere] = useState(true);
  // How far the search has come, ms, and which it was: another setting, field or T begins it anew.
  const searched = [search.things, search.red_share, search.look_ms, seed, there].join();
  const [passed, setPassed] = useState({ searched, ms: 0 });
  const clock = passed.searched === searched ? passed.ms : 0;
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(search), [search]);
  const things = useMemo(() => field(search, there, seed), [search, there, seed]);
  const looks = useMemo(() => way(things, seed), [things, seed]);
  const whole = looks.length * search.look_ms;
  const over = clock >= whole;
  useFrameLoop(running && !over, (dt) => {
    setPassed({ searched, ms: Math.min(whole, clock + (dt * 1000) / SLOWER) });
  });

  const at = Math.min(looks.length - 1, Math.floor(clock / search.look_ms));
  const begun = clock > 0;
  const values = { looks: n(looks.length), ms: n(search.start_ms + whole) };
  const says = over
    ? p(there ? "found" : "none", values)
    : p(shown.candidates === 1 ? "one" : "mean", {
        looks: n(shown.looks, 1),
        ms: n(shown.there_ms),
        things: n(search.things),
        red: n(shown.candidates),
      });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(next) => {
              if (next && over) setPassed({ searched, ms: 0 });
              setRunning(next);
            }}
            started={begun && !over}
          />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => {
              setSeed(seed + 1);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("field")}
            labelPlacement="above"
            size="sm"
            value={there ? "there" : "gone"}
            onChange={(v: string) => setThere(v === "there")}
            options={[
              { value: "there", label: p("with_t") },
              { value: "gone", label: p("without_t") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FieldView
              things={things}
              seen={begun ? looks.slice(0, over && !there ? looks.length : at) : []}
              at={begun && !(over && !there) ? looks[at] : null}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption_field")}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" data-testid="model-says">
            {says}
          </p>
          <figure className="space-y-1">
            <TimesView search={search} mine={mine} />
            <figcaption className="text-center text-caption text-muted">{p("caption_times")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls search={search} shown={shown} onSearch={onSearch} />
        </div>
      </div>
    </WidgetCard>
  );
}
