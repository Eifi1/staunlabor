"""Bread from the air (the page ``ammonia``): how much ammonia nitrogen and
hydrogen make over hot iron, how much they could make at most, and why the best
temperature lies between "too slow" and "too little".

``N₂ + 3 H₂ ⇌ 2 NH₃`` runs both ways. Fed with one part of nitrogen to three of
hydrogen, the gas ends where as much ammonia falls apart as is made.

**How much at most** (:func:`equilibrium_share`). The equilibrium constant is
Gillespie and Beattie's equation of 1930 (*Phys. Rev.* 36, 743), read as B. Månsson
and B. Andresen print it ("Optimal Temperature Profile for an Ammonia Reactor",
*Ind. Eng. Chem. Process Des. Dev.* 25 (1986) 59, their eqs 8 and 9): for
``½ N₂ + 3/2 H₂ ⇌ NH₃``, with pressures in atm, a part that hangs on the temperature
alone and a part, growing with the pressure, for gases that are not ideal, whose
constants are Beattie and Bridgeman's. They print these ``A`` in J·m³/mol²; the
numbers in eq 8 want them in atm·L²/mol² (derived: only so does the equation give the
measured shares). The paper's title has it "applied to the existing data on the Haber
equilibrium"; those of Larson and Dodge (1923) and Larson (1924), 10 to 1000 atm and 350
to 500 °C, stand here as :data:`MEASURED`, from S. Glasstone's *Physical Chemistry*, table
135, and T. P. Hilditch's *Catalytic Processes in Applied Chemistry* (1929).

**How fast** (:func:`passage`). Over an iron catalyst Temkin and Pyzhev's equation
of 1939, with the first of the three sets of constants Månsson and Andresen print from
Nielsen: ammonia is made as ``p_N·(p_H³/p_Z²)^α`` and falls apart as
``(p_Z²/p_H³)^(1−α)``, ``α = 0.75``. Nielsen's constants belong to activities; here they
are used with partial pressures and the equilibrium constant at that pressure
(assumed; it moves the shares by about a point at 300 atm). The three sets differ, and
the first comes nearest to what a book of 1928 gives for a plant's catalyst (F. A.
Ernst, *Fixation of Atmospheric Nitrogen*, p. 58): 26 % for its 25, 13 % for its 10.

**The time** is the catalyst's: ``τ`` is the volume of iron over the volume of gas a
second, the gas measured at 0 °C and 1 atm, so ``3600/τ`` is the space velocity an
hour. Per mole of gas fed the conversion ``X`` obeys one equation, ``dX/dτ = 2·r/n₀``.
It is not stepped in time, since gas at 700 °C settles more than a million times faster than
at 300 °C: ``τ`` is summed up over the way to equilibrium, ``X = X_eq·(1 − e^(−v²))``, by
Simpson's rule in ``v``, and read backwards.

**Round and round** (:func:`rounds`). What has not reacted goes round again; if each
pass turns the share ``X`` of it, ``(1 − X)^n`` is left after ``n`` rounds.

**What it leaves out.** The heat the reaction sets free (the gas is kept at one
temperature; plants cool between beds of catalyst); argon and methane in the gas; the
ammonia that stays in it when it goes round; how gas gets into the grains of iron; the
catalyst's ageing; the reaction without a catalyst, of which the sources say only that
it is too slow to notice. The rate equation was tested at 100 to 1000 atm and 550 to
1100 K; below 100 atm the page carries it further than that.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass
from types import MappingProxyType

#: Gillespie and Beattie's equation at vanishing pressure: log₁₀ K = a·log₁₀ T + b·T + c·T² + d/T + e.
LOG_K = (-2.691122, -5.519265e-5, 1.848863e-7, 2001.6, 2.6899)
#: Its part for gases that are not ideal, times the pressure: a/T + b/T⁴ + (c·s + d·s²)/T².
LOG_REAL = (0.1191849, 25_122_730.0, 38.76816, 64.49429)
#: Beattie and Bridgeman's A, atm·L²/mol²: hydrogen, nitrogen, ammonia (20.01, 136.23 and 242.47 mJ·m³/mol²).
A_H = 20.01 / 101.325
A_N = 136.23 / 101.325
A_Z = 242.47 / 101.325

#: Nielsen's first set: K_b0 (mol·atm/(m³·s)), E_b (J/mol), K_c0 (atm^½), E_c (J/mol); and α.
KB0 = 5.89e12
EB = 72_189.0
KC0 = 3.07e-2
EC = -81_028.0
ALPHA = 0.75

#: The gas constant, J/(mol·K), and naught Celsius in kelvin.
GAS = 8.314462618
ICE_K = 273.15
#: Moles in a cubic metre of gas at 0 °C and 1 atm.
FED_MOL_M3 = 101_325 / (GAS * ICE_K)

#: What a plant is asked for: this share of the gas turned in the end (Clark: "about 98 %").
WANTED = 0.98

LEAST_C, MOST_C = 300.0, 700.0
LEAST_ATM, MOST_ATM = 1.0, 1000.0
LEAST_S, MOST_S = 0.01, 100.0

#: The way to equilibrium: v from naught to _FAR in _PARTS parts; e^(−_FAR²) of it is left at the end.
_FAR = 3.75
_PARTS = 60

#: Measured by Larson and Dodge (1923) and Larson (1924): per temperature, °C, the pressure in atm
#: and the ammonia at equilibrium, per cent.
MEASURED: Mapping[int, tuple[tuple[float, float], ...]] = MappingProxyType(
    {
        350: ((10, 7.35), (30, 17.80), (50, 25.11)),
        400: ((10, 3.85), (30, 10.09), (50, 15.11), (100, 24.91)),
        450: ((10, 2.04), (30, 5.80), (50, 9.17), (100, 16.36), (300, 35.5), (600, 53.6), (1000, 69.4)),
        500: ((10, 1.20), (30, 3.48), (50, 5.58), (100, 10.40), (300, 26.2), (600, 42.1)),
    }
)


@dataclass(frozen=True)
class Plant:
    #: The catalyst's temperature, °C.
    celsius: float = 350.0
    #: The gas's pressure, atm.
    atm: float = 200.0
    #: τ: how long the gas is over the iron, counted as catalyst volume over gas flow, s.
    contact_s: float = 0.2

    def __post_init__(self) -> None:
        _warm(self.celsius)
        _pressed(self.atm)
        if not (math.isfinite(self.contact_s) and LEAST_S <= self.contact_s <= MOST_S):
            raise ValueError(f"the contact time is {LEAST_S:g} to {MOST_S:g} s")


def _warm(celsius: float) -> None:
    if not (math.isfinite(celsius) and LEAST_C <= celsius <= MOST_C):
        raise ValueError(f"the iron is {LEAST_C:g} to {MOST_C:g} °C hot")


def _pressed(atm: float) -> None:
    if not (math.isfinite(atm) and LEAST_ATM <= atm <= MOST_ATM):
        raise ValueError(f"the pressure is {LEAST_ATM:g} to {MOST_ATM:g} atm")


# ── how much at most ─────────────────────────────────────────────────────────


def _constant(t: float, atm: float, share: float) -> float:
    """``K`` of ``½ N₂ + 3/2 H₂ ⇌ NH₃``, 1/atm, at ``t`` kelvin in a gas with ``share`` of
    ammonia and the rest nitrogen and hydrogen one to three."""
    a, b, c, d, e = LOG_K
    ideal = a * math.log10(t) + b * t + c * t * t + d / t + e
    s = (1 - share) * (0.75 * math.sqrt(A_H) + 0.25 * math.sqrt(A_N)) + share * math.sqrt(A_Z)
    f, g, h, j = LOG_REAL
    return 10 ** (ideal + atm * (f / t + g / t**4 + (h * s + j * s * s) / (t * t)))


def equilibrium_share(celsius: float, atm: float) -> float:
    """The share of ammonia among the molecules at equilibrium, from one part of
    nitrogen and three of hydrogen: ``z/((1 − z)²·√(27/256)) = K·P``, by halving."""
    _warm(celsius)
    _pressed(atm)
    t = celsius + ICE_K
    mix = math.sqrt(27 / 256)
    low, high = 0.0, 1.0
    for _ in range(60):
        z = (low + high) / 2
        if z < (1 - z) ** 2 * mix * _constant(t, atm, z) * atm:
            low = z
        else:
            high = z
    return (low + high) / 2


def heat_kj(celsius: float) -> float:
    """The heat set free per mole of ammonia at that temperature and vanishing
    pressure, kJ: the slope of the equation, ``R·d ln K/d(1/T)`` (van 't Hoff; derived)."""
    _warm(celsius)
    t = celsius + ICE_K
    a, b, c, d, _ = LOG_K
    ln10 = math.log(10)
    return GAS * (ln10 * (d - b * t * t - 2 * c * t**3) - a * t) / 1000


# ── how fast ─────────────────────────────────────────────────────────────────


def _speeds(t: float, atm: float, conversion: float) -> tuple[float, float]:
    """How fast ammonia is made and falls apart, as conversion a second of contact:
    Temkin and Pyzhev's two terms."""
    share = conversion / (2 - conversion)
    nitrogen, hydrogen, ammonia = 0.25 * (1 - share) * atm, 0.75 * (1 - share) * atm, share * atm
    k = KB0 * math.exp(-EB / (GAS * t)) / (KC0 * math.exp(-EC / (GAS * t))) ** (2 * ALPHA)
    ratio = ammonia * ammonia / hydrogen**3
    apart = 2 * k / FED_MOL_M3 * ratio ** (1 - ALPHA)
    return apart * _constant(t, atm, share) ** 2 * nitrogen / ratio, apart


@dataclass(frozen=True)
class Passage:
    """The way of the gas to its equilibrium at one temperature and pressure."""

    celsius: float
    atm: float
    #: The conversion at equilibrium.
    most: float
    #: The contact time after each part of the way, s; the first is naught.
    times: tuple[float, ...]


def _way(most: float, v: float) -> float:
    return -most * math.expm1(-v * v)


def _pace(t: float, atm: float, most: float, v: float) -> float:
    """``dτ/dv`` at ``v``: naught at the start, where the pure gas reacts without bound."""
    if v == 0:
        return 0.0
    made, apart = _speeds(t, atm, _way(most, v))
    return 2 * v * most * math.exp(-v * v) / (made - apart)


def passage(celsius: float, atm: float) -> Passage:
    """The contact times on the way to equilibrium, summed up by Simpson's rule."""
    share = equilibrium_share(celsius, atm)
    most = 2 * share / (1 + share)
    t, h = celsius + ICE_K, _FAR / _PARTS
    times = [0.0]
    before = 0.0
    for k in range(_PARTS):
        after = _pace(t, atm, most, (k + 1) * h)
        times.append(times[-1] + h / 6 * (before + 4 * _pace(t, atm, most, (k + 0.5) * h) + after))
        before = after
    return Passage(celsius, atm, most, tuple(times))


def conversion_after(p: Passage, contact_s: float) -> float:
    """The share of nitrogen and hydrogen turned into ammonia after ``contact_s``."""
    if not (math.isfinite(contact_s) and 0 <= contact_s <= MOST_S):
        raise ValueError(f"the gas is over the iron for naught to {MOST_S:g} s")
    if contact_s >= p.times[-1]:
        return _way(p.most, _FAR)
    k = next(i for i in range(_PARTS) if contact_s < p.times[i + 1])
    t, start = p.celsius + ICE_K, k * _FAR / _PARTS
    before = _pace(t, p.atm, p.most, start)
    low, high = 0.0, _FAR / _PARTS
    # The same rule on a piece of the part, halved until it takes the time that is left.
    for _ in range(40):
        h = (low + high) / 2
        middle, after = _pace(t, p.atm, p.most, start + h / 2), _pace(t, p.atm, p.most, start + h)
        if p.times[k] + h / 6 * (before + 4 * middle + after) < contact_s:
            low = h
        else:
            high = h
    return _way(p.most, start + (low + high) / 2)


def share_of(conversion: float) -> float:
    """``z = X/(2 − X)``: ammonia among the molecules, of which there are fewer as it forms."""
    return conversion / (2 - conversion)


def fall_apart(p: Passage, conversion: float) -> float:
    """How much falls apart for every molecule made at that moment: naught at the
    start, one at equilibrium."""
    if not 0 <= conversion <= p.most:
        raise ValueError("the gas goes to its equilibrium, not past it")
    if conversion == 0:
        return 0.0
    made, apart = _speeds(p.celsius + ICE_K, p.atm, conversion)
    return min(1.0, apart / made)


# ── the best temperature and the rounds ──────────────────────────────────────


def share_after(celsius: float, atm: float, contact_s: float) -> float:
    """The share of ammonia in the gas that leaves the iron after ``contact_s``."""
    return share_of(conversion_after(passage(celsius, atm), contact_s))


def best_celsius(atm: float, contact_s: float) -> float:
    """The temperature, to a whole degree, that leaves the most ammonia after
    ``contact_s``: colder it is made too slowly, hotter too much falls apart."""
    low, high = int(LEAST_C), int(MOST_C)
    # One hump: walk uphill by halving on the difference of neighbouring degrees.
    while low < high:
        middle = (low + high) // 2
        if share_after(float(middle), atm, contact_s) < share_after(float(middle + 1), atm, contact_s):
            low = middle + 1
        else:
            high = middle
    return float(low)


def rounds(conversion: float) -> int:
    """The fewest rounds after which :data:`WANTED` of the gas is turned, if every
    pass turns the share ``conversion`` of what is left."""
    if not 0 < conversion < 1:
        raise ValueError("a pass turns some of the gas, not all")
    return math.ceil(math.log1p(-WANTED) / math.log1p(-conversion))


@dataclass(frozen=True)
class AmmoniaFigures:
    #: Ammonia among the molecules that leave the iron, and at most, at equilibrium.
    share: float
    most_share: float
    #: The nitrogen and hydrogen turned in the pass.
    conversion: float
    #: How much falls apart for every molecule made as the gas leaves the iron.
    apart: float
    #: The rounds until 98 % is turned.
    rounds: int
    #: The best temperature at this pressure and contact time, °C, and its share.
    best_c: float
    best_share: float


def figures(p: Plant) -> AmmoniaFigures:
    """The page's numbers for the plant ``p``."""
    way = passage(p.celsius, p.atm)
    conversion = conversion_after(way, p.contact_s)
    best = best_celsius(p.atm, p.contact_s)
    return AmmoniaFigures(
        share=share_of(conversion),
        most_share=equilibrium_share(p.celsius, p.atm),
        conversion=conversion,
        apart=fall_apart(way, conversion),
        rounds=rounds(conversion),
        best_c=best,
        best_share=share_after(best, p.atm, p.contact_s),
    )
