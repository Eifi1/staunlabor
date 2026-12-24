"""The zinc that gives itself up (the page ``rust``): a scratched steel sheet under a
drop of water, bare, coated with zinc or with tin.

Iron rusts because oxygen in the water takes up electrons, ``O₂ + 2H₂O + 4e⁻ → 4OH⁻``,
and a metal has to give them: ``Fe → Fe²⁺ + 2e⁻`` or ``Zn → Zn²⁺ + 2e⁻``. The sheet
conducts, so the metal that gives need not be where the oxygen takes.

**The oxygen** (:func:`limit_a_m2`). A still film passes only so much:
``i_O = 4·F·D·c/d``, the same on every wetted spot, whatever the metal. The numbers and
the model's build are those of N. Okada, K. Nishihara and M. Matsumoto, "Numerical
Analysis Study for Corrosion Near Cut Edge of Galvanized Sheet" (Nippon Steel &
Sumitomo Metal Technical Report 120 (2018) 60): there too the oxygen's flux sets the
cathode's current and Tafel's equation the anode's.

**The metals** (:func:`given_a_m2`). ``i = i₀·exp(α·n·F·(E − E₀)/(R·T))`` with the
report's fits in 5 % salt water for zinc and steel, and as ``E₀`` the potential each shows
alone in sea water. So zinc, 0.35 V lower, gives at a potential at which iron gives
hardly any. Tin is taken as a mere cathode whose current fades to naught at its own
potential in sea water (:data:`COATS`).

**The drop** (:func:`solve`). Sheet and coat are one conductor; along the drop the water
is not. The metal's potential against the water next to it, ``E(x)``, obeys
``κ·d·E″ = i(E) − i_O``, no current through the drop's rim: a balance in
:data:`CELLS` cells from the scratch's middle to the rim, solved by Newton's method with
a tridiagonal sweep. From a start above the answer it comes down monotonously, since the
currents rise with ``E`` and bend upwards.

**What is lost** (:func:`depth_m`): Faraday's law. In air, and not under a standing drop,
a zinc coat lasts by the measured loss (:func:`air_years`).

**What it leaves out.** The rust and the zinc's own skin, which slow both; the ions that
dissolve and make the water conduct better, so in rain and tap water the zinc's reach
comes out short; that the drop's rim gets more oxygen than its middle (Evans's drop); the
hydrogen; the shape the losses eat. The salt water's fits are used for rain and tap water
too. The drop's depth and the sheet's thickness are chosen.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOL_K = 8.31446261815324
FARADAY_C_MOL = 96_485.33212331
#: 25 °C.
WATER_K = 298.15
YEAR_S = 365.25 * 86_400
DAY_S = 86_400

#: Dissolved oxygen: its diffusion (m²/s) and, by the report's formula at 25 °C, mol/m³.
OXYGEN_M2_S = 1.9e-9
OXYGEN_MOL_M3 = 1000 * 8.18e-2 * math.exp(-1.92e-2 * WATER_K)
OXYGEN_ELECTRONS = 4
ELECTRONS = 2

#: The drop across and deep, m; the zinc coat and the sheet, m.
DROP_M = 0.020
DEPTH_M = 0.001
COAT_M = 85e-6
SHEET_M = 0.5e-3

#: What the sheet wears.
COATS = ("none", "zinc", "tin")
#: Potentials alone in sea water, V: zinc and steel against the calomel electrode; the
#: source of tin's names no reference electrode, so that one is less certain.
OWN_V = {"iron": -0.65, "zinc": -1.0, "tin": -0.32}
#: The report's fits in 5 % salt water: A/m² at the metal's own potential, and α.
OWN_A_M2 = {"iron": 0.18, "zinc": 0.25}
ALPHA = {"iron": 0.38, "zinc": 1.2, "tin": 0.5}
#: Grams a mole and kg/m³.
MOLAR_G = {"iron": 55.845, "zinc": 65.38}
DENSITY_KG_M3 = {"iron": 7874.0, "zinc": 7140.0}

#: What the drop is, and how it conducts, S/m.
WATERS = ("rain", "tap", "sea")
CONDUCTS_S_M = {"rain": 0.0008, "tap": 0.05, "sea": 4.8}

#: What zinc loses in the open, g/m² a year (Empa: all stations today), and steel on the Chaumont.
AIR_ZINC_G_M2 = 7.0
AIR_STEEL_G_M2 = 30.0

#: The iron counts as protected while its fastest spot loses less than this share of bare iron's.
PROTECTED = 0.01

LEAST_SCRATCH_MM = 0.5
MOST_SCRATCH_MM = 16.0
MOST_DAYS = 365.0
#: Cells from the scratch's middle to the rim, and Newton's steps and end, V.
CELLS = 200
NEWTON_MOST = 200
NEWTON_END_V = 1e-12


@dataclass(frozen=True)
class Sheet:
    """The page's start: a zinc coat with a scratch of 2 mm under a drop of tap water."""

    coat: str = "zinc"
    water: str = "tap"
    scratch_mm: float = 2.0
    #: How long it has been wet.
    days: float = 0.0

    def __post_init__(self) -> None:
        if self.coat not in COATS:
            raise ValueError(f"the coat is one of {', '.join(COATS)}")
        if self.water not in WATERS:
            raise ValueError(f"the water is one of {', '.join(WATERS)}")
        if not (math.isfinite(self.scratch_mm) and LEAST_SCRATCH_MM <= self.scratch_mm <= MOST_SCRATCH_MM):
            raise ValueError(f"the scratch is {LEAST_SCRATCH_MM} to {MOST_SCRATCH_MM:.0f} mm wide")
        if not (math.isfinite(self.days) and 0 <= self.days <= MOST_DAYS):
            raise ValueError(f"the sheet is wet for 0 to {MOST_DAYS:.0f} days")


def limit_a_m2() -> float:
    """``i_O = 4·F·D·c/d``: what the oxygen through the still drop can take."""
    return OXYGEN_ELECTRONS * FARADAY_C_MOL * OXYGEN_M2_S * OXYGEN_MOL_M3 / DEPTH_M


def steep_per_v(metal: str) -> float:
    """``α·n·F/(R·T)``: how steeply a metal's current grows with the potential."""
    return ALPHA[metal] * ELECTRONS * FARADAY_C_MOL / (GAS_J_MOL_K * WATER_K)


def given_a_m2(metal: str, potential_v: float) -> float:
    """Tafel's equation: the current a metal gives at a potential. For tin it is what
    its oxygen no longer takes, which is all of it at tin's own potential."""
    own = limit_a_m2() if metal == "tin" else OWN_A_M2[metal]
    return own * math.exp(steep_per_v(metal) * (potential_v - OWN_V[metal]))


def alone_v(metal: str) -> float:
    """Where a metal alone in the drop comes to rest: it gives what the oxygen takes."""
    if metal == "tin":
        return OWN_V["tin"]
    return OWN_V[metal] + math.log(limit_a_m2() / OWN_A_M2[metal]) / steep_per_v(metal)


def depth_m(metal: str, current_a_m2: float, seconds: float) -> float:
    """``i·t·M/(2·F·ρ)``: Faraday's law, the metal gone as a depth."""
    return current_a_m2 * seconds * MOLAR_G[metal] / 1000 / (ELECTRONS * FARADAY_C_MOL * DENSITY_KG_M3[metal])


def bared(scratch_mm: float, k: int) -> float:
    """How much of cell ``k``, counted from the middle, lies in the scratch."""
    return min(1.0, max(0.0, scratch_mm / 2000 / (DROP_M / 2 / CELLS) - k))


def solve(coat: str, water: str, scratch_mm: float) -> list[float]:
    """The potential ``E`` in each cell from the scratch's middle to the drop's rim, V."""
    cell = DROP_M / 2 / CELLS
    link = CONDUCTS_S_M[water] * DEPTH_M / cell**2
    limit = limit_a_m2()
    shares = [1.0 if coat == "none" else bared(scratch_mm, k) for k in range(CELLS)]
    other = "zinc" if coat == "none" else coat
    steep_iron, steep_coat = steep_per_v("iron"), steep_per_v(other)
    potential = [alone_v("tin") if coat == "tin" else alone_v("iron")] * CELLS
    for _ in range(NEWTON_MOST):
        # Thomas's sweep for the step: the matrix has −link beside its diagonal.
        above, step = [0.0] * CELLS, [0.0] * CELLS
        for k, e in enumerate(potential):
            iron = shares[k] * given_a_m2("iron", e)
            coated = (1 - shares[k]) * given_a_m2(other, e)
            left = link if k > 0 else 0.0
            right = link if k < CELLS - 1 else 0.0
            before = potential[k - 1] if k > 0 else e
            after = potential[k + 1] if k < CELLS - 1 else e
            rest = left * (before - e) + right * (after - e) - iron - coated + limit
            pivot = left + right + steep_iron * iron + steep_coat * coated
            if k > 0:
                pivot -= left * above[k - 1]
                rest += left * step[k - 1]
            above[k] = right / pivot
            step[k] = rest / pivot
        for k in range(CELLS - 2, -1, -1):
            step[k] += above[k] * step[k + 1]
        potential = [e + s for e, s in zip(potential, step, strict=True)]
        if max(abs(s) for s in step) < NEWTON_END_V:
            break
    return potential


def reach_m(water: str) -> float:
    """``√(2·κ·d·ΔE/i_O)``: how far from the zinc the water's own resistance lets the
    potential climb to where iron alone rests, if the zinc holds its own at the edge."""
    gap = alone_v("iron") - alone_v("zinc")
    return math.sqrt(2 * CONDUCTS_S_M[water] * DEPTH_M * gap / limit_a_m2())


def middle_share(coat: str, water: str, scratch_mm: float) -> float:
    """The iron's loss in the scratch's middle as a share of bare iron's."""
    return given_a_m2("iron", solve(coat, water, scratch_mm)[0]) / limit_a_m2()


def widest_mm(water: str) -> float | None:
    """The widest scratch in zinc whose iron stays protected; ``None`` when the page's
    widest still is."""
    low, high = 0.0, MOST_SCRATCH_MM
    if middle_share("zinc", water, high) < PROTECTED:
        return None
    for _ in range(30):
        half = (low + high) / 2
        if middle_share("zinc", water, half) < PROTECTED:
            low = half
        else:
            high = half
    return low


def air_years() -> float:
    """How long the zinc coat lasts in the open at today's measured loss."""
    return COAT_M * DENSITY_KG_M3["zinc"] * 1000 / AIR_ZINC_G_M2


def losses(coat: str, scratch_mm: float, potential: list[float]) -> tuple[list[float], list[float]]:
    """The current the iron and the zinc give along the drop, A/m², each cell's the mean
    over its metal within a drop's depth to either side: along a drop the water is taken
    as a thin layer, so finer than its depth the answer means nothing. Naught where the
    metal does not touch the water, and for tin, whose own loss is not computed."""
    near = round(DEPTH_M / (DROP_M / 2 / CELLS))
    shares = [1.0 if coat == "none" else bared(scratch_mm, k) for k in range(CELLS)]
    out: list[list[float]] = []
    for metal, worn in (("iron", shares), ("zinc", [1 - s if coat == "zinc" else 0.0 for s in shares])):
        given = [given_a_m2(metal, e) for e in potential]
        line = [0.0] * CELLS
        for k in range(CELLS):
            if worn[k] > 0:
                span = range(max(0, k - near), min(CELLS, k + near + 1))
                area = sum(worn[j] for j in span)
                line[k] = sum(worn[j] * given[j] for j in span) / area
        out.append(line)
    return out[0], out[1]


@dataclass(frozen=True)
class RustFigures:
    #: What bare iron loses under the same drop, mm in a year.
    bare_mm_year: float
    #: The iron in the scratch where it goes fastest, mm in a year and over bare iron's.
    iron_mm_year: float
    times: float
    #: The iron's loss in the scratch's middle as a share of bare iron's.
    middle_share: float
    #: The zinc at the scratch's edge, where it goes fastest; naught without zinc.
    zinc_mm_year: float
    #: The potential in the scratch's middle and at the drop's rim, V.
    middle_v: float
    rim_v: float
    #: Whether zinc keeps the middle under :data:`PROTECTED`.
    protected: bool
    #: Gone by now where it goes fastest, mm.
    iron_mm: float
    zinc_mm: float
    #: Days until the zinc's edge or the sheet is through; ``None`` if not within the clock.
    ends_days: float | None


def figures(s: Sheet, potential: list[float]) -> RustFigures:
    """The page's numbers for ``s``, whose drop :func:`solve` has answered."""
    limit = limit_a_m2()
    iron_line, zinc_line = losses(s.coat, s.scratch_mm, potential)
    iron, zinc = max(iron_line), max(zinc_line)
    iron_year = 1000 * depth_m("iron", iron, YEAR_S)
    zinc_year = 1000 * depth_m("zinc", zinc, YEAR_S)
    ends = 1000 * SHEET_M / iron_year
    if zinc > 0:
        ends = min(ends, 1000 * COAT_M / zinc_year)
    ends *= YEAR_S / DAY_S
    years = s.days * DAY_S / YEAR_S
    share = given_a_m2("iron", potential[0]) / limit
    return RustFigures(
        bare_mm_year=1000 * depth_m("iron", limit, YEAR_S),
        iron_mm_year=iron_year,
        times=iron / limit,
        middle_share=share,
        zinc_mm_year=zinc_year,
        middle_v=potential[0],
        rim_v=potential[-1],
        protected=s.coat == "zinc" and share < PROTECTED,
        iron_mm=iron_year * years,
        zinc_mm=zinc_year * years,
        ends_days=ends if ends <= MOST_DAYS else None,
    )
