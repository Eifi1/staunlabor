"""Why the octave melts together: two tones sound at once, one of them slides up,
and their partials grate on one another or meet (the page ``consonance``).

**Two pure tones** (:func:`grating`). Plomp and Levelt (1965) had pairs of sine
waves judged: smoothest at the unison, soon at their roughest, then smoother again
the further apart they are, with no dip at the fifth or the octave. Sethares
(*J. Acoust. Soc. Am.* 94, 1218, 1993, equations 1 to 3) fitted those averaged
curves with a difference of two exponentials, ``e^(−a·s·Δf) − e^(−b·s·Δf)``, and
let its width grow with the pitch, ``s = d*/(s₁·f + s₂)``. The constants are those
of his published program (``dissmeasure``, sethares.engr.wisc.edu/comprog.html).

**Two musical tones** (:func:`roughness`). The roughness of all pairs of partials
added up, within either tone and across the two; a pair counts as its weaker
partial, as in the program (the paper of 1993 multiplies the two amplitudes; the
dips stand at the same places). Where a partial of one tone meets one of the
other, that pair falls silent: a dip in the curve (:func:`curve`).

**Four tones** (:data:`TONES`): a pure one; six partials at whole multiples; the
same six stretched, ``2.1^(log₂ n)``, so that the "octave" is 2.1 : 1 (Slaymaker,
Mathews and Pierce; the listeners of Marjieh et al., *Nat. Commun.* 15, 1482,
2024, had such tones); and the first four partials of a bar free at both ends
(1, 2.758, 5.406, 8.936: Fletcher and Rossing, as Sethares quotes them). Every
partial is 0.88 times as strong as the one before, as in Sethares' figure; for the
bar that is an assumption.

**What it leaves out.** The scale is arbitrary, so the page gives shares of a
curve's roughest place and never compares two curves' heights. The model knows
roughness alone. Listeners also like partials that fit one harmonic series: they
prefer the fifth and the octave of pure tones too, where this curve has no dip
(Marjieh et al.). It takes every beat as unpleasant, slow ones too. And rough is
not ugly: what is pleasant is learnt as well (McDermott et al., *Nature* 535, 547,
2016). Loudness, masking and the ear's own combination tones are not in it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Sethares' fit to Plomp and Levelt's curves: the two rates, the place of the
#: greatest roughness, and how the width grows with the pitch (1/Hz · Hz, Hz).
RISE = 3.51
FALL = 5.75
D_STAR = 0.24
S1 = 0.0207
S2 = 18.96

#: Each partial's strength as a share of the one before.
WEAKER = 0.88
#: The stretched tone's own "octave".
STRETCH = 2.1
#: The partials as multiples of the first.
TONES: dict[str, tuple[float, ...]] = {
    "pure": (1.0,),
    "harmonic": (1.0, 2.0, 3.0, 4.0, 5.0, 6.0),
    "stretched": tuple(STRETCH ** math.log2(n) for n in range(1, 7)),
    "bar": (1.0, 2.758, 5.406, 8.936),
}

#: The page's bounds: the interval in cents, the lower tone in Hz.
CENTS = (0.0, 1350.0)
LOWER_HZ = (110.0, 440.0)

#: The curve is worked out every so many cents; its dips and its roughest place
#: are then closed in on by thirds, so many times.
STEP_CENTS = 5
THIRDS = 60
#: So many decimals of a cent a smooth top or hollow is given: its floor is flat, so below that the
#: search compares rounding errors. Where partials meet the curve has a point, and the place is exact.
DECIMALS = 3
#: Two partials meet if they are no further apart than this, in cents.
MEET_CENTS = 0.01


@dataclass(frozen=True)
class Setup:
    #: One of :data:`TONES`, for both notes.
    tone: str = "harmonic"
    #: How far the higher note lies above the lower.
    cents: float = 100.0
    lower_hz: float = 262.0

    def __post_init__(self) -> None:
        if self.tone not in TONES:
            raise ValueError("the tone is one of " + ", ".join(TONES))
        if not CENTS[0] <= self.cents <= CENTS[1]:
            raise ValueError("the interval is 0 to 1350 cents")
        if not LOWER_HZ[0] <= self.lower_hz <= LOWER_HZ[1]:
            raise ValueError("the lower tone is 110 to 440 Hz")


@dataclass(frozen=True)
class Dip:
    cents: float
    #: Its roughness as a share of the curve's roughest place.
    share: float
    #: The lowest partials that meet there, of the lower and of the higher note; 0 and 0 in a
    #: hollow between two humps, where none meet.
    lower: int
    upper: int


@dataclass(frozen=True)
class Curve:
    #: The roughness every :data:`STEP_CENTS` cents.
    values: list[float]
    #: The roughest place: how far up it lies, the two first partials' distance there, its roughness.
    worst_cents: float
    worst_hz: float
    worst: float
    dips: list[Dip]


@dataclass(frozen=True)
class Figures:
    ratio: float
    upper_hz: float
    #: The roughness as a share of the curve's roughest place.
    share: float
    #: How much each partial of the lower note (row) grates on each of the higher (column), as a
    #: share of the curve's roughest place.
    across: list[list[float]]
    #: The two that grate most across the notes, and their distance; 0, 0 and naught if none do.
    pair_lower: int
    pair_upper: int
    pair_hz: float


def grating(low_hz: float, high_hz: float) -> float:
    """How rough two pure tones of full strength are together, on Sethares' scale without its factor of 5."""
    lower = min(low_hz, high_hz)
    x = D_STAR / (S1 * lower + S2) * abs(high_hz - low_hz)
    return math.exp(-RISE * x) - math.exp(-FALL * x)


def _across(tone: str, cents: float, lower_hz: float) -> list[list[float]]:
    """Every partial of the lower note against every one of the higher."""
    up = 2 ** (cents / 1200)
    parts = TONES[tone]
    return [
        [WEAKER ** max(i, j) * grating(low * lower_hz, high * up * lower_hz) for j, high in enumerate(parts)]
        for i, low in enumerate(parts)
    ]


def _own(tone: str, note_hz: float) -> float:
    """One note's roughness by itself: its partials against each other."""
    parts = TONES[tone]
    return sum(WEAKER**j * grating(parts[i] * note_hz, parts[j] * note_hz) for j in range(len(parts)) for i in range(j))


def roughness(tone: str, cents: float, lower_hz: float) -> float:
    """The two notes together: each by itself, and all pairs across them."""
    upper_hz = lower_hz * 2 ** (cents / 1200)
    across = sum(sum(row) for row in _across(tone, cents, lower_hz))
    return _own(tone, lower_hz) + _own(tone, upper_hz) + across


def _close_in(tone: str, lower_hz: float, middle: float, sign: int) -> float:
    """The lowest (``sign`` 1) or highest (−1) place within a step of ``middle``, in cents."""
    low, high = middle - STEP_CENTS, middle + STEP_CENTS
    for _ in range(THIRDS):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        if sign * roughness(tone, a, lower_hz) < sign * roughness(tone, b, lower_hz):
            high = b
        else:
            low = a
    return (low + high) / 2


def _meeting(tone: str, cents: float) -> tuple[int, int]:
    """The lowest partials that meet at this interval, numbered from 1; 0 and 0 if none do."""
    parts = TONES[tone]
    for n, low in enumerate(parts, 1):
        for m, high in enumerate(parts, 1):
            if abs(1200 * math.log2(low / high) - cents) < MEET_CENTS:
                return n, m
    return 0, 0


def curve(tone: str, lower_hz: float) -> Curve:
    """The roughness from the unison to a little over the octave, its roughest place and its dips."""
    Setup(tone=tone, lower_hz=lower_hz)
    places = range(0, int(CENTS[1]) + 1, STEP_CENTS)
    values = [roughness(tone, c, lower_hz) for c in places]
    top = max(range(len(values)), key=values.__getitem__)
    worst_cents = round(_close_in(tone, lower_hz, places[top], -1), DECIMALS)
    worst = roughness(tone, worst_cents, lower_hz)
    dips = []
    for i in range(1, len(values) - 1):
        if values[i - 1] > values[i] <= values[i + 1]:
            cents = _close_in(tone, lower_hz, places[i], 1)
            lower, upper = _meeting(tone, cents)
            cents = cents if lower else round(cents, DECIMALS)
            dips.append(Dip(cents, roughness(tone, cents, lower_hz) / worst, lower, upper))
    return Curve(
        values=values,
        worst_cents=worst_cents,
        worst_hz=lower_hz * (2 ** (worst_cents / 1200) - 1),
        worst=worst,
        dips=dips,
    )


def figures(s: Setup, c: Curve) -> Figures:
    """The page's numbers for ``s``, ``c`` being the curve of its tone and its lower note."""
    ratio = 2 ** (s.cents / 1200)
    across = [[value / c.worst for value in row] for row in _across(s.tone, s.cents, s.lower_hz)]
    most, n, m = max((value, -i, -j) for i, row in enumerate(across) for j, value in enumerate(row))
    parts = TONES[s.tone]
    return Figures(
        ratio=ratio,
        upper_hz=s.lower_hz * ratio,
        share=roughness(s.tone, s.cents, s.lower_hz) / c.worst,
        across=across,
        pair_lower=1 - n if most > 0 else 0,
        pair_upper=1 - m if most > 0 else 0,
        pair_hz=s.lower_hz * abs(parts[-m] * ratio - parts[-n]) if most > 0 else 0.0,
    )
