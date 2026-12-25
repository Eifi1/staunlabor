"""Backwards over the bar, checked: how far the centre of mass rises, how high it stands in a man, how far the hips lie over it at the
peak and that the bar can lie as high as it goes, against measurements; how high the hips lie in a bowed body, from the pieces' masses
(derived); and the bar a body straight as a board clears, from a turning stick on a parabola (derived).

The task's references were written from memory. Wikipedia's "Fosbury flop" and "Center of mass" hold for the idea, without numbers; its
"High jump" says that the centre "can pass under the bar". The measurements say otherwise for most: J. Dapena's clear heights are
"usually lower than the peak height of the c.m.". World Athletics' own report on the final of 2018 stands behind a bot challenge and
was not read, nor were Dapena's papers of 1980 beyond their abstract; de Leva's table was read in M. Duarte's notebook, which
gives no lengths: those here are the engine's, from memory of the paper and unchecked.

There is no route: the page draws the browser port (``simulate/highjump.ts``), held to this engine by ``simulate/cases``. The expected
values are worked by hand from the sources, never by the engine's functions.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fosbury_flop as engine

_CITE_FINAL = (
    "G. Nicholson and others, “Differences in run-up, take-off, and flight characteristics: successful vs. unsuccessful high jump "
    "attempts at the IAAF world championships”, Frontiers in Sports and Active Living 6 (2024) 1352725"
)
_URL_FINAL = "https://doi.org/10.3389/fspor.2024.1352725"
_RISE = Source(
    cite=f"{_CITE_FINAL}, §4 and table 2 (upwards 4.62 ± 0.19 m/s at take-off in the successful attempts)",
    url=_URL_FINAL,
    quote="the jumpers displayed a lower CM height at TO during SU jumps (1.35 vs. 1.37 m, p < 0.05) and subsequently managed to "
    "raise the CM a greater vertical distance up to the apex of the jump (0.97 vs. 0.93 m, p < 0.01, d = 0.716)",
)
_PELVIS = Source(
    cite=f"{_CITE_FINAL}, table 4 (successful attempts, of the centre of mass 2.33 ± 0.07 m, of the pelvis 2.47 ± 0.04 m)",
    url=_URL_FINAL,
    quote="Peak pelvis height (m) … The maximum vertical height of the pelvis during bar clearance",
)
_PARABOLA = Source(
    cite="Wikipedia, “Projectile motion”, §Maximum height of projectile (h = v₀²·sin²θ/(2g))",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="The greatest height that the object will reach is known as the peak of the object's motion.",
)
_FACTBOOK = Source(
    cite="G. Elert (ed.), The Physics Factbook, “Center of Mass of a Human” (2006; an experiment by students)",
    url="https://hypertextbook.com/facts/2006/centerofmass.shtml",
    quote="The average ratio of center of mass to height in females is approximately 0.543 and the average ratio of center of mass "
    "to height in males is approximately 0.560.",
)
_TABLE = Source(
    cite="M. Duarte, “Body segment parameters”, BMC notebooks, data file BSPmale_ZdeLeva.txt (after P. de Leva, Journal of "
    "Biomechanics 29 (1996) 1223–1230; columns: mass, centre of mass from the first endpoint, …)",
    url="https://raw.githubusercontent.com/BMClab/BMC/master/data/BSPmale_ZdeLeva.txt",
    quote="Thigh HJC-KJC 0.1416 0.4095 0.329 0.329 0.149",
)
_LEVEL = Source(
    cite="J. Dapena, “Mechanics of translation in the Fosbury-flop”, Medicine and Science in Sports and Exercise 12 (1980) 37–44, abstract",
    url="https://doi.org/10.1249/00005768-198021000-00009",
    quote="One of the subjects in the study was able to clear the bar although the peak height of the parabolic path followed by his "
    "c.g. was at the same level as the bar.",
)
_CLEARANCE = Source(
    cite="J. Dapena, “A biomechanical scientific support program for high jumpers”, International Symposium on Biomechanics in Sports, "
    "conference proceedings archive",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/2670",
    quote="The clearance height is usually lower than the peak height of the c.m., and the difference between them reflects the "
    "effectiveness of the bar clearance",
)

_G = 9.80665
_SCALE = 1.94 / 1.741
#: From the crown down: length on the table's man, m; mass, percent; centre from the piece's upper end, as a share.
_PIECES = (
    (0.2429, 6.94, 0.5002),
    (0.2421, 15.96, 0.5066),
    (0.2155, 16.33, 0.4502),
    (0.1457, 11.17, 0.6115),
    (0.4222, 28.32, 0.4095),
    (0.4340, 8.66, 0.4395),
    (0.19, 2.74, 0.25),
)


def _setting(**changed: float) -> dict[str, float | str]:
    return {**asdict(engine.Jump()), **changed}


def _shown(**changed: float) -> engine.Figures:
    return engine.figures(engine.Jump(**changed))


def _standing_share() -> float:
    """The centre of mass over the soles, as a share of the height: what an upright jumper's soles hang below it."""
    shown = _shown()
    return (shown.peak_m - shown.upright_m) / engine.TALL_M


def _hips_by_hand(bend_deg: float) -> float:
    """How far the hips lie over the centre in a bow with straight knees: every piece as a complex number, from the hips on."""
    quarter = cmath.rect(1, -math.radians(bend_deg / 4))
    ends = [0j]
    for k, (length, *_) in enumerate(reversed(_PIECES[:4])):
        ends.append(ends[-1] + length * quarter**k)
    moment = 0j
    for k, (_, mass, at) in enumerate(_PIECES[:4]):
        upper, lower = ends[4 - k], ends[3 - k]
        moment += mass * (upper + at * (lower - upper))
    # The legs run straight on from the hips, one joint back.
    along = 0.0
    for length, mass, at in _PIECES[4:]:
        moment -= mass * (along + at * length) / quarter
        along += length
    neck, breast = ends[3], ends[2]
    shoulder = neck + 0.36 * (breast - neck)
    moment += 9.88 * shoulder * (1 - 0.468 * 0.64 / abs(shoulder))
    return -moment.imag / 100 * _SCALE


def _board_by_hand() -> float:
    """A straight body that turns evenly from upright to flat in ``v/g`` while its centre runs along the parabola. For every
    place of its back: when it passes the bar, by halving, and how high it is then."""
    half = (0.09, 0.09, 0.12, 0.11, 0.12, 0.075, 0.045, 0.035)
    ends = [0.0]
    for length, *_ in _PIECES:
        ends.append(ends[-1] + length)
    centre = sum(m * (a + at * length) for a, (length, m, at) in zip(ends, _PIECES, strict=False))
    shoulder = ends[1] + 0.36 * _PIECES[1][0]
    centre = (centre + 9.88 * (shoulder + 0.468 * 0.64)) / 100
    up = 4.37 / _G
    rate = math.pi / 2 / up
    lowest = math.inf
    for k in range(7):
        for step in range(400):
            share = step / 400
            ahead = _SCALE * (centre - ends[k] - share * _PIECES[k][0])
            under = half[k] + share * (half[k + 1] - half[k])
            low, high = -up, 0.6
            for _ in range(50):
                t = (low + high) / 2
                if 2.67 * t + ahead * math.cos(rate * t) - under * math.sin(rate * t) < 0:
                    low = t
                else:
                    high = t
            lowest = min(lowest, -ahead * math.sin(rate * low) - under * math.cos(rate * low) - _G * low * low / 2)
    return 1.35 + 4.37**2 / (2 * _G) + lowest


CASES: tuple[Case, ...] = (
    Case(
        key="rise",
        unit="m",
        expected=lambda: 0.97,
        measured=lambda: _shown(speed_m_s=4.62).peak_m - engine.TAKEOFF_M,
        # The paper's own means do not fit each other better: 4.62 m/s would lift by 1.09 m, 0.97 m need 4.37 m/s.
        tolerance=0.13,
        sources=(_RISE, _PARABOLA),
        setting=_setting(speed_m_s=4.62),
    ),
    Case(
        key="standing",
        unit="",
        expected=lambda: 0.56,
        measured=_standing_share,
        # Men of another build, the mean of an experiment by students.
        tolerance=0.02,
        sources=(_FACTBOOK, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="hips",
        unit="m",
        expected=lambda: 2.47 - 2.33,
        measured=lambda: _shown().hips_m,
        # Two means that each spread by 4 to 7 cm; the pelvis and the centre need not peak together.
        tolerance=0.1,
        sources=(_PELVIS, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="level",
        unit="m",
        expected=lambda: 1.35 + 4.37**2 / (2 * _G),
        measured=lambda: _shown().clear_m,
        # One per cent is 2 cm here; "at the same level" was read off films.
        tolerance=0.01,
        sources=(_LEVEL, _CLEARANCE, _PARABOLA),
        setting=_setting(),
    ),
    Case(
        key="bow",
        unit="m",
        expected=lambda: _hips_by_hand(100.0),
        measured=lambda: _shown(bend_deg=100.0, knee_deg=0.0).hips_m,
        tolerance=1e-9,
        sources=(_TABLE,),
        derived=True,
        setting=_setting(bend_deg=100.0, knee_deg=0.0),
    ),
    Case(
        key="board",
        unit="m",
        expected=_board_by_hand,
        measured=lambda: _shown(bend_deg=0.0, knee_deg=0.0).clear_m,
        # The page steps through the flight and looks at 85 places of the back: some hundredths of a millimetre.
        tolerance=1e-5,
        sources=(_PARABOLA, _TABLE),
        derived=True,
        setting=_setting(bend_deg=0.0, knee_deg=0.0),
    ),
)
