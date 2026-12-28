/**
 * The bird that sings with two voices, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bird_syrinx.py` — the tones of the two
 * sides of a songbird's syrinx, at once or one after the other, their sum and
 * how it swells — held to it by `simulate.test.ts`.
 *
 * Why here: the pitches, the sound's trace and the swinging labia follow the
 * clock. A change to the model is made in Python first.
 */

export const WAYS = ["duet", "relay"] as const;
export const OPEN = ["both", "left", "right"] as const;
/** How long the page's syllable lasts, s: chosen. */
export const SYLLABLE_S = 0.5;
export const PITCH_HZ = [500, 4000] as const;
export const GLIDE = [-12, 12] as const;
export const HIGH_HZ = [5000, 8000] as const;
export const LOW_HZ = [1000, 3000] as const;
export const SWITCH_HZ = [3200, 4800] as const;

export type Way = (typeof WAYS)[number];
export type Open = (typeof OPEN)[number];
export type Side = "left" | "right";

/** The engine's `Setup`: both sides at once or one after the other, and which are open; each side's pitch at the start, Hz, and its
 *  glide, semitones; the shared glide's ends and the pitch of the change, Hz. */
export interface Setup {
  way: Way;
  open: Open;
  left_hz: number;
  left_glide: number;
  right_hz: number;
  right_glide: number;
  high_hz: number;
  low_hz: number;
  switch_hz: number;
}

/** The engine's `Voice`: one side's tone, from when to when, s, its pitch at both ends, Hz, and the turns it begins with. */
export interface Voice {
  side: Side;
  start_s: number;
  end_s: number;
  from_hz: number;
  to_hz: number;
  from_turns: number;
}

/** The engine's `SongFigures`. */
export interface SongFigures {
  left_hz: number | null;
  right_hz: number | null;
  difference_hz: number | null;
  swell_ms: number | null;
  interval_start: number;
  interval_end: number;
  change_share: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(setup: Setup): void {
  if (!WAYS.includes(setup.way)) throw new Error("the sides sing at once or one after the other");
  if (!OPEN.includes(setup.open)) throw new Error("both sides are open, or the left, or the right");
  for (const [name, [least, most]] of [
    ["left_hz", PITCH_HZ],
    ["left_glide", GLIDE],
    ["right_hz", PITCH_HZ],
    ["right_glide", GLIDE],
    ["high_hz", HIGH_HZ],
    ["low_hz", LOW_HZ],
    ["switch_hz", SWITCH_HZ],
  ] as const) {
    if (!(setup[name] >= least && setup[name] <= most)) throw new Error(`${name} must be ${least} to ${most}`);
  }
}

/** The share of the glide's time until it has come down to the pitch of the change. */
const changeShare = (setup: Setup) =>
  Math.log(setup.high_hz / setup.switch_hz) / Math.log(setup.high_hz / setup.low_hz);

/** How often the side has swung to and fro by `timeS`: its pitch summed up over the time. */
export function turns(voice: Voice, timeS: number): number {
  const since = timeS - voice.start_s;
  const bend = Math.log(voice.to_hz / voice.from_hz) / (voice.end_s - voice.start_s);
  if (bend === 0) return voice.from_turns + voice.from_hz * since;
  return voice.from_turns + (voice.from_hz * Math.expm1(bend * since)) / bend;
}

/** The tones of the open sides, the left first. */
export function voices(setup: Setup): Voice[] {
  checkSetup(setup);
  const all: Voice[] = [];
  if (setup.way === "duet") {
    for (const [side, hz, glide] of [
      ["left", setup.left_hz, setup.left_glide],
      ["right", setup.right_hz, setup.right_glide],
    ] as const) {
      all.push({ side, start_s: 0, end_s: SYLLABLE_S, from_hz: hz, to_hz: hz * 2 ** (glide / 12), from_turns: 0 });
    }
  } else {
    const { high_hz, switch_hz, low_hz } = setup;
    const changeS = changeShare(setup) * SYLLABLE_S;
    const first: Voice = {
      side: "right",
      start_s: 0,
      end_s: changeS,
      from_hz: high_hz,
      to_hz: switch_hz,
      from_turns: 0,
    };
    // The left side takes the swing over where the right one leaves it.
    const from_turns = turns(first, changeS);
    all.push({ side: "left", start_s: changeS, end_s: SYLLABLE_S, from_hz: switch_hz, to_hz: low_hz, from_turns });
    all.push(first);
  }
  return all.filter((voice) => setup.open === "both" || setup.open === voice.side);
}

/** The side's pitch at `timeS`, or null while it is silent; at the change itself the left one sounds. */
export function pitchHz(voice: Voice, timeS: number): number | null {
  const last = voice.end_s === SYLLABLE_S;
  const sounding = voice.start_s <= timeS && (last ? timeS <= voice.end_s : timeS < voice.end_s);
  if (!sounding) return null;
  return voice.from_hz * (voice.to_hz / voice.from_hz) ** ((timeS - voice.start_s) / (voice.end_s - voice.start_s));
}

const heardAt = (sung: readonly Voice[], timeS: number) => sung.filter((voice) => pitchHz(voice, timeS) !== null);

/** The sound at `timeS`: each sounding side adds a sine of amplitude one. */
export const pressure = (sung: readonly Voice[], timeS: number) =>
  heardAt(sung, timeS).reduce((sum, voice) => sum + Math.sin(2 * Math.PI * turns(voice, timeS)), 0);

/** How far the sound swings out about `timeS`, 0 to 2. */
export function swell(sung: readonly Voice[], timeS: number): number {
  const heard = heardAt(sung, timeS);
  if (heard.length < 2) return heard.length;
  return 2 * Math.abs(Math.cos(Math.PI * (turns(heard[1], timeS) - turns(heard[0], timeS))));
}

/** What the page shows of `setup` at `timeS` of its syllable. */
export function figures(setup: Setup, timeS: number): SongFigures {
  if (!(timeS >= 0 && timeS <= SYLLABLE_S)) throw new Error(`the time is 0 to ${SYLLABLE_S} s`);
  const sung = voices(setup);
  const now = (side: Side) => {
    const voice = sung.find((one) => one.side === side);
    return voice ? pitchHz(voice, timeS) : null;
  };
  const [left, right] = [now("left"), now("right")];
  const difference = left !== null && right !== null ? Math.abs(right - left) : null;
  const interval = 12 * Math.log2(setup.right_hz / setup.left_hz);
  return {
    left_hz: left,
    right_hz: right,
    difference_hz: difference,
    swell_ms: difference ? 1000 / difference : null,
    interval_start: interval,
    interval_end: interval + setup.right_glide - setup.left_glide,
    change_share: setup.way === "relay" ? changeShare(setup) : 1,
  };
}
