"""The bow that sticks and slips, checked: the ideal motion's slip speed, slip share and way with the bow, read off the
simulated string; Schelleng's two limits of the bow's force, by the formulas of Woodhouse's *Euphonics*; and how far the
lens reaches in the string's middle, derived.

The first three come out of the engine's run, 200 rounds with friction and a bridge that gives, not out of the formulas
they are held to. The two limits are formulas on both sides; that the run keeps to them is what
``test_experiment_bowedstring.py`` tests over a grid of bowings.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bowed_string as engine

_URL_LIMITS = "https://euphonics.org/9-3-1-shellengs-bow-force-limits/"
_URL_UNSW = "https://newt.phys.unsw.edu.au/jw/Bows.html"

_SHARE = Source(
    cite="J. Woodhouse, Euphonics, 9.3.1 Schelleng's bow force limits, equation 2",
    url=_URL_LIMITS,
    quote="In an ideal Helmholtz motion with period P, the string is sticking for time (1-β)P and slipping for time βP "
    r"in every cycle. … v_s=-v_b \left(\dfrac{1-\beta}{\beta} \right)=-v_b \left(\dfrac{1}{\beta} -1 \right)",
)
_WAY = Source(
    cite="University of New South Wales, Music Acoustics, “Bows and strings”",
    url=_URL_UNSW,
    quote="Now the bow speed is v, so during the stick phase the bow and the string together travel a distance "
    "A = v(n-1)/nf",
)
_LENS = Source(
    cite="University of New South Wales, Music Acoustics, “Bows and strings”, Helmholtz motion",
    url=_URL_UNSW,
    quote="At all times, the shape of the string is two straight lines, joined by a kink that travels around the "
    "envelope shown, which is made of two parabolic segments.",
)
_MOST = Source(
    cite="J. Woodhouse, Euphonics, 9.3.1 Schelleng's bow force limits, equation 3",
    url=_URL_LIMITS,
    quote=r"\dfrac{f_{max} (\mu_s – \mu_d)}{v_v/\beta}=2 Z_0",
)
_LEAST = Source(
    cite="J. Woodhouse, Euphonics, 9.3.1 Schelleng's bow force limits, equation 9",
    url=_URL_LIMITS,
    quote=r"f_{min} \approx \dfrac{Z_0^2 v_b}{2 R \beta^2 (\mu_s-\mu_d)}",
)
_STRING = Source(
    cite="J. Woodhouse, Euphonics, 9.2 Beyond Helmholtz",
    url="https://euphonics.org/9-2-beyond-helmholtz/",
    quote="The string corresponds to the open D string of a cello, with fundamental frequency 147 Hz and string "
    "impedance Z=0.55 Ns/m.",
)

_PAGE = engine.Bowing()
_SETTING: dict[str, float | str] = {"speed_m_s": 0.05, "place": 0.1, "force_n": 0.3}
#: 1.2 at rest less 0.35 + 0.45·e^(−5) at 0.5 m/s: 0.847.
_DROP = 1.2 - (0.35 + 0.45 * math.exp(-5) + 0.4 * math.exp(-50))


def _run_slip_speed() -> float:
    """How fast the simulated string runs back, on average over its slips."""
    run = engine.simulate(_PAGE)
    back = [-v for v, slips in zip(run.speed, run.slips, strict=True) if slips]
    return math.fsum(back) / len(back)


def _run_way_mm() -> float:
    """How far the simulated string goes to and fro at the bow, read off its shapes over the last round."""
    run = engine.simulate(_PAGE)
    last = range((engine.KEPT - 1) * engine.STEPS, engine.KEPT * engine.STEPS)
    at_bow = [engine.shape_m(run, step)[run.bridge_steps // 2] for step in last]
    return 1000 * (max(at_bow) - min(at_bow))


CASES: tuple[Case, ...] = (
    Case(
        key="slip_speed",
        unit="m/s",
        # 0.05 · (10 − 1).
        expected=lambda: 0.05 * (1 / 0.1 - 1),
        measured=_run_slip_speed,
        tolerance=1e-3,
        sources=(_SHARE,),
        setting=_SETTING,
    ),
    Case(
        key="slip_share",
        unit="%",
        expected=lambda: 10.0,
        measured=lambda: 100 * engine.figures(_PAGE).slip_share,
        tolerance=1e-3,
        sources=(_SHARE,),
        setting=_SETTING,
    ),
    Case(
        key="way",
        unit="mm",
        # 0.05 · 9/(10 · 147): 0.306 mm.
        expected=lambda: 1000 * 0.05 * 9 / (10 * 147),
        measured=_run_way_mm,
        tolerance=1e-3,
        sources=(_WAY, _STRING),
        setting=_SETTING,
    ),
    Case(
        key="most",
        unit="N",
        # 2 · 0.55 · 0.05/(0.1 · 0.847): 0.649 N.
        expected=lambda: 2 * 0.55 * 0.05 / (0.1 * _DROP),
        measured=lambda: engine.figures(_PAGE).most_n,
        tolerance=1e-6,
        sources=(_MOST, _STRING),
        setting=_SETTING,
    ),
    Case(
        key="least",
        unit="N",
        # 0.55² · 0.05/(2 · 27.5 · 0.1² · 0.847): 0.0325 N.
        expected=lambda: 0.55**2 * 0.05 / (2 * 27.5 * 0.1**2 * _DROP),
        measured=lambda: engine.figures(_PAGE).least_n,
        tolerance=1e-6,
        sources=(_LEAST, _STRING),
        setting=_SETTING,
    ),
    Case(
        key="lens",
        unit="mm",
        # 0.3061 mm wide at a tenth, where a parabola has 4 · 0.1 · 0.9 = 0.36 of its height: 0.3061/0.72.
        expected=lambda: 1000 * (0.05 * 9 / (10 * 147)) / (2 * 4 * 0.1 * 0.9),
        measured=lambda: 1000 * engine.figures(_PAGE).swing_m,
        tolerance=1e-6,
        sources=(_LENS, _WAY, _STRING),
        derived=True,
        setting=_SETTING,
    ),
)
