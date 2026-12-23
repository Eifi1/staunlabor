"""The chain reaction on a leash, checked: half a second without the latecomers, against
the handbook's ``N = N₀·k^n`` over five thousand generations; the period of Glasstone and
Sesonske's example; the first jump at 200 pcm, against the formula with Wikipedia's rounded
``β``; how late the latecomers come on average, against the handbook's own table; how
slowly a chain dies out with the rods far in; and where the brake of warmth brings the
power to rest (derived).

The engine takes its six groups from Wikipedia's table (after Lamarsh, Keepin, and
Glasstone and Sesonske); the handbook prints a slightly different one, so the mean delay is
a check between two sources. What is measured is the engine's :func:`figures` and its run
through time, the numbers the page shows. The one group of the handbook's own examples
(18.1 s at ``k`` = 1.0025) is not checked: it assumes another ``β`` and one ``λ``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chain_reaction as engine

_URL_DELAYED = "https://en.wikipedia.org/wiki/Delayed_neutron"
_URL_INHOUR = "https://en.wikipedia.org/wiki/Inhour_equation"
_URL_CHAIN = "https://en.wikipedia.org/wiki/Nuclear_chain_reaction"
_URL_DOE = "https://www.standards.doe.gov/standards-documents/1000/1019-bhdbk-1993-v2"
_CITE_DOE = "U.S. DOE Fundamentals Handbook, Nuclear Physics and Reactor Theory, vol. 2 (DOE-HDBK-1019/2-93, 1993)"

_GENERATIONS = Source(
    cite=f"{_CITE_DOE}, module 3, “Reactivity Summary”",
    url=_URL_DOE,
    quote="The number of neutrons present in the core after a given number of generations is calculated using "
    "Equation (3-4). Nn = No (keff)^n",
)
_LIFETIME = Source(
    cite="Wikipedia, “Nuclear chain reaction”, §Prompt neutron lifetime",
    url=_URL_CHAIN,
    quote="For “thermal” (slow-neutron) fission reactors, the typical prompt neutron lifetime is on the order of "
    "10⁻⁴ seconds, and for fast fission reactors, the prompt neutron lifetime is on the order of 10⁻⁷ seconds.",
)
_GLASSTONE = Source(
    cite="Wikipedia, “Delayed neutron”, §Importance in nuclear reactors (after S. Glasstone, A. Sesonske, Nuclear "
    "Reactor Engineering, 4th ed. 1994, pp. 249–250)",
    url=_URL_DELAYED,
    quote="For example, with a neutron lifetime of 10⁻³ s and a reactivity step of 0.0022, the reactor period would be "
    "0.45 s without delayed neutrons, but is 14 s with them.",
)
_INHOUR = Source(
    cite="Wikipedia, “Inhour equation”, equation 1",
    url=_URL_INHOUR,
    quote="ρ(reactivity) = l/Tp + Σᵢ₌₁⁶ βi/(1 + λi·Tp) … ρ is the reactivity, l is the prompt neutron lifetime, Tp is "
    "the reactor period, βi is the fraction of delayed neutrons of the ith kind, λi is the precursor decay constant "
    "of the ith kind",
)
_JUMP = Source(
    cite="Wikipedia, “Delayed neutron”, §Prompt jump approximation",
    url=_URL_DELAYED,
    quote="Because Λ is very short (of order 10⁻⁴ s in a thermal reactor), the fast transient vanishes almost "
    "instantaneously, and the power appears to jump abruptly from its initial value P0 to P0β/(β−ρ).",
)
_JUMP_FIGURE = Source(
    cite="Wikipedia, “Delayed neutron”, caption of the prompt jump's figure",
    url=_URL_DELAYED,
    quote="One-group point kinetics response of a thermal U-235 reactor to a step insertion of 200 pcm of reactivity. "
    "Left: the prompt jump to about 1.44 times the initial power, followed by growth on the delayed-neutron time "
    "scale.",
)
_BETA = Source(
    cite="Wikipedia, “Delayed neutron”, §Fraction definitions",
    url=_URL_DELAYED,
    quote="and it is equal to 0.0065 for U-235.",
)
_TABLE_DOE = Source(
    cite=f"{_CITE_DOE}, module 4, table 1, “Delayed Neutron Fractions for Various Fuels”",
    url=_URL_DOE,
    quote="Group, Half-Life (sec), Uranium-235: 1, 55.6, 0.00021; 2, 22.7, 0.00141; 3, 6.22, 0.00127; 4, 2.30, "
    "0.00255; 5, 0.61, 0.00074; 6, 0.23, 0.00027; TOTAL 0.00650",
)
_SHUTDOWN = Source(
    cite="Wikipedia, “Inhour equation”, §Properties and applications",
    url=_URL_INHOUR,
    quote="after a deep subcritical insertion the short-lived precursor groups decay away, leaving the power to decay "
    "with the longest-lived group alone, so the period tends to −1/λ1, the fastest decay a subcritical reactor can "
    "have. For uranium-235 (λ1=0.0124 s⁻¹) this is approximately −80 s, and graphite- and light-water-moderated "
    "reactors are observed to bottom out near that value.",
)
_BRAKE = Source(
    cite=f"{_CITE_DOE}, module 3, “Moderator Temperature Coefficient”",
    url=_URL_DOE,
    quote="A negative moderator temperature coefficient is desirable because of its self-regulating effect. For "
    "example, an increase in reactivity causes the reactor to produce more power. This raises the temperature of the "
    "core and adds negative reactivity, which slows down, or turns, the power rise.",
)

#: The handbook's table 1 for uranium-235: half-lives, s, and fractions.
_DOE_GROUPS = (
    (55.6, 0.00021),
    (22.7, 0.00141),
    (6.22, 0.00127),
    (2.30, 0.00255),
    (0.61, 0.00074),
    (0.23, 0.00027),
)
#: ρ = 200 pcm as neutrons that follow on a thousand: 1000/(1 − 0.002).
_AT_200_PCM = 1000 / 0.998


def _mean_delay_s() -> float:
    """The handbook's groups, each late by its half-life over ln 2, weighed by its fraction."""
    late = sum(half / math.log(2) * share for half, share in _DOE_GROUPS)
    return late / sum(share for _, share in _DOE_GROUPS)


def _run(next_per_1000: float, mode: str, seconds: float) -> engine.State:
    """The engine from an even chain, the rods moved at once."""
    return engine.advance(engine.even(), engine.Chain(next_per_1000, mode), round(seconds / engine.STEP_S))


def _twofold_s(next_per_1000: float) -> float:
    return engine.figures(engine.Chain(next_per_1000)).twofold_s or math.inf


CASES: tuple[Case, ...] = (
    Case(
        key="generations",
        unit="",
        # Half a second holds 5000 generations of 10⁻⁴ s: 1.001^5000 = 148.0.
        expected=lambda: 1.001**5000,
        measured=lambda: _run(1001.0, "none", 0.5).power,
        # Generation by generation against growth without steps, e^4.995: 0.25 % apart.
        tolerance=0.005,
        sources=(_GENERATIONS, _LIFETIME),
        setting={"next_per_1000": 1001.0, "mode": "none"},
    ),
    Case(
        key="period",
        unit="s",
        expected=lambda: 14.0,
        measured=lambda: 1 / engine.rate(0.0022, 1e-3),
        # 15.2 s with the page's six groups; the example does not say which it took.
        tolerance=0.1,
        sources=(_GLASSTONE, _INHOUR),
        setting={},
    ),
    Case(
        key="jump",
        unit="",
        # 0.0065/(0.0065 − 0.0020) = 1.444.
        expected=lambda: 0.0065 / (0.0065 - 0.0020),
        measured=lambda: engine.figures(engine.Chain(_AT_200_PCM)).jump or math.inf,
        # The page's β is the sum of its six groups, 0.006502.
        tolerance=0.001,
        sources=(_JUMP, _JUMP_FIGURE, _BETA),
        setting={"next_per_1000": _AT_200_PCM, "mode": "late"},
    ),
    Case(
        key="delay",
        unit="s",
        # (0.00021·55.6 + 0.00141·22.7 + …)/ln 2 / 0.00645 = 12.96 s.
        expected=_mean_delay_s,
        measured=engine.mean_delay_s,
        # Two tables of the same six groups, rounded differently.
        tolerance=0.01,
        sources=(_TABLE_DOE,),
        setting={},
    ),
    Case(
        key="shutdown",
        unit="s",
        expected=lambda: 80.0,
        # The rods all the way in: the time in which the power falls to 1/e, in the end.
        measured=lambda: _twofold_s(engine.LOWEST) / math.log(2),
        # 81.5 s: the rods' end is deep, not endlessly deep.
        tolerance=0.03,
        sources=(_SHUTDOWN,),
        setting={"next_per_1000": engine.LOWEST, "mode": "late"},
    ),
    Case(
        key="brake",
        unit="",
        # 1 + 0.000999/0.005 = 1.1998: warmth has then taken back what the rods gave.
        expected=lambda: 1 + (1.001 - 1) / 1.001 / 0.005,
        measured=lambda: _run(1001.0, "warm", 40.0).power,
        # After 40 s the slow groups are still on their way: 1.2 % short.
        tolerance=0.02,
        sources=(_BRAKE,),
        derived=True,
        setting={"next_per_1000": 1001.0, "mode": "warm"},
    ),
)
