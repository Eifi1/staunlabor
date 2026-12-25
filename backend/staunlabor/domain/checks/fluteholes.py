"""The hole that shortens the flute, checked: the whole tube against UNSW's ``f = v/2L`` with both ends'
corrections; the flute a physics course has its students drill: where its lowest hole belongs, and its tone
with all open, against the place and the note its manual gives (305 mm and 740 Hz: its aim, not a
measurement); the one-hole tone
against the correction the same manual prints after Coltman; and a tube with one open hole in the middle
of closed ones, its first and its second tone, against the equation of a tube with one hole (Joly),
derived, with the hole's strength from Wolfe and Smith.

The task named Wikipedia's "Tone hole", "Flute acoustics" and "End correction"; the second does not
exist. "Tone hole" states the idea in words, "End correction" gives Levine and Schwinger's 0.6133·r.
Coltman's paper itself (J. Acoust. Soc. Am. 65, 499, 1979) was not read, only the manual's formula.
There is no time loop: the page draws the browser port, held to this engine by ``simulate/cases``. One
number of the engine is fitted, the blow hole's length, to the tone of the whole tube; so ``whole`` checks
the arithmetic and the end's correction, and the other tones the holes.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tone_holes as engine

_URL_LAB = "https://astro.pas.rochester.edu/~aquillen/phy103/Labs/FluteLab.pdf"
_CITE_LAB = "Physics of Music PHY103 Lab Manual 2011, “Constructing a PVC Flute”, University of Rochester"
_CITE_JASA = (
    "J. Wolfe, J. Smith, “Cutoff frequencies and cross fingerings in baroque, classical, and modern flutes”, "
    "J. Acoust. Soc. Am. 114 (2003) 2263–2272, doi:10.1121/1.1612487"
)
_URL_JASA = "https://newt.phys.unsw.edu.au/jw/reprints/crossfingering.pdf"

_UNSW = Source(
    cite="J. Wolfe, “Introduction to flute acoustics”, University of New South Wales",
    url="https://newt.phys.unsw.edu.au/jw/fluteacoustics.html",
    quote="The pulse travels at the speed of sound v, so the cycle would repeat at a frequency of v/2L … You might "
    "want to measure the length L of your flute, take the speed of sound as v = 350 metres per second for sound in "
    "warm, moist air, and calculate the expected frequency. … (You will find that the answer is only approximate, "
    "because of end corrections.)",
)
_END = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="The end correction for ideal cylindrical tubes was calculated to be 0.6133⋅r by Levine and Schwinger.",
)
_PIPE = Source(
    cite="Wikipedia, “Nominal Pipe Size”, table of sizes",
    url="https://en.wikipedia.org/wiki/Nominal_Pipe_Size",
    quote="[NPS] 3⁄4 [DN] 20 [OD] 1.050 (26.67) … [Sch. 40s/40/STD] 0.113 (2.87)",
)
_TABLE = Source(
    cite=f"{_CITE_LAB}, table for the G flute",
    url=_URL_LAB,
    quote="Measurements for a side blown G flute made with ¾” diameter PVC pipe 480 PSI … Measurements in cm from the "
    "center of the blow hole … Intended note played when all holes are covered up to this one … #1 15.2 F#5 … #2 17.8 "
    "E5 … #3 20.8 D5 … #4 24.8 C5 … #5 26.7 B4 … #6 30.5 A4 … END (open end) 38.3 G4 … Hole diameter in inches 11/32”",
)
_CORRECTION = Source(
    cite=f"{_CITE_LAB}, equation 5, after Hopkin and Coltman",
    url=_URL_LAB,
    quote="C = (s/2)[√(1 + 4(te/s)(dt/dh)²) − 1] … C tone hole correction. This is a correction to the effective "
    "length. … te effective thickness of the tonehole, te = t + 0.75 dh … s the distance between the effective length "
    "(Leff) for the tonehole in question and the effective length of the next hole below or the entire tube in the "
    "case of the first open hole",
)
_JOLY = Source(
    cite="R. Joly, “How opening a hole affects the sound of a flute”, arXiv:1106.0655, §2, equation (2.1)",
    url="https://arxiv.org/abs/1106.0655",
    quote="µ² is an eigenvalue of A … if and only if u(x) = C sin(µx), x ∈ (0, a); C sin(µa)/sin(µ(1−a)) sin(µ(1 − x)), "
    "x ∈ (a, 1) with some C ≠ 0 and with µ > 0 solving αδ = −µ sin µ/(sin(µa) sin(µ(1 − a)))",
)
_HOLE = Source(
    cite=f"{_CITE_JASA}, appendix (printed with b²/a², where the following lines have a²/b²)",
    url=_URL_JASA,
    quote="the nondimensional radiation impedance z_hole at the tone hole is z_hole = j (b²/a²) tan kt_e … where … t_e "
    "is the effective length of the tone hole when the radiation impedance is considered. … z_in ~ jkL (1 + √(1 + "
    "4(a/b)²t_e/L − 4(a/b)⁴k²t_e²))/(2(1 − (a/b)²k²t_eL))",
)
_PLUG = Source(
    cite=f"{_CITE_JASA}, §III.B",
    url=_URL_JASA,
    quote="t_e is the effective length of the tone hole, being approximately its geometric length plus 1.5 b.",
)
_CROSS = Source(
    cite=f"{_CITE_JASA}, table III and §III.D",
    url=_URL_JASA,
    quote="The pitch change, in cents ± standard deviation, due to the cross fingerings … First resonance −50±20 "
    "[baroque] −25±5 [classical] −15±5 [modern]; second resonance −215±20, −55±5, −30±5 … closing the additional "
    "holes lowers the pitch",
)

#: The sources' numbers, written out again by hand: mm and m/s.
_V = 350_000.0
_BORE, _WALL = 26.67 - 2 * 2.87, 2.87
_TUBE, _WIDTH = 383.0, 8.73
_FAR = 0.6133 * _BORE / 2
#: What the blow hole adds: from the lowest tone, G4 = 440·2^(−2/12), the only fitted number.
_MOUTH = _V / (2 * 440 * 2 ** (-2 / 12)) - _TUBE - _FAR
_LOWEST_HOLE, _MIDDLE_HOLE = 305.0, 248.0
_PLUG_MM = _WALL + 0.75 * _WIDTH

_FORK = (True, True, True, False, True, True)


def _coltman_hz() -> float:
    """The manual's equation 5 for the lowest hole, the rest of the tube as ``s``."""
    s = _TUBE + _FAR - _LOWEST_HOLE
    beyond = s / 2 * (math.sqrt(1 + 4 * _PLUG_MM / s * (_BORE / _WIDTH) ** 2) - 1)
    return _V / (2 * (_MOUTH + _LOWEST_HOLE + beyond))


def _joly_hz(n: int) -> float:
    """The ``n``-th root of Joly's equation for the fourth hole alone, times its denominators, so that it
    has no poles: ``µ sin µ + αδ·sin(µa) sin(µ(1 − a)) = 0``, ``αδ = L/h``."""
    long = _MOUTH + _TUBE + _FAR
    a = (_MOUTH + _MIDDLE_HOLE) / long

    def side(mu: float) -> float:
        k = mu / long
        strength = long * k / ((_BORE / _WIDTH) ** 2 * math.tan(k * _PLUG_MM))
        return mu * math.sin(mu) + strength * math.sin(mu * a) * math.sin(mu * (1 - a))

    # Between n·π, the bare tube's tone, and the first change of sign above it.
    low = n * math.pi + 1e-9
    high = low
    while side(high) * side(low) > 0:
        high += 0.01
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (middle, high) if side(middle) * side(low) > 0 else (low, middle)
    return _V * low / (2 * math.pi * long)


def _flute(closed: tuple[bool, ...], upper: bool = False) -> engine.Flute:
    return engine.Flute(closed=closed, upper=upper)


def _setting(closed: str, upper: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the manual's flute, 1 for a finger on a hole, and how it is blown."""
    return {
        "places_mm": " ".join(f"{x:g}" for x in engine.PLACES_MM),
        "widths_mm": " ".join([f"{_WIDTH:g}"] * engine.HOLES),
        "closed": closed,
        "upper": upper,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="whole",
        unit="Hz",
        # 350000/(2 · (383 + 6.42 + 57.02)) = 392.0 Hz, G4; the last term is fitted to this very tone.
        expected=lambda: _V / (2 * (_TUBE + _FAR + _MOUTH)),
        measured=lambda: engine.figures(_flute((True,) * 6)).tone_hz,
        tolerance=1e-9,
        sources=(_UNSW, _END, _PIPE, _TABLE),
        setting=_setting("111111"),
    ),
    Case(
        key="drilled",
        unit="mm",
        # The manual's hole for A4 lies 305 mm from the blow hole; drilled in tune here it lies at 306.8.
        expected=lambda: _LOWEST_HOLE,
        measured=lambda: engine.tuned_mm((_WIDTH,) * engine.HOLES)[-1],
        # The manual's place is an aim, in whole millimetres; 1 % of the way is a sixth of a semitone, a player's lip.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting("111110"),
    ),
    Case(
        key="all_open",
        unit="Hz",
        # The manual intends F♯5, 440·2^(9/12) = 740.0 Hz; the model says 734.6, 13 cents less.
        expected=lambda: 440 * 2 ** (9 / 12),
        measured=lambda: engine.figures(_flute((False,) * 6)).tone_hz,
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting("000000"),
    ),
    Case(
        key="coltman",
        unit="Hz",
        # C = 42.2 · (√(1 + 4 · 9.42/84.4 · 5.75) − 1) = 37.4 mm: 350000/(2 · 399.4) = 438 Hz.
        expected=_coltman_hz,
        measured=lambda: engine.figures(_flute((True,) * 5 + (False,))).tone_hz,
        # The formula is a row of holes' at low pitch; here stands one, with the tube's end behind it.
        tolerance=0.02,
        sources=(_CORRECTION, _TABLE),
        setting=_setting("111110"),
    ),
    Case(
        key="forked",
        unit="Hz",
        expected=lambda: _joly_hz(1),
        measured=lambda: engine.figures(_flute(_FORK)).tone_hz,
        # The same tube by one equation instead of piece by piece: rounding only.
        tolerance=1e-9,
        sources=(_JOLY, _HOLE, _PLUG, _CROSS),
        derived=True,
        setting=_setting("111011"),
    ),
    Case(
        key="forked_high",
        unit="Hz",
        expected=lambda: _joly_hz(2),
        measured=lambda: engine.figures(_flute(_FORK, upper=True)).tone_hz,
        tolerance=1e-9,
        sources=(_JOLY, _HOLE, _CROSS),
        derived=True,
        setting=_setting("111011", 1.0),
    ),
)
