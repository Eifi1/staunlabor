import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Switch, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ColourblindRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/colourblind";
import { ColourblindComputed, ColourblindModel, ColourblindTrick } from "./colourblind-sections";
import { ColoursView, ConesView, PeopleView, PlatesView, PlateView } from "./colourblind-views";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction } from "./play-controls";
import { PreviewPending } from "./preview-mode";
import {
  CONES,
  figures,
  LACKS,
  MOST_SEED,
  MOST_SHARE,
  MOST_SPREAD,
  type ColourblindFigures,
  type Cone,
  type Eye,
  type Setup,
} from "./simulate/colourblind";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const EYE_NAMES = Object.keys(LACKS) as Eye[];

/** The setup a check case asks for, over the reader's; his plate stays. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    eye: EYE_NAMES.find((eye) => eye === setting.eye) ?? current.eye,
    cone: CONES.find((cone) => cone === setting.cone) ?? current.cone,
    strength: settingNumber(setting, "strength", current.strength),
    spread: settingNumber(setting, "spread", current.spread),
    seed: current.seed,
    l_share: settingNumber(setting, "l_share", current.l_share),
    m_share: settingNumber(setting, "m_share", current.m_share),
  };
}

/** Another plate, never the one on the table. */
function anotherSeed(seed: number): number {
  const next = Math.trunc(Math.random() * (MOST_SEED + 1));
  return next === seed ? (seed + 1) % (MOST_SEED + 1) : next;
}

/**
 * What others do not see (`experiments.colourblind`): a plate of dots whose number only one kind of the eye's cones
 * tells from the ground; the reader takes that kind away. From the browser port (`simulate/colourblind.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing of what the reader sees or fails
 * to see is asked, kept or sent.
 */
export function ColourblindPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.colourblind as ColourblindRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="colourblind"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.colourblind.at.plate")}</p>
          <p>{t("experiments.colourblind.at.you")}</p>
          <p>{t("experiments.colourblind.at.test")}</p>
        </>
      }
      whatHappens={<ColourblindModel />}
      computed={<ColourblindComputed />}
      sweetSpot={<ColourblindTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ColourblindPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One plate for two eyes, for the overview: nothing moves, so there is nothing to pause. */
export function ColourblindPreview() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.colourblind as ColourblindRequest | undefined;
  return start ? <PlatesView setup={start} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: whether this eye has the cones that tell the number from the ground. */
function statusOf(s: Say, setup: Setup, shown: ColourblindFigures, locale: string): string {
  if (setup.strength === 0) return s("status.none");
  const lost = LACKS[setup.eye];
  if (!shown.told) return s("status.gone", { cone: setup.cone });
  const apart = formatNumber(100 * shown.apart[CONES.indexOf(setup.cone)], 1, locale);
  return lost === null
    ? s("status.all", { cone: setup.cone, apart })
    : s("status.other", { lost: CONES[lost], cone: setup.cone, apart });
}

interface Controlled {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** The eye that looks and the cones that carry the number, over the views. */
function ColourblindChoices({ setup, onSetup }: Controlled) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.colourblind.play.${key}`);
  return (
    <>
      <ToggleGroup<Eye>
        label={p("eye")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.eye}
        onChange={(eye) => onSetup({ ...setup, eye })}
        options={EYE_NAMES.map((eye) => ({ value: eye, label: p(`eyes.${eye}`) }))}
      />
      <ToggleGroup<Cone>
        label={p("cone")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.cone}
        onChange={(cone) => onSetup({ ...setup, cone })}
        options={CONES.map((cone) => ({ value: cone, label: p(`cones.${cone}`) }))}
      />
    </>
  );
}

/** A share, 0 to 1, as the per cent a slider shows, without a computer's 5.699999999999999. */
const percent = (share: number) => Math.round(10_000 * share) / 100;
const within = (v: number, to: number) => Math.min(to, Math.max(0, v));

/** The plate's two sliders, the two of heredity, and the figures of both. */
function ColourblindControls({ setup, onSetup, shown }: Controlled & { shown: ColourblindFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.colourblind.play.${key}`);
  const share = (key: string, value: number, digits: number, note?: string) => ({
    key,
    label: p(key),
    value: 100 * value,
    digits,
    unit: "%",
    note,
  });
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="%"
        value={percent(setup.strength)}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("strength_hint")}
        onChange={(v) => onSetup({ ...setup, strength: within(v, 100) / 100 })}
      />
      <SliderField
        label={p("spread")}
        unit="%"
        value={percent(setup.spread)}
        min={0}
        max={100 * MOST_SPREAD}
        step={1}
        digits={0}
        hint={p("spread_hint")}
        onChange={(v) => onSetup({ ...setup, spread: within(v, 100 * MOST_SPREAD) / 100 })}
      />
      <Figures
        tiles={[
          share("apart", shown.apart[CONES.indexOf(setup.cone)], 1, p("apart_note")),
          share("brighter", shown.brighter, 1, p("brighter_note")),
        ]}
      />
      {(["l_share", "m_share"] as const).map((key) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="%"
          value={percent(setup[key])}
          min={0}
          max={100 * MOST_SHARE}
          step={0.1}
          digits={1}
          hint={p(`${key}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: within(v, 100 * MOST_SHARE) / 100 })}
        />
      ))}
      <Figures
        tiles={[
          share("men", shown.men, 1),
          share("women", shown.women, 2),
          share("carriers", shown.carriers, 1),
          share("both", shown.both, 2, p("both_note")),
          share("crossed", shown.crossed, 2),
        ]}
      />
    </>
  );
}

function ColourblindPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const [ringed, setRinged] = useState(false);
  const shown = figures(setup);

  // A check case's "Set it up": its eye and its shares, on the reader's plate.
  useCheckSetting("colourblind", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.colourblind.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction
          icon={Shuffle}
          label={p("new")}
          variant="secondary"
          onClick={() => {
            setRinged(false);
            setSetup({ ...setup, seed: anotherSeed(setup.seed) });
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ColourblindChoices setup={setup} onSetup={setSetup} />
          <p className="min-h-10 text-sm font-medium text-primary" role="status">
            {statusOf(p, setup, shown, locale)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <PlateView setup={setup} ringed={ringed} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Switch
            label={p("ringed")}
            description={ringed ? p("is", { digit: String(shown.digit) }) : p("ringed_hint")}
            checked={ringed}
            onCheckedChange={(on: boolean) => setRinged(on)}
          />
          <figure className="space-y-1">
            <ConesView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.colourblind.cones.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <ColoursView />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.colourblind.colours.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <PeopleView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.colourblind.people.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ColourblindControls setup={setup} onSetup={setSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
