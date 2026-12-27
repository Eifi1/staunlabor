"""The ball on a fingertip, checked: a solid ball's least spin on a round tip against Routh's exercise of 1892; a shell's on
a point against the upright top's condition (derived: the two moments of inertia put in); the page's shell on the page's
finger against Routh's condition with the shell's share (derived); how far a ball a little too slow leans over before it
comes back up, run through step by step, against Fowler's closed form; and when the page's ball is down to its least
spin, read off the run, against the even pressure's friction torque (derived).

The task's references did not hold: Wikipedia's article on Lagrange's top says nothing of the upright top's least spin;
Fowler's lecture notes (after Landau) and Routh do. Routh was read from the scan, not its text layer. Nobody was found who
measured a ball on a finger, so nothing here is a measurement of one.

What is measured is the engine's :func:`figures` and :func:`run`; the expected values are the sources' formulas by hand.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ball_on_finger as engine

_ROUTH = Source(
    cite="E. J. Routh, The Advanced Part of a Treatise on the Dynamics of a System of Rigid Bodies, 5th ed. (London "
    "1892), art. 233, p. 155 (the scan at the Internet Archive)",
    url="https://archive.org/details/cu31924031364411",
    quote="A perfectly rough sphere is placed on a perfectly rough fixed sphere near the highest point. The upper sphere "
    "has an angular velocity n about the diameter through the point of contact; prove that its equilibrium will be stable "
    "if n² > 35g (a + b)/a², where b is the radius of the fixed sphere, and a is the radius of the moving sphere.",
)
_TOP = Source(
    cite="M. Fowler, Graduate Classical Mechanics, 26. Euler's Angles, “Stability of Top Spinning about Vertical Axis” "
    "(from Landau), University of Virginia",
    url="https://galileoandeinstein.phys.virginia.edu/7010/CM_26_Euler_Angles.pdf",
    quote="The vertical position is stable against small oscillations provided L₃² > 4I₁′Mgℓ, or Ω₃² > 4I₁′Mgℓ / I₃².",
)
_BACK = Source(
    cite="M. Fowler, Graduate Classical Mechanics, 26. Euler's Angles, exercise to “Stability of Top Spinning about "
    "Vertical Axis”, University of Virginia",
    url="https://galileoandeinstein.phys.virginia.edu/7010/CM_26_Euler_Angles.pdf",
    quote="suppose you set the top vertical, but spinning at less than Ω₃crit, the value at which it is just stable. It "
    "will fall away, but bounce back, and so on. Show the maximum angle it reaches is given by cos(θ/2) = Ω₃/Ω₃crit.",
)
_SHELL = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Hollow sphere of radius r and mass m … I = (2/3)mr²",
)
_RUB = Source(
    cite="J. Moore et al., Mechanics Map, “Disc Friction”, Solid Circular Contact Area, Penn State University",
    url="https://mechanicsmap.psu.edu/websites/7_friction/7-6_disc_friction/discfriction.html",
    quote="In cases where we have a solid circular contact area such as with a solid circular shaft in an end bearing or "
    "with the orbital sander shown at the top of the page we simply set the inner radius to zero and we can simplify the "
    "formula. … M = (2/3) μk Fload R₀",
)
_SKIN = Source(
    cite="N. J. Seo, T. J. Armstrong, “Friction coefficients in a longitudinal direction between the finger pad and "
    "selected materials for different normal forces and curvatures”, Ergonomics 52, 609 (2009), abstract",
    url="https://stacks.cdc.gov/view/cdc/215047",
    quote="The average friction coefficient was 0.6 for aluminium and 0.9 for the rubber hoses.",
)

#: By hand, not from the engine: gravity, and the page's ball and fingertip.
_G = 9.80665
_R = 0.12
_B = 0.008
_PAGE = engine.Setup()


def _turns(rad_s: float) -> float:
    return rad_s / (2 * math.pi)


def _top_hz() -> float:
    """``√(4·I₁′·M·g·ℓ)/I₃`` for a shell of 1 kg on a point at its rim: ``I₃ = 2/3·r²``, ``I₁′ = I₃ + r²``, ``ℓ = r``."""
    i3 = 2 / 3 * _R**2
    return _turns(math.sqrt(4 * (i3 + _R**2) * _G * _R) / i3)


def _shell_hz() -> float:
    """Routh's condition with ``4·(1 + k)/k²``, 35 at k = 2/5, at the shell's k = 2/3: 15."""
    return _turns(math.sqrt(15 * _G * (_R + _B)) / _R)


def _time_above_s() -> float:
    """(8 turns a second less the least), over the torque ``2/3·μ·m·g·a`` by the shell's ``2/3·m·r²``."""
    return (8 - _shell_hz()) / _turns(2 / 3 * 0.9 * _G * 0.003 / (2 / 3 * _R**2))


def _time_run_s() -> float:
    """When the run's spin passes the least one, between two samples."""
    r, least = engine.run(_PAGE), engine.figures(_PAGE).least_hz
    i = next(i for i, spin in enumerate(r.spins_hz) if spin <= least)
    t0, t1, s0, s1 = r.times_s[i - 1], r.times_s[i], r.spins_hz[i - 1], r.spins_hz[i]
    return t0 + (t1 - t0) * (s0 - least) / (s0 - s1)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "spin_hz": s.spin_hz,
        "diameter_m": s.diameter_m,
        "build": s.build,
        "tip_m": s.tip_m,
        "patch_m": s.patch_m,
        "lean_deg": s.lean_deg,
    }


_SOLID = replace(_PAGE, build="solid", spin_hz=10.0)
_POINT = replace(_PAGE, tip_m=0.0)
#: A shell on a point, 2 % too slow, rubbing on nothing, let go a tenth of a degree off upright.
_SLOW = replace(_PAGE, spin_hz=0.98 * _top_hz(), tip_m=0.0, patch_m=0.0, lean_deg=0.1)

CASES: tuple[Case, ...] = (
    Case(
        key="solid",
        unit="1/s",
        # √(35 · 9.80665 · 0.128)/0.12 = 55.24 rad/s: 8.79 turns a second.
        expected=lambda: _turns(math.sqrt(35 * _G * (_R + _B)) / _R),
        measured=lambda: engine.figures(_SOLID).least_hz,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_ROUTH,),
        setting=_setting(_SOLID),
    ),
    Case(
        key="point",
        unit="1/s",
        # √(15 · 9.80665/0.12) = 35.01 rad/s: 5.57 turns a second.
        expected=_top_hz,
        measured=lambda: engine.figures(_POINT).least_hz,
        tolerance=1e-9,
        sources=(_TOP, _SHELL),
        derived=True,
        setting=_setting(_POINT),
    ),
    Case(
        key="page",
        unit="1/s",
        # √(15 · 9.80665 · 0.128)/0.12 = 36.16 rad/s: 5.76 turns a second.
        expected=_shell_hz,
        measured=lambda: engine.figures(_PAGE).least_hz,
        tolerance=1e-9,
        sources=(_ROUTH, _SHELL),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="back",
        unit="°",
        # 2·arccos(0.98) = 22.96°.
        expected=lambda: math.degrees(2 * math.acos(0.98)),
        measured=lambda: max(engine.run(_SLOW).leans_deg),
        # The source lets go exactly upright; the run a tenth of a degree off it, and is read every hundredth of a second.
        tolerance=1e-3,
        sources=(_BACK,),
        setting=_setting(_SLOW),
    ),
    Case(
        key="time",
        unit="s",
        # (8 − 5.755)/0.2926 = 7.67 s.
        expected=_time_above_s,
        measured=_time_run_s,
        # Four thousand steps against a straight line.
        tolerance=1e-6,
        sources=(_RUB, _SKIN, _SHELL),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
