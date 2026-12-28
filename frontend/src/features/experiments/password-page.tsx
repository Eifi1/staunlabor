import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { PasswordRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/password";
import { ExhibitFrame } from "./exhibit-frame";
import { PasswordComputed, PasswordModel, PasswordTrick } from "./password-sections";
import { StrengthView, largeText, useTimeText } from "./password-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COUNT,
  LENGTH,
  RATE,
  RATES,
  SETS,
  TAIL,
  figures,
  type Kind,
  type PasswordFigures,
  type Setup,
} from "./simulate/password";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];
const KINDS = Object.keys(SETS) as Kind[];
const METHODS = Object.keys(RATES) as (keyof typeof RATES)[];

/** The preview lays a word more so often, s, and then begins again with one. */
const PREVIEW_WORD_S = 1;

/** Below this many times the other's work the two are told as even: it would be written "1.0". */
const EVEN = 1.05;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));
const whole = (v: number, ends: Ends) => Math.round(clamp(v, ends));

/**
 * How long a password holds (`experiments.password`): drawn words, drawn characters and the usual habit side by side, and a thief who tries
 * them all, from the browser port (`simulate/password.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. No field takes a password, and nothing is sent.
 */
export function PasswordPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.password as PasswordRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="password"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.password.at.blocks")}</p>
          <p>{t("experiments.password.at.thief")}</p>
          <p>{t("experiments.password.at.private")}</p>
        </>
      }
      whatHappens={<PasswordModel />}
      computed={<PasswordComputed />}
      sweetSpot={<PasswordTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PasswordPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** A word more every second, for the overview. */
export function PasswordPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.password as PasswordRequest | undefined;
  return start ? <PasswordLoop start={start} paused={paused} /> : <PreviewPending />;
}

function PasswordLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const steps = Math.floor(clock / PREVIEW_WORD_S);
  // From the start's five words on, so that the still picture shows the page's own.
  const setup = { ...start, words: 1 + ((start.words - 1 + steps) % COUNT[1]) };
  return <StrengthView setup={setup} shown={figures(setup)} />;
}

/** How long the drawn words and the drawn characters hold, and which of them makes more work. */
function useStatus(shown: PasswordFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const time = useTimeText();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.password.status.${key}`, values);
  const times = s("times", { words: time(shown.words.mean_s), characters: time(shown.characters.mean_s) });
  const more = Math.max(shown.ratio, 1 / shown.ratio);
  if (more < EVEN) return `${times} ${s("even")}`;
  return `${times} ${s(shown.ratio > 1 ? "words" : "characters", { ratio: largeText(more, locale) })}`;
}

interface Change {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
}

/** What the three passwords are made of. */
function PasswordSliders({ setup, onChange }: Change) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.password.play.${key}`);
  return (
    <>
      <SliderField
        label={p("words")}
        unit=""
        value={setup.words}
        min={COUNT[0]}
        max={COUNT[1]}
        step={1}
        digits={0}
        hint={p("words_hint")}
        onChange={(v) => onChange({ words: whole(v, COUNT) })}
      />
      <SliderField
        label={p("length")}
        unit=""
        value={setup.length}
        min={LENGTH[0]}
        max={LENGTH[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ length: whole(v, LENGTH) })}
      />
      <Select
        label={p("kind")}
        value={setup.kind}
        onChange={(e) => {
          const kind = KINDS.find((k) => k === e.target.value);
          if (kind) onChange({ kind });
        }}
      >
        {KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {t(`experiments.password.kinds.${kind}`)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("digits")}
        unit=""
        value={setup.digits}
        min={TAIL[0]}
        max={TAIL[1]}
        step={1}
        digits={0}
        hint={p("digits_hint")}
        onChange={(v) => onChange({ digits: whole(v, TAIL) })}
      />
    </>
  );
}

/** How fast the thief guesses: three measured speeds as buttons, and any other. */
function RateField({ setup, onChange }: Change) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.password.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="1/s"
        value={setup.rate}
        min={RATE[0]}
        max={RATE[1]}
        step={1}
        digits={0}
        log
        hint={p("rate_hint")}
        readoutClassName="w-48"
        onChange={(v) => onChange({ rate: clamp(v, RATE) })}
      />
      <div>
        <p className="mb-1 text-sm font-medium">{p("method")}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={p("method")}>
          {METHODS.map((method) => (
            <Button
              key={method}
              size="sm"
              variant="secondary"
              disabled={setup.rate === RATES[method]}
              onClick={() => onChange({ rate: RATES[method] })}
            >
              {t(`experiments.password.methods.${method}`)}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

function PasswordPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.password.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const bits = (key: "words" | "characters" | "habit") => ({
    key,
    label: t(`experiments.password.tiles.${key}`),
    value: shown[key].bits,
    digits: 1,
    unit: "bit",
  });

  // A check case's "Set it up": the three passwords and the thief's speed.
  useCheckSetting("password", (setting) => {
    onSetup({
      kind: KINDS.find((kind) => kind === setting.kind) ?? setup.kind,
      length: settingNumber(setting, "length", setup.length),
      words: settingNumber(setting, "words", setup.words),
      digits: settingNumber(setting, "digits", setup.digits),
      rate: settingNumber(setting, "rate", setup.rate),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          variant="secondary"
          size="sm"
          disabled={setup.words >= COUNT[1]}
          onClick={() => change({ words: setup.words + 1 })}
        >
          {p("more")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <StrengthView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PasswordSliders setup={setup} onChange={change} />
          <RateField setup={setup} onChange={change} />
          <Figures tiles={[bits("words"), bits("characters"), bits("habit")]} />
        </div>
      </div>
    </WidgetCard>
  );
}
