"""The egg that will not stay stopped (the page ``eggspin``): a raw egg is spun, held for a moment and
let go, and turns again; a boiled one stays where it is.

**The source.** Y. Bertho, B. Darbois Texier and L. Pauchard, "Egg-speriments: Stretch, crack, and spin"
(*Phys. Fluids* 34, 033101, 2022; arXiv:2202.10243) did the kitchen test in the laboratory: a hen's egg
of 61 g turning at 8 rad/s for minutes, stopped for 0.1 to 0.5 s and let go. They take the egg as a ball
of one liquid, 25 mm in radius and 1037 kg/m³, and so does this module.

**The liquid** (:func:`_left`, :func:`spin`). Every thin round layer turns as a whole with its own speed
``w(r, t)`` and drags its neighbours along by its viscosity: ``dw/dt = nu·(w'' + 4·w'/r)``, which is the slow
(Stokes) flow in a turning ball. While the hand holds the shell, the standstill creeps inwards. The
part of the angular momentum left after ``t`` is ``10·sum exp(-x²·nu·t/R²)/x²`` over the roots of
``tan x = x`` (derived here; the roots are those of the spherical Bessel function j₁). Bringing the liquid up to
speed is the same flow the other way round, and the two add up, since the equation is linear.

**Let go** (:func:`figures`). No torque acts any more, so what the liquid kept is shared with the shell, a
thin hollow ball of 10.5 % of the egg's weight (10 to 11 %, Gautron and others 2021).

**The viscosity is fitted**, not measured: 0.032 Pa·s brings this model through the 14 points of the
paper's figure 13 (read off the figure for :data:`MEASURED`). The paper's rheometer gives 0.17 to
0.38 Pa·s for mixed egg white at these speeds of shear, and its own rougher rule (the layers further in than
``sqrt(nu·t)`` keep all their energy) fits with 0.23. With 0.23 this model would brake the liquid far too fast.

**What it leaves out:** the yolk, the thin and the thick white, the white's getting thinner under shear, the air
cell, the egg's shape, the slow whirl from pole to equator that a turning ball sets off, the table's friction.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The paper's egg: its speed before the stop, and the liquid's density.
SPEED_RAD_S = 8.0
DENSITY_KG_M3 = 1037.0
#: The shell's part of the egg's weight, the middle of 10 to 11 %.
SHELL_PART = 0.105
#: Fitted to :data:`MEASURED`.
VISCOSITY_PA_S = 0.032
#: The paper's figure 13, read off it to about 0.01: held for so long (s), the part of the speed that came back.
MEASURED = (
    (0.100, 0.611),
    (0.100, 0.592),
    (0.133, 0.545),
    (0.133, 0.555),
    (0.150, 0.556),
    (0.200, 0.473),
    (0.217, 0.442),
    (0.233, 0.419),
    (0.267, 0.398),
    (0.317, 0.349),
    (0.367, 0.346),
    (0.417, 0.264),
    (0.433, 0.254),
    (0.517, 0.229),
)

#: What may be set.
BEFORE_S = (0.1, 30.0)
HOLD_S = (0.02, 2.0)
VISCOSITIES_PA_S = (0.01, 10.0)
RADIUS_M = (0.01, 0.08)

#: How long the egg is followed after it is let go.
FREE_S = 3.0
#: The layers of the stepped liquid, the steps in each of the three parts, and the rings the drawing follows.
LAYERS = 60
STEPS = 120
RINGS = (0.15, 0.35, 0.55, 0.75, 0.92)

#: Terms of the sum, and the time (in R²/nu) below which the short-time formula takes over.
_TERMS = 40
_SHORT = 0.005


@dataclass(frozen=True)
class Egg:
    #: How long it was turned before the stop, and how long it is held.
    before_s: float = 3.0
    hold_s: float = 0.2
    viscosity_pa_s: float = VISCOSITY_PA_S
    radius_m: float = 0.025

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the turning before", self.before_s, BEFORE_S),
            ("the hold", self.hold_s, HOLD_S),
            ("the viscosity", self.viscosity_pa_s, VISCOSITIES_PA_S),
            ("the radius", self.radius_m, RADIUS_M),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def _roots() -> tuple[float, ...]:
    """The first roots of ``tan x = x`` above naught, by Newton's rule on ``sin x - x·cos x``."""
    out = []
    for n in range(1, _TERMS + 1):
        x = (n + 0.5) * math.pi - 1 / ((n + 0.5) * math.pi)
        for _ in range(6):
            x -= (math.sin(x) - x * math.cos(x)) / (x * math.sin(x))
        out.append(x)
    return tuple(out)


_ROOTS = _roots()


def _left(tau: float) -> float:
    """The part of its angular momentum a turning liquid ball still has, its shell held for ``tau = nu·t/R²``."""
    if tau < _SHORT:
        # The layer is thin yet and the sum would need hundreds of terms: the powers of sqrt(tau) instead.
        root = math.sqrt(tau / math.pi)
        return 1 - 5 * (2 * root - 2 * tau + 4 * tau * root / 3 + tau * tau / 2 + 8 * tau * tau * root / 15)
    return sum(10 / (x * x) * math.exp(-x * x * tau) for x in _ROOTS)


def _pace(egg: Egg) -> float:
    """``nu/R²``, per second."""
    return egg.viscosity_pa_s / DENSITY_KG_M3 / egg.radius_m**2


def _liquid_inertia(egg: Egg) -> float:
    """``2/5·m·R²`` of the liquid ball, kg·m²."""
    return 8 * math.pi / 15 * DENSITY_KG_M3 * egg.radius_m**5


#: The shell's moment of inertia over the liquid's: 2/3 against 2/5, at the same radius.
SHELL_RATIO = (2 / 3) / (2 / 5) * SHELL_PART / (1 - SHELL_PART)


@dataclass(frozen=True)
class EggspinFigures:
    #: Of the angular momentum of a liquid turning as fast as the shell: what it had at the stop, what the hold left.
    spun: float
    kept: float
    #: The speed the whole egg ends with, over the speed before the stop, and in rad/s.
    back: float
    end_rad_s: float
    #: How far the standstill has crept in, ``sqrt(nu·t)/R``, at most 1.
    layer: float
    #: What is left in the liquid falls to 1/e in this time, once the hold is long.
    fade_s: float
    #: The energy of the liquid if all of it turns along, and of the whole egg at the end.
    full_j: float
    end_j: float


def figures(egg: Egg) -> EggspinFigures:
    """The page's numbers, in closed form."""
    pace = _pace(egg)
    held = pace * egg.hold_s
    kept = _left(held) - _left(held + pace * egg.before_s)
    back = kept / (1 + SHELL_RATIO)
    inertia = _liquid_inertia(egg)
    return EggspinFigures(
        spun=1 - _left(pace * egg.before_s),
        kept=kept,
        back=back,
        end_rad_s=back * SPEED_RAD_S,
        layer=min(1.0, math.sqrt(held)),
        fade_s=1 / (_ROOTS[0] ** 2 * pace),
        full_j=inertia * SPEED_RAD_S**2 / 2,
        end_j=inertia * (1 + SHELL_RATIO) * (back * SPEED_RAD_S) ** 2 / 2,
    )


@dataclass(frozen=True)
class Moment:
    #: Seconds since the stop, negative before it.
    t_s: float
    #: The shell's speed, and the liquid's as its angular momentum tells it, over the speed before the stop.
    shell: float
    liquid: float
    #: How far the shell and the liquid at :data:`RINGS` have turned, rad.
    shell_rad: float
    rings_rad: tuple[float, ...]


class _Liquid:
    """The layers and the shell, their speeds over the speed before the stop, stepped in time ``tau = nu·t/R²``."""

    def __init__(self) -> None:
        # Thin layers at the shell, where the speed changes most.
        faces = [1 - (1 - i / LAYERS) ** 2 for i in range(LAYERS + 1)]
        self.middles = [(faces[i] + faces[i + 1]) / 2 for i in range(LAYERS)]
        self.inertia = [faces[i + 1] ** 5 - faces[i] ** 5 for i in range(LAYERS)]
        # The drag between neighbours, the shell being the last one; nothing at the middle.
        self.drag = [0.0]
        for i in range(1, LAYERS):
            self.drag.append(5 * faces[i] ** 4 / (self.middles[i] - self.middles[i - 1]))
        self.drag.append(5 / (1 - self.middles[-1]))
        self.speeds = [0.0] * LAYERS
        self.shell = 0.0

    def step(self, dt: float, held: bool, share: float) -> None:
        """One step: ``share`` 1 looks only ahead (it swallows a jump), 1/2 takes the mean of both ends."""
        w = [*self.speeds, self.shell]
        torque = [0.0] + [self.drag[i] * (w[i] - w[i - 1]) for i in range(1, LAYERS + 1)] + [0.0]
        below, middle, above, right = [], [], [], []
        for i in range(LAYERS + 1):
            if i == LAYERS and held:
                below.append(0.0)
                middle.append(1.0)
                above.append(0.0)
                right.append(self.shell)
                continue
            mass = self.inertia[i] if i < LAYERS else SHELL_RATIO
            inner = share * dt * self.drag[i]
            outer = share * dt * self.drag[i + 1] if i < LAYERS else 0.0
            below.append(-inner)
            above.append(-outer)
            middle.append(mass + inner + outer)
            right.append(mass * w[i] + (1 - share) * dt * (torque[i + 1] - torque[i]))
        for i in range(1, LAYERS + 1):
            factor = below[i] / middle[i - 1]
            middle[i] -= factor * above[i - 1]
            right[i] -= factor * right[i - 1]
        w[LAYERS] = right[LAYERS] / middle[LAYERS]
        for i in range(LAYERS - 1, -1, -1):
            w[i] = (right[i] - above[i] * w[i + 1]) / middle[i]
        self.speeds, self.shell = w[:LAYERS], w[LAYERS]

    def mean(self) -> float:
        return sum(i * w for i, w in zip(self.inertia, self.speeds, strict=True))

    def at(self, place: float) -> float:
        """The speed at ``place`` of the radius, straight between the layers' middles."""
        if place <= self.middles[0]:
            return self.speeds[0]
        i = next((k for k in range(1, LAYERS) if self.middles[k] >= place), LAYERS)
        outer, speed = (self.middles[i], self.speeds[i]) if i < LAYERS else (1.0, self.shell)
        part = (place - self.middles[i - 1]) / (outer - self.middles[i - 1])
        return self.speeds[i - 1] + part * (speed - self.speeds[i - 1])


def spin(egg: Egg) -> list[Moment]:
    """The whole run: turned, held, let go. The steps are short after each jump and grow from there."""
    pace = _pace(egg)
    liquid = _Liquid()
    out: list[Moment] = []
    shell_rad, rings_rad = 0.0, [0.0] * len(RINGS)
    for start, length, shell in (
        (-egg.before_s, egg.before_s, 1.0),
        (0.0, egg.hold_s, 0.0),
        (egg.hold_s, FREE_S, None),
    ):
        if shell is not None:
            liquid.shell = shell
        speeds = [liquid.at(r) for r in RINGS]
        out.append(Moment(start, liquid.shell, liquid.mean(), shell_rad, tuple(rings_rad)))
        for j in range(1, STEPS + 1):
            dt = length * (j * j - (j - 1) ** 2) / STEPS**2
            was = liquid.shell
            liquid.step(pace * dt, shell is not None, 1.0 if j <= 4 else 0.5)
            now = [liquid.at(r) for r in RINGS]
            turn = SPEED_RAD_S * dt / 2
            shell_rad += turn * (was + liquid.shell)
            rings_rad = [a + turn * (v + w) for a, v, w in zip(rings_rad, speeds, now, strict=True)]
            speeds = now
            at = start + length * j * j / STEPS**2
            out.append(Moment(at, liquid.shell, liquid.mean(), shell_rad, tuple(rings_rad)))
    return out
