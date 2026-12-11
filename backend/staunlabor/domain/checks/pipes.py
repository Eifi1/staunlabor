"""The organ pipes, checked: the page's wooden pipe's tone, open, against half a
wave in the length the sound feels, the end corrections at the top (Levine and
Schwinger) and at the mouth (Ingerslev and Frobenius, as Fletcher gives it)
and the speed of sound from the tables; the same pipe capped against a quarter
wave; the capped pipe overblown, a twelfth up; the jet's speed from the
bellows' pressure by Bernoulli; and the jump to the octave and the lowest
tone's window of pressures, both from Fletcher's quarter to three quarters of
a wavelength on the jet.

The task's references were written from memory. Its "the mouth's larger" end
correction is Fletcher's ``M = 0.6·d²/√(w·h)`` (ISO Journal 1998, the formula
transcribed from the scanned page's image); the overblowing is his window, the
only relation a source read here gives, applied to every resonance, and the
choice of the lowest resonance in its window is the engine's (``jump`` and
``range`` are ``derived``).

There is no time loop: the page draws the browser port (``simulate/pipes.ts``),
held to this engine by ``engine-cases.json``, and what is measured here is the
engine the port copies: :func:`mode_hz`, :func:`jet_m_s` and :func:`speaking`.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import organ_pipes as engine

_URL_RESONANCE = "https://en.wikipedia.org/wiki/Acoustic_resonance"
_URL_FLETCHER = "https://openresearch-repository.anu.edu.au/bitstreams/3628f0c8-6b67-44d8-af6c-55804fd672a8/download"
_FLETCHER = "N. Fletcher, “Organ pipes — a physicist's view”, ISO Journal No. 3, November 1998 (ANU Open Research)"

_OPEN = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Open at both ends",
    url=_URL_RESONANCE,
    quote="Open cylindrical tubes resonate at the approximate frequencies: f = nv/2L where n is a positive integer "
    "(1, 2, 3...) representing the resonance node, L is the length of the tube and v is the speed of sound in air "
    "(which is approximately 343 metres per second [770 mph] at 20 °C [68 °F]).",
)
_CLOSED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at one end",
    url=_URL_RESONANCE,
    quote='A closed tube will have approximate resonances of: f = nv/4L where "n" here is an odd number (1, 3, '
    "5...). This type of tube produces only odd harmonics and has its fundamental frequency an octave lower than that "
    "of an open cylinder (that is, half the frequency).",
)
_TWELFTH = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at one end",
    url=_URL_RESONANCE,
    quote='When used in an organ a tube which is closed at one end is called a "stopped pipe". … By overblowing a '
    "cylindrical closed tube, a note can be obtained that is approximately a twelfth above the fundamental note of "
    "the tube, or a fifth above the octave of the fundamental note.",
)
_OCTAVE = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Open at both ends",
    url=_URL_RESONANCE,
    quote="By overblowing an open tube, a note can be obtained that is an octave above the fundamental frequency or "
    "note of the tube.",
)
_ORGAN_PIPE = Source(
    cite="Wikipedia, “Organ pipe”, §Construction, Shapes",
    url="https://en.wikipedia.org/wiki/Organ_pipe",
    quote="A closed flue pipe with a uniform cross-section sounds an octave lower than a similar open pipe of the same "
    "length. Also, such an open pipe produces a tone in which both the even-numbered and the odd-numbered partials "
    "are present, while a stopped pipe, such as a gedackt, produces a tone with odd-numbered partials.",
)
_END = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="A finite diameter pipe acts acoustically as though it were somewhat longer than its physical length. … "
    "The end correction for ideal cylindrical tubes was calculated to be 0.6133⋅r by Levine and Schwinger.",
)
_MOUTH = Source(
    cite=f"{_FLETCHER}, p. 35 (the formula transcribed from the scanned page)",
    url=_URL_FLETCHER,
    quote="This mouth-correction M depends upon the width w and cut-up h of the mouth, in relation to the pipe "
    "diameter d. An approximate expression, derived by Ingerslev and Frobenius [2] for the usual case in which the "
    "cut-up is about one quarter of the mouth width, is M = 0.6d²/√(wh) For a typical diapason pipe, this mouth "
    "correction is nearly 1.5 times the pipe diameter, … If l is the physical length and d the diameter of the pipe, "
    "then L = l + M + 0.3d for an open pipe, and L = l + M for a stopped pipe, as illustrated in Figure 1.",
)
_SOUND_20 = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in ideal gases and air, Tables",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="T20 is 293.15 K (= 20 °C = 68 °F), giving a value of 343.2 m/s (= 1126.0 ft/s = 1236 km/h = 767.8 mph "
    "= 667.2 kn);",
)
_BERNOULLI = Source(
    cite="Wikipedia, “Bernoulli's principle”, §Incompressible flow equation",
    url="https://en.wikipedia.org/wiki/Bernoulli%27s_principle",
    quote="In most flows of liquids, and of gases at low Mach number, the density of a fluid parcel can be considered "
    "to be constant, regardless of pressure variations in the flow. … A common form of Bernoulli's equation is: "
    "v²/2 + gz + p/ρ = constant",
)
_DENSITY = Source(
    cite="Wikipedia, “Density of air”, §Dry air",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="At 20 °C and 101.325 kPa, dry air has a density of 1.2041 kg/m³.",
)
_JET = Source(
    cite=f"{_FLETCHER}, p. 39 (the formula transcribed from the scanned page)",
    url=_URL_FLETCHER,
    quote="These disturbances travel along the jet at just about half the speed of the air in jet itself (given in "
    "metres per second by 13√p if p is in centimetres water gauge) and, if the cut-up is correct, will reach the lip "
    "at just the right part of the cycle to reinforce the acoustic flow in the pipe and maintain its sound.",
)
_WINDOW = Source(
    cite=f"{_FLETCHER}, p. 41",
    url=_URL_FLETCHER,
    quote="In the correct relation there is somewhere between about one quarter and three quarters of a wavelength of "
    "the disturbance on the jet between the flue and the lip. This corresponds to a pressure range of nearly 10 to 1, "
    "but outside this range the pipe will not sound in this mode.",
)

#: The page's wooden pipe, open and capped, at 20 °C.
_OPEN_PIPE = engine.Pipe()
_STOPPED_PIPE = replace(_OPEN_PIPE, stopped=True)
#: The speed of sound at 20 °C and dry air's density there, from the tables,
#: and the end corrections' numbers, written out again from their sources.
_SOUND_20_M_S = 343.2
_DENSITY_20_KG_M3 = 1.2041
_END_RADII = 0.6133
_MOUTH_FACTOR = 0.6
#: The mouth a quarter of the circumference wide, cut up a quarter of its width.
_QUARTER = 0.25
#: Fletcher's quarter to three quarters of a wavelength, the disturbance at
#: half the jet's speed.
_FEWEST, _MOST, _HALF = 0.25, 0.75, 0.5
#: The page's start, 80 Pa, where the capped pipe sounds its lowest tone; and
#: 200 Pa, past its window's top (112 Pa), where it sounds its next.
_START_PA = engine.START_PA
_HARDER_PA = 200.0
#: Ten centimetres of water, the wind Fletcher's typical diapason is built for.
_TEN_CM_PA = 10 * engine.WATER_CM_PA
#: The bisections' pressures: from nearly nothing to the engine's most; enough
#: halvings to reach the last bits.
_LEAST_PA = 1.0
_HALVINGS = 80


def _mouth_hand_m(pipe: engine.Pipe) -> float:
    """``M = 0.6·d²/√(w·h)``, the mouth a quarter of the circumference wide and
    cut up a quarter of that."""
    w = _QUARTER * math.pi * pipe.diameter_m
    h = _QUARTER * w
    return _MOUTH_FACTOR * pipe.diameter_m**2 / math.sqrt(w * h)


def _open_hand_hz(pipe: engine.Pipe) -> float:
    """The open pipe's lowest tone, ``v/(2L′)``, ``L′ = l + M + 0.6133·r``."""
    return _SOUND_20_M_S / (2 * (pipe.length_m + _mouth_hand_m(pipe) + _END_RADII * pipe.diameter_m / 2))


def _stopped_hand_hz(pipe: engine.Pipe) -> float:
    """The stopped pipe's lowest tone, ``v/(4L′)``, ``L′ = l + M``."""
    return _SOUND_20_M_S / (4 * (pipe.length_m + _mouth_hand_m(pipe)))


def _jet_hand_m_s(pressure_pa: float) -> float:
    """Bernoulli from rest in the bellows to the jet: ``U = √(2p/ρ)``."""
    return math.sqrt(2 * pressure_pa / _DENSITY_20_KG_M3)


def _jump_hand_pa() -> float:
    """The open pipe leaves its lowest tone when a quarter wavelength of the
    disturbance, travelling at half the jet's speed, spans the cut-up:
    ``h = (U/2)/(4f₁)``, so ``U = 8h·f₁`` and ``p = ρU²/2``."""
    h = _QUARTER * _QUARTER * math.pi * _OPEN_PIPE.diameter_m
    jet = h * _open_hand_hz(_OPEN_PIPE) / (_HALF * _FEWEST)
    return _DENSITY_20_KG_M3 * jet**2 / 2


def _edge_pa(pipe: engine.Pipe, low_pa: float, high_pa: float) -> float:
    """Where the sounding resonance changes between ``low_pa`` and ``high_pa``,
    by bisection on the engine's :func:`speaking`."""
    below = engine.speaking(pipe, low_pa)
    for _ in range(_HALVINGS):
        middle = (low_pa + high_pa) / 2
        if engine.speaking(pipe, middle) == below:
            low_pa = middle
        else:
            high_pa = middle
    return (low_pa + high_pa) / 2


def _jump_measured_pa() -> float:
    return _edge_pa(_OPEN_PIPE, _START_PA, engine.MOST_PA)


def _range_measured() -> float:
    """The lowest tone's window, top over bottom: where it starts out of
    silence and where it jumps."""
    return _jump_measured_pa() / _edge_pa(_OPEN_PIPE, _LEAST_PA, _START_PA)


def _twelfth_measured() -> float:
    played = [engine.figures(_STOPPED_PIPE, p).tone_hz for p in (_START_PA, _HARDER_PA)]
    if played[0] is None or played[1] is None:
        return math.inf
    return played[1] / played[0]


def _setting(pressure_pa: float, stopped: bool = False) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wooden pipe, open or capped, and
    the bellows' pressure."""
    return {
        "length_m": _OPEN_PIPE.length_m,
        "diameter_m": _OPEN_PIPE.diameter_m,
        "cut_up": _OPEN_PIPE.cut_up,
        "air_c": _OPEN_PIPE.air_c,
        "stopped": "stopped" if stopped else "open",
        "pressure_pa": pressure_pa,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="tone",
        unit="Hz",
        expected=lambda: _open_hand_hz(_OPEN_PIPE),
        measured=lambda: engine.mode_hz(_OPEN_PIPE, 1),
        # The engine's 343.21 m/s against the table's 343.2: 4.3e-5 apart.
        tolerance=1e-4,
        sources=(_OPEN, _END, _MOUTH, _SOUND_20),
        setting=_setting(_START_PA),
    ),
    Case(
        key="stopped",
        unit="Hz",
        expected=lambda: _stopped_hand_hz(_OPEN_PIPE),
        measured=lambda: engine.mode_hz(_STOPPED_PIPE, 1),
        # As above.
        tolerance=1e-4,
        sources=(_CLOSED, _ORGAN_PIPE, _MOUTH, _SOUND_20),
        setting=_setting(_START_PA, stopped=True),
    ),
    Case(
        key="twelfth",
        unit="",
        # Odd harmonics only: the next resonance is the third, a twelfth up.
        expected=lambda: 3.0,
        measured=_twelfth_measured,
        # A ratio of two closed forms: rounding only.
        tolerance=1e-12,
        sources=(_TWELFTH, _ORGAN_PIPE),
        setting=_setting(_HARDER_PA, stopped=True),
    ),
    Case(
        key="jet",
        unit="m/s",
        expected=lambda: _jet_hand_m_s(_TEN_CM_PA),
        measured=lambda: engine.jet_m_s(_TEN_CM_PA, _OPEN_PIPE.air_c),
        # The engine's density, 1.204118 kg/m³, against the table's 1.2041:
        # 7.6e-6 apart in the speed.
        tolerance=2e-5,
        sources=(_BERNOULLI, _DENSITY, _JET),
        setting=_setting(_TEN_CM_PA),
    ),
    Case(
        key="jump",
        unit="Pa",
        expected=_jump_hand_pa,
        measured=_jump_measured_pa,
        # The tables' speed of sound and density against the engine's: 1.0e-4
        # apart (the tone enters squared); the bisection's 80 halvings, far less.
        tolerance=2e-4,
        sources=(_JET, _WINDOW, _OCTAVE),
        derived=True,
        setting=_setting(430.0),
    ),
    Case(
        key="range",
        unit="",
        # A quarter to three quarters of a wavelength is 1 to 3 in the jet's
        # speed, 1 to 9 in the pressure that drives it.
        expected=lambda: (_MOST / _FEWEST) ** 2,
        measured=_range_measured,
        # Two bisections of 80 halvings each: rounding only.
        tolerance=1e-9,
        sources=(_WINDOW, _BERNOULLI),
        derived=True,
        setting=_setting(48.0),
    ),
)
