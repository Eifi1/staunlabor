"""Every key two tones (the page ``dtmf``): a telephone's key sounds two pitches at once, and the exchange asks seven filters
which two they were.

The keypad is a table: each of its four rows has a low pitch, each of its three columns a high one, and a key sounds the
two that meet in it. L. Schenker proposed the code ("Pushbutton Calling with a Two-Group Voice-Frequency Code", *Bell System
Technical Journal* 39, 235, 1960); his highest column became today's 1477 Hz, his lowest, 1094 Hz, gave way to 1633 Hz, the
fourth column (A to D) that ordinary telephones lack and this model leaves out.

**The line** (:func:`line`). The samples of a telephone line, 8000 a second: two sines of random phase, the high one ``twist_db``
stronger than the low, the two together of power 1, both ``off_percent`` beside their pitch; and noise, independent normal
numbers, ``noise_db`` against the two tones together.

**The filters** (:func:`strengths`). Goertzel's algorithm (G. Goertzel, *American Mathematical Monthly* 65, 34, 1958): with
``s[n] = x[n] + 2 cos(ω) s[n-1] - s[n-2]``, the power at ``ω`` is ``s[N-1]² + s[N-2]² - 2 cos(ω) s[N-1] s[N-2]``: one
multiplication and two additions a sample, nothing stored but two numbers. Each filter sits on its key's pitch itself, not
on the nearest whole ``k`` of a Fourier transform. The strength is ``2 √P / N``: a tone's own height, if it lies in the filter.

**The decision** (:func:`figures`). The strongest filter of the rows and the strongest of the columns name the key, if in both
groups the strongest is not too faint and the runner-up at most half as strong; else the exchange does not decide. Half
the strongest is also the threshold of the example in STMicroelectronics' note AN5647, there over all filters together; that a
tone of about 1 must reach a quarter is this page's own.

**How long to listen.** What a filter makes of a tone ``Δ`` beside it falls as ``|sin(πΔN/f_s) / (N sin(πΔ/f_s))|``
(:func:`leak`), naught for the first time after ``1/Δ``; the noise in a filter shrinks as ``2σ/√N``.

**What it leaves out**: the line's own distortion, dial tone and speech, and the tests a real receiver makes besides (how loud,
how long, how much else is in the signal). The hundred presses of :class:`Tries` differ in their noise and phases only.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace

#: The pitches of the four rows and the three columns, Hz.
LOW_HZ = (697.0, 770.0, 852.0, 941.0)
HIGH_HZ = (1209.0, 1336.0, 1477.0)
#: The keys, row by row.
KEYS = "123456789*0#"
#: Samples a second on a telephone line.
RATE_HZ = 8000.0
#: The runner-up of a group may be at most this share of the strongest, or the exchange does not decide.
HALF = 0.5
#: A tone counts only if its filter says at least this much; the page's two tones are about 1 high.
FAINT = 0.25
#: How many presses like the one shown are tried.
TRIES = 100
#: The settings' ends.
BOUNDS = {
    "noise_db": (-30.0, 15.0),
    "listen_ms": (4.0, 100.0),
    "off_percent": (-3.0, 3.0),
    "twist_db": (-10.0, 10.0),
}
#: The last seed a press may start from.
LAST_SEED = 1_000_000


@dataclass(frozen=True)
class Press:
    """A key pressed, the line it goes over and how long the exchange listens."""

    key: str = "5"
    #: The noise's power against the two tones' together, dB.
    noise_db: float = 0.0
    #: How long the exchange listens, ms.
    listen_ms: float = 25.6
    #: How far both pitches lie beside their due, %.
    off_percent: float = 0.0
    #: How much stronger the high tone is than the low one, dB.
    twist_db: float = 2.0
    #: Which noise it is.
    seed: int = 3

    def __post_init__(self) -> None:
        if len(self.key) != 1 or self.key not in KEYS:
            raise ValueError(f"a key is one of {KEYS}")
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 1 <= self.seed <= LAST_SEED:
            raise ValueError(f"a seed is a whole number from 1 to {LAST_SEED}")


@dataclass(frozen=True)
class Tries:
    """A hundred presses of the same key: understood, not decided, taken for another key."""

    right: int
    unsure: int
    wrong: int


@dataclass(frozen=True)
class Figures:
    #: The pitches the key stands for, Hz, and the two tones' heights.
    low_hz: float
    high_hz: float
    low_height: float
    high_height: float
    #: N: the samples the exchange listens to.
    samples: int
    #: What the seven filters say, the rows' first.
    strengths: tuple[float, ...]
    #: The runner-up against the strongest, in the rows and in the columns.
    low_rival: float
    high_rival: float
    #: The key the strongest filters name; whether one of them is too faint; whether the exchange takes the key.
    named: str
    faint: bool
    decided: bool
    #: What the filter of the neighbouring row, 73 Hz away, makes of a tone after N samples: 1 as much as its own.
    neighbour: float
    #: What is left of the high tone in its own filter, for being off pitch.
    kept: float
    #: What the noise alone makes a filter say, root mean square.
    noise_strength: float
    #: How long until the nearest two rows are told apart: 1/Δ, ms.
    apart_ms: float


def pitches(key: str) -> tuple[float, float]:
    """The low and the high pitch of a key: its row's and its column's."""
    row, column = divmod(KEYS.index(key), len(HIGH_HZ))
    return LOW_HZ[row], HIGH_HZ[column]


def sample_count(p: Press) -> int:
    """``N``: the samples in the listening time, rounded half up as the browser does."""
    return math.floor(p.listen_ms * RATE_HZ / 1000 + 0.5)


def _heights(p: Press) -> tuple[float, float]:
    """The two sines' heights: ``twist_db`` apart, their powers ``a²/2`` together 1."""
    ratio = 10 ** (p.twist_db / 20)
    low = math.sqrt(2 / (1 + ratio * ratio))
    return low, ratio * low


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


def line(p: Press, count: int) -> list[float]:
    """The first ``count`` samples on the line: the two tones and the noise (normal numbers in pairs, Box and Muller's)."""
    draw = _mulberry(p.seed)
    low, high = _heights(p)
    turns = [2 * math.pi * f * (1 + p.off_percent / 100) / RATE_HZ for f in pitches(p.key)]
    first, second = 2 * math.pi * draw(), 2 * math.pi * draw()
    sigma = 10 ** (p.noise_db / 20)
    out: list[float] = []
    radius = angle = 0.0
    for n in range(count):
        if n % 2 == 0:
            radius, angle = math.sqrt(-2 * math.log(1 - draw())), 2 * math.pi * draw()
        noise = radius * (math.cos(angle) if n % 2 == 0 else math.sin(angle))
        tones = low * math.sin(turns[0] * n + first) + high * math.sin(turns[1] * n + second)
        out.append(tones + sigma * noise)
    return out


def strengths(samples: list[float]) -> tuple[float, ...]:
    """What the seven filters say of the samples, by Goertzel's algorithm: the height of a tone that lies in the filter."""
    out = []
    for hz in LOW_HZ + HIGH_HZ:
        twice = 2 * math.cos(2 * math.pi * hz / RATE_HZ)
        now = before = 0.0
        for x in samples:
            now, before = x + twice * now - before, now
        power = now * now + before * before - twice * now * before
        out.append(2 * math.sqrt(max(0.0, power)) / len(samples))
    return tuple(out)


def leak(off_hz: float, count: int) -> float:
    """``|sin(πΔN/f_s) / (N sin(πΔ/f_s))|``: what a filter makes of a tone ``off_hz`` beside it after ``count`` samples."""
    step = math.pi * off_hz / RATE_HZ
    return 1.0 if step == 0 else abs(math.sin(count * step) / (count * math.sin(step)))


def _strongest(group: tuple[float, ...]) -> tuple[int, float, bool]:
    """Which filter of a group is the strongest, the runner-up's share of it, and whether it is too faint."""
    best = max(range(len(group)), key=lambda i: group[i])
    rival = max(value for i, value in enumerate(group) if i != best)
    return best, rival / group[best], group[best] < FAINT


def _named(heard: tuple[float, ...]) -> tuple[str, float, float, bool]:
    """The key the two strongest filters name, both runners-up, and whether a tone is too faint."""
    row, low, faint_low = _strongest(heard[: len(LOW_HZ)])
    column, high, faint_high = _strongest(heard[len(LOW_HZ) :])
    return KEYS[row * len(HIGH_HZ) + column], low, high, faint_low or faint_high


def tries(p: Press) -> Tries:
    """The press shown and ninety-nine more, each with noise and phases of its own."""
    right = unsure = 0
    count = sample_count(p)
    for i in range(TRIES):
        key, low, high, faint = _named(strengths(line(replace(p, seed=(p.seed + i - 1) % LAST_SEED + 1), count)))
        if faint or max(low, high) > HALF:
            unsure += 1
        elif key == p.key:
            right += 1
    return Tries(right=right, unsure=unsure, wrong=TRIES - right - unsure)


def figures(p: Press) -> Figures:
    """The page's numbers for one press."""
    count = sample_count(p)
    low_hz, high_hz = pitches(p.key)
    low, high = _heights(p)
    heard = strengths(line(p, count))
    key, low_rival, high_rival, faint = _named(heard)
    nearest = LOW_HZ[1] - LOW_HZ[0]
    return Figures(
        low_hz=low_hz,
        high_hz=high_hz,
        low_height=low,
        high_height=high,
        samples=count,
        strengths=heard,
        low_rival=low_rival,
        high_rival=high_rival,
        named=key,
        faint=faint,
        decided=not faint and max(low_rival, high_rival) <= HALF,
        neighbour=leak(nearest, count),
        kept=leak(high_hz * p.off_percent / 100, count),
        noise_strength=2 * 10 ** (p.noise_db / 20) / math.sqrt(count),
        apart_ms=1000 / nearest,
    )
