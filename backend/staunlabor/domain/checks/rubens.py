"""Rubens' flame tube, checked: the page's pipe's lowest tone in propane and in
air against the tones of a pipe closed at both ends, with the speeds of sound
from the tables; the spacing of the tall flames against half a wavelength; the
tall flames at the third tone against the nodes a measured tube showed; the
speed of sound in methane read off the flames against the table; and a
flame's height where the sound swings twice the gas pressure against the
average of the root, summed by hand.

The page draws the browser port (``simulate/rubens.ts``), held to this engine
by ``engine-cases.json``. What is measured here is the engine the port copies.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rubens as engine

_URL_RESONANCE = "https://en.wikipedia.org/wiki/Acoustic_resonance"
_URL_RUBENS = "https://en.wikipedia.org/wiki/Rubens_tube"
_URL_JASA = "https://physics.byu.edu/docs/publication/645"
_URL_THESIS = "https://physics.byu.edu/docs/thesis/27"
_URL_NIST = (
    "https://webbook.nist.gov/cgi/fluid.cgi?Action=Data&Wide=on&ID={id}&Type=IsoBar&Digits=5&P=1.01325"
    "&THigh=25&TLow=15&TInc=5&RefState=DEF&TUnit=C&PUnit=bar&DUnit=kg%2Fm3&HUnit=kJ%2Fkg&WUnit=m%2Fs"
    "&VisUnit=uPa*s&STUnit=N%2Fm"
)

_CLOSED = Source(
    cite="Wikipedia, “Acoustic resonance”, §Resonance of a tube of air, Cylinders, Closed at both ends",
    url=_URL_RESONANCE,
    quote="In the first harmonic, the closed tube contains exactly half of a standing wave (node-antinode-node). "
    "Considering the pressure wave in this setup, the two closed ends are the antinodes for the change in pressure "
    "Δp; … Applying the boundary condition ∂(Δp)/∂x = 0 at x = L gives the wavelengths of the standing waves: "
    "λ = 2L/n; n = 1, 2, 3, ... And the resonant frequencies are f = v/λ = nv/(2L).",
)
_PIPE = Source(
    cite="Wikipedia, “Standing wave”, §Standing wave in a pipe (after Halliday, Resnick, Walker 2005)",
    url="https://en.wikipedia.org/wiki/Standing_wave",
    quote="We can also consider a pipe that is closed at both ends. In this case, both ends will be pressure "
    "anti-nodes or equivalently both ends will be displacement nodes. … Between the ends there is one pressure node. "
    "In the case of two closed ends, the wavelength is again restricted to λ = 2L/n, n = 1, 2, 3, …, and the "
    "frequency is again restricted to f = nv/(2L). A Rubens tube provides a way to visualize the pressure variations "
    "of the standing waves in a tube with two closed ends.",
)
_AIR = Source(
    cite="Wikipedia, “Speed of sound”, introduction",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="At 20 °C (68 °F), the speed of sound in air is about 343 m/s (1,125 ft/s; 1,235 km/h; 767 mph; 667 kn)",
)
_PROPANE = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”: propane at 1.01325 bar",
    url=_URL_NIST.format(id="C74986"),
    quote="Temperature (C) 20.000 | Pressure (bar) 1.0132 | Density (kg/m3) 1.8650 | … | Sound Spd. (m/s) 246.59 "
    "| … | Phase vapor",
)
_METHANE = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”: methane at 1.01325 bar",
    url=_URL_NIST.format(id="C74828"),
    quote="Temperature (C) 20.000 | Pressure (bar) 1.0132 | Density (kg/m3) 0.66816 | … | Sound Spd. (m/s) 445.01 "
    "| … | Phase vapor",
)
_SPACING = Source(
    cite="M. Gardner, “An investigation of Rubens flame tube resonances”, capstone report, Brigham Young University "
    "2007 (advisor K. L. Gee), §I.B and §II.B",
    url=_URL_THESIS,
    quote="c = λf, (1) where c is sound speed, λ is wavelength and f is frequency. … Knowing that flame peaks occur "
    "at every node in the pressure during normal operation, the distance between two peaks is one-half a wavelength.",
)
_STANDING = Source(
    cite="Wikipedia, “Standing wave”, §Standing wave on an infinite length string",
    url="https://en.wikipedia.org/wiki/Standing_wave",
    quote="The distance between two consecutive nodes or anti-nodes is half the wavelength, λ/2.",
)
_NODES = Source(
    cite="M. D. Gardner, K. L. Gee and G. Dix, “An investigation of Rubens flame tube resonances”, J. Acoust. Soc. "
    "Am. 125 (2009) 1285, §I.C",
    url=_URL_JASA,
    quote="Ficken and Stephenson, who drove their flame tube with a directly coupled loudspeaker and showed that "
    "flame maxima occur at pressure nodes in the tube and flame minima at pressure antinodes. They explained this "
    "result using Bernoulli’s equation, which indicates that the time-averaged mass flow rate of the gas is greatest "
    "at the pressure nodes.",
)
_THIRD = Source(
    cite="M. D. Gardner, K. L. Gee and G. Dix, “An investigation of Rubens flame tube resonances”, J. Acoust. Soc. "
    "Am. 125 (2009) 1285, §II.B",
    url=_URL_JASA,
    quote="Figure 6 shows the large-holed flame tube operating, the mode with four pressure antinodes and three "
    "pressure nodes being clearly shown.",
)
_FLOW = Source(
    cite="Wikipedia, “Rubens tube”, §Explanation (after Ficken and Stephenson, The Physics Teacher 17, 1979)",
    url=_URL_RUBENS,
    quote="The flame height is proportional to the gas flow as shown in the figure. Based on Bernoulli's principle, "
    "the gas flow is proportional to the square root of the pressure difference between the inside and outside of "
    "the tube. … The time average of the flow is reduced at the points with oscillating pressure and thus flames "
    "are lower.",
)

#: The speeds of sound the tables give at 20 °C, m/s.
_PROPANE_M_S = 246.59
_METHANE_M_S = 445.01
_AIR_M_S = 343.0

#: The page's pipe: a metre and a half of propane, the loudspeaker sending 25 Pa.
_TUBE = engine.Tube()
#: The methane pipe of the speed case: the loudspeaker turned down to 12 Pa,
#: so that the tall flames still stand at the nodes in the faster gas.
_METHANE_TUBE = replace(_TUBE, gas="methane", drive_pa=12.0)
#: The sound at the cap the flow case asks for, as a share of the gas pressure.
_TWICE = 2.0
#: The midpoint sum's points over one swing.
_POINTS = 100_000


def _tone_hand_hz(speed_m_s: float, length_m: float, n: int) -> float:
    """f = nv/(2L), as the source prints it."""
    return n * speed_m_s / (2 * length_m)


def _sixth_hz() -> float:
    return _tone_hand_hz(_PROPANE_M_S, _TUBE.length_m, 6)


def _methane_sixth_hz() -> float:
    return _tone_hand_hz(_METHANE_M_S, _METHANE_TUBE.length_m, 6)


def _twice_tube() -> engine.Tube:
    """The page's pipe with the loudspeaker set so that, at the sixth tone,
    the sound at the cap swings twice the gas pressure."""
    unit = engine.amplitude_pa(replace(_TUBE, drive_pa=1.0), _sixth_hz(), _TUBE.length_m)
    return replace(_TUBE, drive_pa=_TWICE * _TUBE.gas_pa / unit)


def _average_hand(ratio: float) -> float:
    """The source's flow, √ of the pressure difference, over one swing of the
    sound, ``⟨√max(0, 1 + r·sin θ)⟩``, by the midpoint rule: no gas comes out
    while the pressure inside is below the room's."""
    total = 0.0
    for i in range(_POINTS):
        total += math.sqrt(max(0.0, 1 + ratio * math.sin(2 * math.pi * (i + 0.5) / _POINTS)))
    return total / _POINTS


def _setting(tube: engine.Tube, tone_hz: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the gas, the loudspeaker's wave and its tone."""
    return {"gas": tube.gas, "drive_pa": tube.drive_pa, "tone_hz": tone_hz}


CASES: tuple[Case, ...] = (
    Case(
        key="fundamental",
        unit="Hz",
        expected=lambda: _tone_hand_hz(_PROPANE_M_S, _TUBE.length_m, 1),
        measured=lambda: engine.resonance_hz(_TUBE, 1),
        # The losses move the peak below the tone: 7.5·10⁻⁴ at 82 Hz with γ = 40/s.
        tolerance=1e-3,
        sources=(_CLOSED, _PIPE, _PROPANE),
        setting=_setting(_TUBE, _tone_hand_hz(_PROPANE_M_S, _TUBE.length_m, 1)),
    ),
    Case(
        key="air",
        unit="Hz",
        expected=lambda: _tone_hand_hz(_AIR_M_S, _TUBE.length_m, 1),
        measured=lambda: engine.resonance_hz(replace(_TUBE, gas="air"), 1),
        # The same shift, smaller at the higher tone: 3.9·10⁻⁴.
        tolerance=1e-3,
        sources=(_CLOSED, _AIR),
        setting=_setting(replace(_TUBE, gas="air"), _tone_hand_hz(_AIR_M_S, _TUBE.length_m, 1)),
    ),
    Case(
        key="spacing",
        unit="cm",
        expected=lambda: _PROPANE_M_S / (2 * _sixth_hz()) * 100,
        measured=lambda: engine.flame_spacing_m(_TUBE, _sixth_hz()) * 100,
        # The losses stretch the wave and fade it along the pipe, which moves
        # the nodes a little: 6·10⁻⁵.
        tolerance=5e-4,
        sources=(_SPACING, _STANDING),
        derived=True,
        setting=_setting(_TUBE, _sixth_hz()),
    ),
    Case(
        key="tall",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.tall_flames(_TUBE, _tone_hand_hz(_PROPANE_M_S, _TUBE.length_m, 3))),
        # A count: it is three or it is wrong.
        tolerance=0.0,
        sources=(_THIRD, _NODES, _PIPE),
        derived=True,
        setting=_setting(_TUBE, _tone_hand_hz(_PROPANE_M_S, _TUBE.length_m, 3)),
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: _METHANE_M_S,
        measured=lambda: 2 * engine.flame_spacing_m(_METHANE_TUBE, _methane_sixth_hz()) * _methane_sixth_hz(),
        # As the spacing's, smaller at the faster gas's higher tone: 1.9·10⁻⁵.
        tolerance=5e-4,
        sources=(_METHANE, _SPACING),
        derived=True,
        setting=_setting(_METHANE_TUBE, _methane_sixth_hz()),
    ),
    Case(
        key="flow",
        unit="",
        expected=lambda: _average_hand(_TWICE),
        measured=lambda: engine.flame(_twice_tube(), _sixth_hz(), _TUBE.length_m),
        # The engine's closed form against a midpoint sum of 100,000 points,
        # whose own error at the root's ends is some 10⁻⁸.
        tolerance=1e-7,
        sources=(_FLOW, _NODES),
        derived=True,
        setting=_setting(_twice_tube(), _sixth_hz()),
    ),
)
