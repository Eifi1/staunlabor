"""The shock from the door handle, checked: the charge of the 2000 V most people felt, against the thresholds of Reilly and
Larkin; the energy of 300 pF at 20 kV; the spark's length at 5 kV against a measured reference discharge; the tester's current at
2 kV, the charge left after a microsecond and the voltage ESD shoes leave (derived).

The task named Wikipedia's "Electrostatic discharge" and "Triboelectric effect"; neither has a figure for the shock, "Static
electricity" and "Human-body model" have. Pommerenke's, Chundru's and Viheriäkoski's work was read as abstracts only. That a walk gives 10 kV
is no check: the charge of a step and the soles' resistance were chosen for it.

There is no route: the page asks the port (``simulate/doorhandle.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import static_shock as engine

_REILLY = Source(
    cite="J. P. Reilly, W. D. Larkin, “Understanding transient electric shock”, Johns Hopkins APL Technical Digest 5 (3), 296 (1984)",
    url="https://secwww.jhuapl.edu/techdigest/Content/techdigest/pdf/V05-N03/05-03-Reilly.pdf",
    quote="Q_min ranges from about 0.09 to 0.26 microcoulomb, depending on the procedure",
)
_VOLUNTEERS = Source(
    cite="T. Viheriäkoski, P. Tamminen, J. Smallwood, P. Holdstock, “Investigating the Human Sensory Threshold for "
    "Electrostatic Discharge Using Current Waveform Measurements”, Electrostatics 2025, Bologna, abstract",
    url="https://aidic.it/electrostatics2025/programma/Viheriaekoski%201st.pdf",
    quote="Most volunteers perceived discharges at ±2000 V, with integrated energy below 200 μJ.",
)
_ENERGY = Source(
    cite="Wikipedia, “Static electricity”",
    url="https://en.wikipedia.org/wiki/Static_electricity",
    quote="Another estimate is 100–300 pF and 20,000 volts, producing a maximum energy of 60 mJ.",
)
_REFERENCE = Source(
    cite="R. Chundru, D. Pommerenke and others, “Characterization of Human Metal ESD Reference Discharge Event … Part I: "
    "Reference Event”, IEEE Trans. Electromagn. Compat. 46 (2004), abstract",
    url="https://scholarsmine.mst.edu/ele_comeng_facwork/920",
    quote="such a reference ESD (5 kV, 850-µm arc length) is identified",
)
_BODY = Source(
    cite="Wikipedia, “Human-body model”",
    url="https://en.wikipedia.org/wiki/Human-body_model",
    quote="the charged human body is modeled by a 100 pF capacitor and a 1500 ohm discharging resistance",
)
_SHOES = Source(
    # Antistatic safety shoes (EN ISO 20345) may have ten times more, 1 GΩ: the same page says so.
    cite="uvex safety, “The difference between antistatic and ESD: a safety footwear example”, on EN 61340-5-1",
    url="https://www.uvex-safety.com/blog/the-difference-between-antistatic-and-esd-a-safety-footwear-example/",
    quote="The lower threshold of contact resistance is at 100 kiloohm and the upper threshold is at 100 megaohm (1 x 10⁸ ohm).",
)

_PAGE = engine.Walk()
_SHOD = engine.Walk(leak_gohm=0.1)


def _setting(w: engine.Walk) -> dict[str, float | str]:
    return {"steps": w.steps, "step_uc": w.step_uc, "leak_gohm": w.leak_gohm, "body_pf": w.body_pf}


CASES: tuple[Case, ...] = (
    Case(
        key="felt",
        unit="µC",
        # The middle of 0.09 to 0.26 µC. The volunteers' source names 2000 V but no charge: the 100 pF are the testers'.
        expected=lambda: 0.175,
        measured=lambda: engine.shock(100.0, 2.0)[0],
        # The source's range, 0.085 µC to either side.
        tolerance=0.486,
        sources=(_REILLY, _VOLUNTEERS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="energy",
        unit="mJ",
        expected=lambda: 60.0,
        measured=lambda: engine.energy_mj(300.0, 20.0),
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="gap",
        unit="mm",
        expected=lambda: 0.85,
        measured=lambda: engine.gap_mm(5.0),
        # Paschen raised the voltage slowly; a moving hand comes nearer before the spark starts, so its spark is shorter.
        tolerance=0.2,
        sources=(_REFERENCE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="peak",
        unit="A",
        # 2000 V/1500 Ω.
        expected=lambda: 4 / 3,
        measured=lambda: engine.shock(100.0, 2.0)[1],
        tolerance=1e-9,
        sources=(_BODY,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="gone",
        unit="%",
        # τ = 1500 Ω · 100 pF = 150 ns; after 1000 ns e^(−1000/150) of the current, and of the charge, is left.
        expected=lambda: 100 * math.exp(-20 / 3),
        measured=lambda: 100 * engine.current_a(_PAGE, 1000.0) / engine.current_a(_PAGE, 0.0),
        tolerance=1e-9,
        sources=(_BODY,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="shoes",
        unit="V",
        # 0.08 µC in 0.5 s are 0.16 µA; through 10⁸ Ω that is 16 V.
        expected=lambda: 0.16e-6 * 1e8,
        measured=lambda: 1000 * engine.figures(_SHOD).voltage_kv,
        tolerance=1e-9,
        sources=(_SHOES,),
        derived=True,
        setting=_setting(_SHOD),
    ),
)
