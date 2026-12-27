"""Why the room keeps turning (the page ``dizzy``): somebody on a swivel chair in the dark, and how the turning feels,
from the liquid ring in the inner ear.

**The canal.** A semicircular canal is a ring of liquid closed by an elastic flap, the cupula, in which the sensing hairs
stand. W. Steinhausen (1933; translated by Straka, Paulin and Hoffman, Front. Neurol. 12, 676723, 2021) wrote its movement as
a heavily damped pendulum, ``m·x″ + k·(x′ − ξ′) = −a²·(x − ξ)``, ``ξ`` the wall and ``x`` the liquid with the cupula. For
the shift ``z = x − ξ`` that is ``z″ + z′·(1/T₁ + 1/T₂) + z/(T₁·T₂) = −ω′``: a short time ``T₁`` in which the liquid's thrust
dies out, and a long one ``T₂`` in which the cupula pushes it back. With ``T₁`` a thousandth of ``T₂`` (5 ms and seconds; Wikipedia,
"Vestibular system", from Xu and Tan 2000) the shift is ``z ≈ −T₁·c``, and ``c`` follows

    ``c′ = ω′ − c/T₂``

(:func:`followed_deg_s`): every change of the turning at once, a steady turning less and less. So the ear reports a start,
then falls silent, and reports the stop as a start the other way. The liquid itself does not go round: at 90° a second it is
shifted by less than half a degree of the ring.

**The feeling** follows the same equation with a longer time ``τ``. Measured on a chair in the dark, 90° a second, by how fast
people turned a wheel to match what they felt: 8.89 s on average for people who do not dance, 7.24 s for ballet dancers
(Nigmatullina et al., Cereb. Cortex 25, 554, 2015); others found 25.6 s (Bronstein et al. 2008). For the cupula itself Dai et al. (1999)
fitted 4.2 s; other estimates go up to 20 s. That one time constant describes the feeling is that study's fit;
Bertolini et al. (2011) need two, with a plateau at the start.

**What is felt in all** (derived). Since ``f′ = ω′ − f/τ``, the angle felt is ``τ·(ω − f)``: it runs up while one turns, and
once both are over it is back at naught. In the model one feels turned back as far as one felt turned forward.

**The line under which nothing is felt**, 2.8° a second, is the mean threshold for slow turning in the dark (a cycle of 20 s; Grabherr et
al. 2008), taken here for the end of the feeling.

**What it leaves out.** The eyes (with them open the room seems to go round, since they keep drifting; seeing also shortens it),
the other two canals and a tilted head, the plateau, the slow adaptation that lets the feeling overshoot, nausea, and the
spread between people. The felt speed's size is set to the true one at the start: the study measured only how it fades.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The start: from rest to the full speed in this time, s, as the study's chair does it.
RAMP_S = 0.5
#: Below this the turning counts as not felt, degrees a second (Grabherr et al. 2008, at 0.05 Hz).
FADED_DEG_S = 2.8
#: T₁ and T₂: the liquid's short time and the cupula's long one, s.
LIQUID_S = 0.005
CUPULA_S = 4.2
#: τ: the feeling's time constant, s, the mean of people who do not dance and of ballet dancers.
UNTRAINED_S = 8.89
DANCERS_S = 7.24
#: The page's bounds: how fast, degrees a second, for how long, the braking, and the feeling's time constant, s.
SPEED_DEG_S = (10.0, 180.0)
TURN_S = (1.0, 120.0)
BRAKE_S = (0.5, 60.0)
TAU_S = (2.0, 30.0)


@dataclass(frozen=True)
class Spin:
    #: ω₀: the chair's speed, degrees a second.
    speed_deg_s: float = 90.0
    #: From the start until the brake is put on, s.
    turn_s: float = 60.0
    brake_s: float = 0.5
    #: τ: how slowly the feeling fades, s.
    tau_s: float = UNTRAINED_S

    def __post_init__(self) -> None:
        bounds = (
            ("the chair's speed, °/s,", self.speed_deg_s, SPEED_DEG_S),
            ("the time until the brake, s,", self.turn_s, TURN_S),
            ("the braking, s,", self.brake_s, BRAKE_S),
            ("the feeling's time constant, s,", self.tau_s, TAU_S),
        )
        for name, value, (low, high) in bounds:
            if not low <= value <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


def _followed(start: float, slope: float, s: float, tau: float) -> float:
    """``c`` after ``s`` seconds at one steady ``ω′``: what was there fades, and the change builds up."""
    return start * math.exp(-s / tau) - slope * tau * math.expm1(-s / tau)


def followed_deg_s(spin: Spin, t: float, tau: float) -> float:
    """What a sense with the time constant ``tau`` makes of the chair's turning ``t`` seconds after the start."""
    value = _followed(0.0, spin.speed_deg_s / RAMP_S, min(t, RAMP_S), tau)
    if t > RAMP_S:
        value = _followed(value, 0.0, min(t, spin.turn_s) - RAMP_S, tau)
    if t > spin.turn_s:
        value = _followed(value, -spin.speed_deg_s / spin.brake_s, min(t - spin.turn_s, spin.brake_s), tau)
    return _followed(value, 0.0, max(0.0, t - spin.turn_s - spin.brake_s), tau)


@dataclass(frozen=True)
class State:
    #: The chair: its speed, degrees a second, and how far it has turned, degrees.
    speed_deg_s: float
    angle_deg: float
    #: The feeling: its speed and how far one feels turned.
    felt_deg_s: float
    felt_angle_deg: float
    #: How far the liquid is shifted in its ring, degrees; against the turning as it starts.
    shift_deg: float


def state(spin: Spin, t: float) -> State:
    """The chair, the feeling and the liquid ``t`` seconds after the start."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time runs from the start")
    begun = min(t, RAMP_S)
    braked = min(max(0.0, t - spin.turn_s), spin.brake_s)
    speed = spin.speed_deg_s * (begun / RAMP_S - braked / spin.brake_s)
    steady = max(0.0, min(t, spin.turn_s) - RAMP_S)
    ways = begun**2 / (2 * RAMP_S) + steady + braked - braked**2 / (2 * spin.brake_s)
    felt = followed_deg_s(spin, t, spin.tau_s)
    return State(
        speed_deg_s=speed,
        angle_deg=spin.speed_deg_s * ways,
        felt_deg_s=felt,
        felt_angle_deg=spin.tau_s * (speed - felt),
        shift_deg=-LIQUID_S * followed_deg_s(spin, t, CUPULA_S),
    )


@dataclass(frozen=True)
class DizzyFigures:
    #: How many turns the chair makes in all, and how many are felt forward; as many are felt back.
    turns: float
    felt_turns: float
    #: When, still turning, one no longer feels it, s after the start; none if the brake comes first.
    unfelt_s: float | None
    #: Felt just before the brake, and as the chair stands, degrees a second.
    before_deg_s: float
    after_deg_s: float
    #: How long after the chair stands the false turning is over the threshold, s.
    lasts_s: float
    #: The liquid's largest shift in its ring, degrees.
    shift_deg: float


def _fades_s(deg_s: float, tau: float) -> float:
    """How long until a feeling of this size is under the threshold."""
    return tau * math.log(max(1.0, abs(deg_s) / FADED_DEG_S))


def figures(spin: Spin) -> DizzyFigures:
    """The page's numbers for one ride."""
    w, tau = spin.speed_deg_s, spin.tau_s
    stands = spin.turn_s + spin.brake_s
    before = followed_deg_s(spin, spin.turn_s, tau)
    after = followed_deg_s(spin, stands, tau)
    unfelt = RAMP_S + _fades_s(followed_deg_s(spin, RAMP_S, tau), tau)
    # While braking the feeling passes naught here; from then on one feels turned back.
    turns_over = tau * math.log1p(before * spin.brake_s / (w * tau))
    return DizzyFigures(
        turns=state(spin, stands).angle_deg / 360,
        felt_turns=tau * w * (1 - turns_over / spin.brake_s) / 360,
        unfelt_s=unfelt if unfelt <= spin.turn_s else None,
        before_deg_s=before,
        after_deg_s=after,
        lasts_s=_fades_s(after, tau),
        shift_deg=max(abs(state(spin, t).shift_deg) for t in (RAMP_S, stands)),
    )
