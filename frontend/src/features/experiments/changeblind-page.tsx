import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChangeblindRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChangeblindRun, shownAt, type Find } from "./changeblind-run";
import { ChangeblindComputed, ChangeblindModel, ChangeblindTrick } from "./changeblind-sections";
import { ChanceView, StreetView } from "./changeblind-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/changeblind";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, street, type Search, type SearchFigures } from "./simulate/changeblind";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own. */
const THINGS = { lowest: 12, highest: 54 } as const;
const HELD = { lowest: 1, highest: 10 } as const;
const SHOWN_MS = { lowest: 560, highest: 1500 } as const;
/** The street the page opens with. */
const FIRST_SEED = 1997;
/** The preview: its street, how long a picture stands, how many turns to look and then to see the ring,
 *  and the moment it opens at, seconds: the window gone and ringed. */
const PREVIEW = { seed: 2001, shown_ms: 1500, look: 3, all: 6, from_s: 7.95 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The missing window (`experiments.changeblind`): two pictures of a street take turns with a blink
 * between them, one window comes and goes, and the visitor looks for it against the clock, with the
 * blink and without; beside it a model that compares a few windows at every blink. From the browser
 * port (`simulate/changeblind.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults; the visitor's times stay on the page.
 */
export function ChangeblindPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.changeblind as ChangeblindRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="changeblind"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.changeblind.at.street")}</p>
          <p>{t("experiments.changeblind.at.do")}</p>
          <p>{t("experiments.changeblind.at.private")}</p>
        </>
      }
      whatHappens={<ChangeblindModel />}
      computed={<ChangeblindComputed />}
      sweetSpot={<ChangeblindTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChangeblindPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two pictures taking turns, slower than on the page; after a while the window is ringed. */
export function ChangeblindPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.changeblind as ChangeblindRequest | undefined;
  return start ? <PreviewStreet start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewStreet({ start, paused }: { start: Search; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_s);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const search = useMemo(() => ({ ...start, shown_ms: PREVIEW.shown_ms }), [start]);
  const town = useMemo(() => street(search, PREVIEW.seed), [search]);
  const turn = Math.floor((clock * 1000) / figures(search).alternation_ms);
  return (
    <StreetView street={town} shown={shownAt(clock * 1000, search, true)} ring={turn % PREVIEW.all >= PREVIEW.look} />
  );
}

/** The search and the model, on one street's numbers. */
function ChangeblindPlay({ start }: { start: Search }) {
  const [search, setSearch] = useState<Search>(start);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [finds, setFinds] = useState<readonly Find[]>([]);
  const shown = useMemo(() => figures(search), [search]);

  /** Finds in a street with fewer windows or at another pace cannot be compared: they go. */
  const change = (next: Search) => {
    if (next.things !== search.things || next.shown_ms !== search.shown_ms) setFinds([]);
    setSearch(next);
  };

  // A check case's "Set it up": the model's three settings.
  useCheckSetting("changeblind", (setting) => {
    const n = (key: "things" | "held" | "shown_ms") => settingNumber(setting, key, search[key]);
    change({ things: n("things"), held: n("held"), shown_ms: n("shown_ms") });
    return true;
  });

  return (
    <>
      <ChangeblindRun
        // Another setting ends the search that is on: it would change under the visitor's eyes.
        key={`${search.things}-${search.held}-${search.shown_ms}`}
        search={search}
        shown={shown}
        seed={seed}
        onSeed={setSeed}
        finds={finds}
        onFind={(find) => setFinds((all) => [...all, find])}
      />
      <ModelCard search={search} shown={shown} finds={finds} onSearch={change} />
    </>
  );
}

/** The windows, how many are held, how long a picture stands, and the model's figures. */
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
  const p = (key: string, values?: Record<string, string>) => t(`experiments.changeblind.play.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p("status", { mean: n(shown.mean, 1), seconds: n(shown.mean_s, 1), latest: n(shown.latest, 0) })}
      </p>
      <SliderField
        label={p("things")}
        unit=""
        value={search.things}
        min={THINGS.lowest}
        max={THINGS.highest}
        step={1}
        digits={0}
        marks={[24, 48]}
        hint={p("things_hint")}
        onChange={(v) => onSearch({ ...search, things: Math.round(clamp(v, THINGS)) })}
      />
      <SliderField
        label={p("held")}
        unit=""
        value={search.held}
        min={HELD.lowest}
        max={HELD.highest}
        step={1}
        digits={0}
        marks={[5]}
        hint={p("held_hint")}
        onChange={(v) => onSearch({ ...search, held: Math.round(clamp(v, HELD)) })}
      />
      <SliderField
        label={p("shown")}
        unit="ms"
        value={search.shown_ms}
        min={SHOWN_MS.lowest}
        max={SHOWN_MS.highest}
        step={20}
        digits={0}
        hint={p("shown_hint")}
        onChange={(v) => onSearch({ ...search, shown_ms: clamp(v, SHOWN_MS) })}
      />
      <Figures
        tiles={[
          { key: "mean", label: p("mean_tile"), value: shown.mean_s, digits: 1, unit: "s" },
          { key: "forgetful", label: p("forgetful_tile"), value: shown.forgetful_s, digits: 1, unit: "s" },
          { key: "per", label: p("per_tile"), value: shown.per_thing_ms, digits: 0, unit: "ms" },
          { key: "blinks", label: p("blinks_tile"), value: shown.blinks_per_s, digits: 1, unit: "1/s" },
        ]}
      />
    </>
  );
}

/** The model: how likely it has found the window after so many alternations, and what that hangs on. */
function ModelCard({
  search,
  shown,
  finds,
  onSearch,
}: {
  search: Search;
  shown: SearchFigures;
  finds: readonly Find[];
  onSearch: (next: Search) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.changeblind.play.${key}`);
  const mine = finds.filter((find) => find.blink).map((find) => find.alternations);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ChanceView search={search} shown={shown} mine={mine} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls search={search} shown={shown} onSearch={onSearch} />
        </div>
      </div>
    </WidgetCard>
  );
}
