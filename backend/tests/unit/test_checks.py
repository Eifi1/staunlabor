"""The exhibits' checks: every limiting case within its tolerance, every source
one a reader can open, and a fingerprint that moves with the code and only
with it."""

from __future__ import annotations

from collections.abc import Callable

import pytest

from staunlabor.domain import checks
from staunlabor.domain.checks import _code

CASES = [(exhibit, case.key) for exhibit in checks.exhibits() for case in checks.cases(exhibit)]


@pytest.fixture
def result_of(check_results: Callable[[str], tuple[checks.Result, ...]]) -> Callable[[str, str], checks.Result]:
    """One case's result, its exhibit computed once in this worker (conftest.py)."""

    def find(exhibit: str, key: str) -> checks.Result:
        (found,) = [r for r in check_results(exhibit) if r.key == key]
        return found

    return find


@pytest.mark.parametrize(("exhibit", "key"), CASES)
def test_the_engine_meets_every_limiting_case_within_its_tolerance(
    result_of: Callable[[str, str], checks.Result], exhibit: str, key: str
) -> None:
    result = result_of(exhibit, key)
    assert result.deviation <= result.tolerance, (
        f"{exhibit}.{key}: {result.measured} against {result.expected}, off by {result.deviation:.2e}"
    )


def test_the_exhibits_with_checks_are_these() -> None:
    assert checks.exhibits() == (
        "aberration",
        "acoustic",
        "adder",
        "afterimage",
        "airbag",
        "album",
        "ammonia",
        "analemma",
        "antibody",
        "ants",
        "arch",
        "arcs",
        "areas",
        "asteroid",
        "atomclock",
        "aurora",
        "avalanche",
        "babble",
        "ballistic",
        "balloon",
        "balmer",
        "bandit",
        "barcode",
        "baseisolation",
        "bat",
        "bayestest",
        "beam",
        "beats",
        "bell",
        "benford",
        "betadecay",
        "bicycle",
        "billiards",
        "bimetal",
        "binding",
        "bird",
        "birthday",
        "blackhole",
        "blindspot",
        "blocks",
        "boatlift",
        "boatwalk",
        "bone",
        "boom",
        "boomerang",
        "bottles",
        "bounce",
        "bow",
        "bowedstring",
        "bragg",
        "brakes",
        "breath",
        "bridges",
        "brownian",
        "browning",
        "bubbles",
        "bucket",
        "buckling",
        "buffer",
        "bungee",
        "cabbage",
        "caesar",
        "cage",
        "camera",
        "candle",
        "cannon",
        "capstan",
        "carbon",
        "cartpole",
        "cat",
        "catalyst",
        "catseye",
        "caustic",
        "cellar",
        "cepheid",
        "chain",
        "chair",
        "changeblind",
        "chaos",
        "cherenkov",
        "chill",
        "chimneydraft",
        "chimneyfall",
        "chirp",
        "chladni",
        "chocolate",
        "choice",
        "chromatography",
        "churchbell",
        "circuit",
        "clarinet",
        "claycooler",
        "climbingrope",
        "cloak",
        "cloud",
        "clutch",
        "cochlea",
        "cocktail",
        "codon",
        "coffee",
        "coffeespill",
        "coil",
        "coins",
        "colourblind",
        "comet",
        "compass",
        "compost",
        "compton",
        "concrete",
        "condensate",
        "cone",
        "conics",
        "consonance",
        "contact",
        "convection",
        "conway",
        "copier",
        "copies",
        "core",
        "coriolis",
        "couette",
        "countercurrent",
        "countersteer",
        "coupled",
        "cradle",
        "crane",
        "crater",
        "cricket",
        "crown",
        "cruising",
        "crystalgrow",
        "cueball",
        "curie",
        "curling",
        "cylinder",
        "dam",
        "damper",
        "dance",
        "darkadapt",
        "darkmatter",
        "darkroom",
        "daylength",
        "decay",
        "decibel",
        "defib",
        "depth",
        "descent",
        "diaper",
        "dice",
        "differential",
        "dilemma",
        "disc",
        "disk",
        "diver",
        "domains",
        "dome",
        "dominoes",
        "doors",
        "doppler",
        "dose",
        "drain",
        "drift",
        "drum",
        "dunes",
        "dyecolour",
        "echo",
        "eclipse",
        "editdistance",
        "egg",
        "eggcatch",
        "electrolysis",
        "electronmicroscope",
        "electrons",
        "elephant",
        "engine",
        "entangled",
        "entropy",
        "enzyme",
        "epicycles",
        "epidemic",
        "eratosthenes",
        "escapement",
        "explorer",
        "eye",
        "eyesteps",
        "faraday",
        "feel",
        "ferrofluid",
        "film",
        "fireflame",
        "firefly",
        "firehose",
        "flamecolour",
        "flashlag",
        "flicker",
        "flock",
        "fluorescence",
        "fluteholes",
        "flutter",
        "flywheel",
        "fmradio",
        "foehn",
        "fogmirror",
        "folding",
        "foodenergy",
        "footbridge",
        "forceplate",
        "forearm",
        "forest",
        "forks",
        "foucault",
        "fourcolours",
        "fovea",
        "freekick",
        "frisbee",
        "front",
        "fuelcell",
        "fundy",
        "fusion",
        "galton",
        "gears",
        "gecko",
        "geiger",
        "geostation",
        "geyser",
        "girder",
        "glacier",
        "glass",
        "glow",
        "glowstick",
        "goggles",
        "goldfoil",
        "golfball",
        "gomboc",
        "governor",
        "gps",
        "graphite",
        "gravitypendulum",
        "greenhouse",
        "grover",
        "guess",
        "gyrocompass",
        "gyroscope",
        "haircurl",
        "hall",
        "halving",
        "hammer",
        "hamming",
        "hanoi",
        "harmonograph",
        "hawaii",
        "heart",
        "heatpack",
        "heatpipe",
        "heatpump",
        "heatshield",
        "helicopter",
        "helium",
        "heliumvoice",
        "hermann",
        "hologram",
        "homopolar",
        "honeycomb",
        "hose",
        "hotspot",
        "hourglass",
        "hover",
        "hubble",
        "hulahoop",
        "hybrid",
        "ice",
        "iceage",
        "iceberg",
        "igloo",
        "impossible",
        "inductionhob",
        "inductor",
        "ink",
        "inrush",
        "iondrive",
        "iontrap",
        "islands",
        "isomers",
        "jam",
        "jet",
        "jetengine",
        "jump",
        "kaleidoscope",
        "kapitza",
        "kelvin",
        "ketchup",
        "keys",
        "kirkwood",
        "knots",
        "ladder",
        "lagrange",
        "lakefreeze",
        "laser",
        "lasercooling",
        "lasso",
        "launcher",
        "leaf",
        "lechatelier",
        "led",
        "leidenfrost",
        "lensing",
        "leonardo",
        "levitation",
        "libration",
        "lightningrod",
        "lights",
        "lightsail",
        "limescale",
        "linkage",
        "lithium",
        "locate",
        "lock",
        "loop",
        "loudspeaker",
        "lows",
        "lung",
        "machbands",
        "magdeburg",
        "magiceye",
        "maglev",
        "mains",
        "mapleseed",
        "mars",
        "mask",
        "masking",
        "massspec",
        "matching",
        "maxwell",
        "maze",
        "meander",
        "mercury",
        "metamer",
        "meteor",
        "metronomes",
        "microwave",
        "mill",
        "millikan",
        "mirage",
        "mirrormolecule",
        "misjudge",
        "missingtone",
        "mobile",
        "mobius",
        "moire",
        "molecules",
        "moon",
        "moonbrake",
        "moonlanding",
        "moth",
        "mountain",
        "mozart",
        "mri",
        "muon",
        "muscle",
        "neckercube",
        "needle",
        "nerve",
        "neutrino",
        "nightdark",
        "nightsound",
        "nim",
        "noisewall",
        "oceanacid",
        "oilfilm",
        "oklo",
        "oloid",
        "orbit",
        "orbitals",
        "osmosis",
        "overhang",
        "oximeter",
        "oxygen",
        "ozone",
        "packing",
        "padlock",
        "pagerank",
        "parabola",
        "parachute",
        "parallax",
        "parrondo",
        "peas",
        "pedal",
        "peg",
        "pelton",
        "penguins",
        "penrose",
        "perceptron",
        "periodic",
        "phases",
        "phi",
        "photoeffect",
        "photometer",
        "photonkey",
        "pi",
        "pianostretch",
        "pipes",
        "pisa",
        "pistolshrimp",
        "piston",
        "pixels",
        "planetary",
        "plates",
        "platform",
        "pluck",
        "polarizer",
        "polarwater",
        "polymer",
        "popcorn",
        "positron",
        "powerline",
        "precession",
        "predator",
        "press",
        "pressurecooker",
        "primes",
        "pulfrich",
        "pulleys",
        "pulsar",
        "pumping",
        "pupil",
        "qrcode",
        "quake",
        "quantumdice",
        "quantumdot",
        "quartz",
        "queens",
        "queue",
        "quicksand",
        "race",
        "racket",
        "radio",
        "radiodish",
        "radon",
        "rainbow",
        "raindrop",
        "ram",
        "ramp",
        "rattleback",
        "rcd",
        "reaction",
        "reactionwheel",
        "reactor",
        "redmoon",
        "regression",
        "reservoir",
        "resistance",
        "resonance",
        "retrograde",
        "reverb",
        "rfid",
        "rightangle",
        "rijke",
        "ring",
        "rings",
        "roche",
        "rocket",
        "rollers",
        "rolling",
        "romer",
        "room",
        "ropewalk",
        "rotor",
        "rubber",
        "rubens",
        "ruin",
        "runs",
        "rupert",
        "rust",
        "sail",
        "salesman",
        "saltice",
        "samegrey",
        "sampling",
        "sandpile",
        "scale",
        "scaling",
        "seasons",
        "seats",
        "secretary",
        "seismometer",
        "sevendigits",
        "sewing",
        "shadows",
        "shares",
        "shepard",
        "shielding",
        "ship",
        "shipgyro",
        "shockabsorber",
        "shower",
        "shrew",
        "silence",
        "silo",
        "singingsand",
        "sinking",
        "siphon",
        "siren",
        "sky",
        "sleep",
        "slingshot",
        "slinky",
        "slits",
        "slot",
        "smoke",
        "smokealarm",
        "snake",
        "snowflake",
        "soap",
        "soda",
        "sodium",
        "softener",
        "solar",
        "solder",
        "sorting",
        "soundbeam",
        "soundlift",
        "souprace",
        "spaceelevator",
        "spacejunk",
        "spar",
        "spark",
        "sphere",
        "spin",
        "spindryer",
        "spinner",
        "spiralpass",
        "spring",
        "stack",
        "staging",
        "stairs",
        "standup",
        "starlife",
        "steel",
        "still",
        "stirling",
        "stm",
        "stone",
        "stoneskip",
        "straingauge",
        "strider",
        "string",
        "strobe",
        "stroop",
        "sugarlight",
        "sundial",
        "sunflower",
        "sunspots",
        "superconductor",
        "superglue",
        "surface",
        "surfer",
        "suspension",
        "sweetspot",
        "swell",
        "swivel",
        "table",
        "tablecloth",
        "tapping",
        "teacup",
        "telescope",
        "temperament",
        "tensegrity",
        "tension",
        "terrella",
        "theremin",
        "thermal",
        "thermalbridge",
        "thermos",
        "thunder",
        "ticking",
        "tides",
        "tiles",
        "timbre",
        "tippe",
        "titration",
        "tornado",
        "touch",
        "towershape",
        "transformer",
        "transistor",
        "transit",
        "trapezoid",
        "trebuchet",
        "tree",
        "treewind",
        "triangles",
        "truss",
        "tsunami",
        "tugofwar",
        "tuningfork",
        "tunnel",
        "turing",
        "twinkle",
        "twist",
        "twopoint",
        "twoways",
        "ultrasound",
        "uncertainty",
        "unstir",
        "vacuum",
        "vessel",
        "vessels",
        "vformation",
        "vinyl",
        "voltaic",
        "vortex",
        "vote",
        "vowels",
        "vulcanise",
        "waggle",
        "wander",
        "washboard",
        "waterfall",
        "waterwheel",
        "wave",
        "weber",
        "weightless",
        "well",
        "wellwater",
        "wetbulb",
        "whalesong",
        "wheels",
        "whipcrack",
        "whirl",
        "whisper",
        "whitedwarf",
        "whitering",
        "window",
        "windturbine",
        "wing",
        "wire",
        "wobble",
        "worldmap",
        "xraytube",
        "xylophone",
        "yeast",
        "yoyo",
        "zebra",
        "zip",
        "zircon",
    )
    assert [c.key for c in checks.cases("sphere")][:3] == ["small_swing", "hollow_ball", "wide_swing"]


def test_every_case_names_at_least_one_source_a_reader_can_open() -> None:
    for exhibit in checks.exhibits():
        keys = [case.key for case in checks.cases(exhibit)]
        assert len(keys) == len(set(keys)), exhibit
        for case in checks.cases(exhibit):
            assert case.sources, case.key
            for source in case.sources:
                assert source.url.startswith("https://"), source.url
                assert source.cite and source.quote, case.key


def test_a_rolling_ball_swings_at_5_7_of_gravity_not_as_a_sliding_one(
    result_of: Callable[[str, str], checks.Result],
) -> None:
    # Sliding, the default sphere's bob would swing at √(g/ρ)/2π = 1.175 Hz.
    assert result_of("sphere", "small_swing").measured == pytest.approx(0.9928, abs=1e-4)


def test_wheelers_formula_as_printed_lies_0_28_percent_under_the_engines_si_form(
    result_of: Callable[[str, str], checks.Result],
) -> None:
    result = result_of("coil", "wheeler")
    assert result.measured == pytest.approx(118.13, abs=0.01)
    assert result.expected == pytest.approx(117.80, abs=0.01)


def test_the_small_angle_rule_overshoots_the_second_eyes_gap_by_1_7_percent(
    result_of: Callable[[str, str], checks.Result],
) -> None:
    result = result_of("chair", "second_eye")
    assert result.measured == pytest.approx(6.56, abs=0.01)
    assert result.deviation == pytest.approx(0.017, abs=0.001)


def test_any_wheel_with_the_same_tap_and_brake_turns_at_the_same_rate() -> None:
    """The waterwheel's case says so: its equations hold σ, ρ and K, nothing else."""
    from staunlabor.domain.checks import waterwheel
    from staunlabor.domain.experiments import waterwheel as engine

    w = engine.WaterWheel()
    assert waterwheel._wheel_hand_rpm(w, 12.0, radius_m=1.3, brake_nms=0.2) == pytest.approx(
        waterwheel._wheel_hand_rpm(w, 12.0), rel=1e-12
    )


def test_the_wave_at_a_third_of_its_cycle_is_farther_out_than_a_cosine_would_put_it(
    result_of: Callable[[str, str], checks.Result],
) -> None:
    # The case's words: a cosine would give half of 15° there, cos(2π/3)·15° = −7.5°.
    assert -7.6 < result_of("wave", "third").measured < -7.5


def test_unknown_exhibits_have_no_checks() -> None:
    # A name that is no exhibit: once every exhibit has its cases, none is left
    # without.
    with pytest.raises(ValueError, match="no checks"):
        checks.cases("orrery")
    with pytest.raises(ValueError, match="no checks"):
        checks.fingerprint("orrery")


def test_a_fingerprint_is_the_same_twice_and_differs_between_exhibits() -> None:
    prints = {exhibit: checks.fingerprint(exhibit) for exhibit in checks.exhibits()}
    assert prints == {exhibit: checks.fingerprint(exhibit) for exhibit in checks.exhibits()}
    assert len(set(prints.values())) == len(prints)
    assert all(len(p) == 64 for p in prints.values())


def test_a_reworded_docstring_or_comment_keeps_the_fingerprint_a_changed_number_does_not() -> None:
    source = 'def f(x):\n    """Twice x."""\n    return 2 * x  # doubled\n'
    reworded = 'def f(x):\n    """Two times x, said otherwise."""\n    # a new comment\n    return 2 * x\n'
    changed = 'def f(x):\n    """Twice x."""\n    return 3 * x\n'
    assert _code(source) == _code(reworded)
    assert _code(source) != _code(changed)


def test_a_helper_the_checks_share_moves_the_fingerprint_of_every_exhibit_using_it(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # A shared module under checks/ is code a verdict stands on: changing it
    # must uncheck the exhibits whose cases import it, as an engine helper does.
    real = checks._source
    helper = {"code": "def k(x):\n    return x\n"}

    def source(module: str) -> str:
        if module == "staunlabor.domain.checks._hand":
            return helper["code"]
        if module == "staunlabor.domain.checks.wave":
            return real(module) + "\nfrom ._hand import k\n"
        return real(module)

    monkeypatch.setattr(checks, "_source", source)
    wave, chair = checks.fingerprint("wave"), checks.fingerprint("chair")
    helper["code"] = "def k(x):\n    return 2 * x\n"
    assert checks.fingerprint("wave") != wave
    assert checks.fingerprint("chair") == chair


def test_the_checks_own_hand_formulas_are_in_the_fingerprint_of_every_exhibit_whose_cases_use_them(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # checks/_hand.py is real now: gravity, the elliptic sums and the halving
    # that 24 check modules import. Touching it must uncheck them, not chair.
    real = checks._source
    before = {exhibit: checks.fingerprint(exhibit) for exhibit in ("peg", "wave", "beats", "chair")}

    def source(module: str) -> str:
        text = real(module)
        return text + "\nSUM_STEPS = 20001\n" if module == "staunlabor.domain.checks._hand" else text

    monkeypatch.setattr(checks, "_source", source)
    assert checks.fingerprint("peg") != before["peg"]
    assert checks.fingerprint("wave") != before["wave"]
    assert checks.fingerprint("beats") != before["beats"]
    assert checks.fingerprint("chair") == before["chair"]


def test_a_change_to_the_pendulum_s_physics_no_longer_unchecks_the_exhibits_that_only_step(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # The stepping moved to numerics.py and gravity to constants.py: the
    # pendulum's own AGM reaches the pendulum wave and the harmonograph, and
    # no longer the fifteen exhibits that imported it for G or rk4.
    real = checks._source
    before = {exhibit: checks.fingerprint(exhibit) for exhibit in ("wave", "harmonograph", "chaos", "well", "arch")}

    def source(module: str) -> str:
        text = real(module)
        return text + "\n_AGM_TOLERANCE = 2e-15\n" if module == "staunlabor.domain.experiments.pendulum" else text

    monkeypatch.setattr(checks, "_source", source)
    assert checks.fingerprint("wave") != before["wave"]
    assert checks.fingerprint("harmonograph") != before["harmonograph"]
    for exhibit in ("chaos", "well", "arch"):
        assert checks.fingerprint(exhibit) == before[exhibit]


def test_the_dataclasses_a_check_imports_are_no_module_of_its_fingerprint() -> None:
    text = "from staunlabor.domain.checks import Case, Source\nfrom . import coupled\nfrom ._hand import k\n"
    assert checks._imports(text, "staunlabor.domain.checks") == {
        "staunlabor.domain.checks.coupled",
        "staunlabor.domain.checks._hand",
    }
    engine = "from staunlabor.domain.experiments import pendulum\nfrom .sphere import G\nimport math\n"
    assert checks._imports(engine, "staunlabor.domain.experiments") == {
        "staunlabor.domain.experiments.pendulum",
        "staunlabor.domain.experiments.sphere",
    }
