"""Weighing by swinging (the page ``weighinorbit``): in orbit a scale shows nothing, a chair between two springs tells the kilograms.

A scale measures how hard a person presses on it: ``m·g`` on the ground, naught where person and scale fall together. A chair
between springs asks for something else, how hard the person is to set moving. With the stiffness ``K`` of both springs and the
empty chair's own ``M₀`` it swings in ``T = 2π·√((M₀ + m)/K)`` (Wikipedia, "Simple harmonic motion"), whatever the gravity, so
``m = K·T²/4π² − M₀``.

**The chair** is a real one, of the ground: Lockheed's prototype for NASA (R. B. Maine and A. L. Weitzmann, *Development of
prototype mass measurement system for spaceflight*, NASA CR-66174, 1966). ``CALIBRATION`` is its Table 6, model -501, back up:
rigid weights and the time of three swings. As with any scale, two of them set it: from the empty chair and the heaviest weight
follow ``K`` and ``M₀``. The springs were measured by themselves too (2.85 lb/in. each), which gives ``K`` within 2.2 %. Between
the two ends the square root reads up to 0.6 kg too much (reckoned here). The engineers read the weight from a table fitted to their
measurements; the report gives the accuracy wanted as the reason and says nothing of the formula.

**A body is not one lump.** Something loose, ``m_L``, that would swing by itself at ``f_L`` in a body held still, is a second
oscillator on the first. In the slower of the two common swings both move in step, the loose part further, and it pulls back on
the chair like ``m_L/(1 − (f/f_L)²)``: more than it has. The page takes that swing alone, without friction. That the time grows
and the reading errs is the report's finding; how much is loose in a person, and its own beat, are the reader's to set, not
measured.

Left out: friction and the dying away of the swing, breathing, the springs' own mass, the quicker of the two common swings, and
the chair's push on the station.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Where = Literal["orbit", "moon", "earth"]

PERSON_KG = (30.0, 110.0)
LOOSE_KG = (0.0, 20.0)
LOOSE_HZ = (1.5, 6.0)
#: The prototype's counter took one to seven swings; three were found best.
SWINGS = (1, 7)
POUND_KG = 0.45359237
#: Rigid weight, lb, and the time of three swings, s: NASA CR-66174, Table 6, model -501, back up.
CALIBRATION = (
    (0.0, 1.88928),
    (30.0, 2.89293),
    (50.0, 3.40352),
    (75.0, 3.94495),
    (100.0, 4.4222),
    (125.0, 4.84933),
    (150.0, 5.23812),
    (175.0, 5.60637),
    (200.0, 5.94323),
    (225.0, 6.26513),
    (250.0, 6.5635),
)
#: The swings behind each time of ``CALIBRATION``.
TIMED = 3
#: Half of the prototype's whole travel of 8¾ inches, m: how far the chair is drawn aside.
AMPLITUDE_M = 8.75 * 0.0254 / 2
#: What a scale set right on the Earth takes for one kilogram, m/s², and what gives it a reading elsewhere.
EARTH_G = 9.80665
GRAVITY = {"orbit": 0.0, "moon": 1.625, "earth": EARTH_G}
#: Stopping by hand this much too late, s: assumed.
HAND_S = 0.1


def _set_by_two_weights() -> tuple[float, float]:
    """The springs' stiffness, N/m, and the empty chair's mass, kg, from the first and the last line of the calibration."""
    empty, (pounds, slowest) = CALIBRATION[0][1] / TIMED, CALIBRATION[-1]
    stiffness = 4 * math.pi**2 * pounds * POUND_KG / ((slowest / TIMED) ** 2 - empty**2)
    return stiffness, stiffness * (empty / (2 * math.pi)) ** 2


STIFFNESS_N_M, CHAIR_KG = _set_by_two_weights()


@dataclass(frozen=True)
class Setup:
    """The person, kg, how much of that is loose and at how many hertz it would swing by itself, the swings timed, and where."""

    person_kg: float = 75.0
    loose_kg: float = 0.0
    loose_hz: float = 2.0
    swings: int = 3
    where: Where = "orbit"

    def __post_init__(self) -> None:
        _between(self.person_kg, PERSON_KG, "the person has 30 to 110 kg")
        _between(self.loose_kg, LOOSE_KG, "0 to 20 kg are loose")
        _between(self.loose_hz, LOOSE_HZ, "the loose part swings at 1.5 to 6 Hz")
        _between(self.swings, SWINGS, "1 to 7 swings are timed")
        if self.swings != int(self.swings):
            raise ValueError("the number of swings is whole")
        if self.where not in GRAVITY:
            raise ValueError("the scale stands in orbit, on the Moon or on the Earth")


@dataclass(frozen=True)
class WeighFigures:
    """The page's numbers. ``sway`` is how many times as far as the chair the loose part goes; ``run_s`` is from letting go to
    the last pass that is timed; ``sag_cm`` is how far the loaded chair would stretch its springs if it hung from them."""

    swing_s: float
    timed_s: float
    run_s: float
    chair_kg: float
    extra_kg: float
    late_kg: float
    scale_kg: float
    sag_cm: float
    sway: float


@dataclass(frozen=True)
class Moment:
    """How far chair and loose part are from their middles, m, what the clock shows, s, and the whole swings it has counted."""

    chair_m: float
    loose_m: float
    clock_s: float
    counted: int


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def period_s(mass_kg: float, stiffness_n_m: float) -> float:
    """One swing of a mass between springs, s: ``2π·√(m/K)``."""
    return 2 * math.pi * math.sqrt(mass_kg / stiffness_n_m)


def weigh_kg(swing_s: float) -> float:
    """What the chair reads from the time of one swing: ``K·T²/4π² − M₀``."""
    return STIFFNESS_N_M * (swing_s / (2 * math.pi)) ** 2 - CHAIR_KG


def swing_s(person_kg: float, loose_kg: float, loose_hz: float) -> float:
    """The slower common swing of the chair with a person of whom ``loose_kg`` hang on a spring of their own.

    The smaller root of ``M₁·ω⁴ − (K + (M₁ + m_L)·ω_L²)·ω² + K·ω_L² = 0``, ``M₁`` all that is firm, chair included.
    """
    firm = CHAIR_KG + person_kg - loose_kg
    own = (2 * math.pi * loose_hz) ** 2
    b = STIFFNESS_N_M + (firm + loose_kg) * own
    c = STIFFNESS_N_M * own
    # Written with the large root below, so that nothing cancels.
    return 2 * math.pi * math.sqrt((b + math.sqrt(b * b - 4 * firm * c)) / (2 * c))


def figures(setup: Setup) -> WeighFigures:
    """The page's numbers for one setup."""
    one = swing_s(setup.person_kg, setup.loose_kg, setup.loose_hz)
    reads = weigh_kg(one)
    g = GRAVITY[setup.where]
    return WeighFigures(
        swing_s=one,
        timed_s=setup.swings * one,
        run_s=(setup.swings + 0.25) * one,
        chair_kg=reads,
        extra_kg=reads - setup.person_kg,
        late_kg=weigh_kg(one + HAND_S / setup.swings) - reads,
        scale_kg=setup.person_kg * g / EARTH_G,
        sag_cm=100 * (CHAIR_KG + setup.person_kg) * g / STIFFNESS_N_M,
        sway=1 / (1 - (1 / (one * setup.loose_hz)) ** 2),
    )


def moment(shown: WeighFigures, seconds: float) -> Moment:
    """The chair ``seconds`` after it is let go; the clock runs from its first pass through the middle."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is a number, and not before the chair is let go")
    chair = AMPLITUDE_M * math.cos(2 * math.pi * seconds / shown.swing_s)
    clock = min(max(0.0, seconds - shown.swing_s / 4), shown.timed_s)
    return Moment(
        chair_m=chair,
        loose_m=chair * shown.sway,
        clock_s=clock,
        # A hair more than counted, so that the last swing is not lost to rounding.
        counted=math.floor(clock / shown.swing_s + 1e-9),
    )
