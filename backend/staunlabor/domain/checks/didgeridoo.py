"""One pipe, one tone, a hundred colours, checked: a plain cylinder's resonances in the ratio 1 : 3; a flared tube's drone by
the paper's approximate formula; the formant at the low of the mouth's impedance; one partial's level worked out anew from
the cylinder's cotangents (derived); the cheeks' air for the typical sniff of 0.2 s at the largest flow measured (derived);
and the longest blow the nose can make good, from the measured flows (derived).

The task's references were the two Wikipedia articles; they have no formula. The sources are the two papers of 2006 on the
yidaki's acoustics, open on the authors' own server, and a study of the peak flow through the nose, of which only the
abstract was read. What is measured is :func:`figures` and :func:`partials_db`, the numbers the page shows; the expected
values are worked out here from the sources' formulas.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import didgeridoo_tube as engine

_THEORY = (
    "N. H. Fletcher, L. C. L. Hollenberg, J. Smith, A. Z. Tarnopolsky, J. Wolfe, “Vocal tract resonances and the sound of "
    "the Australian didjeridu (yidaki) II. Theory”, J. Acoust. Soc. Am. 119 (2006) 1205–1213"
)
_URL_THEORY = "https://www.phys.unsw.edu.au/jw/reprints/Fletcheretal.pdf"
_EXPERIMENT = (
    "A. Z. Tarnopolsky, N. H. Fletcher, L. C. L. Hollenberg, B. D. Lange, J. Smith, J. Wolfe, “Vocal tract resonances and "
    "the sound of the Australian didjeridu (yidaki) I. Experiment”, J. Acoust. Soc. Am. 119 (2006) 1194–1204"
)
_URL_EXPERIMENT = "https://www.phys.unsw.edu.au/jw/reprints/Tarnopolskyetal.pdf"

_CYLINDER = Source(
    cite=f"{_THEORY}, §II C, after eq. (1)",
    url=_URL_THEORY,
    quote="For a cylindrical tube with d2=d1, the mode frequencies ωn given by (1) follow a sequence 1,3,5,… times πc/2L′, "
    "while for a complete cone of the same length the sequence is 2,4,6,… times πc/2L′.",
)
_FLARED = Source(
    cite=f"{_THEORY}, §II C, eqs. (1) and (2)",
    url=_URL_THEORY,
    quote="For an intermediate geometry of small flare, the mode frequencies are given by "
    "ωn ≈ (n − 1/2) (πc/2L′) {1 + [1 + 4(d2 − d1)/(π²d1(n − (1/2))²)]^(1/2)}. … L′ ≈ L + 0.3d2 is the effective tube length "
    "including the open-end correction.",
)
_ABOVE = Source(
    cite=f"{_THEORY}, §V",
    url=_URL_THEORY,
    quote="The playing frequency was taken to be half a semitone (3%) above the fundamental resonance of the tube, this "
    "being fairly characteristic of actual playing in the case of emphasized formants.",
)
_MINIMA = Source(
    cite=f"{_THEORY}, abstract",
    url=_URL_THEORY,
    quote="upper harmonics of the drone with frequencies lying close to impedance maxima of the vocal tract are suppressed, "
    "so that formant bands appear near impedance minima of the vocal tract. This agrees with experimental findings.",
)
_TABLE = Source(
    cite=f"{_THEORY}, §V and Table I",
    url=_URL_THEORY,
    quote="this will be approximated by assuming that it possesses two resonant impedance minima above 1000 Hz, in this case "
    "at 1500 and 2500 Hz, respectively, these being separated by an impedance maximum. … Didjeridu tube length L 1.3 m; "
    "Didjeridu tube diameter d1 40 mm; Loss coeff. for tube β 12; First VT resonance f1 1.5 kHz; Second VT resonance f2 "
    "2.5 kHz; Q of VT resonances Q 10; Charact. impedance (L/C)^(1/2) 4 MPa s m−3; Glottal open area 20 mm²; Effective "
    "glottal length 5 mm; Blowing pressure in mouth p0 1 kPa; Max. area of lip opening s0 50 mm²",
)
_FLOW = Source(
    cite=f"{_THEORY}, eqs. (3), (4), (23) and (26)",
    url=_URL_THEORY,
    quote="Z11 = Z22 = −jZ0 cot kL, Z12 = Z21 = −jZ0 csc kL, where Z0 = 4ρc/πd² is the characteristic impedance of the tube, "
    "assumed to have diameter d, and k ≈ ω/c − jα. … α ≈ 10⁻⁵ β ω^(1/2)/d … (un² + vn²)^(1/2) = 2p0sn/[((2p0ρ)^(1/2) + "
    "s0Rn)² + s0²Xn²]^(1/2) … U2(n) ≈ Z21/(Z22 + ZR) U1(n)",
)
_END = Source(
    cite=f"{_THEORY}, eqs. (6) and (27)",
    url=_URL_THEORY,
    quote="ZR ≈ 7×10⁻⁴ω² + 0.5j ω/d2 if kd2 ≪ 1, ≈ ρc/A2 ≈ 500/d2² if kd2 ≫ 1 in SI units. … Π(n) = RR(nω)U2(nω)²",
)
_BREATH = Source(
    cite=f"{_EXPERIMENT}, §III D",
    url=_URL_EXPERIMENT,
    quote="Typical mouth pressures vary from 0.8 to 2 kPa and flow rates from 0.1 to 0.3 l/s. The volume of air that can be "
    "expelled from the cheeks supports loud playing for only a fraction of a second, during which most players are unable to "
    "inspire deeply. Consequently, a simple alternation of inhalation and normal playing allows only shallow breathing.",
)
_SNIFF = Source(
    cite=f"{_EXPERIMENT}, §III D",
    url=_URL_EXPERIMENT,
    quote="The finite mouth volume and the consequent brief period during inhalation (typically 0.2 s for this player) had "
    "the unfortunate consequence for this study that it proved impossible to make acceptable impedance measurements of the "
    "tract during this gesture.",
)
_NOSE = Source(
    cite="H. M. Ozkul et al., “Normal range of peak nasal inspiratory flow and its role in nasal septal surgery”, "
    "J. Craniofac. Surg. 24 (2013) 900–902, abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/23714906/",
    quote="In a total of 269 patients, 50 patients underwent septoplasty and 219 control subjects were enrolled in the study. "
    "… Mean PNIF value was 137.8 L/min in control subjects.",
)

#: The sources' numbers, written out again.
_RHO, _C = 1.2, 343.0
_PAGE = engine.Player()
_CYLINDER_MM = 40.0
#: The partial worked out by hand.
_N = 20


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "length_m": 1.3,
        "bell_mm": 60.0,
        "passage_mm": 10.0,
        "formant_hz": 1500.0,
        "flow_l_s": 0.2,
        "cheeks_ml": 60.0,
        "sniff_s": 0.2,
        "blow_s": 1.5,
    }
    out.update(values)
    return out


def _flared_hz() -> float:
    """1.03 times eq. 2's first mode for 1.3 m, 40 mm at the lips and 60 mm at the end."""
    length = 1.3 + 0.3 * 0.06
    root = math.sqrt(1 + 4 * (0.06 - 0.04) / (math.pi**2 * 0.04 * 0.25))
    return 1.03 * 0.5 * math.pi * _C / (2 * length) * (1 + root) / math.tau


def _radiated(n: int) -> float:
    """``R_R·|U₂|²`` for partial ``n`` on the 40 mm cylinder: cotangent, cosecant and eq. 23, no two-port."""
    length, d = 1.3, 0.04
    omega = math.tau * n * 1.03 * _C / (4 * (length + 0.3 * d))
    k = omega / _C - 1j * 1e-5 * 12 * math.sqrt(omega) / d
    z0 = 4 * _RHO * _C / (math.pi * d**2)
    z11, z21 = -1j * z0 / cmath.tan(k * length), -1j * z0 / cmath.sin(k * length)
    end = 1 / (1 / (0.5j * omega / d) + d**2 / 500)
    tube = z11 - z21**2 / (z11 + end)
    branches = [2e6 + 1j * omega * _RHO * 5e-3 / 20e-6]
    for hz in (1500.0, 2500.0):
        # A coil, a spring and a loss in a row, L·C = 1/ω₀² and √(L/C) = 4 MPa·s/m³.
        coil, spring = 4e6 / (math.tau * hz), 1 / (4e6 * math.tau * hz)
        branches.append(4e5 + 1j * omega * coil + 1 / (1j * omega * spring))
    mouth = 1 / sum(1 / z for z in branches)
    lips = 50e-6
    into = 2 * 1000 * lips / n**2 / abs(math.sqrt(2 * 1000 * _RHO) + lips * (mouth + tube))
    return end.real * (into * abs(z21 / (z11 + end))) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="cylinder",
        unit="",
        # An end as wide as the lips' end: 1, 3, 5.
        expected=lambda: 3.0,
        measured=lambda: engine.figures(engine.Player(bell_mm=_CYLINDER_MM)).ratio,
        # Rounding only.
        tolerance=1e-9,
        sources=(_CYLINDER,),
        setting=_setting(bell_mm=_CYLINDER_MM),
    ),
    Case(
        key="flared",
        unit="Hz",
        expected=_flared_hz,
        measured=lambda: engine.figures(_PAGE).drone_hz,
        # Eq. 2 is the paper's approximation of the eq. 1 that the page solves.
        tolerance=0.01,
        sources=(_FLARED, _ABOVE),
        setting=_setting(),
    ),
    Case(
        key="formant",
        unit="Hz",
        expected=lambda: 1500.0,
        measured=lambda: engine.figures(_PAGE).peak_hz,
        # "Near": the other branches of the mouth pull the peak a little; it is read off in steps of 6 Hz.
        tolerance=0.01,
        sources=(_MINIMA, _TABLE),
        setting=_setting(),
    ),
    Case(
        key="by_hand",
        unit="dB",
        # The 20th partial against the first, on the paper's cylinder.
        expected=lambda: 10 * math.log10(_radiated(_N) / _radiated(1)),
        measured=lambda: engine.partials_db(engine.Player(bell_mm=_CYLINDER_MM), sniffing=False)[_N - 1],
        # The same model by another way: rounding only.
        tolerance=1e-6,
        sources=(_FLOW, _END, _TABLE),
        setting=_setting(bell_mm=_CYLINDER_MM),
        derived=True,
    ),
    Case(
        key="cheeks",
        unit="ml",
        # 0.3 l/s for 0.2 s.
        expected=lambda: 0.3 * 0.2 * 1000,
        measured=lambda: engine.figures(engine.Player(flow_l_s=0.3, sniff_s=0.2)).cheeks_need_ml,
        # A product of two numbers.
        tolerance=1e-9,
        sources=(_BREATH, _SNIFF),
        setting=_setting(flow_l_s=0.3),
        derived=True,
    ),
    Case(
        key="longest",
        unit="s",
        # 137.8/60 l/s for 0.2 s are 0.459 l; at 0.2 l/s that is 2.297 s of tone, 0.2 s of them in the sniff.
        expected=lambda: 137.8 / 60 * 0.2 / 0.2 - 0.2,
        measured=lambda: engine.figures(_PAGE).longest_s,
        # The balance written two ways.
        tolerance=1e-9,
        sources=(_BREATH, _SNIFF, _NOSE),
        setting=_setting(),
        derived=True,
    ),
)
