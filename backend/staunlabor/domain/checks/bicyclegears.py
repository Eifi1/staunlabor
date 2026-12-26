"""The right gear, checked: the lowest gear's metres a turn against Wikipedia's rule; the whole range against its table's
428 %; the legs' best cadence at the heaviest effort that can be held, against Dunst and colleagues' 82 ± 3 rpm; the
speeds of Wikipedia's worked example, on the flat and at 7 %; and the force on the pedal against the road's own, solved
by halving (derived).

The task named Wikipedia's "Bicycle gearing" and "Cadence (cycling)"; both were read, and Dunst, Hesse and Ueberschär
(2024) in full (Europe PMC, PMC11027132). Lucía and colleagues (2001) was read as its abstract only. The expected values
are the sources' numbers worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bicycle_gearing as engine

_URL_GEARS = "https://en.wikipedia.org/wiki/Bicycle_gearing"
_URL_ROAD = "https://en.wikipedia.org/wiki/Bicycle_performance"
_URL_LEGS = "https://doi.org/10.3389/fphys.2024.1343601"
_CITE_LEGS = "A. K. Dunst, C. Hesse, O. Ueberschär, Frontiers in Physiology 15, 1343601 (2024)"

_RULE = Source(
    cite="Wikipedia, “Bicycle gearing”, §Methods",
    url=_URL_GEARS,
    quote="Metres of development = Circumference of drive wheel in metres × (number of teeth in front chainring / "
    "number of teeth in rear sprocket).",
)
_WHEEL = Source(
    cite="Wikipedia, “Bicycle gearing”, §Methods",
    url=_URL_GEARS,
    quote='A 700c "standard" wheel has a 622 mm rim diameter. The final wheel diameter depends on the specific tire '
    "but will be approximately 622 mm plus twice the tire width.",
)
_RANGE = Source(
    cite="Wikipedia, “Bicycle gearing”, §Gearing range, table",
    url=_URL_GEARS,
    quote="428% … road 2 chainring derailleur setup (2×10, 50-34 × 11-32) … 13",
)
_MLSS = Source(
    cite=_CITE_LEGS + ", abstract",
    url=_URL_LEGS,
    quote="Optimal cadence increased sigmoidally across all parameters, ranging from 66.18 ± 3.00 rpm at LT1, "
    "76.01 ± 3.36 rpm at FATmax, 82.24 ± 2.59 rpm at MLSS, culminating at 84.49 ± 2.66 rpm at V̇O2max",
)
_POWERS = Source(
    cite=_CITE_LEGS + ", §3.3",
    url=_URL_LEGS,
    quote="Power outputs at LT1, FATmax, MLSS, and V̇O2max were 110 ± 30 W, 175 ± 49 W, 278 ± 54 W, and 392 ± 45 W, "
    "respectively, at a pedaling rate of 90 rpm.",
)
_LINE = Source(
    cite=_CITE_LEGS + ", §2.7",
    url=_URL_LEGS,
    quote="In each case, the following linear function: F(v) = a·PR + b, (6) approximates the relationship between mean "
    "pedal force F (N) and cadence PR (rpm) as specific movement velocity.",
)
_EXAMPLE = Source(
    cite="Wikipedia, “Bicycle performance”, §Total power",
    url=_URL_ROAD,
    quote="175 W for a 90 kg bike + rider to go 9 m/s (32 km/h or 20 mph) on the flat (76% of effort to overcome "
    "aerodynamic drag), or 2.6 m/s (9.4 km/h or 5.8 mph) on a 7% grade (2.1% of effort to overcome aerodynamic drag).",
)
_CHAIN = Source(
    cite="Wikipedia, “Bicycle gearing”, §Efficiency, table (Kyle and Berto, 2001)",
    url=_URL_GEARS,
    quote="Average efficiency at 150 W … Derailleurs … 93–95%",
)
_GAIN = Source(
    cite="Wikipedia, “Bicycle gearing”, §Methods",
    url=_URL_GEARS,
    quote="Gain ratio is the ratio between the distance travelled by the bicycle and the distance travelled by a pedal, "
    "and is a pure number, independent of any units of measurement.",
)

#: The oxygen uptake of 278 W at 90 rpm by the source's Table 2, 11.66 ml/min a watt over 624.82 ml/min: 3.87 l/min.
_MLSS_L = (11.66 * 278 + 624.82) / 1000
#: The effort whose best is 186 W, so that 175 W reach the wheel: the source's example counts no loss in the chain.
_EXAMPLE_L = 2.56


def _setup(**values: float) -> engine.Setup:
    return engine.Setup(**{**_PAGE, **values})  # type: ignore[arg-type]


_PAGE: dict[str, float] = {"slope_pct": 5.0, "oxygen_l": 2.5, "mass_kg": 80.0, "ring": 50, "sprocket": 22}


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {key: float(value) for key, value in {**_PAGE, **values}.items()}


def _chosen(setup: engine.Setup) -> engine.Ride:
    shown = engine.figures(setup)
    return shown.rides[shown.chosen]


def _range() -> float:
    rides = engine.figures(_setup()).rides
    return 100 * rides[-1].development_m / rides[0].development_m


def _pedal_by_hand() -> float:
    """The force on the pedal in 34/25 at 5 %, 80 kg and 2.5 l/min: the speed at which the legs' power, off the line
    through the source's three cadences, less 6 %, is the road's, found by halving; there the road's force, the
    chain's loss added, times the bicycle's way over the pedal's."""
    points = [(60, (2500 - 274.11) / 12.43), (90, (2500 - 624.82) / 11.66), (120, (2500 - 1155.98) / 11.27)]
    forces = [watts / rpm for rpm, watts in points]
    slope = sum((rpm - 90) * f for (rpm, _), f in zip(points, forces, strict=True)) / 1800
    middle = sum(forces) / 3
    turn_m = math.pi * 0.672 * 34 / 25
    angle = math.atan(0.05)

    def road(v: float) -> float:
        pull = 80 * 9.80665 * (math.sin(angle) + 0.005 * math.cos(angle))
        return pull + 0.5 * 1.225 * 0.3 * v * v

    low, high = 0.1, 20.0
    for _ in range(100):
        v = (low + high) / 2
        rpm = 60 * v / turn_m
        spare = 0.94 * rpm * (middle + slope * (rpm - 90)) - road(v) * v
        low, high = (v, high) if spare > 0 else (low, v)
    return road(low) / 0.94 * turn_m / (2 * math.pi * 0.17)


CASES: tuple[Case, ...] = (
    Case(
        key="lowest",
        unit="m",
        # π · (0.622 + 2 · 0.025) · 34/32 = 2.243 m.
        expected=lambda: math.pi * (0.622 + 2 * 0.025) * 34 / 32,
        measured=lambda: _chosen(_setup(ring=34, sprocket=32)).development_m,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_RULE, _WHEEL),
        setting=_setting(ring=34, sprocket=32),
    ),
    Case(
        key="range",
        unit="%",
        expected=lambda: 428.0,
        measured=_range,
        # 427.8 %, printed to the whole per cent: half of one in 428.
        tolerance=0.5 / 428,
        sources=(_RANGE,),
        setting=_setting(ring=50, sprocket=11),
    ),
    Case(
        key="optimum",
        unit="1/min",
        expected=lambda: 82.24,
        measured=lambda: engine.figures(_setup(oxygen_l=_MLSS_L)).legs.best_rpm,
        # The scatter between the riders, ± 2.59 rpm: the page takes their mean lines, the study each rider's own.
        tolerance=2.59 / 82.24,
        sources=(_MLSS, _POWERS, _LINE),
        setting=_setting(oxygen_l=_MLSS_L),
    ),
    Case(
        key="flat",
        unit="km/h",
        # 9 m/s.
        expected=lambda: 9 * 3.6,
        measured=lambda: _chosen(_setup(slope_pct=0, oxygen_l=_EXAMPLE_L, mass_kg=90, sprocket=15)).speed_kmh,
        # The example prints one digit and does not name its coefficients.
        tolerance=0.02,
        sources=(_EXAMPLE, _CHAIN),
        setting=_setting(slope_pct=0, oxygen_l=_EXAMPLE_L, mass_kg=90, sprocket=15),
    ),
    Case(
        key="climb",
        unit="km/h",
        # 2.6 m/s.
        expected=lambda: 2.6 * 3.6,
        measured=lambda: _chosen(_setup(slope_pct=7, oxygen_l=_EXAMPLE_L, mass_kg=90, ring=34, sprocket=32)).speed_kmh,
        # 2.6 m/s is printed to 0.05, a fiftieth.
        tolerance=0.02,
        sources=(_EXAMPLE, _CHAIN),
        setting=_setting(slope_pct=7, oxygen_l=_EXAMPLE_L, mass_kg=90, ring=34, sprocket=32),
    ),
    Case(
        key="pedal",
        unit="N",
        expected=_pedal_by_hand,
        measured=lambda: _chosen(_setup(ring=34, sprocket=25)).pedal_n,
        # Halving against the closed form: rounding only.
        tolerance=1e-9,
        sources=(_GAIN, _LINE, _CHAIN),
        derived=True,
        setting=_setting(ring=34, sprocket=25),
    ),
)
