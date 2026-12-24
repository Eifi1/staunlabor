"""The current that steps aside, checked: the voltage of a copper and of a zinc foil against
their maker's instructions; copper's count of electrons against EPFL's table; the voltage of
n-germanium and the holes of p-germanium against PHYWE's measurements; and the speed in
p-germanium (derived) by another road, the mobility and the voltage along the crystal.

Read on 2026-12-24: OpenStax, "University Physics", volume 2, §11.6; PHYWE's instructions for
the carrier boards 11803 (copper) and 11804 (zinc), scanned by the ENS de Lyon, and its
experiments P2530101 and P2530201 on germanium; EPFL's laboratory notes H6; Wikipedia's "Hall
effect", "Drift velocity", "Electron hole" and "Hall-effect sensor". Not read: PHYWE's own
experiment on the two metals (P2530300), whose copy answered with a web page.

The copper board's sheet prints its foil's thickness as "18 mm". It calls it a "thin copper
strip" and the zinc one's is 25 µm, so it is read here as 18 µm; 18 mm would give a thousandth
of the voltage the same sheet names.

The two readings on germanium are of the very crystals the page's coefficients come from, so
they show that the page reckons right, not that every such crystal gives them. The foils'
voltages and the table are of different houses, and lie 10 and 32 % apart.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hall_effect as engine

_P = "PHYWE, “Hall effect in p-germanium”, P2530101 (TEP 5.3.01-01), task 4"
_P_URL = "https://dlf.ug.edu.pl/wp-content/uploads/2014/03/Hall-pGe.pdf"

_COPPER = Source(
    cite="PHYWE, “Hall Effect, copper, support plate 11803.00”, operating instructions, §§2.2 and 3 (scan, ENS de Lyon)",
    url="https://physique.ens-lyon.fr/sites/default/files/materiel-physique-notices/N064-032.pdf",
    quote="To generate a 10 μV Hall voltage, a magnetic flux density of about 250 mT and a control current of about 12 A "
    "are required. … Thickness of the copper sample 18 mm [sic, for µm]",
)
_ZINC = Source(
    cite="PHYWE, “Hall effect of zinc, carrier board 11804.01”, operating instructions, §§1, 2.2 and 3 (scan, ENS de Lyon)",
    url="https://physique.ens-lyon.fr/sites/default/files/materiel-physique-notices/N064-033.pdf",
    quote="the polarity of the Hall voltage generated corresponds to a conducting mechanism based on positive charge "
    "carriers (abnormal Hall effect). … A magnetic flux density of about 300 mT and a base current of approx. 12 A are "
    "necessary to generate a Hall voltage of 7 μV. … Thickness of the zinc sample 25 µm",
)
_TABLE = Source(
    cite="EPFL, Section de physique, “H6. Hall Effect”, laboratory notes, table on p. H6-4",
    url="https://www.epfl.ch/schools/sb/sph/wp-content/uploads/H6_Hall_effect.pdf",
    quote="Material … RH … 10⁻¹⁰ m³ C⁻¹ … Number of charge carriers … 10²⁹ m⁻³ … Cu … -0.540 … 1.1 … Zn … +0.33 … 1.9",
)
_FORMULA = Source(
    cite="Wikipedia, “Hall effect”, § Theory",
    url="https://en.wikipedia.org/wiki/Hall_effect",
    quote="Rearranging the relation then gives V_H = R_H·I_x·B_z/d.",
)
_N = Source(
    cite="PHYWE, “Hall effect in n-germanium”, P2530201 (TEP 5.3.02-01), task 4",
    url="https://dlf.ug.edu.pl/wp-content/uploads/2014/03/Hall-nGe.pdf",
    quote="gives the slope b = 0.144 VT⁻¹, with the standard deviation sb + 0.004 VT⁻¹. … Thus, if the thickness of "
    "specimen d = 1 · 10⁻³ m and I = 0.030 A … These values are usually given a negative sign in the case of electron "
    "conduction.",
)
_HOLES = Source(
    cite=_P,
    url=_P_URL,
    quote="Using the value of the elementary charge e = 1.602 · 10⁻¹⁹ As we obtain p = 14.9 · 10²⁰ m⁻³.",
)
_MOBILITY = Source(
    cite=_P,
    url=_P_URL,
    quote="l = 0.02 m, R₀ = 35.0 Ω, A = 1 · 10⁻⁵ m² … Using the measurements given above, we get: "
    "μH = (0.238 ± 0.005) m²/Vs.",
)
_DRIFT = Source(
    cite="Wikipedia, “Drift velocity”",
    url="https://en.wikipedia.org/wiki/Drift_velocity",
    quote="u=μE, where u is drift velocity, μ is the material's electron mobility, and E is the electric field.",
)


def _setup(strip: str, field_mt: float) -> engine.Setup:
    """A strip as it is sold, with its usual current."""
    sold = engine.STRIPS[strip]
    return engine.Setup(strip, sold.usual_a, field_mt, sold.thickness_um)


def _setting(strip: str, field_mt: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    s = _setup(strip, field_mt)
    return {
        "strip": s.strip,
        "current_a": s.current_a,
        "field_mt": s.field_mt,
        "thickness_um": s.thickness_um,
    }


def _shown(strip: str, field_mt: float = 250.0) -> engine.HallFigures:
    return engine.figures(_setup(strip, field_mt))


CASES: tuple[Case, ...] = (
    Case(
        key="copper_foil",
        unit="µV",
        # "a 10 μV Hall voltage", carried by negative charges, so the upper edge is negative.
        expected=lambda: -10.0,
        measured=lambda: _shown("copper").voltage_v * 1e6,
        # The sheet says "about" of field and current, and its coefficient is not the table's.
        tolerance=0.12,
        sources=(_COPPER, _TABLE),
        setting=_setting("copper", 250.0),
    ),
    Case(
        key="zinc_foil",
        unit="µV",
        expected=lambda: 7.0,
        measured=lambda: _shown("zinc", 300.0).voltage_v * 1e6,
        # The maker's round numbers mean a coefficient of 0.49e-10 m³/C, half as much again as the table's 0.33e-10.
        tolerance=0.35,
        sources=(_ZINC, _TABLE),
        setting=_setting("zinc", 300.0),
    ),
    Case(
        key="copper_carriers",
        unit="10²⁹/m³",
        expected=lambda: 1.1,
        measured=lambda: _shown("copper").carriers_m3 / 1e29,
        # The table's 1.1 is cut to two digits: 1/(0.540e-10 · e) is 1.156.
        tolerance=0.06,
        sources=(_TABLE,),
        setting=_setting("copper", 250.0),
    ),
    Case(
        key="n_volts",
        unit="mV",
        # 0.144 V/T · 0.3 T = 43.2 mV, negative for electrons.
        expected=lambda: -0.144 * 0.3 * 1000,
        measured=lambda: _shown("n_germanium", 300.0).voltage_v * 1000,
        tolerance=1e-9,
        sources=(_N, _FORMULA),
        setting=_setting("n_germanium", 300.0),
    ),
    Case(
        key="p_holes",
        unit="10²⁰/m³",
        expected=lambda: 14.9,
        measured=lambda: _shown("p_germanium").carriers_m3 / 1e20,
        # PHYWE cuts 14.97 to 14.9.
        tolerance=6e-3,
        sources=(_HOLES,),
        setting=_setting("p_germanium", 250.0),
    ),
    Case(
        key="p_drift",
        unit="m/s",
        # 0.030 A · 35.0 Ω over 0.02 m are 52.5 V/m; times 0.238 m²/(V·s): 12.495 m/s.
        expected=lambda: 0.238 * 0.030 * 35.0 / 0.02,
        measured=lambda: _shown("p_germanium").drift_m_s,
        # The mobility is rounded to three digits: 0.0005/0.238.
        tolerance=2.1e-3,
        sources=(_MOBILITY, _DRIFT),
        derived=True,
        setting=_setting("p_germanium", 250.0),
    ),
)
