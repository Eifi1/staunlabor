"""A reactor nobody built (the page ``oklo``): uranium ore, water between its grains and the right time.

About two billion years ago a chain reaction ran by itself in the uranium ore of Oklo, Gabon. The page asks why it
could then and cannot today, and why it did not blow up but ticked.

**The share of uranium-235** (:func:`share`). Both kinds of uranium decay, 235 the faster, so there was more of it in the
past. The decay constants and today's ratio are those of the page ``zircon`` (:mod:`uranium_lead`).

**The ore as an endless mixture** of uranium, hydrogen and foreign matter, as S. K. Lamoreaux and J. R. Torgerson take it
("Neutron moderation in the Oklo natural reactor and the time variation of alpha", Phys. Rev. D 69, 121701 (2004),
arXiv:nucl-th/0309048v3, equation 1). With ``f`` hydrogen atoms to one uranium atom, the share ``x`` of uranium-235 and
the foreign matter's appetite ``β`` in barns for each uranium atom::

    p = exp(−0.7031·f^−0.58)
    k = 2.47·p·580·x/(690·x + 2.7·(1 − x) + 0.33·f + β)

``p`` is the share of neutrons that slow down without being caught by uranium-238 on the way, the fraction the share of
those slowed that split a uranium-235. ``k`` is how many neutrons follow on one: a chain runs from 1 on.

**Best and least water** (:func:`best_water`, :func:`least_water`). Without hydrogen no neutron slows down, with much of it
the water catches them; ``k`` has one peak, where its derivative is naught, and the chain needs at least the water of the
rising side's ``k = 1``. Both by halving. :func:`latest_myr` is the time after which not even the best water does.

**The ticking.** Half an hour on and two and a half hours off are **measured**, from xenon in one of the reactors (A. P.
Meshik, C. M. Hohenberg, O. V. Pravdivtseva, Phys. Rev. Lett. 93, 182302 (2004)); the model does not reckon them. How the
water goes and comes in between (:func:`water_at`) is **drawn**: above the least amount in the half hour, below it in
the pause.

**What it leaves out.** The seam's edges, through which neutrons get lost (so a real seam needs more than ``k = 1`` here);
the oxygen; the extra neutrons of fast splits; heat, which changes every cross section; plutonium and the fragments
that build up. The authors call the figures of their formula "guidelines"; where they state ``k = 1`` themselves, the
formula as printed gives 1.04 to 1.06.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.uranium_lead import RATE_235, RATE_238, TODAY

__all__ = [
    "AGES_MYR",
    "CAUGHT_235_B",
    "CAUGHT_238_B",
    "CAUGHT_H_B",
    "ESCAPE_FACTOR",
    "ESCAPE_POWER",
    "NEW_NEUTRONS",
    "OFF_MIN",
    "ON_MIN",
    "OXYGEN_MYR",
    "POISON_B",
    "SPLIT_235_B",
    "WATER",
    "OkloFigures",
    "Seam",
    "best_water",
    "figures",
    "follow",
    "latest_myr",
    "least_water",
    "share",
    "water_at",
]

#: Neutrons a split sets free, and the cross sections for slow neutrons in barns: uranium-235's for splitting and for
#: swallowing altogether, uranium-238's and hydrogen's (Lamoreaux and Torgerson, equation 1).
NEW_NEUTRONS = 2.47
SPLIT_235_B = 580.0
CAUGHT_235_B = 690.0
CAUGHT_238_B = 2.7
CAUGHT_H_B = 0.33
#: The escape from uranium-238 while slowing down, ``exp(−a·f^−b)`` (the same).
ESCAPE_FACTOR = 0.7031
ESCAPE_POWER = 0.58

#: The reactor's measured pulse and pause, minutes (Meshik and others 2004).
ON_MIN = 30.0
OFF_MIN = 150.0
#: Before about then the air had hardly any oxygen, without which water does not gather uranium into rich ore, 10⁶ years
#: (E. D. Davis, C. R. Gould, E. I. Sharapov, Int. J. Mod. Phys. E 23, 1430007 (2014), arXiv:1404.4948).
OXYGEN_MYR = 2200.0

#: The sliders' ends: how long ago, 10⁶ years; water molecules to one uranium atom; the foreign matter, barns.
AGES_MYR = (0.0, 3000.0)
WATER = (0.0, 10.0)
POISON_B = (0.0, 20.0)
#: As far as the best water is looked for, hydrogen atoms to one uranium atom.
_MOST_H = 1000.0
_HALVINGS = 100


@dataclass(frozen=True)
class Seam:
    """The seam looked at. Water and foreign matter start at Lamoreaux and Torgerson's rough estimate for Oklo, "fH is
    about 3, with β = 2" (below their equation 2): three hydrogen atoms are 1.5 water molecules. Both are uncertain."""

    #: How long ago, 10⁶ years.
    age_myr: float = 2000.0
    #: Water molecules to one uranium atom while the pores are full.
    water: float = 1.5
    #: What the foreign matter swallows, barns for each uranium atom.
    poison_b: float = 2.0

    def __post_init__(self) -> None:
        if not AGES_MYR[0] <= self.age_myr <= AGES_MYR[1]:
            raise ValueError(f"the seam is looked at {AGES_MYR[0]:g} to {AGES_MYR[1]:g} million years ago")
        if not WATER[0] <= self.water <= WATER[1]:
            raise ValueError(f"{WATER[0]:g} to {WATER[1]:g} water molecules come to one uranium atom")
        if not POISON_B[0] <= self.poison_b <= POISON_B[1]:
            raise ValueError(f"the foreign matter swallows {POISON_B[0]:g} to {POISON_B[1]:g} barns")


@dataclass(frozen=True)
class OkloFigures:
    #: Uranium-235's share of all uranium then.
    share: float
    #: Whether the full pores' water lets a chain run (``ticks``), is too little (``dry``) or too much (``drowned``), or no
    #: water would do (``never``).
    stage: str
    #: The most neutrons that can follow on one, and the water for it.
    best_k: float
    best_water: float
    #: The least water for a chain; None where none is enough.
    least_water: float | None
    #: Until when the best water would have done, 10⁶ years ago.
    latest_myr: float
    #: At this minute: the water, whether the chain runs, and how many neutrons follow on one.
    water_now: float
    runs: bool
    k: float
    #: Where a neutron ends, shares of one: caught by uranium-238 (while slowing down or after), by the water's hydrogen, by
    #: foreign matter, by uranium-235 without a split, and splitting a uranium-235.
    in_238: float
    in_water: float
    in_poison: float
    in_235: float
    splits: float


def share(age_myr: float) -> float:
    """``x``: uranium-235's share of all uranium, by the two decays run backwards."""
    ratio = TODAY * math.exp(-(RATE_235 - RATE_238) * age_myr)
    return 1 / (1 + ratio)


def _escape(water: float) -> float:
    """``p``: the share of neutrons that slow down past uranium-238."""
    return 0.0 if water == 0 else math.exp(-ESCAPE_FACTOR * (2 * water) ** -ESCAPE_POWER)


def _swallowed(x: float, water: float, poison_b: float) -> float:
    """What all the matter swallows of slow neutrons, barns for each uranium atom."""
    return CAUGHT_235_B * x + CAUGHT_238_B * (1 - x) + CAUGHT_H_B * 2 * water + poison_b


def follow(x: float, water: float, poison_b: float) -> float:
    """``k``: how many neutrons follow on one."""
    return NEW_NEUTRONS * _escape(water) * SPLIT_235_B * x / _swallowed(x, water, poison_b)


def best_water(x: float, poison_b: float) -> float:
    """The water at which ``k`` peaks: ``a·b·(A + 0.33·f) = 0.33·f^(1 + b)`` with ``A`` all that swallows but the water."""
    rest = _swallowed(x, 0.0, poison_b)
    low, high = 0.0, _MOST_H
    for _ in range(_HALVINGS):
        f = (low + high) / 2
        if ESCAPE_FACTOR * ESCAPE_POWER * (rest + CAUGHT_H_B * f) > CAUGHT_H_B * f ** (1 + ESCAPE_POWER):
            low = f
        else:
            high = f
    return (low + high) / 4


def least_water(x: float, poison_b: float) -> float | None:
    """The least water at which one neutron follows on one; None where not even the best is enough."""
    low, high = 0.0, best_water(x, poison_b)
    if follow(x, high, poison_b) < 1:
        return None
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if follow(x, middle, poison_b) < 1:
            low = middle
        else:
            high = middle
    return high


def latest_myr(poison_b: float) -> float:
    """How long ago the best water was just enough, 10⁶ years: since then a chain cannot run by itself in this model."""
    low, high = 0.0, 1.0
    for _ in range(_HALVINGS):
        x = (low + high) / 2
        if follow(x, best_water(x, poison_b), poison_b) < 1:
            low = x
        else:
            high = x
    return math.log(TODAY * high / (1 - high)) / (RATE_235 - RATE_238)


def water_at(minute: float, full: float, least: float) -> float:
    """The water ``minute`` minutes into a pulse and its pause, drawn: up from the least to the full pores and back while the
    chain runs, below the least, to none and back, in the pause."""
    at = minute % (ON_MIN + OFF_MIN)
    if at <= ON_MIN:
        return least + (full - least) * math.sin(math.pi * at / ON_MIN)
    return least * (1 - math.sin(math.pi * (at - ON_MIN) / OFF_MIN))


def figures(seam: Seam, minute: float) -> OkloFigures:
    """The page's numbers for a seam at a minute of its ticking."""
    if not (math.isfinite(minute) and minute >= 0):
        raise ValueError("the clock runs forward from naught")
    x, poison = share(seam.age_myr), seam.poison_b
    best, least = best_water(x, poison), least_water(x, poison)
    if least is None:
        stage = "never"
    elif follow(x, seam.water, poison) >= 1:
        stage = "ticks"
    else:
        stage = "dry" if seam.water < best else "drowned"
    ticks = least is not None and stage == "ticks"
    water = water_at(minute, seam.water, least) if ticks and least is not None else seam.water
    slowed, swallowed = _escape(water), _swallowed(x, water, poison)
    return OkloFigures(
        share=x,
        stage=stage,
        best_k=follow(x, best, poison),
        best_water=best,
        least_water=least,
        latest_myr=latest_myr(poison),
        water_now=water,
        runs=ticks and minute % (ON_MIN + OFF_MIN) <= ON_MIN,
        k=follow(x, water, poison),
        in_238=1 - slowed + slowed * CAUGHT_238_B * (1 - x) / swallowed,
        in_water=slowed * CAUGHT_H_B * 2 * water / swallowed,
        in_poison=slowed * poison / swallowed,
        in_235=slowed * (CAUGHT_235_B - SPLIT_235_B) * x / swallowed,
        splits=slowed * SPLIT_235_B * x / swallowed,
    )
