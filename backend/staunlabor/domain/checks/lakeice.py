"""The lake's whistle, checked: the thickness of the ice read from the tone a crack ends on, against the paper's two
worked recordings and three thicknesses drilled beside a microphone; and by how much that tone is ahead of the bang (derived).

Read on 2026-12-25: Romeyn and others 2021 whole; the data set's event table and its four notes whole; of the paper that
belongs to it (Romeyn and Hanssen 2023, open access, its sites not to be reached from here) only the abstract. The tones of the
drilled thicknesses are the medians of the table's ``AirCoupledFlexuralWaveFrequency_Hz``, taken here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import singing_ice as engine

_PAPER = (
    "R. Romeyn, A. Hanssen, B. O. Ruud, T. A. Johansen, “Sea ice thickness from air-coupled flexural waves”, "
    "The Cryosphere 15, 2939 (2021)"
)
_PAPER_URL = "https://doi.org/10.5194/tc-15-2939-2021"
_DATA = (
    "R. Romeyn, “Replication Data for Microphone recording of flexural waves for estimation of lake ice thickness”, "
    "DataverseNO (2023)"
)
_DATA_URL = "https://doi.org/10.18710/C2ONEX"

_FILM = Source(
    cite=f"{_PAPER}, §6",
    url=_PAPER_URL,
    quote="The frequency of the strong monochromatic component corresponding to the air-coupled flexural wave is ∼ 725 Hz "
    "for the scene from 16 s to 33 s, as shown in Fig. 12. Using Eq. (15) we calculate that the ice was ∼ 4.3 cm thick, "
    "assuming Young’s modulus of 8.5 GPa, Poisson’s ratio of 0.33, water density of 1000 kg m−3, ice density of "
    "917 kg m−3, water depth of at least 0.3 m and sound speed of 329 m s−1",
)
_QUAKE = Source(
    cite=f"{_PAPER}, §6",
    url=_PAPER_URL,
    quote="The air-coupled flexural frequency of ∼ 195 Hz indicates the thickness was 16 cm, using the same physical "
    "properties for lake ice as introduced earlier.",
)
_AHEAD = Source(
    cite=f"{_PAPER}, §3.3",
    url=_PAPER_URL,
    quote="The air-coupled flexural waves arrive in advance of the air wave because the group velocity, ∂ω/∂k, is larger "
    "than the phase velocity for a given frequency",
)
_WITHIN = Source(
    cite="R. Romeyn, A. Hanssen, “Microphone recording of flexural waves for estimation of lake ice thickness”, Cold "
    "Regions Science and Technology 211, 103875 (2023), abstract",
    url="https://doi.org/10.1016/j.coldregions.2023.103875",
    quote="Ice thicknesses estimated from air-coupled flexural waves were typically within 5–10% of ice thickness measured "
    "in holes drilled in the vicinity of the microphone",
)


def _hole(lake: str, quote: str) -> Source:
    return Source(cite=f"{_DATA}, {lake}", url=_DATA_URL, quote=quote)


#: The model's own agreement is no better than the paper's: "typically within 5–10%".
_AS_PAPER = 0.10


def _read(tone_hz: float) -> float:
    return engine.read(tone_hz, 0.5).thickness_cm


def _median(lake: str, drilled_cm: float) -> float:
    return next(hz for name, cm, hz, _ in engine.HOLES if (name, cm) == (lake, drilled_cm))


def _lead_s(distance_m: float) -> float:
    """By hand, gravity left out: ``x = k·h`` from ``E·x³/(12(1 − σ²)ρ_w·c²) = 1 + 0.917·x``, the group's speed from it."""
    stiff = 8.5e9 / (12 * (1 - 0.33**2) * 1000 * 329**2)
    x = 1.0
    for _ in range(100):
        x = ((1 + 0.917 * x) / stiff) ** (1 / 3)
    group = 329 / 2 * (5 - 0.917 * x / (1 + 0.917 * x))
    return distance_m / 329 - distance_m / group


CASES: tuple[Case, ...] = (
    Case(
        key="film",
        unit="cm",
        expected=lambda: 4.3,
        measured=lambda: _read(725.0),
        # Both of the source's figures are rounded.
        tolerance=0.012,
        sources=(_FILM,),
        setting={"tone_hz": 725.0},
    ),
    Case(
        key="quake",
        unit="cm",
        expected=lambda: 16.0,
        measured=lambda: _read(195.0),
        tolerance=0.03,
        sources=(_QUAKE,),
        setting={"tone_hz": 195.0},
    ),
    Case(
        key="storvatnet",
        unit="cm",
        expected=lambda: 18.0,
        measured=lambda: _read(_median("storvatnet", 18.0)),
        tolerance=_AS_PAPER,
        sources=(
            _hole("Storvatnet, 28 November 2022", "Hole 1: 18cm Ice … Hole 2: 18cm Ice … Hole 3: 18cm Ice"),
            _WITHIN,
        ),
        setting={"tone_hz": 163.9},
    ),
    Case(
        key="langvannet",
        unit="cm",
        expected=lambda: 22.5,
        measured=lambda: _read(_median("langvannet", 22.5)),
        tolerance=_AS_PAPER,
        sources=(
            _hole("Langvannet, 23 November 2022", "Hole 2: 22.5cm ice … Hole 4: 22.5cm ice … Hole 5: 22.5cm ice"),
            _WITHIN,
        ),
        setting={"tone_hz": 129.5},
    ),
    Case(
        key="kraakskarvatnet",
        unit="cm",
        expected=lambda: 24.5,
        measured=lambda: _read(_median("kraakskarvatnet", 24.5)),
        tolerance=_AS_PAPER,
        sources=(_hole("Kråkskarvatnet, 2 December 2022", "Hole 1: 24.5cm ice (soft and wet at surface)"), _WITHIN),
        setting={"tone_hz": 131.7},
    ),
    Case(
        key="lead",
        unit="s",
        expected=lambda: _lead_s(100.0),
        measured=lambda: engine.figures(engine.Crack(distance_m=100.0)).steady_s,
        # By hand without gravity, which bends the ice's waves hardly at all: a few millionths.
        tolerance=1e-4,
        sources=(_AHEAD, _FILM),
        setting={"distance_m": 100.0, "thickness_cm": 10.0},
        derived=True,
    ),
)
