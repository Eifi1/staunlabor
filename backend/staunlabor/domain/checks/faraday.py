"""The magnet that turns light, checked: water filling the page's coil at Turvey's
643.3 nm, its turn from his 3.98 µrad per ampere and the coil's field on its
axis summed by hand; the light behind crossed filters in sodium yellow, against
Malus's law; the garnet's Verdet constant at 633 nm against Vojna et al.'s
table; the turn there and back, against Wikipedia's "the rotation doubles";
Faraday's heavy glass against water, his own six times; and how much more blue
light turns than red, against Jain et al.'s λ^-2.

The task's references were written from memory. Faraday's 1846 paper (Phil.
Trans. 136, 1, the Nineteenth Series of his *Experimental Researches*) was read
from the OCR of the Royal Society's printing; it gives no Verdet constant, only
his comparison of a few bodies with water (§2215). The measured constant of
water is Turvey's (1993), read from the paper, his "3.98 ± 0.03 µrad A⁻¹" a turn
per ampere of the field strength ``H``, so ``V·μ₀``; the garnet's Vojna et al.'s
review (2019, read from the publisher's page). Jain et al. (1999) was read from a
copy of the paper; their water data are in a figure only, so their λ^-2 is
quoted, not their numbers. Villaverde and Donatti's table of liquids (1979)
could not be fetched, Hecht's table was not read.

There is no time loop: the page draws the browser port (``simulate/faraday.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's: the coil's field is
summed slice by slice from Wikipedia's formula for ``H`` on the axis, so the
magnetic constant cancels and is not needed here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import SUM_STEPS
from staunlabor.domain.experiments import faraday_rotation as engine

_URL_TURVEY = "https://doi.org/10.1063/1.1144027"
_CITE_TURVEY = (
    "K. Turvey, “Determination of Verdet constant from combined ac and dc measurements”, "
    "Rev. Sci. Instrum. 64, 1561–1568 (1993)"
)
_URL_JAIN = "https://doi.org/10.1119/1.19358"
_CITE_JAIN = (
    "A. Jain, J. Kumar, F. Zhou, L. Li, S. Tripathy, “A simple experiment for determining Verdet constants "
    "using alternating current magnetic fields”, Am. J. Phys. 67, 714–717 (1999)"
)
_URL_VOJNA = "https://doi.org/10.3390/app9153160"
_CITE_VOJNA = (
    "D. Vojna, O. Slezák, A. Lucianetti, T. Mocek, “Verdet Constant of Magneto-Active Materials Developed for "
    "High-Power Faraday Devices”, Appl. Sci. 9, 3160 (2019)"
)
_URL_FARADAY = "https://doi.org/10.1098/rstl.1846.0001"
_CITE_FARADAY = (
    "M. Faraday, “Experimental Researches in Electricity. — Nineteenth Series”, Phil. Trans. R. Soc. Lond. 136, "
    "1–20 (1846)"
)
_URL_EFFECT = "https://en.wikipedia.org/wiki/Faraday_effect"

_TURVEY_V = Source(
    cite=f"{_CITE_TURVEY}, §I",
    url=_URL_TURVEY,
    quote="For passage of linearly polarized light through an element of length dl of the material, the plane of "
    "polarization is rotated through the angle VH · dl, where H is the magnetic field at the element and V, which is "
    "a characteristic property of the material for a given wavelength and temperature, is the Verdet constant.",
)
_TURVEY_WATER = Source(
    cite=f"{_CITE_TURVEY}, §VII",
    url=_URL_TURVEY,
    quote="The mean result for V corresponding to the wavelength of 643.3 nm and the temperature of 19 ± 3 °C, "
    "obtained by giving equal weight to each of the 25 determinations, is 3.98 ± 0.03 µrad A⁻¹.",
)
_TURVEY_POWER = Source(
    cite=f"{_CITE_TURVEY}, §III",
    url=_URL_TURVEY,
    quote="This prescription for λ_eff was based on a survey of existing data of V for water which showed "
    "V ∝ λ^−2.1 over the wavelength range of interest.",
)
_VOJNA_PATH = Source(
    cite=f"{_CITE_VOJNA}, §1.1, Eq. (1)",
    url=_URL_VOJNA,
    quote="θ(x′, y′) = ∫_L V_λ,T(x′, y′, z′) B(x′, y′, z′) · z₀′ dL, (1) where B(x′, y′, z′) is the magnetic field, "
    "B · z₀′ denotes the dot product of B and z₀′ vectors and V is the Verdet constant … Equation (1) simplifies into "
    "the familiar expression θ = VBL, where L is the distance travelled in the medium.",
)
_SOLENOID = Source(
    cite="Wikipedia, “Solenoid”, §Finite continuous solenoid",
    url="https://en.wikipedia.org/wiki/Solenoid",
    quote="On the symmetry axis, the radial component vanishes, and the axial field component is "
    "B_z = (μ₀NI/2)((z + l/2)/(l√(R² + (z + l/2)²)) − (z − l/2)/(l√(R² + (z − l/2)²))). Inside the solenoid, far "
    "away from the ends (l/2 − |z| ≫ R), this tends towards the constant value B = μ₀NI/l.",
)
_MALUS = Source(
    cite="Wikipedia, “Polarizer”, §Malus's law and other properties",
    url="https://en.wikipedia.org/wiki/Polarizer",
    quote="Malus's law, which is named after Étienne-Louis Malus, says that when a perfect polarizer is placed in a "
    "polarized beam of light, the irradiance, I, of the light that passes through is given by I = I₀ cos² θᵢ, where "
    "I₀ is the initial intensity and θᵢ is the angle between the light's initial polarization direction and the axis "
    "of the polarizer. … If the two axes are orthogonal, the polarizers are crossed and in theory no light is "
    "transmitted",
)
_JAIN_MALUS = Source(
    cite=f"{_CITE_JAIN}, §III, Eq. (4)",
    url=_URL_JAIN,
    quote="The light then traverses through an analyzer which is set at an angle of φ with respect to the polarizer. "
    "… and the light intensity measured by the detector is given by I = cos²(φ − θ)A₀².",
)
_VOJNA_FIT = Source(
    cite=f"{_CITE_VOJNA}, §2, Eq. (13)",
    url=_URL_VOJNA,
    quote="Furthermore, assuming that only one dominant transition is contributing to the Verdet constant, together "
    "with neglecting the diamagnetic term and considering the temperature is fixed, Equation (10) will reduce to the "
    "widely-used single-transition model V(λ) = Fλ₀²/(λ² − λ₀²) + G. (13)",
)
_VOJNA_TGG = Source(
    cite=f"{_CITE_VOJNA}, Table 2",
    url=_URL_VOJNA,
    quote="The Verdet constant dispersion V(λ) is given by the single-transition model in Equation (13) with the "
    "specified (F, G, λ₀)-parameters. The listed V-values are the absolute values of the Verdet constant, specified "
    "in rad/(Tm). … Material | F, G [rad/(Tm)] | λ₀ [nm] | |V| at 633 nm | |V| at 1064 nm … TGG | 820.3, −6.2 | "
    "239.3 | 130.6 | 37.5",
)
_TGG_SIGN = Source(
    cite="Wikipedia, “Faraday effect”, §Mathematical formulation",
    url=_URL_EFFECT,
    quote="Some materials, such as terbium gallium garnet (TGG) have extremely high Verdet constants (≈ −134 "
    "rad/(T·m) for 632 nm light).",
)
_DOUBLES = Source(
    cite="Wikipedia, “Faraday effect”, §Mathematical formulation",
    url=_URL_EFFECT,
    quote="A positive Verdet constant corresponds to L-rotation (anticlockwise) when the direction of propagation is "
    "parallel to the magnetic field and to R-rotation (clockwise) when the direction of propagation is anti-parallel. "
    "Thus, if a ray of light is passed through a material and reflected back through it, the rotation doubles.",
)
_ISOLATOR = Source(
    cite="Wikipedia, “Optical isolator”, §Polarization dependent isolator",
    url="https://en.wikipedia.org/wiki/Optical_isolator",
    quote="Light traveling in the backward direction becomes polarized at 45° by the analyzer. The Faraday rotator "
    "will again rotate the polarization by 45°. This means the light is polarized horizontally (the direction of "
    "rotation is not sensitive to the direction of propagation).",
)
_FARADAY_BACK = Source(
    cite=f"{_CITE_FARADAY}, §2232",
    url=_URL_FARADAY,
    quote="In fact the induced rotation will be added to the natural rotation as respects a ray passing from a to b, "
    "but it will be subtracted from the natural rotation as regards the ray passing from b to a.",
)
_FARADAY_TABLE = Source(
    cite=f"{_CITE_FARADAY}, §2215",
    url=_URL_FARADAY,
    quote="For the sake of supplying a general indication of the amount of this induced rotating force in two or "
    "three bodies, and without any pretence of offering correct numbers, I will give, generally, the result of a few "
    "attempts to measure the force … Making water 1, the numbers were as follows: Oil of turpentine 11·8. Heavy "
    "glass 6·0. Flint-glass 2·8. Rock salt 2·2. Water 1·0.",
)
_JAIN_POWER = Source(
    cite=f"{_CITE_JAIN}, §IV",
    url=_URL_JAIN,
    quote="The data are consistent with the λ⁻² dependence of the Verdet constant for diamagnetic materials in the "
    "nonabsorbing wavelength regime.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_TURVEY_RAD_A = 3.98e-6
_TURVEY_NM = 643.3
_TURVEY_POWER_OF_NM = 2.1
_SODIUM_NM = 589.0
_TGG_633 = 130.6
_HEAVY = 6.0
#: The page's coil: 3000 turns over 30 cm, 2.5 cm inside radius; 10 A; a column
#: of water 30 cm long, filling it.
_TURNS = 3000
_COIL_M = 0.30
_RADIUS_M = 0.025
_AMPERES = 10.0
_COLUMN_M = 0.30


def _h_on_axis(z: float) -> float:
    """The source's ``B_z`` over ``μ₀``: the field strength ``H`` on the axis, A/m."""
    a, b = z + _COIL_M / 2, z - _COIL_M / 2
    root_a = math.sqrt(_RADIUS_M**2 + a * a)
    root_b = math.sqrt(_RADIUS_M**2 + b * b)
    return _TURNS * _AMPERES / 2 * (a / (_COIL_M * root_a) - b / (_COIL_M * root_b))


#: Slices of the column: ten times the shared sums', so the midpoint rule's error
#: (1.4·10⁻⁹ of the turn with 20,000) is below a hundredth of the tolerance.
_SLICES = 10 * SUM_STEPS


def _h_summed() -> float:
    """``∫H dz`` over the column in the coil's middle, slice by slice (midpoint), A."""
    step = _COLUMN_M / _SLICES
    return sum(_h_on_axis(-_COLUMN_M / 2 + (k + 0.5) * step) for k in range(_SLICES)) * step


def _turn_rad(nm: float) -> float:
    """Water's turn at ``nm``: Turvey's ``V·H·dl`` summed, his constant carried by ``λ^-2.1``."""
    return _TURVEY_RAD_A * (_TURVEY_NM / nm) ** _TURVEY_POWER_OF_NM * _h_summed()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: water filling the coil at 10 A, crossed
    filters, one pass, and what the case changes."""
    out: dict[str, float | str] = {
        "sample": "water",
        "length_m": _COLUMN_M,
        "current_a": _AMPERES,
        "analyser_deg": 90.0,
        "light": "line",
        "nm": _SODIUM_NM,
        "passes": 1.0,
    }
    out.update(values)
    return out


def _engine(**values: float | str) -> engine.FaradayFigures:
    """The engine's figures for the case's setting."""
    s = _setting(**values)
    return engine.figures(
        engine.Setup(
            sample=str(s["sample"]),
            length_m=float(s["length_m"]),
            current_a=float(s["current_a"]),
            analyser_deg=float(s["analyser_deg"]),
            light=str(s["light"]),
            nm=float(s["nm"]),
            passes=int(s["passes"]),
        )
    )


CASES: tuple[Case, ...] = (
    Case(
        key="turvey",
        unit="°",
        # 3.98 µrad/A times the 27,604 A of H summed over the column (92 % of the 30,000 ampere-turns): 6.30°.
        expected=lambda: math.degrees(_TURVEY_RAD_A * _h_summed()),
        measured=lambda: _engine(nm=_TURVEY_NM).rotation_deg,
        # The midpoint sum's error, 1.4·10⁻¹¹ with 200,000 slices, is far below this.
        tolerance=1e-8,
        sources=(_TURVEY_V, _TURVEY_WATER, _VOJNA_PATH, _SOLENOID),
        setting=_setting(nm=_TURVEY_NM),
    ),
    Case(
        key="malus",
        unit="",
        # Turned by 7.58° at 589 nm: cos²(90° − 7.58°) = sin² 7.58° = 1.74 % of the light comes through.
        expected=lambda: math.cos(math.radians(90.0) - _turn_rad(_SODIUM_NM)) ** 2,
        measured=lambda: _engine().brightness,
        tolerance=1e-8,
        sources=(_MALUS, _JAIN_MALUS, _TURVEY_POWER),
        setting=_setting(),
    ),
    Case(
        key="garnet",
        unit="rad/(T·m)",
        # Vojna et al.'s fit at 633 nm, 130.58, against their table's 130.6; negative, as Wikipedia gives TGG's.
        expected=lambda: _TGG_633,
        measured=lambda: -_engine(sample="garnet", length_m=0.02, nm=633.0).verdet,
        # Half a unit in the table's last digit: 0.05 in 130.6.
        tolerance=4e-4,
        sources=(_VOJNA_FIT, _VOJNA_TGG, _TGG_SIGN),
        setting=_setting(sample="garnet", length_m=0.02, nm=633.0),
    ),
    Case(
        key="there_and_back",
        unit="°",
        # 7.58° there and 7.58° back, the same way round: 15.15°.
        expected=lambda: 2 * math.degrees(_turn_rad(_SODIUM_NM)),
        measured=lambda: _engine(passes=2.0).rotation_deg,
        tolerance=1e-8,
        sources=(_DOUBLES, _FARADAY_BACK, _ISOLATOR),
        setting=_setting(passes=2.0),
    ),
    Case(
        key="heavy_glass",
        unit="",
        # Faraday's heavy glass in place of the water, the same length and current: six times the turn.
        expected=lambda: _HEAVY,
        measured=lambda: _engine(sample="heavy").rotation_deg / _engine().rotation_deg,
        tolerance=1e-12,
        sources=(_FARADAY_TABLE,),
        setting=_setting(sample="heavy"),
    ),
    Case(
        key="blue",
        unit="",
        # Blue at 450 nm against Turvey's red at 643.3 nm: (643.3/450)² = 2.04 by Jain et al.'s λ⁻², 2.12 by λ^-2.1.
        expected=lambda: (_TURVEY_NM / 450.0) ** 2,
        measured=lambda: _engine(nm=450.0).rotation_deg / _engine(nm=_TURVEY_NM).rotation_deg,
        # Turvey's survey and Jain et al.'s fit part by (643.3/450)^0.1 − 1 = 3.6 % at 450 nm.
        tolerance=0.05,
        sources=(_JAIN_POWER, _TURVEY_POWER),
        setting=_setting(nm=450.0),
    ),
)
