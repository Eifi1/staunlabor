"""The switch that counts, checked: the current through a path of 1000 Ω, against BEAMA's "of the order of 230 mA"; the longest time the
device may take at five times its rated current and the current up to which it must stay on, against the standard's values; when 50 mA
reach the curve below which fibrillation is unlikely, against the IEC report's own words; that a path from wire to wire leaves the
ring nothing; and what is left of the two currents, added up instant by instant (derived).

Read on 2026-12-25. EN 61008-1 is sold and was not read: its times are quoted from German Wikipedia and BEAMA's handbook. IEC 479-1 of
1984 was read in India's edition, IS 8437-1:1993, which the Internet Archive has in full. The later editions of IEC 60479-1 are sold; BEAMA's
figure 6 draws their curve c1 where the old one is.

There is no time loop: the page draws the browser port (``simulate/rcd.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import residual_current as engine

_BEAMA = (
    "https://www.beama.org.uk/static/fbf52c82-78e8-4b89-8e7cf271aa9dd8bb/"
    "BEAMA-GUIDE-TO-THE-SELECTION-AND-APPLICATION-OF-RESIDUAL-CURRENT-DEVICES-4RCDs5.pdf"
)
_HANDBOOK = "BEAMA, The RCD Handbook (March 2025)"
_DE = "https://de.wikipedia.org/wiki/Fehlerstrom-Schutzschalter"
_EN = "https://en.wikipedia.org/wiki/Residual-current_device"

_BODY = Source(
    cite=f"{_HANDBOOK}, §2.1 and §2.3",
    url=_BEAMA,
    quote="when somebody comes into direct contact with mains voltage and earth, the current flowing through the body, is of the order "
    "of 230 mA … the internal impedance is reasonably constant at approximately 1000 ohms.",
)
_FAST = Source(
    cite=f"{_HANDBOOK}, §2.1",
    url=_BEAMA,
    quote="‘High sensitivity’ RCDs, rated 30 mA or even 10 mA, are designed to disconnect the supply within 40 ms at 150 mA and within "
    "300ms at rated tripping current to protect the user.",
)
_TIMES = Source(
    cite="Wikipedia (de), “Fehlerstrom-Schutzschalter”, §Abschaltzeit",
    url=_DE,
    quote="Nach DIN EN 61008-1 (VDE 0664-10):2013-08 (Herstellervorgaben) für Fehlerstrom-Schutzschalter ohne Zeitverzögerung betragen "
    "die höchstzulässigen Abschaltzeiten 0,3 s bei einem Strom von IΔn, 0,15 s bei 2 · IΔn und 0,04 s bei 5 · IΔn.",
)
_HALF = Source(
    cite="Wikipedia (de), “Fehlerstrom-Schutzschalter”, §Nichtauslösefehlerstrom",
    url=_DE,
    quote="Der Nichtauslösefehlerstrom IΔn0 beträgt 0,5 · IΔn für einen rein sinusförmigen Wechselfehlerstrom. Ein "
    "Fehlerstrom-Schutzschalter darf erst oberhalb des halben Bemessungsfehlerstroms auslösen.",
)
_CURVE = Source(
    cite="IS 8437 (Part 1):1993 / IEC Pub 479-1 (1984), Effects of current passing through the human body, chapter 2, clause 4.3",
    url="https://archive.org/details/gov.in.is.8437.1.1992",
    quote="a curve was constructed below which fibrillation is unlikely to occur. The high level for short durations of exposure between "
    "10 ms and 100 ms was chosen as a descending line from 500 mA to 400 mA. On the basis of information on electrical accidents the "
    "lower level for durations longer than 1 s was chosen as a descending line from 50 mA at 1 s to 40 mA for durations longer than "
    "3 s. Both levels were connected by a smooth curve derived from experimental results.",
)
_WIRES = Source(
    cite="Wikipedia, “Residual-current device”, §Limitations",
    url=_EN,
    quote="It cannot protect against electric shock when current flows through a person from phase to neutral or from phase to phase, for "
    "example where a finger touches both line and neutral contacts in a light fitting; a device cannot differentiate between current "
    "flow through an intended load from flow through a person",
)
_BALANCE = Source(
    cite="Wikipedia, “Residual-current device”, §Purpose and operation",
    url=_EN,
    quote="RCDs operate by measuring the current balance between two conductors using a differential current transformer. This measures "
    "the difference between current flowing through line and neutral. If these do not sum to zero, there is a leakage of current to "
    "somewhere else (to Earth/ground or to another circuit), and the device will open its contacts.",
)


def _setting(path_kohm: float, path: str = "ground") -> dict[str, float | str]:
    return {"load_a": 10.0, "path_kohm": path_kohm, "rated_ma": 30.0, "path": path}


def _figures(path_kohm: float) -> engine.CircuitFigures:
    return engine.figures(engine.Circuit(path_kohm=path_kohm))


def _most_quiet_ma() -> float:
    """The largest current astray at which the 30 mA device must not trip, by halving the resistance's track."""
    low, high = engine.PATH_KOHM
    for _ in range(60):
        middle = (low + high) / 2
        if _figures(middle).answer == "not":
            high = middle
        else:
            low = middle
    return _figures(high).missing_ma


def _sum_over_a_period() -> float:
    """The effective value of the two currents' sum, from 400 instants of the first 20 ms, mA."""
    instants = [engine.moment(engine.Circuit(), 20 * k / 400) for k in range(400)]
    return math.sqrt(sum((1000 * (m.out_a - m.back_a)) ** 2 for m in instants) / len(instants))


CASES: tuple[Case, ...] = (
    Case(
        key="body",
        unit="mA",
        # 230 V over 1000 Ω.
        expected=lambda: 230.0,
        measured=lambda: _figures(1.0).astray_ma,
        tolerance=1e-9,
        sources=(_BODY,),
        setting=_setting(1.0),
    ),
    Case(
        key="fast",
        unit="ms",
        # 153 mA, just over five times 30 mA.
        expected=lambda: 40.0,
        measured=lambda: _figures(1.5).limit_ms or 0.0,
        tolerance=1e-9,
        sources=(_FAST, _TIMES),
        setting=_setting(1.5),
    ),
    Case(
        key="half",
        unit="mA",
        expected=lambda: 0.5 * 30,
        measured=_most_quiet_ma,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(15.4),
    ),
    Case(
        key="second",
        unit="ms",
        # 230 V over 4.6 kΩ: 50 mA, which the clause puts at 1 s.
        expected=lambda: 1000.0,
        measured=lambda: _figures(4.6).curve_ms or 0.0,
        tolerance=1e-9,
        sources=(_CURVE,),
        setting=_setting(4.6),
    ),
    Case(
        key="wires",
        unit="mA",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(engine.Circuit(path="wires")).missing_ma,
        tolerance=1e-9,
        sources=(_WIRES,),
        setting=_setting(1.0, "wires"),
    ),
    Case(
        key="sum",
        unit="mA",
        # 10.23 A out, 10 A back: 0.23 A, whatever the instant.
        expected=lambda: 1000 * (10 + 230 / 1000 - 10),
        measured=_sum_over_a_period,
        tolerance=1e-9,
        sources=(_BALANCE, _BODY),
        derived=True,
        setting=_setting(1.0),
    ),
)
