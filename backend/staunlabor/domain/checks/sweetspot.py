"""The struck rod, checked: the textbook's two thirds, and what R. Cross
reckoned and measured on his wooden beam (*Am. J. Phys.* 72, 622, 2004) — the
centre of percussion for a place 2 cm from the end, the throw of that place,
the node of the free beam, and, with half a kilogram of hand on it, the centre
of percussion and the pitch.

Two of his numbers are measurements (15.8 cm, 171 Hz) and are held as such, with
a few per cent of room; the free beam's 193 Hz are the engine's own input and
no check. The expected values are the source's or its formulas worked by hand,
never the engine's.

There is no time loop to check: the page draws the browser port
(``simulate/sweetspot.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import percussion_centre as engine

_CROSS = "https://doi.org/10.1119/1.1634965"
_CITE = "R. Cross, “Center of percussion of hand-held implements”, Am. J. Phys. 72, 622–630 (2004)"

_THIRDS = Source(
    cite="Wikipedia, “Center of percussion”, §Uniform beam",
    url="https://en.wikipedia.org/wiki/Center_of_percussion",
    quote="It follows that the CP is 2/3 of the length of the uniform beam L from the pivoted end.",
)
_DISK = Source(
    cite=f"{_CITE}, §III",
    url=_CROSS,
    quote="The COP for rotation about an axis through the disk at 2 cm is located 23.3 cm from the opposite end of "
    "the beam.",
)
_BEAM = Source(
    cite=f"{_CITE}, §II",
    url=_CROSS,
    quote="The beam was 72 cm long, 40 mm wide, and 19 mm thick, and its mass was 328 g.",
)
_THROW = Source(
    cite=f"{_CITE}, eq. (4)",
    url=_CROSS,
    quote="If the beam is initially at rest, then v is given by v = (1/M_b − Ab/I_0) ∫ F dt.",
)
_NODE = Source(
    cite=f"{_CITE}, §III",
    url=_CROSS,
    quote="In the present experiment, the only mode of significance for the impact of a tennis ball on the beam was "
    "the fundamental mode at 193 Hz. This mode has two nodes, located 15.8 cm from each end of the beam when the "
    "beam is freely supported.",
)
_HAND = Source(
    cite=f"{_CITE}, §V.B",
    url=_CROSS,
    quote="If M_h = 0.5 kg, then the center of mass shifts by a distance x = 0.175 m to a point located a distance "
    "h = 0.185 m from the end of the handle, and I_c.m. increases to 0.0309 kg m². In this case, b = 0.20 m from "
    "Eq. (13) and the COP is 0.33 m from the free end of the beam.",
)
_HELD = Source(
    cite=f"{_CITE}, §IV",
    url=_CROSS,
    quote="Beam vibrations are strongly damped by the hand and the vibration frequency is reduced from 193 to 171 Hz.",
)


def _setting(r: engine.Rod) -> dict[str, float | str]:
    return {key: float(value) for key, value in asdict(r).items()}


_END = engine.Rod(grip_m=0.0, hit_m=0.48)
_TIP = engine.Rod(hit_m=0.72)
_FREE = engine.Rod(hit_m=0.4871)
_STILL = engine.Rod(hit_m=0.5586)
_WRIST = engine.Rod(weight_kg=0.5, weight_at_m=0.07, grip_m=0.0, hit_m=0.3863)
_HELD_ROD = engine.Rod(weight_kg=0.5, weight_at_m=0.07)


def _percussion_cm(r: engine.Rod) -> float:
    at = engine.percussion_m(r)
    assert at is not None
    return 100 * at


CASES: tuple[Case, ...] = (
    Case(
        key="two_thirds",
        unit="cm",
        # 2/3 · 72 cm.
        expected=lambda: 48.0,
        measured=lambda: _percussion_cm(_END),
        tolerance=1e-12,
        sources=(_THIRDS,),
        setting=_setting(_END),
    ),
    Case(
        key="two_cm",
        unit="cm",
        # 72 cm − 23.3 cm from the other end.
        expected=lambda: 72 - 23.3,
        measured=lambda: _percussion_cm(_FREE),
        # The source has three figures.
        tolerance=2e-3,
        sources=(_DISK,),
        setting=_setting(_FREE),
    ),
    Case(
        key="thrown",
        unit="m/s",
        # 1/0.328 − 0.34 · 0.36/(0.328 · 0.72²/12), for a blow of 1 N·s.
        expected=lambda: 1 / 0.328 - 0.34 * 0.36 / (0.328 * 0.72**2 / 12),
        measured=lambda: engine.figures(_TIP).jolt_m_s,
        tolerance=1e-12,
        sources=(_THROW, _BEAM),
        setting=_setting(_TIP),
    ),
    Case(
        key="node",
        unit="cm",
        # Measured, from the free end.
        expected=lambda: 15.8,
        measured=lambda: 100 * (_STILL.length_m - engine.figures(_STILL).node_m),
        # A measured place against the ideal thin beam's 0.2242 of the length.
        tolerance=3e-2,
        sources=(_NODE,),
        setting=_setting(_STILL),
    ),
    Case(
        key="hand",
        unit="cm",
        # From the free end, as the source reckons it with 0.5 kg of hand 7 cm from the end.
        expected=lambda: 33.0,
        measured=lambda: 100 * _WRIST.length_m - _percussion_cm(_WRIST),
        # The source rounds on the way to two figures.
        tolerance=2e-2,
        sources=(_HAND,),
        setting=_setting(_WRIST),
    ),
    Case(
        key="held_pitch",
        unit="Hz",
        # Measured with a real hand; the model has a point of 0.5 kg in its place.
        expected=lambda: 171.0,
        measured=lambda: engine.figures(_HELD_ROD).buzz_hz,
        tolerance=4e-2,
        sources=(_HELD, _NODE),
        setting=_setting(_HELD_ROD),
    ),
)
