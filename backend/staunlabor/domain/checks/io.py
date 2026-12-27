"""The kneaded moon's checks: the length of a lap, how far the distance to Jupiter swings, the heat against the heat
measured and against another way of writing the formula, the tide at Europa's distance, and how long the ellipse would last.

The expected values are the sources' own or worked out here from their formulas, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import io_tides as engine

_LAP = Source(
    cite="Wikipedia, “Io (moon)”, the table's “Orbital period”",
    url="https://en.wikipedia.org/wiki/Io_(moon)",
    quote="1.769 d (42.459 h)",
)
_PARK = Source(
    cite="R. S. Park et al., “Io's tidal response precludes a shallow magma ocean”, Nature 638, 69 (2025), §Main",
    url="https://doi.org/10.1038/s41586-024-08442-5",
    quote="Owing to Io’s eccentric orbit, its distance from Jupiter varies by about 3,500 km, leading to variations in "
    "Jupiter’s gravitational pull.",
)
_LOSS = Source(
    cite="R. S. Park et al., Nature 638, 69 (2025), §Measuring Io's tidal response",
    url="https://doi.org/10.1038/s41586-024-08442-5",
    quote="we have recovered Re(k2) = 0.125 ± 0.047 (1σ) and Q = 11.4 ± 3.6 (1σ), yielding |k2|/Q = −Im(k2) = 0.0109 ± "
    "0.0054 (1σ)",
)
_MEASURED = Source(
    cite="G. Tobie et al., “Tidal Deformation and Dissipation Processes in Icy Worlds”, Space Science Reviews 221, 6 (2025)",
    url="https://doi.org/10.1007/s11214-025-01136-y",
    quote="On Io, both thermal emission and astrometric data indicate a total dissipated power ranging between 65 and 125 TW",
)
_OTHER = Source(
    cite="G. Tobie et al., Space Science Reviews 221, 6 (2025), eq. (10)",
    url="https://doi.org/10.1007/s11214-025-01136-y",
    quote="the global dissipated power, Ptide, is then directly related to the imaginary part of the Love number, Im(k2)",
)
_QUARTER = Source(
    cite="Wikipedia, “Tidal heating”, §Moons of giant planets",
    url="https://en.wikipedia.org/wiki/Tidal_heating",
    quote="tidal force falls off with the cube of distance and is only a quarter as strong at Europa",
)
_FORMULA = Source(
    cite="Wikipedia, “Tidal heating”, §Formula",
    url="https://en.wikipedia.org/wiki/Tidal_heating",
    quote="The tidal heating rate … in a satellite that is spin-synchronous, coplanar (I=0), and has an eccentric orbit is "
    "given by: Ė = −Im(k₂) (21/2) G M_h² R⁵ n e² / a⁶",
)

_IO = {"distance_km": 421_800.0, "eccentricity": 0.0041, "loss": 0.0109}


def _other_form() -> float:
    """P = (21/2)·(k₂/Q)·(ω·R)⁵·e²/G, with ω from the measured lap, TW."""
    omega = 2 * math.pi / (42.459 * 3600)
    return 21 / 2 * 0.0109 * (omega * 1821.5e3) ** 5 * 0.0041**2 / 6.6743e-11 / 1e12


def _lasts_years() -> float:
    """Twice the energy the orbit gives off until it is a circle of the same angular momentum, over the heat."""
    pull = 6.6743e-11 * 1.898125e27 * 8.9296e22
    a = 421.8e6
    lost = pull / 2 * (1 / (a * (1 - 0.0041**2)) - 1 / a)
    motion = math.sqrt(6.6743e-11 * (1.898125e27 + 8.9296e22) / a**3)
    heat = 21 / 2 * 0.0109 * 6.6743e-11 * 1.898125e27**2 * 1821.5e3**5 * motion * 0.0041**2 / a**6
    return 2 * lost / heat / (365.25 * 86_400)


def _quarter() -> float:
    at = {key: engine.figures(engine.Moon(distance_km=km)).rise_m for key, km in engine.PLACES_KM.items()}
    return at["europa"] / at["io"]


CASES: tuple[Case, ...] = (
    Case(
        key="lap",
        unit="h",
        expected=lambda: 42.459,
        # The page 42.478: Jupiter's belly pulls a little harder than a ball would.
        measured=lambda: engine.figures(engine.Moon()).lap_h,
        tolerance=0.001,
        sources=(_LAP,),
        setting=_IO,
    ),
    Case(
        key="swing",
        unit="km",
        expected=lambda: 3500.0,
        # The page 3459; the source rounds.
        measured=lambda: engine.figures(engine.Moon()).swing_km,
        tolerance=0.02,
        sources=(_PARK,),
        setting=_IO,
    ),
    Case(
        key="measured",
        unit="TW",
        # The middle of the source's 65 to 125 TW.
        expected=lambda: 95.0,
        # The page 67.7, inside the source's range.
        measured=lambda: engine.figures(engine.Moon()).heat_tw,
        # The source's range is a third to either side; k₂/Q alone is known to a half.
        tolerance=0.32,
        sources=(_MEASURED, _LOSS),
        setting=_IO,
    ),
    Case(
        key="other_form",
        unit="TW",
        # 67.84.
        expected=_other_form,
        measured=lambda: engine.figures(engine.Moon()).heat_tw,
        # The lap goes in with its fifth power: 0.04 per cent of it make 0.2.
        tolerance=0.003,
        sources=(_OTHER, _LAP, _LOSS),
        setting=_IO,
    ),
    Case(
        key="quarter",
        unit="1",
        expected=lambda: 0.25,
        # The page 0.248; the source rounds.
        measured=_quarter,
        tolerance=0.01,
        sources=(_QUARTER,),
        setting={**_IO, "distance_km": 671_100.0},
    ),
    Case(
        key="lasts",
        unit="a",
        # 211 089 years.
        expected=_lasts_years,
        measured=lambda: engine.figures(engine.Moon()).fade_years,
        # The page keeps the lowest power of e alone: 1.7e-5 apart.
        tolerance=0.0001,
        sources=(_FORMULA,),
        derived=True,
        setting={**_IO, "lives": 1.0},
    ),
)
