"""Throttle in the air, checked: the time of flight and the wheel's speed at the lip against published formulas; what a wheel can add to the
turning and how fast its motor turns the body back, against the numbers a paper gives for a car of 1383 kg with four motors, set here as one
wheel and one body; and, derived, the angular momentum before and after braking and the page's landing, summed up in small steps.

No source with a jumping motorbike's measured angles was found, so none of the cases holds the page's bike against a real one.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import throttle_in_air as engine

_CITE = "DART: Dual-Axis Airborne Reachability-Gated Torque-Reaction for Off-Road Vehicle Jumps, arXiv:2607.29011v2"
_URL = "https://arxiv.org/abs/2607.29011"

_FLIGHT = Source(
    cite="Wikipedia, “Projectile motion”, Time of flight or total time of the whole journey",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="Assuming the projectile starts from 0 (y₀ = 0) and using v₀ᵧ = v₀ sin(θ), this gives: t = 2v₀ sin(θ)/g. Note that we have "
    "neglected air resistance on the projectile.",
)
_ROLLING = Source(
    cite=f"{_CITE}, assumption A5",
    url=_URL,
    quote="the wheels leave the lip without longitudinal slip, so ω_{i,0} = v₀/r.",
)
_WHEEL = Source(
    cite="Passigato, Eisele, Wisselmann, Gordner, Diermeyer, motorcycle model of TU Munich, Data/Group_Rear_wheel.xml (the model of "
    "Applied Sciences 10, 6826, 2020)",
    url="https://github.com/TUMFTM/motorcycle_model",
    quote="r_RW … 0.297000 … T_RW … 0.638000",
)
_BODY = Source(
    cite="T. Fork, F. Borrelli, arXiv:2406.01726, table I",
    url="https://arxiv.org/abs/2406.01726",
    quote="I22: 60 kg m²",
)
_BUDGET = Source(
    cite=f"{_CITE}, equation (3) and the text after it",
    url=_URL,
    quote="With the in-flight spin-up margin Δω_max ≈ 70–95 rad/s at typical takeoff wheel speeds, this caps the recoverable nose-up body "
    "pitch-rate change at about 0.16–0.23 rad/s (≈ 9–13°/s)",
)
_CAR = Source(
    cite=f"{_CITE}, section III",
    url=_URL,
    quote="These are m ≈ 1383 kg and I_yy ≈ 2043 kg m², with four wheels of I_w = 1.2 kg m²",
)
_REACTION = Source(
    cite=f"{_CITE}, section III-C",
    url=_URL,
    quote="In flight, the chassis reaction to each motor torque is the torque itself, so ω̇_body ≤ Σ τ_i/I_yy ≈ 2.35 rad/s²",
)
_KEPT = Source(
    cite=f"{_CITE}, section III-B",
    url=_URL,
    quote="In flight the only external force is gravity, which acts at the center of mass and exerts no torque about it. Total angular "
    "momentum of the chassis-plus-wheels system is conserved; any change in body angular momentum is drawn from the wheels",
)
_GRAVITY = Source(
    cite="Wikipedia, “Standard gravity”",
    url="https://en.wikipedia.org/wiki/Standard_gravity",
    quote="It is a constant defined by ISO standard 80000 as 9.80665 m/s²",
)

_PAGE = engine.Jump()
_BRAKED = replace(_PAGE, action="brake")
_DRIVEN = replace(_PAGE, action="throttle")
_G = 9.80665
_RADIUS = 0.297
#: The paper's car: its four wheels as one, its 1200 N·m a wheel, and the lower end of its margin, 70 rad/s above the speed at the lip.
_FOUR = engine.Jump(
    rate_deg_s=0.0,
    action="throttle",
    at_s=0.0,
    top_m_s=15.0 + 70 * _RADIUS,
    torque_nm=4800.0,
    wheel_kg_m2=4.8,
    body_kg_m2=2043.0,
)
#: Early enough that the car's wheels are still running up, s.
_EARLY = 0.05


def _landing_in_steps() -> float:
    """The page's jump with throttle after 0.3 s, by hand in steps of a hundredth of a millisecond: 300 N·m between wheel and bike, until the rim
    runs at 30 m/s past the saddle."""
    flight, step = 2 * 15.0 * math.sin(math.radians(25)) / _G, 1e-5
    steps = round(flight / step)
    step = flight / steps
    pitch, rate, wheel = math.radians(25), math.radians(-45), 15.0 / _RADIUS
    for k in range(steps):
        if k * step >= 0.3 and wheel + rate < 30.0 / _RADIUS:
            rate += 300.0 / 60.0 * step
            wheel += 300.0 / 0.638 * step
        pitch += rate * step
    return math.degrees(pitch)


def _turns_a_second() -> float:
    """The untouched wheel, from how far it has turned by the landing."""
    flight = engine.figures(_PAGE).flight_s
    return engine.moment(_PAGE, flight).turned_rad / (2 * math.pi * flight)


CASES: tuple[Case, ...] = (
    Case(
        key="flight",
        unit="s",
        expected=lambda: 2 * 15.0 * math.sin(math.radians(25)) / _G,
        measured=lambda: engine.figures(_PAGE).flight_s,
        tolerance=1e-9,
        sources=(_FLIGHT, _GRAVITY),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="rolling",
        unit="1/s",
        expected=lambda: 15.0 / _RADIUS / (2 * math.pi),
        measured=_turns_a_second,
        tolerance=1e-9,
        sources=(_ROLLING, _WHEEL),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="budget",
        unit="°/s",
        # Σ I·Δω/I_yy = 4 · 1.2 · 70/2043 = 0.164 rad/s, the paper's 0.16.
        expected=lambda: math.degrees(4 * 1.2 * 70 / 2043),
        measured=lambda: engine.figures(_FOUR).gain_deg_s,
        # The paper takes the wheels' speeds in space, the page the speed past the saddle: apart by 4.8/2043 = 0.23 %.
        tolerance=3e-3,
        sources=(_BUDGET, _CAR),
        setting=dict(asdict(_FOUR)),
    ),
    Case(
        key="reaction",
        unit="°/s²",
        expected=lambda: math.degrees(4 * 1200 / 2043),
        measured=lambda: engine.moment(_FOUR, _EARLY).rate_deg_s / _EARLY,
        tolerance=1e-9,
        sources=(_REACTION, _CAR),
        setting=dict(asdict(_FOUR)),
    ),
    Case(
        key="kept",
        unit="kg·m²/s",
        # At the lip: the wheel's 0.638 · 15/0.297 forwards and the bike's 60 · π/4, nose dropping.
        expected=lambda: 0.638 * 15.0 / _RADIUS + 60.0 * math.pi / 4,
        measured=lambda: engine.figures(_BRAKED).total_nms,
        tolerance=1e-9,
        sources=(_KEPT, _WHEEL, _BODY),
        setting=dict(asdict(_BRAKED)),
        derived=True,
    ),
    Case(
        key="landing",
        unit="°",
        expected=_landing_in_steps,
        measured=lambda: engine.figures(_DRIVEN).land_deg,
        # The steps' own error: the last one overshoots the wheel's limit, a few thousandths of a degree by the landing.
        tolerance=1e-3,
        sources=(_REACTION, _KEPT, _FLIGHT),
        setting=dict(asdict(_DRIVEN)),
        derived=True,
    ),
)
