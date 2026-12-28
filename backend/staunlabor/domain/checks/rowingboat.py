"""The boat that is fastest while nobody pulls, checked: how the swing divides between crew and hull (Dudhia); how far a hull's speed
scatters in a race (Leão and others); what the unevenness takes of the power and of the speed (Kleshnev's measurements); and, derived,
how much the crew's way back puts on the hull's speed."""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rowing_surge as engine

_MASSES = Source(
    cite="A. Dudhia, “Basic Physics of Rowing” (University of Oxford), section 4, “Centre of Mass”",
    url="https://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/basics.html",
    quote="If the crew move sternwards at vc=0.2 m/s, the boat will move bowwards at an extra 0.8 m/s.",
)
_RACE = Source(
    cite="J. Leão and others, “Intracycle Velocity Variation During a Single-Sculling 2000 m Rowing Competition”, Sensors 25 (2025) "
    "4696, abstract",
    url="https://doi.org/10.3390/s25154696",
    quote="(15.40 ± 0.81 vs. 13.36 ± 0.88 km/h, d = 0.84; 21.39 ± 1.68 vs. 18.77 ± 1.52 km/h, d = 1.61; 11.15 ± 1.81 vs. "
    "9.03 ± 0.85 km/h, d = 1.45; 7.68 ± 0.32 vs. 6.89 ± 0.97 m, d = 0.69; 14.13 ± 2.02 vs. 11.64 ± 1.93%, d = 2.06;",
)
_CITE = "V. Kleshnev, “Propulsive efficiency of rowing”, ISBS Conference Proceedings (1999)"
_EFFICIENCY = "https://ojs.ub.uni-konstanz.de/cpa/article/view/4054"
_WASTE = Source(
    cite=f"{_CITE}, table 2, “Mechanical Efficiency of Rowing in Different Boat Types”",
    url=_EFFICIENCY,
    quote="Boat type: Single … Boat Efficiency (%) 93.8 ± 0.8 %",
)
_RATES = Source(
    cite=_CITE,
    url=_EFFICIENCY,
    quote="On average, about 1.4% of velocity was lost at a rate of 20 min-1 because of this factor and about 2.4% at 40 min-1.",
)

_PAGE = engine.Setup()
_DUDHIA = engine.Setup(crew_kg=80.0, hull_kg=20.0)
_RACED = engine.Setup(rate=33.65, speed_m_s=15.4 / 3.6)
#: The mean of Kleshnev's three trials, 23.3, 29.6 and 35.8 strokes a minute.
_TRIALS = engine.Setup(rate=29.6)
_SLOW = engine.Setup(rate=20.0)
_FAST = engine.Setup(rate=40.0)


def _figures(s: engine.Setup) -> engine.Figures:
    return engine.figures(s, engine.run(s))


def _shared() -> float:
    """How many times as much as the crew's the hull's speed departs from that of both, a third of the way through the return."""
    r = engine.run(_DUDHIA)
    then = engine.at(r, r.drive_s + (r.moments[-1].t_s - r.drive_s) / 3)
    return (then.hull_m_s - then.both_m_s) / (then.both_m_s - then.crew_m_s)


CASES: tuple[Case, ...] = (
    Case(
        key="ratio",
        unit="",
        expected=lambda: 0.8 / 0.2,
        measured=_shared,
        tolerance=1e-9,
        sources=(_MASSES,),
        setting=dict(asdict(_DUDHIA)),
    ),
    Case(
        key="scatter",
        unit="%",
        expected=lambda: 14.13,
        measured=lambda: _figures(_RACED).scatter_pct,
        # The rowers differ by ± 2.02 %, a seventh of it.
        tolerance=0.143,
        sources=(_RACE,),
        setting=dict(asdict(_RACED)),
    ),
    Case(
        key="waste",
        unit="%",
        expected=lambda: 100 - 93.8,
        measured=lambda: _figures(_TRIALS).waste_pct,
        # The boats differ by ± 0.8 %, an eighth of it, and how fast they went is not given.
        tolerance=0.2,
        sources=(_WASTE,),
        setting=dict(asdict(_TRIALS)),
    ),
    Case(
        key="slow",
        unit="%",
        expected=lambda: 1.4,
        measured=lambda: _figures(_SLOW).loss_pct,
        # A mean over boats from the single to the eight.
        tolerance=0.15,
        sources=(_RATES,),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="fast",
        unit="%",
        expected=lambda: 2.4,
        measured=lambda: _figures(_FAST).loss_pct,
        tolerance=0.15,
        sources=(_RATES,),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="surge",
        unit="m/s",
        # Half a metre in the 60 % of a stroke between two pulls, twice that pace at its quickest, by the crew's share of the mass.
        expected=lambda: 84 / 98 * 2 * 0.5 / (0.6 * 60 / 34),
        measured=lambda: _figures(_PAGE).surge_m_s,
        tolerance=1e-9,
        sources=(_MASSES,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
