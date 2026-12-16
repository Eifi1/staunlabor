"""The inverted pendulum's time loop: the plant stepped between the
controller's samples, the controller by its mode, the drive's limits, and the
verdict whether the links survive a push.

At every sample the controller reads the state and issues a command; the
command reaches the drive :func:`~cart_pole_control.delay` samples later (the
inputs in flight), and the drive holds it until the next sample, cut to its
speed (:func:`_driven`). Between samples the plant is stepped by the shared
Runge–Kutta at the sample's period cut into equal steps of at most 1 ms
(:func:`plant_step`). The controller's modes:

* ``balance``: the LQR at the top (``cart_pole_control``), on the angles
  wrapped to the nearest upright;
* ``energy``: one link swung up by Åström and Furuta's law
  (``cart_pole_swing.energy_law``), caught by ``balance`` within
  :data:`~cart_pole_swing.CATCH_RAD` of the top;
* ``track``: two or three links swung up along their path, the time-varying
  LQR adding its correction (``cart_pole_swing.tracking``), handed to
  ``balance`` where the path ends;
* ``off``: the drive brakes the cart to rest and the links do as they will.

The controller gives up (``off``) once a balanced link falls past the
horizontal, a tracked link strays :data:`LOST_RAD` from its path, or the cart
reaches the rail's end (where it stops dead, ``cart_pole.stopped``).

**The verdict** (:func:`holds`): the links upright at rest, the top weight
pushed by :data:`NUDGE_N_S` at the first sample, and :data:`VERDICT_S` seconds
of the loop; they hold if the controller is still balancing then.
:func:`least_rate_hz` and :func:`most_latency_s` halve their way to the edges,
taking the verdict as falling on one side of an edge only (true of the page's
chains to the samples the map has; ``scripts/write-cartpole-paths.py`` writes
the map once).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.cart_pole import (
    ACCEL_MAX,
    RAIL_M,
    SPEED_MAX,
    Chain,
    fallen,
    pushed,
    rhs,
    size,
    stopped,
    wrapped,
)
from staunlabor.domain.experiments.cart_pole_control import (
    LATENCY_MAX_S,
    RATE_MAX_HZ,
    RATE_MIN_HZ,
    Controller,
    Design,
    command,
    delay,
    design,
    period,
)
from staunlabor.domain.experiments.cart_pole_matrix import cos, matvec
from staunlabor.domain.experiments.cart_pole_swing import CATCH_RAD, SwingPath, Tracking, energy_law, hanging, tracking
from staunlabor.domain.experiments.numerics import STEP_S, rk4

#: The nudge: a push along the rail on the top weight, N·s (a 100 g weight
#: set going at 5 cm/s if it were free).
NUDGE_N_S = 0.005
#: How long the verdict watches after the nudge, s.
VERDICT_S = 5.0
#: How far a tracked link may stray from its path before the controller gives up, rad.
LOST_RAD = 0.6
#: Halvings of :func:`least_rate_hz`.
HALVINGS = 12


@dataclass(frozen=True)
class Twin:
    """The loop's state: the plant, the controller's mode, the commands in
    flight (oldest first), the sample count and, tracking, the path's index
    of the next command."""

    y: tuple[float, ...]
    mode: str
    in_flight: tuple[float, ...]
    sample: int = 0
    index: int = 0
    #: Why the controller gave up: ``fell``, ``lost`` or ``rail``; empty while it has not.
    failed: str = ""


def plant_step(ctrl: Controller) -> tuple[float, int]:
    """The plant's step and the steps per sample: the period cut into equal
    steps of at most :data:`~numerics.STEP_S`."""
    steps = max(1, math.ceil(period(ctrl) / STEP_S - 1e-9))
    return period(ctrl) / steps, steps


def upright(chain: Chain, ctrl: Controller) -> Twin:
    return Twin(y=(0.0,) * size(chain), mode="balance", in_flight=(0.0,) * delay(ctrl))


def hung(chain: Chain, ctrl: Controller) -> Twin:
    """Hanging at rest in the middle, the controller off."""
    n = chain.links
    links = hanging(chain)
    return Twin(y=(0.0, *links[:n], 0.0, *links[n:]), mode="off", in_flight=(0.0,) * delay(ctrl))


def swung(chain: Chain, ctrl: Controller) -> Twin:
    """Hanging at rest in the middle, the swing-up started."""
    return replace(hung(chain, ctrl), mode="energy" if chain.links == 1 else "track")


def nudged(chain: Chain, twin: Twin, impulse_n_s: float = NUDGE_N_S) -> Twin:
    return replace(twin, y=pushed(chain, twin.y, impulse_n_s))


def _wrapped_state(chain: Chain, y: tuple[float, ...]) -> list[float]:
    n = chain.links
    return [y[0], *(wrapped(t) for t in y[1 : n + 1]), *y[n + 1 :]]


def _tracked(chain: Chain, twin: Twin, track: Tracking, dz: Design) -> float:
    """The path's acceleration for the command's landing and the time-varying
    gain on the state predicted to then along the path."""
    n, last = chain.links, len(track.states) - 1
    j = twin.index
    now = max(0, j - dz.delay)
    ref = track.states[min(now, last)]
    dev = [twin.y[0] - ref[0], *(wrapped(a - b) for a, b in zip(twin.y[1 : n + 1], ref[1 : n + 1], strict=True))]
    dev += [a - b for a, b in zip(twin.y[n + 1 :], ref[n + 1 :], strict=True)]
    for i, u in enumerate(twin.in_flight):
        at = min(max(0, j - dz.delay + i), last)
        moved = matvec(track.phis[at], dev)
        dev = [m + g * (u - track.inputs[at]) for m, g in zip(moved, track.gammas[at], strict=True)]
    at = min(j, last)
    u = track.inputs[at] - sum(k * d for k, d in zip(track.gains[at], dev, strict=True))
    return max(-ACCEL_MAX, min(ACCEL_MAX, u))


def _lost(chain: Chain, twin: Twin, track: Tracking, d: int) -> bool:
    n, last = chain.links, len(track.states) - 1
    ref = track.states[min(max(0, twin.index - d), last)]
    return any(abs(wrapped(a - b)) > LOST_RAD for a, b in zip(twin.y[1 : n + 1], ref[1 : n + 1], strict=True))


def _mode_after(chain: Chain, twin: Twin, track: Tracking | None, d: int) -> Twin:
    """The controller's mode at this sample: caught, handed over or given up."""
    if twin.mode == "energy" and cos(twin.y[1]) > cos(CATCH_RAD):
        return replace(twin, mode="balance")
    if twin.mode == "track" and track is not None:
        if _lost(chain, twin, track, d):
            return replace(twin, mode="off", failed="lost")
        if twin.index > len(track.states) - 1:
            return replace(twin, mode="balance")
    if twin.mode == "balance" and fallen(chain, twin.y):
        return replace(twin, mode="off", failed="fell")
    return twin


def _command(chain: Chain, twin: Twin, dz: Design, track: Tracking | None) -> float:
    if twin.mode == "balance":
        return command(dz, _wrapped_state(chain, twin.y), list(twin.in_flight))
    if twin.mode == "energy":
        return energy_law(chain, twin.y)
    if twin.mode == "track" and track is not None:
        return _tracked(chain, twin, track, dz)
    return 0.0


def _driven(chain: Chain, twin: Twin, u: float, ts: float) -> tuple[Twin, float]:
    """The command into the pipeline and the acceleration the drive applies
    over this sample, cut to its speed; switched off, the drive brakes the cart."""
    v = twin.y[chain.links + 1]
    if twin.mode == "off":
        return replace(twin, in_flight=(0.0,) * len(twin.in_flight)), max(-ACCEL_MAX, min(ACCEL_MAX, -v / ts))
    if twin.in_flight:
        applied, flight = twin.in_flight[0], (*twin.in_flight[1:], u)
    else:
        applied, flight = u, ()
    applied = max((-SPEED_MAX - v) / ts, min((SPEED_MAX - v) / ts, applied))
    return replace(twin, in_flight=flight), applied


def at_sample(chain: Chain, ctrl: Controller, twin: Twin, dz: Design, track: Tracking | None = None):
    """One sample: the mode, the command, the drive. Returns the twin and the
    acceleration held until the next sample."""
    twin = _mode_after(chain, twin, track, dz.delay)
    u = _command(chain, twin, dz, track)
    twin, applied = _driven(chain, twin, u, period(ctrl))
    return replace(twin, sample=twin.sample + 1, index=twin.index + (twin.mode == "track")), applied


def between(chain: Chain, ctrl: Controller, twin: Twin, applied: float, force=(0.0, 0.0)) -> Twin:
    """The plant from one sample to the next; at the rail's end the cart stops
    dead and the controller gives up."""
    h, steps = plant_step(ctrl)
    f = rhs(chain, applied, force)
    y = twin.y
    for _ in range(steps):
        y = rk4(f, 0.0, y, h)
        if abs(y[0]) >= RAIL_M:
            return replace(twin, y=stopped(chain, y), mode="off", failed="rail", in_flight=(0.0,) * len(twin.in_flight))
    return replace(twin, y=y)


@dataclass(frozen=True)
class CartPoleRun:
    """A run sampled at the controller's samples, thinned to every ``every``-th."""

    t: tuple[float, ...]
    x_m: tuple[float, ...]
    angles_deg: tuple[tuple[float, ...], ...]
    accel: tuple[float, ...]
    modes: tuple[str, ...]
    failed: str


def run(
    chain: Chain, ctrl: Controller, start: str, duration_s: float, path: SwingPath | None = None, every: int = 1
) -> CartPoleRun:
    """The loop from ``upright`` (nudged at the first sample), ``hanging`` (the
    controller off) or ``swing`` (the swing-up started; ``path`` for two or
    three links), for ``duration_s``."""
    dz = design(chain, ctrl)
    track = tracking(chain, path, ctrl) if start == "swing" and chain.links > 1 and path is not None else None
    if start == "upright":
        twin = nudged(chain, upright(chain, ctrl))
    elif start == "hanging":
        twin = hung(chain, ctrl)
    elif start == "swing":
        if chain.links > 1 and path is None:
            raise ValueError("two or three links swing up along a path")
        twin = swung(chain, ctrl)
    else:
        raise ValueError("a run starts upright, hanging or swinging up")
    samples = round(duration_s * ctrl.rate_hz)
    ts, xs, angles, accels, modes = [], [], [], [], []
    for k in range(samples):
        twin, applied = at_sample(chain, ctrl, twin, dz, track)
        if k % every == 0:
            ts.append(k * period(ctrl))
            xs.append(twin.y[0])
            angles.append(tuple(math.degrees(wrapped(a)) for a in twin.y[1 : chain.links + 1]))
            accels.append(applied)
            modes.append(twin.mode)
        twin = between(chain, ctrl, twin, applied)
    return CartPoleRun(tuple(ts), tuple(xs), tuple(angles), tuple(accels), tuple(modes), twin.failed)


def holds(chain: Chain, ctrl: Controller) -> bool:
    """Whether the controller keeps the links up after the nudge."""
    dz = design(chain, ctrl)
    twin = nudged(chain, upright(chain, ctrl))
    for _ in range(round(VERDICT_S * ctrl.rate_hz)):
        twin, applied = at_sample(chain, ctrl, twin, dz)
        if twin.mode != "balance":
            return False
        twin = between(chain, ctrl, twin, applied)
    return twin.mode == "balance" and not fallen(chain, twin.y)


def least_rate_hz(chain: Chain, latency_s: float = 0.0) -> float | None:
    """The lowest sample rate at which the links hold the nudge, Hz, by
    halving between the slider's ends; ``None`` where even the fastest fails."""
    if not holds(chain, Controller(RATE_MAX_HZ, latency_s)):
        return None
    lo, hi = RATE_MIN_HZ, RATE_MAX_HZ
    if holds(chain, Controller(lo, latency_s)):
        return lo
    for _ in range(HALVINGS):
        mid = math.sqrt(lo * hi)
        if holds(chain, Controller(mid, latency_s)):
            hi = mid
        else:
            lo = mid
    return hi


def most_latency_s(chain: Chain, rate_hz: float) -> float | None:
    """The largest latency, in whole samples, at which the links hold the
    nudge, s; ``None`` where even none fails."""
    if not holds(chain, Controller(rate_hz, 0.0)):
        return None
    lo, hi = 0, math.floor(LATENCY_MAX_S * rate_hz + 1e-9)
    if holds(chain, Controller(rate_hz, hi / rate_hz)):
        return hi / rate_hz
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if holds(chain, Controller(rate_hz, mid / rate_hz)):
            lo = mid
        else:
            hi = mid
    return lo / rate_hz
