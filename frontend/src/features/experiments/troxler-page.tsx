import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { TroxlerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/troxler";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction, RestartButton } from "./play-controls";
import { PreviewPending } from "./preview-mode";
import {
  DISTANCE_DEG,
  EDGE_DEG,
  figures,
  JUMPS_PER_S,
  stare,
  STRENGTH,
  type Ring,
  type TroxlerFigures,
} from "./simulate/troxler";
import { SIDE } from "./stage";
import { TroxlerComputed, TroxlerModel, TroxlerTrick } from "./troxler-sections";
import { FieldView, RunView } from "./troxler-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The edges the buttons offer, degrees: sharp, soft, and so soft that no jump brings the ring back. */
const EDGES = { sharp: 0.1, soft: 0.8, softest: 1.2 } as const;
type Edge = keyof typeof EDGES;
/** The drawn minute the page starts with; the button draws others. */
const FIRST_SEED = 10;
/** A pause shorter than this, s, is told as none: half of the last digit shown. */
const PAUSE_SHOWN_S = 0.05;
/** The overview's ring is drawn this many times as strong, or a small card would show an empty grey. */
const PREVIEW_BOOST = 3;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * Stare until it is gone (`experiments.troxler`): a still, pale ring round a cross, a stopwatch for the visitor's own time, and
 * beside it what the model expects, from the browser port (`simulate/troxler.ts`, held to the engine by `simulate.test.ts`).
 * Nothing on the page moves while the watch runs: a movement would bring the ring back. The times stay on the page. No
 * route: the start comes with the defaults.
 */
export function TroxlerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.troxler as TroxlerRequest | undefined) ?? null;
  const [chosen, setRing] = useState<Ring | null>(null);
  const ring = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="troxler"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.troxler.at.stare")}</p>
          <p>{t("experiments.troxler.at.edge")}</p>
          <p>{t("experiments.troxler.at.private")}</p>
        </>
      }
      whatHappens={<TroxlerModel />}
      computed={<TroxlerComputed />}
      sweetSpot={<TroxlerTrick ring={ring} />}
    >
      {defaults.isPending || !ring ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TroxlerPlay ring={ring} onRing={setRing} />
      )}
    </ExhibitFrame>
  );
}

/** The cross and its ring, still and drawn stronger than on the page, for the overview. */
export function TroxlerPreview() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.troxler as TroxlerRequest | undefined;
  if (!start) return <PreviewPending />;
  return <FieldView ring={start} name={t("experiments.troxler.view_preview")} boost={PREVIEW_BOOST} />;
}

/** The ring's edge, its place and strength, and the eye's jumps. */
function TroxlerSliders({ ring, onChange }: { ring: Ring; onChange: (next: Partial<Ring>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.troxler.play.${key}`);
  return (
    <>
      <SliderField
        label={p("edge")}
        unit="°"
        value={ring.edge_deg}
        min={EDGE_DEG[0]}
        max={EDGE_DEG[1]}
        step={0.02}
        digits={2}
        hint={p("edge_hint")}
        onChange={(v) => onChange({ edge_deg: clamp(v, EDGE_DEG) })}
      />
      <SliderField
        label={p("distance")}
        unit="°"
        value={ring.distance_deg}
        min={DISTANCE_DEG[0]}
        max={DISTANCE_DEG[1]}
        step={0.5}
        digits={1}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ distance_deg: clamp(v, DISTANCE_DEG) })}
      />
      <SliderField
        label={p("strength")}
        unit="×"
        value={ring.strength}
        min={STRENGTH[0]}
        max={STRENGTH[1]}
        step={0.1}
        digits={1}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength: clamp(v, STRENGTH) })}
      />
      <SliderField
        label={p("jumps")}
        unit="1/s"
        value={ring.jumps_per_s}
        min={JUMPS_PER_S[0]}
        max={JUMPS_PER_S[1]}
        step={0.01}
        digits={2}
        hint={p("jumps_hint")}
        onChange={(v) => onChange({ jumps_per_s: clamp(v, JUMPS_PER_S) })}
      />
    </>
  );
}

/** What the model expects of this ring, in words. */
function useExpectation(shown: TroxlerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.troxler.play.${key}`, values);
  if (shown.pause_s < PAUSE_SHOWN_S) return p("expects.at_once", { still: formatNumber(shown.still_s, 1, locale) });
  const s = shown.expected_s;
  const wait =
    s < 120
      ? p("wait.seconds", { value: formatNumber(s, 1, locale) })
      : s < 7200
        ? p("wait.minutes", { value: formatNumber(s / 60, 0, locale) })
        : p("wait.hours");
  return p("expects.pause", {
    pause: formatNumber(shown.pause_s, 1, locale),
    percent: formatSig(shown.pauses_pct, locale, 2),
    wait,
  });
}

/** What to do, or the visitor's time and the average of all with this ring. */
function useStatus(running: boolean, tries: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.troxler.play.status.${key}`, values);
  if (running) return s("running");
  if (tries.length === 0) return s("ready");
  const said = (v: number) => formatNumber(v, 1, locale);
  const one = s("done", { seconds: said(tries[tries.length - 1]) });
  if (tries.length === 1) return one;
  const mean = tries.reduce((sum, v) => sum + v, 0) / tries.length;
  return `${one} ${s("mean", { tries: String(tries.length), mean: said(mean) })}`;
}

function TroxlerPlay({ ring, onRing }: { ring: Ring; onRing: (next: Ring) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  /** When the watch was started, ms; `null` while it stands. */
  const [since, setSince] = useState<number | null>(null);
  const [tries, setTries] = useState<readonly number[]>([]);
  const [seed, setSeed] = useState(FIRST_SEED);
  const shown = useMemo(() => figures(ring), [ring]);
  const run = useMemo(() => stare(ring, seed), [ring, seed]);
  const status = useStatus(since !== null, tries);
  const expectation = useExpectation(shown);

  const clear = () => {
    setSince(null);
    setTries([]);
  };
  const change = (next: Partial<Ring>) => {
    clear();
    onRing({ ...ring, ...next });
  };
  /** One button for both, so that the finger can stay on it and the eye on the cross. */
  const press = () => {
    const now = performance.now();
    if (since === null) {
      setSince(now);
      return;
    }
    setTries([...tries, (now - since) / 1000]);
    setSince(null);
  };

  // A check case's "Set it up": its ring and its eye.
  useCheckSetting("troxler", (setting) => {
    const value = (key: keyof Ring, bounds: readonly [number, number]) =>
      clamp(settingNumber(setting, key, ring[key]), bounds);
    change({
      edge_deg: value("edge_deg", EDGE_DEG),
      distance_deg: value("distance_deg", DISTANCE_DEG),
      strength: value("strength", STRENGTH),
      jumps_per_s: value("jumps_per_s", JUMPS_PER_S),
    });
    return true;
  });

  const p = (key: string, values?: Record<string, string>) => t(`experiments.troxler.play.${key}`, values);
  const r = (key: string, values?: Record<string, string>) => t(`experiments.troxler.run.${key}`, values);
  const edges = Object.keys(EDGES) as Edge[];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={press}>
            {p(since === null ? "start" : "gone")}
          </Button>
          <RestartButton onClick={clear} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("edges")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={edges.find((key) => EDGES[key] === ring.edge_deg) ?? ""}
            onChange={(v: string) => change({ edge_deg: EDGES[v as Edge] })}
            options={edges.map((key) => ({ value: key, label: p(`edge_names.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FieldView ring={ring} name={t("experiments.troxler.view_field")} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RunView ring={ring} run={run} />
            <figcaption className="text-center text-caption text-muted">
              {run.gone_s === null
                ? r("never")
                : r("gone", {
                    first: formatNumber(run.gone_s, 1, locale),
                    hidden: formatNumber(run.hidden_s, 1, locale),
                  })}{" "}
              {r("caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <p className="text-sm">{expectation}</p>
          <TroxlerSliders ring={ring} onChange={change} />
          <Figures
            tiles={[
              { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
              { key: "pause", label: p("pause_tile"), value: shown.pause_s, digits: 1, unit: "s" },
              { key: "still", label: p("still_tile"), value: shown.still_s, digits: 1, unit: "s" },
              { key: "limit", label: p("limit_tile"), value: shown.limit_deg, digits: 1, unit: "°" },
            ]}
          />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={r("again")}
            onClick={() => setSeed(Math.floor(Math.random() * 2 ** 32))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
