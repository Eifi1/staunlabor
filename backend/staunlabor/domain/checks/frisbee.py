"""The disc that does not tip over, checked: the thesis's simulated throw against the distance and the height it prints;
the steepness of a straight steady glide against its own; how fast the spinning disc starts to roll and the unspun one to
pitch, worked out from its table and its equation 2.13 (no source prints either); and the same throw without air.

The thesis also prints 9.1 m/s for that glide. Its own equation 2.14 with its own coefficient gives 8.3 to 8.6, so that figure is
not used; nor is its speed at the end of the throw, under 4 m/s, where this page's disc still has 4.8. Potts and
Crowther's paper itself (AIAA 2002-3150) was not read: its measurements are the ones the thesis's program lists.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flying_disc as engine

_CITE = "S. A. Hummel, “Frisbee Flight Simulation and Throw Biomechanics”, M.Sc. thesis, UC Davis (2003)"
_URL = "https://morleyfielddgc.files.wordpress.com/2009/04/hummelthesis.pdf"

_THROW = Source(
    cite=f"{_CITE}, §2.4.3, figure 2-9",
    url=_URL,
    quote="Simulation results of a 25 m flight with release conditions v = 14 m/s, r = 50 rad/sec, α = 5°, φ = 0°, and "
    "θ = 11°. … Initially the Frisbee is released 1 m high and it reaches a maximum height of 2.55 m before hitting the "
    "ground at 3.5 sec.",
)
_GLIDE = Source(
    cite=f"{_CITE}, §2.4.2",
    url=_URL,
    quote="However a straight trajectory is possible during a steady downward glide. … At this angle, the remaining terms "
    "of the pitching moment will be zero … for α = 9°, β = -19.3°",
)
_RATE = Source(
    cite=f"{_CITE}, §2.3.2, eq. (2.13)",
    url=_URL,
    quote="For a given moment and constant Izz, if the spin rate γ̇ is increased, then the precessional rate φ̇ will "
    "decrease.",
)
_SENSE = Source(
    cite=f"{_CITE}, §2.3.2",
    url=_URL,
    quote="Thus a negative pitching moment will cause the disc to roll right while a positive pitching moment will cause "
    "the disc to roll left.",
)
_TABLE = Source(
    cite=f"{_CITE}, appendix A, “THE seven COEFFICIENTS from Potts and Crowther (2002)”, CM [rad, CM, deg]",
    url=_URL,
    quote="0.052359878 -0.0060 3; 0.104719755 -0.0020 6",
)
_DISC = Source(
    cite=f"{_CITE}, appendix A, “define non-aerodynamic parameters”",
    url=_URL,
    quote="m = 0.175 % Kg; g = 9.7935 % m/s^2; A = 0.057 % m^2; d = 2*sqrt(A/pi) % diameter; rho = 1.23 % Kg/m^3; "
    "Ia = 0.002352 % moment of inertia about the spinning axis; Id = 0.001219 % moment of inertia about the planar axis'",
)
_NOSE = Source(
    cite=f"{_CITE}, §2.3.2",
    url=_URL,
    quote="If there were no angular momentum, the Frisbee would angularly accelerate about the pitch axis causing the "
    "front of the Frisbee to rotate nose down.",
)
_FALL = Source(
    cite="Wikipedia, “Projectile motion”, §Time of flight or total time of the whole journey",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="If the starting point is at height y0 with respect to the point of impact, the time of flight is: t = d/(v cos θ) = "
    "(v sin θ + √((v sin θ)² + 2gy0))/g",
)

#: The thesis's numbers, written out again by hand, not taken from the engine.
_SPIN_RAD_S = 50.0
_SPIN_HZ = _SPIN_RAD_S / (2 * math.pi)
_SPEED = 14.0
_PAGE = engine.Throw(spin_hz=_SPIN_HZ)


def _moment_n_m() -> float:
    """``½·ρ·v²·A·d·C_M`` at 5°: two thirds of the way from −0.006 at 3° to −0.002 at 6°."""
    coefficient = -0.006 + (5 - 3) / (6 - 3) * 0.004
    return 0.5 * 1.23 * _SPEED**2 * 0.057 * 2 * math.sqrt(0.057 / math.pi) * coefficient


def _stone_m() -> float:
    """A stone from 1 m up, 14 m/s at 6°: the time to the ground times the speed ahead."""
    up = _SPEED * math.sin(math.radians(6))
    return _SPEED * math.cos(math.radians(6)) * (up + math.sqrt(up**2 + 2 * 9.7935 * 1.0)) / 9.7935


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "speed_m_s": _SPEED,
        "path_deg": 6.0,
        "nose_deg": 5.0,
        "bank_deg": 0.0,
        "spin_hz": _SPIN_HZ,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="far",
        unit="m",
        expected=lambda: 25.0,
        measured=lambda: engine.figures(_PAGE).range_m,
        # The source rounds to the metre and joins its table by splines, not straight lines; the spin's own small
        # rolling moment, which it has, is left out here.
        tolerance=0.04,
        sources=(_THROW,),
        setting=_setting(),
    ),
    Case(
        key="high",
        unit="m",
        expected=lambda: 2.55,
        measured=lambda: engine.figures(_PAGE).top_m,
        # As above.
        tolerance=0.02,
        sources=(_THROW,),
        setting=_setting(),
    ),
    Case(
        key="glide",
        unit="°",
        expected=lambda: 19.3,
        measured=lambda: engine.figures(_PAGE).glide_deg,
        # The source reads its coefficients at 9° off its curves; here they lie on a straight line between 5° and 10°.
        tolerance=0.02,
        sources=(_GLIDE,),
        setting=_setting(),
    ),
    Case(
        key="roll",
        unit="°/s",
        # 0.00617 N m over 0.002352 kg m² times 50 rad/s: 0.0525 rad/s, 3.01° a second, to the right.
        expected=lambda: math.degrees(-_moment_n_m() / (0.002352 * _SPIN_RAD_S)),
        measured=lambda: engine.figures(_PAGE).roll_deg_s or 0.0,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_RATE, _SENSE, _TABLE, _DISC),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="nose",
        unit="°/s²",
        # 0.00617 N m over 0.001219 kg m²: 5.06 rad/s², 290° a second squared, nose down.
        expected=lambda: math.degrees(_moment_n_m() / 0.001219),
        measured=lambda: engine.figures(engine.Throw(spin_hz=0.0)).nose_deg_s2,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_NOSE, _TABLE, _DISC),
        derived=True,
        setting=_setting(spin_hz=0.0),
    ),
    Case(
        key="stone",
        unit="m",
        # 13.92 m/s ahead for 0.625 s: 8.71 m.
        expected=_stone_m,
        measured=lambda: engine.figures(_PAGE).stone_range_m,
        # The landing lies on a straight line within the last step of 2 ms.
        tolerance=1e-5,
        sources=(_FALL, _THROW),
        derived=True,
        setting=_setting(),
    ),
)
