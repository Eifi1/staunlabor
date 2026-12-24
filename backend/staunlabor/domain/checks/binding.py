"""Why the sun shines, checked: the energy of the sun's helium, of the helium that becomes
carbon, and of a split uranium nucleus, each against a published figure; the most tightly
bound nucleus; the drop's formula for iron worked by hand; and the mass the sun loses.

The masses are AME2020's (``nuclide_masses.py``); the figures they are held to come from
sources that did not reckon with this table. For the uranium the pieces are English Wikipedia's
own example, strontium-95 and xenon-139 with two loose neutrons, at the end of their decays; the
figure beside it is the mean over all the ways uranium-235 splits, so they may differ a little.
The expected values are written out by hand, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import binding_energy as engine

_CHAIN = Source(
    cite="Wikipedia, “Proton–proton chain”, §The p–p I branch",
    url="https://en.wikipedia.org/wiki/Proton%E2%80%93proton_chain",
    quote="The complete chain releases a net energy of 26.732 MeV but 2.2% of this energy (0.59 MeV) is lost to the "
    "neutrinos that are produced.",
)
_MASSES = Source(
    cite="M. Wang, W. J. Huang, F. G. Kondev, G. Audi, S. Naimi, “The AME 2020 atomic mass evaluation (II)”, Chinese "
    "Physics C 45, 030003 (2021), file mass_1.mas20",
    url="https://www-nds.iaea.org/amdc/ame2020/mass_1.mas20.txt",
    quote="MASS EXCESS (keV) … 1 H 7288.971064 … 4 He 2424.91587 … 12 C 0.0 … 62 Ni -66746.440",
)
_TRIPLE = Source(
    cite="Wikipedia, “Triple-alpha process”, §In stars",
    url="https://en.wikipedia.org/wiki/Triple-alpha_process",
    quote="The net energy release of the process is 7.274 MeV.",
)
_NICKEL = Source(
    cite="Wikipedia, “Nickel-62”, §Properties",
    url="https://en.wikipedia.org/wiki/Nickel-62",
    quote="It has the highest binding energy per nucleon of any known nuclide (8.7945 MeV).",
)
_FORMULA = Source(
    cite="Wikipedia, “Semi-empirical mass formula”, §Formula, §Pairing term",
    url="https://en.wikipedia.org/wiki/Semi-empirical_mass_formula",
    quote="E_\\text{B} = a_\\text{V} A - a_\\text{S} A^{2/3} - a_\\text{C} \\frac{Z(Z - 1)}{A^{1/3}} - a_\\text{A} "
    "\\frac{(N - Z)^2} A \\pm \\delta(N, Z). … \\delta_0 = a_\\text{P} A^{-1/2}",
)
_FIT = Source(
    cite="Wikipedia, “Semi-empirical mass formula”, §Calculating coefficients, table, column “Least-squares fit (1)”",
    url="https://en.wikipedia.org/wiki/Semi-empirical_mass_formula",
    quote="MeV … 15.8 … 18.3 … 0.714 … 23.2 … 12 … −1/2",
)
_SPLIT = Source(
    cite="Wikipedia, “Nuclear fission”, §Physical overview, §§Nuclear reaction",
    url="https://en.wikipedia.org/wiki/Nuclear_fission",
    quote="{}^{235}\\mathrm{U} + \\mathrm{n} \\longrightarrow {}^{236}\\mathrm{U}^{*} \\longrightarrow "
    "{}^{95}\\mathrm{Sr} + {}^{139}\\mathrm{Xe} + 2\\ \\mathrm{n} + 180\\ \\mathrm{MeV}",
)
_FISSION = Source(
    cite="Wikipedia, “Nuclear fission”, §Physical overview, §§Output",
    url="https://en.wikipedia.org/wiki/Nuclear_fission",
    quote="When a uranium nucleus fissions into two daughter nuclei fragments, about 0.1 percent of the mass of the "
    "uranium nucleus appears as the fission energy of ~200 MeV. For uranium-235 (total mean fission energy 202.79 MeV)",
)
_LIGHT = Source(
    cite="E. E. Mamajek et al., “IAU 2015 Resolution B3 on Recommended Nominal Conversion Constants for Selected "
    "Solar and Planetary Properties”",
    url="https://arxiv.org/abs/1510.07674",
    quote="3.828 × 10^26 W",
)
_LOSS = Source(
    cite="Wikipedia, “Sun”, §Core",
    url="https://en.wikipedia.org/wiki/Sun",
    quote="Fusing four free protons (hydrogen nuclei) into a single alpha particle (helium nucleus) releases around "
    "0.7% of the fused mass as energy, so the Sun releases energy at the mass–energy conversion rate of 4.26 billion "
    "kg/s (which requires 600 billion kg of hydrogen)",
)


def _iron_drop() -> float:
    """The formula for iron-56, 26 protons and 30 neutrons, over its 56 nucleons."""
    volume = 15.8 * 56
    surface = 18.3 * 56 ** (2 / 3)
    repulsion = 0.714 * 26 * 25 / 56 ** (1 / 3)
    unequal = 23.2 * (30 - 26) ** 2 / 56
    pairs = 12 / 56**0.5
    return (volume - surface - repulsion - unequal + pairs) / 56


def _setting(nucleons: int, pieces: int, way: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"nucleons": float(nucleons), "pieces": float(pieces), "way": way}


CASES: tuple[Case, ...] = (
    Case(
        key="helium",
        unit="MeV",
        expected=lambda: 26.732,
        measured=lambda: engine.figures(engine.Nuclei(4, 4, "join")).energy_mev,
        # 26.7310 against the source's five figures, 0.004 % apart.
        tolerance=1e-3,
        sources=(_CHAIN, _MASSES),
        setting=_setting(4, 4, "join"),
    ),
    Case(
        key="carbon",
        unit="MeV",
        expected=lambda: 7.274,
        measured=lambda: engine.figures(engine.Nuclei(12, 3, "join")).energy_mev,
        # 7.2747: the source cuts off the last figure.
        tolerance=1e-3,
        sources=(_TRIPLE, _MASSES),
        setting=_setting(12, 3, "join"),
    ),
    Case(
        key="nickel",
        unit="MeV",
        expected=lambda: 8.7945,
        # The highest of all the table's nuclei, whichever that is.
        measured=lambda: max(engine.bound_mev(a) for a in range(1, engine.MOST + 1)),
        # 8.79456: the source cuts off the last figure.
        tolerance=1e-4,
        sources=(_NICKEL, _MASSES),
        setting=_setting(62, 2, "split"),
    ),
    Case(
        key="drop",
        unit="MeV",
        expected=_iron_drop,
        measured=lambda: engine.drop_mev(56, 26),
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_FORMULA, _FIT),
        setting={},
    ),
    Case(
        key="uranium",
        unit="MeV",
        expected=lambda: 202.79,
        # The example's pieces at the end of their decays: lanthanum-139 and molybdenum-95, two neutrons loose.
        measured=lambda: engine.fission_mev(236, 139, 95),
        # One way to split against the mean of all; the pieces common in a reactor give 193 to 203.
        tolerance=0.05,
        sources=(_FISSION, _SPLIT, _MASSES),
        setting={},
    ),
    Case(
        key="sun",
        unit="kg/s",
        expected=lambda: 4.26e9,
        measured=engine.sun_loss_kg_s,
        # The source's three figures: half a unit in the last is 0.12 %.
        tolerance=2e-3,
        sources=(_LOSS, _LIGHT),
        setting={},
    ),
)
