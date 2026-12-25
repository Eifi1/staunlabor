"""The turning felt after the stop, checked: the time constant with which it fades, read off the engine's own feeling, against
the means Nigmatullina and others measured for people who do not dance and for ballet dancers; the cupula's, read off
the engine's liquid, against Dai and others' fit; the stop as strong as the start, as the first study says; and, derived,
the liquid's shift against Steinhausen's pendulum stepped whole, and the turns felt against the feeling's equation stepped.

What the sources disagree on is said on the page, not checked: Bronstein and others found 25.6 s where the first study found
8.89, and estimates of the human cupula's constant run from 4 to 20 s.

There is no time loop on the page: the port (``simulate/dizzy.ts``) is held to this engine by ``simulate/cases``; what is
measured here is the engine's :func:`state` and :func:`figures`, what the page draws and shows.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import semicircular_canals as engine

_NIGMATULLINA = (
    "Y. Nigmatullina, P. J. Hellyer, P. Nachev, D. J. Sharp, B. M. Seemungal, “The Neuroanatomical Correlates of "
    "Training-Related Perceptuo-Reflex Uncoupling in Dancers”, Cereb. Cortex 25, 554–562 (2015), "
    "doi 10.1093/cercor/bht266"
)
_URL_DANCERS = "https://doi.org/10.1093/cercor/bht266"

_MEANS = Source(
    cite=f"{_NIGMATULLINA}, Results",
    url=_URL_DANCERS,
    quote="Perceptual TCs ranged from 3.1 to 11 s in dancers (mean = 7.24 s, SD = 2.17) and from 5 to 14.5 s in controls "
    "(mean = 8.89, SD = 2.68).",
)
_CONSTANT = Source(
    cite=f"{_NIGMATULLINA}, Methods, on the time constant (TC)",
    url=_URL_DANCERS,
    quote="The TC is roughly equivalent to the time taken for the slow-phase eye velocity (or intensity of vertigo "
    "perception) to decrease by 63.2% from an initial value.",
)
_MIRROR = Source(
    cite=f"{_NIGMATULLINA}, Methods",
    url=_URL_DANCERS,
    quote="This “stopping response” velocity step evokes perceptual and VOR responses that are identical in magnitude to "
    "those induced by the starting response, but are now oppositely directed.",
)
_DAI = Source(
    cite="M. Dai, A. Klein, B. Cohen, T. Raphan, “Model-based study of the human cupular time constant”, "
    "J. Vestib. Res. 9, 293–301 (1999), abstract, doi 10.3233/VES-1999-9407",
    url="https://doi.org/10.3233/VES-1999-9407",
    quote="The mean cupular time constant for 10 human subjects was 4.2 +/- 0.6 s.",
)
_STEINHAUSEN = Source(
    cite="W. Steinhausen (1933), translated in H. Straka, M. G. Paulin, L. F. Hoffman, “Translations of Steinhausen’s "
    "Publications Provide Insight Into Their Contributions to Peripheral Vestibular Neuroscience”, Front. Neurol. 12, "
    "676723 (2021), equation 1, doi 10.3389/fneur.2021.676723",
    url="https://doi.org/10.3389/fneur.2021.676723",
    quote="In this equation, x is the motion coordinate of the cupula (or rather of the endolymph), ξ the motion "
    "coordinate of the wall, t, time, m, mass of the endolymph including the relatively small mass of the cupula, k, the "
    "friction coefficient and a2, the constant of the mechano-elastic force that causes the cupula to return to the null "
    "position.",
)
_SHORT = Source(
    cite="Wikipedia, “Vestibular system”, §Mechanics",
    url="https://en.wikipedia.org/wiki/Vestibular_system",
    quote="For humans, the time constants T1 and T2 are approximately 5 ms and 20 s, respectively.",
)
_DECAY = Source(
    cite=f"{_NIGMATULLINA}, Methods",
    url=_URL_DANCERS,
    quote="Any exponential decay, including the VOR or perceptual responses following a velocity step, can be described "
    "by: N(t) = N0e−kt, where t is the time, N(t) the intensity of vertigo or VOR slow-phase velocity at time t, N0 the "
    "initial (at t = 0) peak intensity of vertigo or VOR slow-phase velocity, e exponential function, and 1/k the "
    "exponential time constant (TC).",
)

#: The page's ride: a minute at 90° a second, stopped in half a second, as the study's.
_PAGE = engine.Spin()
#: Ten seconds of turning and ten of braking: the feeling passes naught in the middle of the braking.
_SLOW_STOP = engine.Spin(turn_s=10.0, brake_s=10.0)
_SHORT_RIDE = engine.Spin(turn_s=10.0)
#: When the liquid is looked at, s: two seconds after the chair stands.
_LOOK_S = 12.5


def _constant_s(sense: Callable[[float], float]) -> float:
    """How long something takes to fall by 1 − 1/e after the chair stands, from two looks five seconds apart."""
    stands = _PAGE.turn_s + _PAGE.brake_s
    return 5.0 / math.log(sense(stands + 1.0) / sense(stands + 6.0))


def _turning(spin: engine.Spin, t: float) -> float:
    """``ω′`` in the middle of a step that begins no phase and ends none."""
    if t < engine.RAMP_S:
        return spin.speed_deg_s / engine.RAMP_S
    return -spin.speed_deg_s / spin.brake_s if spin.turn_s < t < spin.turn_s + spin.brake_s else 0.0


def _stepped_shift() -> float:
    """Steinhausen's pendulum in whole, by Runge–Kutta, a millisecond a step: ``z`` two seconds after the stop."""
    one, two = engine.LIQUID_S, engine.CUPULA_S
    z = v = 0.0
    dt = 1e-3

    def push(z: float, v: float, change: float) -> float:
        return -change - v * (1 / one + 1 / two) - z / (one * two)

    for n in range(round(_LOOK_S / dt)):
        change = _turning(_SHORT_RIDE, (n + 0.5) * dt)
        a1 = push(z, v, change)
        v2, a2 = v + dt / 2 * a1, push(z + dt / 2 * v, v + dt / 2 * a1, change)
        v3, a3 = v + dt / 2 * a2, push(z + dt / 2 * v2, v + dt / 2 * a2, change)
        v4, a4 = v + dt * a3, push(z + dt * v3, v + dt * a3, change)
        z += dt / 6 * (v + 2 * v2 + 2 * v3 + v4)
        v += dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    return z


def _stepped_turns() -> float:
    """``f′ = ω′ − f/τ`` stepped by a hundredth of a second and added up while it is forward, in turns."""
    tau, dt = _SLOW_STOP.tau_s, 0.01
    felt = angle = 0.0
    for n in range(2000):
        change = _turning(_SLOW_STOP, (n + 0.5) * dt)
        k1 = change - felt / tau
        k2 = change - (felt + dt / 2 * k1) / tau
        k3 = change - (felt + dt / 2 * k2) / tau
        k4 = change - (felt + dt * k3) / tau
        after = felt + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        angle += dt / 6 * (max(0.0, felt) + 4 * max(0.0, felt + dt / 2 * k2) + max(0.0, after))
        felt = after
    return angle / 360


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's ride, and what the case changes."""
    out: dict[str, float | str] = {
        "speed_deg_s": 90.0,
        "turn_s": 60.0,
        "brake_s": 0.5,
        "tau_s": engine.UNTRAINED_S,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="untrained",
        unit="s",
        expected=lambda: 8.89,
        measured=lambda: _constant_s(lambda t: engine.state(_PAGE, t).felt_deg_s),
        # The page takes the mean itself: rounding only.
        tolerance=1e-9,
        sources=(_MEANS, _CONSTANT),
        setting=_setting(),
    ),
    Case(
        key="dancers",
        unit="s",
        expected=lambda: 7.24,
        measured=lambda: _constant_s(lambda t: engine.state(engine.Spin(tau_s=engine.DANCERS_S), t).felt_deg_s),
        # As above.
        tolerance=1e-9,
        sources=(_MEANS, _CONSTANT),
        setting=_setting(tau_s=engine.DANCERS_S),
    ),
    Case(
        key="cupula",
        unit="s",
        expected=lambda: 4.2,
        measured=lambda: _constant_s(lambda t: engine.state(_PAGE, t).shift_deg),
        # As above.
        tolerance=1e-9,
        sources=(_DAI,),
        setting=_setting(),
    ),
    Case(
        key="mirror",
        unit="",
        # "identical in magnitude": one to one.
        expected=lambda: 1.0,
        measured=lambda: -engine.figures(_PAGE).after_deg_s / engine.state(_PAGE, engine.RAMP_S).felt_deg_s,
        # After a minute 0.12 % of the start is still felt, the other way: 0.9988.
        tolerance=2e-3,
        sources=(_MIRROR,),
        setting=_setting(),
    ),
    Case(
        key="pendulum",
        unit="°",
        expected=_stepped_shift,
        measured=lambda: engine.state(_SHORT_RIDE, _LOOK_S).shift_deg,
        # The engine lets the liquid's 5 ms pass at once: it leaves out a share of T₁/T₂, a thousandth.
        tolerance=2e-3,
        sources=(_STEINHAUSEN, _SHORT, _DAI),
        derived=True,
        setting=_setting(turn_s=10.0),
    ),
    Case(
        key="felt_turns",
        unit="",
        expected=_stepped_turns,
        measured=lambda: engine.figures(_SLOW_STOP).felt_turns,
        # The one step in which the feeling passes naught is added up less finely.
        tolerance=1e-6,
        sources=(_DECAY,),
        derived=True,
        setting=_setting(turn_s=10.0, brake_s=10.0),
    ),
)
