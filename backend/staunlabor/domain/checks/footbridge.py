"""The bridge that began to sway, checked: the beat of its north span, the number of people from
which a sway builds up, and how slowly it does so just above that number, against the
Supplementary Information of Strogatz et al. 2005; the sway that remains, against their equation
(23) summed another way (derived); the engineers' own limit, against Dallard et al. 2001 with the
north span's numbers put in (derived); and how hard a sway of 20 mm throws a walker to and fro,
against the greatest acceleration of the test on the bridge.

The task's references were written from memory. The Nature paper itself was not read (it is behind
a paywall and the copy found refused); its Supplementary Information has the equations, every
number and the derivation. "156 people and nothing, ten more and it sways" stands in no source
read, and the page does not say it.

The time loop is held to the paper by the unit test, which lets an evenly mixed crowd start and
finds its growth; here stand the numbers the page shows. The expected values are the sources'
formulas worked by hand, never the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import walking_bridge as engine

_CITE = (
    "S. H. Strogatz, D. M. Abrams, A. McRobie, B. Eckhardt, E. Ott, “Crowd synchrony on the Millennium Bridge”, "
    "Nature 438, 43–44 (2005), Supplementary Information"
)
_URL = (
    "https://sites.northwestern.edu/mmcs/files/2023/02/Strogatz-Abrams-McRobie-Eckhardt-Ott-Crowd-synchrony-on-the-"
    "Millennium-Bridge-Nature-2005-Supplementary-Info.pdf"
)

_NUMBERS = Source(
    cite=f"{_CITE}, relating to Figure 2",
    url=_URL,
    quote="Parameters: M = 1.13 × 10⁵ kg, B = 1.10 × 10⁴ kg/s, K = 4.73 × 10⁶ kg/s², G = 30 kg m/s², C = 16 m⁻¹s⁻¹, "
    "α = π/2, Ω₀ = 6.47 rad/s corresponding to 1.03 Hz, and ς = 0.0075. Normally distributed Ωi, with mean Ω₀ and "
    "standard deviation 0.63 rad/s, corresponding to 0.1 Hz.",
)
_CRITICAL = Source(
    cite=f"{_CITE}, eq. (25) and p. 15",
    url=_URL,
    quote="The result is the desired formula for the critical crowd size, Nc = (4ς/π)(K/(GC P(Ω₀))). … In particular, "
    "when C = 16, we find that Nc = 148",
)
_ONSET = Source(
    cite=f"{_CITE}, eq. (29), pp. 15–16",
    url=_URL,
    quote="t_onset ≈ 3200/(N − Nc) sec. Thus, for N = 164, say, we expect that the synchronization order parameter R(t) "
    "will require a super-slow time scale on the order of 3200/(164 − 148) = 200 sec to grow by a factor of e.",
)
_STEADY = Source(
    cite=f"{_CITE}, eq. (23), p. 9",
    url=_URL,
    quote="The bridge is wobbling with dimensionless amplitude a given implicitly by the solution of "
    "2b = ∫cos²θ p(a sinθ) dθ [from −π/2 to π/2].",
)
_SWING = Source(
    cite=f"{_CITE}, p. 14",
    url=_URL,
    quote="compares well with the data shown in Fig.4 of Dallard et al., where the maximum acceleration seen was "
    "80 milli-g, equivalent to an amplitude of 20 mm. Note that this experiment was stopped (for safety concerns) "
    "before the acceleration had reached a steady state",
)
_ARUP = Source(
    cite="P. Dallard et al., “The London Millennium Footbridge”, The Structural Engineer 79 (22), 17–33 (2001), "
    "“Limiting number of people”",
    url="https://web.archive.org/web/20110927001537/http://www.arup.com/MillenniumBridge/indepth/pdf/IStructE.pdf",
    quote="The tests indicated the value of k to be approximately 300Ns/m over the frequency range 0.5 to 1.0 Hz. … For "
    "a given level of damping, the limiting number of people to avoid instability is: NL = 8πcfM/k … This formula has "
    "been derived assuming the pedestrians are uniformly distributed over the whole span and the modeshape is "
    "sinusoidal and has been normalised to unity.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_M = 1.13e5
_K = 4.73e6
_C = 16.0
_ZETA = 0.0075
_SPREAD = 2 * math.pi * 0.1
_G = 30.0


def _setting(people: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the north span as it opened, and the case's people."""
    return {"people": people, "damping": _ZETA, "spread_hz": 0.1}


def _of(people: int) -> engine.BridgeFigures:
    return engine.figures(engine.Setup(people=people, damping=_ZETA, spread_hz=0.1))


def _bessel(order: int, s: float) -> float:
    """``I_n(s)`` by its power series."""
    return sum((s / 2) ** (2 * k + order) / (math.factorial(k) * math.factorial(k + order)) for k in range(40))


def _steady_by_hand(people: float) -> float:
    """Equation (23) with the bell curve is ``N_c/N = e^{−s}·(I₀(s) + I₁(s))`` with ``s = (C·A/2σ)²``;
    ``s`` by Newton's rule with a slope taken from two values, then ``A``."""
    critical = 4 * _ZETA / math.pi * _K / (_G * _C / (_SPREAD * math.sqrt(2 * math.pi)))

    def miss(s: float) -> float:
        return math.exp(-s) * (_bessel(0, s) + _bessel(1, s)) - critical / people

    s = 1.0
    for _ in range(30):
        s -= miss(s) * 2e-6 / (miss(s + 1e-6) - miss(s - 1e-6))
    return 2 * _SPREAD * math.sqrt(s) / _C


CASES: tuple[Case, ...] = (
    Case(
        key="beat",
        unit="rad/s",
        expected=lambda: 6.47,
        measured=lambda: engine.OMEGA,
        # The source gives three figures: 6.4698 is its 6.47.
        tolerance=1e-3,
        sources=(_NUMBERS,),
        setting=_setting(100.0),
    ),
    Case(
        key="critical",
        unit="",
        expected=lambda: 148.0,
        measured=lambda: _of(149).critical,
        # The source gives the whole number: 148.2 here.
        tolerance=5e-3,
        sources=(_CRITICAL, _NUMBERS),
        setting=_setting(149.0),
    ),
    Case(
        key="onset",
        unit="s",
        # 3200/(164 − 148) = 200 s.
        expected=lambda: 3200 / (164 - 148),
        measured=lambda: _of(164).growth_s or 0.0,
        # The source's rule holds right at the critical number and is rounded; sixteen people above it is 3 % off.
        tolerance=0.05,
        sources=(_ONSET,),
        setting=_setting(164.0),
    ),
    Case(
        key="steady",
        unit="mm",
        # N_c/N = 0.741 gives s = 0.711, A = 66.2 mm.
        expected=lambda: 1000 * _steady_by_hand(200),
        measured=lambda: 1000 * _of(200).steady_m,
        # A sum over 128 points against a power series.
        tolerance=1e-6,
        sources=(_STEADY, _CRITICAL, _NUMBERS),
        derived=True,
        setting=_setting(200.0),
    ),
    Case(
        key="arup",
        unit="",
        # 8π · 0.0075 · f · 113 000 kg / 300 N·s/m with f = √(K/M)/2π: 73.1 people.
        expected=lambda: 8 * math.pi * _ZETA * (math.sqrt(_K / _M) / (2 * math.pi)) * _M / 300,
        measured=lambda: _of(100).arup,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_ARUP, _NUMBERS),
        derived=True,
        setting=_setting(100.0),
    ),
    Case(
        key="swing",
        unit="milli-g",
        expected=lambda: 80.0,
        # A bridge 20 mm out and just turning back swings by 20 mm.
        measured=lambda: engine.milli_g(engine.sway_m(engine.State(0.020, 0.0, ()))),
        # The source rounds the sway to 20 mm: 80 milli-g are 18.7 mm.
        tolerance=0.1,
        sources=(_SWING, _NUMBERS),
        setting=_setting(160.0),
    ),
)
