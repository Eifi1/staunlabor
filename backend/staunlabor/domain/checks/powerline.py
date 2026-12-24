"""Why the power goes so high, checked: American Electric Power's own heat loss on
a 765 kV line, reckoned here from its conductor's data sheet; Joule's law for
half the current; the most a line can carry, against the maximum power transfer
theorem, for the share and for the socket's voltage (derived); the line from
Lauffen to Frankfurt of 1891 (derived); and the bird's feet (derived).

The task's references were written from memory. Its "a few per cent at 380 kV" is
right for a line at work, not for a small town alone, which loses 0.04 % on the
page's wire. Its Lauffen efficiency, usually given as 75 %, is that of the whole
installation: Emil Huber's readings of 1891 give 72 %, volts times amperes without the lag
between the two, with which he put it about 5 per cent higher. So no more than
22.5 kW were missing, and the wires alone take only a small part of them. American Electric Power's report also has the
corona's loss (6.4 MW beside the 4.4 MW of heat); the page tells it, no model of
it is here.

There is no time loop: the page draws the browser port (``simulate/powerline.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import high_voltage as engine

_ALFANAR = "https://www.alfanar.com/catalogs/cables_wires/Overhead_Conductors.pdf"

_AEP = Source(
    cite="American Electric Power, “Transmission Facts”, Q12 (as archived in 2011)",
    url="https://web.archive.org/web/20110604181007/https://www.aep.com/about/transmission/docs/transmission-facts.pdf",
    quote="The following statistics characterize EHV transmission lines operating at different voltages, in normal "
    "weather, carrying 1000 MW of power: LINE LOSSES - MW/100 MILES … Resistive … Corona … Total … Original "
    "4-conductor (“Rail”) bundle 4.4 6.4 10.8 (1.1%)",
)
_RAIL = Source(
    cite="Alfanar, “Overhead Conductors”, table ACSR, ASTM B232 (calculated DC resistance at 20 ºC, Ω / km: 0.05988)",
    url=_ALFANAR,
    quote="Rail 954.0 483.39 45 x 3.70 7 x 2.47 29.61 1598.1 0.05988 116.07",
)
_WIRE = Source(
    cite="Alfanar, “Overhead Conductors”, table ACSR, DIN 48204 (resistance 0.11880 Ω / km, ampacity 645 A)",
    url=_ALFANAR,
    quote="240 / 40 243.05 39.49 26 x 3.45 7 x 2.68 21.8 985 0.11880 645 86.46",
)
_JOULE = Source(
    cite="Wikipedia, “Electric power transmission”, §Bulk transmission",
    url="https://en.wikipedia.org/wiki/Electric_power_transmission",
    quote="Joule's first law states that energy losses are proportional to the square of the current. Thus, reducing "
    "the current by a factor of two lowers the energy lost to conductor resistance by a factor of four for any given "
    "size of conductor.",
)
_JACOBI = Source(
    cite="Wikipedia, “Maximum power transfer theorem”",
    url="https://en.wikipedia.org/wiki/Maximum_power_transfer_theorem",
    quote="to obtain maximum external power from a power source with internal resistance, the resistance of the load "
    "must equal the resistance of the source as viewed from its output terminals.",
)
_LAUFFEN = Source(
    cite="The Electrical Engineer (New York), 3 February 1892, p. 111, after E. Huber in the Schweizerische Bauzeitung",
    url="https://reference.insulators.info/publications/view/?id=4760",
    quote="According to Mr. Huber, the average potential used in the experiment was 16,000 volts … Leaving out of "
    "consideration the lag between the current strengths and the potentials, the mean electric power delivered to the "
    "line was 80,500 watts. At the same time, the Frankfort end of the line delivered current for "
    "1060 incandescent lamps of 16 c. p., which absorbed 58,000 watts. According to this estimate, therefore, the "
    "installation showed an efficiency of 72 per cent. Mr. Huber, however, points out that in reality the efficiency "
    "was actually higher, due to this lag, and he estimates it to be about 5 per cent.",
)
_LENGTH = Source(
    cite="Wikipedia, “Electric power transmission”, §History",
    url="https://en.wikipedia.org/wiki/Electric_power_transmission",
    quote="A 15 kV transmission line, approximately 175 km long, connected Lauffen on the Neckar and Frankfurt.",
)
_COPPER = Source(
    cite="Wikipedia, “Drehstromübertragung Lauffen–Frankfurt”",
    url="https://de.wikipedia.org/wiki/Drehstrom%C3%BCbertragung_Lauffen%E2%80%93Frankfurt",
    quote="Die dreiphasige Freileitung erforderte etwa 3000 Masten, 9000 Öl-Isolatoren und 60 Tonnen Kupferdraht mit "
    "4 mm Durchmesser.",
)
_BIRD = Source(
    cite="University of Illinois, Physics Van, “Birds on High Voltage Lines”, follow-up 5",
    url="https://van.physics.illinois.edu/ask/listing/1341",
    quote="It's not the bird that has negligible resistance, it's the wire. The current keeps going through the wire. "
    "Almost none of it detours through the bird.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_MILES_100_KM = 160.9344
_RAIL_OHM_KM = 0.05988 / 4
#: Copper's resistivity as elsewhere on this site, 1.68·10⁻⁸ Ω·m, in a wire 4 mm thick; the line's
#: 175 km (German Wikipedia has 176, which would make the heat 0.02 kW more).
_COPPER_OHM_KM = 1.68e-8 * 1000 / (math.pi * 0.002**2)
_LAUFFEN_KM = 175.0
_R = 0.1188 * 50.0
_AT_LIMIT = 2 * math.sqrt(10e6 * _R)

_HEAVY = engine.Line(voltage_v=765e3, power_w=1e9, length_km=_MILES_100_KM, ohm_per_km=_RAIL_OHM_KM)
_OLD = engine.Line(voltage_v=16e3, power_w=58e3, length_km=_LAUFFEN_KM, ohm_per_km=_COPPER_OHM_KM)


def _setting(line: engine.Line) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "voltage_v": line.voltage_v,
        "power_w": line.power_w,
        "length_km": line.length_km,
        "ohm_per_km": line.ohm_per_km,
    }


def _known(value: float | None) -> float:
    """A figure of a line that carries its town's power."""
    if value is None:
        raise ValueError("this line does not carry the power")
    return value


def _lost_w(voltage_v: float) -> float:
    return _known(engine.figures(engine.Line(voltage_v=voltage_v)).lost_w)


def _lauffen_heat_w() -> float:
    """The three wires' heat by going round the circuit until it closes: the current
    asks for a drop, the drop for more current."""
    ohm = _COPPER_OHM_KM * _LAUFFEN_KM
    current = 0.0
    for _ in range(60):
        current = 58e3 / 3 / (16e3 / math.sqrt(3) - current * ohm)
    return 3 * current**2 * ohm


CASES: tuple[Case, ...] = (
    Case(
        key="rail",
        unit="MW",
        expected=lambda: 4.4,
        # (0.05988/4) Ω/km · 160.9 km = 2.41 Ω; 2.41 Ω · (1000 MW/765 kV)² = 4.1 MW.
        measured=lambda: _known(engine.figures(_HEAVY).lost_w) / 1e6,
        # The page has the wire cold and direct current's resistance; a real one is warmer, so it loses more.
        tolerance=0.08,
        sources=(_AEP, _RAIL),
        setting=_setting(_HEAVY),
    ),
    Case(
        key="square",
        unit="",
        # Twice the voltage, half the current, a quarter of the heat.
        expected=lambda: 4.0,
        measured=lambda: _lost_w(110e3) / _lost_w(220e3),
        # The voltage lost on the way makes the current a little more than half.
        tolerance=0.01,
        sources=(_JOULE,),
        setting=_setting(engine.Line(voltage_v=220e3)),
    ),
    Case(
        key="half",
        unit="%",
        # Load and line of the same resistance: each has half of the power.
        expected=lambda: 50.0,
        measured=lambda: 100 * _known(engine.figures(engine.Line(voltage_v=_AT_LIMIT * (1 + 1e-9))).lost_share),
        # A hair above the limit, where the root rises steeply.
        tolerance=2e-4,
        sources=(_JACOBI,),
        setting=_setting(engine.Line(voltage_v=_AT_LIMIT * (1 + 1e-9))),
    ),
    Case(
        key="socket",
        unit="kW",
        # The town as a resistance R beside the wire's R: half the voltage, (400 V/2)²/5.94 Ω = 6.73 kW.
        expected=lambda: (400.0 / 2) ** 2 / _R / 1000,
        measured=lambda: engine.figures(engine.Line(voltage_v=400.0)).limit_w / 1000,
        tolerance=1e-9,
        sources=(_WIRE, _JACOBI),
        derived=True,
        setting=_setting(engine.Line(voltage_v=400.0)),
    ),
    Case(
        key="lauffen",
        unit="kW",
        expected=lambda: _lauffen_heat_w() / 1000,
        measured=lambda: _known(engine.figures(_OLD).lost_w) / 1000,
        tolerance=1e-9,
        sources=(_LAUFFEN, _LENGTH, _COPPER),
        derived=True,
        setting=_setting(_OLD),
    ),
    Case(
        key="bird",
        unit="mV",
        # 10 MW at 110 kV: 52.5 A by hand · 0.1188 Ω/km · 5 cm = 0.312 mV.
        expected=lambda: 10e6 / (math.sqrt(3) * 110e3) * 0.1188 * 0.05,
        measured=lambda: _known(engine.figures(engine.Line(voltage_v=110e3)).bird_mv),
        # By hand the full 110 kV arrive; on the page half a per cent less, so the current is higher.
        tolerance=0.01,
        sources=(_BIRD, _WIRE),
        derived=True,
        setting=_setting(engine.Line(voltage_v=110e3)),
    ),
)
