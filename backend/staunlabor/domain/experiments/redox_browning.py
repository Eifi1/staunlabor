"""Lemon on the apple (the page ``browning``): grated apple turns brown, and lemon juice holds it off.

**Bare apple** (:func:`shade_of`). Cut open, an apple's chlorogenic acid meets an enzyme, polyphenol oxidase, and
the air's oxygen; the enzyme makes quinones of it, and these join into brown matter. Uno, Uno, Maeda and Kada (*J.
Cookery Sci. Japan* 33 (2000) 7) grated six kinds of apple at 20 °C and followed the colour for an hour. The change
of colour fits ``ΔE = B·(1 − e^(−k·t))``; ``k`` and ``B`` are theirs (Table 2), as are the pH and the titratable
acid (Table 1); the chlorogenic acid is read off their bars (Fig. 5).

**Vitamin C** (``hold_min``). It turns each quinone back before it can brown, and is used up in doing so: as long as
some is left there is a pause, and "the length of the lag phase corresponds to the amount" (Jiang and Penner, *Foods*
10 (2021) 2486; the same break in apple pulp: Lozano and others 1994). The model's step, derived and not measured
on apple, takes two things for granted: one vitamin for one quinone, and quinones made at the rate the bare apple
browns, ``k·P``. The second is doubtful: Uno et al. saw no clear influence of the chlorogenic acid on the rate, and
Murata's purified enzyme did little at 0.17 mmol/l of it, where the pulp counts here with about 1. Turned back at
once, the chlorogenic acid does not grow less, so the vitamin is used at a steady rate: ``t_h = A/(s·k·P)``.

**Acid** (:func:`activity`, :func:`ph_of`). The apple's enzyme works best near pH 4 and hardly at pH 2 (Murata,
Kurokami and Homma, *Biosci. Biotech. Biochem.* 56 (1992) 1705, Fig. 7, points read off, straight lines between).
The mixture's pH comes from the balance of charges: the apple's malic acid with as much potassium as its measured
pH asks for, the juice's citric acid and potassium, the vitamin as the weak acid it is. ``s`` is the enzyme's
activity at the mixture's pH over that at the apple's own.

**What it leaves out.** Nobody measured these apples with lemon: the pause and the brake are a prediction from the
parts. The juice also thins the pulp and citric acid may take copper from the enzyme, both slowing it further; below
pH 4 the enzyme does not last a night (Murata, Fig. 7), so real browning may never resume in full. Oxygen is
taken as plentiful; the vitamin that the air takes by itself is not counted. The apple's own vitamin C is in the
measured ``k``. A hundred grams of apple count as a hundred millilitres of juice. The points of the pH curve at 2 and
3 are far apart, and the line between them is the least certain part.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import pairwise


@dataclass(frozen=True)
class Apple:
    """One kind of apple as Uno et al. measured it, grated, at 20 °C."""

    #: k: the browning rate constant, 1/min; B: the change of colour it ends at.
    rate_min: float
    extent: float
    ph: float
    #: Titratable acid, counted as malic acid, and chlorogenic acid, in 100 g.
    acid_g: float
    phenol_mg: float


APPLES: dict[str, Apple] = {
    "fuji": Apple(0.258, 33.4, 4.13, 0.19, 33.7),
    "mutsu": Apple(0.156, 31.6, 3.63, 0.24, 40.6),
    "orin": Apple(0.133, 31.3, 4.11, 0.12, 34.2),
    "tsugaru": Apple(0.052, 21.1, 4.07, 0.18, 29.0),
    "jonagold": Apple(0.027, 21.5, 3.63, 0.28, 52.4),
    "kogyoku": Apple(0.023, 34.0, 3.22, 0.44, 49.5),
}

#: The enzyme's activity over the pH, its best taken as one; naught outside.
ACTIVITY = (
    (2.0, 0.0),
    (3.0, 0.60),
    (3.4, 0.86),
    (3.7, 0.96),
    (3.9, 1.0),
    (4.2, 0.89),
    (4.5, 0.77),
    (4.9, 0.59),
    (6.0, 0.0),
)

#: Molar masses, g/mol.
CHLOROGENIC_G = 354.31
ASCORBIC_G = 176.12
CITRIC_G = 192.12
MALIC_G = 134.09
POTASSIUM_G = 39.098

#: The acids' steps, pKa.
MALIC_PKA = (3.40, 5.20)
CITRIC_PKA = (3.13, 4.76, 6.39)
ASCORBIC_PKA = (4.10,)

#: Fresh lemon juice: a US cup of 236.588 ml weighs 244 g; in 100 g of it vitamin C and potassium, mg (USDA); citric
#: acid, 1.44 g in a US fluid ounce of 29.5735 ml (Penniston et al. 2008), in g/ml.
JUICE_G_ML = 244.0 / 236.588
JUICE_ASCORBIC_MG = 38.7
JUICE_POTASSIUM_MG = 103.0
JUICE_CITRIC_G_ML = 1.44 / 29.5735

#: The apple in the bowl, g, and as many millilitres of juice in it.
PULP_G = 100.0
#: Halvings that find the pH between naught and seven.
HALVINGS = 50

#: The engine's bounds: juice, ml; vitamin C as a powder, mg; the clock, min.
JUICE_ML = (0.0, 100.0)
POWDER_MG = (0.0, 200.0)
MINUTES = (0.0, 120.0)


@dataclass(frozen=True)
class Setup:
    """100 g of grated apple as the page starts it: Jonagold, four teaspoons of lemon juice, just mixed."""

    apple: str = "jonagold"
    juice_ml: float = 20.0
    powder_mg: float = 0.0
    minutes: float = 0.0

    def __post_init__(self) -> None:
        if self.apple not in APPLES:
            raise ValueError("no such apple was measured")
        _within(self.juice_ml, JUICE_ML, "the lemon juice is naught to 100 ml")
        _within(self.powder_mg, POWDER_MG, "the powder is naught to 200 mg of vitamin C")
        _within(self.minutes, MINUTES, "the clock runs for two hours")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(message)


def _charge(steps: Sequence[float], hydrogen: float) -> float:
    """How many protons a molecule of an acid with these steps has given away, on average."""
    weight = total = 1.0
    given = 0.0
    for i, pka in enumerate(steps):
        weight *= 10.0**-pka / hydrogen
        total += weight
        given += (i + 1) * weight
    return given / total


def ph_of(acids: Sequence[tuple[float, Sequence[float]]], potassium: float) -> float:
    """The pH at which the charges balance, ``[K⁺] + [H⁺] = Σ c·z``, by halving: each acid with its amount, mol/l,
    and its steps. Water's own ions do not count in anything this sour."""
    low, high = 0.0, 7.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        hydrogen = 10.0**-middle
        negative = sum(amount * _charge(steps, hydrogen) for amount, steps in acids)
        if potassium + hydrogen > negative:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def activity(ph: float) -> float:
    """The enzyme's activity at a pH, its best taken as one: straight lines between the measured points."""
    for (left, low), (right, high) in pairwise(ACTIVITY):
        if left <= ph <= right:
            return low + (high - low) * (ph - left) / (right - left)
    return 0.0


def shade_of(apple: str, speed: float, hold_min: float, minutes: float) -> float:
    """``ΔE = B·(1 − e^(−s·k·(t − t_h)))``: the change of colour after ``minutes``, the enzyme at ``speed`` times its
    pace in the bare apple and the vitamin gone after ``hold_min``; naught until then."""
    kind = APPLES[apple]
    return kind.extent * (1 - math.exp(-speed * kind.rate_min * max(0.0, minutes - hold_min)))


@dataclass(frozen=True)
class BrowningFigures:
    #: The pH of the bare apple, of the juice alone and of the mixture; the enzyme's pace in it, against the bare apple's.
    ph_apple: float
    ph_juice: float
    ph: float
    speed: float
    #: In the bowl, mmol: chlorogenic acid, and vitamin C from the juice and the powder.
    phenol_mmol: float
    vitamin_mmol: float
    #: How long the vitamin holds the brown off; when the apple is half as brown as it gets, and when a bare one is, min.
    hold_min: float
    half_min: float
    half_bare_min: float
    #: Now: the change of colour here and in a bare apple, and the share of the vitamin left.
    shade: float
    shade_bare: float
    vitamin_left: float


def _mixture_ph(setup: Setup, vitamin_mmol: float) -> float:
    kind = APPLES[setup.apple]
    litres = (PULP_G + setup.juice_ml) / 1000
    hydrogen = 10.0**-kind.ph
    given = _charge(MALIC_PKA, hydrogen)
    # Titrated, each malic acid gives the protons it still has: 2 − z of them.
    malic = 2 * kind.acid_g / MALIC_G / (2 - given)
    potassium = malic * given - hydrogen * PULP_G / 1000
    potassium += setup.juice_ml * JUICE_G_ML * JUICE_POTASSIUM_MG / 100 / 1000 / POTASSIUM_G
    citric = setup.juice_ml * JUICE_CITRIC_G_ML / CITRIC_G
    return ph_of(
        (
            (malic / litres, MALIC_PKA),
            (citric / litres, CITRIC_PKA),
            (vitamin_mmol / 1000 / litres, ASCORBIC_PKA),
        ),
        potassium / litres,
    )


def _juice_ph() -> float:
    vitamin = JUICE_G_ML * JUICE_ASCORBIC_MG / 100 / ASCORBIC_G
    acids = ((1000 * JUICE_CITRIC_G_ML / CITRIC_G, CITRIC_PKA), (vitamin, ASCORBIC_PKA))
    return ph_of(acids, JUICE_G_ML * JUICE_POTASSIUM_MG / 100 / POTASSIUM_G)


def figures(setup: Setup) -> BrowningFigures:
    """The page's numbers for a bowl at the clock's moment."""
    kind = APPLES[setup.apple]
    phenol = kind.phenol_mg / CHLOROGENIC_G
    vitamin = (setup.juice_ml * JUICE_G_ML * JUICE_ASCORBIC_MG / 100 + setup.powder_mg) / ASCORBIC_G
    ph = _mixture_ph(setup, vitamin)
    speed = activity(ph) / activity(kind.ph)
    hold = vitamin / (speed * kind.rate_min * phenol)
    return BrowningFigures(
        ph_apple=kind.ph,
        ph_juice=_juice_ph(),
        ph=ph,
        speed=speed,
        phenol_mmol=phenol,
        vitamin_mmol=vitamin,
        hold_min=hold,
        half_min=hold + math.log(2) / (speed * kind.rate_min),
        half_bare_min=math.log(2) / kind.rate_min,
        shade=shade_of(setup.apple, speed, hold, setup.minutes),
        shade_bare=shade_of(setup.apple, 1.0, 0.0, setup.minutes),
        vitamin_left=max(0.0, 1 - setup.minutes / hold) if hold > 0 else 0.0,
    )
