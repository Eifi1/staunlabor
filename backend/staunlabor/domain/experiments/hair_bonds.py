"""Curls that hate water: a curl set with water beside a permed one, how long each lasts in dry and damp air, and what is
left of both once they are wet.

**The hair and its curl.** One turn of straight hair is wound wet round a rod 10 mm across, dries there, lies in the same air
for ``held_s`` and is cut open. The curl left is the share of the rod's curvature it keeps, so the opening ring is ``d₀/S``
across: Wortmann, Stapels and Chandra's ring test ("Modeling the time-dependent water wave stability of human hair", J.
Cosmet. Sci. 61, 31–38, 2010), for untreated Caucasian mixed hair at 20 °C.

**What holds the curl** (:func:`frozen`). Two parts of the hair pull against each other: the filaments, elastic for good, back
to the grown shape, the matrix around them to the shape it dried in. The matrix is a glass that gives way slowly:
``K·exp(−(λ/τ)^0.28)`` times as stiff as the filaments, their equation 8, with ``K`` and ``τ_r = τ/t_A`` measured at six humidities
(their Table I). Between two of them this module draws a straight line, which is ours. Hair that has lain longer creeps more
slowly (physical aging): ``λ = t_A·ln(1 + t/t_A)``, their equation 13, so only ``t/t_A`` counts.

**The curl** (:func:`kept`). Where the two pulls balance, ``S = (k + P)/(k + 1)``, with ``k`` the matrix's stiffness in filaments'
and ``P`` the share of the rod's curvature that the filaments themselves have taken on: they pull, the sulphur
bridges fix the shape they pull to, and a perm resets part of these. With ``P = 0`` this is their equation 8;
the perm's ``P`` is **our addition**. It is 0.63: thioglycollic acid, 0.3 mol/l, left a recovery of 0.37, measured on loops in
water (Wortmann and Kure, J. Soc. Cosmet. Chem. 41, 123–139, 1990, Table II).

**Water.** In water the matrix relaxes very fast, "yields effectively ΔB=0", so ``k = 0``: the water's curl is gone, the perm's is
``P``. Why, says the temperature at which the matrix turns soft (:func:`soft_c`): Fox's equation between 144 °C for dry hair
(Wortmann et al., Biopolymers 81, 371–375, 2006) and 136 K for water, the traditional value, which is disputed.
For soaked hair that gives 2 °C; another paper says below 0 °C (J. Cosmet. Sci. 62 (2), 2011, p. 144).

**How far it is measured.** The authors themselves call their curves for very long times model calculations; the three years
of this page's clock are extrapolated.

**What it leaves out.** Weight, twist and neighbouring hairs; heat; hair that is curly by nature; a humidity that changes while
the curl hangs; what the perm does to the matrix (it is taken as unchanged); air below 15 or above 82 per cent, where nothing
was measured. Which bonds open is not computed: the sources say hydrogen bonds in the matrix, sulphur bridges in the perm.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Table I of 2010: the air's relative humidity, %, the hair's water, % of its weight, the matrix's stiffness in filaments'
#: (``K = ΔB/B∞``) and the decadic logarithm of the reduced relaxation time.
AIR_PCT = (15.0, 33.0, 45.0, 65.0, 74.0, 82.0)
WATER_PCT = (4.0, 7.8, 9.5, 13.0, 15.1, 17.3)
STIFFNESS = (5.9, 6.2, 6.2, 4.7, 3.3, 2.4)
LOG_TAU = (0.53, 0.15, 0.22, 0.031, -0.13, -0.01)
#: The stretched exponential's exponent.
SHAPE = 0.28
#: "Total recovery at a water content of about 25%", which is about the most that hair takes up.
SOAKED_PCT = 25.0
#: The rod, mm.
ROD_MM = 10.0
#: What the filaments keep of the rod's curvature after a perm: 1 − 0.37.
PERM_SHARE = 0.63
#: Where dry hair and where water alone turns from glass to soft, K.
DRY_HAIR_K = 417.15
WATER_K = 136.0
ZERO_C_K = 273.15

#: The sliders' ends: the air, %, the time on the rod and the time since, s.
RH_PCT = (15.0, 82.0)
HELD_S = (600.0, 86_400.0)
TIME_S = (10.0, 1.0e8)


@dataclass(frozen=True)
class Curl:
    """Two hairs, one permed: the air's humidity, %, how long they lay dry on the rod and how long they have hung since, s,
    and whether they are in water now."""

    rh_pct: float = 65.0
    held_s: float = 3600.0
    time_s: float = 10.0
    wet: bool = False

    def __post_init__(self) -> None:
        if not RH_PCT[0] <= self.rh_pct <= RH_PCT[1]:
            raise ValueError("the air has 15 to 82 % humidity")
        if not HELD_S[0] <= self.held_s <= HELD_S[1]:
            raise ValueError("the hair lies on the rod for 10 min to 1 day")
        if not TIME_S[0] <= self.time_s <= TIME_S[1]:
            raise ValueError("the curl hangs for 10 s to 100 million s")


@dataclass(frozen=True)
class CurlFigures:
    """The water in the hair, %, and where its matrix turns soft, °C; the shares of the rod's curvature that the water's curl
    and the perm keep; the rings' diameters, mm (None: straight); and when the water's curl is down to half, s (None: later
    than the clock goes)."""

    water_pct: float
    soft_c: float
    wave: float
    perm: float
    wave_mm: float | None
    perm_mm: float
    half_s: float | None


def _between(values: tuple[float, ...], rh_pct: float) -> float:
    """A column of the table at ``rh_pct``, by straight lines between the measured humidities."""
    i = 1
    while AIR_PCT[i] < rh_pct:
        i += 1
    share = (rh_pct - AIR_PCT[i - 1]) / (AIR_PCT[i] - AIR_PCT[i - 1])
    return values[i - 1] + share * (values[i] - values[i - 1])


def soft_c(water_pct: float) -> float:
    """Where the hair's matrix turns from glass to soft, °C, by Fox's equation."""
    w = water_pct / 100
    return 1 / (w / WATER_K + (1 - w) / DRY_HAIR_K) - ZERO_C_K


def frozen(rh_pct: float, waited: float) -> float:
    """The matrix's stiffness in filaments' after ``waited`` = t/t_A times as long as the hair lay on the rod."""
    reduced = math.log1p(waited) / 10 ** _between(LOG_TAU, rh_pct)
    return _between(STIFFNESS, rh_pct) * math.exp(-(reduced**SHAPE))


def kept(stiffness: float, share: float) -> float:
    """The share of the rod's curvature the hair keeps; ``share`` is what its filaments have taken on."""
    return (stiffness + share) / (stiffness + 1)


def half_s(rh_pct: float, held_s: float) -> float | None:
    """When the water's curl is down to half: the matrix is then as stiff as the filaments. None: after the clock's end."""
    reduced = math.log(_between(STIFFNESS, rh_pct)) ** (1 / SHAPE)
    seconds = held_s * math.expm1(reduced * 10 ** _between(LOG_TAU, rh_pct))
    return seconds if seconds <= TIME_S[1] else None


def figures(curl: Curl) -> CurlFigures:
    """The page's figures of both hairs."""
    water = SOAKED_PCT if curl.wet else _between(WATER_PCT, curl.rh_pct)
    stiffness = 0.0 if curl.wet else frozen(curl.rh_pct, curl.time_s / curl.held_s)
    wave, perm = kept(stiffness, 0.0), kept(stiffness, PERM_SHARE)
    return CurlFigures(
        water_pct=water,
        soft_c=soft_c(water),
        wave=wave,
        perm=perm,
        wave_mm=ROD_MM / wave if wave > 0 else None,
        perm_mm=ROD_MM / perm,
        half_s=half_s(curl.rh_pct, curl.held_s),
    )
