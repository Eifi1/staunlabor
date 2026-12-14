"""The theremin, checked: the fixed oscillator as a tuned circuit's
``1/(2π√(LC))``; the Etherwave's own numbers, 285 kHz less 282 kHz, as the
tone the difference makes; the hand's capacitance as Maxwell's series for a
ball before a wall, summed here as the source writes it; and, far off, the
same series' expansion.

The task named Skeldon et al., "Physics of the Theremin" (Am. J. Phys. 66, 945,
1998), for pitch against the hand's distance: its text could not be fetched
(the publisher's page offers the abstract alone), so no case quotes it. Moog's
guide to the Etherwave gives the oscillators, the antenna's capacitance and the
tone's range; Physics Today gives "a few picofarads" for the hand.

There is no time loop: the page draws the browser port
(``simulate/theremin.ts``), held to this engine by ``engine-cases.json``, and
what is measured here is the engine the port copies: :func:`fixed_hz`,
:func:`tone_hz` and :func:`hand_f`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import theremin as engine

_LC = Source(
    cite="Wikipedia, “LC circuit”, §Resonance effect",
    url="https://en.wikipedia.org/wiki/LC_circuit",
    quote="The resonant frequency of the LC circuit is ω₀ = 1/√(LC), where L is the inductance in henries, and C is "
    "the capacitance in farads. … The equivalent frequency in units of hertz is f₀ = ω₀/2π = 1/(2π√(LC)).",
)
_ETHERWAVE_ANTENNA = Source(
    cite="Moog Music, “Understanding, Customizing, and Hot-Rodding Your Etherwave Theremin” (2003), p. 1–2, "
    "Hand Capacitance",
    url="https://web.archive.org/web/20071020164938/http://moogmusic.com/manuals/HotRodEtherwav.pdf",
    quote="your hand is effectively grounded by being attached to your body, so the antenna and your hand form a "
    "variable capacitor to ground. We call this variable capacitance hand capacitance. You increase the hand "
    "capacitance by bringing your hand nearer to the antenna. In normal theremin playing, hand capacitance is less "
    "than one picofarad, a very small capacitance change indeed! In addition to hand capacitance, a theremin antenna "
    "has a fixed capacitance to ground, which we'll call the antenna capacitance. Antenna capacitance depends mostly "
    "on the size of the antenna, and is typically 10-15 picofarads.",
)
_ETHERWAVE_TONE = Source(
    cite="Moog Music, “Understanding, Customizing, and Hot-Rodding Your Etherwave Theremin” (2003), p. 3, "
    "Tone Production and Pitch Control",
    url="https://web.archive.org/web/20071020164938/http://moogmusic.com/manuals/HotRodEtherwav.pdf",
    quote="It consists of two high-frequency oscillators, plus a detector circuit which extracts the difference "
    "frequency, or beat frequency. One of the high-frequency oscillators (called the fixed pitch oscillator) "
    "operates at about 285 kHz, while the other high-frequency oscillator (called the variable pitch oscillator) "
    "operates over a range of about 282 - 285 kHz. The difference frequency ranges from zero to about 3 kHz, which "
    "is three and a half octaves above middle C.",
)
_HETERODYNE = Source(
    cite="Wikipedia, “Heterodyne”, §Applications, Music synthesis, and §Mathematical principle",
    url="https://en.wikipedia.org/wiki/Heterodyne",
    quote="The output of a fixed radio frequency oscillator is mixed with that of an oscillator whose frequency is "
    "affected by the variable capacitance between the antenna and the musician's hand as it is moved near the pitch "
    "control antenna. The difference between the two oscillator frequencies produces a tone in the audio range. … "
    "cos(2πf₁t) cos(2πf₂t) = ½cos[2π(f₁ − f₂)t] + ½cos[2π(f₁ + f₂)t] … The result is the sum of two sinusoidal "
    "signals, one at the sum f₁ + f₂ and one at the difference f₁ − f₂ of the original frequencies.",
)
_THEREMIN = Source(
    cite="Wikipedia, “Theremin”, §Operating principles",
    url="https://en.wikipedia.org/wiki/Theremin",
    quote="The instrument's pitch circuitry includes two radio-frequency oscillators set below 500 kHz to minimise "
    "radio interference. One oscillator operates at a fixed frequency. The frequency of the other oscillator is "
    "almost identical and is controlled by the performer's distance from the pitch-control antenna. … The mixer "
    "produces the audio-range difference between the frequencies of the two oscillators at each moment, which is "
    "the tone that is then wave-shaped, amplified, and sent to a loudspeaker.",
)
_SPHERE_WALL = Source(
    cite="Wikipedia, “Capacitance”, §Capacitance of conductors with simple shapes, “Sphere in front of wall” and "
    "“Sphere” (after Maxwell, A Treatise on Electricity and Magnetism, 1873, p. 266 ff)",
    url="https://en.wikipedia.org/wiki/Capacitance",
    quote="Sphere in front of wall: C = 4πεa Σₙ₌₁^∞ sinh(ln(D + √(D² − 1)))/sinh(n ln(D + √(D² − 1))); a: Radius; "
    "d: Distance, d > a; D = d/a. Sphere: C = 4πεa; a: Radius",
)
_FEW_PICOFARADS = Source(
    cite="S. Alonso-Pérez, “Playing with electromagnetic waves: The science of the theremin”, Physics Today 78 (11), "
    "Quick Study (2025)",
    url="https://physicstoday.aip.org/news/playing-with-electromagnetic-waves-the-science-of-the-theremin",
    quote="Together, the vertical antenna and the player’s hand make up the two conductive plates of a capacitor "
    "whose dielectric is the air between them. As the hand approaches the antenna, the capacitance increases, which "
    "changes the frequency of the alternating current in a circuit and results in a higher pitch. Specifically, the "
    "change in capacitance—typically only a few picofarads—changes the frequency of a variable oscillator.",
)
_TWO_SPHERES = Source(
    cite="Wikipedia, “Capacitance”, §Capacitance of conductors with simple shapes, “Two spheres, equal radius” "
    "(after Maxwell 1873 and Rawlins 1985)",
    url="https://en.wikipedia.org/wiki/Capacitance",
    quote="C = 2πεa Σₙ₌₁^∞ sinh(ln(D + √(D² − 1)))/sinh(n ln(D + √(D² − 1))) = 2πεa[1 + 1/(2D) + 1/(4D²) + "
    "1/(8D³) + 1/(8D⁴) + 3/(32D⁵) + O(1/D⁶)] … a: Radius; d: Distance, d > 2a; D = d/2a, D > 1",
)

#: The vacuum's permittivity, F/m (CODATA 2022), written out again here.
_EPSILON_0 = 8.8541878188e-12
#: The page's instrument.
_PAGE = engine.Theremin()
#: The Etherwave's oscillators, Moog's numbers: the fixed one at 285 kHz, the
#: variable one 3 kHz lower with the hand at the antenna.
_ETHERWAVE_FIXED_HZ = 285e3
_ETHERWAVE_LOW_HZ = 282e3
#: The hand 10 cm off, and as far as the page lets it go.
_GAP_M = 0.1
_FAR_M = engine.FARTHEST_GAP_M
#: The series as the source writes it, summed far past any digit.
_TERMS = 2000


def _lc_hz(coil_h: float, capacitance_f: float) -> float:
    return 1 / (2 * math.pi * math.sqrt(coil_h * capacitance_f))


def _circuit_f(theremin: engine.Theremin) -> float:
    return theremin.tank_f + theremin.antenna_f


def _etherwave() -> engine.Theremin:
    """The page's capacitors and hand, its coil set so the fixed oscillator
    stands at 285 kHz: ``L = 1/((2π·285 kHz)²·C)``."""
    capacitance = _circuit_f(_PAGE)
    return engine.Theremin(coil_h=1 / ((2 * math.pi * _ETHERWAVE_FIXED_HZ) ** 2 * capacitance))


def _etherwave_added_f() -> float:
    """What the hand must add for the variable oscillator to fall to 282 kHz,
    from the same formula: ``1/((2π·282 kHz)²·L) − C``."""
    theremin = _etherwave()
    return 1 / ((2 * math.pi * _ETHERWAVE_LOW_HZ) ** 2 * theremin.coil_h) - _circuit_f(theremin)


def _sum(big_d: float, start: int) -> float:
    """``Σ sinh(ln(D + √(D² − 1)))/sinh(n ln(D + √(D² − 1)))`` from ``n = start``,
    as the source writes it."""
    u = math.log(big_d + math.sqrt(big_d * big_d - 1))
    return sum(math.sinh(u) / math.sinh(n * u) for n in range(start, _TERMS) if n * u < 700)


def _hand_by_series(hand_m: float, gap_m: float) -> float:
    """The ball before the wall, less the ball alone: ``4πε₀a·(Σ − 1)``, the
    ball's middle ``d = a + gap`` from the wall."""
    big_d = (hand_m + gap_m) / hand_m
    return 4 * math.pi * _EPSILON_0 * hand_m * (_sum(big_d, 1) - 1)


def _hand_far(hand_m: float, gap_m: float) -> float:
    """The source's expansion of the same sum, its first term, the ball's own,
    left out: ``4πε₀a·[1/(2D) + 1/(4D²) + 1/(8D³) + 1/(8D⁴) + 3/(32D⁵)]``."""
    big_d = (hand_m + gap_m) / hand_m
    rest = 1 / (2 * big_d) + 1 / (4 * big_d**2) + 1 / (8 * big_d**3) + 1 / (8 * big_d**4) + 3 / (32 * big_d**5)
    return 4 * math.pi * _EPSILON_0 * hand_m * rest


def _setting(theremin: engine.Theremin, gap_m: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the instrument and the hand's gap."""
    return {
        "coil_h": theremin.coil_h,
        "tank_f": theremin.tank_f,
        "antenna_f": theremin.antenna_f,
        "hand_m": theremin.hand_m,
        "gap_m": gap_m,
    }


def _etherwave_gap() -> float:
    """Where the page's hand adds what the Etherwave's case asks: the tone
    3 kHz, found by the engine's own halving, for the page to set up."""
    gap = engine.gap_for_tone(_etherwave(), _ETHERWAVE_FIXED_HZ - _ETHERWAVE_LOW_HZ)
    return engine.NEAREST_GAP_M if gap is None else gap


CASES: tuple[Case, ...] = (
    Case(
        key="fixed",
        unit="Hz",
        expected=lambda: _lc_hz(_PAGE.coil_h, _circuit_f(_PAGE)),
        measured=lambda: engine.fixed_hz(_PAGE),
        # A square root and a division: rounding only.
        tolerance=1e-12,
        sources=(_LC, _ETHERWAVE_ANTENNA),
        setting=_setting(_PAGE, _FAR_M),
    ),
    Case(
        key="etherwave",
        unit="Hz",
        # Moog's difference, as the guide gives it: 285 kHz less 282 kHz.
        expected=lambda: _ETHERWAVE_FIXED_HZ - _ETHERWAVE_LOW_HZ,
        measured=lambda: engine.tone_hz(_etherwave(), _etherwave_added_f()),
        # The coil and the hand's share come through two squares and two roots
        # of numbers near 285,000: some 1e-13 of them, which the difference of
        # 3000 Hz makes a hundred times larger.
        tolerance=1e-9,
        sources=(_ETHERWAVE_TONE, _HETERODYNE, _THEREMIN),
        setting=_setting(_etherwave(), _etherwave_gap()),
    ),
    Case(
        key="hand",
        unit="pF",
        expected=lambda: _hand_by_series(_PAGE.hand_m, _GAP_M) * 1e12,
        measured=lambda: engine.hand_f(_PAGE.hand_m, _GAP_M) * 1e12,
        # Two sums of the same quickly falling terms, written two ways: rounding only.
        tolerance=1e-12,
        sources=(_SPHERE_WALL, _FEW_PICOFARADS),
        setting=_setting(_PAGE, _GAP_M),
    ),
    Case(
        key="far",
        unit="pF",
        expected=lambda: _hand_far(_PAGE.hand_m, _FAR_M) * 1e12,
        measured=lambda: engine.hand_f(_PAGE.hand_m, _FAR_M) * 1e12,
        # The first term the expansion leaves out, of order 1/D⁶ with D = 17,
        # is some 1.4e-6 of what the hand adds there.
        tolerance=1e-5,
        sources=(_TWO_SPHERES, _SPHERE_WALL),
        derived=True,
        setting=_setting(_PAGE, _FAR_M),
    ),
)
