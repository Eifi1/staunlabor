"""The falling slinky, checked: the page's slinky, Cross and Wheatland's metal
slinky A, let go and stepped at the page's step, against their collapse time
as a formula and as they found it, their hanging length, and the two things
their abstract and their Eq. (19) say of every slinky: the bottom waits, and
the centre of mass falls with ``g``.

Every formula here is written out from the paper (R. C. Cross, M. S.
Wheatland, *Am. J. Phys.* 80 (2012) 1051, read in its accepted text,
arXiv:1208.4629v1), not taken from the engine's closed forms. One step is
this module's own and the cases that use it say so: where the hanging
slinky's turns begin to touch. Each piece carries the weight below it (their
Eq. (1) at rest), and the turns part only under more than ``f₁`` (their
Eq. (6)), so they touch below the share ``ξ₁`` where ``mg·(1 − ξ₁) = f₁``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import numerics
from staunlabor.domain.experiments import slinky as engine

_CITE = "R. C. Cross, M. S. Wheatland, “Modeling a falling slinky”, Am. J. Phys. 80 (2012) 1051, arXiv:1208.4629v1"
_URL = "https://arxiv.org/abs/1208.4629"

_ABSTRACT = Source(
    cite=f"{_CITE}, abstract",
    url=_URL,
    quote="If a slinky is suspended from its top and stretched under gravity and then released, the bottom of the "
    "slinky does not begin to fall until the top section of the slinky, which collapses turn by turn from the top, "
    "collides with the bottom.",
)
_TENSION = Source(
    cite=f"{_CITE}, §II, Eqs. (5)–(6), and §III A",
    url=_URL,
    quote="For a tension spring the length ℓ0 cannot be reached because there is a minimum length ∂x/∂ξ = ℓ1 > ℓ0 "
    "(5) that corresponds to the spring coils being in contact with each other. At this point, the minimum tension "
    "f1 = k(ℓ1 − ℓ0) (6) is achieved … Assuming mass fractions ξ1 and 1 − ξ1 of the slinky with stretched and "
    "collapsed turns, respectively, … The position X = X(ξ) of points along the stretched part of the stationary "
    "hanging slinky is described by setting ∂²x/∂t² = 0 in Eq. (1)",
)
_LENGTH = Source(
    cite=f"{_CITE}, §III A, Eq. (11)",
    url=_URL,
    quote="The total length of the slinky in this configuration is X_B = X(1) = ℓ1 + (mg/2k) ξ1², (11) where B "
    "refers to the bottom of the slinky",
)
_COLLAPSE = Source(
    cite=f"{_CITE}, §III B, Eq. (18)",
    url=_URL,
    quote="The total collapse time tc —the time for the collapse front to reach the bottom, collapsed section—is "
    "defined by ξc(tc) = ξ1, and from Eq. (17) it follows that tc = √(m ξ1³ / 3k). (18)",
)
_CENTRE = Source(
    cite=f"{_CITE}, §III B, Eq. (19)",
    url=_URL,
    quote="The center of mass falls from rest with acceleration g and so has location xcom(t) = Xcom + ½gt², (19)",
)
_TABLES = Source(
    cite=f"{_CITE}, §IV, Tables I and II, slinky A",
    url=_URL,
    quote="TABLE I. Measured data for two real slinkies. … Mass m (g) 215.5 … Collapsed length l1 (mm) 58 … "
    "Stretched length XB (m) 1.26 … Number of turns N 86 … TABLE II. Best-fit model parameters for the slinkies. … "
    "Spring constant k (N/m) 0.69 … ξ1 0.89 … Total collapse time tc (s) 0.27",
)

#: The page's slinky: Cross and Wheatland's slinky A.
_SLINKY = engine.Slinky()
#: Where the centre of mass is read: well before the collapse, while the
#: bottom still hangs.
_CENTRE_S = 0.2
#: Where the bottom is read: nine tenths of the collapse time.
_STILL_SHARE = 0.9


def _open_share() -> float:
    """The step: the turns touch below the share ξ₁ where the weight below,
    mg·(1 − ξ₁), has fallen to the least pull that parts them, f₁."""
    return 1 - _SLINKY.pretension_n / (_SLINKY.mass_kg * G)


def _collapse_hand() -> float:
    """Eq. (18): t_c = √(m·ξ₁³/(3k))."""
    return math.sqrt(_SLINKY.mass_kg * _open_share() ** 3 / (3 * _SLINKY.stiffness_n_m))


def _length_hand() -> float:
    """Eq. (11): X_B = ℓ₁ + (mg/2k)·ξ₁²."""
    return _SLINKY.closed_m + _SLINKY.mass_kg * G / (2 * _SLINKY.stiffness_n_m) * _open_share() ** 2


def _stepped(steps: int) -> tuple[list[float], list[float]]:
    """The page's chain let go from hanging at rest: ``steps`` Runge–Kutta
    steps at its step, the joints' places below the hand at the start and at
    the end."""
    a = engine.accelerations(_SLINKY)
    h = engine.step_s(_SLINKY)
    start = engine.hanging(_SLINKY)
    x, v = list(start), [0.0] * len(start)
    for _ in range(steps):
        x, v = numerics.rk4_second_order(a, x, v, h)
    return start, x


def _centre(x: list[float]) -> float:
    """The centre of mass of the joints, half a piece's mass at either end."""
    masses = engine.masses_kg(_SLINKY)
    return sum(m * xi for m, xi in zip(masses, x, strict=True)) / sum(masses)


def _centre_steps() -> int:
    return round(_CENTRE_S / engine.step_s(_SLINKY))


def _centre_drop_mm() -> float:
    start, end = _stepped(_centre_steps())
    return (_centre(end) - _centre(start)) * 1000


def _still_mm() -> float:
    """How far the bottom has moved at nine tenths of Eq. (18)'s t_c."""
    start, end = _stepped(round(_STILL_SHARE * _collapse_hand() / engine.step_s(_SLINKY)))
    return (end[-1] - start[-1]) * 1000


def _setting(time_s: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the slinky's mass and stiffness, let
    go; for a moment of the fall, the clock stopped there."""
    out: dict[str, float | str] = {"mass_kg": _SLINKY.mass_kg, "stiffness_n_m": _SLINKY.stiffness_n_m}
    if time_s is not None:
        out["time_s"] = time_s
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="collapse",
        unit="s",
        expected=_collapse_hand,
        measured=lambda: engine.bottom_leaves_s(_SLINKY),
        # A chain of 43 pieces whose closed turns give a little, the bottom
        # counted as moving at a micrometre: 0.11 % late here.
        tolerance=0.005,
        sources=(_COLLAPSE, _TENSION),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="measured",
        unit="s",
        expected=lambda: 0.27,
        measured=lambda: engine.bottom_leaves_s(_SLINKY),
        # The table gives two digits, ±0.005 s or 1.9 %: 0.16 % here.
        tolerance=0.02,
        sources=(_TABLES,),
        setting=_setting(),
    ),
    Case(
        key="still",
        unit="mm",
        expected=lambda: 0.0,
        measured=_still_mm,
        # Nothing has reached the bottom: what is left is rounding, 4 · 10⁻¹³ mm.
        tolerance=1e-6,
        sources=(_ABSTRACT, _COLLAPSE, _TENSION),
        derived=True,
        setting=_setting(_STILL_SHARE * _collapse_hand()),
    ),
    Case(
        key="centre",
        unit="mm",
        expected=lambda: 0.5 * G * (_centre_steps() * engine.step_s(_SLINKY)) ** 2 * 1000,
        measured=_centre_drop_mm,
        # The pieces' pulls cancel in pairs, so only gravity moves the centre:
        # rounding over 2449 steps, 4 · 10⁻¹⁵ here.
        tolerance=1e-9,
        sources=(_CENTRE,),
        setting=_setting(_CENTRE_S),
    ),
    Case(
        key="hanging",
        unit="m",
        expected=_length_hand,
        measured=lambda: engine.hanging(_SLINKY)[-1],
        # The piece where the turns begin to touch is half open, half closed,
        # and the closed turns press into each other: 10⁻⁵ here.
        tolerance=1e-4,
        sources=(_LENGTH, _TENSION),
        derived=True,
        setting=_setting(),
    ),
)
