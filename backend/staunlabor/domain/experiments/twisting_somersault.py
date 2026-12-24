"""The diver who starts to twist in mid-air (the page ``twist``): a stretched somersault, the arms turned like a
steering wheel, the body leaning over the other way, and from then on it twists.

Nothing outside turns a diver in flight, so the angular momentum ``l`` taken along from the platform keeps its size
and its direction, level and across the diver. In a plain somersault it lies along the body's own cross axis. The
arms' swing tilts the body by ``θ``; now ``l·sin θ`` of it lies along the body, whose moment of inertia about that
axis is twenty times smaller, and the body twists fast.

**The model** is "The diver with a rotor" (S. Bharadwaj, N. Duignan, H. R. Dullin, K. Leung, W. Tong,
arXiv:1510.02978): the body rigid, the arms a disc that turns in the body's frontal plane about the axis out of the
chest, so the moments of inertia stay the same however the arms lie. Its numbers are the paper's, "just ballpark
figures": 20 kg·m² across the body and through the chest (its symmetric case), 1 along it, 2 for the disc, "roughly
one for each arm". Its axes: 1 to the side, 2 out of the chest, 3 to the head; its angles: ``φ`` the somersault, ``θ``
the tilt, ``ψ`` the twist, a body's point carried into space by ``R₁(φ)·R₂(θ)·R₃(ψ)``. Its corollary 3, with
``Ω = l/I₁`` and ``ρ = h/l`` for the arms' angular momentum ``h = I_d·ω``:

    φ' = Ω·(1 + ρ·sin ψ/cos θ),  θ' = −Ω·ρ·cos ψ,  ψ' = Ω·(γ·sin θ − ρ·tan θ·sin ψ),  γ = I₁/I₃ − 1.

**The dive** (:func:`dive`). It leaves the platform in a plain somersault; after :data:`ARMS_START_S` the arms turn by
``α`` in ``T`` at an even speed; between the swings the tilt stands still and the twist runs evenly, so nothing has to
be integrated there. The swings are stepped by Runge and Kutta (:data:`SWING_STEPS` steps each). The arms go back at
the same speed, timed about a number ``w`` of twists: they begin as far before ``w`` as the first swing's end was past
naught. Run backwards the first swing is then the second, so for a whole ``w`` the tilt is gone exactly and the twist
stands at ``w``; half a twist off, the same swing tilts the body further, the trick of Tong and Dullin's 513XD
(arXiv:1612.06455). That holds for arms that go back. To stop after a half-integer number of twists the arms would
turn the same way once more ("For half-integer n the same ρ is used", the first paper); dives with one and a half
twists end so, and neither this model's dive nor the page shows it. The flight lasts :data:`FLIGHT_S`, their "typical 1.5-1.6 second flight time from the 10m
platform" at its lower end.

**The energy.** ``½·Σ L_i²/I_i = l²/(2·I₁)·(1 + γ·sin²θ)``: tilted, the body turns with more energy at the same angular
momentum. The arms' muscles bring it: while they turn the arms, the arms' axis is swung round with the body, and holding
their even speed against that costs ``∫ I_d·Ω₂'·ω dt``, which the test adds up along the way. The arms' own energy of
swinging is put in at the start of a swing and taken out at its end, and is left out.

What it leaves out: that the arms' position changes the moments of inertia (with the arms spread, the one along the
body is really larger), hips, tuck and pike, a real arm's start and stop, a twist begun on the platform, and the air.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The body's moments of inertia, kg·m²: across it and through the chest alike, and along it; the arms' disc.
ACROSS_KG_M2 = 20.0
ALONG_KG_M2 = 1.0
ARMS_KG_M2 = 2.0
#: ``γ = I₁/I₃ − 1``: how many twists a somersault holds, times the sine of the tilt.
GAMMA = ACROSS_KG_M2 / ALONG_KG_M2 - 1
#: How long the flight lasts, and when the arms begin to turn, s.
FLIGHT_S = 1.5
ARMS_START_S = 0.1
SWING_STEPS = 100
#: A tilt after the swing back below this, rad, is the steps' rounding and no lean.
UPRIGHT = 1e-9
#: The bounds: somersaults a second, the arms' turn in degrees, the swing's time in s, the twists the arms go back at.
RATES = (0.5, 1.5)
SWINGS_DEG = (10.0, 90.0)
SWINGS_S = (0.05, 0.5)
BACKS = (0.5, 4.0)


@dataclass(frozen=True)
class Diver:
    """What the visitor sets: the somersaults a second at take-off, how far the arms turn and in what time, and about
    how many twists they go back."""

    rate_per_s: float = 1.0
    swing_deg: float = 90.0
    swing_s: float = 0.15
    back_twists: float = 2.0

    def __post_init__(self) -> None:
        if not RATES[0] <= self.rate_per_s <= RATES[1]:
            raise ValueError("a somersault rate of 0.5 to 1.5 turns a second")
        if not SWINGS_DEG[0] <= self.swing_deg <= SWINGS_DEG[1]:
            raise ValueError("the arms turn by 10 to 90 degrees")
        if not SWINGS_S[0] <= self.swing_s <= SWINGS_S[1]:
            raise ValueError("a swing of the arms takes 0.05 to 0.5 seconds")
        if not BACKS[0] <= self.back_twists <= BACKS[1]:
            raise ValueError("the arms go back about half a twist to 4 twists")


@dataclass(frozen=True)
class Moment:
    """One moment of the dive: the time in s and the angles in radians, the arms' as they have turned from the side."""

    t_s: float
    somersault: float
    tilt: float
    twist: float
    arms: float


@dataclass(frozen=True)
class Dive:
    """The swings' moments, first and back (empty where the water comes first), and the diver."""

    diver: Diver
    out: tuple[Moment, ...]
    back: tuple[Moment, ...]


def rates(omega: float, rho: float, tilt: float, twist: float) -> tuple[float, float, float]:
    """``(φ', θ', ψ')`` with the arms' share ``ρ`` of the angular momentum."""
    return (
        omega * (1 + rho * math.sin(twist) / math.cos(tilt)),
        -omega * rho * math.cos(twist),
        omega * (GAMMA * math.sin(tilt) - rho * math.tan(tilt) * math.sin(twist)),
    )


def swing(d: Diver, start: Moment, way: int) -> tuple[Moment, ...]:
    """The arms turned from ``start`` by the diver's angle, ``way`` +1 out and −1 back: every step's moment."""
    omega = 2 * math.pi * d.rate_per_s
    angle = math.radians(d.swing_deg)
    # The body leans against the arms: out, they turn the negative way about the chest's axis.
    rho = -way * ARMS_KG_M2 * angle / d.swing_s / (ACROSS_KG_M2 * omega)
    h = d.swing_s / SWING_STEPS
    p, a, b = start.somersault, start.tilt, start.twist
    moments = [start]
    for k in range(1, SWING_STEPS + 1):
        k1 = rates(omega, rho, a, b)
        k2 = rates(omega, rho, a + h / 2 * k1[1], b + h / 2 * k1[2])
        k3 = rates(omega, rho, a + h / 2 * k2[1], b + h / 2 * k2[2])
        k4 = rates(omega, rho, a + h * k3[1], b + h * k3[2])
        p, a, b = (y + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i, y in enumerate((p, a, b)))
        share = k / SWING_STEPS
        moments.append(Moment(start.t_s + share * d.swing_s, p, a, b, start.arms + way * share * angle))
    return tuple(moments)


def coast(d: Diver, start: Moment, t_s: float) -> Moment:
    """``t_s`` with the arms still since ``start``: the tilt stands, somersault and twist run evenly."""
    turned = 2 * math.pi * d.rate_per_s * (t_s - start.t_s)
    twist = start.twist + GAMMA * math.sin(start.tilt) * turned
    return Moment(t_s, start.somersault + turned, start.tilt, twist, start.arms)


def dive(d: Diver) -> Dive:
    """The two swings; the second only where it begins before the water."""
    out = swing(d, coast(d, Moment(0.0, 0.0, 0.0, 0.0, 0.0), ARMS_START_S), 1)
    end = out[-1]
    still_to_twist = max(0.0, 2 * math.pi * d.back_twists - 2 * end.twist)
    speed = 2 * math.pi * d.rate_per_s * GAMMA * math.sin(end.tilt)
    # Written as a product, so that a body that hardly leans never divides by naught.
    if still_to_twist >= speed * (FLIGHT_S - end.t_s):
        return Dive(d, out, ())
    back = swing(d, coast(d, end, end.t_s + still_to_twist / speed), -1)
    if abs(back[-1].tilt) < UPRIGHT:
        back = (*back[:-1], replace(back[-1], tilt=0.0))
    return Dive(d, out, back)


def at(way: Dive, t_s: float) -> Moment:
    """The dive at ``t_s``: exact while the arms are still, between two steps of a swing in a straight line."""
    if not 0 <= t_s <= FLIGHT_S:
        raise ValueError("a moment of the flight, 0 to 1.5 seconds")
    last = Moment(0.0, 0.0, 0.0, 0.0, 0.0)
    for part in (way.out, way.back):
        if not part or t_s <= part[0].t_s:
            break
        if t_s < part[-1].t_s:
            place = (t_s - part[0].t_s) / way.diver.swing_s * SWING_STEPS
            k = min(SWING_STEPS - 1, int(place))
            f, a, b = place - k, part[k], part[k + 1]
            return Moment(
                t_s,
                a.somersault + f * (b.somersault - a.somersault),
                a.tilt + f * (b.tilt - a.tilt),
                a.twist + f * (b.twist - a.twist),
                a.arms + f * (b.arms - a.arms),
            )
        last = part[-1]
    return coast(way.diver, last, t_s)


def energy_j(d: Diver, tilt: float) -> float:
    """The body's energy of turning at a tilt, ``½·I₁·Ω²·(1 + γ·sin²θ)``."""
    omega = 2 * math.pi * d.rate_per_s
    return ACROSS_KG_M2 * omega * omega / 2 * (1 + GAMMA * math.sin(tilt) ** 2)


@dataclass(frozen=True)
class TwistFigures:
    """What the page says of a dive."""

    #: The tilt after the first swing and as the diver meets the water, degrees.
    tilt_deg: float
    end_tilt_deg: float
    #: Twists to a somersault between the swings, and twists a second.
    per_somersault: float
    twists_per_s: float
    #: Both counts at the water, turns.
    somersaults: float
    twists: float
    #: The energy of turning before the arms move, and what they add to it, J.
    energy_j: float
    work_j: float
    #: When the arms go back, s after take-off; ``None`` where the water comes first. Whether that swing is finished.
    back_s: float | None
    finished: bool


def figures(d: Diver) -> TwistFigures:
    way = dive(d)
    end, water = way.out[-1], at(way, FLIGHT_S)
    per_somersault = GAMMA * math.sin(end.tilt)
    plain = energy_j(d, 0.0)
    return TwistFigures(
        tilt_deg=math.degrees(end.tilt),
        end_tilt_deg=math.degrees(water.tilt),
        per_somersault=per_somersault,
        twists_per_s=per_somersault * d.rate_per_s,
        somersaults=water.somersault / (2 * math.pi),
        twists=water.twist / (2 * math.pi),
        energy_j=plain,
        work_j=energy_j(d, end.tilt) - plain,
        back_s=way.back[0].t_s if way.back else None,
        finished=bool(way.back) and way.back[-1].t_s <= FLIGHT_S,
    )
