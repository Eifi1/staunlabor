"""How small the gap may be: its checks. Blackburn's own worked example, his formula with a compact car's measures, the wall-to-wall
circle of the car with the smallest one, the turn of the two arcs, and where the car stands after rolling them in small steps.

The expected values are the sources' own or worked out here from the sources' formulas, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import parallel_parking as engine

_BLACKBURN = "https://web.archive.org/web/20151106033254/http://personal.rhul.ac.uk/uhah/058/perfect_parking.pdf"
_CITE = "S. R. Blackburn, “The Geometry of Perfect Parking”, Royal Holloway, University of London, 30 November 2009"
_FORMULA = Source(
    cite=f"{_CITE}, §1, equation (1) (the PDF's signs set as text)",
    url=_BLACKBURN,
    quote="The length of the parking space must be at least the length of my car plus √((r² − ℓ²) + (ℓ + k)² − "
    "(√(r² − ℓ²) − w)²) − ℓ − k, (1) where r is the radius of my car’s kerb-to-kerb turning circle, ℓ is my car’s "
    "wheel-base (the distance between the centres of the front wheel and the corresponding back wheel), k is the distance "
    "from the centre of the front wheel to the front of the car, and w is the width of one of the parked cars: the one near "
    "the front of my car once I’ve parked.",
)
_EXAMPLE = Source(
    cite=f"{_CITE}, §1",
    url=_BLACKBURN,
    quote="a car might have kerb-to-kerb turning circle of diameter 10.8m (the radius is half the diameter, so r = 5.4m) and "
    "wheelbase ℓ = 2.6m. The distance from the front wheels to the front of the car might be k = 1.3m and the parked car "
    "might have width w = 1.7m. In this case the length of the space needs to be at least the length of the car plus 1.43m.",
)
_ARCS = Source(
    cite=f"{_CITE}, §4 (on moving in by small moves)",
    url=_BLACKBURN,
    quote="It’s best to think in terms of the movement of the mid-point between your two rear wheels, which can be modelled as "
    "moving along two opposite arcs of circles, each of radius √(r² − ℓ²) − ½n, where n is the distance between the rear "
    "wheels of your car.",
)
_TWO = Source(
    cite="Wikipedia, “Parallel parking”, §Steps",
    url="https://en.wikipedia.org/wiki/Parallel_parking",
    quote="A skilled driver is theoretically able to parallel park by having their car move along two arcs, the first having its "
    "center on the parking side of the car and the second having its center on the other side.",
)
_GOLF = Source(
    cite="Volkswagen UK, “Golf dimensions”, the table's rows (mm; the turning circle in m)",
    url="https://www.volkswagen.co.uk/en/new/golf/golf-dimensions.html",
    quote="4282 … 2620 … 1789 … 11.1m",
)
_SMART = Source(
    cite="Wikipedia (de), “Wendekreis (Fahrzeug)”",
    url="https://de.wikipedia.org/wiki/Wendekreis_(Fahrzeug)",
    quote="wobei der Smart ForTwo Typ 453 dank nur 2,7 m Länge, Heckantrieb und einem dadurch möglichen maximalen "
    "Einschlagswinkel der Vorderräder von 51 Grad einen Spurkreis von 6,95 m und einen Wendekreis von 7,30 m hat.",
)
_SMART_SIZE = Source(
    cite="auto-data.net, “Smart Fortwo III coupe (C453) 0.9 (90 Hp) Automatic”",
    url="https://www.auto-data.net/en/smart-fortwo-iii-coupe-c453-0.9-90hp-automatic-24121",
    quote="Front overhang 424 mm … Rear overhang 398 mm … Minimum turning circle (turning diameter) 6.95 m",
)

_PAGE = engine.Parking()
_CAR = {"circle_m": 11.1, "wheelbase_m": 2.62, "front_m": 0.85, "rear_m": 0.812, "width_m": 1.789, "parked_m": 1.789}
_TYPICAL = _CAR | {"circle_m": 10.8, "wheelbase_m": 2.6, "front_m": 1.3, "parked_m": 1.7}
_SMALL = {
    "circle_m": 6.95,
    "wheelbase_m": 1.873,
    "front_m": 0.424,
    "rear_m": 0.398,
    "width_m": 1.663,
    "parked_m": 1.789,
}
_RHO = math.sqrt(5.55**2 - 2.62**2)


def _rolled() -> float:
    """The page's start rolled backwards in small steps, the heading changing by the way over the arc's radius; the room left
    before the car. By the middle of every step, so the error falls with the step's square."""
    radius = _RHO - 1.789 / 2
    turn = math.radians(38)
    steps = 20_000
    x, heading, ds = 6.5 + 0.0 + 0.812, 0.0, radius * turn / steps
    for side in (1, -1):
        for _ in range(steps):
            x -= ds * math.cos(heading + side * ds / radius / 2)
            heading += side * ds / radius
    return 6.5 - x - (2.62 + 0.85)


CASES: tuple[Case, ...] = (
    Case(
        key="typical",
        unit="m",
        expected=lambda: 1.43,
        # The page 1.4299.
        measured=lambda: engine.figures(engine.Parking(**_TYPICAL)).extra_m,
        # The source gives two decimals.
        tolerance=0.0035,
        sources=(_FORMULA, _EXAMPLE),
        setting={"gap_m": 6.5, "angle_deg": 38.0, "ahead_m": 0.0} | _TYPICAL,
    ),
    Case(
        key="compact",
        unit="m",
        # 4.282 + √(35.979 − 9.633) − 3.47 = 5.945 m.
        expected=lambda: 4.282 + math.sqrt(_RHO**2 + 3.47**2 - (_RHO - 1.789) ** 2) - 3.47,
        measured=lambda: engine.figures(_PAGE).least_m,
        tolerance=1e-9,
        sources=(_FORMULA, _GOLF),
        derived=True,
        setting={"gap_m": 5.95, "angle_deg": 44.46, "ahead_m": -0.35} | _CAR,
    ),
    Case(
        key="wall",
        unit="m",
        expected=lambda: 7.30,
        # The page 7.44: a real car's front corners are rounded off.
        measured=lambda: 2 * engine.figures(engine.Parking(**_SMALL)).corner_m,
        tolerance=0.025,
        sources=(_SMART, _SMART_SIZE),
        setting={"gap_m": 5.0, "angle_deg": 63.0, "ahead_m": -0.76} | _SMALL,
    ),
    Case(
        key="turn",
        unit="°",
        # arccos(1 − 2.289/(2·3.998)) = 44.46°.
        expected=lambda: math.degrees(math.acos(1 - (1.789 + 0.5) / (2 * (_RHO - 1.789 / 2)))),
        measured=lambda: engine.figures(_PAGE).fit_deg,
        tolerance=1e-9,
        sources=(_ARCS, _TWO),
        derived=True,
        setting={"gap_m": 6.5, "angle_deg": 44.46, "ahead_m": -0.62} | _CAR,
    ),
    Case(
        key="rolled",
        unit="m",
        expected=_rolled,
        measured=lambda: engine.drive(_PAGE).ahead_m,
        tolerance=1e-6,
        sources=(_ARCS,),
        derived=True,
        setting={"gap_m": 6.5, "angle_deg": 38.0, "ahead_m": 0.0} | _CAR,
    ),
)
