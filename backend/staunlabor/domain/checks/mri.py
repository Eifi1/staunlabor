"""The echo out of the water, checked: the protons' pitch at 1.5 T; how few more of them stand
along the field; how far ten milliseconds in an uneven field spoil the signal (derived); the
echo's height at 180° and, with Hahn's quarter turn, half of it; and how strongly the white
matter answers in a picture taken early and often.

Read were Hahn's paper of 1950 and Carr and Purcell's of 1954 as scans at Rutgers University,
CODATA at NIST, and Wikipedia's articles. Stanisz et al. 2005 (its table of T₁ and T₂) and
Hanson 2008 could not be read, only the first's abstract: the times are Wikipedia's table for
1.5 T, which names no source of its own. The expected values are worked by hand from the
sources' numbers and formulas, never taken from the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import magnetic_resonance as engine

_URL_RELAX = "https://en.wikipedia.org/wiki/Relaxation_(NMR)"
_URL_HAHN = "https://doi.org/10.1103/PhysRev.80.580"

_GAMMA = Source(
    cite="CODATA 2022, NIST, “proton gyromagnetic ratio in MHz/T”",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?gammapbar",
    quote="42.577 478 461 MHz T⁻¹",
)
_LARMOR = Source(
    cite="Wikipedia, “Physics of magnetic resonance imaging”, §Example of a pulse sequence",
    url="https://en.wikipedia.org/wiki/Physics_of_magnetic_resonance_imaging",
    quote="Radio frequencies are transmitted at the Larmor frequency of the nuclide to be imaged. For example, for 1H "
    "in a magnetic field of 1 T, a frequency of 42.5781 MHz would be employed.",
)
_BOLTZMANN = Source(
    cite="Wikipedia, “Relaxation (NMR)”, introduction",
    url=_URL_RELAX,
    quote="the polarization due to spins oriented with the field N− relative to the spins oriented against the field "
    "N+ is given by the Boltzmann distribution: N+/N− = e^(−ΔE/kT) where ΔE is the energy level difference between "
    "the two populations of spins, k is the Boltzmann constant, and T is the sample temperature.",
)
_FAN = Source(
    cite="H. Y. Carr, E. M. Purcell, “Effects of Diffusion on Free Precession in Nuclear Magnetic Resonance "
    "Experiments”, Phys. Rev. 94, 630 (1954), Fig. 3",
    url="https://doi.org/10.1103/PhysRev.94.630",
    quote="During the relatively long period of time following the removal of H₁, the incremental moment vectors begin "
    "to fan out slowly (D). This is caused by the variations in H_z over the sample.",
)
_RECTANGLE = Source(
    cite="E. L. Hahn, “Spin Echoes”, Phys. Rev. 80, 580 (1950), §III(B)",
    url=_URL_HAHN,
    quote="Let … T₁=T₂=∞, and assume a rectangular spectrum over Δω … These precessing moments will attain an "
    "isotropic distribution in a time ≃2π/(Δω)½ prior to which a free induction decay is observed.",
)
_HALF = Source(
    cite="E. L. Hahn, “Spin Echoes”, Phys. Rev. 80, 580 (1950), §III(B), eq. (6)",
    url=_URL_HAHN,
    quote="At time τ the second r-f pulse, identical with the first one, will rotate the moment pairs … Therefore, "
    "from (4) and (5) we obtain V(t) = (M₀/2)[sin(Δω)½(t−2τ)/((Δω)½(t−2τ)) − sin(Δω)½t/((Δω)½t)].",
)
_ECHO = Source(
    cite="Wikipedia, “Spin echo”, introduction",
    url="https://en.wikipedia.org/wiki/Spin_echo",
    quote="If the inversion pulse is applied after a period t of dephasing, the inhomogeneous evolution will rephase to "
    "form an echo at time 2t. In simple cases, the intensity of the echo relative to the initial signal is given by "
    "e^(–2t/T2) where T2 is the time constant for spin–spin relaxation.",
)
_TIMES = Source(
    cite="Wikipedia, “Relaxation (NMR)”, §Common relaxation time constants in human tissues",
    url=_URL_RELAX,
    quote="At a main field of 1.5 T: Tissue type, Approximate T1 value in ms, Approximate T2 value in ms … "
    "Cerebrospinal fluid (similar to pure water) 4200 - 4500, 2100-2300; Gray matter of cerebrum 920, 100; White "
    "matter of cerebrum 780, 90",
)
_GROWN = Source(
    cite="Wikipedia, “Relaxation (NMR)”, §T1",
    url=_URL_RELAX,
    quote="If M has been tilted into the xy plane, then Mz(0)=0 and the recovery is simply Mz(t)=Mz,eq(1−e^(−t/T1))",
)
_WEIGHTS = Source(
    cite="A. D. Elster, “Image contrast: TR and TE”, Questions and Answers in MRI",
    url="https://mriquestions.com/image-contrast-trte.html",
    quote="T1 effects are connected to TR and T2 effects are connected to TE, and that [H] effects are always present.",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "tissue": "grey",
        "uneven_ppm": 1.0,
        "tau_ms": 50.0,
        "flip_deg": 180.0,
        "tr_ms": 4000.0,
        "t_ms": 0.0,
    }
    out.update(values)
    return out


def _excess_by_hand() -> float:
    """From the two populations' ratio, ``r = e^(−hf/kT)``: ``(1 − r)/(1 + r)``, in a million."""
    r = math.exp(-6.62607015e-34 * 63.866e6 / (1.380649e-23 * 310.15))
    return 1e6 * (1 - r) / (1 + r)


def _fan_by_hand() -> float:
    """Ten thousand arrows, evenly between 32 Hz too slow and 32 Hz too fast, summed after 10 ms."""
    turns = (63.866 * ((i + 0.5) / 10_000 - 0.5) * 0.010 for i in range(10_000))
    return math.exp(-10 / 100) * math.fsum(math.cos(2 * math.pi * turn) for turn in turns) / 10_000


CASES: tuple[Case, ...] = (
    Case(
        key="pitch",
        unit="MHz",
        # 42.5781 · 1.5 = 63.867.
        expected=lambda: 42.5781 * 1.5,
        measured=lambda: engine.larmor_mhz(engine.FIELD_T),
        # The article's value is rounded in the fifth digit against CODATA's.
        tolerance=1e-4,
        sources=(_LARMOR, _GAMMA),
        setting=_setting(),
    ),
    Case(
        key="excess",
        unit="",
        expected=_excess_by_hand,
        measured=lambda: 1e6 * engine.excess(engine.FIELD_T),
        tolerance=1e-4,
        sources=(_BOLTZMANN, _LARMOR),
        setting=_setting(),
    ),
    Case(
        key="fan",
        unit="",
        # sin(2.006)/2.006 · 0.9048 = 0.4088.
        expected=_fan_by_hand,
        measured=lambda: engine.signal(engine.Scan(), 10.0),
        tolerance=1e-4,
        sources=(_FAN, _RECTANGLE),
        setting=_setting(t_ms=10.0),
        derived=True,
    ),
    Case(
        key="echo",
        unit="",
        # e^(−100/100) = 0.3679.
        expected=lambda: math.exp(-1),
        measured=lambda: engine.signal(engine.Scan(), 100.0),
        tolerance=1e-9,
        sources=(_ECHO, _TIMES),
        setting=_setting(t_ms=100.0),
    ),
    Case(
        key="half",
        unit="",
        # ½ · e^(−100/2200) = 0.4778.
        expected=lambda: 0.5 * math.exp(-100 / 2200),
        measured=lambda: engine.echo(engine.Scan(tissue="fluid", flip_deg=90.0)),
        tolerance=1e-9,
        sources=(_HALF, _ECHO, _TIMES),
        setting=_setting(tissue="fluid", flip_deg=90.0, t_ms=100.0),
    ),
    Case(
        key="contrast",
        unit="",
        # (1 − e^(−500/780)) · e^(−16/90) = 0.4732 · 0.8371 = 0.3962.
        expected=lambda: (1 - math.exp(-500 / 780)) * math.exp(-16 / 90),
        measured=lambda: engine.figures(engine.Scan(tissue="white", tau_ms=8.0, tr_ms=500.0)).white,
        tolerance=1e-9,
        sources=(_GROWN, _ECHO, _WEIGHTS, _TIMES),
        setting=_setting(tissue="white", tau_ms=8.0, tr_ms=500.0, t_ms=16.0),
    ),
)
