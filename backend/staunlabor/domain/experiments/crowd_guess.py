"""How many sweets are in the jar? One guess is far off; the middle of many is close, but keeps the crowd's lean.

The exhibit (the page ``guess``) is a jar full of sweets and a question: how
many? A guess of one person is usually far off, too low or too high by a good
part. The middle of many people's guesses is close: the wisdom of the crowd.
Francis Galton found it at a cattle show in Plymouth in 1906 (*Nature* 75,
"Vox populi", 1907): of 787 guesses of an ox's dressed weight, the middlemost
was 1207 lb, the ox 1198 lb, "9 lb., or 0.8 per cent." too high. K. F. Wallis
(*Statistical Science* 29, 2014) found in Galton's papers that the middlemost
was in fact 1208 lb and the ox 1197 lb, 11 lb, and that the mean of all the
guesses, 1197 lb (Galton's reply to R. H. Hooker, *Nature* 1907), hit it.

**The crowd, as measured.** Guesses of a count spread roughly log-normally:
their logarithms scatter normally about a middle ``μ`` with a spread ``σ``, so
a guess twice too high is as common as one half too low. A. B. Kao and
colleagues (*J. R. Soc. Interface* 15, 20180130, 2018) had people guess jars of
54 to 27 852 objects and fitted both against the jar's count ``J`` (their
figure 1c, d): ``μ = 0.87·ln J + 0.68`` and ``σ = 0.16·ln J − 0.30``. So the
crowd shares a lean, ``b = μ − ln J = 0.68 − 0.13·ln J``: its median ``e^μ``
lies above the count for small jars and ever further below it for large ones
(15 % low at 659); its mean ``e^(μ + σ²/2)`` lies above (the long tail of high
guesses). The fit is used between 54 and 27 852 only, as Kao et al. use it;
the page's jars are four of theirs (54, 139, 659, 5897), the fifth, 27 852,
too many sweets to draw one by one.

**What the middle gains.** The median of ``n`` guesses is ``e^(median of
ln G)``; for many guesses that median scatters normally about ``μ`` by
``σ·√(π/(2n))`` (Laplace's result for a sample median, with the normal
density at its middle). So the crowd's error shrinks like ``1/√n`` until only
the lean ``b`` is left, which no number of guesses removes: everyone leans the
same way. The geometric mean also aims at ``e^μ``, the mean at ``e^(μ + σ²/2)``.

**How it is computed.** A crowd is drawn: Mulberry32 from a seed (galton's
generator, written again here so a change there unchecks nothing here), its
32-bit integer steps repeated bit for bit by a browser; standard normals ``z``
by Marsaglia's polar method (brownian's), both of a pair used in turn; guess
``i`` is ``e^(μ + σ·z_i)`` rounded to a whole number, at least one. Asking more
people adds the next guesses of the same stream, so a crowd of ten begins with
the crowd of one. Many crowds of one size are consecutive stretches of the
stream. The normal distribution's ``Φ`` is Marsaglia's series
``½ + φ(x)·(x + x³/3 + x⁵/(3·5) + …)``, summed until a term no longer changes
the sum, so the browser's port gives the same numbers without an ``erf`` of
its own. Galton's figures are constants of the module, with the error a page
computes from them.

**What it leaves out.** Why people lean low for large counts (Kao et al.
point to how numbers are perceived, Stevens' and Fechner's laws) and how they
actually count; guesses that are not independent: people who talk to each
other, or see other guesses first, which Kao et al. measured and which moves
a crowd; Galton's crowd of butchers and farmers, whose guesses of a weight
were far narrower and skewed the other way, and so are not this jar's crowd;
jars outside 54 to 27 852, where the fit was not measured.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

#: The jars the page offers, their counts: four of the five Kao et al. filled.
JARS: tuple[int, ...] = (54, 139, 659, 5897)
#: The counts the fit was measured between: the model holds there only.
FEWEST = 54
MOST = 27_852
#: The exhibit's jar (the one Kao et al. show, and asked 602 people about) and
#: its first crowd's seed, the year of Galton's ox.
EXHIBIT_JAR = 659
EXHIBIT_SEED = 1906
#: The most people one crowd asks, and the most guesses many crowds draw.
MOST_GUESSES = 10_000
MOST_DRAWN = 100_000

#: Kao et al.'s fit of the guesses' logarithms against ``ln J`` (figure 1c, d):
#: ``μ = 0.87·ln J + 0.68``, ``σ = 0.16·ln J − 0.30``.
MU_SLOPE = 0.87
MU_OFFSET = 0.68
SIGMA_SLOPE = 0.16
SIGMA_OFFSET = -0.30

#: Galton's ox (*Nature*, 7 March 1907): the guesses, the middlemost, the ox's
#: dressed weight as published, pounds; the mean of all the guesses (his reply
#: to Hooker); and what Wallis (2014) found in Galton's papers.
GALTON_GUESSES = 787
GALTON_MEDIAN_LB = 1207
GALTON_OX_LB = 1198
GALTON_MEAN_LB = 1197
ARCHIVE_MEDIAN_LB = 1208
ARCHIVE_OX_LB = 1197

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: ``ln √(2π)``, Marsaglia's constant.
_LN_ROOT_TWO_PI = 0.91893853320467274178
#: Beyond this, ``Φ`` is 0 or 1 to the last bit of a double that matters here.
_PHI_REACH = 8.0


@dataclass(frozen=True)
class Crowd:
    """What the fit expects of a crowd guessing a jar of ``J``."""

    #: The middle and the spread of the guesses' logarithms.
    mu: float
    sigma: float
    #: The crowd's shared lean in the logarithm, ``μ − ln J``.
    lean: float
    #: The expected median (also the geometric mean), ``e^μ``, and the
    #: expected mean, ``e^(μ + σ²/2)``.
    median: float
    mean: float


@dataclass(frozen=True)
class Middles:
    """The middles of a crowd's guesses."""

    median: float
    mean: float
    #: ``e^(mean of ln G)``.
    geometric: float


def _jar(count: int) -> None:
    if not FEWEST <= count <= MOST:
        raise ValueError(f"the fit was measured for jars of {FEWEST} to {MOST}")


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _asked(n: int) -> None:
    if n < 1:
        raise ValueError("a crowd is at least one person")


def crowd(count: int) -> Crowd:
    """Kao et al.'s crowd for a jar of ``count``: the guesses' logarithms,
    their lean, and the median and mean expected of many guesses."""
    _jar(count)
    ln_j = math.log(count)
    mu = MU_SLOPE * ln_j + MU_OFFSET
    sigma = SIGMA_SLOPE * ln_j + SIGMA_OFFSET
    return Crowd(mu=mu, sigma=sigma, lean=mu - ln_j, median=math.exp(mu), mean=math.exp(mu + sigma * sigma / 2))


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, 32-bit integer steps that
    a browser's ``Math.imul`` and ``>>>`` repeat bit for bit."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _normals(seed: int) -> Iterator[float]:
    """Standard normals from ``seed`` by Marsaglia's polar method: a point drawn
    in the square from −1 to 1 until it lies inside the circle of radius one
    (and not at its centre), stretched by ``√(−2·ln s/s)``; both of the pair,
    in turn."""
    draws = _draws(seed)
    while True:
        u = 2 * next(draws) - 1
        v = 2 * next(draws) - 1
        s = u * u + v * v
        if 0 < s < 1:
            f = math.sqrt(-2 * math.log(s) / s)
            yield u * f
            yield v * f


def _guesses(c: Crowd, n: int, normals: Iterator[float]) -> tuple[int, ...]:
    """The next ``n`` guesses: ``e^(μ + σ·z)`` to the nearest whole number,
    halves up, at least one."""
    return tuple(max(1, math.floor(math.exp(c.mu + c.sigma * next(normals)) + 0.5)) for _ in range(n))


def guesses(count: int, n: int, seed: int) -> tuple[int, ...]:
    """The first ``n`` people's guesses at a jar of ``count``, from ``seed``."""
    c = crowd(count)
    _seeded(seed)
    _asked(n)
    if n > MOST_GUESSES:
        raise ValueError(f"a crowd is at most {MOST_GUESSES} people")
    return _guesses(c, n, _normals(seed))


def middles(values: Sequence[float]) -> Middles:
    """The median (of an even number, the mean of the middle two), the mean
    and the geometric mean of positive ``values``."""
    if not values:
        raise ValueError("no guesses to take the middle of")
    if min(values) <= 0:
        raise ValueError("a guess is positive")
    ordered = sorted(values)
    half = len(ordered) // 2
    median = ordered[half] if len(ordered) % 2 else (ordered[half - 1] + ordered[half]) / 2
    logs = 0.0
    total = 0.0
    for v in values:
        logs += math.log(v)
        total += v
    return Middles(median=float(median), mean=total / len(values), geometric=math.exp(logs / len(values)))


def error(estimate: float, truth: float) -> float:
    """How far ``estimate`` is off, as a share of ``truth``: positive too high."""
    if truth <= 0:
        raise ValueError("the truth is a positive count")
    return (estimate - truth) / truth


def beaten(values: Sequence[float], estimate: float, truth: float) -> int:
    """How many of ``values`` lie further from ``truth`` than ``estimate``."""
    off = abs(estimate - truth)
    return sum(1 for v in values if abs(v - truth) > off)


def scatter(count: int, n: int) -> float:
    """How far the median of ``n`` guesses scatters in the logarithm about the
    crowd's middle ``μ``, for many guesses: ``σ·√(π/(2n))``."""
    _asked(n)
    return crowd(count).sigma * math.sqrt(math.pi / (2 * n))


def band(count: int, n: int) -> tuple[float, float]:
    """Where the median of ``n`` guesses lands about two times in three, as
    errors: ``e^(b ∓ s) − 1``, the lean ``b`` and the scatter ``s``."""
    lean, s = crowd(count).lean, scatter(count, n)
    return math.exp(lean - s) - 1, math.exp(lean + s) - 1


def normal_cdf(x: float) -> float:
    """``Φ(x)`` by Marsaglia's series (*J. Stat. Softw.* 11, 2004), summed
    until a term no longer changes the sum."""
    if x <= -_PHI_REACH:
        return 0.0
    if x >= _PHI_REACH:
        return 1.0
    q = x * x
    term = total = x
    previous = 0.0
    i = 1.0
    while total != previous:
        previous = total
        i += 2
        term *= q / i
        total = previous + term
    return 0.5 + total * math.exp(-0.5 * q - _LN_ROOT_TWO_PI)


def within(count: int, n: int, share: float) -> float:
    """The chance that the median of ``n`` guesses lands within ``share`` of
    the count, for many guesses: ``Φ((ln(1 + share) − b)/s) − Φ((ln(1 − share) − b)/s)``."""
    if not 0 < share < 1:
        raise ValueError("the share lies between 0 and 1")
    lean, s = crowd(count).lean, scatter(count, n)
    return normal_cdf((math.log(1 + share) - lean) / s) - normal_cdf((math.log(1 - share) - lean) / s)


def crowds(count: int, size: int, number: int, seed: int) -> tuple[float, ...]:
    """The medians of ``number`` crowds of ``size`` people each, one stretch
    of the stream from ``seed`` after the other: the first is the crowd of
    :func:`guesses`."""
    c = crowd(count)
    _seeded(seed)
    _asked(size)
    if number < 1 or size * number > MOST_DRAWN:
        raise ValueError(f"at least one crowd, and at most {MOST_DRAWN} guesses in all")
    normals = _normals(seed)
    return tuple(middles(_guesses(c, size, normals)).median for _ in range(number))
