"""The clock's escapement, checked: the page's 12 lb weight falling 5 ft in eight
days, against the Antiquarian Horological Society's "about 1/8500th of a Watt"; the
pendulum with the weight unhooked, its swings to 1/e times π against its Q
(Wikipedia); the swing of 3° against Wikipedia's circular error, "about 15
seconds per day"; the deadbeat pushing at the middle, its rate against the
circular error alone (Airy, 1826); a push 1° before the middle, against Hoyng's
single-impulse escapement; and the anchor at Hoyng's own working point, against
his model escapement.

The task's references were written from memory. Airy's paper (read in 1826,
printed in the *Transactions of the Cambridge Philosophical Society* III,
105–128, 1830) was read in a transcription; its formulas are images there, so
its words are quoted, not its algebra. Hoyng's "Dynamics and performance of
clock pendulums" (*Am. J. Phys.* 82, 1053, 2014) was read as the arXiv preprint
1501.03673. Moline, Wagner and Volk's "Model of a mechanical clock escapement"
(*Am. J. Phys.* 80, 599, 2012) was behind a bot challenge at the only free copy
found and was not read; Rawlings was not reachable.

What is measured is the engine as the page runs it: the steady swing found by
stepping the pendulum beat by beat (:func:`~staunlabor.domain.experiments.escapement.figures`),
the free decay stepped to 1/e. The expected values are the sources' formulas
worked by hand: Hoyng's averaged equations never step a swing, so they check the
stepping, and the stepping checks how far averaging holds.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import escapement as engine

_URL_PENDULUM = "https://en.wikipedia.org/wiki/Pendulum"
_URL_HOYNG = "https://arxiv.org/abs/1501.03673"
_CITE_HOYNG = (
    "P. Hoyng, “Dynamics and performance of clock pendulums”, Am. J. Phys. 82 (2014) 1053–1061, "
    "doi:10.1119/1.4891667, read as arXiv:1501.03673v1"
)
_URL_AIRY = "https://www.circuitousroot.com/oldstuff/library-of-antiquarian-technology/horology/airy-1826/index.html"
_CITE_AIRY = (
    "G. B. Airy, “On the Disturbances of Pendulums and Balances, and on the Theory of Escapements”, "
    "Trans. Cambridge Phil. Soc. III, part I (1830; read 26 Nov 1826), 105–128"
)

_POWER = Source(
    cite="O. Cooke, “Time and efficiency”, Antiquarian Horological Society, blog, 8 September 2013",
    url="https://www.ahsoc.org/blog/time-and-efficiency",
    quote="A 17th century eight day longcase clock typically runs on a 12lb weight (5.44kg in new money) which drops "
    "about 5 feet in the eight days. Based on those numbers, my dimly recollected school physics tells me that such "
    "a longcase clock must use about 1/8500th of a Watt of power.",
)
_Q_COUNT = Source(
    cite="Wikipedia, “Pendulum”, §Q factor",
    url=_URL_PENDULUM,
    quote="The Q of a pendulum can be measured by counting the number of oscillations it takes for the amplitude of "
    "the pendulum's swing to decay to 1/e = 36.8% of its initial swing, and multiplying by π.",
)
_Q_HOME = Source(
    cite="Wikipedia, “Pendulum”, §Q factor",
    url=_URL_PENDULUM,
    quote="A quality home pendulum clock might have a Q of 10,000 and an accuracy of 10 seconds per month.",
)
_SERIES = Source(
    cite="Wikipedia, “Pendulum”, §Period of oscillation",
    url=_URL_PENDULUM,
    quote="T = 2π √(L/g) (1 + θ0²/16 + 11θ0⁴/3072 + ⋯) where θ0 is in radians. The difference between this true "
    "period and the period for small swings (1) above is called the circular error. In the case of a typical "
    "grandfather clock whose pendulum has a swing of 6° and thus an amplitude of 3° (0.05 radians), the difference "
    "between the true period and the small angle approximation (1) amounts to about 15 seconds per day.",
)
_AIRY_LOWEST = Source(
    cite=_CITE_AIRY + ", p. 115 (the transcription at circuitousroot.com)",
    url=_URL_AIRY,
    quote="If then an impulse be given when the pendulum is at its lowest point, c is 0, and the time of vibration is "
    "unaffected. A force f which is equal at equal distances from the lowest point on both sides accelerates the "
    "pendulum. By the general formulæ it will be found that the action on both sides of the lowest point tends to "
    "increase the arc; but that the action, before reaching the lowest point tends to diminish the time of "
    "oscillation, and that after it to increase the time, and that on the whole the time of oscillation is not "
    "altered.",
)
_AIRY_WIKI = Source(
    cite="Wikipedia, “Pendulum”, §The Airy condition",
    url=_URL_PENDULUM,
    quote="If the impulse occurs before the pendulum reaches bottom, during the downward swing, it will have the "
    "effect of shortening the pendulum's natural period, so an increase in drive force will decrease the period. … "
    "In 1826 British astronomer George Airy proved this; specifically, he proved that if a pendulum is driven by an "
    "impulse that is symmetrical about its bottom equilibrium position, the pendulum's period will be unaffected by "
    "changes in the drive force.",
)
_HOYNG_MOTION = Source(
    cite=_CITE_HOYNG + ", §II, eq. (1)",
    url=_URL_HOYNG,
    quote="ϕ̈ + 2εϕ̇ + sin ϕ = m(ϕ) . (1) Here ϕ is measured in radians, and ε and m are the friction coefficient "
    "and the driving torque (divided by the moment of inertia of the pendulum). … Time has been scaled so that the "
    "period of unperturbed, small-amplitude oscillations is 2π",
)
_HOYNG_SINGLE = Source(
    cite=_CITE_HOYNG + ", appendix C, eqs. (C1) and (C6)",
    url=_URL_HOYNG,
    quote="Here we compare it with an escapement of opposite type, that delivers in each period a single impulse at a "
    "fixed pendulum angle ϕ1 … The amplitude is then λ = (e/2πε)^1/2 and the rate is: ψ̇ − 1 = −e/(32πε) − ε tan ψ1 . "
    "(C6) The last term is the escapement error, which now either increases the rate (ψ1 < 0, impulse before a "
    "zero), or reduces it (ψ1 > 0, impulse after a zero)",
)
_HOYNG_MODEL = Source(
    cite=_CITE_HOYNG + ", §III B and §IV, eqs. (19) and (20)",
    url=_URL_HOYNG,
    quote="A constant driving torque m = µ > 0 switching to m = −µ after half a period, and so on. The switch is at a "
    "fixed (mechanically determined) pendulum angle ϕ0. … λ = ϕ0 (2µ/(πεϕ0))^1/2 , (19) … ψ̇ − 1 = −µϕ0/(8πε) + "
    "ε(2µ/(πεϕ0) − 1)^1/2 . (20) … These statements hold for the model escapement and comparable types, e.g. the "
    "recoil escapement",
)
_HOYNG_A = Source(
    cite=_CITE_HOYNG + ", §V and Fig. 4",
    url=_URL_HOYNG,
    quote="Parameters: ε = 2.5 × 10−4, ϕ0 = 0.03 … At t/2π = 150 the driving torque switches from µ0 = 2×10−5 to "
    "µ1 = 4 × 10−5 . … The initial operating point of the pendulum is A in Fig. 3, where it gains about 1.1 × 10−4 "
    "or ∼ 10 sec/day.",
)
_AIRY_RECOIL = Source(
    cite=_CITE_AIRY + ", pp. 118–119 (the transcription at circuitousroot.com)",
    url=_URL_AIRY,
    quote="In the recoil escapement, soon after the pendulum has passed its lowest position a force begins to retard "
    "it till it reaches the extremity of its vibration: then (acting still in the same direction) it accelerates it "
    "till it has again passed the lowest point by the same distance as before … The former of these, by Example 9, "
    "has no effect at all in maintaining the arc of vibration, but always diminishes the time.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.80665
_LB = 0.45359237
_FOOT = 0.3048
_DAY = 86_400.0
#: The page's clock: 12 lb falling 5 ft in eight days, a beat a second, a quarter
#: of its work to a 15 lb bob on the pendulum whose small swing takes 2 s.
_WEIGHT = 12 * _LB
_BEAT_SHARE = 0.25 * _G * 5 * _FOOT / (8 * _DAY)
_LENGTH = _G / math.pi**2
_MGL = 15 * _LB * _G * _LENGTH
_Q_HOME_VALUE = 10_000.0


def _swing(weight_kg: float, q: float) -> float:
    """Hoyng's ``λ = (e/2πε)^½``, ``e = 2E/(M·g·L)`` a period, ``ε = 1/(2Q)``."""
    e = 2 * weight_kg * _BEAT_SHARE / _MGL
    return math.sqrt(e / (2 * math.pi / (2 * q)))


def _circular(amplitude: float) -> float:
    """The circular error a day as the clock counts it, from the source's series:
    ``86400·(1/(1 + θ²/16 + 11θ⁴/3072) − 1)``."""
    return _DAY * (1 / (1 + amplitude**2 / 16 + 11 * amplitude**4 / 3072) - 1)


def _single(weight_kg: float, q: float, place_deg: float) -> float:
    """Hoyng's (C6) a day: ``−e/(32πε) − ε·tan ψ₁``, ``sin ψ₁ = ϕ₁/λ``."""
    eps, lam = 1 / (2 * q), _swing(weight_kg, q)
    return _DAY * (-(lam**2) / 16 - eps * math.tan(math.asin(math.radians(place_deg) / lam)))


#: Hoyng's working point A: ε, µ, ϕ₀; Q and the weight that give his µ.
_EPS_A, _MU_A, _PHI0 = 2.5e-4, 2e-5, 0.03
_Q_A = 1 / (2 * _EPS_A)
_WEIGHT_A = 2 * _MU_A * _PHI0 * _MGL / _BEAT_SHARE


def _model(eps: float, mu: float) -> float:
    """Hoyng's eq. (20) a day: ``−µϕ₀/(8πε) + ε·(2µ/(πεϕ₀) − 1)^½``."""
    return _DAY * (-mu * _PHI0 / (8 * math.pi * eps) + eps * math.sqrt(2 * mu / (math.pi * eps * _PHI0) - 1))


#: The weight whose steady swing is Wikipedia's 3°, at Q 10,000.
_WEIGHT_3 = _WEIGHT * (math.radians(3.0) / _swing(_WEIGHT, _Q_HOME_VALUE)) ** 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's clock (12 lb, the deadbeat
    pushing at the middle, Q 10,000, the weight hooked on), and what the case
    changes; the pendulum started again by hand."""
    out: dict[str, float | str] = {
        "weight_kg": _WEIGHT,
        "kind": "deadbeat",
        "place_deg": 0.0,
        "q": _Q_HOME_VALUE,
        "hooked": "on",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="power",
        unit="W",
        # The source's own round figure: about 1/8500 W, 117.6 µW.
        expected=lambda: 1 / 8500,
        measured=lambda: engine.figures(engine.Clock()).power_w,
        # "about": its 12 lb, 5 ft and eight days give 117.7 µW, 0.04 % more.
        tolerance=0.01,
        sources=(_POWER,),
        setting=_setting(),
    ),
    Case(
        key="decay",
        unit="",
        # Q = 1000: π times the swings to 1/e.
        expected=lambda: 1000.0,
        measured=lambda: math.pi * engine.decay_swings(1000.0, engine.START_DEG),
        # The swing of 5° is not quite a small one: its decay differs by 4·10⁻⁴.
        tolerance=1e-3,
        sources=(_Q_COUNT, _HOYNG_MOTION),
        setting=_setting(q=1000.0, hooked="off"),
    ),
    Case(
        key="circular",
        unit="s/d",
        # 3° = 0.05236 rad: 86400·(1/(1 + 1.713·10⁻⁴ + …) − 1) = −14.80 s a day, "about 15".
        expected=lambda: _circular(math.radians(3.0)),
        measured=lambda: engine.circular_s_day(math.radians(3.0)),
        # The series against the exact period: its next term is 5·10⁻¹² of the period.
        tolerance=1e-6,
        sources=(_SERIES,),
        setting=_setting(weight_kg=_WEIGHT_3),
    ),
    Case(
        key="airy",
        unit="s/d",
        # Hoyng's swing 3.045° at the page's clock; its circular error alone: −15.26 s a day.
        expected=lambda: _circular(_swing(_WEIGHT, _Q_HOME_VALUE)),
        measured=lambda: engine.figures(engine.Clock()).gain_s_day or 0.0,
        # The averaged swing is 7·10⁻⁵ smaller than the stepped one, its circular error 1.5·10⁻⁴.
        tolerance=1e-3,
        sources=(_AIRY_LOWEST, _AIRY_WIKI, _HOYNG_SINGLE),
        setting=_setting(),
    ),
    Case(
        key="before",
        unit="s/d",
        # Q 2000, the push 1° before the middle of a 1.36° swing: +23.4 − 3.1 = +20.3 s a day.
        expected=lambda: _single(_WEIGHT, 2000.0, -1.0),
        measured=lambda: engine.figures(engine.Clock(q=2000.0, place_deg=-1.0)).gain_s_day or 0.0,
        # Averaging over a swing leaves Hoyng's terms of the order ε²: here 1.3·10⁻⁴ of the rate.
        tolerance=1e-3,
        sources=(_HOYNG_SINGLE, _AIRY_LOWEST, _AIRY_WIKI),
        setting=_setting(q=2000.0, place_deg=-1.0),
    ),
    Case(
        key="anchor",
        unit="s/d",
        # ε = 2.5·10⁻⁴, µ = 2·10⁻⁵, ϕ₀ = 0.03: −8.25 + 18.04 = +9.79 s a day, "∼ 10 sec/day".
        expected=lambda: _model(_EPS_A, _MU_A),
        measured=lambda: engine.figures(engine.Clock(weight_kg=_WEIGHT_A, kind="anchor", q=_Q_A)).gain_s_day or 0.0,
        # Averaging over a swing, as above: 4·10⁻⁵ of the rate.
        tolerance=1e-3,
        sources=(_HOYNG_MODEL, _HOYNG_A, _AIRY_RECOIL),
        setting=_setting(weight_kg=_WEIGHT_A, kind="anchor", q=_Q_A),
    ),
)
