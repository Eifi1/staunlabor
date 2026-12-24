"""Why the elephant has thick legs: a mouse made as heavy as an elephant, the
load on its leg bones as it runs, the fire it burns at rest and its pulse.

The page ``scaling``. A mouse of 0.021 kg (Kleiber's 1947 table 2, group 1,
after Benedict and Lee) is made heavier, up to 10 tonnes, in one of four
builds, and the page reads off what its legs carry and what it burns. No time
loop: every number is a power of the mass ratio ``r = M/m₀``.

**The square and the cube** (:func:`length_factor`, :func:`stress_factor`).
Built like the mouse, every length grows by ``k = r^(1/3)``, every area by
``k²`` and the weight by ``k³`` (Wikipedia, "Square–cube law": "its new surface
area is proportional to the square of the multiplier and its new volume is
proportional to the cube of the multiplier"), so a bone's cross-section carries
``k`` times the mouse's load on every square millimetre. Haldane's giant ("On
Being the Right Size", 1928) is ten times as high, a thousand times as heavy on
bones of a hundred times the section: ten times the load. Galileo saw it first
(*Two New Sciences*, 1638, second day): a giant built like a man "will fall and
be crushed under his own weight".

**Four builds** (:data:`BUILDS`, :func:`bone_factor`, :func:`posture_factor`).

* ``mouse``: geometric similarity, the bones' thickness ``∝ M^(1/3)``.
* ``needed``: the bones as thick as it takes to keep the mouse's load, their
  section growing with the weight, the thickness ``∝ M^(1/2)``: Galileo's bone
  "whose thickness has been multiplied until ... it would perform the same
  function", and Biewener's "stress similarity" (2005). For a bone three times
  as long that is ``3^(3/2)``, 5.2 times as thick (derived: the bone carries the
  animal along its length; Galileo's own proposition, a cylinder bending under
  its own weight, makes the diameter grow as the square of the length).
* ``bones``: the bones as measured. Campione and Evans (*BMC Biology* 10, 60,
  2012) fitted the humerus's and the femur's circumferences of 245 mammals and
  reptiles weighed alive, "log BM = 2.749 · log C_H+F − 1.104" (their eq. 1),
  so ``C ∝ M^(1/2.749)``, ``M^0.364``: a little thicker than the mouse's build,
  far from what it takes. Bones of that trend carry ``M^0.272``; their lengths
  "cannot be differentiated from isometry", so the page keeps ``k``.
* ``upright``: those bones, and the posture of the larger animals. Biewener
  (*J. Exp. Biol.* 208, 1665, 2005, from its abstract): "The increase in limb
  EMA with body weight (∝ W^0.25) allows larger mammals to match changes in bone
  and muscle area (∝ W^0.72–0.80) to changes in muscle force generating
  requirements (∝ W^0.75), keeping bone and muscle stresses fairly constant
  across a size range 0.04–300 kg. Above this size, extremely large mammals
  exhibit more pronounced skeletal allometry and reduced locomotor ability."
  So the muscles' pull, and with it the bones' load, grows as ``W/EMA``; the
  advantage ``EMA ∝ M^0.25`` from the mouse to 300 kg, and no further.

**The load and the safety** (:func:`stress_factor`, :func:`breaking_kg`). The
peak load on a leg bone's section as the animal runs, against the mouse's:
``s = r/(EMA·c²)``, ``c`` the bone's thickness against the mouse's. Biewener
(*Science* 245, 45, 1989, from its abstract): "peak bone stress is independent
of size (maintaining a safety factor of between 2 and 4)". The page starts the
mouse with a safety of 3, the middle of that range (an assumption), and a bone
breaks where its load is more than that: ``S = S₀/s < 1``. Built like the mouse
that is past ``m₀·S₀³``, 0.57 kg; with the measured bones past 1.2 kg; upright
past 7.7 t, where an elephant of 3.7 t keeps a safety of 1.22.

**The fire at rest** (:func:`power_w`). Kleiber's law as he summed it up
(*Physiological Reviews* 27, 511, 1947): "Fasting homeotherms under standard
conditions produce daily an average of about 70 kcal. of heat per kg.^3/4",
``B = 70·M^(3/4)`` kcal a day, 3.39 W at a kilogram (English Wikipedia: "BMR ≈
3.4w^(3/4) watts"); per kilogram it falls as ``M^(−1/4)``, so the elephant
burns a twentieth of the mouse's per kilogram. :data:`TABLE` is his table 2:
the 26 groups his line was fitted to (a) and Benedict's elephant, measured
under conditions "not comparable" (b). His least squares, "log M = 1.83 +
0.756 log W", is :func:`fit`, here 0.7559 and 1.827. Before him the surface
law, ``M^(2/3)`` (Rubner; Haldane's five thousand mice eat seventeen times a
man's food).

**The pulse** (:func:`pulse_per_min`). Kleiber (1947, p. 519), from Rihl's
pulses "of various animals ranging from rabbits to elephants": "The pulse
frequency is on the average 186 W^-1/4 if W is given in kg". Divided into the
fire, every beat costs every animal the same 1.09 J per kilogram (derived).

**What it leaves out.** Everything that makes an animal more than a scaled
mouse: the shapes of its bones (a tube, not a rod; bending as well as
compression), its muscles and tendons, a gait without a flight phase (an
elephant does not gallop), the bones' own share of the weight. The trend lines
are averages over many species; each animal lies off them. The pulse rule is
measured from rabbits to elephants and carried down to the mouse here; the
exponent of Kleiber's law is still argued over (Wikipedia: "It is presently
unclear if the value of the exponent in Kleiber's law is correct"). No
lifespan: no source read gives its law.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: m₀: the mouse every animal is scaled from (Kleiber 1947, table 2, group 1).
MOUSE_KG = 0.021
#: The heaviest animal the page builds, and Benedict's elephant (table 2b).
MOST_KG = 10_000.0
ELEPHANT_KG = 3672.0

#: Built like the mouse; as thick as needed; the bones as measured; and upright.
BUILDS = ("mouse", "needed", "bones", "upright")

#: Geometric similarity: every length as the cube root of the mass.
LENGTH_POWER = 1 / 3
#: Stress similarity: the bone's section as the weight, its thickness as the root.
NEEDED_POWER = 1 / 2
#: Campione and Evans (2012), eq. 1: log BM = 2.749·log C_H+F − 1.104.
BONE_SLOPE = 2.749
#: Biewener (2005): the limbs' effective mechanical advantage ∝ W^0.25, from
#: the mouse to the top of his range, 300 kg.
POSTURE_POWER = 0.25
UPRIGHT_KG = 300.0

#: S₀: the mouse's safety factor running (Biewener 1989: between 2 and 4; the
#: page starts in the middle), and the bounds the engine takes.
SAFETY = 3.0
LEAST_SAFETY = 1.0
MOST_SAFETY = 10.0

#: Kleiber (1947): 70 kcal a day per kg^(3/4).
KLEIBER_KCAL_DAY = 70.0
KLEIBER_POWER = 3 / 4
#: The surface law the 3/4 replaced.
SURFACE_POWER = 2 / 3
#: The thermochemical kilocalorie, joules, and a day, seconds.
KCAL_J = 4184.0
DAY_S = 86_400.0
#: Kleiber (1947) after Rihl (1927): 186·W^(−1/4) beats a minute.
PULSE_PER_MIN = 186.0
PULSE_POWER = -1 / 4

#: Kleiber's (1947) table 2: the animal, its body weight in kg, its metabolic
#: rate in kcal a day, and whether he fitted his line to it (a) or left it out
#: as "not comparable" (b); of (b) only the elephant. Rabbits 5–9, dogs 12–14
#: and the sheep are one author's groups each.
TABLE: tuple[tuple[str, float, float, bool], ...] = (
    ("mouse", 0.021, 3.6, True),
    ("rat", 0.282, 28.1, True),
    ("guinea_pig", 0.410, 35.1, True),
    ("rabbit", 2.98, 167.0, True),
    ("rabbit", 1.52, 83.0, True),
    ("rabbit", 2.46, 119.0, True),
    ("rabbit", 3.57, 164.0, True),
    ("rabbit", 4.33, 191.0, True),
    ("rabbit", 5.33, 233.0, True),
    ("cat", 3.00, 152.0, True),
    ("macaque", 4.2, 207.0, True),
    ("dog", 6.6, 288.0, True),
    ("dog", 14.1, 534.0, True),
    ("dog", 24.8, 875.0, True),
    ("dog", 23.6, 872.0, True),
    ("goat", 36.0, 800.0, True),
    ("chimpanzee", 38.0, 1090.0, True),
    ("sheep", 46.4, 1254.0, True),
    ("sheep", 46.8, 1330.0, True),
    ("woman", 57.2, 1368.0, True),
    ("woman", 54.8, 1224.0, True),
    ("woman", 57.9, 1320.0, True),
    ("cow", 300.0, 4221.0, True),
    ("cow", 435.0, 8166.0, True),
    ("heifer", 482.0, 7754.0, True),
    ("cow", 600.0, 7877.0, True),
    ("elephant", 3672.0, 49_000.0, False),
)


@dataclass(frozen=True)
class Animal:
    #: M: the animal's mass.
    mass_kg: float = ELEPHANT_KG
    #: How it is built (:data:`BUILDS`).
    build: str = "mouse"
    #: S₀: the mouse's safety factor running.
    safety: float = SAFETY

    def __post_init__(self) -> None:
        _mass(self.mass_kg)
        _build(self.build)
        if not (math.isfinite(self.safety) and LEAST_SAFETY <= self.safety <= MOST_SAFETY):
            raise ValueError(f"the mouse's safety factor is {LEAST_SAFETY:g} to {MOST_SAFETY:g}")


def _mass(mass_kg: float) -> None:
    if not (math.isfinite(mass_kg) and MOUSE_KG <= mass_kg <= MOST_KG):
        raise ValueError(f"an animal here weighs from the mouse's {MOUSE_KG:g} kg to {MOST_KG:g} kg")


def _build(build: str) -> None:
    if build not in BUILDS:
        raise ValueError(f"a build is one of {', '.join(BUILDS)}")


def _positive(mass_kg: float) -> None:
    if not (math.isfinite(mass_kg) and mass_kg > 0):
        raise ValueError("a mass is finite and more than naught")


def ratio(mass_kg: float) -> float:
    """``r = M/m₀``: how many mice the animal weighs."""
    _mass(mass_kg)
    return mass_kg / MOUSE_KG


def length_factor(mass_kg: float) -> float:
    """``k = r^(1/3)``: how many times as long as the mouse, every build alike."""
    return ratio(mass_kg) ** LENGTH_POWER


def bone_power(build: str) -> float:
    """The power of ``r`` a leg bone's thickness grows with in ``build``."""
    _build(build)
    if build == "mouse":
        return LENGTH_POWER
    if build == "needed":
        return NEEDED_POWER
    return 1 / BONE_SLOPE


def bone_factor(mass_kg: float, build: str) -> float:
    """``c``: a leg bone's thickness against the mouse's."""
    return ratio(mass_kg) ** bone_power(build)


def posture_factor(mass_kg: float, build: str) -> float:
    """The limbs' mechanical advantage against the mouse's: ``(min(M, 300 kg)/m₀)^0.25``
    upright, the mouse's crouch (1) in every other build."""
    _mass(mass_kg)
    _build(build)
    if build != "upright":
        return 1.0
    return (min(mass_kg, UPRIGHT_KG) / MOUSE_KG) ** POSTURE_POWER


def stress_factor(mass_kg: float, build: str) -> float:
    """``s = r/(EMA·c²)``: the peak load on a leg bone's section, running,
    against the mouse's. Kept at the mouse's (1) in the build ``needed``."""
    if build == "needed":
        _mass(mass_kg)
        return 1.0
    return ratio(mass_kg) / (posture_factor(mass_kg, build) * bone_factor(mass_kg, build) ** 2)


def breaking_kg(build: str, safety: float) -> float | None:
    """The mass above which a bone of ``build`` breaks, its load more than the
    mouse's ``safety``; ``None`` where none up to the heaviest does. Solved from
    the powers: ``s = r^e`` with ``e = 1 − 2·(bone's power) − (posture's)``."""
    _build(build)
    if not (math.isfinite(safety) and LEAST_SAFETY <= safety <= MOST_SAFETY):
        raise ValueError(f"the mouse's safety factor is {LEAST_SAFETY:g} to {MOST_SAFETY:g}")
    if build == "needed":
        return None
    crouched = 1 - 2 * bone_power(build)
    if build != "upright":
        mass = MOUSE_KG * safety ** (1 / crouched)
    else:
        at_top = stress_factor(UPRIGHT_KG, build)
        if safety <= at_top:
            mass = MOUSE_KG * safety ** (1 / (crouched - POSTURE_POWER))
        else:
            mass = UPRIGHT_KG * (safety / at_top) ** (1 / crouched)
    return mass if mass <= MOST_KG else None


def power_w(mass_kg: float) -> float:
    """``B = 70·M^(3/4)`` kcal a day, in watts: what an animal of ``mass_kg``
    burns at rest by Kleiber's law."""
    _positive(mass_kg)
    return KLEIBER_KCAL_DAY * KCAL_J / DAY_S * mass_kg**KLEIBER_POWER


def food_kcal_day(mass_kg: float) -> float:
    """``B = 70·M^(3/4)``: the same in kilocalories a day."""
    _positive(mass_kg)
    return KLEIBER_KCAL_DAY * mass_kg**KLEIBER_POWER


def line_w(mass_kg: float, power: float) -> float:
    """The mouse's fire carried to ``mass_kg`` by ``power``: the chart's lines,
    3/4 for Kleiber's, 2/3 for the surface law, 1 for the mass itself."""
    _positive(mass_kg)
    if not (math.isfinite(power) and 0 < power <= 1):
        raise ValueError("a power is more than naught and at most 1")
    return power_w(MOUSE_KG) * (mass_kg / MOUSE_KG) ** power


def pulse_per_min(mass_kg: float) -> float:
    """``f = 186·M^(−1/4)``: the heart's beats a minute (Kleiber after Rihl)."""
    _positive(mass_kg)
    return PULSE_PER_MIN * mass_kg**PULSE_POWER


def fit() -> tuple[float, float]:
    """Kleiber's line through the 26 groups of his table 2a: the least squares
    of ``log₁₀ B`` on ``log₁₀ M``, its slope and its intercept (kcal a day)."""
    points = [(math.log10(kg), math.log10(kcal)) for _, kg, kcal, used in TABLE if used]
    n = len(points)
    mean_x = sum(x for x, _ in points) / n
    mean_y = sum(y for _, y in points) / n
    sxx = sum((x - mean_x) ** 2 for x, _ in points)
    sxy = sum((x - mean_x) * (y - mean_y) for x, y in points)
    slope = sxy / sxx
    return slope, mean_y - slope * mean_x


@dataclass(frozen=True)
class ScalingFigures:
    #: r and k: how many mice it weighs, how many times as long it is.
    ratio: float
    length: float
    #: c: its leg bone's thickness, and that against its length, the mouse's 1.
    bone: float
    slender: float
    #: Its limbs' mechanical advantage, the mouse's 1.
    posture: float
    #: s: the peak load on a bone's section, running; S: the safety left.
    stress: float
    safety: float
    breaks: bool
    #: Above this mass the build's bones break; None where none up to 10 t does.
    breaking_kg: float | None
    #: The thickness a bone would need for the mouse's load, with this posture.
    needed: float
    #: B: the fire at rest, per kilogram, that against the mouse's per kilogram.
    power_w: float
    per_kg_w: float
    per_kg_share: float
    food_kcal_day: float
    #: What the surface law would carry the mouse's fire to.
    surface_w: float
    #: f: the heart's beats a minute, and what each costs a kilogram.
    pulse_per_min: float
    beat_j_per_kg: float


def figures(animal: Animal) -> ScalingFigures:
    """The page's numbers for ``animal``."""
    m, build = animal.mass_kg, animal.build
    r, k = ratio(m), length_factor(m)
    c, ema = bone_factor(m, build), posture_factor(m, build)
    s = stress_factor(m, build)
    power = power_w(m)
    pulse = pulse_per_min(m)
    return ScalingFigures(
        ratio=r,
        length=k,
        bone=c,
        slender=c / k,
        posture=ema,
        stress=s,
        safety=animal.safety / s,
        breaks=s > animal.safety,
        breaking_kg=breaking_kg(build, animal.safety),
        needed=math.sqrt(r / ema),
        power_w=power,
        per_kg_w=power / m,
        per_kg_share=(power / m) / (power_w(MOUSE_KG) / MOUSE_KG),
        food_kcal_day=food_kcal_day(m),
        surface_w=line_w(m, SURFACE_POWER),
        pulse_per_min=pulse,
        beat_j_per_kg=power / m / (pulse / 60),
    )
