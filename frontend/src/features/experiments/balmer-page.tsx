import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BalmerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BalmerComputed, BalmerModel, BalmerTrick } from "./balmer-sections";
import { LadderView, SpectrumView } from "./balmer-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/balmer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COARSEST_NM,
  ELEMENTS,
  FINEST_NM,
  LAMPS,
  LIGHTS,
  LOWEST_STEPS,
  RIDDLES,
  TOP_STEP,
  figures,
  type Element,
  type Light,
  type LinesFigures,
  type Look,
} from "./simulate/balmer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the light and the instrument, hydrogen's jump, and the
 *  elements claimed to be in the light. */
interface Setup {
  look: Look;
  claims: readonly Element[];
}

/** The preview: this mixed lamp, one more of its elements claimed every so many seconds,
 *  and all of them shown for as long again. */
const PREVIEW = { riddle: 2, every: 1.5 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const startOf = (start: BalmerRequest): Setup => ({ look: { ...start }, claims: [] });

/** The setup a check case asks for, over the reader's; its claims are written "helium+sodium". */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { look } = current;
  const n = (key: keyof Look) => settingNumber(setting, key, look[key] as number);
  const claims = String(setting.claims ?? "").split("+");
  return {
    look: {
      light: LIGHTS.find((light) => light === setting.light) ?? look.light,
      riddle: Math.round(n("riddle")),
      sharp_nm: n("sharp_nm"),
      upper: Math.round(n("upper")),
      lower: Math.round(n("lower")),
    },
    claims: ELEMENTS.filter((element) => claims.includes(element)),
  };
}

/**
 * Light gives the element away (`experiments.balmer`): a tube of hydrogen, a riddle
 * lamp or the sun through a prism, the card of five elements to compare it with, and
 * hydrogen's steps with the jump that makes a line, from the browser port
 * (`simulate/balmer.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function BalmerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.balmer as BalmerRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="balmer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.balmer.at.tube")}</p>
          <p>{t("experiments.balmer.at.card")}</p>
          <p>{t("experiments.balmer.at.sun")}</p>
        </>
      }
      whatHappens={<BalmerModel />}
      computed={<BalmerComputed />}
      sweetSpot={<BalmerTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BalmerPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A mixed lamp whose elements are found one after the other, for the overview. */
export function BalmerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.balmer as BalmerRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const mixed = RIDDLES[PREVIEW.riddle];
  const claims = mixed.slice(0, Math.floor(clock / PREVIEW.every) % (mixed.length + 2));
  const look: Look = { ...start, light: "riddle", riddle: PREVIEW.riddle };
  return <SpectrumView look={look} shown={figures(look, claims)} claims={claims} />;
}

/** What the reader is told: the lines there are, then how each claimed element fares and
 *  what is left without one. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, setup: Setup, shown: LinesFigures): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.balmer.play.status.${key}`, values);
  const n = String(shown.lines);
  const sun = setup.look.light === "sun";
  if (setup.claims.length === 0) return s(sun ? "seen_sun" : "seen", { n });
  const each = setup.claims.map((element) =>
    s("there", {
      element: t(`experiments.balmer.elements.${element}`),
      there: String(shown.there[element]),
      all: String(LAMPS[element].length),
    }),
  );
  const rest = shown.lines - shown.explained;
  const verdict = sun
    ? s("sun", { k: String(shown.explained), n })
    : shown.fits
      ? s("fits")
      : rest > 0
        ? s("left", { rest: String(rest), n })
        : s("short");
  return [...each, verdict].join(" ");
}

/** The light looked at, the card's elements to claim and what the claims come to, above the
 *  views: on a phone the answer stands right under the buttons it answers. It keeps two
 *  lines, or the views under it would jump at a tap. */
function BalmerChoices({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: LinesFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.balmer.play.${key}`);
  const { claims } = setup;
  const toggle = (element: Element) =>
    onSetup({
      ...setup,
      claims: ELEMENTS.filter((e) => (e === element ? !claims.includes(e) : claims.includes(e))),
    });
  return (
    <>
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        value={setup.look.light}
        onChange={(light: Light) => onSetup({ look: { ...setup.look, light }, claims: [] })}
        options={LIGHTS.map((light) => ({ value: light, label: p(`light_${light}`) }))}
      />
      <div>
        <p className="mb-1 text-sm font-medium">{p("card")}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={p("card")}>
          {ELEMENTS.map((element) => (
            <Button
              key={element}
              variant={claims.includes(element) ? "accent" : "secondary"}
              size="sm"
              aria-pressed={claims.includes(element)}
              onClick={() => toggle(element)}
            >
              {t(`experiments.balmer.elements.${element}`)}
            </Button>
          ))}
        </div>
      </div>
      <p className="min-h-10 text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown)}
      </p>
    </>
  );
}

/** The instrument and hydrogen's jump and the figures, in the column beside the views. */
function BalmerControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: LinesFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.balmer.play.${key}`, o);
  const { look } = setup;
  const withLook = (next: Partial<Look>) => onSetup({ ...setup, look: { ...look, ...next } });
  // A jump goes down: moving one end past the other takes the other along.
  const from = (v: number) => {
    const upper = Math.round(clamp(v, 2, TOP_STEP));
    withLook({ upper, lower: Math.min(look.lower, upper - 1) });
  };
  const to = (v: number) => {
    const lower = Math.round(clamp(v, 1, LOWEST_STEPS));
    withLook({ lower, upper: Math.max(look.upper, lower + 1) });
  };
  return (
    <>
      <SliderField
        label={p("sharp")}
        unit="nm"
        value={look.sharp_nm}
        min={FINEST_NM}
        max={COARSEST_NM}
        step={0.05}
        digits={2}
        marks={[0.6, 1.5]}
        hint={p("sharp_hint")}
        onChange={(v) => withLook({ sharp_nm: clamp(v, FINEST_NM, COARSEST_NM) })}
      />
      <SliderField
        label={p("upper")}
        unit=""
        value={look.upper}
        min={2}
        max={TOP_STEP}
        step={1}
        digits={0}
        marks={[3, 6]}
        hint={p("upper_hint")}
        onChange={from}
      />
      <SliderField
        label={p("lower")}
        unit=""
        value={look.lower}
        min={1}
        max={LOWEST_STEPS}
        step={1}
        digits={0}
        marks={[2]}
        hint={p("lower_hint")}
        onChange={to}
      />
      <Figures
        tiles={[
          { key: "lines", label: p("lines"), value: shown.lines, digits: 0 },
          { key: "explained", label: p("explained"), value: shown.explained, digits: 0 },
          { key: "photon", label: p("photon"), value: shown.photon_ev, digits: 2, unit: "eV" },
          {
            key: "wave",
            label: p("wave"),
            value: shown.shown_nm,
            digits: 2,
            unit: "nm",
            note: `${p(shown.band)}, ${p(shown.in_air ? "in_air" : "in_vacuum")}`,
          },
          {
            key: "limit",
            label: p("limit"),
            value: shown.limit_nm,
            digits: 1,
            unit: "nm",
            note: p("series", { name: p(`series_${shown.series}`) }),
          },
        ]}
      />
    </>
  );
}

function BalmerPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.balmer.play.${key}`, o);
  const { look, claims } = setup;
  const shown = figures(look, claims);
  const riddling = look.light === "riddle";

  // A check case's "Set it up": its light, its instrument, its jump and its claims.
  useCheckSetting("balmer", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const next = () => {
    const riddle = riddling ? (look.riddle + 1) % RIDDLES.length : look.riddle;
    onSetup({ look: { ...look, light: "riddle", riddle }, claims: [] });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" onClick={next}>
          {riddling ? p("next") : p("first")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BalmerChoices setup={setup} onSetup={onSetup} shown={shown} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SpectrumView look={look} shown={shown} claims={claims} />
            <figcaption className="text-center text-caption text-muted">
              {riddling
                ? p("caption_riddle", {
                    k: formatNumber(look.riddle + 1, 0, locale),
                    n: formatNumber(RIDDLES.length, 0, locale),
                  })
                : p("caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LadderView look={look} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.balmer.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BalmerControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
