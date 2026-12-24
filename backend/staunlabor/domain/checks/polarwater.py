"""The jet that bends, checked: the charge a kilogram of water carries and the ions that
takes, from the measured deflection between two plates; how far apart ions come free in
water; and, derived, the pull on the dipoles, the share of the charge that runs down in
time and the drops' way beside the comb.

Read in full in the University of Iowa's copies: Ziaei-Moayyed, Goodman and Williams
(2000) and Brindle and Tomlinson (1975). Wikipedia's "Chemical polarity" sums the first up
with "after a stream of water is grounded, it can no longer be deflected"; the paper has it
otherwise: shielded at the place where the drops form it is not deflected, and in both papers
the water in the burette is grounded on purpose.
Its water was distilled, the page's is from the tap: in the model even the purest gets 97 % of the charge.

The page draws the browser port (``simulate/polarwater.ts``), held to this engine by
``engine-cases.json``; what is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import jet_deflection as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_PAPER = "M. Ziaei-Moayyed, E. Goodman, P. Williams, J. Chem. Educ. 77, 1520–1523 (2000)"
_PAPER_URL = "https://doi.org/10.1021/ed077p1520"

_PLATES = Source(
    cite=f"{_PAPER}, p. 1521",
    url=_PAPER_URL,
    quote="For an applied voltage of 700 V and an overall deflection of 16 mm, measured 20 cm below the bottom of the "
    "deflector, the charge/mass ratio was calculated to be ca. 3 × 10⁻⁵ C/kg.",
)
_TIP = Source(
    cite=f"{_PAPER}, p. 1521",
    url=_PAPER_URL,
    quote="For most experiments the buret used to form the water stream was inserted into the gap between the plates so "
    "that the buret tip was 4–5 cm from the edge of the plates",
)
_LINEAR = Source(
    cite=f"{_PAPER}, p. 1521",
    url=_PAPER_URL,
    quote="This demonstrates that the average charge on the droplets increases linearly with the applied potential, as "
    "expected if charging is due to induction.",
)
_MOLES = Source(
    cite=f"{_PAPER}, p. 1522",
    url=_PAPER_URL,
    quote="The calculated charge on the water droplets corresponds to only ca. 3 × 10⁻¹⁰ mol of charge per liter of liquid",
)
_BJERRUM = Source(
    cite="Wikipedia, “Bjerrum length”",
    url=_WIKI + "Bjerrum_length",
    quote="For water at room temperature (T≈293 K), εr≈80, so that λB≈0.71 nm.",
)
_DIPOLES = Source(
    cite="Wikipedia, “Dielectrophoresis”, §Dielectrophoretic force",
    url=_WIKI + "Dielectrophoresis",
    quote="For a homogeneous sphere of radius r and complex permittivity εp∗ in a medium with complex permittivity εm∗ "
    "the (time-averaged) DEP force is: ⟨FDEP⟩=2πr³εmRe{(εp∗−εm∗)/(εp∗+2εm∗)}∇|E→rms|²",
)
_CONDUCTS = Source(
    cite="I. D. Brindle, R. H. Tomlinson, J. Chem. Educ. 52, 382–383 (1975), p. 383",
    url="https://doi.org/10.1021/ed052p382",
    quote="it would appear that the solvent conductivity is the limiting factor in determining the extent of deflection.",
)
_WIRE = Source(
    cite="Wikipedia, “Capacitance”, §Capacitance of conductors with simple shapes, thin straight wire, finite length",
    url=_WIKI + "Capacitance",
    quote=r"C = \frac{2\pi \varepsilon \ell}{\Lambda }\left[ 1+\frac{1}{\Lambda }\left( 1-\ln 2\right) + …\right] … "
    r"\Lambda = \ln \left( \ell/a \right)",
)
_PUREST = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, table of materials",
    url=_WIKI + "Electrical_resistivity_and_conductivity",
    quote="Ultrapure water | 1.82×10⁵ | 5.49×10⁻⁶",
)

_COULOMB = 8.9875517862e9
_EPS0 = 8.8541878188e-12
_TAP = engine.liquid("tap")
_PURE = engine.liquid("pure")
#: The comb that makes the plates' 35 kV/m where the drops form, 5 cm beside and 4 cm below it.
_LIKE_PLATES = replace(_TAP, charge_nc=-35_000 * (0.05**2 + 0.04**2) / _COULOMB * 1e9, distance_cm=5.0)
#: The strongest pull on the dipoles that the page's sliders allow.
_SHIELDED = replace(_TAP, distance_cm=3.0, shielded=True)


def _dipole_pull() -> float:
    """The quoted force on a drop of 0.5 mm radius over its mass, the slope of E² by differences."""
    r, k = 0.5e-3, 79.1 / 82.1

    def squared(at: float) -> float:
        return (_COULOMB * 20e-9 / at**2) ** 2

    slope = (squared(0.03 - 1e-6) - squared(0.03 + 1e-6)) / 2e-6
    return 2 * math.pi * r**3 * _EPS0 * k * slope / (4 / 3 * math.pi * r**3 * 1000)


def _share() -> float:
    """``t/(t + RC)`` with the thread's resistance and its capacitance written out."""
    time = (math.sqrt(1 + 2 * 9.81 * 0.03) - 1) / 9.81
    resistance = 0.03 / (5.49e-6 * math.pi * 0.001**2)
    capacitance = 2 * math.pi * _EPS0 * 0.03 / math.log(30)
    return 100 * time / (time + resistance * capacitance)


def _shift() -> float:
    """The drop's way by another method (Runge and Kutta's, of fourth order) in steps of 0.05 ms, the charge from
    the paper's experiment: 16 mm by the fall from rest over 4.5 and then 20 cm at 35 kV/m."""
    t1, t2 = math.sqrt(0.09 / 9.81), math.sqrt(0.49 / 9.81)
    per_field = 0.016 / (t1 * t1 / 2 + t1 * (t2 - t1)) / 35_000**2
    q = _COULOMB * 20e-9
    charge = per_field * q / (0.04**2 + 0.04**2) * engine.figures(_TAP).share
    dipoles = 6 * _EPS0 * 79.1 / 82.1 * q * q / 1000

    def rate(s: tuple[float, ...]) -> tuple[float, ...]:
        dx, dy = 0.04 - s[0], 0.07 - s[1]
        r = math.hypot(dx, dy)
        a = charge * q / r**3 + dipoles / r**6
        return s[2], s[3], a * dx, a * dy + 9.81

    def on(s: tuple[float, ...], by: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(v + h * d for v, d in zip(s, by, strict=True))

    s, h = (0.0, 0.03, 0.0, math.sqrt(1 + 2 * 9.81 * 0.03)), 5e-5
    while True:
        a = rate(s)
        b = rate(on(s, a, h / 2))
        c = rate(on(s, b, h / 2))
        d = rate(on(s, c, h))
        after = on(s, tuple((w + 2 * x + 2 * y + z) / 6 for w, x, y, z in zip(a, b, c, d, strict=True)), h)
        if after[1] >= 0.3:
            return 100 * (s[0] + (0.3 - s[1]) / (after[1] - s[1]) * (after[0] - s[0]))
        s = after


def _setting(name: str, s: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the liquid, the comb and the tube round the nozzle."""
    shield = "on" if s.shielded else "off"
    return {"liquid": name, "charge_nc": s.charge_nc, "distance_cm": s.distance_cm, "shield": shield}


CASES: tuple[Case, ...] = (
    Case(
        key="plates",
        unit="µC/kg",
        expected=lambda: 30.0,
        measured=lambda: engine.figures(_LIKE_PLATES).charge_uc_kg,
        # The source gives one figure, "ca. 3"; half of one is a sixth.
        tolerance=0.12,
        sources=(_PLATES, _TIP, _LINEAR),
        setting=_setting("tap", _LIKE_PLATES),
    ),
    Case(
        key="ions",
        unit="nmol/L",
        expected=lambda: 0.3,
        measured=lambda: 1e9 * engine.figures(_LIKE_PLATES).ions_mol_l,
        # One figure again.
        tolerance=0.12,
        sources=(_MOLES,),
        setting=_setting("tap", _LIKE_PLATES),
    ),
    Case(
        key="bjerrum",
        unit="nm",
        expected=lambda: 0.71,
        measured=lambda: engine.figures(_TAP).bjerrum_nm,
        # Two figures in the source, half a hundredth in 0.71.
        tolerance=7e-3,
        sources=(_BJERRUM,),
        setting=_setting("tap", _TAP),
    ),
    Case(
        key="dipoles",
        unit="m/s²",
        expected=_dipole_pull,
        measured=lambda: engine.figures(_SHIELDED).dipole_pull,
        tolerance=1e-6,
        sources=(_DIPOLES,),
        derived=True,
        setting=_setting("tap", _SHIELDED),
    ),
    Case(
        key="share",
        unit="%",
        expected=_share,
        measured=lambda: 100 * engine.figures(_PURE).share,
        tolerance=1e-6,
        sources=(_CONDUCTS, _WIRE, _PUREST),
        derived=True,
        setting=_setting("pure", _PURE),
    ),
    Case(
        key="shift",
        unit="cm",
        expected=_shift,
        measured=lambda: engine.figures(_TAP).shift_cm,
        # The page's step of 0.2 ms is off by some millionths.
        tolerance=1e-5,
        sources=(_PLATES, _LINEAR, _DIPOLES),
        derived=True,
        setting=_setting("tap", _TAP),
    ),
)
