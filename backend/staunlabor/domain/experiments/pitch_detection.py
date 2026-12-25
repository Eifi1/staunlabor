"""Which note was that? (the page ``pitchfinder``): a tuner lays a snippet of sound over itself, later and later, until
it fits; the shift that fits is one period, and one over it is the pitch.

**The sound.** A guitar's open string: partials at whole multiples of its pitch with the strengths of :data:`SOUNDS`
(chosen here, not measured on an instrument), some hiss of equal strength at every pitch, and 22,050 samples a second.
The strings are tuned as in the list of piano keys, ``f(n) = 2^((n − 49)/12)·440 Hz`` (Wikipedia, "Piano key
frequencies"), and the visitor may put one out of tune.

**The match** (:func:`match_curve`). ``W`` samples are compared with the ``W`` samples ``τ`` later:
``n(τ) = 2·Σ x_j x_{j+τ} / Σ (x_j² + x_{j+τ}²)``, which is ``1 − Σ (x_j − x_{j+τ})² / Σ (x_j² + x_{j+τ}²)``: 1 for a
perfect fit, naught where the two have nothing in common, −1 where one is the other upside down. This is the
normalised square difference function of P. McLeod and G. Wyvill ("A smarter way to find pitch", ICMC 2005), with the
window kept at its full length as in A. de Cheveigné and H. Kawahara's first step (YIN, J. Acoust. Soc. Am. 111, 2002,
1917, equation 1). Window and longest shift are both 25 ms, YIN's: twice the longest period, 40 Hz, fits in.

**The choice** (:func:`peaks`, :func:`figures`), McLeod and Wyvill's: of every stretch over naught, the one round the
unshifted sound left out, only the highest point counts, set between the samples by a parabola through it and its
neighbours; of these the *first* that reaches a share ``k`` of the highest. A periodic sound fits after two and three periods as
well as after one, so the highest alone (``k`` = 100 %) is often two periods, an octave too low; and with a strong
second partial half a period fits nearly as well, so a small ``k`` takes the octave above.

**What it leaves out.** Everything a real string does while it fades: partials that die away at different speeds and lie a
little too high, the hand, the room, a second string. Real tuners average over longer than 50 ms and each maker has a
way of his own; this is one published way, not the way of any one device.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace
from operator import mul

#: The samples a second, and how many are compared and shifted at most: 25 ms of each.
RATE_HZ = 22050
WINDOW = 551
#: The strength of the partials, from the first: a sine alone, all in the row 1/n, the octave far stronger than the
#: ground tone, and none at all of the ground tone.
SOUNDS: dict[str, tuple[float, ...]] = {
    "pure": (1.0,),
    "full": (1.0, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6),
    "octave": (0.25, 1.0, 0.2, 0.5, 0.1, 0.3),
    "missing": (0.0, 1.0, 0.8, 0.6, 0.4, 0.2),
}
#: The key the count starts from, its pitch, Hz, and the keys from E2 to A4.
A4_KEY = 49
A4_HZ = 440.0
KEYS = (20, 49)
#: The bounds: out of tune, cents; the hiss, per cent of the sound's effective value; the share of the highest peak that
#: is good enough, per cent; the visitor's own shift, ms.
CENTS = (-45.0, 45.0)
HISS_PCT = (0.0, 100.0)
ENOUGH_PCT = (50.0, 100.0)
SHIFT_MS = (0.0, 24.9)
#: Peaks this close are equally high: the difference is rounding, and the first of them wins.
EVEN = 1e-9
#: Within half the way to the next key, cents, a pitch is right; further off, but by less than this, the hiss has only
#: pushed the peak; beyond it another peak was taken.
HALF_WAY = 50.0
PUSHED = 300.0
#: How many snippets, each with a hiss of its own, a share of right answers is counted from.
SNIPPETS = 100


@dataclass(frozen=True)
class Setup:
    """The string as its piano key, by how many cents it is out of tune, its sound, the hiss, per cent, which hiss it is, the
    share of the highest peak that is good enough, per cent, and the visitor's own shift, ms."""

    key: int = 25
    cents: float = 0.0
    sound: str = "octave"
    hiss_pct: float = 10.0
    seed: int = 1
    enough_pct: float = 90.0
    shift_ms: float = 3.0

    def __post_init__(self) -> None:
        if self.key not in range(KEYS[0], KEYS[1] + 1):
            raise ValueError("the string is a key from 20 (E2) to 49 (A4)")
        if self.sound not in SOUNDS:
            raise ValueError("the sound is pure, full, octave or missing")
        if not 0 <= self.seed < 2**32 or self.seed != int(self.seed):
            raise ValueError("the hiss is a whole number from 0 on")
        for name, value, (low, high) in (
            ("string is out of tune by", self.cents, CENTS),
            ("hiss, %, is", self.hiss_pct, HISS_PCT),
            ("share that is good enough, %, is", self.enough_pct, ENOUGH_PCT),
            ("shift, ms, is", self.shift_ms, SHIFT_MS),
        ):
            if not low <= value <= high:
                raise ValueError(f"the {name} {low:g} to {high:g}")


@dataclass(frozen=True)
class Peak:
    """A stretch's highest point: its shift in samples, set between them, how well it fits there, and the sample it is at."""

    lag: float
    match: float
    sample: int


@dataclass(frozen=True)
class Figures:
    """The string's true pitch, Hz; the shift the tuner takes, ms, and how well it fits; the pitch it says, Hz, the nearest key
    and the cents from it; the cents if it knew whole samples only; how many periods lie in the shift, rounded; whether that is
    right, on the edge (the pitch is right, but the next key is nearer), pushed off by the hiss, too high or too low; the
    highest peak's fit; and at the visitor's own shift the fit and one over it, Hz, naught where nothing is shifted."""

    true_hz: float
    found_ms: float
    found_match: float
    found_hz: float
    key: int
    cents: float
    whole_cents: float
    periods: int
    verdict: str
    highest: float
    hand_match: float
    hand_hz: float


def key_hz(key: int, cents: float = 0.0) -> float:
    """The pitch of a piano key, moved by some cents, Hz."""
    return A4_HZ * 2 ** ((key - A4_KEY) / 12 + cents / 1200)


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's generator, mulberry32: numbers from 0 to 1."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (1 | state)) & 0xFFFFFFFF
        t ^= (t + ((t ^ (t >> 7)) * (61 | t))) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return draw


def snippet(setup: Setup) -> list[float]:
    """The samples the tuner hears, the clean sound's effective value being 1."""
    strengths = SOUNDS[setup.sound]
    size = math.sqrt(2 / sum(a * a for a in strengths))
    turn = 2 * math.pi * key_hz(setup.key, setup.cents) / RATE_HZ
    draw = _mulberry(setup.seed)
    # Drawn evenly between two bounds, whose effective value is their half distance over the root of three.
    loud = math.sqrt(3) * setup.hiss_pct / 100
    out = []
    for j in range(2 * WINDOW):
        clean = sum(a * math.sin((n + 1) * turn * j) for n, a in enumerate(strengths))
        out.append(size * clean + loud * (2 * draw() - 1))
    return out


def match_curve(samples: list[float]) -> list[float]:
    """How well the snippet fits itself after 0, 1, 2 … ``WINDOW`` samples: 1 is a perfect fit."""
    first = samples[:WINDOW]
    own = sum(map(mul, first, first, strict=True))
    energy = own
    out = []
    for lag in range(WINDOW + 1):
        both = sum(map(mul, first, samples[lag : lag + WINDOW], strict=True))
        out.append(2 * both / (own + energy))
        if lag < WINDOW:
            energy += samples[lag + WINDOW] ** 2 - samples[lag] ** 2
    return out


def _between(curve: list[float], i: int) -> Peak:
    """The top of the parabola through a sample and its neighbours; at the curve's end the sample itself."""
    if i + 1 >= len(curve):
        return Peak(float(i), curve[i], i)
    left, here, right = curve[i - 1], curve[i], curve[i + 1]
    bend = left - 2 * here + right
    if bend >= 0:
        return Peak(float(i), here, i)
    off = (left - right) / (2 * bend)
    return Peak(i + off, here - (left - right) * off / 4, i)


def peaks(curve: list[float]) -> list[Peak]:
    """The highest point of every stretch over naught, the first, round no shift at all, left out."""
    found: list[Peak] = []
    top = None
    ready = False
    for i, fit in enumerate(curve):
        if fit <= 0:
            if top is not None:
                found.append(_between(curve, top))
            top, ready = None, True
        elif ready and (top is None or fit > curve[top]):
            top = i
    if top is not None:
        found.append(_between(curve, top))
    return found


def choose(found: list[Peak], enough_pct: float) -> Peak:
    """The first peak that reaches this share of the highest."""
    highest = max(peak.match for peak in found)
    return next(peak for peak in found if peak.match >= highest * enough_pct / 100 - EVEN)


def _side(cents_off: float) -> str:
    return "right" if abs(cents_off) <= HALF_WAY else "high" if cents_off > 0 else "low"


def _verdict(cents_off: float, same_key: bool) -> str:
    if abs(cents_off) <= HALF_WAY:
        return "right" if same_key else "edge"
    return "pushed" if abs(cents_off) < PUSHED else _side(cents_off)


def _cents(hz: float, from_hz: float) -> float:
    return 1200 * math.log2(hz / from_hz)


def figures(setup: Setup) -> Figures:
    """What the tuner finds, and what the visitor's own shift fits."""
    curve = match_curve(snippet(setup))
    found = peaks(curve)
    best = choose(found, setup.enough_pct)
    true = key_hz(setup.key, setup.cents)
    hz = RATE_HZ / best.lag
    key = math.floor(A4_KEY + 12 * math.log2(hz / A4_HZ) + 0.5)
    hand = math.floor(setup.shift_ms * RATE_HZ / 1000 + 0.5)
    return Figures(
        true_hz=true,
        found_ms=1000 * best.lag / RATE_HZ,
        found_match=best.match,
        found_hz=hz,
        key=key,
        cents=_cents(hz, key_hz(key)),
        whole_cents=_cents(RATE_HZ / best.sample, key_hz(key)),
        periods=math.floor(true / hz + 0.5),
        verdict=_verdict(_cents(hz, true), key == setup.key),
        highest=max(peak.match for peak in found),
        hand_match=curve[hand],
        hand_hz=RATE_HZ / hand if hand else 0.0,
    )


def tally(setup: Setup, enough_pcts: list[float], snippets: int = SNIPPETS) -> list[tuple[int, int, int]]:
    """For every share that is good enough: how many of the snippets, each with a hiss of its own, come out right, too high and
    too low."""
    true = key_hz(setup.key, setup.cents)
    counts = [[0, 0, 0] for _ in enough_pcts]
    for seed in range(snippets):
        found = peaks(match_curve(snippet(replace(setup, seed=seed))))
        for count, enough in zip(counts, enough_pcts, strict=True):
            side = _side(_cents(RATE_HZ / choose(found, enough).lag, true))
            count[("right", "high", "low").index(side)] += 1
    return [(right, high, low) for right, high, low in counts]
