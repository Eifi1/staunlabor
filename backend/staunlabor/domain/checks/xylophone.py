"""The sounding bars, checked: the page's uncut rosewood bar's tone against the
free–free beam's tabled frequency, with the second moment of a rectangle and
the wood's tabled modulus and density; its second and third mode over the
first against the tabled roots; the fundamental's node against the 22.4 % a
vibraphone's bars are hung at; Murata, Matsumoto & Nakamura's measured
rosewood bars, the arched over the rectangular, against the page's bar with a
parabola for their arch (derived); and the ball's speed at the run's last bar
against the rolling ball's acceleration on a slope (derived).

The plan's references were written from memory. Rossing's books could not be
read; the free–free roots are Wikipedia's, the tunings 1 : 3 and 1 : 4 are
HyperPhysics's and the parabolic cut Orduña-Bustamante's (1991, his abstract,
which names the ratios 1:3:6 and 1:4:8–9, not 1:4:10), the decrement and the
measured bars Murata et al.'s (2023). The task's "Bork 1995" was found by its
title (*Applied Acoustics* 46, 103–127) but not read.

There is no time loop: the page draws the browser port
(``simulate/xylophone.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine the port copies: :func:`frequency_hz`,
:func:`ratio`, :func:`nodes` and :func:`speed_m_s`. The expected values are the
sources' rounded roots and formulas worked by hand, or their measurements.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import xylophone as engine

_URL_BEAM = "https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory"
_CITE_BEAM = (
    "Wikipedia, “Euler–Bernoulli beam theory”, §Dynamic beam equation, Free vibration, "
    "“Example: free–free (unsupported) beam”"
)
_URL_MURATA = "https://doi.org/10.2488/jwrs.69.147"
_CITE_MURATA = (
    "K. Murata, K. Matsumoto, M. Nakamura, “Vibration Performance of Xylophone Bars and Study of Alternatives "
    "Involving Satoyama Hardwood Species”, Mokuzai Gakkaishi 69 (4), 147–154 (2023)"
)

_ROOTS = Source(
    cite=_CITE_BEAM,
    url=_URL_BEAM,
    quote="A free–free beam is a beam without any supports. … If we apply these conditions, non-trivial solutions are "
    "found to exist only if cosh(β_n L) cos(β_n L) − 1 = 0. This nonlinear equation can be solved numerically. The "
    "first four roots are β₁L = 1.50562π, β₂L = 2.49975π, β₃L = 3.50001π, and β₄L = 4.50000π.",
)
_TONE = Source(
    cite=_CITE_BEAM,
    url=_URL_BEAM,
    quote="The corresponding natural frequencies of vibration are: ω₁ = β₁² √(EI/μ) = (22.3733/L²) √(EI/μ), …",
)
_AREA = Source(
    cite="Wikipedia, “Second moment of area”, §Rectangle with centroid at the origin",
    url="https://en.wikipedia.org/wiki/Second_moment_of_area",
    quote="Consider a rectangle with base b and height h whose centroid is located at the origin. … I_x = ∬_R y² dA "
    "= … = b h³/12",
)
_ROSEWOOD = Source(
    cite="The Wood Database, “Honduran Rosewood (Dalbergia stevensonii)”",
    url="https://www.wood-database.com/honduran-rosewood/",
    quote="Average Dried Weight: 64.0 lbs/ft3 (1,025 kg/m3) … Elastic Modulus: 3,190,000 lbf/in2 (22 GPa) … "
    "well-suited for acoustic guitars, xylophone keys, and other acoustic musical instruments.",
)
_HUNG = Source(
    cite="Wikipedia, “Vibraphone”, §Construction, Bars",
    url="https://en.wikipedia.org/wiki/Vibraphone",
    quote="To maximize the sustain of the bars, the holes are placed at approximately the nodal points of the bar "
    "(i.e., the points of minimum amplitude around which the bar vibrates). For a uniform bar, the nodal points are "
    "located 22.4% from each end of the bar.",
)
_MURATA_HUNG = Source(
    cite=f"{_CITE_MURATA}, §2.4",
    url=_URL_MURATA,
    quote="試験体は矩形試験体のたわみ振動の節の位置である材端から67 mm の位置で２本のナイロンコートワイヤー（直径0.3 mm）"
    "で支持した。",
)
_MURATA_BARS = Source(
    cite=f"{_CITE_MURATA}, §2.1",
    url=_URL_MURATA,
    quote="木琴音板用として300 mm（L）×40 mm（R）×20 mm（T）の試験体を同一の板材から切り出した。… 中央がアーチ型に削られて"
    "いるものをシロフォン型 … ともに中央部の厚さはもとの矩形型の半分の10 mm とした。シロフォン型ではアーチ型は曲率半径を"
    "500 mm（Fig. 1（c））とし",
)
_MURATA_MEASURED = Source(
    cite=f"{_CITE_MURATA}, Table 3",
    url=_URL_MURATA,
    quote="Table 3. Vibration frequencies of deflection vibration mode obtained via vibration test. … Rectangular "
    "Rosewood 925.2 4430 4.8 9169 9.9 … Xylophone Rosewood 481.6 3366 7.0 7933 16.5",
)
_PARABOLA = Source(
    cite="F. Orduña-Bustamante, “Nonuniform beams with harmonically related overtones for use in percussion "
    "instruments”, J. Acoust. Soc. Am. 90 (6), 2935–2941 (1991), abstract",
    url="https://doi.org/10.1121/1.401768",
    quote="The undercut is assumed to have a parabolic shape described by two variable parameters related to its "
    "depth and width. The rest of the beam on each side of the undercut is assumed to be uniform.",
)
_ROLLING = Source(
    cite="Wikipedia, “Rolling”, §Rolling on an inclined plane",
    url="https://en.wikipedia.org/wiki/Rolling",
    quote="In the specific case of an object rolling in an inclined plane which experiences only static friction, "
    "normal force and its own weight, (air drag is absent) the acceleration in the direction of rolling down the "
    "slope is: a = g sin(θ)/(1 + (r_g/r)²)",
)
_BALL = Source(
    cite="Wikipedia, “List of moments of inertia”, table of moments of inertia",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid sphere (ball) of radius r and mass m. … I = (2/5) m r²",
)

#: The page's bar, written out again from the page's words, not taken from the
#: engine: rosewood, 40 cm long and 2 cm thick, not cut.
_L_M = 0.4
_T_M = 0.02
_E_PA = 22e9
_RHO_KG_M3 = 1025.0
#: The roots as the source tables them, over π.
_BETA1 = 1.50562 * math.pi
_BETA2 = 2.49975 * math.pi
_BETA3 = 3.50001 * math.pi
#: Murata et al.'s bars, 300 mm long and 20 mm thick; the arch 10 mm deep with
#: a radius of 500 mm spans the chord 2·√(2·R·d − d²) = 199.0 mm, 0.6633 of the
#: length, which the page's parabola of the same depth and span stands in for.
_MURATA_L_M = 0.3
_ARCH_DEPTH = 0.5
_ARCH_WIDTH = 2 * math.sqrt(2 * 0.5 * 0.01 - 0.01**2) / _MURATA_L_M
#: Their rosewood bars' fundamentals, measured: arched, and rectangular.
_ARCHED_HZ = 481.6
_RECTANGULAR_HZ = 925.2
#: The page's run, from its words: 3°, the last of eight bars 6 cm apart, the
#: first 6 cm below the start, 48 cm down the slope.
_ANGLE_DEG = 3.0
_LAST_M = 0.06 + 7 * 0.06
_PAGE = engine.Bar()


def _tone_hand_hz() -> float:
    """``f₁ = ω₁/2π = 22.3733/(2π·L²)·√(E·I/μ)`` with ``I/A = t²/12``."""
    return 22.3733 / (2 * math.pi * _L_M**2) * math.sqrt(_E_PA * _T_M**2 / (12 * _RHO_KG_M3))


def _arched_over_rectangular() -> float:
    """The page's arched bar's fundamental over the same bar uncut."""
    arched = engine.Bar(length_m=_MURATA_L_M, depth=_ARCH_DEPTH, width=_ARCH_WIDTH)
    return engine.frequency_hz(arched, 1) / engine.frequency_hz(engine.Bar(length_m=_MURATA_L_M), 1)


def _rolling_hand_m_s() -> float:
    """``v = √(2·a·s)``, ``a = g·sin α/(1 + 2/5)``: from rest down 48 cm of the slope."""
    a = G * math.sin(math.radians(_ANGLE_DEG)) / (1 + 2 / 5)
    return math.sqrt(2 * a * _LAST_M)


def _setting(**over: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the bar as it starts, struck in the
    middle, on the run's slope, with ``over`` changed."""
    out: dict[str, float | str] = {
        "length_m": engine.LENGTH_M,
        "thickness_m": engine.THICKNESS_M,
        "depth": engine.START_DEPTH,
        "width": engine.START_WIDTH,
        "at": engine.START_AT,
        "angle_deg": engine.ANGLE_DEG,
    }
    out.update(over)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="fundamental",
        unit="Hz",
        # 22.3733/(2π·0.16) · 0.02·√(22·10⁹/(12·1025)) = 22.2554 · 26.748 = 595.277 Hz.
        expected=_tone_hand_hz,
        measured=lambda: engine.frequency_hz(_PAGE, 1),
        # 22.3733 to six figures: 2.2·10⁻⁶ of it.
        tolerance=3e-6,
        sources=(_TONE, _ROOTS, _AREA, _ROSEWOOD),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="",
        # (2.49975/1.50562)² = 2.75653.
        expected=lambda: (_BETA2 / _BETA1) ** 2,
        measured=lambda: engine.ratio(0.0, engine.START_WIDTH, 2),
        # Two roots rounded to six figures: 3.3·10⁻⁶ and 2.0·10⁻⁶ of them, each twice.
        tolerance=2e-5,
        sources=(_ROOTS,),
        setting=_setting(at=0.0),
    ),
    Case(
        key="third",
        unit="",
        # (3.50001/1.50562)² = 5.40391.
        expected=lambda: (_BETA3 / _BETA1) ** 2,
        measured=lambda: engine.ratio(0.0, engine.START_WIDTH, 3),
        # 3.3·10⁻⁶ and 1.4·10⁻⁶, each twice.
        tolerance=2e-5,
        sources=(_ROOTS,),
        setting=_setting(),
    ),
    Case(
        key="node",
        unit="",
        expected=lambda: 0.224,
        # The page's uncut bar stands still at 0.22416 of its length.
        measured=lambda: engine.nodes(0.0, engine.START_WIDTH, 1)[0],
        # "22.4%" to three figures: 0.05 of 22.4, 0.22 %.
        tolerance=2.5e-3,
        sources=(_HUNG, _MURATA_HUNG),
        setting=_setting(at=0.224),
    ),
    Case(
        key="cut",
        unit="",
        # 481.6/925.2 = 0.52054: measured; the page's parabola gives 0.49314.
        expected=lambda: _ARCHED_HZ / _RECTANGULAR_HZ,
        measured=_arched_over_rectangular,
        # A measurement on a thick bar the page takes as thin, with a parabola
        # for the arch: 10 %. Their own finite elements gave 453.3/906.6 = 0.5000.
        tolerance=0.1,
        sources=(_MURATA_BARS, _MURATA_MEASURED, _PARABOLA),
        derived=True,
        setting=_setting(length_m=_MURATA_L_M, depth=_ARCH_DEPTH, width=round(_ARCH_WIDTH, 4)),
    ),
    Case(
        key="rolling",
        unit="m/s",
        # a = 9.80665·sin 3°/1.4 = 0.36660 m/s², v = √(2·0.36660·0.48) = 0.59324 m/s.
        expected=_rolling_hand_m_s,
        measured=lambda: engine.speed_m_s(engine.Run(), engine.BARS - 1),
        # The same arithmetic in another order.
        tolerance=1e-12,
        sources=(_ROLLING, _BALL),
        derived=True,
        setting=_setting(),
    ),
)
