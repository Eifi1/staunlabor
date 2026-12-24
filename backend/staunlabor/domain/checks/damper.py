"""The ball in the tower, checked: the bare tower in the wind of its own beat
against the quality factor's ``1/(2ζ)``; the ropes that suit the ball, against
the source's best frequency ratio and a pendulum's period at Taipei 101's
measured 0.15 Hz; the pistons for a ball of a twentieth, against the worked
example of Habib and others; the height of the two points every curve goes
through (derived from the source's response function); the tower held still by a
ball without pistons (after Frahm's absorber); and the new beat at which such a
ball lets the tower sway further than none, against the zeros of the source's
denominator.

Den Hartog's *Mechanical Vibrations*, the task's reference, was not found in an
open text; his method is quoted from papers that use it. Two of those named by
the search stood behind a bot challenge and were not read (Puzyrov and
Awrejcewicz 2017; Tuan and Shang 2014, on Taipei 101 itself, whose DOI now
opens another article). The points' height is written down by no source read, so
that case is derived.

There is no time loop here: the page's live swing is stepped by the port
(``simulate/damper.ts``) and settles on the steady one, which is what these
cases measure through :func:`figures`. The expected values are the sources'
formulas worked by hand, never the engine's complex numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tuned_mass_damper as engine

_URL_CTU = "https://doi.org/10.14311/APP.2021.30.0098"
_CITE_CTU = (
    "J. Štěpánek, J. Máca, “Optimization of tuned mass dampers attached to damped structures”, "
    "Acta Polytechnica CTU Proceedings 30 (2021) 98–103"
)

_QUALITY = Source(
    cite="Wikipedia, “Q factor”, §Q-factor and damping",
    url="https://en.wikipedia.org/wiki/Q_factor",
    quote="Starting from the stored energy definition, it can be shown that Q = 1/(2ζ), where ζ is the damping ratio.",
)
_HERTZ = Source(
    cite="K.-C. Chen, J.-H. Wang, B.-S. Huang, “Changes in Vibration Periods of the TAIPEI 101 Skyscraper during "
    "Typhoon Soudelor in 2015”, ESC2016-603",
    url="https://meetingorganizer.copernicus.org/ESC2016/ESC2016-603.pdf",
    quote="The skyscraper is equipped with a 660-metric-ton tuned mass damper – the largest of its type in the world. "
    "The fundamental-mode frequency of the skyscraper is about 0.15 Hz.",
)
_RATIO = Source(
    cite=f"{_CITE_CTU}, §3.1 and Table 1, No. 1 (force, displacement)",
    url=_URL_CTU,
    quote="He postulated that the approximate optimum frequency ratio βopt is reached if the value of FRF is equal in "
    "invariant points P and Q, where the value of FRF is not affected by TMD damping c2. … [Table 1, No. 1:] "
    "βopt = 1/(1 + µ), ξ2,opt = √(3µ/(8(1 + µ)))",
)
_PENDULUM = Source(
    cite="Wikipedia, “Pendulum”, §Period of oscillation",
    url="https://en.wikipedia.org/wiki/Pendulum",
    quote="It is independent of the mass of the bob. If the amplitude is limited to small swings, the period T of a "
    "simple pendulum, the time taken for a complete cycle, is: T ≈ 2π√(L/g)",
)
_EQUAL_PEAK = Source(
    cite="G. Habib, T. Detroux, R. Viguié, G. Kerschen, “Nonlinear Generalization of Den Hartog's Equal-Peak Method”, "
    "arXiv:1604.03868, §2",
    url="https://arxiv.org/abs/1604.03868",
    quote="For m1 = 1 kg, k1 = 1 N/m and ϵ = 0.05, the equal-peak method yields λ = 0.952 and µ2 = 0.134, and, hence, "
    "k2 = 0.0454 N/m and c2 = 0.0128 Ns/m.",
)
_INVARIANT = Source(
    cite="G. Habib, T. Detroux, R. Viguié, G. Kerschen, “Nonlinear Generalization of Den Hartog's Equal-Peak Method”, "
    "arXiv:1604.03868, §2",
    url="https://arxiv.org/abs/1604.03868",
    quote="Den Hartog realized that the receptance function of the primary mass passes through two invariant points "
    "independent of absorber damping. He proposed to adjust the absorber stiffness to have two fixed points of equal "
    "heights in the receptance curve and to select the absorber damping so that the curve presents a horizontal "
    "tangent through one of the fixed points.",
)
_RESPONSE = Source(
    cite=f"{_CITE_CTU}, §3",
    url=_URL_CTU,
    quote="Nf(Ω) = (2ξ2βΩ)² + (β² − Ω²)², … D(Ω) = [(1 − Ω²)(β² − Ω²) − µβ²Ω² − 4ξ1ξ2βΩ²]² + 4Ω²[(β² − Ω²)ξ1 + "
    "(1 − Ω² − µΩ²)βξ2]².",
)
_FRAHM = Source(
    cite="NPTEL, “Principles of Passive Vibration Control: Design of absorber”, Chapter 23, Introduction",
    url="https://archive.nptel.ac.in/content/storage2/courses/112107088/module1/lecture23/lecture23.pdf",
    quote="If the absorber is tuned so that its natural frequency coincides with the frequency of the external forcing, "
    "the steady state vibration amplitude of the main device becomes zero.",
)
_NEW_BEATS = Source(
    cite="Wikipedia (de), “Schwingungstilger”",
    url="https://de.wikipedia.org/wiki/Schwingungstilger",
    quote="Durch die Kopplung der beiden schwingungsfähigen Gebilde entstehen allerdings unter- und oberhalb der "
    "Tilger-Eigenfrequenz neue Eigenfrequenzen, die aus der Kombination der Struktur mit dem Tilger entstehen. Bei "
    "diesen beiden Frequenzen wird die Schwingung dagegen verstärkt, die Amplitude des Objekts ist größer als ohne "
    "Tilger.",
)

#: The sources' numbers, written out again by hand; the page's tower is its own.
_TOWER_HZ = 0.15
_TOWER_S = 1 / 0.15
_G = 9.80665
#: The wind's push would lean the standing tower 1 cm; the tower's own damping is 1 % (both the page's).
_LEAN_CM = 1.0
_OWN = 0.01
#: 660 t in 66,000 t that sway.
_SHARE = 0.01


def _rope(ratio: float) -> float:
    """``T = 2π·√(L/g)`` turned round, for ``ratio`` times the tower's beat."""
    return _G / (2 * math.pi * _TOWER_HZ * ratio) ** 2


#: The source's best ratio for the page's ball, and its rope.
_BEST = 1 / (1 + _SHARE)
_BEST_ROPE = _rope(_BEST)


def _upper_point() -> float:
    """The beat of the upper point P or Q, where the source's Nf/D is the same
    for ξ2 = 0 and ξ2 → ∞: ``(β² − Ω²)·(1 − Ω² − µΩ²) = −[(1 − Ω²)(β² − Ω²) −
    µβ²Ω²]``, at β = 1/(1 + µ) ``Ω² = β·(1 + √(µ/(2 + µ)))``."""
    return math.sqrt(_BEST * (1 + math.sqrt(_SHARE / (2 + _SHARE))))


def _slow_beat() -> float:
    """The lower zero of the source's D for ξ1 = ξ2 = 0:
    ``(1 − Ω²)(β² − Ω²) = µβ²Ω²``, a quadratic in Ω²."""
    b2 = _BEST**2
    half = 1 + b2 + _SHARE * b2
    return math.sqrt((half - math.sqrt(half * half - 4 * b2)) / 2)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's ball on the best ropes with
    6 % pistons, the wind in the tower's beat, and what the case changes."""
    out: dict[str, float | str] = {
        "ball_t": 660.0,
        "rope_m": _BEST_ROPE,
        "damping": 0.06,
        "own": _OWN,
        "wind_s": _TOWER_S,
    }
    out.update(values)
    return out


def _figures(**values: float) -> engine.DamperFigures:
    """The page's figures for a case's setting."""
    return engine.figures(engine.Setup(**{k: float(v) for k, v in _setting(**values).items()}))


CASES: tuple[Case, ...] = (
    Case(
        key="bare",
        unit="cm",
        # Q = 1/(2 · 0.01) = 50 times the 1 cm the push leans a standing tower.
        expected=lambda: _LEAN_CM / (2 * _OWN),
        measured=lambda: _figures(ball_t=0.0).house_cm,
        # Exactly in the tower's beat the formula is exact.
        tolerance=1e-9,
        sources=(_QUALITY, _HERTZ),
        setting=_setting(ball_t=0.0),
    ),
    Case(
        key="ropes",
        unit="m",
        # β = 1/1.01 = 0.990099; 9.80665/(2π · 0.15 · 0.990099)² = 11.262 m.
        expected=lambda: _BEST_ROPE,
        measured=lambda: _figures().best_rope_m,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_RATIO, _PENDULUM, _HERTZ),
        setting=_setting(),
    ),
    Case(
        key="pistons",
        unit="",
        # The source's µ2 = 0.134 for a ball of a twentieth, from the exact optimum.
        expected=lambda: 0.134,
        measured=lambda: _figures(ball_t=3300.0).best_damping,
        # √(3 · 0.05/(8 · 1.05)) = 0.13363; the source gives three digits.
        tolerance=5e-3,
        sources=(_EQUAL_PEAK, _RATIO),
        setting=_setting(ball_t=3300.0, rope_m=_rope(1 / 1.05), damping=0.134),
    ),
    Case(
        key="points",
        unit="cm",
        # √(1 + 2/0.01) = 14.177 times the 1 cm, whatever the pistons; here 30 %, five times the best.
        expected=lambda: _LEAN_CM * math.sqrt(1 + 2 / _SHARE),
        # At the beat the engine takes for the upper point, which its page marks.
        measured=lambda: (
            _figures(own=0.0, damping=0.3, wind_s=_TOWER_S / engine.fixed_points(_SHARE, _BEST)[1]).house_cm
        ),
        # An exact point of an exact curve: rounding only.
        tolerance=1e-9,
        sources=(_INVARIANT, _RESPONSE, _RATIO),
        derived=True,
        setting=_setting(own=0.0, damping=0.3, wind_s=_TOWER_S / _upper_point()),
    ),
    Case(
        key="still",
        unit="cm",
        # The tower at rest, the ball's pull equals the push: m·ω²·A = M·ω²·1 cm, so A = 1 cm/0.01 = 100 cm.
        expected=lambda: _LEAN_CM / _SHARE,
        measured=lambda: _figures(own=0.0, damping=0.0, rope_m=_rope(1.0)).swing_cm,
        # Exact; the rope's beat is the wind's to the last bits.
        tolerance=1e-9,
        sources=(_FRAHM,),
        derived=True,
        setting=_setting(own=0.0, damping=0.0, rope_m=_rope(1.0)),
    ),
    Case(
        key="new_beat",
        unit="s",
        # Ω² = 0.89592 from the quadratic, Ω = 0.94653: a sway in 7.0433 s.
        expected=lambda: _TOWER_S / _slow_beat(),
        measured=lambda: _figures(damping=0.0).worst_s,
        # The tower's own 1 % moves its widest sway off the zero of the undamped formula by 2·10⁻⁵ of itself.
        tolerance=1e-4,
        sources=(_RESPONSE, _NEW_BEATS, _RATIO),
        setting=_setting(damping=0.0),
    ),
)
