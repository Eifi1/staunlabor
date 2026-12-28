"""The egg without a shell: where an eggshell goes in vinegar, how much vinegar it takes, and how long (the page ``vinegaregg``).

A raw egg lies in vinegar. Bubbles rise from its shell, and after a day or some the shell is gone; the thin skin beneath it holds the egg.

**What becomes of the shell.** A shell is about 95 % calcium carbonate, and acetic acid takes it apart: ``CaCO3 + 2 CH3COOH -> Ca(CH3COO)2 +
H2O + CO2`` (Wikipedia, "Eggshell" and "Calcium acetate"; Strelec and others 2023, equation 4). So for every carbonate two molecules of acid are
used up, one of carbon dioxide leaves, and one calcium stays dissolved. The gas is reckoned as an ideal one at 20 °C and one atmosphere.

**The least vinegar** (:func:`figures`, ``need_ml``) follows from the amounts alone, whatever the pace.

**The pace.** The shell loses carbonate in proportion to the acid's concentration. In a glass of volume V that gives ``n = n0 exp(-K t / V)`` for
the acid, until the shell is gone; if the acid does not suffice, a share of the shell stays for good. ``K`` is one number, fitted to one school
experiment: whole white eggs in 200 mL of white vinegar lost their shells after 70.5 hours on average (Au-Yeung and others, University of British
Columbia). Their report gives neither the vinegar's strength nor the shell's mass: 5 g in 100 mL and 6 g are assumed here. So the pace is no
finding of the model; the amounts are.

**Where it fails.** The same students diluted their vinegar: 83.75 hours at three quarters, 132.75 at one half, never in their time at a quarter.
The model takes far longer at three quarters and never finishes at one half: with 5 % vinegar the acid would not suffice for 6 g of shell, so their
vinegar was stronger or their shells were lighter than assumed.

**Left out.** The last of a weak acid hardly works: with 1.2 times the acid needed, some 4 % of the carbonate of stirred shells was left after four
hours (Strelec and others, figure 3), so ``need_ml`` is the least. The gas that stays dissolved in the vinegar; bubbles that shield the shell; the
shell's uneven thickness; warmth; and the water that then moves through the skin and makes the egg swell (the page ``osmosis``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Molar masses, g/mol (Wikipedia: "Calcium carbonate", "Acetic acid", "Calcium acetate", "Carbon dioxide"; calcium's standard atomic weight).
CHALK_G_MOL = 100.0869
ACID_G_MOL = 60.052
SALT_G_MOL = 158.166
CALCIUM_G_MOL = 40.078
GAS_G_MOL = 44.009
#: The share of a shell that is calcium carbonate.
CHALK_SHARE = 0.95
#: Litres of gas a mole at 20 °C and 101 325 Pa: R·T/p.
GAS_L_MOL = 8.314462618 * 293.15 / 101.325

#: The school experiment the pace is fitted to: hours, mL, and what is assumed of it, g of acid in 100 mL and g of shell.
FIT_H = 70.5
FIT_ML = 200.0
FIT_STRENGTH = 5.0
FIT_SHELL_G = 6.0

#: Fresh vinegar, if the reader wants it, comes after so many hours.
CHANGE_H = 24.0
CHANGES = ("none", "day")

#: What the page's controls allow: mL, g of acid in 100 mL, g of shell, hours.
VINEGAR = (100.0, 400.0)
STRENGTH = (1.0, 10.0)
SHELL = (4.0, 9.0)
HOURS = (0.0, 120.0)


@dataclass(frozen=True)
class Setup:
    """The vinegar over the egg, mL, its acid, g in 100 mL, the shell, g, whether the vinegar is changed, and the hours gone by."""

    vinegar_ml: float = 200.0
    strength: float = 5.0
    shell_g: float = 6.0
    change: str = "none"
    hours: float = 0.0

    def __post_init__(self) -> None:
        if self.change not in CHANGES:
            raise ValueError(f"the change is one of {', '.join(CHANGES)}")
        for name, value, (least, most) in (
            ("the vinegar, mL,", self.vinegar_ml, VINEGAR),
            ("the acid, g in 100 mL,", self.strength, STRENGTH),
            ("the shell, g,", self.shell_g, SHELL),
            ("the time, hours,", self.hours, HOURS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    """The glass after some hours: the carbonate left on the shell, g and as a share; the gas gone, L, the calcium acetate and the calcium
    dissolved so far, g (with what went out with the first vinegar); the acid the vinegar in the glass still has, g in 100 mL."""

    chalk_g: float
    left: float
    gas_l: float
    salt_g: float
    calcium_g: float
    strength: float


@dataclass(frozen=True)
class EggshellFigures:
    now: Moment
    #: The least vinegar of this strength the shell uses up, mL.
    need_ml: float
    #: The most carbonate the vinegar in one glass can take, g.
    takes_g: float
    #: The hours until the shell is gone, or None if it never is; the share of the carbonate left for good.
    done_h: float | None
    stays: float


def split() -> tuple[float, float, float]:
    """Where a gram of the carbonate goes: the shares of its mass that stay dissolved as calcium, leave as carbon dioxide, and end as the
    oxygen of new water."""
    calcium, gas = CALCIUM_G_MOL / CHALK_G_MOL, GAS_G_MOL / CHALK_G_MOL
    return calcium, gas, 1 - calcium - gas


def _chalk_mol(s: Setup) -> float:
    return CHALK_SHARE * s.shell_g / CHALK_G_MOL


def _acid_mol(vinegar_ml: float, strength: float) -> float:
    return strength * vinegar_ml / 100 / ACID_G_MOL


def _pace() -> float:
    """``K``, litres an hour: how much vinegar the shell strips of its acid, from the school experiment's time."""
    used = 2 * CHALK_SHARE * FIT_SHELL_G / CHALK_G_MOL / _acid_mol(FIT_ML, FIT_STRENGTH)
    return -FIT_ML / 1000 / FIT_H * math.log(1 - used)


def _dissolved_mol(s: Setup, hours: float) -> float:
    """The carbonate one filling of the glass would dissolve in so many hours, if the shell had no end."""
    return _acid_mol(s.vinegar_ml, s.strength) / 2 * -math.expm1(-_pace() * hours / (s.vinegar_ml / 1000))


def _hours_for(s: Setup, chalk_mol: float) -> float | None:
    """The hours one filling needs for so much carbonate; None if its acid does not suffice."""
    used = 2 * chalk_mol / _acid_mol(s.vinegar_ml, s.strength)
    return None if used >= 1 else -s.vinegar_ml / 1000 / _pace() * math.log1p(-used)


def moment(s: Setup, hours: float) -> Moment:
    """The glass after ``hours``."""
    if not (math.isfinite(hours) and hours >= 0):
        raise ValueError("the hours gone by are naught or more")
    chalk = _chalk_mol(s)
    acid = _acid_mol(s.vinegar_ml, s.strength)
    first = min(chalk, _dissolved_mol(s, min(hours, CHANGE_H) if s.change == "day" else hours))
    changed = s.change == "day" and hours >= CHANGE_H and first < chalk
    # The sum is held to the shell, not its second part: so a shell that is gone is gone to the last bit.
    gone = min(chalk, first + _dissolved_mol(s, hours - CHANGE_H)) if changed else first
    return Moment(
        chalk_g=(chalk - gone) * CHALK_G_MOL,
        left=1 - gone / chalk,
        gas_l=gone * GAS_L_MOL,
        salt_g=gone * SALT_G_MOL,
        calcium_g=gone * CALCIUM_G_MOL,
        strength=s.strength * (1 - 2 * (gone - first if changed else first) / acid),
    )


def _done_h(s: Setup) -> float | None:
    chalk = _chalk_mol(s)
    alone = _hours_for(s, chalk)
    if s.change == "none" or (alone is not None and alone <= CHANGE_H):
        return alone
    rest = _hours_for(s, chalk - _dissolved_mol(s, CHANGE_H))
    return None if rest is None else CHANGE_H + rest


def figures(s: Setup) -> EggshellFigures:
    """The page's numbers for the setup."""
    chalk = _chalk_mol(s)
    acid = _acid_mol(s.vinegar_ml, s.strength)
    done = _done_h(s)
    most = acid / 2 + (_dissolved_mol(s, CHANGE_H) if s.change == "day" else 0.0)
    return EggshellFigures(
        now=moment(s, s.hours),
        need_ml=s.vinegar_ml * 2 * chalk / acid,
        takes_g=acid / 2 * CHALK_G_MOL,
        done_h=done,
        stays=0.0 if done is not None else 1 - most / chalk,
    )
