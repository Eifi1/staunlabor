"""The golf ball with dents, checked: the dimpled ball's carry against TrackMan's
mean drives of the men's and the women's US tour; the smooth ball's share of it
against two ball makers' "about half as far"; the drag of a smooth ball against
Davies's wind tunnel of 1949; the spin's decay against the time constant US patent
10,118,696 works out of Smits and Smith's; and the start's two flights against a
second reckoning in other coordinates (derived).

The task's references were written from memory. Bearman and Harvey 1976, Smits and
Smith 1994 and Achenbach 1974 are not open: the first two were read as others quote
them, of the third the abstract alone. The task's half as far holds in this model
only because the smooth ball gets no lift, which is Davies's finding below 5000
turns a minute; with the dimpled ball's lift it would fly two thirds as far.

There is no time loop on a server: the page draws the browser port
(``simulate/golfball.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import golf_ball_drag as engine

_URL_PATENT = "https://patents.google.com/patent/US10118696B1/en"

_MEN = Source(
    cite="TrackMan, “PGA Tour Averages”, metres (table)",
    url="https://support.trackmangolf.com/hc/en-us/article_attachments/7349802113051",
    quote="Driver: Ball Speed (mph) 167, Launch Ang. (deg) 10.9°, Spin Rate (rpm) 2686, Max Height (meters) 29, "
    "Land Angle (deg) 38°, Carry (meters) 251",
)
_WOMEN = Source(
    cite="TrackMan, “LPGA Tour Averages”, metres (table)",
    url="https://support.trackmangolf.com/hc/en-us/article_attachments/7349801987483",
    quote="Driver: Ball Speed (mph) 140, Launch Ang. (deg) 13.2°, Spin Rate (rpm) 2611, Max Height (meters) 23, "
    "Land Angle (deg) 37°, Carry (meters) 199",
)
_MODEL = Source(
    cite="US patent 10,118,696 on A. J. Smits and D. R. Smith, “A New Aerodynamic Model of a Golf Ball in Flight” (1994)",
    url=_URL_PATENT,
    quote="Smits and Smith (8) proposed the following model for driver shots in the operating range, "
    "70,000<Re<210,000, 0.08<S<0.2: CD=CD1+CD2 S+CD3 sin{π(Re−A1)/A2}, CL=CL1 S^0.4, … Suggested values for the constants are: CD1=0.24, CD2=0.18, CD3=0.06, "
    "CL1=0.54, R1=0.00002, A1=90,000 and A2=200,000.",
)
_DECAY = Source(
    cite="US patent 10,118,696 on Smits and Smith's spin decay",
    url=_URL_PATENT,
    quote="For v=100 mph, ω̇=ω/23.8, implying a spin-down time constant of 23.8 s.",
)
_HALF = Source(
    cite="T. Veilleux, V. Simonds, “How do dimples in golf balls affect their flight?”, Scientific American (2005)",
    url="https://www.scientificamerican.com/article/how-do-dimples-in-golf-ba/",
    quote="A smooth golf ball hit by a professional golfer would travel only about half as far as a golf ball with "
    "dimples does.",
)
_DAVIES = Source(
    cite="J. M. Davies, “The Aerodynamics of Golf Balls”, J. Appl. Phys. 20, 821 (1949), abstract",
    url="https://doi.org/10.1063/1.1698540",
    quote="For a smooth ball the lift was negative at all rotational speeds below 5000 r.p.m. Above this speed, the "
    "lift was positive but was less than for the standard ball. The drag for these balls was nearly constant at "
    "about 0.08 lb.",
)
_TUNNEL = Source(
    cite="J. M. Davies (1949), abstract",
    url="https://doi.org/10.1063/1.1698540",
    quote="… rotating at speeds, N, up to 8000 r.p.m. while falling through a wind stream having a velocity of 105 "
    "feet per second.",
)
_SPHERE = Source(
    cite="P. B. Sudarsana, J. Singh, A. Sareen, arXiv:2607.03878 (2026), §1, on Achenbach's experiments",
    url="https://arxiv.org/abs/2607.03878",
    quote="At subcritical Re, the boundary layer separates in a laminar state and remains separated, with CD nearly "
    "constant at ∼ 0.5. As the flow enters the critical regime (Re ≈ 3.7×10⁵), the detached layer becomes turbulent "
    "and reattaches to the surface.",
)

_START = engine.Shot()
#: 140 mph, 13.2°, 2611 turns a minute.
_WOMENS = engine.Shot(speed_m_s=62.59, launch_deg=13.2, spin_rpm=2611.0)
_POUND_N = 4.4482216152605
_TUNNEL_M_S = 105 * 0.3048
_100_MPH = 44.704


def _setting(shot: engine.Shot) -> dict[str, float | str]:
    return dict(asdict(shot))


def _again(shot: engine.Shot, smooth: bool) -> float:
    """The carry again, in the flight's speed and slope instead of two speeds, by the midpoint
    rule every millisecond, every number written out."""
    v, slope, spin = shot.speed_m_s, math.radians(shot.launch_deg), shot.spin_rpm * 2 * math.pi / 60
    x, z, h = 0.0, 0.0, 0.001
    push = 1.225 * math.pi * 0.021335**2 / (2 * 0.04593)

    def changes(v: float, slope: float, spin: float) -> tuple[float, float, float]:
        s = 0.021335 * spin / v
        wave = math.sin(math.pi * (min(v * 0.04267 / 1.46e-5, 210_000) - 90_000) / 200_000)
        drag, lift = (0.5, 0.0) if smooth else (0.24 + 0.18 * s + 0.06 * wave, 0.54 * s**0.4)
        return (
            -push * drag * v * v - 9.80665 * math.sin(slope),
            push * lift * v - 9.80665 * math.cos(slope) / v,
            -0.00002 * spin * v / 0.021335,
        )

    while True:
        a, b, c = changes(v, slope, spin)
        mv, ms, mw = v + h / 2 * a, slope + h / 2 * b, spin + h / 2 * c
        a, b, c = changes(mv, ms, mw)
        nx, nz = x + h * mv * math.cos(ms), z + h * mv * math.sin(ms)
        if nz < 0:
            return x + (nx - x) * z / (z - nz)
        x, z, v, slope, spin = nx, nz, v + h * a, slope + h * b, spin + h * c


def _time_constant() -> float:
    spin = 300.0
    return spin / engine.spin_loss_rad_s2(_100_MPH, spin)


CASES: tuple[Case, ...] = (
    Case(
        key="men",
        unit="m",
        # The fit of 1994 against today's balls and players' means: 227 m, 9 % short.
        expected=lambda: 251.0,
        measured=lambda: engine.fly(_START, "dimpled").carry_m,
        tolerance=0.1,
        sources=(_MEN, _MODEL),
        setting=_setting(_START),
    ),
    Case(
        key="women",
        unit="m",
        expected=lambda: 199.0,
        measured=lambda: engine.fly(_WOMENS, "dimpled").carry_m,
        tolerance=0.1,
        sources=(_WOMEN, _MODEL),
        setting=_setting(_WOMENS),
    ),
    Case(
        key="half",
        unit="",
        # "About half": 0.44 at the start.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_START).share,
        tolerance=0.15,
        sources=(_HALF, _DAVIES),
        setting=_setting(_START),
    ),
    Case(
        key="tunnel",
        unit="N",
        # 0.08 lb at 105 ft/s is C_D = 0.40; the page's 0.5 is a sphere's, a quarter more.
        expected=lambda: 0.08 * _POUND_N,
        measured=lambda: engine.drag_n("smooth", _TUNNEL_M_S, 0.0),
        tolerance=0.3,
        sources=(_DAVIES, _TUNNEL, _SPHERE),
        setting=_setting(_START),
    ),
    Case(
        key="decay",
        unit="s",
        expected=lambda: 23.8,
        measured=_time_constant,
        tolerance=0.005,
        sources=(_DECAY,),
        setting=_setting(_START),
    ),
    Case(
        key="steps",
        unit="m",
        # The smooth ball's lead over the ground and the dimpled one's together, so that both are held.
        expected=lambda: _again(_START, smooth=True) + _again(_START, smooth=False),
        measured=lambda: engine.figures(_START).smooth_carry_m + engine.figures(_START).dimpled_carry_m,
        tolerance=1e-5,
        sources=(_MODEL, _SPHERE),
        setting=_setting(_START),
        derived=True,
    ),
)
