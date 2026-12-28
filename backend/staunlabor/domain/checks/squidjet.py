"""The squid as a rocket, checked: the jet's push and a rocket's efficiency against published formulas; and, derived, one squeeze and one refill without drag against the momentum's balance, and the page's whole way against
the same balance summed up in small steps.

No case holds the model to a measured squid. The one speed read, "around 10 mantle lengths per second" (Zhu and Xiao 2022), counts the mantle alone,
the page the whole animal with its arms: that the model gives 10.1 of its own lengths is no agreement, and the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import squid_jet as engine

_ZHU = "Q. Zhu, Q. Xiao, “Physics and applications of squid-inspired jetting”, Bioinspiration & Biomimetics 17 (2022), accepted manuscript"
_URL_ZHU = (
    "https://strathprints.strath.ac.uk/81737/1/Zhu_Xiao_BB_2022_Physics_and_applications_of_squid_inspired_jetting.pdf"
)
_ROBOT = "G. D. Weymouth, V. Subramaniam, M. S. Triantafyllou, “Ultra-fast escape maneuver of an octopus-inspired robot”, arXiv:1409.3984"
_URL_ROBOT = "https://arxiv.org/abs/1409.3984"

_THRUST = Source(
    cite="Wikipedia, “Jet propulsion”, Thrust",
    url="https://en.wikipedia.org/wiki/Jet_propulsion",
    quote="From the definition of specific impulse thrust in SI units is: F = ṁ Vₑ, where Vₑ is the effective exhaust velocity and ṁ is the "
    "propellant flow rate.",
)
_JETS = Source(
    cite="C. A. York, I. K. Bartol, P. S. Krueger, J. T. Thompson, “Squids use multiple escape jet patterns throughout ontogeny”, Biology Open 9, "
    "bio054585 (2020), Introduction",
    url="https://doi.org/10.1242/bio.054585",
    quote="Estimates of peak jet velocity range from 2.9–6.9 m/s for octopus and cuttlefish and from 6.7–11 m/s for squid (Shadwick, 1995).",
)
_EFFICIENCY = Source(
    cite=f"{_ZHU}, section on efficiency",
    url=_URL_ZHU,
    quote="Jet-period efficiency = 2VVⱼ/(V² + Vⱼ²). This definition concentrates on the time when there is a jet going on so that it coincides "
    "with the efficiency of a rocket.",
)
_ROCKET = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation",
    quote="The maximum change of velocity of the vehicle, Δv (with no external forces acting) is: Δv = vₑ ln(m₀/m_f)",
)
_BODY = Source(
    cite=f"{_ROBOT}, figure 7",
    url=_URL_ROBOT,
    quote="a conservative estimate of the net force on a streamlined body with the shape of a 5:1 spheroid (mₐ = m/10, C_D = 0.05 (Hoerner 1965))",
)
_VARIABLE = Source(
    cite="Wikipedia, “Momentum”, Objects of variable mass",
    url="https://en.wikipedia.org/wiki/Momentum",
    quote="The correct equation is F = m(t) dv/dt − u dm/dt, where u is the velocity of the ejected/accreted mass as seen in the object's rest frame.",
)
_SEA = Source(
    cite="Wikipedia, “Seawater”",
    url="https://en.wikipedia.org/wiki/Seawater",
    quote="The average density at the surface is 1.025 kg/L.",
)

_PAGE = engine.Swim()
_FREE = replace(_PAGE, drag=0.0)
#: The page's squid by hand: 350 g, half as much water, thrown at 7 m/s in 0.2 s and taken in again in 0.3 s; 35 g move along.
_BODY_KG, _WATER_KG, _ALONG_KG, _JET = 0.35, 0.175, 0.035, 7.0


def _speed_at(swim: engine.Swim, t_s: float) -> float:
    """The page's speed at a time that is one of its steps."""
    return engine.swim_path(swim)[round(t_s / engine.WATCH_S * engine.STEPS)].speed_m_s


def _squeezed() -> float:
    """``u·ln(M₀/M₁)``."""
    return _JET * math.log((_BODY_KG + _WATER_KG + _ALONG_KG) / (_BODY_KG + _ALONG_KG))


def _way_in_steps() -> float:
    """The page's 3 s in 300,000 plain steps, in body lengths: momentum in and out, and ½·ρ·C·A·v² of the swollen body."""
    volume = _BODY_KG / 1025.0
    long = (150 * volume / math.pi) ** (1 / 3)
    step, speed, way = 1e-5, 0.0, 0.0
    for k in range(300_000):
        t = (k + 0.5) * step
        inside, flow, seen = _WATER_KG, 0.0, 0.0
        if t < 0.2:
            inside, flow, seen = _WATER_KG * (1 - t / 0.2), -_WATER_KG / 0.2, -_JET
        elif t < 0.5:
            inside, flow, seen = _WATER_KG * (t - 0.2) / 0.3, _WATER_KG / 0.3, -speed
        area = 1.5 * (_BODY_KG + inside) / 1025.0 / long
        force = seen * flow - 0.5 * 1025.0 * 0.05 * area * speed**2
        before = speed
        speed += force / (_BODY_KG + inside + _ALONG_KG) * step
        way += (before + speed) / 2 * step
    return way / long


CASES: tuple[Case, ...] = (
    Case(
        key="thrust",
        unit="N",
        expected=lambda: _WATER_KG / 0.2 * _JET,
        measured=lambda: engine.figures(_PAGE).thrust_n,
        tolerance=1e-9,
        sources=(_THRUST, _JETS),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="efficiency",
        unit="",
        # The source's formula at the page's own highest speed.
        expected=lambda: 2 * _speed_at(_PAGE, 0.2) * _JET / (_speed_at(_PAGE, 0.2) ** 2 + _JET**2),
        measured=lambda: engine.figures(_PAGE).efficiency,
        tolerance=1e-9,
        sources=(_EFFICIENCY,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="rocket",
        unit="m/s",
        expected=_squeezed,
        measured=lambda: engine.figures(_FREE).top_m_s,
        # Runge and Kutta's 40 steps against the logarithm.
        tolerance=1e-6,
        sources=(_ROCKET, _BODY),
        derived=True,
        setting=dict(asdict(_FREE)),
    ),
    Case(
        key="refill",
        unit="m/s",
        expected=lambda: _squeezed() * (_BODY_KG + _ALONG_KG) / (_BODY_KG + _WATER_KG + _ALONG_KG),
        measured=lambda: _speed_at(_FREE, 0.5),
        tolerance=1e-6,
        sources=(_VARIABLE, _ROCKET),
        derived=True,
        setting=dict(asdict(_FREE)),
    ),
    Case(
        key="steps",
        unit="",
        expected=_way_in_steps,
        measured=lambda: engine.figures(_PAGE).end_lengths,
        # The plain steps' own error.
        tolerance=1e-4,
        sources=(_VARIABLE, _BODY, _SEA),
        derived=True,
        setting=dict(asdict(_PAGE)),
    ),
)
