import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GreystripRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/greystrip";
import { ExhibitFrame } from "./exhibit-frame";
import { GreystripComputed, GreystripModel, GreystripTrick } from "./greystrip-sections";
import { SceneView, TintRamp, type Shape } from "./greystrip-views";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CAR_SHARE,
  figures,
  HUE,
  LEAST_APART,
  LEFT,
  meanOf,
  nameOf,
  PLAIN_SHARE,
  RIGHT,
  ROUNDS,
  SHARE,
  STRENGTH,
  type Colour,
  type GreystripFigures,
  type Setup,
} from "./simulate/greystrip";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: open for so long, then covered, a slide between, in seconds. */
const PREVIEW = { open: 4, slide: 0.6, covered: 1.8 } as const;
/** The matches a check case brings along. */
const GIVEN = ["match_1", "match_2", "match_3"] as const;
/** Half a step of the tint's slider, and a hair: nearer than this the model's match cannot be set. */
const FITS = 0.00251;
/** Below this chroma a colour is called grey. */
const COLOURLESS = 0.5;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** Free: everything told. Matching: the left strip's tint is kept back. Judged: the match is told. */
type Phase = "free" | "matching" | "judged";

/**
 * One colour, two colours (`experiments.greystrip`): two equal grey strips on two coloured grounds, a sheet that takes the
 * grounds away, and a match the visitor makes by eye, told afterwards as the share of the ground the eye took away, from the
 * browser port (`simulate/greystrip.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults; the matches stay on the page.
 */
export function GreystripPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.greystrip as GreystripRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="greystrip"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.greystrip.at.strips")}</p>
          <p>{t("experiments.greystrip.at.match")}</p>
          <p>{t("experiments.greystrip.at.eyes")}</p>
        </>
      }
      whatHappens={<GreystripModel />}
      computed={<GreystripComputed />}
      sweetSpot={<GreystripTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GreystripPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The two strips, now and then without their grounds, for the overview. */
export function GreystripPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.greystrip as GreystripRequest | undefined;
  return start ? <PreviewRun setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const { open, slide, covered } = PREVIEW;
  const at = clock % (open + covered + 2 * slide);
  const rising = clamp((at - open) / slide, [0, 1]);
  const falling = clamp((at - open - slide - covered) / slide, [0, 1]);
  return <SceneView shown={figures(setup)} shape="strip" covered={rising - falling} />;
}

const sameOnScreen = (one: Colour, other: Colour) => one.rgb.every((part, k) => part === other.rgb[k]);

/** Which of the status sentences holds now. */
function statusKey(setup: Setup, shown: GreystripFigures, phase: Phase, covered: boolean): string {
  const by = setup.right - setup.left;
  const same = sameOnScreen(shown.strip_left, shown.strip_right);
  if (covered) return same ? "covered_same" : "covered_differ";
  if (shown.apart < LEAST_APART) return "grounds_alike";
  if (phase === "matching") return "matching";
  if (phase === "judged") {
    if (Math.abs(by) < 0.0005) return "judged_same";
    return by > 0 ? "judged_more" : "judged_less";
  }
  if (same) return setup.share < 0.0005 ? "same_alike" : "same";
  return Math.abs(by - setup.share) < FITS ? "fits" : "differ";
}

/** What the reader is told: the strips' colours and how they look in the model, or how the match came out. */
function useStatus(setup: Setup, shown: GreystripFigures, phase: Phase, covered: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const pct = (share: number) => formatNumber(100 * share, 1, locale);
  const name = (hue: number) => t(`experiments.greystrip.names.${nameOf(hue)}`);
  const values: Record<string, string> = {
    left: pct(setup.left),
    right: pct(setup.right),
    by: pct(Math.abs(setup.right - setup.left)),
    asked: pct(shown.asked),
    // The way the ground pushes: opposite its own hue, whatever the strip's tint.
    to_left: name(shown.ground_left.hue + 180),
    to_right: name(shown.ground_right.hue + 180),
  };
  return t(`experiments.greystrip.play.status.${statusKey(setup, shown, phase, covered)}`, values);
}

/** The right strip, the grounds and the model's share, in the column beside the views. */
function GreystripSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.greystrip.play.${key}`);
  const hues = [
    { key: "hue_left", value: setup.hue_left, mark: 30 },
    { key: "hue_right", value: setup.hue_right, mark: 150 },
  ] as const;
  return (
    <>
      <SliderField
        label={p("right")}
        unit="%"
        value={100 * setup.right}
        min={100 * RIGHT[0]}
        max={100 * RIGHT[1]}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("right_hint")}
        onChange={(v) => onChange({ right: clamp(v / 100, RIGHT) })}
      />
      {hues.map(({ key, value, mark }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="°"
          value={value}
          min={HUE[0]}
          max={HUE[1]}
          step={1}
          digits={0}
          marks={[mark]}
          hint={key === "hue_left" ? p("hue_hint") : undefined}
          onChange={(v) => onChange({ [key]: clamp(Math.round(v), HUE) })}
        />
      ))}
      <SliderField
        label={p("strength")}
        unit="%"
        value={100 * setup.strength}
        min={100 * STRENGTH[0]}
        max={100 * STRENGTH[1]}
        step={5}
        digits={0}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength: clamp(v / 100, STRENGTH) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={100 * setup.share}
        min={100 * SHARE[0]}
        max={100 * SHARE[1]}
        step={0.1}
        digits={1}
        marks={[100 * PLAIN_SHARE, 100 * CAR_SHARE]}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(v / 100, SHARE) })}
      />
    </>
  );
}

/** The reader's own share, and what the model says: the right strip's tint for a match, and how colourful each strip looks. */
function GreystripTiles({
  shown,
  matches,
  hidden,
}: {
  shown: GreystripFigures;
  matches: readonly number[];
  hidden: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.greystrip.play.${key}`, values);
  const later = p("later");
  const mean = matches.length > 0 ? meanOf(matches) : null;
  const own = () => {
    if (!mean) return p("own_none");
    if (mean.error === null) return p("own_one");
    return p("own_many", {
      made: formatNumber(matches.length, 0, locale),
      error: formatNumber(100 * mean.error, 1, locale),
    });
  };
  const looks = (key: "seen_left" | "seen_right") => {
    const { chroma, hue, saturation } = shown[key];
    const name = chroma < COLOURLESS ? "grey" : nameOf(hue);
    return {
      key,
      label: p(key),
      value: hidden ? null : 100 * saturation,
      digits: 1,
      unit: "%",
      note: hidden
        ? later
        : p("seen_note", {
            towards: t(`experiments.greystrip.names.${name}`),
            chroma: formatNumber(chroma, 1, locale),
          }),
    };
  };
  return (
    <Figures
      tiles={[
        { key: "own", label: p("own"), value: mean ? 100 * mean.share : null, digits: 1, unit: "%", note: own() },
        {
          key: "asked",
          label: p("asked"),
          value: hidden ? null : 100 * shown.asked,
          digits: 1,
          unit: "%",
          note: hidden ? later : p("asked_note"),
        },
        looks("seen_left"),
        looks("seen_right"),
        {
          key: "seen_apart",
          label: p("seen_apart"),
          value: hidden ? null : shown.seen_apart,
          digits: 1,
          note: hidden ? later : p("seen_apart_note", { apart: formatNumber(shown.apart, 0, locale) }),
        },
      ]}
    />
  );
}

/** A new round, the match, the grounds taken away, and back to two greys. */
function GreystripActions({
  matching,
  alike,
  covered,
  onRound,
  onMatch,
  onCover,
  onGrey,
}: {
  matching: boolean;
  /** The grounds are too near to each other for a match. */
  alike: boolean;
  covered: boolean;
  onRound: () => void;
  onMatch: () => void;
  onCover: () => void;
  onGrey: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.greystrip.play.${key}`);
  return (
    <>
      <IconAction
        icon={Shuffle}
        variant={matching ? "secondary" : "default"}
        label={p("round")}
        disabled={alike}
        onClick={onRound}
      />
      <Button size="sm" disabled={!matching || alike} onClick={onMatch}>
        {p("match")}
      </Button>
      <Button variant="secondary" size="sm" disabled={matching} onClick={onCover}>
        {p(covered ? "uncover" : "cover")}
      </Button>
      <Button variant="secondary" size="sm" onClick={onGrey}>
        {p("grey")}
      </Button>
    </>
  );
}

function GreystripPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const [shape, setShape] = useState<Shape>("strip");
  const [phase, setPhase] = useState<Phase>("free");
  const [covered, setCovered] = useState(false);
  const [round, setRound] = useState(0);
  const [matches, setMatches] = useState<readonly number[]>([]);
  const shown = figures(setup);
  const matching = phase === "matching";
  const status = useStatus(setup, shown, phase, covered);

  /** Any change; a match that was told is over with it, one that is on goes on. Matches on other grounds are another mean. */
  const change = (next: Partial<Setup>) => {
    if (phase === "judged") setPhase("free");
    if ("hue_left" in next || "hue_right" in next || "strength" in next) setMatches([]);
    onSetup({ ...setup, ...next });
  };
  const choose = (next: Shape) => {
    setShape(next);
    setMatches([]);
    change({ share: next === "car" ? CAR_SHARE : PLAIN_SHARE });
  };
  const begin = () => {
    const [left, right] = ROUNDS[round % ROUNDS.length];
    setRound(round + 1);
    setCovered(false);
    setPhase("matching");
    onSetup({ ...setup, left, right });
  };
  const judge = () => {
    setPhase("judged");
    setMatches([...matches, setup.right - setup.left]);
  };
  const grey = () => {
    setPhase("free");
    onSetup({ ...setup, left: 0, right: 0 });
  };

  // A check case's "Set it up": its grounds, tints, share and matches, everything told.
  useCheckSetting("greystrip", (setting) => {
    const n = (key: keyof Setup, bounds: readonly [number, number]) =>
      clamp(settingNumber(setting, key, setup[key]), bounds);
    setPhase("free");
    setCovered(false);
    setMatches(GIVEN.filter((key) => key in setting).map((key) => settingNumber(setting, key, 0)));
    onSetup({
      hue_left: n("hue_left", HUE),
      hue_right: n("hue_right", HUE),
      strength: n("strength", STRENGTH),
      left: n("left", LEFT),
      right: n("right", RIGHT),
      share: n("share", SHARE),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.greystrip.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <GreystripActions
          matching={matching}
          alike={shown.apart < LEAST_APART}
          covered={covered}
          onRound={begin}
          onMatch={judge}
          onCover={() => setCovered(!covered)}
          onGrey={grey}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            value={shape}
            onChange={choose}
            options={[
              { value: "strip", label: p("shape_strip") },
              { value: "car", label: p("shape_car") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView shown={shown} shape={shape} covered={covered ? 1 : 0} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TintRamp setup={setup} asked={shown.asked} hidden={matching} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.greystrip.ramp.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GreystripSliders setup={setup} onChange={change} />
          <GreystripTiles shown={shown} matches={matches} hidden={matching} />
        </div>
      </div>
    </WidgetCard>
  );
}
