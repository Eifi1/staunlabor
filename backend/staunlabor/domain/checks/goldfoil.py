"""The gold leaf, checked: Rutherford's own table of angles, on the path the page draws;
how near a head-on alpha gets to gold, against English Wikipedia's 27 fm; the most a
gold atom of evenly spread charge can turn an alpha at its rim, against Wikipedia's 0.02°;
Geiger and Marsden's counts at 15° against those at 150°, and the share they measured on
a small screen at 45°; and the largest ball of charge that sends an alpha back (derived
from Rutherford's potential of an evenly charged ball).

Rutherford 1911 and Geiger and Marsden 1913 were read as transcriptions at chemteam.info,
whose formulas are partly pictures; Rutherford's potential is quoted from Wikipedia, which
writes it out. The papers' numbers are written out here again, never taken from the engine;
the expected values are worked by hand from the sources' formulas. What is measured is the
engine: its Runge-Kutta path, and the functions behind the page's figures.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rutherford_scattering as engine

_URL_1911 = "https://www.chemteam.info/Chem-History/Rutherford-1911/Rutherford-1911.html"
_URL_1913 = "https://www.chemteam.info/Chem-History/GeigerMarsden-1913/GeigerMarsden-1913.html"
_URL_EN = "https://en.wikipedia.org/wiki/Rutherford_scattering_experiments"
_CITE_1913 = "H. Geiger, E. Marsden, “The Laws of Deflexion of α Particles through Large Angles”, Phil. Mag. 25 (1913)"

_TABLE = Source(
    cite="E. Rutherford, “The Scattering of α and β Particles by Matter and the Structure of the Atom”, "
    "Phil. Mag. 21 (1911), p. 673 (transcribed at chemteam.info)",
    url=_URL_1911,
    quote="cot θ / 2 = (2p / b) … This gives the angle of deviation of the particle in terms of b, and the "
    "perpendicular distance of the direction of projection from the centre of the atom. For illustration, the angle "
    "of deviation φ for different values of p / b are shown in the following table: -- p / b: 10, 5, 2, 1, 0.5, 0.25, "
    "0.125; φ: 5°.7, 11°.4, 28°, 53°, 90°, 127°, 152°",
)
_NEAREST = Source(
    cite="Wikipedia, “Rutherford scattering experiments”, §Maximum nuclear size estimate",
    url=_URL_EN,
    quote="m (mass) = 6.64424×10⁻²⁷ kg … qa (for the alpha particle) = 2 × 1.6×10⁻¹⁹ C = 3.2×10⁻¹⁹ C, qg (for gold) = "
    "79 × 1.6×10⁻¹⁹ C = 1.27×10⁻¹⁷ C, v (initial velocity) = 2×10⁷ m/s (for this example) … Substituting these in gives "
    "the value of about 2.7×10⁻¹⁴ m, or 27 fm. (The true radius is about 7.3 fm.)",
)
_RIM = Source(
    cite="Wikipedia, “Rutherford scattering experiments”, §Partial deflection by the positive sphere",
    url=_URL_EN,
    quote="R = radius of the gold atom = 1.44×10⁻¹⁰ m, v = speed of the alpha particle = 1.53×10⁷ m/s, m = mass of the "
    "alpha particle = 6.64×10⁻²⁷ kg, k = Coulomb constant = 8.987×10⁹ N·m²/C², θ₂ = 2 arctan(k qa qg/(m v² R)) ≈ 0.02 "
    "degrees. This shows that the largest possible deflection will be very small, to the point that the path of the "
    "alpha particle passing through the positive sphere of a gold atom is almost a straight line.",
)
_ANGLES = Source(
    cite=f"{_CITE_1913}, Table II and p. 610–611 (transcribed at chemteam.info)",
    url=_URL_1913,
    quote="Angle of deflexion 150 … Gold: Number of scintillations, N 33.1 … 15 … 132000 … The deviations are somewhat "
    "systematic, the ratio increasing with decreasing angle. However, any slight asymmetry in the apparatus and other "
    "causes would affect the results in a systematic way so that, … considering the enormous variation in the numbers "
    "scattered particles, from 1 to 250,000, the deviations from constancy of the ratio are probably well within the "
    "experimental error.",
)
_SUMMARY = Source(
    cite=f"{_CITE_1913}, Summary (1), p. 623 (transcribed at chemteam.info)",
    url=_URL_1913,
    quote="The number of a particles emerging from a scattering foil at an angle f with the original beam varies as "
    "1/sin^4f / 2, when the a particles are counted on a definite area at a constant distance from the foil.",
)
_SCREEN = Source(
    cite=f"{_CITE_1913}, p. 622–623 (transcribed at chemteam.info)",
    url=_URL_1913,
    quote="Quantitative experiments show that the fraction of particles of Ra C, which is scattered through an angle of "
    "45° by a gold foil of 1 mm. air equivalent (2.1 x 10^-5 cm.), is 3.7 x 10^-7 when the scattered particles are "
    "counted on a screen of 1 sq. mm. area placed at a distance of 1 cm. from the scattering foil. … This result is "
    "probably correct to 20 percent",
)
_RADIUM_C = Source(
    cite="Wikipedia, “Decay chain”, §Uranium series",
    url="https://en.wikipedia.org/wiki/Decay_chain",
    quote="214Po, RaC′, Radium C′, α, 163.5 μs, 7.833 [MeV]",
)
_POTENTIAL = Source(
    cite="Wikipedia, “Rutherford scattering experiments”, §Maximum nuclear size estimate, after Rutherford 1911, p. 671",
    url=_URL_EN,
    quote="Rutherford's 1911 paper started with a slightly different formula suitable for head-on collision with a "
    "sphere of positive charge: ½mv² = NeE·(1/b − 3/(2R) + b²/(2R³))",
)

#: The sources' numbers, written out again.
_E = 1.602176634e-19
_K = 8.9875517923e9
_MEV = 1e6 * _E
_GOLD = 79
#: The energies of the two speeds that Wikipedia takes, ½mv², in MeV.
_FAST_MEV = 0.5 * 6.64424e-27 * 2e7**2 / _MEV
_SLOW_MEV = 0.5 * 6.64e-27 * 1.53e7**2 / _MEV
_RADIUM_C_MEV = 7.833 * 210 / 214


def _stop_fm(energy_mev: float) -> float:
    """``k·2e·Ze/E``: where a head-on alpha stops before gold's charge."""
    return _K * 2 * _GOLD * _E * _E / (energy_mev * _MEV) * 1e15


#: A quarter of Rutherford's b beside the middle, at the page's 7.7 MeV; and the aim turned by 45°.
_QUARTER_FM = _stop_fm(7.7) / 4
_AIM_45_FM = _stop_fm(_RADIUM_C_MEV) / (2 * math.tan(math.pi / 8))


def _halves(energy_mev: float) -> float:
    """The ball's radius at which the alpha's energy just reaches the potential energy at its
    middle, by halving: ``k·2Ze²·(3/(2R))``, the terms of the ball in Rutherford's formula."""
    small, large = 1.0, 1000.0
    for _ in range(80):
        mid = (small + large) / 2
        top_mev = _K * 2 * _GOLD * _E * _E * 3 / (2 * mid * 1e-15) / _MEV
        small, large = (mid, large) if top_mev > energy_mev else (small, mid)
    return (small + large) / 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's gold leaf and alphas, the charge in the
    nucleus, and what the case changes."""
    out: dict[str, float | str] = {
        "element": "gold",
        "energy_mev": 7.7,
        "aim_fm": 30.0,
        "charge": "nucleus",
        "ball_fm": 60.0,
        "leaf_um": 0.4,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="°",
        # p/b = 0.25: Rutherford's 127°.
        expected=lambda: 127.0,
        measured=lambda: engine.track(engine.Shot(aim_fm=_QUARTER_FM)).deflection_deg,
        # His table is in whole degrees: half a degree in 127.
        tolerance=0.004,
        sources=(_TABLE,),
        setting=_setting(aim_fm=_QUARTER_FM),
    ),
    Case(
        key="nearest",
        unit="fm",
        # 8.98755e9 · 2 · 79 · (1.602177e-19)² / (½ · 6.64424e-27 · (2e7)²) = 27.43 fm: "about … 27 fm".
        expected=lambda: 27.0,
        measured=lambda: engine.nearest_fm(0.0, engine.head_on_fm(_GOLD, _FAST_MEV), engine.nucleus_fm("gold")),
        # Two digits in the source: half a femtometre in 27.
        tolerance=0.0186,
        sources=(_NEAREST,),
        setting=_setting(energy_mev=_FAST_MEV, aim_fm=0.0),
    ),
    Case(
        key="soft",
        unit="°",
        # 2·arctan(k·2e·79e/(m·v²·R)) = 0.01866°: the source's "≈ 0.02 degrees".
        expected=lambda: math.degrees(2 * math.atan(_stop_fm(_SLOW_MEV) / 2 / 144_000)),
        measured=lambda: engine.deflection_deg(144_000.0, engine.head_on_fm(_GOLD, _SLOW_MEV), 144_000.0),
        # The same formula with the constants of another table: digits only.
        tolerance=1e-6,
        sources=(_RIM,),
        setting=_setting(energy_mev=_SLOW_MEV, charge="atom"),
    ),
    Case(
        key="counts",
        unit="",
        # 132,000 at 15° over 33.1 at 150°: 3988, where the law has 2999.
        expected=lambda: 132_000 / 33.1,
        measured=lambda: engine.law(15.0) / engine.law(150.0),
        # A measurement over a factor of 4000; their ratio N·sin⁴ runs from 27.5 to 39.6.
        tolerance=0.3,
        sources=(_ANGLES, _SUMMARY),
        setting=_setting(aim_fm=_stop_fm(7.7) / (2 * math.tan(math.radians(75)))),
    ),
    Case(
        key="screen",
        unit="",
        # Measured: 3.7e-7 on 1 mm² a centimetre away; the law with gold's 79 charges has 3.16e-7.
        expected=lambda: 3.7e-7,
        measured=lambda: engine.on_screen(engine.Shot(energy_mev=_RADIUM_C_MEV, leaf_um=0.21), 45.0, 1.0, 10.0),
        # They give the charge drawn from it to 20 %; the count goes with its square, 40 %.
        tolerance=0.4,
        sources=(_SCREEN, _RADIUM_C),
        setting=_setting(energy_mev=_RADIUM_C_MEV, leaf_um=0.21, aim_fm=_AIM_45_FM),
    ),
    Case(
        key="ball",
        unit="fm",
        # 7.7 MeV = k·2·79·e²·3/(2S): S = 44.32 fm.
        expected=lambda: _halves(7.7),
        measured=lambda: engine.figures(engine.Shot(charge="ball", ball_fm=44.0)).largest_fm,
        # The same constants in other digits.
        tolerance=1e-6,
        sources=(_POTENTIAL,),
        setting=_setting(charge="ball", ball_fm=44.0, aim_fm=0.0),
        derived=True,
    ),
)
