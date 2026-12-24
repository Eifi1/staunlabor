"""Where a jam comes from when nothing blocks the road, checked: how crowded the
ring may be where nobody dawdles; how many cars an hour get through a crowded one;
how fast drivers go who dawdle on a nearly empty road; the one flow with chance
that is known exactly; how a single stop runs backwards from car to car; and how
fast a jam does, against the one Sugiyama and others filmed on a real ring.

The task's references were written from memory; all of them hold. The speed at
which a jam runs backwards in the model, and the flow without chance, are quoted
from later papers on the same model.

The page draws the browser port (``simulate/jam.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers and formulas
worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from itertools import pairwise

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import phantom_jam as engine

_NASCH = "K. Nagel and M. Schreckenberg, “A cellular automaton model for freeway traffic”, J. Physique I 2 (1992) 2221"
_URL_NASCH = "https://hal.science/jpa-00246697v1"

_EDGE = Source(
    cite="B. Eisenblätter, L. Santen, A. Schadschneider and M. Schreckenberg, “Jamming transition in a cellular "
    "automaton model for traffic flow” (1997), §V",
    url="https://arxiv.org/abs/cond-mat/9706041",
    quote="critical behavior only occurs in the deterministic limit where the transition density is given by "
    "ρc = (vmax + 1)⁻¹",
)
_FLOW = Source(
    cite="D. Chowdhury, L. Santen and A. Schadschneider, “Statistical Physics of Vehicular Traffic and Some Related "
    "Systems” (2000), §8.2.1",
    url="https://arxiv.org/abs/cond-mat/0007053",
    quote="the fundamental diagram in the deterministic limit p = 0 of the NaSch model (for any arbitrary vmax) is "
    "given by the exact expression J = min(c vmax, 1 − c).",
)
_COASTING = Source(
    cite=f"{_NASCH}, §5",
    url=_URL_NASCH,
    quote="As the average velocity in free traffic of 4.5 sites per time step should correspond to a velocity of "
    "about 120 km/h (in Germany), we arrive naturally at a time for one iteration of … (1 second per time-step)",
)
_EXACT = Source(
    cite="M. Schreckenberg, A. Schadschneider, K. Nagel and N. Ito, “Discrete stochastic models for traffic flow” "
    "(1994), eq. (5.11)",
    url="https://arxiv.org/abs/cond-mat/9412045",
    quote="Therefore the flow is finally given by f(p, c) = qP(1, 0) = (1 − √(1 − 4qc(1 − c)))/2.",
)
_SHIFTED = Source(
    cite=f"{_NASCH}, §2",
    url=_URL_NASCH,
    quote="Without this randomness, every initial configuration of vehicles and corresponding velocities reaches very "
    "quickly a stationary pattern which is shifted backwards (i.e. opposite the vehicle motion) one site per time step.",
)
_HOLES = Source(
    cite="D. Chowdhury, L. Santen and A. Schadschneider, “Statistical Physics of Vehicular Traffic and Some Related "
    "Systems” (2000), §8.3",
    url="https://arxiv.org/abs/cond-mat/0007053",
    quote="J ≃ (1 − p)(1 − c) as flow is determined by holes moving backwards at a speed 1 − p.",
)
_RING = Source(
    cite="Y. Sugiyama and others, “Traffic jams without bottlenecks—experimental evidence for the physical mechanism "
    "of the formation of a jam”, New J. Phys. 10 (2008) 033001, p. 5",
    url="https://doi.org/10.1088/1367-2630/10/3/033001",
    quote="the cluster itself travels backward with a velocity of roughly 20 km h⁻¹—the common value of the velocity "
    "of a jam measured on real highways",
)


def _setting(cars: int, dawdle_percent: int, top: int = 5, brakes: str = "no") -> dict[str, float | str]:
    """What the page's "Set it up" sets; ``brakes`` lets the marked car stop once at the start."""
    return {"cars": cars, "dawdle_percent": dawdle_percent, "top": top, "brakes": brakes}


def _after_one_stop(cars: int, seconds: int) -> list[engine.Traffic]:
    """Nobody dawdles; the first car stops once, and the seconds that follow."""
    road = engine.Road(cars, 0.0)
    out = [engine.step(road, engine.start(road), engine.EXHIBIT_SEED, brakes=0)]
    for _ in range(seconds):
        out.append(engine.step(road, out[-1], engine.EXHIBIT_SEED))
    return out


def _most_that_recover() -> int:
    """The most cars that are all back at the top speed ten minutes after one of them stopped."""
    cars = engine.LEAST_CARS
    while min(_after_one_stop(cars + 1, 600)[-1].speeds) == engine.MOST_TOP:
        cars += 1
    return cars


def _stop_runs_back_kmh() -> float:
    """How far back the standing car of a ring of 24 is a minute later, by the place where it stands."""
    run = _after_one_stop(24, 60)
    at = [traffic.places[traffic.speeds.index(0)] for traffic in run]
    back = sum((before - after) % engine.CELLS for before, after in pairwise(at))
    return back / 60 * engine.CELL_M / engine.STEP_S * 3.6


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="",
        # 1/(5 + 1), so 20 of the ring's 120 cells.
        expected=lambda: 1 / (5 + 1),
        measured=lambda: _most_that_recover() / engine.CELLS,
        tolerance=1e-9,
        sources=(_EDGE,),
        setting=_setting(20, 0, brakes="yes"),
    ),
    Case(
        key="crowded",
        unit="/h",
        # 40 cars on 120 cells: min(5/3, 1 − 1/3) of a car a second.
        expected=lambda: min(5 * 40 / 120, 1 - 40 / 120) * 3600,
        measured=lambda: engine.long_run(engine.Road(40, 0.0)).per_hour,
        tolerance=1e-9,
        sources=(_FLOW,),
        setting=_setting(40, 0),
    ),
    Case(
        key="coasting",
        unit="km/h",
        expected=lambda: 120.0,
        measured=lambda: engine.long_run(engine.Road(5, 0.5)).speed_kmh,
        # "About 120": 4.5 cells of 7.5 m a second are 121.5.
        tolerance=0.02,
        sources=(_COASTING,),
        setting=_setting(5, 50),
    ),
    Case(
        key="exact",
        unit="/h",
        # q = 1 − p = 0.5, c = 60/120: (1 − √0.5)/2 = 0.14645 of a car a second.
        expected=lambda: (1 - math.sqrt(1 - 4 * 0.5 * 0.5 * (1 - 0.5))) / 2 * 3600,
        measured=lambda: engine.long_run(engine.Road(60, 0.5, 1)).per_hour,
        # A run by chance on a ring of 120 cells, against an endless road.
        tolerance=0.02,
        sources=(_EXACT,),
        setting=_setting(60, 50, 1),
    ),
    Case(
        key="stop",
        unit="km/h",
        # One cell of 7.5 m a second.
        expected=lambda: 7.5 * 3.6,
        measured=_stop_runs_back_kmh,
        tolerance=1e-9,
        sources=(_SHIFTED,),
        setting=_setting(24, 0, brakes="yes"),
    ),
    Case(
        key="ring",
        unit="km/h",
        expected=lambda: 20.0,
        measured=lambda: engine.jam_kmh(0.3),
        # "Roughly 20" on the ring, and the model's drivers dawdle by choice of the page.
        tolerance=0.1,
        sources=(_RING, _HOLES),
        setting=_setting(20, 30),
    ),
)
