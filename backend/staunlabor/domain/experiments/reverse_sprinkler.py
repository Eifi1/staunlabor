"""The sprinkler in reverse (the page ``sprinkler``): a two-armed sprinkler lies under water. Pumped full, it backs away
from its jets. What does it do when it sucks?

**The question** is older than its name. Mach blew and sucked on a "reaction wheel" (1883); Feynman tried it at Princeton
in the early 1940s until his bottle burst; Wang, Sprinkle, Zuo and Ristroph measured it with an almost frictionless
bearing (Phys. Rev. Lett. 132, 044003, 2024): it turns the other way, about 50 times slower.

**The sprinkler.** Two arms of length ``R``, each with a tip of length ``l`` bent at a right angle; ``Q`` is the water of
both, ``A`` one bore, ``w = Q/(2A)`` the water's speed in the tube. Speeds are positive where the sprinkler backs away from
its jets.

**One balance of angular momentum** (derived here from what Jenkins, Am. J. Phys. 72, 1276 (2004) and Eur. J. Phys. 32,
1213 (2011), says in words), the arms and the water in them taken together:

``J·dω/dt = ρRl·dQ/dt + M − k·ω|ω| − friction``

* ``ρRl·Q`` is the angular momentum of the water streaming through the two tips: as the pump starts or stops, the arms take
  the opposite of its change (``Q`` counted negative while it sucks).
* Blowing, ``M = ρQ·(wR − ω(R² + l²))``: what the jets carry off. It falls as the arms turn faster.
* Sucking, the water comes from rest and gives its angular momentum back in the bend: ``M = 0``, but for a small rest it
  still has as it leaves the arms. The two jets inside the hub miss each other a little; with ``e`` their distance from
  the middle, ``M = −ρ|Q|w·e``.
* ``k = ρC_D·d·R⁴/4``: the drag of the still water on the two arms, a cylinder's, strip by strip. A dry friction in the
  bearing, the same at every speed, holds the arms where the push is smaller than it.

**Fitted, not predicted:** ``e``. The page's 0.031 mm is the value with which this sprinkler, at the page's start, is as many
times slower backwards as the measured one. The measured one's own size, flow and offset were not read (the paper's text
stands behind a check for robots), so ``e`` is the page's figure, not theirs. ``e`` is held the same at every flow; the
measurement had symmetrical eddies and no turning at low flow.

**Assumed:** acrylic tube of 8 mm bore and 10 mm across, tips of 3 cm, ``C_D`` 1.15 (the middle of Wikipedia's 1.0 to 1.3 for
wires and cables), the pump at full flow in half a second, two bearings.

**What it leaves out:** the hub's weight and drag, the water's friction in the tubes (it takes pressure, not angular
momentum), the water outside a mouth that starts to move with the pump, the tank's walls and the swirl the jets leave in
it, the eddies in the hub and the unsteady turning they cause.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from typing import Literal

from staunlabor.domain.experiments.numerics import rk4

WATER_KG_M3 = 1000.0
#: The tube: its bore, its outside, acrylic glass's density, the bent tip's length.
BORE_M = 0.008
OUTER_M = 0.010
ACRYLIC_KG_M3 = 1180.0
TIP_M = 0.03
ARMS = 2
#: A long thin cylinder across the stream.
DRAG = 1.15
#: The pump: seconds to its full flow and back to none, seconds it is on, seconds shown after it.
RAMP_S = 0.5
ON_S = 20.0
AFTER_S = 5.0
STEP_S = 0.01

Mode = Literal["blow", "suck"]


@dataclass(frozen=True)
class Run:
    """What the pump does, the water of both arms, an arm's length, the bearing's dry friction and how far from the
    hub's middle the inner jets aim while it sucks."""

    mode: Mode = "blow"
    flow_ml_s: float = 100.0
    arm_m: float = 0.10
    friction_unm: float = 1.0
    offset_mm: float = 0.031

    def __post_init__(self) -> None:
        if self.mode not in ("blow", "suck"):
            raise ValueError("the pump blows or sucks")
        if not (math.isfinite(self.flow_ml_s) and 10 <= self.flow_ml_s <= 300):
            raise ValueError("the pump moves 10 to 300 mL/s")
        if not (math.isfinite(self.arm_m) and 0.05 <= self.arm_m <= 0.2):
            raise ValueError("an arm is 0.05 to 0.2 m long")
        if not (math.isfinite(self.friction_unm) and 0 <= self.friction_unm <= 5000):
            raise ValueError("the bearing holds back with 0 to 5000 µN·m")
        if not (math.isfinite(self.offset_mm) and 0 <= self.offset_mm <= 1):
            raise ValueError("the inner jets miss the middle by 0 to 1 mm")


@dataclass(frozen=True)
class _Parts:
    """The balance's coefficients in SI units, at full flow."""

    #: w, the water's speed in the tube.
    speed: float
    #: ρQwR and ρQwe: the push of the outer jets on arms at rest, and of the inner ones.
    jets: float
    inner: float
    #: ρQ(R² + l²): how the outer jets' push falls with the turning.
    carried: float
    #: ρRlQ: the angular momentum of the water in the tips.
    stream: float
    drag: float
    friction: float
    inertia: float


def _parts(run: Run) -> _Parts:
    flow, arm = run.flow_ml_s * 1e-6, run.arm_m
    bore = math.pi * BORE_M**2 / 4
    outer = math.pi * OUTER_M**2 / 4
    speed = flow / (ARMS * bore)
    tube = ACRYLIC_KG_M3 * (outer - bore) + WATER_KG_M3 * bore
    # Moved sideways, the arms take the water along that they displace; the tips move along themselves.
    arms = (tube + WATER_KG_M3 * outer) * arm**3 / 3
    tips = tube * (arm**2 * TIP_M + TIP_M**3 / 3)
    return _Parts(
        speed=speed,
        jets=WATER_KG_M3 * flow * speed * arm,
        inner=WATER_KG_M3 * flow * speed * run.offset_mm * 1e-3,
        carried=WATER_KG_M3 * flow * (arm**2 + TIP_M**2),
        stream=WATER_KG_M3 * flow * arm * TIP_M,
        drag=ARMS * WATER_KG_M3 * DRAG * OUTER_M * arm**4 / 8,
        friction=run.friction_unm * 1e-6,
        inertia=ARMS * (arms + tips),
    )


@dataclass(frozen=True)
class Track:
    """The arms every ``STEP_S`` from the pump's start: how fast they turn, rad/s, and how far they have turned, rad;
    positive where they back away from the jets."""

    speed: list[float]
    angle: list[float]


def track(run: Run) -> Track:
    p = _parts(run)
    sign = 1.0 if run.mode == "blow" else -1.0
    ramp, on = round(RAMP_S / STEP_S), round(ON_S / STEP_S)
    speeds, angles = [0.0], [0.0]
    for step in range(on + round(AFTER_S / STEP_S)):
        # The pump's share of its full flow at the step's start, and how much it grows a second.
        if step < ramp:
            share, grows = step / ramp, 1 / RAMP_S
        elif step < on:
            share, grows = 1.0, 0.0
        else:
            share = max(0.0, 1 - (step - on) / ramp)
            grows = -1 / RAMP_S if share > 0 else 0.0

        def push(t: float, turn: float, share: float = share, grows: float = grows) -> float:
            """Every torque but the bearing's, ``t`` seconds into the step."""
            q = share + grows * t
            through = q * q * p.jets - q * p.carried * turn if sign > 0 else -q * q * p.inner
            return sign * p.stream * grows + through - p.drag * turn * abs(turn)

        turn = speeds[-1]
        start = push(STEP_S / 2, 0.0)
        way = math.copysign(1.0, turn if turn != 0 else start)
        if turn == 0 and abs(start) <= p.friction:
            now = 0.0
        else:

            def rates(t: float, y: tuple[float, ...], way: float = way, push=push) -> tuple[float, ...]:
                return ((push(t, y[0]) - way * p.friction) / p.inertia,)

            now = rk4(rates, 0.0, (turn,), STEP_S)[0]
            # Friction stops the arms; it does not turn them round.
            if now * way < 0:
                now = 0.0
        speeds.append(now)
        angles.append(angles[-1] + (turn + now) / 2 * STEP_S)
    return Track(speed=speeds, angle=angles)


def _rpm(rad_s: float) -> float:
    return rad_s * 30 / math.pi


@dataclass(frozen=True)
class SprinklerFigures:
    #: The water's speed in the tube.
    water_ms: float
    #: ρw²: how much lower the pressure is in a sucking tube than outside, and the force on one mouth's area.
    suction_pa: float
    mouth_mn: float
    #: The push on arms at rest: of the outer jets, blowing, and of the inner ones, sucking.
    jets_unm: float
    inner_unm: float
    #: The steady turning, blowing (away from the jets) and sucking (towards the incoming water), and their ratio;
    #: none where the arms stand still while it sucks.
    blow_rpm: float
    suck_rpm: float
    slower: float | None
    #: The jerk as the sucking starts: what it would give arms without friction and drag, and the most reached here.
    start_rpm: float
    jerk_rpm: float
    #: The least flow that keeps the sucking sprinkler turning; none where the inner jets meet head-on.
    least_ml_s: float | None


def figures(run: Run) -> SprinklerFigures:
    """The page's numbers for one run, both ways of pumping whatever its ``mode``."""
    p = _parts(run)
    drive = p.jets - p.friction
    blow = 0.0
    if drive > 0:
        blow = 2 * drive / (p.carried + math.sqrt(p.carried**2 + 4 * p.drag * drive))
    suck = math.sqrt(max(0.0, p.inner - p.friction) / p.drag)
    on = round(ON_S / STEP_S)
    sucked = track(replace(run, mode="suck"))
    pressure = WATER_KG_M3 * p.speed**2
    return SprinklerFigures(
        water_ms=p.speed,
        suction_pa=pressure,
        mouth_mn=1000 * pressure * math.pi * BORE_M**2 / 4,
        jets_unm=1e6 * p.jets,
        inner_unm=1e6 * p.inner,
        blow_rpm=_rpm(blow),
        suck_rpm=_rpm(suck),
        slower=blow / suck if suck > 0 else None,
        start_rpm=_rpm(p.stream / p.inertia),
        jerk_rpm=_rpm(max(0.0, -min(sucked.speed[: on + 1]))),
        least_ml_s=run.flow_ml_s * math.sqrt(p.friction / p.inner) if p.inner > 0 else None,
    )
