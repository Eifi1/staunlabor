"""The shot that brings the ball back, checked: the spin a cue gives above the
middle, the speed and the spin left after the way to the object ball, the speed
the cue ball keeps at the hit, how far the ball slides before it rolls, how far
from a ball without spin is, and how far the ball draws back.

All six stand in D. G. Alciatore's technical proofs, read as PDFs on 2026-12-24:
TP 4.1 for a ball on the cloth, TP B.8 for the whole draw shot, which takes its
hit from his TP A.5 and its cue from TP A.30. His formulas are two-dimensional;
they are written here on one line, his ``CB`` the cue ball, ``OB`` the object
ball, ``ω < 0`` backspin.

The distances with ``e = 1`` are his "perfect balls"; the page's 0.95 lies in the
range of his table of constants. The page's formula for the farthest way after
which the ball still turns round is derived and falls together with his distance
to a ball without spin at ``e = 1``; that is the case ``stun``.

The page draws the browser port (``simulate/cueball.ts``), held to this engine;
what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cue_ball as engine

_ALCIATORE = "D. G. Alciatore, The Illustrated Principles of Pool and Billiards, technical proof"
_URL_41 = "https://billiards.colostate.edu/technical_proofs/TP_4-1.pdf"
_URL_B8 = "https://billiards.colostate.edu/technical_proofs/new/TP_B-8.pdf"

_CUE = Source(
    cite=f"{_ALCIATORE} B.8, “Draw shot physics” (revised 7/10/2011)",
    url=_URL_B8,
    quote="From TP A.30, the CB speed (v) and spin (ω) resulting from cue speed vs and tip offset b, assuming a "
    "perfect tip, are: […] ω(vs, b) = (5/2)·v(vs, b)·b/R² Note - ω<0 implies backspin; ω>0 implies topspin or "
    "forward roll",
)
_DRAG = Source(
    cite=f"{_ALCIATORE} B.8, “Draw shot physics” (revised 7/10/2011)",
    url=_URL_B8,
    quote="From TP 4.1, the CB speed and spin change during drag over distance x on the way to the OB according to: "
    "v_drag(v, x, μs) = √(v² − 2·μs·g·x) ω_drag(v, ω, x, μs) = ω + 5/(2·R)·(v − √(v² − 2·μs·g·x))",
)
_HIT = Source(
    cite=f"{_ALCIATORE} B.8, “Draw shot physics” (revised 7/10/2011)",
    url=_URL_B8,
    quote="To account for ball inelasticity, from TP A.5 (Equation 7), v'' = (1 − e_b)/2·v'",
)
_CONSTANTS = Source(
    cite="D. G. Alciatore, “Pool Physics Property Constants”",
    url="https://billiards.colostate.edu/faq/physics/physical-properties/",
    quote="ball diameter: 2.25 in […] ball-ball coefficient of restitution (e): 0.92-0.98 ball-cloth coefficient of "
    "rolling resistance (μ): 0.005 – 0.015 ball-cloth coefficient of sliding friction (μ): 0.15-0.4 (typical value: "
    "0.2)",
)
_SKID = Source(
    cite=f"{_ALCIATORE} 4.1, “Distance required for stun and normal roll to develop” (revised 2/26/2014)",
    url=_URL_41,
    quote="And the total distance for sliding to stop and rolling to begin is: […] for a non-overspin shot (ω < v/R), "
    "d = 2/(49·μ·g)·(6·v² − 5·v·R·ω − (R·ω)²)",
)
_STUN = Source(
    cite=f"{_ALCIATORE} 4.1, “Distance required for stun and normal roll to develop” (revised 2/26/2014)",
    url=_URL_41,
    quote="So the distance for stun to develop (with ω<0) is: […] ds = 2·R·(−ω)/(5·μ·g)·(v − (−ω)·R/5)",
)
_DRAW = Source(
    cite=f"{_ALCIATORE} B.8, “Draw shot physics” (revised 7/10/2011)",
    url=_URL_B8,
    quote="d_roll(v, μr) = sign(v)·v²/(2·μr·g) […] Assuming perfect balls (v''=0, ω''=-ω'), d_draw = "
    "d_skid(0, ω', μs) + d_roll(v''', μr) […] v''' = v_skid(0, ω') […] v_skid(v, ω) = 5/7·v + 2/7·R·ω",
)

#: The sources' numbers by hand, not the engine's: the ball's radius, the cloth, standard gravity.
_R = 1.125 * 0.0254
_MU, _MU_ROLL, _G = 0.2, 0.01, 9.80665


def _spin(speed: float, height: float) -> float:
    """``ω = (5/2)·v·b/R²`` for a cue ``height`` radii above the middle."""
    return 5 / 2 * speed * (height * _R) / _R**2


def _left(speed: float, way: float) -> float:
    """``v_drag = √(v² − 2·μ·g·x)``."""
    return math.sqrt(speed**2 - 2 * _MU * _G * way)


def _spin_left(speed: float, spin: float, way: float) -> float:
    return spin + 5 / (2 * _R) * (speed - _left(speed, way))


def _stun() -> float:
    back = -_spin(3.0, -0.4)
    return 2 * _R * back / (5 * _MU * _G) * (3.0 - back * _R / 5)


def _skid() -> float:
    rim = _R * _spin(3.0, -0.4)
    return 2 / (49 * _MU * _G) * (6 * 3.0**2 - 5 * 3.0 * rim - rim**2)


def _draw() -> float:
    """Perfect balls: slid and rolled back from the hit after 0.6 m, behind it."""
    rim = _R * _spin_left(3.0, _spin(3.0, -0.4), 0.6)
    return -(2 / (49 * _MU * _G) * rim**2 + (2 / 7 * rim) ** 2 / (2 * _MU_ROLL * _G))


def _shot(**changes: float) -> engine.Shot:
    return engine.Shot(**changes)


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "height": -0.4,
        "speed_m_s": 3.0,
        "way_m": 0.6,
        "friction": 0.2,
        "restitution": 0.95,
    }
    return out | changes


CASES: tuple[Case, ...] = (
    Case(
        key="top",
        unit="m/s",
        expected=lambda: _R * _spin(2.0, 0.4),
        measured=lambda: engine.figures(_shot(height=0.4, speed_m_s=2.0)).spin_m_s,
        tolerance=1e-9,
        sources=(_CUE,),
        setting=_setting(height=0.4, speed_m_s=2.0),
    ),
    Case(
        key="arrives",
        unit="m/s",
        expected=lambda: _R * _spin_left(3.0, _spin(3.0, -0.4), 0.6),
        measured=lambda: engine.figures(_shot()).hit_spin_m_s or 0.0,
        tolerance=1e-9,
        sources=(_DRAG, _CONSTANTS),
        setting=_setting(),
    ),
    Case(
        key="keeps",
        unit="m/s",
        expected=lambda: (1 - 0.92) / 2 * _left(3.0, 0.6),
        measured=lambda: engine.figures(_shot(restitution=0.92)).after_speed_m_s or 0.0,
        tolerance=1e-9,
        sources=(_HIT, _DRAG, _CONSTANTS),
        setting=_setting(restitution=0.92),
    ),
    Case(
        key="skid",
        unit="m",
        expected=_skid,
        measured=lambda: engine.figures(_shot()).roll_from_m,
        tolerance=1e-9,
        sources=(_SKID,),
        setting=_setting(),
    ),
    Case(
        key="stun",
        unit="m",
        expected=_stun,
        measured=lambda: engine.figures(_shot(restitution=1.0)).turn_m or 0.0,
        tolerance=1e-9,
        sources=(_STUN,),
        setting=_setting(restitution=1.0),
    ),
    Case(
        key="draw",
        unit="m",
        expected=_draw,
        measured=lambda: engine.figures(_shot(restitution=1.0)).rest_m,
        tolerance=1e-9,
        sources=(_DRAW, _DRAG),
        setting=_setting(restitution=1.0),
    ),
)
