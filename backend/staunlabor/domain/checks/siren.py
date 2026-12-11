"""The siren, checked: a tone as holes times turns, the E 57's and the page's
own; a major third as the holes' 5 : 4 at any speed; the puffs' lines as the
rectangular pulse wave's when the nozzle is narrow and as the triangle wave's
when hole and nozzle are each half the spacing; and Seebeck's ring, whose
lower tone's line is a small share of the higher's.

The plan wrote f = holes × turns per second after Seebeck (1841): his paper
names no such formula; German Wikipedia's "Sirene (Gerät)" does, with the
E 57's 9 ports, 2800 turns a minute and 420 Hz, and the case ``ports`` takes it
from there. The task's rectangular pulse, amplitudes ``∝ |sin(πkd)|/k``, holds
for a nozzle narrower than anything; the engine's puff is the overlap of hole
and nozzle, a trapezoid, and the cases ``pulse`` and ``triangle`` hold its two
ends to the waves the sources give. Seebeck's ring is held to a Fourier sum
computed here, from the puffs drawn as the case's own trapezoids (``derived``:
Seebeck gives what he heard, not the lines).

There is no time loop: the page draws the browser port (``simulate/siren.ts``),
held to this engine by ``engine-cases.json``, and what is measured here is the
engine the port copies: :func:`tone_hz`, :func:`chord` and :func:`lines`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import siren as engine

_SIRENE_DE = Source(
    cite="Wikipedia (de), „Sirene (Gerät)“, §Mechanische Sirenen",
    url="https://de.wikipedia.org/wiki/Sirene_(Ger%C3%A4t)",
    quote="Die Tonhöhe hängt von der Drehzahl und der Zahl der Schaufeln, den sogenannten Ports der Trommel, ab. "
    "Die Tonhöhe einer Sirene in Hertz berechnet sich aus den Umdrehungen pro Sekunde, multipliziert mit der Anzahl "
    "der Ports. … Die in Deutschland verwendete Standardsirene vom Typ E 57 (Einheitssirene aus dem Jahr 1957) mit "
    "9 Ports (ursprünglich westdeutsche Standardsirene) heult mit einer Lautstärke von 101 dB(A) in 30 m Entfernung "
    "und einer Tonhöhe von (420 ±16,5) Hz bei (2800 ±110) Umdrehungen pro Minute.",
)
_SIREN_DISK = Source(
    cite="Wikipedia, “Siren disk”, the lead",
    url="https://en.wikipedia.org/wiki/Siren_disk",
    quote="When the disk is spun in front of a jet of air, the holes modulate the air-jet which produces a sound. "
    "The pitch of a siren is produced by “the frequency of the impulses of compressed air passing through the "
    "openings in a rotating disk.”",
)
_SEEBECK_DISCS = Source(
    cite="A. Seebeck, „Beobachtungen über einige Bedingungen der Entstehung von Tönen“, Annalen der Physik und "
    "Chemie 53, 417–436 (1841), p. 418 (the Gallica scan)",
    url="https://soundandscience.net/wp-content/uploads/2024/06/557_seebeck1841_text.pdf",
    quote="Bei den Versuchen wurde entweder mit einem Glasröhrchen, dessen Mündung etwas enger ist, als die Löcher, "
    "ein Luftstrom gegen die in Drehung befindliche Löcherreihe geblasen, wo dann der Ton wie auf der Sirene von "
    "Cagniard-Latour entsteht, … Die Scheiben machten gewöhnlich 6 bis 12 Umdrehungen in einer Secunde.",
)
_MAJOR_CHORD = Source(
    cite="Wikipedia, “Major chord”, §Just intonation",
    url="https://en.wikipedia.org/wiki/Major_chord",
    quote="In just intonation, a major chord is tuned to the frequency ratio 4:5:6.",
)
_SCALE_DISK = Source(
    cite="Wikipedia, “Siren disk”, §Typical numbers of holes in siren disks",
    url="https://en.wikipedia.org/wiki/Siren_disk",
    quote="For the example shown below then the hole configurations need to be 8, 10, 12 and 16 then a space "
    "followed by 24, 27, 30, 32, 36, 40, 45, 48, which will give the four-note F-major arpeggio followed by the "
    "higher C-major scale: … The last eight circles of holes give the following temperament of a major (Ionian "
    "mode) musical scale (divide each of the above number of holes by 24): 1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8, 2",
)
_PULSE_WAVE = Source(
    cite="Wikipedia, “Pulse wave”, §Fourier series, after Smith, The Scientist & Engineer's Guide to Digital "
    "Signal Processing",
    url="https://en.wikipedia.org/wiki/Pulse_wave",
    quote="The Fourier series expansion for a rectangular pulse wave with period T, amplitude A and pulse length τ "
    "is x(t) = A τ/T + (2A/π) Σₙ₌₁^∞ ((1/n) sin(π n τ/T) cos(2π n f t)) … Equivalently, if duty cycle d = τ/T is "
    "used, and ω = 2πf: x(t) = Ad + (2A/π) Σₙ₌₁^∞ ((1/n) sin(π n d) cos(n ω t))",
)
_TRIANGLE_SIREN = Source(
    cite="Wikipedia, “Siren (alarm)”, §Physics of the sound",
    url="https://en.wikipedia.org/wiki/Siren_(alarm)",
    quote="The characteristic timbre or musical quality of a mechanical siren is caused because it is a triangle "
    "wave, when graphed as pressure over time. As the openings widen, the emitted pressure increases. As they close, "
    "it decreases. So, the characteristic frequency distribution of the sound has harmonics at odd (1, 3, 5...) "
    "multiples of the fundamental.",
)
_TRIANGLE_WAVE = Source(
    cite="Wikipedia, “Triangle wave”, the lead and §Harmonics",
    url="https://en.wikipedia.org/wiki/Triangle_wave",
    quote="Like a square wave, the triangle wave contains only odd harmonics. However, the higher harmonics roll off "
    "much faster than in a square wave (proportional to the inverse square of the harmonic number as opposed to just "
    "the inverse). … summing odd harmonics of the fundamental while multiplying every odd harmonic by −1 (or, "
    "equivalently, changing its phase by π) and dividing the amplitude of the harmonics by the square of their mode "
    "number, n",
)
_SEEBECK_RINGS = Source(
    cite="A. Seebeck, „Beobachtungen über einige Bedingungen der Entstehung von Tönen“, Annalen der Physik und "
    "Chemie 53, 417–436 (1841), p. 422 (the Gallica scan)",
    url="https://soundandscience.net/wp-content/uploads/2024/06/557_seebeck1841_text.pdf",
    quote="… setzte ich auf eine Scheibe vier Löcherreihen, nämlich 1) 18 Löcher in Abständen von je 20°; 2) 36 "
    "Löcher in Abständen von je 10°; 3) 36 Löcher, deren Abstände abwechselnd 9½ und 10½ Grad betrugen, und 4) 36 "
    "Löcher abwechselnd 9° und 11° von einander entfernt. Es gab also die zweite Reihe die Octave von dem Tone der "
    "ersten; die dritte Reihe aber, so wie die vierte, gab diese beiden Töne zugleich, wobei auf der dritten der "
    "höhere, auf der vierten der tiefere mehr hervortrat.",
)
_SEEBECK_HEARD = Source(
    cite="A. Seebeck, „Ueber die Sirene“, Annalen der Physik und Chemie 60, 449–481 (1843), §20, p. 469 (Wikisource)",
    url="https://de.wikisource.org/wiki/Ueber_die_Sirene",
    quote="Von den beiden, um eine Octave unterschiedenen Tönen, welche bei diesen Versuchen gehört werden, ist: "
    "a) bei der Reihe mit 5° und 7° der tiefere sehr viel stärker als der höhere; b) bei der Reihe mit 9½ und 10½ "
    "tritt der höhere stärker hervor, als der tiefere; c) bei der Reihe mit 9° und 11° halte ich den tieferen für "
    "etwas stärker, als den höheren. Der Durchmesser der Löcher betrug in allen drei Fällen gegen 2 Grad; die "
    "Abstände sind von der Mitte des einen Lochs bis zu der des nächsten gerechnet.",
)

#: The page's disc.
_DISC = engine.Disc()
#: The E 57 (German Wikipedia): 9 ports at 2800 turns a minute, and the page's
#: ring of 36 holes, four times as many, at a quarter of the speed.
_E57_PORTS = 9
_E57_RPM = 2800.0
_RING_36 = 36
_RPM_36 = _E57_RPM * _E57_PORTS / _RING_36
#: The page's ring of 24 holes at its 11 turns a second.
_RING_24 = 24
_PAGE_TURNS = 11.0
#: The chord at twice the page's speed: any speed would do.
_CHORD_TURNS = 22.0
#: A narrow nozzle on holes a fifth of the spacing: a rectangular pulse of
#: duty 0.2; its third line.
_NARROW = engine.Disc(hole=0.2, nozzle=0.0)
_THIRD = 3
#: Hole and nozzle each half the spacing: a triangle.
_HALVES = engine.Disc(hole=0.5, nozzle=0.5)
#: Seebeck's ring: every second gap 10 % shorter, as his 9° and 11°.
_SEEBECK = engine.SEEBECK_HOLES
_SEEBECK_SHIFT = 0.1
#: The case's own Fourier sum: points over the pattern of two spacings.
_POINTS = 100_000


def _seconds(rpm: float) -> float:
    return rpm / 60


def _ports_hz() -> float:
    """The page's 36 holes at 700 turns a minute."""
    return engine.tone_hz(_RING_36, _seconds(_RPM_36))


def _page_tone_hz() -> float:
    return engine.figures(_DISC, _RING_24, _PAGE_TURNS).tone_hz


def _third() -> float:
    """The ring of 30 holes over the ring of 24, blown together."""
    played = engine.chord(_DISC, _CHORD_TURNS)
    return played.tones_hz[played.holes.index(30)] / played.tones_hz[played.holes.index(24)]


def _line(disc: engine.Disc, holes: int, order: int) -> float:
    return engine.lines(disc, holes, _PAGE_TURNS, order)[order - 1].amplitude


def _pulse_wave_line(duty: float, n: int) -> float:
    """The source's ``(2A/π)·(1/n)·sin(πnd)``, the puffs' full swing ``A = 1``."""
    return 2 / math.pi * abs(math.sin(math.pi * n * duty)) / n


def _triangle_ratio() -> float:
    """The third line over the first, hole and nozzle each half the spacing."""
    return _line(_HALVES, _RING_24, 3) / _line(_HALVES, _RING_24, 1)


def _trapezoid(d: float, hole: float, nozzle: float) -> float:
    """The open share with the nozzle ``d`` spacings from a hole's middle,
    written out again: rising over ``|a − b|/2 … (a + b)/2``, full inside."""
    full, gone = abs(hole - nozzle) / 2, (hole + nozzle) / 2
    if d >= gone:
        return 0.0
    if d <= full:
        return 1.0
    return (gone - d) / (gone - full)


def _seebeck_lines() -> tuple[float, float]:
    """The pattern's first two Fourier amplitudes by a midpoint sum over its
    two spacings: holes at 0 and ``1 − ε``, each puff the trapezoid above."""
    hole, nozzle = _DISC.hole, _DISC.nozzle
    second = 1 - _SEEBECK_SHIFT
    sums = [[0.0, 0.0], [0.0, 0.0]]
    for j in range(_POINTS):
        x = 2 * (j + 0.5) / _POINTS
        share = sum(_trapezoid(min(abs(x - c), abs(x - c - 2), abs(x - c + 2)), hole, nozzle) for c in (0.0, second))
        for m in (1, 2):
            sums[m - 1][0] += share * math.cos(math.pi * m * x)
            sums[m - 1][1] += share * math.sin(math.pi * m * x)
    # Over the period of 2: the coefficient's modulus is |Σ|·(2/N)/2, the line twice that.
    lower, higher = (2 * math.hypot(c, s) / _POINTS for c, s in sums)
    return lower, higher


def _seebeck_expected() -> float:
    lower, higher = _seebeck_lines()
    return lower / higher


def _seebeck_measured() -> float:
    share = engine.figures(_DISC, _SEEBECK, _PAGE_TURNS).lower_share
    return math.inf if share is None else share


def _setting(
    holes: int,
    turns_per_s: float,
    disc: engine.Disc = _DISC,
    nozzles: str = "one",
    shift: float | None = None,
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the ring the nozzle blows (or the
    chord's four), the speed, the hole and the nozzle, Seebeck's gaps."""
    out: dict[str, float | str] = {
        "holes": float(holes),
        "turns_per_s": turns_per_s,
        "hole": disc.hole,
        "nozzle": disc.nozzle,
        "nozzles": nozzles,
    }
    if shift is not None:
        out["shift"] = shift
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="ports",
        unit="Hz",
        # The E 57's 9 ports at 2800 turns a minute: 420 Hz, as the source gives it.
        expected=lambda: _E57_PORTS * _seconds(_E57_RPM),
        measured=_ports_hz,
        # Products of a few exact numbers and a division by 60: rounding only.
        tolerance=1e-12,
        sources=(_SIRENE_DE,),
        setting=_setting(_RING_36, _seconds(_RPM_36)),
    ),
    Case(
        key="tone",
        unit="Hz",
        expected=lambda: _RING_24 * _PAGE_TURNS,
        measured=_page_tone_hz,
        # As above.
        tolerance=1e-12,
        sources=(_SIREN_DISK, _SEEBECK_DISCS),
        setting=_setting(_RING_24, _PAGE_TURNS),
    ),
    Case(
        key="chord",
        unit="",
        # 4 : 5 : 6, the major third 5 : 4.
        expected=lambda: 5 / 4,
        measured=_third,
        # As above.
        tolerance=1e-12,
        sources=(_MAJOR_CHORD, _SCALE_DISK),
        setting=_setting(_RING_24, _CHORD_TURNS, nozzles="chord"),
    ),
    Case(
        key="pulse",
        unit="",
        expected=lambda: _pulse_wave_line(_NARROW.hole, _THIRD),
        measured=lambda: _line(_NARROW, _RING_24, _THIRD),
        # A sine over its argument: rounding only.
        tolerance=1e-12,
        sources=(_PULSE_WAVE,),
        setting=_setting(_RING_24, _PAGE_TURNS, _NARROW),
    ),
    Case(
        key="triangle",
        unit="",
        # Odd lines falling as the inverse square of their number: 1/3².
        expected=lambda: 1 / 9,
        measured=_triangle_ratio,
        # As above.
        tolerance=1e-12,
        sources=(_TRIANGLE_SIREN, _TRIANGLE_WAVE),
        setting=_setting(_RING_24, _PAGE_TURNS, _HALVES),
    ),
    Case(
        key="seebeck",
        unit="",
        expected=_seebeck_expected,
        measured=_seebeck_measured,
        # The midpoint sum over 100,000 points of a function with kinks: its
        # error some 1e-10, far below the tolerance; a wrong line would miss
        # by a tenth.
        tolerance=1e-7,
        sources=(_SEEBECK_RINGS, _SEEBECK_HEARD),
        derived=True,
        setting=_setting(_SEEBECK, _PAGE_TURNS, shift=_SEEBECK_SHIFT),
    ),
)
