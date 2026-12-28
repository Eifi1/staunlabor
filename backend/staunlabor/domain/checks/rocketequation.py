"""The fuel that carries the fuel, checked: Wikipedia's rocket for orbit and its first stage, Don Pettit's hydrogen rocket, Michael
Hippke's rocket that leaves the Earth, and two derived: the speed after half of the fuel, added up throw by throw, and the largest world.

What is measured is the engine's :func:`rocket_equation.figures`, which the browser port (``simulate/rocketequation.ts``) is held to.
Pettit's own radius for the largest world (9680 km) is no case: his text does not say how he comes to it, and the equation with his
numbers gives less (``docs/experiments.md``).
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rocket_equation as engine

_WIKI = "https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation"
_ASSUME = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, Examples",
    url=_WIKI,
    quote="Assume an exhaust velocity of 4,500 meters per second (15,000 ft/s) and a Δv of 9,700 meters per second (32,000 ft/s) "
    "(Earth to LEO, including Δv to overcome gravity and aerodynamic drag).",
)
_ONE = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, Examples",
    url=_WIKI,
    quote="therefore 88.4% of the initial total mass has to be propellant. The remaining 11.6% is for the engines, the tank, and the "
    "payload.",
)
_FIRST = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, Examples",
    url=_WIKI,
    quote="therefore 67.1% of the initial total mass has to be propellant to the first stage.",
)
_PELLETS = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, on the fuel thrown out in pellets",
    url=_WIKI,
    quote="Divide the total mass of fuel ϕm0 into N discrete pellets each of mass mp=ϕm0/N. The remaining mass of the rocket after "
    "ejecting j pellets is then m=m0(1−jϕ/N).",
)
_NASA = "https://web.archive.org/web/20190720020601/https://www.nasa.gov/mission_pages/station/expeditions/expedition30/tryanny.html"
_PETTIT = "D. Pettit, “The Tyranny of the Rocket Equation”, NASA, 1 May 2012 (Internet Archive)"
_COST = Source(
    cite=_PETTIT + "; his table has 83 per cent propellant for hydrogen-oxygen, which he gives 4.5 km/s",
    url=_NASA,
    quote="our illustration of the rocket equation uses earth orbit as the destination with the cost of 8 kilometers per second.",
)
_LIMIT = Source(
    cite=_PETTIT,
    url=_NASA,
    quote="Let us assume that building a rocket at 96% propellant (4% rocket), currently the limit for just the Shuttle External "
    "Tank, is the practical limit for launch vehicle engineering.",
)
_HIPPKE = Source(
    cite="M. Hippke, “Spaceflight from Super-Earths is difficult” (2018), section 3; 350 s times 9.81 m/s² is 3.43 km/s, and the "
    "escape speed is his 11.2 km/s",
    url="https://arxiv.org/abs/1804.04727",
    quote="which evaluates to a mass ratio of ∼26 on Earth",
)
_ESCAPE = Source(
    cite="Wikipedia, “Escape velocity”; the Earth’s is 11.186 km/s there",
    url="https://en.wikipedia.org/wiki/Escape_velocity",
    quote="For a body with a spherically symmetric distribution of mass, the escape velocity ve from the surface is proportional to the "
    "radius, assuming constant density",
)

_ORBIT = engine.Setup()
_STAGE = engine.Setup(speed_km_s=5.0)
_HYDROGEN = engine.Setup(speed_km_s=8.0)
_AWAY = engine.Setup(speed_km_s=11.2, exhaust_km_s=3.4335)
_THROWS = 20_000


def _half_by_throws() -> float:
    """Half of the fuel thrown out in 20 000 equal pieces: each gives its share of the mass there is at its middle, times 4.5 km/s."""
    fuel = 1 - math.exp(-9.7 / 4.5)
    piece = fuel / 2 / _THROWS
    return 4.5 * math.fsum(piece / (1 - (j + 0.5) * piece) for j in range(_THROWS))


CASES: tuple[Case, ...] = (
    Case(
        key="orbit",
        unit="%",
        expected=lambda: 88.4,
        measured=lambda: engine.figures(_ORBIT).fuel_t,
        # The source rounds: 88.42.
        tolerance=0.0005,
        sources=(_ASSUME, _ONE),
        setting=asdict(_ORBIT),
    ),
    Case(
        key="stage",
        unit="%",
        expected=lambda: 67.1,
        measured=lambda: engine.figures(_STAGE).fuel_t,
        tolerance=0.0005,
        sources=(_ASSUME, _FIRST),
        setting=asdict(_STAGE),
    ),
    Case(
        key="hydrogen",
        unit="%",
        expected=lambda: 83.0,
        measured=lambda: engine.figures(_HYDROGEN).fuel_t,
        # The source rounds to whole per cent: 83.1.
        tolerance=0.002,
        sources=(_COST,),
        setting=asdict(_HYDROGEN),
    ),
    Case(
        key="away",
        unit="t",
        expected=lambda: 26.0,
        measured=lambda: engine.figures(_AWAY).launch_t,
        # "∼26": 26.1.
        tolerance=0.005,
        sources=(_HIPPKE,),
        setting=asdict(_AWAY),
    ),
    Case(
        key="half",
        unit="km/s",
        expected=_half_by_throws,
        measured=lambda: engine.figures(_ORBIT).half_km_s,
        tolerance=1e-6,
        sources=(_PELLETS,),
        derived=True,
        setting=asdict(_ORBIT),
    ),
    Case(
        key="widest",
        unit="",
        expected=lambda: 4.5 * math.log(25) / 11.186,
        measured=lambda: engine.figures(_ORBIT).widest_radii,
        tolerance=1e-6,
        sources=(_LIMIT, _ESCAPE),
        derived=True,
        setting=asdict(_ORBIT),
    ),
)
