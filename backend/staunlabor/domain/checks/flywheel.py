"""Power kept in a wheel, checked: a train's energy against the figure Wikipedia
gives for a wheel that starts one; what a kilogram of steel and of carbon
composite holds as it tears, by the shape factor and the table of strengths; the
rim speed of the gyrobus's disc; the ring that would take the whole stop (derived);
and the speed after a round trip through the wheel (derived).

Read on 2026-12-24: Wikipedia's "Flywheel energy storage", "Flywheel", "Specific
strength", "Cylinder stress", "Gyrobus" (English and German). Not read: the
articles and data sheets those pages cite.

The expected values are the sources' formulas worked by hand from the page's
settings; none is the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flywheel_store as engine

_CITE_FES = "Wikipedia, “Flywheel energy storage”"
_URL_FES = "https://en.wikipedia.org/wiki/Flywheel_energy_storage"

_TRAIN = Source(
    cite=f"{_CITE_FES}, §Rail electrification",
    url=_URL_FES,
    quote="each 100 kW (130 hp) unit can store 11 megajoules (3.1 kWh) of re-usable energy, approximately enough to "
    "accelerate a weight of 200 metric tons (220 short tons; 197 long tons) from zero to 38 km/h (24 mph).",
)
_SHAPE = Source(
    cite=f"{_CITE_FES}, §Specific energy and §Geometry (shape factor)",
    url=_URL_FES,
    quote="E/m = K(σ/ρ) … A thin cylinder has a shape factor of K = 0.5.",
)
_STRENGTH = Source(
    cite="Wikipedia, “Specific strength”, §Examples (table: tensile strength in MPa, density in g/cm³)",
    url="https://en.wikipedia.org/wiki/Specific_strength",
    quote="Stainless steel (304) 505 8.00 … Carbon–epoxy composite 1240 1.58",
)
_BUS = Source(
    cite="Wikipedia (Deutsch), “Gyrobus”, §Vor- und Nachteile",
    url="https://de.wikipedia.org/wiki/Gyrobus",
    quote="So beträgt die Umfangsgeschwindigkeit einer Scheibe mit 1,6 Metern Durchmesser bei 3000 Umdrehungen pro "
    "Minute etwa 900 km/h.",
)
_ROUND_TRIP = Source(
    cite=f"{_CITE_FES}, §Energy storage efficiency",
    url=_URL_FES,
    quote="Conversely, flywheels with magnetic bearings and high vacuum can maintain 97% mechanical efficiency, and "
    "85% round trip efficiency.",
)

#: ½ · 200 000 kg · (38/3.6 m/s)² = 11.142 MJ.
_TRAIN_J = 0.5 * 200_000 * (38 / 3.6) ** 2


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "material": "steel",
        "ring_kg": 100.0,
        "radius_m": 0.4,
        "tension": 0.5,
        "train_t": 200.0,
        "speed_kmh": 38.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="train",
        unit="MJ",
        expected=lambda: 11.0,
        measured=lambda: engine.figures(engine.Setup()).train_j / 1e6,
        # The source rounds to 11 and says "approximately"; the formula gives 11.14.
        tolerance=0.02,
        sources=(_TRAIN,),
        setting=_setting(),
    ),
    Case(
        key="steel",
        unit="kJ/kg",
        # 0.5 · 505 MPa/8000 kg/m³ = 31.56 kJ/kg.
        expected=lambda: 0.5 * 505e6 / 8000 / 1000,
        measured=lambda: engine.burst_j_kg("steel") / 1000,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_SHAPE, _STRENGTH),
        setting=_setting(tension=1.0),
    ),
    Case(
        key="carbon",
        unit="kJ/kg",
        # 0.5 · 1240 MPa/1580 kg/m³ = 392.4 kJ/kg.
        expected=lambda: 0.5 * 1240e6 / 1580 / 1000,
        measured=lambda: engine.burst_j_kg("carbon") / 1000,
        tolerance=1e-9,
        sources=(_SHAPE, _STRENGTH),
        setting=_setting(material="carbon", tension=1.0),
    ),
    Case(
        key="bus",
        unit="km/h",
        expected=lambda: 900.0,
        # The rim that turns 3000 times a minute at 0.8 m.
        measured=lambda: 3.6 * 3000 / engine.rpm(1.0, 0.8),
        # The source says "etwa 900"; π · 1.6 m · 50/s is 904.8 km/h.
        tolerance=0.01,
        sources=(_BUS,),
        setting=_setting(radius_m=0.8, tension=1.0),
    ),
    Case(
        key="whole",
        unit="kg",
        # √0.85 · 11.142 MJ/(½ · 31.56 kJ/kg) = 650.9 kg.
        expected=lambda: math.sqrt(0.85) * _TRAIN_J / (0.5 * 0.5 * 505e6 / 8000),
        measured=lambda: engine.figures(engine.Setup()).needed_kg,
        tolerance=1e-9,
        sources=(_SHAPE, _STRENGTH, _ROUND_TRIP),
        derived=True,
        setting=_setting(ring_kg=651.0),
    ),
    Case(
        key="back",
        unit="km/h",
        # 38 · √0.85 = 35.03.
        expected=lambda: 38 * math.sqrt(0.85),
        measured=lambda: 3.6 * engine.moment(engine.Setup(material="carbon"), 100.0).speed_m_s,
        tolerance=1e-9,
        sources=(_ROUND_TRIP,),
        derived=True,
        setting=_setting(material="carbon"),
    ),
)
