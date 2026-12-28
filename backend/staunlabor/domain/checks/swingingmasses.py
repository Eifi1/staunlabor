"""The light weight that holds up the heavy one, checked: the fall when the light one only hangs (Atwood's machine) and the string's pull
then; the ratio of the weights at which the swinging one keeps to one path, and the one at which its loops close (Wikipedia's figures);
and, derived, that the swinging weight pulls on average as hard as the heavy one weighs, and the rule for small swings."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import swinging_atwood as engine

_SWINGING = "https://en.wikipedia.org/wiki/Swinging_Atwood%27s_machine"
_CITE = "Wikipedia, “Swinging Atwood's machine”"
_ATWOOD = Source(
    cite=f"{_CITE}, Equations of motion",
    url=_SWINGING,
    quote="if one sets θ and angular velocity θ̇ to zero, the resulting special case is the regular non-swinging Atwood machine: "
    "r̈ = g (1−μ)/(1+μ) = g (m−M)/(m+M)",
)
_SMILE = Source(
    cite=f"{_CITE}, Periodic orbits",
    url=_SWINGING,
    quote="A “smile” orbit of the swinging Atwood's machine for μ=1.665, θ₀=π/2, and zero initial velocity.",
)
_PERIODIC = Source(
    cite=f"{_CITE}, Periodic orbits",
    url=_SWINGING,
    quote="An orbit of the swinging Atwood's machine for μ=2.394, θ₀=π/2, and zero initial velocity.",
)
_RETURNS = Source(
    cite=f"{_CITE}, Periodic orbits",
    url=_SWINGING,
    quote="In general a periodic orbit exists when the following is satisfied: r(t+τ) = r(t), θ(t+τ) = θ(t)",
)
_FORCES = Source(
    cite="Wikipedia, “Atwood machine”, Equation for constant acceleration",
    url="https://en.wikipedia.org/wiki/Atwood_machine",
    quote="Forces affecting m₁: m₁g − T = m₁a. Forces affecting m₂: T − m₂g = m₂a",
)
_ALONG = Source(
    cite=f"{_CITE}, Equations of motion",
    url=_SWINGING,
    quote="And the r equation: … m r θ̇² − M g + m g cos θ = (M+m) r̈",
)

_PAGE = engine.Setup()
_HANGING = engine.Setup(angle_deg=0.0)
_ONE_PATH = engine.Setup(heavy_g=166.5)
_LOOPS = engine.Setup(heavy_g=239.4)
#: A small swing, 20°, with a heavy weight that suits it.
_SMALL = engine.Setup(heavy_g=110.0, angle_deg=20.0)


def _figures(s: engine.Setup) -> engine.Figures:
    return engine.figures(s, engine.run(s))


def _back_m() -> float:
    """The string to the light weight as it has turned back the furthest, within the loops' first round of 5.8 s."""
    first = [m for m in engine.run(_LOOPS).moments if 1 < m.t_s < 7]
    return max(first, key=lambda m: m.angle_rad).string_m


CASES: tuple[Case, ...] = (
    Case(
        key="hanging",
        unit="s",
        # From 50 cm of string to 4 cm.
        expected=lambda: math.sqrt(2 * 0.46 * (0.16 + 0.1) / (9.81 * (0.16 - 0.1))),
        measured=lambda: engine.run(_HANGING).moments[-1].t_s,
        # The last step is cut short in proportion.
        tolerance=1e-5,
        sources=(_ATWOOD,),
        setting=dict(asdict(_HANGING)),
    ),
    Case(
        key="one_path",
        unit="",
        expected=lambda: 1.665,
        measured=lambda: engine.balance(_ONE_PATH.angle_deg),
        # Given to three decimals.
        tolerance=5e-4,
        sources=(_SMILE,),
        setting=dict(asdict(_ONE_PATH)),
    ),
    Case(
        key="loops",
        unit="m",
        expected=lambda: 0.5,
        measured=_back_m,
        # The ratio is given to three decimals, so the path closes nearly.
        tolerance=5e-3,
        sources=(_PERIODIC, _RETURNS),
        setting=dict(asdict(_LOOPS)),
    ),
    Case(
        key="taut",
        unit="",
        expected=lambda: 2 * 160 / (160 + 100),
        measured=lambda: _figures(_HANGING).most_pull,
        tolerance=1e-6,
        sources=(_FORCES,),
        setting=dict(asdict(_HANGING)),
        derived=True,
    ),
    Case(
        key="mean",
        unit="",
        expected=lambda: 160 / 100,
        measured=lambda: _figures(_PAGE).mean_pull,
        # The last standstill is met to the nearest step of the run, two thousandths of a second.
        tolerance=1e-3,
        sources=(_ALONG,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="small",
        unit="",
        expected=lambda: 1 + math.radians(20) ** 2 / 4,
        measured=lambda: engine.balance(20.0),
        # Terms of the fourth power of the angle are left out of the rule.
        tolerance=1e-3,
        sources=(_ALONG,),
        setting=dict(asdict(_SMALL)),
        derived=True,
    ),
)
