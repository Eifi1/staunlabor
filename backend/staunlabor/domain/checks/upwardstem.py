"""The stem that finds its way up, checked: how fast it turns at first by the sine law; when it is first upright without
straightening, by the Bessel function of Bastien and others; how far from upright it comes to rest, by their exponential; at which
bending numbers it first overshoots and first stands as an S, by theirs; and derived, what is left of a bend on the turning disc.

Read on 2026-12-26: Bastien, Bohr, Moulia and Douady 2013 with its supporting information and J. Dumais' commentary (the copy at HAL);
Chauvet and others 2016; the English Wikipedia's "Clinostat". The paper calculates with ``sin A ≈ A``, so its solutions are held
against a stem laid only 5° over.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravitropism as engine

_PNAS = "R. Bastien, T. Bohr, B. Moulia, S. Douady, 'Unifying model of shoot gravitropism …', PNAS 110 (2013), 755"
_PNAS_URL = "https://hal.science/hal-00964714v1"

_SINE = Source(
    cite=f"{_PNAS}, eq. 2",
    url=_PNAS_URL,
    quote="The so-called “sine law” was first defined by Sachs in the 19th century and has been widely used since … It can be "
    "expressed as a relationship between the change in the local curvature and the local angle as in: ∂C(s, t)/∂t = −β sin A(s, t), "
    "where β is the apparent gravisensitivity.",
)
_FITS = Source(
    cite="H. Chauvet and others, 'Inclination not force is sensed by plants during shoot gravitropism', Scientific Reports 6 (2016), "
    "35431",
    url="https://doi.org/10.1038/srep35431",
    quote="A sine function fits the data well confirming the robustness of the sine law for a gravisensing response over the whole "
    "range of inclinations",
)
_BESSEL = Source(
    cite=f"{_PNAS}, eq. 4",
    url=_PNAS_URL,
    quote="The solution of Eq. 3, which we shall call the “A model,” is: A = A₀ J₀(2√(βts)) … where Jₙ are Bessel functions of the "
    "first kind of order n.",
)
_REST = Source(
    cite=f"{_PNAS}, eq. 7",
    url=_PNAS_URL,
    quote="the oscillations are now dampened toward a final steady state, whose form is: A_f(s) = A₀ e^(−βs/γ) = A₀ e^(−s/L_c).",
)
_MODES = Source(
    cite=f"{_PNAS}, p. 759",
    url=_PNAS_URL,
    quote="The prediction displays stepwise increases in modes at bending numbers corresponding to 2.8 for the transition from mode "
    "0 to mode 1 and 3.9 for the transition from mode 1 to mode 2.",
)
_BOTH = Source(
    cite=f"{_PNAS}, eq. 5",
    url=_PNAS_URL,
    quote="This hypothesis yields a model called the “graviproprioceptive” model, or the “AC model”: ∂C(s, t)/∂t = −βA(s, t) − "
    "γC(s, t)",
)
_DISC = Source(
    cite="Wikipedia, 'Clinostat'",
    url="https://en.wikipedia.org/wiki/Clinostat",
    quote="A clinostat is a device which uses rotation to negate the effects of gravitational pull on plant growth",
)

#: Straightening at which the shortest stem has the bending number 1: 0.2 a cm and hour on 2 cm.
_SHORT_PULL = 0.4


def _figures(setup: engine.Setup) -> engine.Figures:
    return engine.figures(setup, engine.run(setup))


def _setting(
    tilt: float, length: float, straighten: float, pot: engine.Pot = "still", disc_h: float = 2.0
) -> dict[str, float | str]:
    return {"tilt_deg": tilt, "length_cm": length, "straighten_h": straighten, "pot": pot, "disc_h": disc_h}


def _bessel(x: float) -> float:
    """``J₀`` by its power series."""
    return math.fsum((-1) ** k * (x / 2) ** (2 * k) / math.factorial(k) ** 2 for k in range(30))


def _first_zero() -> float:
    """Where ``J₀`` is first naught, 2.4048, by halving."""
    low, high = 2.0, 3.0
    for _ in range(50):
        middle = (low + high) / 2
        low, high = (middle, high) if _bessel(middle) > 0 else (low, middle)
    return low


def _bending_for(places: int, low: float, high: float) -> float:
    """The bending number from which on the stem has so many upright places at once, by halving the page's own days: 2 cm, 5° over."""
    for _ in range(9):
        middle = (low + high) / 2
        shown = _figures(engine.Setup(5.0, 2.0, _SHORT_PULL / middle))
        low, high = (low, middle) if shown.places >= places else (middle, high)
    return high


CASES: tuple[Case, ...] = (
    Case(
        key="sine",
        unit="°/h",
        # 0.2 a cm and hour, 5 cm, sin 30° = 0.5: half a radian an hour, 28.6°.
        expected=lambda: math.degrees(0.2 * 5 * 0.5),
        measured=lambda: _figures(engine.Setup(tilt_deg=30.0)).start_deg_h,
        tolerance=1e-9,
        sources=(_SINE, _FITS),
        setting=_setting(30.0, 5.0, 0.3),
    ),
    Case(
        key="bessel",
        unit="h",
        # J₀ is first naught at 2.4048 = 2·√(β·t·L): t = 2.4048²/4 = 1.446 h, with β·L = 1 an hour.
        expected=lambda: _first_zero() ** 2 / 4,
        measured=lambda: _figures(engine.Setup(5.0, 5.0, 0.0)).vertical_h or math.nan,
        # The page keeps the sine, which at 5° is an eighth of a per cent under the angle.
        tolerance=2e-3,
        sources=(_BESSEL,),
        setting=_setting(5.0, 5.0, 0.0),
    ),
    Case(
        key="rest",
        unit="°",
        # Bending number 2: 5·e^(−2) = 0.677.
        expected=lambda: 5 * math.exp(-2),
        measured=lambda: 5 - _figures(engine.Setup(5.0, 5.0, 0.5)).day_deg,
        # The sine again.
        tolerance=2e-3,
        sources=(_REST,),
        setting=_setting(5.0, 5.0, 0.5),
    ),
    Case(
        key="over",
        unit="",
        expected=lambda: 2.8,
        measured=lambda: _bending_for(1, 2.5, 3.2),
        # The source gives two digits.
        tolerance=5e-3,
        sources=(_MODES,),
        # Just above it: bending number 2.9.
        setting=_setting(5.0, 2.0, _SHORT_PULL / 2.9),
    ),
    Case(
        key="ess",
        unit="",
        expected=lambda: 3.9,
        measured=lambda: _bending_for(2, 3.6, 4.3),
        # Two digits in the source, and the S begins as a hair's breadth at the tip, which a hundred pieces see a little late: 3.94.
        tolerance=0.015,
        sources=(_MODES,),
        # Just above it: bending number 4.
        setting=_setting(5.0, 2.0, _SHORT_PULL / 4),
    ),
    Case(
        key="disc",
        unit="",
        # From hour 2 to hour 24 at 0.1 an hour: e^(−2.2) = 0.111 of the bend is left.
        expected=lambda: math.exp(-0.1 * 22),
        measured=lambda: (lambda f: f.day_deg / f.put_deg)(_figures(engine.Setup(90.0, 5.0, 0.1, "disc", 2.0))),
        tolerance=1e-6,
        sources=(_BOTH, _DISC),
        derived=True,
        setting=_setting(90.0, 5.0, 0.1, "disc", 2.0),
    ),
)
