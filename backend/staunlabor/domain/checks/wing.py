"""What carries a wing, checked: a flat plate's lift against thin aerofoil theory; the page's
wing's circulation against English Wikipedia's formula for a Joukowsky aerofoil; its lift
against Bernoulli's pressure added up round its outline (derived); the lead of the air above a
thin plate against the circulation over the wind's square (derived), where the story of equal
times has naught; the load of a Piper Warrior against the lift equation; and the model's lift
at 10.12° against a NACA 0012 in NASA's wind tunnel, which it misses by an eighth.

The last is the one that is not exact, and says how far the model reaches: Wikipedia allows a
frictionless flow "as much as 10–20%" below the stall. Read on 2026-12-23: NASA Glenn's
"Equal Transit Theory Interactive" (the page the task calls "Incorrect theory of flight" has
moved there), English Wikipedia's "Lift (force)", "Joukowsky transform", "Kutta condition",
"Airfoil", "Kutta–Joukowski theorem", "Wing loading", "Density of air"; Ladson's table from NASA's
Turbulence Modeling Resource. Ladson's report itself was not read, nor NACA Report 824.

There is no time loop on the server: the page draws the browser port
(``simulate/wing.ts``), held to this engine by ``engine-cases.json``. The expected values are
the sources' formulas worked by hand, never the engine's own functions.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thin_wing as engine

_URL_AIRFOIL = "https://en.wikipedia.org/wiki/Airfoil"
_URL_LIFT = "https://en.wikipedia.org/wiki/Lift_(force)"

_SLOPE = Source(
    cite="Wikipedia, “Airfoil”, §Thin airfoil theory",
    url=_URL_AIRFOIL,
    quote="the slope of the lift coefficient versus angle of attack line is 2π units per radian. As a consequence of "
    "(3), the section lift coefficient of a thin symmetric airfoil of infinite wingspan is: cl = 2πα",
)
_JOUKOWSKY = Source(
    cite="Wikipedia, “Joukowsky transform”, §Velocity field and circulation for the Joukowsky airfoil",
    url="https://en.wikipedia.org/wiki/Joukowsky_transform",
    quote="R is the radius of the circle, calculated using R = √((1 − μx)² + μy²), Γ is the circulation, found using "
    "the Kutta condition, which reduces in this case to Γ = 4πV∞R sin(α + sin⁻¹(μy/R)).",
)
_PRESSURE = Source(
    cite="NASA Glenn Research Center, “Equal Transit Theory Interactive”",
    url="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/foilw1/",
    quote="if we know the velocity, we can obtain the pressure and determine the force.",
)
_EARLIER = Source(
    cite="NASA Glenn Research Center, “Equal Transit Theory Interactive”",
    url="https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/foilw1/",
    quote="The actual velocity over the top of an airfoil is much faster than that predicted by the “Longer Path” "
    "theory and particles moving over the top arrive at the trailing edge before particles moving under the airfoil.",
)
_WARRIOR = Source(
    cite="Wikipedia, “Wing loading”, §Range of wing loadings (the table's row)",
    url="https://en.wikipedia.org/wiki/Wing_loading",
    quote="Piper Warrior | General aviation | 1960 | 1,055 kg (2,326 lb) | 15.14 m2 (163.0 sq ft) | 69.7 | 14.3",
)
_SPEED = Source(
    cite="Wikipedia, “Wing loading”, §Effect on takeoff and landing speeds",
    url="https://en.wikipedia.org/wiki/Wing_loading",
    quote="At steady flight, neither climbing nor diving, the lift force and the weight are equal. … this equation "
    "gives the speed v through v² = 2gWS/(ρCL).",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="According to the ISO International Standard Atmosphere (ISA), the standard sea level density of air at "
    "101.325 kPa (abs) and 15 °C (59 °F) is 1.2250 kg/m3",
)
_TUNNEL = Source(
    cite="C. L. Ladson, NASA TM 4074 (1988), the lift data as NASA's Turbulence Modeling Resource gives them "
    "(alpha, cl, cd)",
    url="https://tmbwg.github.io/turbmodels/NACA0012_validation/CLCD_Ladson_expdata.dat",
    quote='# Re=6 million, with transition tripped … zone, t="80 grit" … 10.12 1.0707 .01201',
)
_MISSED = Source(
    cite="Wikipedia, “Lift (force)”, §Inviscid-flow equations (Euler or potential)",
    url=_URL_LIFT,
    quote="Either Euler or potential-flow calculations predict the pressure distribution on the airfoil surfaces "
    "roughly correctly for angles of attack below stall, where they might miss the total lift by as much as 10–20%.",
)

#: The page's wing by hand: 12 % thick is a circle's middle e = 0.12/(3√3/4 − 0.12) to the left
#: of naught, 4 % of bend twice as much above it; the chord runs from 2 to −(n + 1/n), n = 1 + 2e.
_E = 0.12 / (3 * math.sqrt(3) / 4 - 0.12)
_MU = complex(-_E, 0.08)
_R = math.sqrt((1 + _E) ** 2 + 0.08**2)
_CHORD = 2 + (1 + 2 * _E) + 1 / (1 + 2 * _E)
_ALPHA = math.radians(6)
#: The speed at which a flat plate at 5° carries a Piper Warrior, m/s.
_WARRIOR_KG = 1055 / 15.14
_WARRIOR_SPEED = math.sqrt(2 * 9.80665 * _WARRIOR_KG / (1.225 * 2 * math.pi * math.sin(math.radians(5))))


def _by_pressure(corners: int = 20_000) -> float:
    """The lift coefficient of the page's wing from Bernoulli's ``c_p = 1 − (v/V)²`` on every
    side of its outline, across the wind; the speed is Wikipedia's ``W̃`` over ``dz/dζ``."""
    gamma = 4 * math.pi * _R * math.sin(_ALPHA + math.asin(0.08 / _R))
    lift = 0.0
    for k in range(corners):
        # Half a step off the rear edge, where both the speed's parts are naught.
        start, middle, end = (
            _MU + cmath.rect(_R, 2 * math.pi * (k + part) / corners - math.asin(0.08 / _R)) for part in (0, 0.5, 1)
        )
        off = middle - _MU
        w = cmath.exp(-1j * _ALPHA) + 1j * gamma / (2 * math.pi * off) - _R**2 * cmath.exp(1j * _ALPHA) / off**2
        push = 1 - abs(w / (1 - 1 / middle**2)) ** 2
        side = (end + 1 / end - start - 1 / start) * cmath.exp(-1j * _ALPHA)
        # Going round against the clock the wing is on the left: the push is to that side.
        lift += push * side.real
    return lift / _CHORD


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {"angle_deg": 6.0, "camber_pct": 4.0, "thickness_pct": 12.0, "speed_m_s": 30.0}
    out.update(values)
    return out


def _plate(angle_deg: float, speed_m_s: float = 30.0) -> engine.Wing:
    return engine.Wing(angle_deg, 0.0, 0.0, speed_m_s)


CASES: tuple[Case, ...] = (
    Case(
        key="plate",
        unit="",
        # 2π · 0.08727 = 0.5483.
        expected=lambda: 2 * math.pi * math.radians(5),
        measured=lambda: engine.figures(_plate(5.0)).cl,
        # The theory is for small angles; the plate's own lift goes with the sine, 0.13 % less at 5°.
        tolerance=0.002,
        sources=(_SLOPE,),
        setting=_setting(angle_deg=5.0, camber_pct=0.0, thickness_pct=0.0),
    ),
    Case(
        key="circulation",
        unit="m²/s",
        # 4π · 30 · 1.1047/4.0340 · sin(6° + 4.153°) = 18.20, the profile a metre deep.
        expected=lambda: 4 * math.pi * 30 * _R / _CHORD * math.sin(_ALPHA + math.asin(0.08 / _R)),
        measured=lambda: engine.figures(engine.Wing()).circulation,
        tolerance=1e-9,
        sources=(_JOUKOWSKY,),
        setting=_setting(),
    ),
    Case(
        key="pressure",
        unit="",
        # 1.213: the pressure round the outline lifts as much as the circulation says.
        expected=_by_pressure,
        measured=lambda: engine.figures(engine.Wing()).cl,
        # The outline's 20 000 straight sides.
        tolerance=1e-4,
        sources=(_PRESSURE,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="lead",
        unit="cm",
        # Γ/V = c · c_l/2 = 100 cm · π · sin 2° = 10.96 cm of wind.
        expected=lambda: 100 * math.pi * math.sin(math.radians(2)),
        measured=lambda: engine.figures(_plate(2.0)).lead_cm,
        # First order in the angle, and the dust passes a thousandth of a chord off the plate.
        tolerance=0.005,
        sources=(_EARLIER,),
        derived=True,
        setting=_setting(angle_deg=2.0, camber_pct=0.0, thickness_pct=0.0),
    ),
    Case(
        key="warrior",
        unit="kg/m²",
        # 1055 kg / 15.14 m² = 69.7 kg/m²; a flat plate at 5° needs 45.1 m/s for it.
        expected=lambda: _WARRIOR_KG,
        measured=lambda: engine.figures(_plate(5.0, _WARRIOR_SPEED)).carries_kg,
        tolerance=1e-9,
        sources=(_WARRIOR, _SPEED, _AIR),
        setting=_setting(angle_deg=5.0, camber_pct=0.0, thickness_pct=0.0, speed_m_s=_WARRIOR_SPEED),
    ),
    Case(
        key="tunnel",
        unit="",
        # Measured 1.0707; the frictionless wing has 1.206.
        expected=lambda: 1.0707,
        measured=lambda: engine.figures(engine.Wing(10.12, 0.0, 12.0)).cl,
        tolerance=0.2,
        sources=(_TUNNEL, _MISSED),
        setting=_setting(angle_deg=10.12, camber_pct=0.0),
    ),
)
