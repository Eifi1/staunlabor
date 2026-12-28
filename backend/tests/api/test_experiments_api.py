"""The experiments over the wire: public, each exhibit's route answering in its
shape with the engine's numbers, the engine's refusals as 400s, and the budget.

The time simulations have no route — the browser runs them — so nothing
here runs a ball or a car; ``tests/unit/test_experiments_browser.py`` holds the
port to the engine instead."""

from __future__ import annotations

import pytest
from httpx import AsyncClient

from staunlabor.domain import experiments as x

pytestmark = pytest.mark.api

API = "/api/v1/experiments"


async def test_the_experiments_need_no_account(client: AsyncClient):
    response = await client.get(f"{API}/defaults")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {
        "aberration",
        "acoustic",
        "activecarbon",
        "adaptivemirror",
        "adder",
        "aeolian",
        "afterimage",
        "airbag",
        "airhockeyspin",
        "airless",
        "album",
        "aluminium",
        "ammonia",
        "analemma",
        "antenna",
        "antibody",
        "antikythera",
        "antimatter",
        "ants",
        "applause",
        "arch",
        "archimedes",
        "arcs",
        "areas",
        "ashcloud",
        "asteroid",
        "atomclock",
        "atomhop",
        "atommilk",
        "attentionblink",
        "aurora",
        "autopilot",
        "avalanche",
        "babble",
        "backspinhoop",
        "badrandom",
        "bakingpowder",
        "ballbearing",
        "ballistic",
        "balloon",
        "balmer",
        "banana",
        "bandgap",
        "bandit",
        "bankedcurve",
        "barberpole",
        "barcode",
        "basaltcolumns",
        "baseisolation",
        "bat",
        "baton",
        "batterycar",
        "bayestest",
        "beam",
        "beats",
        "beerfoam",
        "bell",
        "benford",
        "betadecay",
        "bicycle",
        "bicyclegears",
        "bicyclepump",
        "bikecomputer",
        "bikedynamo",
        "billiards",
        "billionbeats",
        "bimetal",
        "binarycards",
        "binding",
        "bird",
        "birdduet",
        "birdwire",
        "birthday",
        "blackhole",
        "blackout",
        "blindspot",
        "blinkers",
        "blockchain",
        "blocks",
        "bloodflow",
        "bloodtype",
        "boatlift",
        "boatwalk",
        "bolas",
        "boltstretch",
        "bombtest",
        "bonfire",
        "bone",
        "boom",
        "boomerang",
        "bottles",
        "boubakiki",
        "bounce",
        "bow",
        "bowedstring",
        "bowlinghook",
        "bragg",
        "brakes",
        "brazilnut",
        "breath",
        "bridges",
        "brokenline",
        "brownian",
        "browning",
        "bubblecolours",
        "bubbleraft",
        "bubbles",
        "bucket",
        "buckling",
        "buckywave",
        "buffer",
        "bullroarer",
        "bungee",
        "buswait",
        "butterflyeffect",
        "cabbage",
        "cableecho",
        "cablereel",
        "cablestay",
        "caesar",
        "cage",
        "camera",
        "camouflage",
        "candle",
        "candlepower",
        "candlesync",
        "canedge",
        "cannon",
        "capstan",
        "capturefish",
        "carballoon",
        "carbon",
        "carbondioxide",
        "cardanjoint",
        "cardhouse",
        "carpet",
        "cartpole",
        "cat",
        "catalyst",
        "catseye",
        "causality",
        "caustic",
        "cdrainbow",
        "cellar",
        "cellsize",
        "centrifuge",
        "cepheid",
        "chain",
        "chairoplane",
        "chalksqueak",
        "chandler",
        "changeblind",
        "chaos",
        "chaosgame",
        "chemgarden",
        "cherenkov",
        "chill",
        "chilli",
        "chimneydraft",
        "chimneyfall",
        "chimneyspiral",
        "chirp",
        "chladni",
        "chocolate",
        "choice",
        "chromatography",
        "churchbell",
        "cicadas",
        "circuit",
        "clarinet",
        "claycooler",
        "climbingrope",
        "clingballoon",
        "cloak",
        "clothesline",
        "cloud",
        "cloudcharge",
        "cloudform",
        "corridor",
        "evensexes",
        "firewheel",
        "granitefountain",
        "clutch",
        "coastline",
        "cochlea",
        "cocktail",
        "codon",
        "coffee",
        "coffeering",
        "coffeespill",
        "coil",
        "collider",
        "coins",
        "colourblind",
        "comet",
        "compass",
        "compost",
        "compton",
        "concerthall",
        "concrete",
        "condensate",
        "condensing",
        "cone",
        "conics",
        "consonance",
        "contact",
        "contrail",
        "contrastchart",
        "convection",
        "conveyor",
        "conway",
        "coolingfins",
        "coolingtower",
        "coolroof",
        "copier",
        "copies",
        "core",
        "coriolis",
        "corkpop",
        "corrugated",
        "cosmicglow",
        "couette",
        "countatoms",
        "countercurrent",
        "countersteer",
        "coupled",
        "cradle",
        "crane",
        "crater",
        "creakingdoor",
        "cricket",
        "crowding",
        "crown",
        "cruising",
        "crust",
        "crystalgrow",
        "cueball",
        "cupphone",
        "curie",
        "curling",
        "curvedtrack",
        "cutdiamond",
        "diabolo",
        "doorhandle",
        "drawers",
        "gaslimits",
        "cycloidpendulum",
        "cyclotron",
        "cylinder",
        "dam",
        "dambreak",
        "damper",
        "dance",
        "dancingpair",
        "darkadapt",
        "darkmatter",
        "darkroom",
        "databump",
        "daylength",
        "deadball",
        "deathspiral",
        "decaf",
        "decay",
        "decaychain",
        "decibel",
        "defib",
        "delayedrover",
        "depth",
        "descent",
        "despin",
        "diamond",
        "diaper",
        "dice",
        "didgeridoo",
        "differential",
        "dilemma",
        "dimmer",
        "disc",
        "discusthrow",
        "distantthunder",
        "disk",
        "diver",
        "dizzy",
        "dnathread",
        "docking",
        "domains",
        "dome",
        "dominoes",
        "doorbell",
        "doorcloser",
        "doors",
        "doorviewer",
        "doppler",
        "dose",
        "dough",
        "downjacket",
        "drain",
        "drake",
        "dram",
        "drift",
        "driftillusion",
        "drone",
        "dropjet",
        "drum",
        "dryice",
        "dtmf",
        "dunes",
        "dustcyclone",
        "dyecolour",
        "earbones",
        "earpop",
        "earthbulge",
        "easter",
        "ebbinghaus",
        "fishbladder",
        "fleajump",
        "crackedglass",
        "craneload",
        "hairraiser",
        "lidar",
        "buttress",
        "blocktower",
        "lightcogwheel",
        "longjump",
        "loopingpendulum",
        "movingtrain",
        "musicbox",
        "polereversal",
        "venusphases",
        "password",
        "pegboard",
        "percolate",
        "perioddoubling",
        "newtonprism",
        "hashing",
        "quorum",
        "revolvingdoor",
        "shakerfeed",
        "shortestnet",
        "randomparking",
        "randomplayer",
        "retainingwall",
        "rulercompass",
        "screwthread",
        "shotput",
        "spirograph",
        "swingingmasses",
        "firewalk",
        "tumbledryer",
        "valleyfog",
        "morpho",
        "voronoi",
        "wholewords",
        "winterrange",
        "vocalfolds",
        "goldenratio",
        "ecg",
        "echo",
        "echosounder",
        "eclipse",
        "edgedetect",
        "editdistance",
        "egg",
        "eggcatch",
        "eggspin",
        "eggstrength",
        "eggwhite",
        "eightrules",
        "einsteindehaas",
        "electriceel",
        "electricfence",
        "electrolysis",
        "electromagnet",
        "electronmicroscope",
        "electrons",
        "electroplating",
        "elephant",
        "elephantcall",
        "elnino",
        "emptyforce",
        "engine",
        "enigma",
        "entangled",
        "entropy",
        "enzyme",
        "epicycles",
        "epidemic",
        "equalloud",
        "eratosthenes",
        "escapement",
        "escalator",
        "eulersolid",
        "exitcrowd",
        "expandingspace",
        "explorer",
        "eye",
        "eyejump",
        "eyesteps",
        "fallingapple",
        "fallinglight",
        "falseclimb",
        "fanboat",
        "faraday",
        "faradaywaves",
        "fastestslide",
        "feel",
        "feedbackhowl",
        "fermisea",
        "ferrofluid",
        "film",
        "findred",
        "fingerball",
        "fingerprint",
        "fireflame",
        "firefly",
        "firehose",
        "fireworks",
        "firstgirl",
        "firstnumber",
        "flag",
        "flamecolour",
        "flamefridge",
        "flashcharge",
        "flashlag",
        "flashmemory",
        "flettner",
        "flicker",
        "flock",
        "fluorescence",
        "flush",
        "fluteholes",
        "flutter",
        "flytrap",
        "flywheel",
        "fmradio",
        "foehn",
        "fogmirror",
        "folding",
        "followinggaze",
        "foodenergy",
        "footbridge",
        "forceplate",
        "forearm",
        "forecast",
        "forest",
        "forgetting",
        "forks",
        "foucault",
        "fourcolours",
        "fourdegrees",
        "fovea",
        "fpu",
        "franckhertz",
        "freekick",
        "freereturn",
        "freethrow",
        "frets",
        "fridgeopen",
        "friendsfriends",
        "frisbee",
        "front",
        "fuelcell",
        "fundy",
        "fuse",
        "fusion",
        "galaxyspiral",
        "galton",
        "gammaspec",
        "gasgenerator",
        "gasspeeds",
        "gasthermometer",
        "gaussgun",
        "headon",
        "gears",
        "gecko",
        "geiger",
        "geostation",
        "geyser",
        "giantatom",
        "giantswing",
        "girder",
        "glacier",
        "glancecount",
        "glass",
        "glassbreak",
        "glassfibre",
        "glassmaking",
        "glasstear",
        "glory",
        "glow",
        "glowstick",
        "glugging",
        "goggles",
        "goldfoil",
        "goldilocks",
        "goldorigin",
        "golfball",
        "golfswing",
        "gomboc",
        "gong",
        "governor",
        "gps",
        "graphene",
        "graphite",
        "gravitypendulum",
        "gravitytunnel",
        "greenflash",
        "greenhouse",
        "greenleaf",
        "greystrip",
        "groupwave",
        "grover",
        "guess",
        "guitarpickup",
        "gunshot",
        "gyrocar",
        "gyrocompass",
        "gyroscope",
        "hailstone",
        "heavywall",
        "vanishingdots",
        "haircurl",
        "hall",
        "halfmoon",
        "halo",
        "halving",
        "hammer",
        "hammernail",
        "hammerthrow",
        "hamming",
        "handwarmer",
        "hanoi",
        "harddisk",
        "harmonograph",
        "hattile",
        "hawaii",
        "hearingage",
        "heart",
        "heatpack",
        "heatpipe",
        "heatpump",
        "heatshield",
        "heavywater",
        "helicopter",
        "helium",
        "heliumvoice",
        "herdimmunity",
        "hermann",
        "hibernate",
        "hiddenplanet",
        "highestmountain",
        "highjump",
        "hollowwire",
        "hologram",
        "homopolar",
        "honeycoil",
        "honeycomb",
        "horsecart",
        "hose",
        "hotspot",
        "hourglass",
        "hover",
        "hubble",
        "hulahoop",
        "hummingbird",
        "hundredflood",
        "hundredprisoners",
        "hurricane",
        "hybrid",
        "hydrogenline",
        "hydrogenstore",
        "hydrometer",
        "ice",
        "iceage",
        "iceberg",
        "icecream",
        "igloo",
        "ignition",
        "illusorytriangle",
        "impactodds",
        "implant",
        "impossible",
        "indigo",
        "inductionhob",
        "inductor",
        "ink",
        "inkthread",
        "inrush",
        "invisibleink",
        "io",
        "iodineclock",
        "iondrive",
        "iontrap",
        "ionwind",
        "islands",
        "isomers",
        "jam",
        "jelly",
        "jet",
        "jetengine",
        "jetlag",
        "juggling",
        "jump",
        "jumpoff",
        "kaleidoscope",
        "kapitza",
        "karate",
        "kelvin",
        "ketchup",
        "kettlesong",
        "kettlewhistle",
        "keys",
        "kidney",
        "kirkwood",
        "kitefly",
        "knothold",
        "knots",
        "knucklecrack",
        "kochisland",
        "krakatoa",
        "ladder",
        "lagrange",
        "lakefreeze",
        "lakeice",
        "landslide",
        "laser",
        "lasercooling",
        "lasso",
        "launcher",
        "lavalamp",
        "layerprint",
        "leaf",
        "leaningcoin",
        "leanoff",
        "leapyear",
        "lechatelier",
        "led",
        "leidenfrost",
        "lensing",
        "leonardo",
        "fourweights",
        "levers",
        "levitation",
        "libration",
        "liftsafety",
        "liftweight",
        "lightmill",
        "lightningrod",
        "lights",
        "lightsail",
        "lighthouse",
        "lightstring",
        "rowingboat",
        "limescale",
        "linkage",
        "liquefaction",
        "liquidnitrogen",
        "lithium",
        "locate",
        "lock",
        "longrail",
        "lookback",
        "loop",
        "lottery",
        "lotus",
        "loudspeaker",
        "lows",
        "lumens",
        "lung",
        "machbands",
        "magdeburg",
        "magiceye",
        "magicmug",
        "magicnuclei",
        "maglev",
        "magnetpendulum",
        "magnetswitch",
        "magnitude",
        "mandelbrot",
        "mains",
        "mapleseed",
        "mars",
        "marsday",
        "mask",
        "masking",
        "massspec",
        "matching",
        "matchstick",
        "maxwell",
        "maxwelldemon",
        "mayonnaise",
        "maze",
        "meander",
        "megaphone",
        "melting",
        "memorywire",
        "mentalrotation",
        "mercury",
        "metaldetector",
        "metamer",
        "meteor",
        "meter_range_a",
        "metronomes",
        "microphone",
        "microscopelimit",
        "microwave",
        "migrationbird",
        "mill",
        "millikan",
        "mirage",
        "mirrormolecule",
        "mirrorswap",
        "misjudge",
        "missingpiece",
        "missingsquare",
        "missingtone",
        "mobile",
        "mobius",
        "moire",
        "molecules",
        "moon",
        "moonbrake",
        "moonface",
        "moonillusion",
        "moonlanding",
        "moonmirror",
        "moonresonance",
        "moseley",
        "moth",
        "motionsilence",
        "motojump",
        "mountain",
        "mousefall",
        "mozart",
        "mpemba",
        "mri",
        "muon",
        "muscle",
        "neckercube",
        "needle",
        "neptune",
        "nerve",
        "neutrino",
        "neutronbrake",
        "neutronstar",
        "nightdark",
        "nightsound",
        "nim",
        "noglare",
        "noisewall",
        "nuclearbattery",
        "numberlock",
        "numbersound",
        "nylonrope",
        "oberth",
        "oceanacid",
        "oceancurrent",
        "oilfilm",
        "oilwave",
        "oklo",
        "ollie",
        "oloid",
        "oneminute",
        "orbit",
        "orbitals",
        "origami",
        "osmosis",
        "outfielder",
        "overhang",
        "overshootdot",
        "overtonesing",
        "oximeter",
        "oxygen",
        "ozone",
        "packing",
        "padlock",
        "pagerank",
        "pairmaking",
        "paperclip",
        "paperplane",
        "papersize",
        "papertowel",
        "parabola",
        "parachute",
        "parallax",
        "parking",
        "parrondo",
        "patina",
        "peas",
        "pedal",
        "peg",
        "peltier",
        "pelton",
        "penguins",
        "penrose",
        "perceptron",
        "perihelion",
        "periodic",
        "permafrost",
        "phases",
        "phi",
        "phonebooks",
        "photochrom",
        "photoeffect",
        "photometer",
        "photonkey",
        "pi",
        "pianoanswers",
        "pianostretch",
        "picketfence",
        "picturenails",
        "piezolighter",
        "pinhole",
        "pipes",
        "pisa",
        "pistolshrimp",
        "piston",
        "pitchfinder",
        "pixels",
        "planeholes",
        "planetary",
        "plasticsort",
        "plates",
        "platform",
        "pluck",
        "pluckpoint",
        "plumbline",
        "pointwalker",
        "poissonrain",
        "polarizer",
        "polarwater",
        "polevault",
        "polling",
        "polymer",
        "popcorn",
        "positron",
        "potlid",
        "powerline",
        "precedence",
        "precession",
        "predator",
        "press",
        "pressurecooker",
        "primes",
        "propeller",
        "protonmass",
        "pulfrich",
        "pulleys",
        "pulsar",
        "pumping",
        "pupil",
        "pythagoras",
        "qrcode",
        "quake",
        "quantumdice",
        "quantumdot",
        "quantumzeno",
        "quartz",
        "queens",
        "queue",
        "quicksand",
        "race",
        "racket",
        "radio",
        "radiodish",
        "radon",
        "railwheel",
        "rainbow",
        "raindrop",
        "rainwindow",
        "ram",
        "ramp",
        "rattleback",
        "rcd",
        "reaction",
        "reactionwheel",
        "reactor",
        "recommender",
        "rectifier",
        "recuperation",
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
        "ringingearth",
        "risingland",
        "riverstones",
        "riverwave",
        "roast",
        "robotarm",
        "roche",
        "rocket",
        "rocketequation",
        "twentytests",
        "rockpaper",
        "howmuchbet",
        "shortestflight",
        "rollers",
        "rolling",
        "rollingshutter",
        "rollingtyre",
        "romer",
        "room",
        "ropeearth",
        "meteorradiant",
        "ropewalk",
        "ropewave",
        "rotor",
        "roundabout",
        "routefinder",
        "rubber",
        "rubblepile",
        "rubens",
        "ruby",
        "ruin",
        "rulerbuzz",
        "packets",
        "sunsetlate",
        "faintsmell",
        "wallrider",
        "warmcity",
        "warmrock",
        "watchbalance",
        "rulerdrop",
        "runs",
        "rupert",
        "rust",
        "sail",
        "salesman",
        "saltice",
        "samegrey",
        "sampling",
        "sandpile",
        "saturnrings",
        "sauna",
        "sauerkraut",
        "scale",
        "scaling",
        "seasalt",
        "seashell",
        "seasons",
        "seats",
        "seawater",
        "secretary",
        "secretshare",
        "seiche",
        "seismometer",
        "settle_s",
        "sevendigits",
        "sewing",
        "sextant",
        "shadows",
        "shares",
        "shepard",
        "shielding",
        "ship",
        "shipgyro",
        "shipwake",
        "shockabsorber",
        "shower",
        "shrew",
        "shunting",
        "silence",
        "silentchain",
        "silo",
        "silver",
        "simpson",
        "singersformant",
        "singingsand",
        "sinking",
        "siphon",
        "siren",
        "sizeweight",
        "skijump",
        "sky",
        "sleep",
        "slingshot",
        "slinky",
        "slipperyice",
        "slipstream",
        "slits",
        "slot",
        "smallvillages",
        "smallworld",
        "smog",
        "smoke",
        "smokealarm",
        "smokefilter",
        "snake",
        "snowball",
        "snowflake",
        "snowshoe",
        "soap",
        "soapboat",
        "soda",
        "sodium",
        "sofa",
        "softener",
        "solar",
        "solarstorm",
        "solder",
        "soliton",
        "somersault",
        "sorting",
        "soundbeam",
        "soundflash",
        "soundlift",
        "souprace",
        "spaceelevator",
        "spacefill",
        "spacegyros",
        "spacejunk",
        "spacethrow",
        "spamfilter",
        "spar",
        "spark",
        "speedyvoice",
        "sphere",
        "spidersilk",
        "spin",
        "spindryer",
        "spinhabitat",
        "spinlaunch",
        "spinner",
        "spinningplate",
        "spinup",
        "spiralpass",
        "splittune",
        "spraycan",
        "spring",
        "sprinkler",
        "squid",
        "squidjet",
        "stack",
        "stackedballs",
        "stadiumwave",
        "staging",
        "staircaseswitch",
        "stairclimb",
        "stairs",
        "stallcurrent",
        "standbypower",
        "standup",
        "starcolour",
        "starcover",
        "starlife",
        "starspectrum",
        "startrails",
        "steamburn",
        "steamlocomotive",
        "steel",
        "steppermotor",
        "stepvoltage",
        "stereo",
        "stethoscope",
        "still",
        "stirling",
        "stm",
        "stone",
        "stoneskip",
        "stoutbubbles",
        "straingauge",
        "streetpainting",
        "strider",
        "string",
        "strobe",
        "stroop",
        "stutterbrake",
        "submarine",
        "sudoku",
        "sugarcurve",
        "sugarlight",
        "sundial",
        "sunflower",
        "sunoven",
        "sunspots",
        "sunsync",
        "superball",
        "supercapacitor",
        "superconductor",
        "supercooling",
        "superglue",
        "superheavy",
        "surface",
        "surfer",
        "suspension",
        "sweetspot",
        "swell",
        "swivel",
        "table",
        "tablecloth",
        "tanker",
        "tapbeads",
        "tapping",
        "stpetersburg",
        "taxinumbers",
        "teacup",
        "teleportation",
        "telescope",
        "temperament",
        "tensegrity",
        "tension",
        "tentpeg",
        "terrella",
        "teslacoil",
        "tesseract",
        "tetherball",
        "thedress",
        "theremin",
        "thermal",
        "thermalbridge",
        "thermocouple",
        "thermos",
        "thirdtone",
        "threeflips",
        "threephase",
        "thunder",
        "ticking",
        "tictactoe",
        "tidalpower",
        "tides",
        "tiles",
        "timbre",
        "timpani",
        "tippe",
        "tiredbattery",
        "titration",
        "toast",
        "tonethroughnoise",
        "topspin",
        "tornado",
        "touch",
        "towershape",
        "trackballs",
        "trampoline",
        "transformer",
        "transistor",
        "transit",
        "trapezoid",
        "trebuchet",
        "tree",
        "treerings",
        "treewind",
        "triangles",
        "trickroping",
        "triplepoint",
        "troxler",
        "trumpet",
        "truss",
        "tsunami",
        "tubelight",
        "tugofwar",
        "tuningfork",
        "tunnel",
        "turing",
        "turnedice",
        "twelvecoins",
        "twinkle",
        "twist",
        "twopoint",
        "twostreams",
        "twotasks",
        "twoways",
        "tyrepressure",
        "ultrasound",
        "uncertainty",
        "unstir",
        "upsidedownface",
        "upwardstem",
        "upwelling",
        "uraniumpellet",
        "vacuum",
        "ventriloquist",
        "vessel",
        "vessels",
        "vformation",
        "vinegaregg",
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
        "waterhammer",
        "waterstrider",
        "waterwheel",
        "wave",
        "wavepower",
        "weber",
        "wedge",
        "weighearth",
        "weighinorbit",
        "weighsun",
        "weightless",
        "well",
        "wellwater",
        "wetbulb",
        "welding",
        "whalesong",
        "wheelbarrow",
        "wheelie",
        "wheels",
        "whichthread",
        "whipcrack",
        "whirl",
        "whisper",
        "whitedwarf",
        "whitering",
        "wifihole",
        "window",
        "windowglass",
        "windturbine",
        "wineglass",
        "wing",
        "wire",
        "wobble",
        "wirelesscharge",
        "woodpecker",
        "wordlist",
        "wordvectors",
        "worldmap",
        "writingdoll",
        "wrongpresent",
        "xraytube",
        "xrayvision",
        "xylophone",
        "yeast",
        "yoyo",
        "zebra",
        "zeeman",
        "zeroknowledge",
        "zip",
        "zipper",
        "zircon",
    }
    assert body["rocket"]["fill"] == 0.5 and body["rocket"]["gauge_pa"] == 400000.0
    assert [ball["diameter_m"] for ball in body["cannon"]["balls"]] == [0.10, 0.07, 0.05]
    assert body["elephant"]["ball"]["diameter_m"] == x.FloatingBall().diameter_m
    assert body["platform"]["body"]["mass_kg"] == x.Body().mass_kg
    assert body["sphere"]["shell_radius_m"] == x.Sphere().shell_radius_m
    assert body["coil"]["coil"]["turns"] == x.Coil().turns
    assert body["coil"]["idle"] == "closed"
    assert body["meter_range_a"] == 0.1
    assert body["harmonograph"]["board"]["phase_deg"] == x.Harmonograph().board.phase_deg
    assert body["cone"]["rails"]["slope_deg"] == x.Rails().slope_deg
    assert body["parabola"]["fill_m"] == x.Vessel().fill_m
    assert body["coupled"]["spring_n_m"] == x.CoupledPendulums().spring_n_m
    assert body["peg"]["peg_depth_m"] == x.PegPendulum().peg_depth_m
    assert body["maxwell"]["shape"] == "disc"
    assert body["chaos"]["length2_m"] == x.DoublePendulum().length2_m
    assert body["kapitza"]["frequency_hz"] == 40.0
    assert body["waterwheel"]["rho"] == x.WaterWheel().rho
    assert body["foucault"]["latitude_deg"] == 47.5
    assert body["coriolis"]["rpm"] == x.Carousel().rpm
    assert body["cradle"]["count"] == 5
    assert body["well"]["k_m2"] == x.Funnel().k_m2
    assert body["resonance"]["lengths_m"] == list(x.ResonanceRack().lengths_m)
    assert body["gyroscope"]["rpm"] == x.GyroWheel().rpm
    assert body["arch"]["shape"] == "semicircle"
    assert body["chladni"]["side_m"] == x.ChladniPlate().side_m
    assert body["levitation"]["top"]["mass_kg"] == x.LevitationTop().mass_kg
    assert body["levitation"]["base"]["outer_radius_m"] == x.LevitationBase().outer_radius_m
    assert body["circuit"]["inductance_h"] == x.Circuit().inductance_h
    assert body["circuit"]["capacitance_f"] == x.Circuit().capacitance_f
    assert body["plates"]["column"]["field_t"] == x.MagnetColumn().field_t
    assert [p["material"] for p in body["plates"]["exhibit"]] == ["copper", "aluminium", "aluminium", "plastic"]
    assert [p["tooth_m"] for p in body["plates"]["exhibit"]] == [0, 0, 0.008, 0]
    assert body["plates"]["plate"]["material"] == x.Plate().material
    assert body["vessel"]["holes_m"] == list(x.DrainingVessel().holes_m)
    assert [b["restitution"] for b in body["bounce"]["balls"]] == [0.95, 0.92]
    assert body["bounce"]["height_m"] == x.EXHIBIT_HEIGHT_M
    assert body["overhang"] == {"blocks": 9, "length_m": x.BLOCK_LENGTH_M, "height_m": x.BLOCK_HEIGHT_M}
    assert body["galton"] == {"rows": 12, "p": 0.5, "balls": 500, "seed": x.GALTON_SEED}
    assert body["needle"] == {"ratio": 1.0, "seed": 1777}
    assert body["film"] == {"radius_m": 0.05, "distance_m": 0.01}
    assert body["diver"]["diver"]["air_m3"] == x.Diver().air_m3 and body["diver"]["depth_m"] == x.Bottle().depth_m
    assert body["ship"] == {
        "hull": {
            "beam_m": 0.2,
            "depth_m": 0.12,
            "length_m": 0.5,
            "mass_kg": 2.0,
            "centre_m": 0.05,
            "gyration_m": 0.07,
        },
        "weight": {"mass_kg": 1.0, "height_m": 0.12},
        "damping_per_s": 0.5,
    }
    assert body["rainbow"] == {
        "glass": {"index": 1.52, "dispersion_nm2": 4200.0},
        "water": {"index": 1.333, "dispersion_nm2": 3140.0},
    }
    assert body["sky"] == {"length_m": 1.0, "radius_m": 0.03, "cloudiness_per_m": 1.5}
    assert body["slits"] == {"spacing_m": 0.25e-3, "width_m": 0.05e-3, "distance_m": 2.0}
    assert body["cage"] == {"radius_m": 1.0, "bars": 12, "field_v_m": 1e5}
    assert body["polarizer"] == {"transmission": 0.76, "extinction": 0.002}
    aluminium = body["contact"]["materials"]["aluminium"]
    assert aluminium == {"conductivity": 225.94, "density": 2698.0, "heat_capacity": 921.0}
    assert (body["contact"]["room_c"], body["contact"]["hand_c"], body["contact"]["cube_m"]) == (21.0, 33.0, 0.03)
    assert body["coffee"] == {
        "coffee_kg": 0.2,
        "milk_kg": 0.05,
        "coffee_c": 90.0,
        "fridge_c": 5.0,
        "room_c": 20.0,
        "wait_s": 600.0,
        "mug_w_k": 0.5,
        "milk_half_s": 1200.0,
        "milk": "fridge",
    }
    assert body["leidenfrost"] == {"leidenfrost_c": 193.0, "radius_m": 0.002, "plate_c": 250.0}
    assert body["jet"] == {"level_m": 0.15, "hole_m": 0.006, "drop_m": 0.4, "index": 1.333}
    assert body["string"] == {
        "length_m": 1.0,
        "tension_n": 3.0,
        "density_kg_m": 0.0005,
        "damping_per_s": 12.0,
        "drive_m": 0.002,
    }
    assert body["metronomes"] == {"count": 5, "board_kg": 0.058, "spread": 0.004, "free": True}
    assert body["beats"] == {
        "fork": {"frequency_hz": 440.0, "prong_kg": 0.02, "decay_s": 6.0},
        "rider": {"mass_kg": 0.001, "position": 0.3},
    }
    assert body["doppler"] == {"speed_m_s": 100 / 3.6, "tone_hz": 440.0, "distance_m": 20.0, "sound_m_s": 343.0}
    assert body["buckling"] == {"length_m": 0.30, "width_m": 0.025, "thickness_m": 0.0008, "youngs_gpa": 200.0}
    assert body["strobe"] == {"rpm": 300.0, "flash_hz": 30.5, "spokes": 6}
    assert body["pulfrich"] == {"length_m": 1.0, "amplitude_m": 0.2, "distance_m": 2.0, "density": 1.0, "eye": "left"}
    assert body["blindspot"] == {"separation_mm": 80.0, "dot_mm": 6.0, "eye": "right"}
    assert body["moire"] == {"period_m": 1e-3, "top_period_m": 1e-3, "angle_deg": 5.0, "x_m": 0.0, "y_m": 0.0}
    stirling = body["stirling"]
    assert (stirling["plate_c"], stirling["room_c"], stirling["phase_deg"]) == (80.0, 20.0, 90.0)
    assert (body["unstir"]["inner_m"], body["unstir"]["outer_m"], body["unstir"]["viscosity_pa_s"]) == (
        0.03,
        0.045,
        1.412,
    )
    assert body["convection"] == {"depth_m": 0.005, "heating_k": 10.0, "oil": "medium", "top": "lid"}
    barrow = {"total_kg": 60.0, "load_m": 0.4, "hands_m": 1.25, "wheel_m": 0.2, "handle_m": 0.6, "kerb_m": 0.05}
    assert body["propeller"] == {"diameter_m": 2.0, "thrust_n": 1000.0, "speed_m_s": 0.0, "density": 1.225}
    howl = {"distance_m": 0.5, "gain_db": 0.0, "angle_deg": 0.0}
    assert body["feedbackhowl"] == {**howl, "pattern": "cardioid", "favourite_hz": 2500.0}
    ice = {"size_mm": 3.0, "graupel_m3": 500.0, "crystals_l": 100.0}
    assert body["cloudcharge"] == {"temp_c": -20.0, "charge_fc": 20.0, **ice}
    ball = {"diameter_m": 1.0, "flow_l_min": 90.0, "push_n": 50.0}
    assert body["granitefountain"] == {**ball, "axis": "level"}
    assert body["treerings"] == {"rings": 120, "overlap": 60, "share_pct": 60, "seed": 7}
    assert body["brokenline"] == {"angle_deg": 45.0, "width": 60.0, "turn_deg": 7.0}
    assert body["basaltcolumns"] == {"material": "lava", "width_m": 0.5, "striae": 0, "seed": 89}
    assert body["corridor"] == {"far_m": 9.0, "index": 0.14}
    fold = {"walls": 20, "angle_deg": 60.0, "span_mm": 200.0}
    assert body["corrugated"] == {**fold, "load_g": 500.0, "grammage": 80.0}
    steam = {"cutoff_pct": 30.0, "pressure_bar": 14.8, "clearance_pct": 11.0}
    assert body["steamlocomotive"] == {**steam, "back_bar": 1.2}
    shell = {"thickness_mm": 0.38, "radius_mm": 18.0, "spot_mm": 1.0}
    assert body["eggstrength"] == {**shell, "way": "stand", "force_n": 10.0, "person_kg": 75.0, "eggs": 24}
    assert body["bullroarer"] == {"arm_rpm": 90.0, "width_mm": 60.0, "cord_mm": 2.5}
    assert body["wheelbarrow"] == {**barrow, "way": "level"}
    tool = {"across": False, "hand_cm": 14.0, "load_cm": 3.5}
    assert body["levers"] == {**tool, "hand_n": 70.0, "way_mm": 8.0}
    assert body["hydrometer"] == {"sugar_g_l": 180.0, "stem_mm": 6.0, "celsius": 20.0}
    machine = {"rotors": "123", "start": "AAA", "cables": 10, "text": "AAAAA"}
    assert body["enigma"] == {**machine, "message": "own", "crib": "KEINEBESONDERENEREIGNISSE", "place": 0}
    assert body["fourweights"] == {"load_kg": 5, "weights": [1, 3, 9, 27], "places": [0, 0, 0, 0]}
    assert body["wheels"] == {"sides": 4, "inradius_m": 0.20}
    assert body["rollers"] == {"shape": "triangle", "width_m": 0.20}
    assert body["slot"] == {"distance_m": 0.10, "slant_deg": 40.0, "thickness_m": 0.02}
    assert body["mirage"] == {
        "focal_m": 0.0806,
        "hole_m": 0.0622,
        "lift_m": 0.0,
        "coin": {"x_m": 0.0, "width_m": 0.023, "raised_m": 0.0},
    }
    assert body["brownian"] == {"radius_um": 0.5, "celsius": 20.0, "seed": 1905}
    assert body["kelvin"] == {
        "drops_per_s": 50.0,
        "gap_m": 0.005,
        "coupling_f": 0.2e-12,
        "can_f": 10e-12,
        "drop_kg": 5e-5,
        "fall_m": 0.3,
    }
    assert body["rubens"] == {
        "length_m": 1.5,
        "gas": "propane",
        "damping_per_s": 40.0,
        "drive_pa": 25.0,
        "gas_pa": 150.0,
    }
    assert body["glass"] == {"radius_m": 0.035, "wall_m": 0.0012, "height_m": 0.09, "liquid_kg_m3": 1000.0}
    assert body["whisper"] == {"diameter_m": 1.6, "depth_m": 0.32, "efficiency": 0.55, "distance_m": 40.0}
    assert body["shepard"] == {"peak_hz": 523.2511306011972, "octaves": 6}
    assert body["rijke"] == {
        "length_m": 0.8,
        "diameter_m": 0.035,
        "air_c": 20.0,
        "losses_per_s": 10.0,
        "grid_m": 0.6,
        "warming_k": 500.0,
    }
    assert body["slinky"] == {"mass_kg": 0.2155, "stiffness_n_m": 0.69, "closed_m": 0.058, "pretension_n": 0.24}
    assert body["lasso"] == {"speed_m_s": 6.0, "density_kg_m": 0.1, "gravity_m_s2": 9.80665, "drag_per_s": 0.1}
    assert body["decay"] == {"dice": 100, "sides": 6, "marked": 1, "seed": 1907}
    assert body["dice"] == {"die": "A", "seed": 1970}
    assert body["snake"] == {"dice": 60, "sides": 6, "starts": [1, 5], "seed": 1975}
    assert body["doors"] == {"doors": 3, "opened": 1, "host": "knows", "seed": 1975}
    assert body["album"] == {"stickers": 680, "packet": 5, "collectors": 1, "price_chf": 1.0, "seed": 2010}
    assert body["guess"] == {"jar": 659, "seed": 1906}
    assert body["caustic"] == {"light": "sun", "from_deg": 180.0, "distance": 1.0, "reflections": 1}
    assert body["kaleidoscope"] == {"angle_deg": 60.0, "block_deg": 20.0, "block_m": 0.2, "eye_deg": 30.0}
    assert body["orbit"] == {"height_m": 200000.0, "speed_m_s": 6000.0}
    assert body["oloid"] == {"shape": "oloid", "radius_m": 0.1}
    assert body["bell"] == {
        "flow_l_min": 5.0,
        "disc_m": 0.03,
        "angle_deg": 0.0,
        "nozzle_m": 0.008,
        "tension_n_m": 0.0728,
        "gravity_m_s2": 9.80665,
    }
    assert body["window"] == {"eye_m": 2.0, "bottom_m": 4.0, "index": 1.333, "dispersion_nm2": 3140.0}
    assert body["disk"] == {"radius_m": 0.0375, "mass_kg": 0.4, "tilt_deg": 10.0}
    assert body["dance"] == {
        "plate_charge_c": 1e-07,
        "radius_m": 0.0015,
        "gap_m": 0.03,
        "held": False,
        "air": True,
        "beads": 25,
        "plate_area_m2": 0.04,
        "foam_kg_m3": 20.0,
        "restitution": 0.5,
    }
    assert body["mozart"] == {"seed": 1787, "bar_s": 0.75}
    assert body["pi"] == {"day": 15, "month": 7, "year": 1970}
    assert body["trapezoid"] == {"width_m": 0.6, "tall_m": 0.4, "taper": 0.5, "distance_m": 1.2, "rpm": 5.0}
    assert body["moon"] == {"gravity_m_s2": 9.80665, "leg_m": 0.9, "speed_m_s": 1.4, "jump_m_s": 1.5}
    assert body["thermal"]["band"] == {"low_m": 8e-6, "high_m": 14e-6}
    assert {name: cup["emissivity"] for name, cup in body["thermal"]["cups"].items()} == {
        "black": 0.9,
        "metal": 0.075,
        "white": 0.9,
        "glass": 0.95,
    }
    assert body["theremin"] == {"coil_h": 1.35e-3, "tank_f": 220e-12, "antenna_f": 12e-12, "hand_m": 0.05, "gap_m": 0.3}
    assert body["egg"] == {"mass_g": 58.0, "start_c": 4.0, "altitude_m": 408.0}
    assert body["ice"] == {"air_c": -10.0, "days": 7.0, "snow_m": 0.0, "wind_w_m2_k": 17.5}
    assert body["hose"]["flow_l_min"] == 40.0 and body["hose"]["hose"]["length_m"] == 1.0
    assert body["ferrofluid"] == {"fluid": "thick", "field_mt": 10.0}
    assert body["buckywave"] == {"thing": "c60", "speed_m_s": 120.0, "spread": 0.17}
    assert body["bubblecolours"] == {"time_s": 40.0, "spot": 0.8, "view_deg": 25.0}
    assert body["fermisea"] == {"metal": "copper", "temperature_k": 300.0, "rule": "exclusion"}
    assert body["giantatom"] == {"level": 90, "jump": 1, "field_v_m": 100.0}
    assert body["mask"] == {"distance_m": 2.0, "hollow": True, "light": "below"}
    assert body["billiards"] == {"cut_deg": 30.0, "tip": 0.4, "speed_m_s": 2.0, "friction": 0.2}
    assert body["birthday"] == {"variant": "pair", "births": "even", "seed": 1939, "people": 0}
    assert body["cloud"]["chamber"] == {
        "side_m": 0.2,
        "height_m": 0.1,
        "top_c": 20.0,
        "plate_c": -30.0,
        "threshold": 3.0,
        "radon_bq_m3": 48.0,
    }
    assert body["cloud"]["descent"]["production_m"] == 15_000.0 and body["cloud"]["descent"]["ground_mev"] == 4_000.0
    assert body["cloud"]["seed"] == 1963
    assert body["couette"] == {
        "inner_radius_m": 0.04,
        "outer_radius_m": 0.05,
        "height_m": 0.3,
        "viscosity_m2_s": 1.0016e-3 / 998.2,
        "inner_rpm": 1.5,
        "outer_rpm": 0.0,
    }
    assert body["vowels"] == {
        "kind": "plates",
        "vowel": "a",
        "temperature_c": 20.0,
        "pitch_hz": 120.0,
        "end": "corrected",
    }
    assert body["penrose"] == {"start": "sun", "steps": 3}
    assert body["tuningfork"] == {
        "length_m": 0.5,
        "thickness_m": 0.04,
        "youngs_pa": 200e9,
        "density_kg_m3": 7900.0,
        "at": 1.0,
        "mallet": "hard",
        "distance_m": 0.05,
        "turn_deg": 0.0,
    }
    assert body["xylophone"] == {
        "length_m": 0.4,
        "thickness_m": 0.02,
        "depth": 0.0,
        "width": 0.6,
        "youngs_pa": 22e9,
        "density_kg_m3": 1025.0,
        "at": 0.5,
        "angle_deg": 3.0,
        "melody": "scale",
    }
    assert body["graphite"] == {"edge_m": 0.005, "floor": "pyrolytic", "ring_m": 0.16}
    assert body["vortex"] == {"diameter_m": 0.02, "speed_m_s": 0.05, "liquid": "water"}
    assert body["magdeburg"] == {
        "diameter_m": 0.5,
        "stroke_l": 2.0,
        "dead_l": 0.02,
        "altitude_m": 0.0,
        "strokes": 0,
        "horses": 8,
        "teams": "two",
    }
    assert body["feel"] == {"volts": 0.0, "skin": "dry", "kind": "ac"}
    assert body["stack"] == {
        "outer_m": 0.032,
        "inner_m": 0.017,
        "thickness_m": 0.006,
        "remanence_t": 0.385,
        "material": "ferrite",
        "rings": 5,
        "push_n": 0.0,
    }
    assert body["hover"] == {
        "diameter_m": 0.06,
        "mass_kg": 0.015,
        "thickness_m": 0.005,
        "supply_pa": 150.0,
        "push_m_s": 1.0,
    }
    assert body["pedal"] == {
        "water_kg": 0.25,
        "start_c": 15.0,
        "heater": True,
        "bulb": False,
        "led": False,
        "rider": "fit",
    }
    assert body["tablecloth"] == {
        "speed_m_s": 1.5,
        "cloth_mu": 0.16,
        "table_mu": 0.4,
        "behind_m": 0.4,
        "edge_m": 0.4,
        "dish": "plate",
    }
    assert body["caesar"] == {"language": "de", "shift": 3, "seed": 1883}
    assert body["wire"] == {
        "left": "copper",
        "right": "stainless",
        "diameter_m": 0.0005,
        "load_kg": 5.0,
        "width_m": 0.1,
    }
    assert body["whirl"] == {"count": 3, "link_m": 0.8, "rpm": 0.0}
    assert body["pupil"] == {"luminance_cd_m2": 1.0, "age_years": 30.0, "field_deg": 60.0, "eyes": 2}
    assert body["hotspot"] == {
        "diameter_m": 1.2,
        "focal_m": 1.0,
        "reflectance": 0.9,
        "power_w": 250.0,
        "face_m": 0.125,
        "distance_m": 3.0,
        "source": "lamp",
        "hand_m": 1.0,
    }
    assert body["conics"] == {"half_angle_deg": 30.0, "tilt_deg": 60.0, "distance_m": 1.0}
    assert body["triangles"] == {
        "lamp_m": 2.0,
        "triangle": "thin",
        "tilt_deg": 0.0,
        "turn_deg": 0.0,
        "distance_m": 1.0,
    }
    assert body["chain"] == {"drop_m": 1.0, "alpha": 0.12, "beta": 0.11, "chain_m": 50.0}
    assert body["drain"] == {"outflow_l_min": 4.0, "swirl_m_s": 0.05, "drain_m": 0.02, "depth_m": 0.5}
    assert body["shares"] == {
        "picture": "heart",
        "scheme": "six",
        "seed": 1994,
        "dx": 44,
        "dy": 0,
        "subpixel_mm": 2.0,
        "distance_m": 1.0,
    }
    assert body["arcs"] == {"head_m": 1.0, "angle_deg": 45.0, "nozzle_m": 0.008, "open_s": 0.1, "valve": "pieces"}
    assert body["ballistic"] == {
        "pendulum": "box",
        "mass_kg": 1.0,
        "length_m": 1.0,
        "ball_kg": 0.0577,
        "speed_m_s": 15.0,
        "face": "soft",
        "restitution": 0.75,
    }
    assert body["rupert"] == {
        "solid": "cube",
        "theta_deg": 45.0,
        "phi_deg": 0.0,
        "copy_theta_deg": 0.0,
        "copy_phi_deg": 0.0,
        "turn_deg": 0.0,
        "shift_x": 0.0,
        "shift_y": 0.0,
    }
    assert body["bubbles"] == {
        "viscosity_mm2_s": 1000.0,
        "first_m": 0.004,
        "second_m": 0.006,
        "delay_s": 10.0,
        "surface": "mobile",
    }
    assert body["jump"] == {
        "flow_l_min": 3.0,
        "nozzle_m": 0.004,
        "fall_m": 0.2,
        "liquid": "water",
        "edge": "open",
        "depth_m": 0.006,
    }
    assert body["faraday"] == {
        "sample": "water",
        "length_m": 0.3,
        "current_a": 10.0,
        "on": False,
        "analyser_deg": 90.0,
        "light": "white",
        "nm": 589.0,
        "passes": 1,
    }
    assert body["rings"] == {
        "light": "sodium",
        "mono_nm": 632.8,
        "glass": "lens",
        "radius_m": 1.0,
        "wedge_um_cm": 2.0,
        "gap": "air",
        "plate": "crown",
        "hollow_um": 0.0,
        "seen": "above",
        "field_mm": 3.0,
    }
    assert body["goggles"] == {"dioptres": 30.0, "distance_m": 2.0, "worn": True, "seed": 1965}
    assert body["spark"] == {
        "gas": "air",
        "gap_m": 0.01,
        "pressure_pa": 101325.0,
        "gamma": 0.01,
        "supply_v": 1000.0,
    }
    assert body["pumping"] == {
        "length_m": 2.0,
        "pull": 0.05,
        "start_deg": 10.0,
        "friction": True,
        "timing_deg": 0.0,
        "hand": "own",
    }
    assert body["loop"] == {"loop_m": 0.15, "ball_m": 0.02, "gap_m": 0.0, "body": "solid", "start_m": 0.36}
    assert body["racket"] == {
        "shape": "racket",
        "length_m": 0.2,
        "width_m": 0.1,
        "thickness_m": 0.04,
        "axis": 2,
        "spin_hz": 2.0,
        "wobble_deg": 3.0,
    }
    assert body["tippe"] == {
        "radius_m": 0.025,
        "mass_kg": 0.015,
        "offset": 0.2,
        "axial": 0.4,
        "ratio": 1.0,
        "friction": 0.3,
        "spin_rad_s": 100.0,
        "tilt_rad": 0.1,
    }
    assert body["blocks"] == {"ratio": 100.0, "speed_m_s": 0.5, "restitution": 1.0}
    assert body["capstan"] == {
        "pair": "climbing",
        "turns": 1.0,
        "mu_static": 0.25,
        "mu_kinetic": 0.23,
        "load_n": 20000.0,
        "hand_n": 200.0,
        "radius_m": 0.15,
    }
    assert body["girder"] == {
        "span_m": 3.0,
        "width_m": 0.2,
        "thickness_m": 0.03,
        "section": "flat",
        "material": "spruce",
        "load_kg": 30.0,
        "at": 0.5,
        "own_weight": True,
    }
    assert body["runs"] == {"tosses": 100, "seed": 1990}
    assert body["bimetal"] == {
        "top": "steel",
        "bottom": "brass",
        "top_m": 0.0005,
        "bottom_m": 0.0005,
        "length_m": 0.1,
        "temp_c": 20.0,
        "gap_m": 0.003,
    }
    assert body["heatpack"] == {"mass_kg": 0.15, "start_c": 20.0, "air_c": 20.0, "wrap_mm": 0.0}
    assert body["vacuum"] == {"pressure_pa": 101325.0, "mount": "foam"}
    assert body["acoustic"] == {
        "frequency_hz": 40000.0,
        "level_db": 150.0,
        "diameter_m": 0.001,
        "material": "eps",
        "temp_c": 20.0,
    }
    assert body["catseye"] == {
        "kind": "mirrors",
        "tilt_deg": 20.0,
        "turn_deg": 0.0,
        "error_arcmin": 0.0,
        "distance_m": 50.0,
        "eye_m": 0.85,
    }
    assert body["stairs"] == {
        "tread_m": 0.262,
        "riser_m": 0.264,
        "steps": 92,
        "distance_m": 10.0,
        "ear_m": 1.8,
    }
    assert body["benford"] == {
        "data": "countries",
        "position": 1,
        "factor": 1.0,
        "group": "mean",
        "powers": 96,
        "houses": 200,
        "breaks": 1,
        "seed": 1881,
    }
    assert body["secretary"] == {"applicants": 100, "look": 10, "look_two": 100, "goal": "best", "seed": 1960}
    assert body["spar"] == {
        "thickness_mm": 30.0,
        "turn_deg": 0.0,
        "cut": "rhomb",
        "plate_axis_deg": 45.0,
        "wavelength_nm": 589.3,
        "above": "none",
        "filter_deg": 0.0,
        "second_turn_deg": 0.0,
    }
    assert body["curie"] == {"material": "gadolinium", "heat_c": 40.0, "field_t": 0.22, "room_c": 20.0}
    assert body["escapement"] == {
        "weight_kg": 12 * 0.45359237,
        "kind": "deadbeat",
        "place_deg": 0.0,
        "q": 10000.0,
        "hooked": True,
    }
    assert body["stone"] == {"mass_kg": 8000.0, "radius_m": 0.5, "pocket": 0.53, "flow_l_min": 20.0, "force_n": 100.0}
    assert body["ram"] == {
        "supply_m": 3.0,
        "delivery_m": 35.0,
        "length_m": 11.9,
        "diameter_m": 0.038,
        "closing_m_s": 1.2,
    }
    assert body["bone"] == {
        "frequency_hz": 500.0,
        "amplitude_nm": 100.0,
        "diameter_mm": 8.0,
        "distance_m": 0.3,
        "path": "air",
    }
    assert body["tensegrity"] == {"strut_m": 7 * 0.0254, "end_m": 3 * 0.0254, "tighten_m": 0.001}
    assert body["table"] == {
        "kind": "terrace",
        "steepness_deg": 5.0,
        "seed": 4,
        "offset_m": 0.3,
        "side_m": 0.7,
        "ratio": 1.0,
        "leg_m": 0.72,
    }
    assert body["bungee"] == {"jumper_kg": 75.0, "rope_m": 20.0, "cords": 4, "rope_mass": True, "height_m": 50.0}
    assert body["scale"] == {"length_m": 1.0, "mass_kg": 0.1, "chain": "ideal"}
    assert body["cat"] == {"body": "cat", "slender": 2.0, "bend_deg": 60.0, "round_s": 0.3, "drop_m": 20 * 0.0254}
    # The NBS ring of 1949: 6.014 cm round, its radius 53.5 times its wire's.
    nbs_m = 0.06014 / (2 * 3.141592653589793)
    assert body["tension"] == {"radius_m": nbs_m, "wire_m": nbs_m / 53.5, "liquid": "water"}
    assert body["cloak"] == {
        "liquid_n": 1.333,
        "wavelength_nm": 589.30,
        "light": "white",
        "radius_mm": 5.0,
        "wall_mm": 50.0,
        "eye_m": 0.5,
        "acuity_arcmin": 1.0,
    }
    assert body["rubber"] == {"stretch": 3.0, "room_c": 20.0, "weight_kg": 0.6, "lamp_c": 60.0}
    assert body["predator"] == {
        "alpha": 0.5486,
        "beta": 0.0283,
        "gamma": 0.8375,
        "delta": 0.0264,
        "hares": 30.0,
        "lynxes": 4.0,
        "limited": False,
        "capacity": 100.0,
    }
    assert body["epidemic"] == {"r0": 3.77, "days_ill": 2.26, "vaccinated": 0.0}
    assert body["compost"] == {"volume_m3": 1.0, "air_c": 15.0, "food": 0.5}
    assert body["heart"] == {"rate": 75.0, "stroke": 70.0, "compliance": 1.1, "resistance": 1.08, "three": False}
    assert body["nerve"] == {"diameter_um": 10.0, "myelin": True, "strength_mv": 40.0, "second_ms": None}
    assert body["ants"] == {"long_cm": 25.0, "ants_per_min": 60.0, "exponent": 2, "late": False, "seed": 1989}
    assert body["scaling"] == {"mass_kg": 3672.0, "build": "mouse", "safety": 3.0}
    assert body["zebra"] == {"d_u": 0.25, "d_v": 5.0, "supply_b": 1.55, "seed": 1952, "ring_cells": 20}
    assert body["tides"] == {"phase_deg": 60.0, "moon_km": 384_399.0, "sun_km": 149_597_870.7, "bodies": "both"}
    assert body["phases"] == {"tilt_deg": 5.145, "age_d": 3.0, "node_deg": 140.0}
    assert body["seasons"] == {"latitude_deg": 47 + 29 / 60 + 56 / 3600, "day": 3.0, "tilt_deg": 23.44}
    assert body["mountain"] == {"valley_m": 556.0, "crest_m": 2502.0, "temp_c": 9.8, "humidity_pct": 76.0}
    assert body["hanoi"] == {"discs": 5, "count": 64}
    assert body["hamming"] == {"message": 11, "extra": False, "noise": 0.02, "seed": 1948}
    assert body["entropy"] == {"source": "text", "share": 0.9, "block": 3}
    assert body["keys"] == {"p": 23, "g": 5, "a": 6, "b": 15, "m": 9, "bits": 16, "seed": 1976}
    assert body["eratosthenes"] == {
        "south_deg": 24.0889,
        "north_deg": 31.1975,
        "east_deg": -3.0,
        "third_deg": 59.9375,
        "sun_deg": 23.73,
        "error_mm": 5.0,
        "measure": "north",
        "stadion_m": 185.0,
    }
    assert body["drift"] == {"animals": 16, "share": 0.5, "seed": 1956}
    assert body["salesman"] == {"board": "swiss", "n": 10, "seed": 1954}
    assert body["perceptron"] == {"board": "rule", "n": 20, "gap": 0.1, "seed": 5, "step": 1.0}
    assert body["surfer"] == {"network": "eleven", "farm": 0, "d": 0.85, "seed": 1998}
    assert body["sunflower"] == {"angle_deg": x.phyllotaxis.GOLDEN_DEG, "florets": 500}
    assert body["yeast"] == {
        "r_per_h": 0.5355,
        "capacity": 665.0,
        "start": x.logistic_growth.PEARL_START,
        "harvest_per_h": 0.0,
        "harvest_from_h": 18.0,
    }
    assert body["parallax"] == {"star": "cygni", "error_mas": 20.0}
    assert body["dose"] == {
        "mass_kg": 70.0,
        "half_life_h": x.caffeine_kinetics.HALF_LIFE_H,
        "volume_l_per_kg": x.caffeine_kinetics.VOLUME_L_PER_KG,
        "absorb_per_h": x.caffeine_kinetics.ABSORB_PER_H,
        "cups": 3,
        "first_h": 7.0,
        "every_h": 6.0,
        "mg": 90.0,
        "bed_h": 23.0,
    }
    assert body["glacier"] == {
        "thickness_m": 800.0,
        "slope_deg": 2.7,
        "temperature_c": 0.0,
        "slide_share": 0.28,
        "valley": True,
    }
    assert body["iceberg"] == {
        "berg": {"height_m": 50.0, "density": 917.0, "under": 1025.0},
        "mountain": {"height_m": 2500.0, "density": 2750.0, "under": 3300.0},
        "sheet": {"ice_m": 3000.0, "under": 3300.0, "width_km": 2000.0, "viscosity": 5e20},
    }
    assert body["carbon"] == {"age": 4550.0, "error": 27.0, "grams": 4.5, "seed": 1991}
    assert body["tsunami"] == {
        "sea_m": 4000.0,
        "coast_m": 20.0,
        "rise_km": 200.0,
        "height_m": 0.5,
        "period_min": 20.0,
        "trough_first": False,
    }
    assert body["oxygen"] == {
        "height_m": 0.0,
        "breathing": 1.0,
        "tissue_mmhg": 40.0,
        "tissue_ph": 7.4,
        "p50_mmhg": 26.6,
        "hill": 2.7,
        "bohr": 1.2,
    }
    assert body["sleep"] == {
        "rise_h": 18.18,
        "fall_h": 4.2,
        "swing": 0.12,
        "what": "awake",
        "awake_h": 40.0,
        "nap_at": 15.0,
        "nap_h": 1.0,
        "nights": 4.0,
        "zones": 6.0,
    }
    assert body["turing"] == {"code": "1RB1LB_1LA1RH", "ones": []}
    assert body["enzyme"] == {"sugar_mm": 2.0, "helpers": 12, "fructose_mm": 0.0, "seed": 1913}
    assert body["copies"] == {"start": 1.0, "efficiency": 1.0, "rounds": 0}
    assert body["peas"] == {"mother": 0, "father": 2, "child": 1, "partner": "self", "seeds": 8, "seed": 1866}
    assert body["moth"] == {"start": 0.01, "sooty": 1.5, "clean": 0.85, "newcomers": 0.03, "clears": 1974}
    assert body["raindrop"] == {"diameter_m": 0.002, "height_m": 2000.0}
    assert body["geyser"] == {"depth_m": 15.0, "power_w": 470_000.0, "inflow_m3_s": 0.005, "eruption": "long"}
    assert body["cellar"] == {"diffusivity_m2_s": 7.83e-7, "mean_c": 9.5, "swing_k": 9.4, "depth_m": 2.5}
    assert body["avalanche"] == {"slope_deg": 38.0, "slab_m": 0.5, "friction": 0.57, "size": "small"}
    assert body["lows"] == {"low_hpa": 20.0, "latitude_deg": 47.5, "drag_per_h": 0.1, "start_km": 600.0}
    assert body["thunder"] == {"distance_m": 3000.0, "cloud_m": 0.0, "seed": 1763}
    assert body["fourcolours"] == {"name": "swiss", "countries": 20, "seed": 1, "colours": 4}
    assert body["primes"] == {"highest": 100, "columns": 10, "primes": [2, 3, 5]}
    assert body["queue"] == {"arrivals_h": 54.0, "tills": 1, "lines": "one", "chance": True, "seed": 1909}
    assert body["jam"] == {"cars": 20, "dawdle": 0.3, "top": 5, "seed": 1992}
    assert body["queens"] == {"n": 8}
    assert body["halving"] == {"numbers": 1_000_000, "share": 50}
    assert body["bridges"] == {"net": "old"}
    assert body["barcode"] == {"number": "pen"}
    assert body["pixels"] == {"picture": "lake", "way": "quality", "quality": 50, "waves": 6}
    assert body["babble"] == {"text": "german", "order": 4, "seed": 1}
    assert body["tree"] == {
        "height_m": 110.0,
        "evaporation": 1.0,
        "soil_bar": 3.0,
        "tip_um": 5.62,
        "pore_nm": 10.0,
    }
    assert body["bat"] == {
        "distance_m": 4.0,
        "speed_ms": 5.0,
        "pitch_khz": 45.0,
        "prey_mm": 10.0,
        "level_db": 120.0,
    }
    assert body["waggle"] == {"distance_m": 1000.0, "bearing_deg": 165.0, "day": 172, "clock_h": 11.0}
    assert body["flock"] == {"error_deg": 20.0, "spacing": 1.0, "sight": "seven", "seed": 2008}
    assert body["adder"] == {"a": 6, "b": 7, "one": 0, "width": 40, "seed": 1946}
    assert body["transit"] == {"world": "osiris", "noise_ppm": pytest.approx(564.0158567)}
    assert body["core"] == {"earth": "liquid", "wave": "p", "station_deg": 120.0}
    assert body["hawaii"] == {"speed_mm_yr": 50.0, "azimuth_deg": 320.0, "turn_deg": 0.0, "reach": "hawaiian"}
    assert body["retrograde"] == {"planet": "mars", "day": 9781.0}
    assert body["hubble"] == {"home": 264, "h0": 67.4, "own_km_s": 0.0, "ago_gyr": 0.0, "line": 200.0}
    assert body["matching"] == {"n": 5, "seed": 349, "ask": "apprentices"}
    assert body["balmer"] == {"light": "hydrogen", "riddle": 0, "sharp_nm": 0.1, "upper": 3, "lower": 2}
    assert body["tunnel"] == {"energy_ev": 4.0, "height_ev": 5.0, "width_nm": 0.5, "seed": 1981}
    assert body["electrons"] == {"volts": 600.0, "spacing_nm": 272.0, "known": 0.0, "slits": "both", "seed": 1989}
    assert body["bragg"] == {"arrangement": "salt", "wavelength_pm": 154.05929, "width_nm": 4.0}
    assert body["photonkey"] == {
        "read_pct": 100.0,
        "filter": "coin",
        "filter_deg": 22.5,
        "noise_pct": 0.0,
        "compared": 20,
        "seed": 182,
    }
    assert body["packing"] == {"strength": 2.0, "fade_s": 0.0, "seed": 15}
    assert body["laser"] == {"pump": 0.1, "mirror": 0.5, "seed": 1960}
    assert body["sugarlight"] == {
        "sugar": "cane",
        "g_per_100ml": 50.0,
        "mirror_percent": 0.0,
        "cm": 100.0,
        "filter_deg": 0.0,
        "eyepiece_deg": 90.0,
        "light": "white",
    }
    assert body["glowstick"] == {"left_c": 0.0, "right_c": 60.0, "energy_kj": 56.4}
    assert body["ammonia"] == {"celsius": 350.0, "atm": 200.0, "contact_s": 0.2}
    assert body["entangled"] == {
        "partners": "plan",
        "plan": "HHHH",
        "left_circle_deg": 0.0,
        "left_star_deg": 45.0,
        "right_circle_deg": 22.5,
        "right_star_deg": -22.5,
        "purity": 1.0,
        "seed": 1964,
    }
    assert body["quantumdot"] == {"size_nm": 2.2}
    assert body["photoeffect"] == {"work_ev": 4.3, "wavelength_nm": 650.0, "power_mw": 100.0, "brake_v": 0.0}
    assert body["goldfoil"] == {
        "element": "gold",
        "energy_mev": 7.7,
        "aim_fm": 30.0,
        "charge": "nucleus",
        "ball_fm": 60.0,
        "leaf_um": 0.4,
        "seed": 1909,
    }
    assert body["atomclock"] == {
        "flashes": 2,
        "height_cm": 36.5,
        "atoms": 10_000,
        "offset_hz": 0.3,
        "seed": 133,
    }
    assert body["wing"] == {"angle_deg": 6.0, "camber_pct": 4.0, "thickness_pct": 12.0, "speed_m_s": 30.0}
    assert body["spin"] == {
        "magnets": 1,
        "first_deg": 0.0,
        "second_deg": 90.0,
        "third_deg": 0.0,
        "kind": "atoms",
        "gradient_t_cm": 10.0,
        "oven_c": 1000.0,
        "seed": 1922,
    }
    assert body["vote"] == {"votes": [1, 7, 0, 7, 0, 6], "voters": 101}
    assert body["seats"] == {"votes": [780, 410, 190, 120], "seats": 20, "method": "remainder"}
    assert body["electrolysis"] == {"current_a": 0.5, "volts": 1.9, "room_c": 20.0}
    assert body["chromatography"] == {
        "pen": "black",
        "time_min": 0.0,
        "hold": 1.0,
        "step_mm": 0.5,
        "stroke_mm": 2.0,
        "seed": 1906,
    }
    assert body["shielding"] == {"material": "paper", "thickness_mm": 0.1, "seed": 1899}
    assert body["candle"] == {
        "wax": "paraffin",
        "way": "open",
        "rate_g_h": 6.3,
        "candle_g": 50.0,
        "glass_l": 3.0,
        "limit_pct": 14.0,
        "time_s": 0.0,
    }
    assert body["limescale"] == {"soil_percent": 2.0, "ground_c": 10.0, "cave_percent": 0.1, "kettle_c": 90.0}
    assert body["soda"] == {
        "celsius": 20.0,
        "grams_l": 7.0,
        "litres": 1.0,
        "germs": "scratch",
        "cap": "new",
        "time_s": 0.0,
    }
    assert body["osmosis"] == {"cell": "egg", "solute": "salt", "grams_l": 0.0, "celsius": 20.0, "time_s": 0.0}
    assert body["reactor"] == {"next_per_1000": 1000.0, "mode": "late"}
    assert body["isomers"] == {"carbons": 6, "isomer": "n5"}
    assert body["differential"] == {
        "scene": "bend",
        "steer_deg": 20.0,
        "track_m": 1.5,
        "axle": "open",
        "ice": "left",
        "mu_ice": 0.1,
        "slope": 0.1,
    }
    assert body["press"] == {"narrow_m": 0.01, "wide_m": 0.24, "stroke_m": 0.1, "load_kg": 2000.0, "air_ml": 0.0}
    assert body["lung"] == {"shrink": 2 ** (-1 / 3), "depth": 5, "alveoli": False, "flow_ml_s": 250.0}
    assert body["periodic"] == {"electrons": 10, "order": "rule"}
    assert body["camera"] == {
        "camera": "large",
        "glass": "in",
        "focal_mm": 85.0,
        "stop": 2,
        "focus_m": 2.0,
        "back_m": 5.0,
        "sharp_mm": 0.03,
    }
    assert body["trebuchet"] == {"weight_kg": 5160.0, "ball_kg": 50.0, "sling_m": 4.19, "hook_deg": 60.5}
    assert body["truss"] == {
        "kind": "warren",
        "panels": 6,
        "panel_m": 5.0,
        "height_m": 5.0,
        "load_kn": 100.0,
        "spread": "one",
        "at_m": 15.0,
        "rod_mm": 100.0,
        "out": 0,
    }
    assert body["lock"] == {
        "depths": 7,
        "step": 4,
        "code": [2, 5, 3, 6, 4],
        "master": [4, 2, 5, 3, 6],
        "mastered": False,
        "key": [3, 5, 3, 2, 4],
    }
    assert body["mri"] == {
        "tissue": "grey",
        "uneven_ppm": 1.0,
        "tau_ms": 50.0,
        "flip_deg": 180.0,
        "tr_ms": 4000.0,
    }
    assert body["touch"] == {
        "cover_mm": 1.0,
        "glove_mm": 0.0,
        "pitch_mm": 5.0,
        "noise_ff": 5.0,
        "threshold_pct": 50.0,
        "seed": 1,
        "read": "crossings",
    }
    assert body["damper"] == {"ball_t": 660.0, "rope_m": 11.26, "damping": 0.06, "own": 0.01, "wind_s": 1 / 0.15}
    assert body["gears"] == {"teeth_1": 18, "teeth_2": 36, "flank": "involute", "passed": 0.0}
    assert body["planetary"] == {
        "sun": 20,
        "planet": 20,
        "planets": 4,
        "held": "sun",
        "driver": "ring",
        "output": "carrier",
    }
    assert body["buffer"] == {"drops": 0, "pco2_mmhg": 40.0}
    assert body["waterfall"] == {"down_s": 30.0, "up_s": 0.0, "tire_s": 15.0, "notice": 0.25}
    assert body["phi"] == {"delay_ms": 80.0, "flash_ms": 40.0, "cell_ms": 80.0}
    assert body["lensing"] == {
        "sky": "eclipse",
        "law": "einstein",
        "mass": 1.0,
        "away_au": 1000.0,
        "x": 1.4,
        "y": -1.0,
    }
    assert body["transistor"] == {"kind": "one", "gate_v": 2.6, "supply_v": 5.0, "load_ohm": 50.0}
    assert body["zip"] == {"source": "text", "back": 1000}
    assert body["impossible"] == {"turn_deg": 0.0, "tilt_deg": 0.0, "thick_cm": 12.0, "distance_m": 60.0}
    assert body["weber"] == {"weight_g": 100.0, "more_g": 5.0, "spread": 0.036, "floor_g": 1.9}
    assert body["silence"] == {
        "kind": "tone",
        "pitch_hz": 100.0,
        "counter": "inverted",
        "delay_us": 20.0,
        "strength": 1.0,
    }
    assert body["eclipse"] == {"moon": 334, "tilt_deg": 5.145}
    assert body["descent"] == {
        "land": "valley",
        "step": 0.05,
        "momentum": 0.0,
        "stretch": 10.0,
        "x": -3.5,
        "y": 2.0,
    }
    assert body["roche"] == {
        "planet": "saturn",
        "body": "loose",
        "distance": 3.2,
        "density": 917.0,
        "radius_km": 200.0,
    }
    assert body["temperament"] == {"kind": "chain", "narrowed_ct": 0.0, "key": 3, "laid": 12}
    assert body["moonbrake"] == {"at_ga": 0.0, "friction": 1.0}
    assert body["precession"] == {"year": 2000.0, "bulge": 1.0, "pull": "both"}
    assert body["iceage"] == {"at_ka": -240.0, "lat_deg": 65.0, "moves": "all"}
    assert body["pulsar"] == {"core_s": 100.0, "radius_km": 1350.0, "age_a": 0.0}
    assert body["positron"] == {"scene": "spot", "seed": 1, "pairs": 1, "way": "lines", "clock_ps": 179.0}
    assert body["massspec"] == {"element": "neon", "volts": 1000.0, "tesla": 0.2, "slit_mm": 1.0}
    assert body["lithium"] == {"mode": "charge", "current_a": 4.0, "resistance_ohm": 0.05, "start": 0.1}
    assert body["sweetspot"] == {
        "length_m": 0.72,
        "mass_kg": 0.328,
        "weight_kg": 0.0,
        "weight_at_m": 0.07,
        "grip_m": 0.02,
        "hit_m": 0.66,
    }
    assert body["sail"] == {"craft": "keelboat", "wind_m_s": 5.0, "course_deg": 60.0, "boom_deg": 25.0}
    assert body["locate"] == {
        "source_deg": 40.0,
        "turn_deg": 0.0,
        "before_deg": 0.0,
        "radius_cm": 8.75,
        "kind": "click",
        "pitch_hz": 500.0,
    }
    assert body["worldmap"] == {
        "map": "mercator",
        "piece": "greenland",
        "lon_deg": -42.0,
        "lat_deg": 73.0,
        "show": "none",
    }
    assert body["gyrocompass"] == {
        "latitude_deg": 47.0,
        "spin_rpm": 20_000.0,
        "damping_per_s": 0.2,
        "start_deg": 90.0,
        "speed_kmh": 0.0,
        "course_deg": 0.0,
    }
    ridden = {"disc_kg": 120.0, "radius_m": 1.8, "turns_s": 0.3, "child_kg": 22.0, "run_m_s": 2.0}
    assert body["roundabout"] == {**ridden, "way": "with"}
    assert body["rotor"] == {
        "phases": 3,
        "swapped": False,
        "load_nm": 10.0,
        "breakdown_nm": 131.8,
        "breakdown_slip": 0.124,
    }
    assert body["mains"] == {
        "missing_gw": 3.0,
        "load_gw": 300.0,
        "start_s": 10.0,
        "reserve_gw": 3.0,
        "ramp_s": 30.0,
        "secondary": True,
    }
    assert body["uncertainty"] == {"traveller": "light", "slit_um": 5000.0, "screen_m": 2.0}
    assert body["flywheel"] == {
        "material": "steel",
        "ring_kg": 100.0,
        "radius_m": 0.4,
        "tension": 0.5,
        "train_t": 200.0,
        "speed_kmh": 38.0,
    }
    assert body["governor"] == {"load": 0.5, "gain": 3.0, "friction": 2.0, "spin_up_s": 4.0, "regulated": True}
    assert body["strider"] == {
        "a": 38.0,
        "b": 41.5,
        "c": 39.3,
        "d": 40.1,
        "e": 55.8,
        "f": 39.4,
        "g": 36.7,
        "h": 65.7,
        "i": 49.0,
        "j": 50.0,
        "k": 61.9,
        "l": 7.8,
        "m": 15.0,
        "legs": 6,
    }
    assert body["shower"] == {"pipe_m": 10.0, "flow_l_min": 10.0, "hand": "reacts", "eager": 0.12, "own_c": 10.0}
    assert body["powerline"] == {"voltage_v": 16_000.0, "power_w": 10e6, "length_km": 50.0, "ohm_per_km": 0.1188}
    assert body["gps"] == {
        "left_deg": -40.0,
        "right_deg": 45.0,
        "third_deg": 5.0,
        "fast_ms": 3.0,
        "taken_ms": 0.0,
        "jitter_ns": 10.0,
        "seed": 137,
    }
    assert body["nim"] == {"a": 3, "b": 4, "c": 5, "d": 0, "last": "wins", "first": "you"}
    assert body["siphon"] == {"crest_m": 0.5, "fall_m": 0.4, "altitude_m": 0.0}
    crowd = {"people": 100, "share": 0.1, "skill": 0.5, "praise": 0.0, "blame": 0.0, "lot": False, "seed": 1886}
    assert body["regression"] == crowd
    tea = {"drink_c": 95.0, "room_c": 20.0, "pressure_pa": 0.001, "silvered": True, "neck_w_k": 0.035}
    assert body["thermos"] == tea
    assert body["codon"]["strand"].startswith("AUGGUGCAUCUG") and len(body["codon"]["strand"]) == 60
    assert (body["codon"]["place"], body["codon"]["rounds"]) == (12, 1)
    assert body["transformer"] == {"n1": 600.0, "n2": 1200.0, "gap_mm": 0.0, "load_ohm": 1000.0}
    assert body["mobius"] == {"twists": 1, "cut": "none", "way": 0.0, "apart": 0.0}
    assert body["mercury"] == {"body": "mercury", "turns": 1.5, "e": 0.2056, "place": "noon", "laps": 0.0}
    wood = {"place": "forest", "trees_ha": 500.0, "trunk_cm": 30.0, "depth_m": 40.0}
    assert body["nightdark"] == {**wood, "stars": "mean", "years": 13.787e9, "seed": 267}
    stone = {"stuff": "iron", "diameter_m": 40.0, "speed_km_s": 10.0, "angle_deg": 45.0, "ground": "sediment"}
    assert body["crater"] == stone
    assert body["starlife"] == {"mass_sun": 1.0, "age_myr": 124.53}
    assert body["kirkwood"] == {"start_e": 0.15, "side": "across", "mass": 1.0, "follow_au": 2.5}
    assert body["blackhole"] == {"aim": 3.5, "hole": "sgra"}
    galaxy = {"mode": "seen", "stars": 0.5, "halo_km_s": 100.0, "core_kpc": 10.0, "ring": 43}
    assert body["darkmatter"] == galaxy
    assert body["libration"] == {"eccentricity": 0.0549, "tilt_deg": 6.688, "sun": True, "days": 0.0}
    assert body["muon"] == {"speed": 0.9952, "height_m": 1917.0, "flown": 0.0}
    assert body["crystalgrow"] == {"times": 1.4, "seed_nm": 2.0, "water_ml": 1000.0, "grown_nm": 0.0}
    assert body["cherenkov"] == {"energy_mev": 1.0, "index": 1.33, "passed": 0.0}
    assert body["fireflame"] == {"methane_pct": 9.5, "hole_mm": 0.65, "passed_s": 0.0}
    assert body["helium"] == {"temp_k": 1.6, "inside_mm": 10.0, "depth_mm": 50.0, "level_mm": 45.0}
    assert body["romer"] == {"day": 0.0, "minutes": 0.0}
    assert body["ropewalk"] == {"pole_kg": 13.0, "pole_m": 12.0, "droop_m": 0.0, "delay_s": 0.27}
    assert body["catalyst"] == {"temperature_c": 100.0, "air_ratio": 1.0, "time_ms": 33.0, "wall": "coated"}
    twinkling = {"size_arcsec": 40.0, "altitude_deg": 60.0, "aperture_m": 0.006, "fried_m": 0.4}
    assert body["twinkle"] == twinkling
    assert body["twist"] == {"rate_per_s": 1.0, "swing_deg": 90.0, "swing_s": 0.15, "back_twists": 2.0}
    assert body["mobile"] == {
        "leaves_g": [2.0, 4.0, 2.0, 3.0, 1.0],
        "threads_cm": [20.0, 12.0, 16.0, 3.0],
        "bail_cm": 6.0,
        "rod_g_per_cm": 0.0,
    }
    assert body["comet"] == {"comet": "halley", "day": 30.0, "grain_um": 2.0, "wind_km_s": 400.0}
    probe = {"pair": "earth", "ratio": 332_946.0487, "point": "L2", "offset_pct": 1.0}
    assert body["lagrange"] == probe
    assert body["wobble"] == {"world": "pegasi", "error_m_s": 13.0}
    assert body["millikan"] == {"radius_um": 1.54, "units": 4, "volts": 2000.0, "air": "1936"}
    assert body["chirp"] == {"mass_1_sun": 39.2, "mass_2_sun": 31.6, "distance_mly": 1337.0, "hz": 35.0}
    starlight = {"star": "eltanin", "day": 79.0, "speed_km_s": 29.789, "walk_m_s": 1.5, "rain_m_s": 6.5}
    assert body["aberration"] == starlight
    assert body["soundlift"] == {"liquid": "water", "diameter_m": 0.0015, "level_db": 165.0}
    assert body["whalesong"] == {"surface_c": 15.0, "source_m": 1000.0, "launch_deg": 8.0, "range_km": 1000.0}
    assert body["polarwater"] == {"liquid": "tap", "charge_nc": -20.0, "distance_cm": 4.0}
    voyage = {"speed_kn": 8.0, "heading_deg": 0.0, "wave_s": 15.1, "wave_m": 8.0, "roll_s": 25.7, "damping": 0.03}
    assert body["rolling"] == voyage
    assert body["jetengine"] == {"bypass": 6.0, "speed_km_h": 0.0, "fuel_kg_s": pytest.approx(1.0394825)}
    assert body["heatpipe"] == {"pipe": "wide", "heat_w": 40.0, "tilt_deg": 0.0, "temp_c": 60.0}
    assert body["fundy"] == {"length_km": 375.0, "depth_m": 100.0, "fade_h": 21.0, "tide": "twice"}
    warm = {"air_c": 35.0, "humidity_pct": 40.0, "heat_w": 159.0, "skin_c": 35.0, "sweat_l_h": 0.5}
    assert body["wetbulb"] == warm
    assert body["fuelcell"] == {
        "current_a": 6.0,
        "catalyst": 1.0,
        "skin_mohm": pytest.approx(19.8),
        "supply_a": 18.0,
        "cells": 1,
    }
    assert body["browning"] == {"apple": "jonagold", "juice_ml": 20.0, "powder_mg": 0.0, "minutes": 0.0}
    assert body["paperplane"] == {"clip_g": 0.5, "speed_m_s": 2.0, "launch_deg": 0.0}
    assert body["paperclip"] == {"angle_deg": 90.0, "wire_mm": 1.0, "length_mm": 6.0, "sides": "both"}
    assert body["triplepoint"] == {"water_g": 10.0, "celsius": 20.0, "leak_w_k": 0.2, "pump": True}
    nitrogen = {"litres": 1.0, "flowers": 1, "petal_mm": 0.3, "stem_mm": 5.0, "room_m3": 30.0, "seconds": 0.0}
    assert body["liquidnitrogen"] == nitrogen
    assert body["lasercooling"] == {"atom": "rubidium", "detuning": 0.0, "power": 0.1}
    swings = {"turns_min": 11.0, "arm_m": 5.0, "chain_m": 5.5, "child_kg": 30.0, "adult_kg": 90.0}
    assert body["chairoplane"] == swings
    wheel = {
        "rockets": 2,
        "thrust_n": 0.3,
        "burn_s": 8.0,
        "radius_m": 0.3,
        "bar_mm": 10.0,
        "friction_mnm": 5.0,
        "air_kg_m3": 1.2,
    }
    assert body["firewheel"] == wheel
    train = {"speed_km_h": 100.0, "ride": "steady", "change_m_s2": 1.15, "height_m": 1.5}
    assert body["movingtrain"] == train
    coin = {"diameter_mm": 31.45, "speed_m_s": 0.5, "lean_deg": 5.0, "slowing_1_s": 0.3}
    assert body["leaningcoin"] == coin
    assert body["leaf"] == {"kind": "sun", "light_umol": 50.0, "hours": 12.0}
    assert body["hall"] == {"strip": "copper", "current_a": 12.0, "field_mt": 250.0, "thickness_um": 18.0}
    assert body["led"] == {
        "supply_v": 1.7,
        "diode": "red",
        "own_gap_ev": 2.1,
        "glow_ma": 0.01,
        "readings": "model",
    }
    assert body["cabbage"] == {"ph": 2.5, "strength_umol_l": 20.0}
    still = {"turn_deg": 0.0, "tilt_deg": 0.0, "roll_deg": 0.0}
    assert body["mirrormolecule"] == {"molecule": "carvone", "right": "mirror", **still}
    assert body["inrush"] == {"power_w": 100, "thinner": 0.1, "ramp_s": 0.0, "start_k": 293.0}
    assert body["cricket"] == {"temp_c": 20.0, "singer": "east", "recipe": "celsius"}
    hybrid = {"pair": "fish_cat", "distance_m": 0.5, "width_cm": 8.0, "low_cut": 8.0, "high_cut": 24.0}
    assert body["hybrid"] == {**hybrid, "show": "both"}
    assert body["suspension"] == {"span_m": 2.0, "sag": 0.8, "road": 0.0, "load_kn_m": 0.01}
    assert body["surface"] == {"grain_mm": 0.05, "mass_kg": 1.0}
    assert body["twopoint"] == {"place": "fingertip", "gap_mm": 3.0, "shift": 0.25}
    assert body["disc"] == {"share_pct": 80, "bounce": 0.0, "seed": 1}
    assert body["dyecolour"] == {"bonds": 3, "rings": 0, "amount": 1.0}
    throw = {"speed_m_s": 27.4, "launch_deg": 30.0, "spin_rpm": 600.0, "tilt_deg": 0.0}
    assert body["spiralpass"] == {**throw, "air": True}
    machine = {"mount": "springs", "rpm": 1400.0, "unbalance_kg": 0.5, "stiffness_kn_m": 10.0}
    assert body["spindryer"] == {**machine, "damping": 0.1, "friction": 0.3, "tub_kg": 40.0}
    assert body["daylength"] == {"day": 1.0, "strength": 1.0}
    assert body["epicycles"] == {"shape": "square", "circles": 5}
    assert body["sampling"] == {"tone_hz": 7000, "rate_hz": 8000, "bits": 16, "filtered": False}
    assert body["gecko"] == {"tips": 1.0, "load_kg": 0.0, "touching_pct": 100.0}
    assert body["firefly"] == {"count": 1000, "push": 0.15, "bend": 3.0, "reach_pct": 100.0, "seed": 4}
    assert body["maglev"] == {"mass_t": 40.0, "decay_ms": 80.0, "wave_m": 0.5}
    assert body["padlock"] == {"p": 61, "q": 53, "m": 65, "digits": 12, "length": 200}
    jump = {"height_m": 4000.0, "mass_kg": 90.0, "area_m2": 1.0, "opening_m": 1000.0}
    assert body["parachute"] == {**jump, "inflate_s": 3.0, "canopy_m": 8.5}
    assert body["sunspots"] == {"latitude_deg": 30.0, "day": 27.0, "seen_from": "earth"}
    assert body["copier"] == {"charge_v": 700.0, "light_mj": 8.0, "bias_v": 150.0, "layer_um": 25.0}
    assert body["churchbell"] == {"bell": "ipswich", "shift": 0.0, "only_three": False, "time_s": 0.0}
    assert body["islands"] == {"area_km2": 10.0, "distance_km": 50.0, "seed": 1963}
    ocean = {"distance_km": 5000.0, "days": 6.0, "longest_s": 20.0, "gap_h": 24.0}
    assert body["swell"] == {**ocean, "period_s": 14.0, "set_waves": 12.0}
    tower = {"shape": "own", "top_m": 10.0, "base_m": 107.0, "bow": 0.0, "tip": False}
    assert body["towershape"] == {**tower, "wind": "even", "level_m": 60.0}
    hob = {"metal": "steel", "thickness_mm": 3.0, "gap_mm": 5.0, "khz": 24.0, "asked_w": 1800.0}
    assert body["inductionhob"] == hob
    arm = {"load_kg": 10.0, "reach_cm": 38.0, "attach_cm": 4.0}
    assert body["forearm"] == {**arm, "arm_kg": 2.5, "angle_deg": 90.0}
    bar = {"food": "chocolate", "grams": 100.0, "way": "lift", "car_kg": 1000.0}
    assert body["foodenergy"] == {**bar, "person_kg": 70.0, "efficiency": 0.25}
    kick = {"speed_m_s": 25.0, "spin_rev_s": 8.0, "direction_deg": 16.0, "elevation_deg": 15.0}
    assert body["freekick"] == {**kick, "distance_m": 22.0, "players": 6}
    assert body["chimneyfall"] == {"height_m": 50.0, "slender": 10.0, "strength_kpa": 200.0, "tilt_deg": 5.0}
    cord = {"length_m": 3.0, "tip_share": 0.05, "loop_m": 0.1}
    assert body["spacejunk"] == {"altitude_km": 900.0, "satellites": 200, "fragments": 200.0, "fleet": "all_1999"}
    assert body["whipcrack"] == {**cord, "hand_m_s": 10.0, "pull_m_s": 5.0}
    assert body["aurora"] == {"beam": "both", "fast_kev": 5.0, "height_km": 110.0, "off_s": 0.0}
    assert body["whitedwarf"] == {"mass_suns": 0.6, "matter": "carbon"}
    watch = {"places": ["chile", "spain"], "hours": 0.0, "wave_mm": 1.3}
    assert body["radiodish"] == {**watch, "scene": "ring", "clean": False}
    assert body["rightangle"] == {"offset": 0.5, "ratio": 1.0, "restitution": 1.0, "speed_m_s": 0.5}
    assert body["compton"] == {"wave_pm": 70.8, "angle_deg": 90.0}
    stages = {"low_c": 27.0, "low_min": 27.0, "work_c": 31.0, "work_min": 10.0}
    assert body["chocolate"] == {**stages, "method": "none", "seed": 0.01, "set_c": 18.0}
    assert body["solder"] == {"tin": 40.0, "seconds": 0.0}
    air = {"outside_c": -5.0, "inside_c": 20.0, "humidity": 50.0}
    assert body["thermalbridge"] == {"wool_cm": 10.0, "bridge": "concrete", "width_cm": 20.0, **air}
    vostok = {"diameter_m": 2.3, "mass_kg": 2460.0, "speed_km_s": 7.8, "path_deg": 1.5}
    assert body["heatshield"] == {**vostok, "nose_share": 1.2, "cone_deg": 10.0}
    assert body["pianostretch"] == {"strings": "grand", "key": 49, "stretch_cents": 0.0}
    wreath = {"mass_g": 1000.0, "metal": "silver", "share": 0.3, "air_cm3": 0.0, "opening_cm": 20.0}
    assert body["crown"] == wreath
    assert body["penguins"] == {"birds": 60, "wind": 2.0, "whim": 0.25, "seed": 7}
    assert body["diaper"] == {"gel": "loose", "powder_g": 2.0, "water_ml": 200.0, "salt_g_l": 0.0}
    assert body["cochlea"] == {"tone_hz": 440.0, "semitones": 12.0, "amplifier": True}
    assert body["flicker"] == {"rate_hz": 30.0, "luminance": 200.0, "swing": 1.0, "hard": True}
    shell = {"radius_m": 10.0, "foot_deg": 90.0, "hole_deg": 0.0, "top_m": 0.5, "base_m": 0.5}
    assert body["dome"] == {**shell, "density": 2000.0}
    orbit = {"eccentricity": 0.016709, "tilt_deg": 23.4393, "perihelion_deg": 282.9381}
    assert body["analemma"] == {**orbit, "day": 0.0}
    tower = {"height_m": 58.36, "width_m": 19.6, "ground_mpa": 2.85}
    assert body["pisa"] == {**tower, "flaw_deg": 0.58, "eased_arcsec": 0.0}
    rope = {"strength_gpa": 43.0, "density": 1300.0, "margin": 2.0}
    assert body["spaceelevator"] == {**rope, "load_t": 1.0, "top_km": 100_000.0, "place_km": 400.0}
    clear = {"there": True, "dust": 0.0, "cloud_km": 0.0}
    assert body["redmoon"] == {**clear, "miss_arcmin": 12.0, "hours": 0.0}
    assert body["superglue"] == {"filler": "none", "gap_nm": 1000.0, "load_kg": 0.1}
    assert body["smokealarm"] == {"size_um": 0.2, "mass_mg_m3": 0.1, "drop_pct": 23.0}
    assert body["haircurl"] == {"rh_pct": 65.0, "held_s": 3600.0, "time_s": 10.0, "wet": False}
    assert body["softener"] == {"hardness_fh": 30.0, "resin_l": 0.5, "salt_g": 100.0, "brine_g_l": 100.0}
    assert body["iondrive"] == {"voltage_v": 1100.0, "power_w": 2325.0, "ship_kg": 793.0, "xenon_kg": 425.0}
    drilled = {"places_mm": [152.0, 178.0, 208.0, 248.0, 267.0, 305.0], "widths_mm": [8.73] * 6}
    assert body["fluteholes"] == {**drilled, "closed": [True] * 6, "upper": False}
    assert body["pistolshrimp"] == {"speed_m_s": 21.0, "width_us": 360.0, "depth_m": 0.0}
    note = {"note_hz": 100.0, "partials": list(range(1, 13))}
    assert body["missingtone"] == {**note, "speaker_hz": 0.0, "shift_pct": 0.0}
    groove = {"freq_hz": 1000.0, "level_db": 0.0, "radius_mm": 146.05}
    assert body["vinyl"] == {**groove, "curve": True, "sides": "same"}
    row = {"speakers": 8, "spacing_cm": 17.0, "tone_hz": 1000.0}
    assert body["soundbeam"] == {**row, "delay_us": 0.0, "seat_deg": 30.0}
    lamp = {"lamp": "white", "lamp_cd_m2": 100.0, "lamp_s": 60.0, "lamp_min": 30.0}
    assert body["darkadapt"] == {"bleached": 0.98, **lamp}
    assert body["darkroom"] == {"grain_um": 1.0, "threshold": 4, "light_um2": 8.0, "seed": 1}
    seed = {"mass_mg": 102.4, "area_cm2": 4.8, "length_cm": 5.65}
    assert body["mapleseed"] == {**seed, "height_m": 18.0, "wind_m_s": 3.0}
    disc = {"speed_m_s": 14.0, "path_deg": 6.0, "nose_deg": 5.0}
    assert body["frisbee"] == {**disc, "bank_deg": 0.0, "spin_hz": 8.0}
    bar = {"speed_pct_s": 40.0, "after": "on", "change_ms": 0.0}
    assert body["flashlag"] == {**bar, "lag_ms": 40.0, "scatter_ms": 40.0}
    coil = {"volts": 2.83, "tone_hz": 50.0, "mount": "box", "box_l": 20.0, "magnet": 1.0}
    assert body["loudspeaker"] == coil
    assert body["clarinet"] == {"length_m": 0.6, "blow": 0.6, "opening": 0.4}
    assert body["folding"] == {"beads": 20, "temperature": 0.45, "seed": 4, "residues": 100}
    wall = {"vehicle": "lorry", "speed_kmh": 80.0, "wall_m": 3.0, "road_m": 8.0, "behind_m": 20.0, "ear_m": 1.6}
    assert body["noisewall"] == wall
    assert body["bowedstring"] == {"speed_m_s": 0.05, "place": 0.1, "force_n": 0.3}
    rod = {"radius_m": 45.0, "rods": 1, "rod_m": 3.0, "house_m": 10.0, "leader_m": 25.0}
    assert body["lightningrod"] == rod
    reader = {"loop_cm": 5.0, "amp_turns": 0.4}
    assert body["rfid"] == {**reader, "distance_cm": 15.0, "tilt_deg": 0.0, "circuit": "tuned", "tuned_mhz": 15.0}
    still = {"mode": "current", "set_na": 1.0, "wall_ev": 5.0, "gain": 0.5}
    assert body["stm"] == {**still, "line": 27, "column": 48}
    microscope = {"specimen": "flu", "light_nm": 550.0, "kilovolts": 100.0, "opening_mrad": 6.6}
    assert body["electronmicroscope"] == {**microscope, "lens": "round"}
    assert body["twoways"] == {"through_pct": 50.0, "phase_deg": 0.0, "blocked": "none", "seed": 1240}
    flasher = {"supply_v": 12.0, "fill_kohm": 75.0, "store_uf": 10.0, "drain_kohm": 25.0, "pulses_per_min": 0.0}
    assert body["ticking"] == {**flasher, "upper_v": 8.0, "lower_v": 4.0, "mu": 1.0, "start_x": 0.1}
    assert body["grover"] == {"qubits": 4, "hits": 1, "box": 11, "rounds": 0, "seed": 1996}
    house = {"outside_c": -40.0, "people": 2, "lamp_w": 600.0, "wall_cm": 15.0, "density": 400.0, "floor_m": 3.0}
    assert body["igloo"] == house
    assert body["neutrino"] == {"water_t": 22500.0, "least_mev": 3.5, "change": "measured", "seed": 1987}
    assert body["straingauge"] == {"mass_kg": 0.0, "gauges": 4, "thick_mm": 9.0, "temp_c": 20.0, "trim": 0.0}
    assert body["countersteer"] == {"machine": "motorbike", "speed_m_s": 20.0, "push_n_m": 12.7}
    assert body["concrete"] == {"water": 0.5, "thick_m": 1.0, "air_c": 20.0, "wet_d": 28.0}
    throw = {"catcher": "sheet", "speed_ms": 10.0, "give_m": 0.4}
    assert body["eggcatch"] == {**throw, "mass_g": 59.0, "break_n": 45.2}
    assert body["asteroid"] == {"years": 10.0, "probe_kg": 579.4, "size_m": 150.0, "beta": 2.1}
    flick = {"weight_g": 12.0, "distance_mm": 28.0, "start_rpm": 1050.0}
    assert body["spinner"] == {**flick, "air_kpa": 101.325, "bearing": 1.0, "turn_s": 0.5}
    assert body["shrew"] == {"mass_kg": 0.008, "air_c": 10.0, "fur": 1.0, "fat": 0.1, "cold_h": 0.0}
    assert body["antibody"] == {"cuts": 5, "division_h": 8.0, "needed": 1e6, "memory": 100.0, "germ": 20}
    assert body["geiger"] == {"rate_s": 2.0, "dead_ms": 0.0, "seed": 1910}
    assert body["whitering"] == {"nh3_hpa": 490.0, "hcl_hpa": 220.0, "length_cm": 100.0}
    assert body["wellwater"] == {"place_km": 5.0, "take_l_s": 10.0, "sand_m_s": 1e-4}
    lamps = {"red": 0.7, "green": 0.2, "blue": 0.3}
    assert body["metamer"] == {"target": "yellow", "nm": 580.0, "eye": "all", **lamps}
    assert body["misjudge"] == {
        "wing": 0.25,
        "angle_deg": 90.0,
        "sigma": 0.0914,
        "weight": 2.83,
        "scatter": 0.04,
        "tries": 5,
    }
    assert body["tapping"] == {"beat_ms": 700.0, "clock_pct": 4.86, "hand_ms": 5.0, "catch": 0.5, "tempo_pct": 0.0}
    assert body["helicopter"] == {
        "layout": "tail",
        "drive": "engine",
        "mass_kg": 1089.0,
        "arm_m": pytest.approx(4.6228),
        "push_n": pytest.approx(607.7759, abs=1e-3),
    }
    assert body["changeblind"] == {"things": 48, "held": 5, "shown_ms": 560.0}
    letters = {"distance_cm": 40.0, "letter_mm": 3.0, "spacing_mm": 20.0, "times": 2.0}
    assert body["fovea"] == {"page": "even", "limit": "size", **letters, "gaze_x_mm": 0.0, "gaze_y_mm": 0.0}
    assert body["vessels"] == {
        "flow_ml_min": 2.5,
        "share": 0.5,
        "trunk_mm": 1.4,
        "upper_mm": 0.6,
        "lower_mm": 0.6,
    }
    assert body["heliumvoice"] == {"gas": "helium", "share_pct": 50.0, "vowel": "a", "pitch_hz": 120.0}
    blot = {"x": 15.0, "y": 13.0, "radius": 5.0, "known": False}
    assert body["qrcode"] == {"text": "staunlabor.app", "level": "H", **blot}
    assert body["bandit"] == {"chance_a": 0.6, "chance_b": 0.4, "coins": 100, "tries": 3, "seed": 1933}
    quake = {"seed": 8, "strength_g": 0.3, "ground_s": 0.4}
    assert body["baseisolation"] == {**quake, "house_s": 0.5, "bearing_s": 2.5, "bearing_damping": 0.15}
    assert body["yoyo"] == {"angle_deg": 20.0, "hub_m": 0.05, "pull_n": 1.0, "grip": 0.4}
    assert body["hammer"] == {"share": 0.37, "gap_m": 0.01, "restitution": 0.6, "face": "steel"}
    assert body["quicksand"] == {
        "solids": 0.6,
        "grain_kg_m3": 2650.0,
        "gradient": 1.2,
        "who": "man",
        "body_kg_m3": 1000.0,
        "load_kg": 0.0,
    }
    assert body["radio"] == {"dial_khz": 870.0, "quality": 100.0}
    assert body["footbridge"] == {"people": 100, "damping": 0.0075, "spread_hz": 0.1}
    lying = {"slender": 10.57, "spin_hz": 11.0, "tilt_deg": 1.0, "doubles_min": 13.4, "minutes": 0.0}
    assert body["explorer"] == lying
    assert body["dam"] == {
        "height_m": 100.0,
        "depth_m": 100.0,
        "base_m": 75.0,
        "crest_m": 10.0,
        "uplift": 0.5,
        "friction": 0.7,
        "lake_m": 10_000.0,
    }
    assert body["fluorescence"] == {"thing": "tonic", "lamp_nm": 365.0}
    assert body["ultrasound"] == {"mhz": 5.0, "contact": "gel", "line": 0}
    assert body["flamecolour"] == {"metal": "copper", "sodium": 0.0, "panes": 0, "kelvin": 1800.0}
    assert body["consonance"] == {"tone": "harmonic", "cents": 100.0, "lower_hz": 262.0}
    assert body["zircon"] == {"age_myr": 3000.0, "loss_myr": 1000.0, "lost": 0.5, "now_myr": 0.0}
    assert body["eyesteps"] == {"light_log10": 6.0, "lens": True, "intensity": 0.01}
    gas = {"volume": 0.5, "press_s": 0.2, "wall_c": 25.0, "release": False, "seconds": 0.0}
    assert body["lechatelier"] == gas
    assert body["tugofwar"] == {
        "left_kg": 40.0,
        "right_kg": 80.0,
        "gap_m": 9.0,
        "pull_n": 40.0,
        "hauler": "left",
        "floor_left": "smooth",
        "floor_right": "smooth",
    }
    assert body["weightless"] == {
        "cabin": "station",
        "accel_m_s2": 0.0,
        "climb_m_s": 104.0,
        "second": 0.0,
        "height_km": 400.0,
        "speed_km_s": 0.0,
    }
    candle = {"period_d": 31.39, "read_d": 20.0, "seen_mag": 19.4, "range_mag": 1.2, "dust_mag": 0.0}
    assert body["cepheid"] == {**candle, "kind": "first", "day": 0.0}
    draw = {"height": -0.4, "speed_m_s": 3.0, "way_m": 0.6}
    can = {"can_radius_m": 0.0325, "side_kg": 0.0385, "lids_kg": 0.0125, "soup_kg": 0.296, "contents": "liquid"}
    party = {"kind": "room", "voice_deg": 0.0, "noise_deg": 60.0, "pitch_hz": 500.0}
    assert body["cocktail"] == {**party, "level_db": -6.0, "alike": 1.0}
    assert body["neckercube"] == {"fatigue": 0.25, "noise": 0.15, "grip": 1.75, "recover_s": 3.0}
    assert body["colourblind"] == {
        "eye": "all",
        "cone": "L",
        "strength": 1.0,
        "spread": 0.15,
        "seed": 6,
        "l_share": 0.022,
        "m_share": 0.057,
    }
    assert body["souprace"] == {**can, "angle_deg": 10.0, "length_m": 2.0, "size_m": 0.0325, "viscosity_mm2_s": 1.0}
    page = {"repeat_mm": 32.5, "distance_mm": 500.0, "eye_mm": 65.0, "gaze": "behind", "seed": 1}
    face = body["magiceye"].pop("cells")
    assert (len(face), set(face)) == (240, set("012"))
    assert body["magiceye"] == {**page, "shape": "ring", "raise_dots": 16}
    assert body["balloon"] == {"volume_m3": 2832.0, "inside_c": 20.0, "outside_c": 20.0, "people": 5}
    assert body["machbands"] == {"ramp": 0.2, "share": 0.3, "reach": 0.03}
    throw = {"speed_m_s": 12.0, "down_deg": 10.0, "tilt_deg": 20.0}
    assert body["stoneskip"] == {**throw, "diameter_m": 0.05, "thickness_m": 0.00275, "spin_hz": 14.0}
    assert body["sevendigits"] == {"kind": "digits", "items": 10, "group": 1, "slots": 7}
    eagle = {"height_m": 150.0, "speed_m_s": 5.0, "thrust_kn": 43.6}
    assert body["moonlanding"] == {**eagle, "fuel_kg": 400.0, "ignition_m": 100.0}
    assert body["foehn"] == {
        "source_m": 0.0,
        "crest_m": 3000.0,
        "temp_c": 15.0,
        "lapse_k_km": 6.0,
        "humidity_pct": 80.0,
    }
    assert body["ruin"] == {"mine": 10, "other": 30, "coin": "fair", "stake": "one"}
    pulled = {"tight": 0.0, "friction": 0.22, "pull_n": 100.0, "held_n": 0.0}
    assert body["knots"] == {**pulled, "knot": "reef", "diagram": "trefoil"}
    assert body["elnino"] == {"shore_km": 10600.0, "echo": 0.7, "weather": 5.0, "seed": 8}
    assert body["forecast"] == {"error": 10.0, "drive": 8.0, "seed": 124}
    assert body["rubblepile"] == {"density": 2250.0, "diameter_m": 1000.0, "period_h": 4.0}
    bike = {"wheelbase_m": 1.4, "centre_m": 0.7, "height_m": 0.7, "mass_kg": 240.0}
    assert body["wheelie"] == {**bike, "grip": 1.2, "push_ms2": 5.0}
    spun = {"spin_hz": 8.0, "diameter_m": 0.24, "build": "shell"}
    assert body["fingerball"] == {**spun, "tip_m": 0.008, "patch_m": 0.003, "lean_deg": 2.0}
    noise = {"fill": "noise", "noise_db": 70.0, "noise_hz": 1000.0, "wide_oct": 1.0}
    assert body["tonethroughnoise"] == {**noise, "tone_db": 45.0, "gap_ms": 200.0}
    upper = {"centre_hz": 3500.0, "span_hz": 2000.0}
    assert body["singersformant"] == {**upper, "voice_db": 87.0, "orchestra_db": 90.0, "pitch_hz": 147.0}
    assert body["implant"] == {"sound": "tune", "channels": 4, "note_hz": 523.3, "voice_hz": 120.0}
    assert body["docking"] == {"height_km": 400.0, "gap_km": 5.0, "push_m_s": 0.3, "laps": 1}
    pumped = {"mode": "blow", "flow_ml_s": 100.0, "arm_m": 0.1}
    assert body["sprinkler"] == {**pumped, "friction_unm": 1.0, "offset_mm": 0.031}
    assert body["somersault"] == {"posture": "tuck", "momentum": 75.0, "height_m": 10.0, "open_s": 0.865}
    assert body["bikedynamo"] == {"speed_km_h": 15.0, "load_ohm": 12.0, "coil_mh": 107.6}
    assert body["thermocouple"] == {"pair": "k", "hot_c": 1000.0, "cold_c": 20.0}
    drum = {"tension_n_m": 5360.0, "strike_cm": 22.0, "depth_cm": 38.0, "time_s": 0.0}
    assert body["timpani"] == {**drum, "surround": "kettle"}
    assert body["gong"] == {"force_n": 80.0, "contact_s": 0.024, "thickness_m": 0.001}
    fridge = {"setup": "open", "power_w": 100.0, "cop": 2.0}
    assert body["fridgeopen"] == {**fridge, "area_m2": 12.0, "loss_w_k": 20.0}
    crossing = {"height_m": 1000.0, "grade_pct": 8.0, "speed_km_h": 60.0}
    assert body["recuperation"] == {**crossing, "mass_kg": 1800.0, "limit_kw": 60.0}
    flight = {"accel_ms2": 2.0, "pitch_deg": 0.0, "push_s": 10.0}
    assert body["falseclimb"] == {**flight, "tau_s": 2.0, "view": "none"}
    assert body["carballoon"] == {"accel_ms2": 3.0, "push_s": 5.0, "string_m": 0.6, "diameter_m": 0.28}
    assert body["bowlinghook"] == {
        "speed_m_s": 8.0,
        "revs_rpm": 350.0,
        "rotation_deg": 45.0,
        "oil_m": 12.2,
        "aim_deg": 2.75,
    }
    assert body["earthbulge"] == {"radius_km": 6371.0, "density": 5513.0, "core": 0.0, "day_h": 23.9345}
    arm = {"speed_m_s": 2100.0, "arm_m": 45.0, "material": "carbon", "safety": 2.0}
    assert body["spinlaunch"] == {**arm, "mass_kg": 11_200.0, "width_m": 1.0, "angle_deg": 35.0}
    strings = {"length_m": 1.0, "cheeks": 0.0}
    assert body["cycloidpendulum"] == {**strings, "wide_deg": 50.0, "narrow_deg": 10.0}
    puck = {"mass_kg": 0.27, "cord_m": 2.5, "pole_m": 0.05}
    assert body["tetherball"] == {**puck, "speed_m_s": 5.0, "left": 0.5}
    wine = {"strength_pct": 13.0, "slope_deg": 45.0, "film_um": 30.0, "air_mm": 10.0, "covered": False}
    assert body["wineglass"] == wine
    counting = {"flashes": 1, "beeps": 2, "delay_ms": 0.0}
    assert body["soundflash"] == {**counting, "eye": 0.63, "ear": 0.33, "common": 0.62}
    craft = {"spin_rpm": 60.0, "cord_m": 3.0, "weight_kg": 0.5}
    assert body["despin"] == {**craft, "inertia_kg_m2": 20.0, "radius_m": 0.5}
    slab = {"length_cm": 10.2, "thick_cm": 1.3, "grip": 0.32, "slide": 0.24}
    assert body["toast"] == {**slab, "overhang_cm": 0.5, "push_m_s": 0.0, "height_cm": 76.0}
    discs = {"side_cm": 8.0, "share": 0.6, "notch_deg": 60.0}
    assert body["illusorytriangle"] == {**discs, "turn_deg": 0.0, "distance_cm": 60.0}
    rod = {"diameter_mm": 2.0, "magnet_ka_m": 1700.0, "bearer": "iron", "extra_pct": 20.0}
    assert body["einsteindehaas"] == {**rod, "swing_s": 4.0, "fade_s": 10.0, "scale_m": 2.0, "beat": 1.0}
    stacked = {"cells": 4000, "columns": 70, "cell_ohm": 9.45, "water_us_cm": 100.0}
    assert body["electriceel"] == {**stacked, "contact": "water", "return_ohm": 5000.0, "target_ohm": 1000.0}
    boxes = {"small_cm3": 550.0, "large_cm3": 950.0, "small_g": 375.0, "large_g": 375.0}
    assert body["sizeweight"] == boxes
    assert body["chilli"] == {"temperature_c": 37.0, "capsaicin_nm": 10.0, "voltage_mv": -60.0}
    cone = {"shape": "cone", "opening_cm": 24.0, "length_cm": 40.0}
    assert body["megaphone"] == {**cone, "pitch_hz": 1000.0, "angle_deg": 0.0}
    assert body["thedress"] == {"kelvin": 6500.0, "level": 1.0}
    assert body["rulerdrop"] == {"fell_mm": 200.0, "note_mm": 137.0, "place": "earth"}
    camera = {"capacitance_uf": 160.0, "volts": 320.0, "power_w": 1.2, "tube_ohm": 1.0}
    assert body["flashcharge"] == {**camera, "waited_s": 7.0}
    cable = {"kind": "open", "place_m": 1025.0, "length_m": 3000.0, "ohm": 33.0, "factor": 0.57}
    assert body["cableecho"] == {**cable, "set_factor": 0.57, "width_us": 0.5, "loss_db_km": 3.0}
    water = {"material": "copper", "length_m": 10.0, "bore_mm": 13.0, "wall_mm": 1.0, "speed_m_s": 1.5}
    assert body["waterhammer"] == {**water, "close_ms": 5.0, "main_bar": 3.0}
    blown = {"caught": 1.0, "turn_deg": 90.0, "kept": 0.78}
    assert body["fanboat"] == {**blown, "jet_m_s": 3.0, "friction_n": 0.02}
    heard = {"peak_cm_s": 72.0, "angle_deg": 60.0}
    assert body["bloodflow"] == {**heard, "mhz": 5.0, "pulses_khz": 6.0}
    assert body["lakeice"] == {"distance_m": 200.0, "thickness_cm": 10.0}
    finger = {"pull_n": 0.0, "gap_mm": 0.93, "bubble_mm": 2.5}
    mirror = {"diameter_m": 8.2, "fried_m": 0.12, "wind_m_s": 10.0}
    assert body["adaptivemirror"] == {**mirror, "across": 39, "rate_hz": 1000.0}
    assert body["knucklecrack"] == {**finger, "dissolved": 0.0, "minutes": 60.0}
    igniter = {"force_n": 1000.0, "length_mm": 16.0, "diameter_mm": 6.5, "gap_mm": 3.0}
    assert body["piezolighter"] == igniter
    assert body["stereo"] == {"base_m": 2.5, "seat_cm": 0.0, "level_db": 0.0, "lead_ms": 0.0}
    press = {"key": "5", "noise_db": 0.0, "listen_ms": 25.6}
    assert body["dtmf"] == {**press, "off_percent": 0.0, "twist_db": 2.0, "seed": 3}
    world = {"star_k": 5780.0, "light_suns": 1.0, "distance_au": 1.0}
    assert body["goldilocks"] == {**world, "greenhouse": 1.64, "albedo": 0.3}
    picked = {"pickup_m": 0.161925, "pluck_m": 0.1, "fret": 0, "material": "steel"}
    assert body["guitarpickup"] == {**picked, "coils": "one", "width_m": 0.0254, "hum_m_s": 0.2}
    pair = {"shape": 0, "mirrored": False, "in_depth": True}
    assert body["mentalrotation"] == {**pair, "angle_deg": 120.0, "rate_deg_s": 60.0, "start_s": 1.0}
    assert body["contrastchart"] == {"distance_cm": 60.0, "width_cm": 16.0, "across": 0.5, "up": 0.5}
    assert body["equalloud"] == {"hz": 50.0, "loud_phon": 80.0, "down_db": 30.0}
    assert body["startrails"] == {"latitude_deg": 47.0, "open_h": 3.0, "declination_deg": 38.78}
    assert body["io"] == {"distance_km": 421_800.0, "eccentricity": 0.0041, "loss": 0.0109}
    assert body["neptune"] == {"direction_deg": 250.0, "distance_au": 30.07, "mass_earths": 20.0}
    assert body["jetlag"] == {"period_h": 24.5, "pull_h": 1.22, "zones": 6}
    assert body["weighearth"] == {"lead_kg": 158.0, "gap_cm": 22.5, "swing_min": 13.9, "push_nn": 0.0}
    bottle = {"height_cm": 16.0, "width_cm": 6.25, "opening_mm": 21.6}
    assert body["glugging"] == {**bottle, "neck_cm": 2.5, "core_percent": 50.0}
    bundle = {"bundles": 2, "candles": 3, "distance_cm": 2.2}
    assert body["candlesync"] == {**bundle, "lag": 0.25, "coupled": True}
    assert body["sunsync"] == {"height_km": 786.0, "tilt_deg": 90.0, "hour": 10.5}
    calendar = {"rule": "none", "from_year": 2000, "years": 0}
    assert body["leapyear"] == {**calendar, "year_days": 365.2422, "leap": 8, "cycle": 33}
    storm = {"latitude_deg": 15.0, "low_hpa": 60.0, "drag": 2.0}
    assert body["hurricane"] == {**storm, "start_km": 500.0, "sea_c": 28.0}
    assert body["hattile"] == {"steps": 2, "columns": 0, "rows": 0}
    assert body["motionsilence"] == {"dots": 24, "period_s": 4.0, "speed_deg_s": 180.0}
    letter = {"angle_deg": 8.0, "spacing_deg": 2.5, "letter_deg": 1.0}
    assert body["crowding"] == {**letter, "neighbours": "line", "factor": 0.5}
    assert body["attentionblink"] == {"pace_ms": 100.0, "gap": 3, "busy_ms": 600.0, "fade_ms": 420.0}
    pressed = {"scale_mm": 648.0, "string": 6, "action_mm": 3.2, "setback_mm": 0.0, "fret": 12}
    assert body["frets"] == {"rule": "root", **pressed}
    assert body["glancecount"] == {"shown": 7, "time_ms": 200.0, "most_bits": 4.2}
    stone = {"shape": "ellipse", "length_km": 100.0, "ratio": 0.7, "tilt_deg": 30.0, "speed_km_s": 20.0}
    assert body["starcover"] == {**stone, "count": 20, "clock_s": 0.0, "press_s": 0.0, "seed": 41}
    assert body["oberth"] == {"planet": "earth", "wait_min": 120.0, "push_km_s": 2.7}
    assert body["cosmicglow"] == {"stretch": 1.0, "guess_k": 3.0}
    assert body["easter"] == {"year": 2027}
    pile = {"coins": 12, "spare": False, "odd": 7}
    assert body["twelvecoins"] == {**pile, "heavy": True, "dodges": False}
    assert body["cicadas"] == {"cycle": 17, "rival": 4, "start": 0}
    drawers = {"people": 100, "tries": 50, "plan": "blind", "seed": 8, "swap": False}
    assert body["hundredprisoners"] == drawers
    assert body["coastline"] == {"shape": "britain", "ruler_km": 100.0, "start": 0.0}
    trip = {"start": 279, "goal": 97, "fast_kmh": 80.0, "river": True}
    assert body["routefinder"] == {**trip, "method": "even", "closed": []}
    assert body["diamond"] == {"cut": "between", "sheets_pm": 335.0}
    assert body["quantumzeno"] == {"looks": 4, "turn_deg": 180.0, "kind": "instant"}
    batter = {"powder_g": 4.6, "kind": "sapp40", "air_ml": 50.0}
    assert body["bakingpowder"] == {**batter, "escaped": 0.0, "set_c": 85.0}
    assert body["condensing"] == {"kelvin": 120.0, "width_nm": 7.5, "seed": 1}
    assert body["juggling"] == {"pattern": "3", "rate": 2.5, "dwell": 0.5}
    leap = {"bend_deg": 80.0, "knee_deg": 70.0, "unbend_s": 0.1}
    assert body["highjump"] == {**leap, "speed_m_s": 4.37, "peak_cm": 0.0, "bar_cm": 230.0}
    assert body["supercooling"] == {"water": "glass", "below_k": 8.0, "elapsed_s": 0.0, "seed": 1}
    stones = {"easy_a": 93.103, "hard_a": 73.004, "share_a": 75.143}
    assert body["simpson"] == {**stones, "easy_b": 86.667, "hard_b": 68.75, "share_b": 22.857}
    proof = {"map": "middle", "prover": "knows", "shuffle": True, "seed": 1, "rounds": 0}
    assert body["zeroknowledge"] == proof
    vat = {"dips": 8, "dip_s": 10.0, "air_s": 60.0, "bath_g_l": 2.0, "ring_um": 100.0, "wear_um": 0.0}
    assert body["indigo"] == vat
    assert body["decaf"] == {"pressure_bar": 250.0, "flow_kg": 15.0}
    assert body["sofa"] == {"shape": "handset", "width_m": 1.0, "middle": 0.8, "hole": 0.4}
    line = {"span_m": 5.0, "load_kg": 1.0, "tight_n": 100.0}
    assert body["clothesline"] == {**line, "stiff_n": 20_000.0, "own_kg_m": 0.015}
    assert body["lottery"] == {"numbers": [3, 12, 17, 26, 34, 41], "lucky": 5, "seed": 2349}
    assert body["heavywater"] == {"cube_pct": 100.0, "glass_pct": 0.0}
    assert body["handwarmer"] == {"iron_g": 21.0, "air_l_h": 2.7, "cloth_mm": 9.0, "around_c": 30.0}
    assert body["coffeering"] == {"radius_mm": 3.0, "angle_deg": 15.0, "humidity": 50.0, "air": "open"}
    assert body["beerfoam"] == {"beer": "erdinger", "law": "halves", "half_s": 191.0, "time_s": 0.0}
    mixture = {"iodide": 21.1, "persulfate": 42.1, "thiosulfate": 1.26, "celsius": 20.85}
    assert body["iodineclock"] == mixture
    assert body["soliton"] == {"depth_m": 1.2, "height_m": 0.4, "share": 0.3, "kind": "two"}
    assert body["shipwake"] == {"craft": "duck", "speed_kmh": 2.2, "upto_deg": 90.0}
    assert body["cellsize"] == {"shape": "ball", "diameter_um": 14.0, "use": 1.0, "outside_mmhg": 100.0}
    assert body["plasticsort"] == {"additive": "salt", "share_pct": 0.0, "talc_pct": 0.0}
    assert body["dnathread"] == {"letters_bn": 6.32, "nucleus_um": 6.0, "pulled": 0.0}
    assert body["downjacket"] == {"air_c": 20.0, "thickness_cm": 3.0, "filling": "dry"}
    behind = {"friction_deg": 30.0, "density": 1.8}
    assert body["retainingwall"] == {"height_m": 2.0, "foot_m": 1.0, **behind, "grip": 0.55}
    wedge = {"angle_deg": 7.0, "mu": 0.2, "spring_kn": 35.0}
    assert body["liftsafety"] == {"trip_m_s": 1.42, **wedge, "load_kg": 800.0}
    insect = {"mass_mg": 91.0, "speed_m_s": 2.0, "threads": 1}
    assert body["spidersilk"] == {**insect, "diameter_um": 3.93, "loss_pct": 50.0}
    assert body["liftweight"] == {"load_kg": 0.0, "weight_kg": 1360.0, "way": "up"}
    assert body["hummingbird"] == {"mass_g": 5.03, "span_cm": 11.6, "width_cm": 1.62}
    circuit = {"diodes": 4, "smoothed": True, "capacitor_uf": 2200.0, "load_ohm": 20.0}
    assert body["rectifier"] == {**circuit, "hertz": 50.0, "drop_v": 0.7}
    assert body["hibernate"] == {
        "burrow_c": 5.0,
        "torpor_d": 11.0,
        "awake_h": 27.8,
        "fat_g": 1551.0,
        "hibernates": True,
    }
    soil = {"soil_m": 1.0, "friction_deg": 38.0, "cohesion_kpa": 0.0, "density": 1.8}
    assert body["landslide"] == {"slope_deg": 30.0, **soil, "rain_mm": 50.0}
    spotted = {"line": "fe6302", "field_t": 0.29, "angle_deg": 60.0, "kelvin": 4000.0}
    assert body["zeeman"] == {**spotted, "motion_km_s": 2.0, "across": 0.0, "filter": "none"}
    assert body["gravitytunnel"] == {"distance_km": 9000.0, "earth": "uniform"}
    assert body["electroplating"] == {"metal": "silver", "current_a": 1.0, "area_cm2": 100.0}
    assert body["moonresonance"] == {"ahead_deg": 0.0, "longer_percent": 0.0, "pull": True}
    planets = {"venus": True, "jupiter": True, "earth": True, "others": True}
    assert body["perihelion"] == {**planets, "vulcan": 0.0, "einstein": False}
    stroke = {"current_ka": 30.0, "resistivity_ohm_m": 100.0, "distance_m": 20.0}
    assert body["stepvoltage"] == {**stroke, "span_m": 0.6, "angle_deg": 0.0}
    guessed = {"rate": 1.0, "planets": 0.2, "habitable": 1.0, "life": 1.0, "mind": 1.0}
    assert body["drake"] == {**guessed, "signal": 0.1, "years": 1000.0, "spread": 50.0}
    assert body["neutronstar"] == {"mass_suns": 1.0, "radius_km": 695_700.0}
    none_empty = {"empty_43": 0, "empty_61": 0, "empty_72": 0, "empty_75": 0}
    assert body["moseley"] == {"spot": "43", "order": "weight", **none_empty}
    assert body["fpu"] == {"springs": 32, "strength": 0.25, "method": "fine"}
    bouncing = {"speed_m_s": 8.0, "angle_deg": 45.0, "spin_s": 0.0}
    assert body["superball"] == {**bouncing, "grip": 0.76, "lift": 0.96}
    lunar = {"target": "apollo15", "prisms": "dusty", "distance_km": 385_000.0}
    assert body["moonmirror"] == {**lunar, "beam_arcsec": 1.0, "telescope_m": 3.5}
    pane = {"surface": "glass", "drop_mm": 2.0, "tilt_deg": 90.0, "per_cm2": 4.0}
    assert body["rainwindow"] == pane
    assert body["conveyor"] == {"mass_kg": 20.0, "speed_m_s": 2.0, "friction": 0.3, "belts": 1}
    assert body["tentpeg"] == {"wind_n": 40.0, "line_deg": 45.0, "lean_deg": 0.0, "peg": "loam_long"}
    assert body["squid"] == {"field_nt": 0.3, "area_mm2": 1.0, "bias_ua": 15.0}
    assert body["squidjet"] == {"water": 0.5, "jet_m_s": 7.0, "drag": 0.05, "jets": 1}
    track = {"across_kn_m": 12.0, "along_kn_m": 10.0, "rail": "uic60"}
    assert body["longrail"] == {"rail_c": 60.0, "neutral_c": 25.0, "push_cm": 15.0} | track
    under_a_tube = {"disc": "cd", "lamp_deg": 30.0, "eye_deg": 0.0}
    assert body["cdrainbow"] == {**under_a_tube, "tube_cm": 60.0, "place_mm": 40.0}
    assert body["halo"] == {"kind": "tumbling", "incidence_deg": 60.0, "sun_deg": 30.0, "nm": 580.0}
    cloud = {"side": "glory", "radius_um": 10.0, "spread_pct": 5.0}
    assert body["glory"] == {**cloud, "cloud_m": 800.0, "seat_pct": 40.0}
    fold = {"pull_pct": 50.0, "slant_deg": 84.0, "columns": 7, "strips": 5, "sheet_mm": 0.1}
    assert body["origami"] == fold
    assert body["hailstone"] == {"stone_cm": 6.0, "other_cm": 3.0, "drag": 0.5}
    flight = {"particle": "electron", "charge": 1, "from_below": True, "momentum_mev": 63.0}
    assert body["curvedtrack"] == {**flight, "field_t": 1.5, "plate_mm": 6.0}
    assert body["gaslimits"] == {"gas": "methane", "share_pct": 20.0, "room_m3": 40.0}
    watched = {"pattern": "fast", "step": 7, "dots": 3}
    assert body["vanishingdots"] == {**watched, "wide_cm": 15.0, "dot_deg": 0.6}
    assert body["snowball"] == {"sun_pct": 100.0, "gas_w_m2": 0.0}
    assert body["permafrost"] == {"soil": "silt", "mean_c": -6.0, "swing_c": 16.0, "through": 0.5}
    assert body["weighsun"] == {"system": "sun", "distance": 149.598, "lap": 365.256, "trial": 100_000.0}
    assert body["electricfence"] == {"voltage_kv": 8.0, "energy_j": 3.0, "body_ohm": 500.0}
    assert body["ignition"] == {"closed_ms": 4.0, "break_us": 10.0, "turns": 80.0, "gap_mm": 6.0}
    assert body["elephantcall"] == {"warmer_k": -1.0, "needs_db": 47.0, "pitch_hz": 15.0}
    pulled = {"tension_n": 10.0, "rope_g_m": 100.0, "second_g_m": 400.0}
    assert body["ropewave"] == {**pulled, "end": "wall", "flick_s": 0.15}
    assert body["upwelling"] == {"wind_m_s": 6.5, "latitude_deg": -15.0, "layer_m": 50.0}
    assert body["canedge"] == {"can": "330", "water_ml": 330.0, "shell_g": 14.0}
    assert body["ebbinghaus"] == {"ring": "small", "gap": 0.25}
    assert body["starcolour"] == {"temperature_k": 3779.0, "radius_sun": 640.0}
    assert body["starspectrum"] == {"temperature_k": 5772.0, "electron_pa": 20.0}
    sunset = {"latitude_deg": 47.0, "season": "equinox", "warm_k": 1.0}
    assert body["greenflash"] == {**sunset, "eye_m": 4.0, "haze": 0.02}
    vienna = {"length_m": 48.8, "width_m": 19.1, "height_m": 17.75}
    assert body["concerthall"] == {**vienna, "reverb_s": 2.0, "seat_m": 20.0, "focus_db": 0.0}
    assert body["taxinumbers"] == {"seed": 1994, "seen": 5, "guess": 900, "taxis": 500, "met": 5}
    assert body["stpetersburg"] == {"seed": 1713, "games": 1, "stake": 20, "bank": 1_000_000, "wealth": 1_000}
    hoped = {"seed": 29, "families": 14, "rule": "girl"}
    assert body["firstgirl"] == {**hoped, "most": 12, "girl_pct": 50.0}
    built = {"mass_kg_m2": 230.0, "leaves": 1, "gap_mm": 100.0}
    assert body["heavywall"] == {**built, "slit_mm": 0.0, "tone_hz": 500.0}
    massif = {"depth_m": 2450.0, "relief_m": 1600.0, "width_km": 20.0}
    assert body["warmrock"] == {**massif, "flow_mw_m2": 60.0, "conducts_w_mk": 3.0, "place": 0.5}
    row = {"atoms": 8, "spacing_nm": 0.3, "electrons": 1}
    assert body["bandgap"] == {**row, "gap_ev": 9.0, "warmth_c": 27.0, "light_nm": 550.0}
    fastened = {"size": 6, "starts": 1, "friction": 0.15, "torque_nm": 0.35}
    assert body["screwthread"] == {**fastened, "head": "rubs", "joint": "still"}
    pulled = {"friction": 0.12, "hand_n": 150, "spanner_cm": 15, "load_kn": 10}
    assert body["boltstretch"] == {"size": 8, "grade": "8.8", **pulled}
    assert body["ashcloud"] == {"rate_kg_s": 2e8, "speed_m_s": 350.0, "gas_pct": 4.0, "heat_c": 850.0}
    leafed = {"sheets": 100, "gap_mm": 50.0, "thickness_mm": 0.1}
    assert body["phonebooks"] == {**leafed, "friction": 0.73, "books": "whole"}
    pulled = {"open": 2, "reach_m": 0.3, "clothes_kg": 6.0, "depth_m": 0.4, "body_kg": 20.0}
    assert body["drawers"] == {**pulled, "child_kg": 0.0, "child": "still"}
    climber = {"person_kg": 70.0, "pace_min": 60.0, "step_cm": 16.6, "efficiency": 0.25}
    assert body["stairclimb"] == {"goal": "eiffel", **climber}
    milk = {"milk_g": 200.0, "start_c": 5.0, "goal_c": 60.0, "dry": 1.0}
    assert body["steamburn"] == {"scene": "gram", "end_c": 0.0, **milk}
    assert body["crust"] == {"way": "oven", "oven_c": 220.0, "water": 0.58, "minutes": 40.0}
    assert body["patina"] == {"place": "town", "years": 0.0, "runoff": 1.3, "ratio": 1.1}
    assert body["crackedglass"] == {
        "wall_mm": 8.0,
        "glass_c": 20.0,
        "water_c": 100.0,
        "transfer": 1000.0,
        "strength_mpa": 13.0,
        "kind": "soda",
        "spoon": False,
    }
    assert body["glassmaking"] == {
        "recipe": "sand",
        "soda": 13.0,
        "lime": 10.0,
        "temperature_c": 1400.0,
        "span": "minute",
    }
    assert body["glasstear"] == {"head_mm": 10.0, "tail_mm": 1.0, "cooling": 700.0, "depth_mm": 0.3}
    ball = {"speed_m_s": 22.3, "angle_deg": 45.0, "drag_per_m": 0.007}
    assert body["outfielder"] == {**ball, "top_m_s": 7.0, "wait_s": 0.5, "runner": "rule"}
    assert body["wedge"] == {"angle_deg": 15.0, "friction": 0.4, "push_n": 4000.0, "depth_mm": 40.0}
    sauna = {"air_c": 90.0, "humidity_pct": 10.0, "ladles": 0, "water_c": 60.0, "seconds": 0.0}
    assert body["sauna"] == sauna
    pot = {"hold_c": 90.0, "diameter_cm": 20.0, "height_cm": 12.0, "fill_pct": 75.0}
    assert body["potlid"] == {**pot, "heat_w": 1250.0, "minutes": 0.0}
    heard = {"tone": "football", "quake": "sumatra", "earth": "turns"}
    assert body["ringingearth"] == {**heard, "lat_deg": 47.4, "lon_deg": 8.5}
    assert body["risingland"] == {"years": -10500.0, "rate": 8.0, "decay": 4550.0}
    carried = {"group": 30, "threshold_pct": 23.0, "side_pct": 90.0}
    assert body["stadiumwave"] == {**carried, "reaction_s": 0.2, "rest_s": 2.0}
    liked = {"stars": [5, 2, 4, 4, 1], "table": "eight", "seed": 1994}
    assert body["recommender"] == {**liked, "rated": 5, "taste": 0.7, "chance": 0.6}
    assert body["stutterbrake"] == {"speed_kmh": 70.0, "steer_deg": 5.0, "ahead_m": 22.0, "road": "wet"}
    soaped = {"fuel": "soap", "drop_mn_m": 36.0, "length_cm": 6.0, "width_cm": 3.0}
    assert body["soapboat"] == {**soaped, "draft_mm": 0.5, "dish_cm": 40.0}
    assert body["thirdtone"] == {"first_hz": 880.0, "second_hz": 1100.0, "level_db": 80.0, "bend": "one_side"}
    spun = {"rpm": 3000.0, "radius_cm": 14.0}
    assert body["centrifuge"] == {**spun, "haematocrit_pct": 45.0, "cells": 15.0}
    assert body["pluckpoint"] == {"pluck_at": 0.5, "touch_at": 0.5}
    chop = {"grain": "wide", "span_cm": 26.0, "thick_mm": 19.0, "hand_kg": 0.58}
    assert body["karate"] == {**chop, "speed_m_s": 3.0, "push_n": 0.0}
    inflator = {"fuel": "azide", "grams": 80.0, "bag_l": 60.0, "temp_c": 150.0, "tablet_mm": 4.5}
    assert body["gasgenerator"] == inflator
    smoke = {"on": False, "kilovolts": 30.0, "grain_um": 3.0}
    assert body["smokefilter"] == {**smoke, "plates_m": 8.0, "speed_m_s": 1.0}
    turned = {"turn_deg": 0.0, "second_deg": 0.0, "third_deg": 0.0}
    assert body["tesseract"] == {**turned, "lamp": 1.5, "light": "lamp"}
    assert body["blinkers"] == {"first_s": 0.72, "second_s": 0.8, "late_s": 0.0}
    filmed = {"light": "screen", "light_hz": 180.5, "duty": 0.5, "fps": 30}
    assert body["rollingshutter"] == {**filmed, "readout_ms": 20.0, "exposure_ms": 4.0}
    assert body["missingpiece"] == {"tune": "ode", "cut": 7, "before": 14, "after": 14, "fill": "noise"}
    assert body["spacefill"] == {"kit": "tetrahedron", "count": 5, "pull": 0.0, "build": "ring"}
    assert body["chaosgame"] == {"sides": 3, "share": 0.5, "draw": "free", "points": 0, "seed": 1}
    ball = {"diameter_mm": 40.0, "wall_mm": 2.0, "layer_mm": 0.2, "width_mm": 0.45}
    assert body["layerprint"] == {**ball, "way": "whole", "support": "on", "done_pct": 0.0}
    assert body["randomplayer"] == {"moves": "", "you": "first", "way": "tree", "games": 1000, "seed": 1}
    tied = {"way": "hitch", "friction": 0.25, "rope_mm": 10.0, "post_mm": 100.0}
    assert body["knothold"] == {**tied, "load_n": 1000.0, "hand_n": 0.0}
    four = {"wheels": 4, "positions": 10, "way": "whole"}
    assert body["numberlock"] == {**four, "try_s": 2.0, "seed": 249}
    assert body["oilwave"] == {"wave_cm": 10.0, "film_mn_m": 30.0}
    walker = {"animal": "paludum", "times": 1.0, "riders": 0}
    assert body["waterstrider"] == {**walker, "tension_mn_m": 72.8, "contact_deg": 168.0}
    assert body["fourdegrees"] == {"vessel": "lab", "temp_c": 12.0, "frozen": 0.0}
    honey = {"viscosity_cm2_s": 350.0, "flow_ml_s": 0.08, "opening_mm": 8.0, "height_cm": 12.0}
    assert body["honeycoil"] == honey
    assert body["mirrorswap"] == {"mirror": "wall", "joint_deg": 0.0, "turn": "round", "angle_deg": 0.0}
    adrift = {"throw_m_s": 5.0, "drift_m_s": 0.1, "gap_m": 10.0, "way": "away"}
    assert body["spacethrow"] == {**adrift, "astronaut_kg": 225.0, "tool_kg": 4.0, "tools": 3}
    seated = {"person_kg": 75.0, "loose_kg": 0.0, "loose_hz": 2.0}
    assert body["weighinorbit"] == {**seated, "swings": 3, "where": "orbit"}
    fuel = {"diameter_mm": 8.2, "length_mm": 10.5, "burnup_gwd_t": 45.0}
    assert body["uraniumpellet"] == {**fuel, "coal_mj_kg": 29.3}
    flea = {"speed_m_s": 1.3, "push_mm": 0.91, "angle_deg": 39.0, "mass_mg": 0.7, "air": True}
    assert body["fleajump"] == {**flea, "load_ms": 100.0, "muscle_w_kg": 500.0, "share": 0.15}
    assert body["expandingspace"] == {"matter": 1.0, "dark": 0.0, "point": 24}
    assert body["vocalfolds"] == {"pressure_cm": 8.0, "tension": 1.0, "gap_mm": 0.36, "edges": "free"}
    thrown = {"speed_m_s": 15.0, "spin_s": 1.0}
    assert body["bolas"] == {**thrown, "cord_m": 1.2, "post_m": 0.05, "angle_deg": 75.0}
    bend = {"speed_kmh": 90.0, "radius_m": 70.0, "shift_cm": 15.0}
    assert body["leanoff"] == {**bend, "tyre_cm": 16.0, "height_m": 0.6}
    breeze = {"wind_m_s": 3.4, "spiral_pct": 0.0, "decrement": 0.02, "height_m": 18.0}
    assert body["chimneyspiral"] == breeze
    assert body["wallrider"] == {"speed_kmh": 40.0, "diameter_m": 10.0, "grip": 0.7, "height_m": 0.6}
    assert body["packets"] == {"loss_percent": 2.0, "most": 64, "seed": 4}
    ruler = {"target": "phi", "tolerance_pct": 2.0, "first": 0, "second": 1}
    assert body["goldenratio"] == {**ruler, "thing": "pentagram", "sticks": 14, "seed": 2}
    assert body["bombtest"] == {"way": "sensor", "splitters": 2, "loss_pct": 0.0}
    shot = {"speed_m_s": 30.0, "spin_rev_s": 40.0, "angle_deg": 10.0}
    assert body["topspin"] == {**shot, "height_m": 1.0, "court": "clay"}
    assert body["exitcrowd"] == {"pace_m_s": 1.5, "pillar": "none", "gap_m": 1.0, "seed": 1}
    assert body["randomparking"] == {"street": 40, "way": "random", "bay": 1.2, "seed": 1958}
    assert body["eightrules"] == {"rule": 30, "rows": 64, "start": "one", "seed": 1983}
    assert body["tiredbattery"] == {"charge": 1.0, "power_w": 1.0, "celsius": 20.0}
    assert body["dambreak"] == {"depth_m": 20.0, "drag": 0.005, "place_m": 150.0}
    assert body["riverwave"] == {"flow_m2_s": 2.0, "level_m": 1.5, "ramp_m": 0.8, "front_m": 5.0}
    ends = {"start_lat": 47.46472222222223, "start_lon": 8.549166666666666, "goal_lat": 35.765277777777776}
    assert body["shortestflight"] == {**ends, "goal_lon": 140.38555555555556, "finger_deg": 41.9}
    glass = {"vinegar_ml": 200.0, "strength": 5.0, "shell_g": 6.0}
    assert body["vinegaregg"] == {**glass, "change": "none", "hours": 0.0}
    assert body["howmuchbet"] == {"chance_pct": 60, "share_pct": 50, "tosses": 0, "seed": 1956}
    assert body["missingsquare"] == {"size": 6, "width_cm": 26.0, "laid": "full"}
    assert body["rockpaper"] == {"habit_pct": 50, "seed": 2018}
    assert body["twentytests"] == {"tests": 20, "level_pct": 5, "corrected": False, "seed": 7189}
    assert body["rocketequation"] == {"speed_km_s": 9.7, "exhaust_km_s": 4.5}
    assert body["revolvingdoor"] == {"outside_c": 0.0, "people_min": 5.0, "hold_s": 2.0, "shaft_m": 20.0, "rpm": 5.0}
    shaken = {"accel_g": 0.162, "magnitude": 7.6, "water_m": 2.0, "blows": 6.8, "depth_m": 3.8}
    assert body["liquefaction"] == shaken
    assert body["snowshoe"] == {"walker": "person", "sole": 1.0, "density": 150.0, "depth_cm": 60.0}
    assert body["ruby"] == {
        "host": "corundum",
        "field_ev": 2.23,
        "per_thousand": 10.0,
        "thick_mm": 5.0,
        "light": "daylight",
    }
    assert body["billionbeats"] == {"one": "shrew", "other": "bluewhale", "years": 0.0}
    assert body["impactodds"] == {"size_m": 60.0, "years": 80.0, "seed": 1908}
    assert body["camouflage"] == {"yellow": 0.0, "red": 0.0, "brown": 0.0, "ground": "gravel"}
    assert body["pegboard"] == {"shape": "fish", "look": "nails"}
    assert body["percolate"] == {"open": 0.59, "side": 40, "seed": 888}
    assert body["perioddoubling"] == {"growth": 2.8}
    assert body["musicbox"] == {"turn_s": 15.0, "rest_s": 1.0, "spare": True, "tune": "twinkle"}
    assert body["polereversal"] == {"rate_mm": 25.0, "ship_km": 30.0, "apart": 3.75}
    arms = {"mode": "material", "speed_km_s": 240.0, "pitch_deg": 15.0, "oval_percent": 7.0}
    assert body["galaxyspiral"] == {**arms, "pattern_km_s_kpc": 28.2, "radius_kpc": 5.0, "myr": 0.0}
    lens = {"steps": 11, "angle_deg": 62.0, "focal_mm": 920.0, "edge_mm": 8.0}
    assert body["lighthouse"] == {**lens, "murk_percent": 22.0, "flame_mm": 83.0}
    assert body["newtonprism"] == {"arrangement": "fan", "nm": 550.0, "width_mm": 2.0}
    texts = {"text": "Staunlabor", "changed": "Staunlabos"}
    assert body["hashing"] == {**texts, "rounds": 64, "short_bits": 12}
    assert body["wholewords"] == {"kind": "word", "mask_at": 15, "feedback": 0.3}
    held = {"vessel": "shell", "length_cm": 45.0, "mouth_cm": 4.5}
    assert body["seashell"] == {**held, "opening_cm2": 3.0, "skin_percent": 10.0, "room_db": 40.0}
    sung = {"voice": "a", "key": 37, "cents": 0.0, "sing_s": 2.0}
    assert body["pianoanswers"] == {**sung, "ring_s": 3.4, "free": "pedal", "held": 40}
    assert body["pythagoras"] == {"a_cm": 30.0, "b_cm": 40.0, "angle_deg": 90.0, "shape": "square"}
    assert body["meteorradiant"] == {"hours": 2.0, "look_deg": 50.0, "limit_mag": 6.5, "flight": "parallel"}
    assert body["highestmountain"] == {"height": 3.0, "gravity": 9.82, "strength": 100.0}
    assert body["ropeearth"] == {"ball": "earth", "extra_m": 1.0, "lift": "even"}
    assert body["magnitude"] == {"first": 8.0, "second": 7.0}
    assert body["venusphases"] == {"day": -200.0, "world": "around"}
    tub = {"sugar": 12.0, "overrun": 100.0, "start_um": 30.0}
    assert body["icecream"] == {**tub, "warm_c": -5.0, "days": 0.0}
    assert body["memorywire"] == {"angle_deg": 180.0, "bend_c": 20.0, "bath_c": 60.0, "shift_k": 0.0}
    assert body["dancingpair"] == {"pair": "pluto", "ratio": 0.12205, "distance": 1.0}
    assert body["corkpop"] == {"temperature_c": 20.0, "headspace_ml": 25.0, "time_ms": 0.0}
    assert body["stoutbubbles"] == {"angle_deg": 15.0, "bubble_um": 61.0, "gas_percent": 8.0}
    mill = {"pressure_pa": 3.0, "light_w_m2": 1000.0, "gap_k": 0.5}
    assert body["lightmill"] == {**mill, "vane_mm": 15.0, "friction_nnm": 1.0}
    assert body["glassfibre"] == {"wave_nm": 1550.0, "length_km": 6600.0, "amplifiers": 0}
    zipped = {"bend_mm": 8.0, "knob_mm": 0.5, "reach_mm": 3.0, "angle_deg": 25.0, "side_n": 20.0, "closed_mm": 20.0}
    assert body["zipper"] == {**zipped, "size": "5", "kind": "brass", "missing": "none"}
    assert body["cutdiamond"] == {"pavilion_deg": 40.75, "light_deg": 0.0, "stone": "diamond"}
    land = {"start": "scattered", "count": 20, "seed": 12, "rounds": 0.0}
    assert body["voronoi"] == {**land, "house_x": 700.0, "house_y": 700.0}
    assert body["evensexes"] == {"start_pct": 20, "cost": 1.0, "fathers_pct": 10, "seed": 1960}
    pipe = {"width_mm": 20.0, "speed_m_s": 0.05, "water_c": 20.0}
    assert body["inkthread"] == {**pipe, "inflow": "ordinary"}
    assert body["quorum"] == {"cells": 1.0, "loss_h": 1.0, "feedback": 9.0, "grows": True}
    assert body["valleyfog"] == {"month": 10, "gap_k": 4.0, "albedo": 0.75, "floor_share": 0.3, "hours": 0.0}
    assert body["greenleaf"] == {"chlorophyll": 40.0, "carotenoids": 10.0}
    assert body["morpho"] == {"index": 1.0, "gap_nm": 142.0, "tilt_deg": 0.0, "layers": 8}
    assert body["spirograph"] == {"ring_teeth": 96, "wheel_teeth": 60, "hole_pct": 70.0}
    shot = {"along_m": 400.0, "beside_m": 20.0, "muzzle_m_s": 840.0}
    assert body["gunshot"] == {**shot, "temperature_c": 20.0, "air": "brakes"}
    assert body["delayedrover"] == {"place": "mars", "day": 9856, "speed_cm_s": 4.2, "sight_m": 15.0}
    level = {"roll_deg": 0.0, "turn_deg_s": 0.0, "climb_m_s2": 0.0}
    assert body["drone"] == {**level, "pitch_deg": 15.0, "brake": 10.0, "air": "gust"}
    assert body["sudoku"]["way"] == "think" and len(body["sudoku"]["clues"].replace(".", "")) == 17
    assert body["shotput"] == {"athlete": "first", "counts": "body", "angle_deg": 45.0, "force_pct": 100.0}
    assert body["cloudform"] == {"temp_c": 25.0, "dew_c": 15.0, "lake_k": 0.0, "height_m": 2700.0}
    assert body["lightcogwheel"] == {"turns": 6.0, "distance_km": 8.633, "teeth": 720}
    person = {"sex": "male", "age_from": 30, "mass_kg": 70.0, "hour": 22.0}
    assert body["candlepower"] == {**person, "house_h": 3.0, "walk_h": 1.0, "run_h": 0.5, "people": 200}
    assert body["boubakiki"] == {"people": 20, "matches": 13, "chance": 0.5, "seed": 3034}
    assert body["brazilnut"] == {"size": 3.0, "lift": 1.0, "seed": 1}
    assert body["causality"] == {"wait_ms": 100.0, "angle_deg": 0.0, "group": 2}
    assert body["antimatter"] == {"power": 0.0, "kind": "positrons", "turned_pct": 33.0}
    couple = {"mother": "AO", "father": "BO", "receiver": "O", "product": "cells"}
    assert body["bloodtype"] == {**couple, "a_pct": 28.8, "b_pct": 7.3}
    drawn = {"kind": "all", "length": 8, "words": 5}
    assert body["password"] == {**drawn, "digits": 1, "rate": 21_975_500_000.0}
    lake = {"fish": 1000, "marked": 100, "caught": 100}
    assert body["capturefish"] == {**lake, "ready": 1.0, "lost_pct": 0.0, "seed": 22}
    steps = {"first_ms": 1000.0, "next_ms": 1000.0}
    assert body["eyejump"] == {"angle_deg": 22.0, "lead_ms": 50.0, **steps, "way": "jump"}
    assert body["cardanjoint"] == {"first_deg": 40.0, "second_deg": 40.0, "twist_deg": 0.0, "rpm": 1000.0}
    hammer = {"hammer_g": 100.0, "speed_cm_s": 75.0, "bounce": 0.6}
    assert body["airhockeyspin"] == {**hammer, "shape": "disc", "way": "push", "offset_mm": 30.0}
    turned = {"centre_deg": 97.0, "overlap_deg": 15.0, "speed_deg_s": 12.0, "delay_s": 0.4}
    assert body["upsidedownface"] == turned
    assert body["roast"] == {"mass_kg": 1.5, "oven_c": 180.0, "pull_c": 50.0}
    assert body["lavalamp"] == {"foot_c": 56.0, "drop_k": 15.0, "heavy_pct": 45.4}
    flown = {"height_km": 9.95, "warmer_k": 0.0, "humidity_pct": 40.0}
    assert body["contrail"] == {**flown, "a_pct": 23.0, "b_pct": 31.0, "seconds": 8.0}
    assert body["slipstream"] == {"gap_m": 0.15, "riders": 4, "speed_km_h": 40.0}
    comb = {"fins": 8, "height_mm": 50.0, "thick_mm": 1.0}
    assert body["coolingfins"] == {**comb, "power_w": 65.0, "wind": "fan"}
    bar = {"diameter_mm": 50.0, "frequency_hz": 50.0}
    assert body["hollowwire"] == {**bar, "hole_pct": 0, "metal": "copper"}
    assert body["poissonrain"] == {"accidents": 52, "way": "chance", "seed": 1946}
    assert body["badrandom"] == {"machine": "randu", "seed": 1, "points": 2000, "yaw_deg": 20.0, "tilt_deg": 15.0}
    assert body["spamfilter"] == {"mail": 92, "mailbox": "private", "learned": "own", "limit_pct": 90}
    assert body["oneminute"] == {"target_s": 60.0, "inner_s": 66.5, "spread_pct": 10.0, "way": "guess"}
    assert body["wrongpresent"] == {"guests": 12, "seed": 1706}
    grey = {"hue_left": 30.0, "hue_right": 150.0, "strength": 1.0, "left": 0.0, "right": 0.0, "share": 0.027}
    assert body["greystrip"] == grey
    assert body["databump"] == {"data": 1.0, "strength": 1.0, "mass_gev": 126.5, "seed": 8}
    assert body["fingerprint"] == {"needed": 12, "read": 0.8, "seed": 2}
    ring = {"kind": "pieces", "radius_km": 110_000.0, "look_deg": 27.0}
    assert body["saturnrings"] == {**ring, "thick_m": 10.0, "model_km": 1.0}
    stairs = {"rise_m": 24.0, "belt_m_s": 0.75, "walk_m_s": 0.5, "stand_steps": 2.0}
    assert body["escalator"] == {"people": 300, "share": 0.4, "queue": "mixed", **stairs}
    assert body["eulersolid"] == {"solid": "cube", "cuts": 1, "roofs": 0}
    assert body["rulercompass"] == {
        "way": "halve",
        "angle_deg": 60,
        "steps": 2,
        "mark_cm": 13.0,
        "corner_cm": 12.0,
    }
    assert body["doorhandle"] == {"steps": 15, "step_uc": 0.08, "leak_gohm": 200.0, "body_pf": 100.0}
    team = {"horse_kg": 700.0, "cart_kg": 1000.0, "rolling": 0.04}
    assert body["horsecart"] == {"push_n": 1000.0, "ground": "firm", **team}
    assert body["creakingdoor"] == {"speed_m_s": 0.05, "spring_n_m": 60.0, "mass_kg": 1.0, "stick_mu": 0.5}
    balance = {"made_g": 25.0, "water_l": 42.0}
    assert body["kidney"] == {"gfr_ml_min": 125.0, "sessions": 0, "hours": 4.0, **balance}
    voice = {"method": "tape", "speed": 2.0, "pitch_hz": 120.0}
    assert body["speedyvoice"] == {**voice, "piece_ms": 25.0, "tolerance_ms": 5.0}
    home = {"devices": 10, "power_w": 1.0, "off_h": 0.0, "kettle_l": 1.0, "shower_min": 4.0}
    assert body["standbypower"] == {**home, "days": 365}
    assert body["writingdoll"] == {"base_mm": 30.0, "tip_mm": 1.0, "pieces": 1, "shape": "hi"}
    stick = {"length_m": 0.7, "rod_kg": 0.1, "ball_kg": 0.12, "tip_kg": 0.03, "mark_m": 0.35}
    assert body["baton"] == {**stick, "up_m_s": 5.0, "along_m_s": 1.5, "turns_s": 2.0}
    jump = {"speed_m_s": 15.0, "ramp_deg": 25.0, "rate_deg_s": -45.0, "action": "none", "at_s": 0.3}
    machine = {"top_m_s": 30.0, "torque_nm": 300.0, "wheel_kg_m2": 0.638, "body_kg_m2": 60.0}
    assert body["motojump"] == {**jump, **machine, "slope_deg": 20.0}
    assert body["skijump"] == {"speed_m_s": 27.0, "flyer": "second", "surface": "hill", "ground_deg": 0.0}
    assert body["ollie"] == {"tail_m_s": 2.3, "foot_n": 20.0, "foot_m": 0.25, "grip": 0.8, "jump_m": 0.2}
    vault = {"run_m_s": 8.4, "grip_m": 4.4, "pole_pct": 102.0, "bar_m": 4.5}
    assert body["polevault"] == {**vault, "swing_m": 1.3, "swing_s": 1.2}
    assert body["archimedes"] == {"way": "slices", "cut_pct": 30.0, "stretch_pct": 100.0}
    assert body["wirelesscharge"] == {"gap_mm": 4.0, "offset_mm": 0.0, "quality": 100.0, "tuned": True}
    burst = {"shell": "5", "speed_m_s": 97.0, "scatter": 0.0}
    assert body["fireworks"] == {**burst, "drift_m_s": 0.0, "air": True}
    assert body["groupwave"] == {"wave_cm": 50.0, "waves": 5}
    assert body["distantthunder"] == {"distance_m": 5000.0, "celsius": 20.0, "humidity": 70.0}
    assert body["halfmoon"] == {"day": pytest.approx(-29.530588861 / 4)}
    assert body["binarycards"] == {"cards": 6, "number": 37, "slip": 0}
    drives = {"battery_wh_kg": 156.0, "electric": 0.825, "engine": 0.25}
    trip = {"vehicle": "car", "range_km": 500.0, "speed_km_h": 90.0, "glide": 16.0}
    assert body["batterycar"] == {**trip, **drives}
    pair = {"he_kg": 80.0, "she_kg": 50.0, "apart_m": 1.2, "offset_m": 0.4}
    assert body["deathspiral"] == {**pair, "turn_rad_s": 3.8, "closer": 1.0}
    spot = {"re": -0.123, "im": 0.745, "at_re": -0.5, "at_im": 0.0}
    assert body["mandelbrot"] == {**spot, "zeros": 0.0, "limit": 200, "shown": 40}
    assert body["cablereel"] == {"watts": 2000.0, "layers": 6, "room_c": 30.0}
    laid = {"tilt_deg": 90.0, "length_cm": 5.0, "straighten_h": 0.3}
    assert body["upwardstem"] == {**laid, "pot": "still", "disc_h": 2.0}
    mountain = {"shape": "cone", "height_m": 587.0, "slope_deg": 31.2, "share": 0.317}
    assert body["plumbline"] == {**mountain, "rock_kg_m3": 2500.0, "earth_kg_m3": 2500.0}
    assert body["atommilk"] == {"every": 24.0, "hours": 30.0}
    tap = {"diameter_m": 0.002, "speed_m_s": 0.5, "height_m": 0.3, "mode": "still"}
    assert body["tapbeads"] == {**tap, "wave_radii": 9.0, "ripple_m": 1e-6}
    assert body["pinhole"] == {"shape": "triangle", "hole_mm": 10.0, "distance_m": 0.5, "covered": 0.0}
    before_fire = {"width_m": 1.0, "distance_m": 5.0, "height_m": 1.5}
    assert body["bonfire"] == {**before_fire, "air_c": 5.0, "wind_m_s": 0.0, "board": False}
    assert body["lumens"] == {"kind": "wire", "temperature_k": 2700.0, "light_share": 0.4, "wavelength_nm": 555.0}
    whirl = {"grain_um": 3.0, "cyclones": 1, "wide_cm": 10.0}
    assert body["dustcyclone"] == {**whirl, "air_l_s": 17.0, "dust_kg_m3": 1500.0}
    assert body["noglare"] == {"layer_n": 1.38, "thickness_nm": 0.0, "glass_n": 1.52, "wave_nm": 550.0}
    assert body["mousefall"] == {"height_m": 30.0, "mass_kg": 4.0, "spread": 1.0}
    assert body["hammernail"] == {"push_n": 25.0, "path_m": 0.5, "hammer_kg": 0.5}
    gains = {"p": 0.2, "i": 0.0, "d": 0.0}
    assert body["autopilot"] == {**gains, "slope_deg": 4.0, "lag_s": 1.0, "capped": False}
    reach = {"upper_cm": 40.0, "fore_cm": 30.0, "x_cm": 30.0, "y_cm": 40.0}
    assert body["robotarm"] == {**reach, "who": "you", "side": "left", "shoulder_deg": 0.0, "elbow_deg": 30.0}
    counted = {"sample": "bolete", "crystal": "nai", "blur_pct": 7.5, "counts": 20_000}
    assert body["gammaspec"] == {**counted, "mark_kev": 661.7}
    assert body["gaussgun"] == {"front": 0, "behind": 3, "push_m_s": 0.1, "middle": "magnet"}
    cars = {"own_kg": 1400.0, "other_kg": 1400.0, "own_kmh": 50.0, "other_kmh": 50.0}
    assert body["headon"] == {**cars, "wall_kmh": 100.0}
    assert body["flush"] == {"valve_mm": 75.0, "bore_mm": 50.0, "level_mm": 105.0}
    land = {"share": 0.55, "people": 8_000_000}
    assert body["polling"] == {**land, "asked": 1000, "eager": 1.0, "seed": 4}
    assert body["hundredflood"] == {"period": 100, "years": 30, "drift": 0.0, "measured": 21, "seed": 3}
    assert body["smallvillages"] == {"chance": 0.6, "differ": 0.0, "smallest": 20, "seed": 3}
    assert body["friendsfriends"] == {"net": "eight", "uneven": 0.8, "links": 80, "seed": 1}
    assert body["herdimmunity"] == {"r0": 15.0, "vaccinated": 0.8, "clustered": 0.0, "meet": "neighbours"}
    assert body["warmcity"] == {"walls": 1.0, "stone": 2000.0, "green": 0.0, "wind_m_s": 1.0, "sun_w_m2": 850.0}
    grid = {"grid": "country", "rule": "even", "use": 1.0, "reserve": 0.2}
    duet = {
        "way": "duet",
        "open": "both",
        "left_hz": 1500.0,
        "left_glide": 5.0,
        "right_hz": 3000.0,
        "right_glide": -4.0,
    }
    assert body["birdduet"] == {**duet, "high_hz": 7000.0, "low_hz": 2000.0, "switch_hz": 3750.0}
    assert body["blackout"] == {**grid, "cut": 0, "acts": False}
    assert body["chemgarden"] == {"flow_ml_h": 7.0, "copper_mol_l": 0.05}
    assert body["blockchain"] == {"bits": 8, "altered": 0, "share": 0.1, "behind": 6}
    sobel = [-1, 0, 1, -2, 0, 2, -1, 0, 1]
    assert body["edgedetect"] == {"picture": "house", "noise": 0.0, "weights": sobel, "divisor": 4, "x": 10, "y": 22}
    assert body["wordlist"] == {"words": 15, "pace_s": 2.0, "pause_s": 0.0, "place": 8}
    assert body["wordvectors"] == {"a": "king", "b": "man", "c": "woman", "chess": 0, "rule": "usual"}
    assert body["ballbearing"] == {"driven": "inner", "ball_mm": 7.94, "balls": 9, "mass_kg": 100.0, "turns_min": 300.0}
    assert body["papertowel"] == {"width_mm": 0.1, "angle_deg": 0.0, "drying_g": 50.0, "time_min": 10.0}
    assert body["spinup"] == {"second_kg": 2.0, "first_rpm": 600.0, "second_rpm": 0.0, "press_n": 20.0}
    tube = {"length_m": 1.3, "bell_mm": 60.0, "passage_mm": 10.0, "formant_hz": 1500.0}
    assert body["didgeridoo"] == {**tube, "flow_l_s": 0.2, "cheeks_ml": 60.0, "sniff_s": 0.2, "blow_s": 1.5}
    neutron = {"nucleus": "hydrogen", "way": "chance", "offset": 0.0, "seed": 1942, "hits": 0}
    assert body["neutronbrake"] == neutron
    assert body["emptyforce"] == {"mirror": "perfect", "gap_nm": 1000.0, "thick_um": 100.0}
    assert body["collider"] == {"way": "resting", "beam_gev": 6800.0}
    assert body["moonface"] == {"moon": "moon", "distance": 1.0, "turn_h": 12.0, "gone": 0.0}
    assert body["jumpoff"] == {"diameter_m": 12540.0, "density": 1395.0, "jump_m": 0.45}
    plate = {"turns_s": 3.0, "height_m": 0.01, "radius_m": 0.12, "shape": "disc"}
    assert body["spinningplate"] == {**plate, "point_m": 0.003, "lean_deg": 2.0}
    swung = {"shorten_m": 0.05, "loss_j": 120.0, "push_ms": 1.0, "bend_deg": 0.0, "stretch_deg": 0.0}
    assert body["giantswing"] == {**swung, "hand": "auto"}
    assert body["trickroping"] == {"rope_m": 4.6, "gram_per_m": 60.0, "hand_hz": 2.0, "start_share": 0.6}
    looped = {"mug_g": 300.0, "below_deg": 0.0, "string_m": 0.6, "rod_mm": 7.0}
    assert body["loopingpendulum"] == {**looped, "mu": 0.34}
    assert body["spacegyros"] == {"angle_deg": 180.0, "minutes": 80.0, "gyros": 4, "pull": "on"}
    assert body["diabolo"] == {"size": "big", "spin_rpm": 400.0, "off_mm": 2.0, "back_cm": 0.0, "tilt_deg": 0.0}
    assert body["papersize"] == {"sheet": "a", "ratio": 1.5, "cuts": 0}
    assert body["shortestnet"] == {"width": 100.0, "height": 100.0, "way": "across", "gap": 0.0}
    assert body["carpet"] == {"length_m": 5.0, "thick_mm": 10.0, "nudge_m_s": 0.3, "resist": 0.0}
    clapping = {"count": 1000, "rate_hz": 4.0, "spread_pct": 14.5, "heed_hz": 0.65}
    assert body["applause"] == {**clapping, "mode": "evening", "seed": 1}
    assert body["fishbladder"] == {"balance_m": 30.0, "depth_m": 30.0}
    assert body["craneload"] == {"rope_m": 5.5, "speed_m_s": 1.5, "pushes": 2, "wait_s": 1.0}
    assert body["woodpecker"] == {"speed_ms": 3.8, "wood_kn_m": 13.0, "give_mm": 0.0, "brain_mm": 33.0}
    belt = {"speed_m_s": 5.0, "charge_uc": 20.0, "leak_gohm": 20.0}
    assert body["hairraiser"] == {**belt, "radius_cm": 15.0, "hairs_cm2": 5.0, "hair_cm": 20.0}
    shaken = {"slope_deg": 3.0, "shake_deg": 30.0, "swing_mm": 0.18}
    assert body["shakerfeed"] == {**shaken, "rate_hz": 50.0, "friction": 0.4}
    winter = {"outside_c": -10.0, "trip_km": 30.0, "speed_km_h": 80.0, "cabin_c": 20.0}
    assert body["winterrange"] == {**winter, "pump": False, "preheated": False}
    assert body["tumbledryer"] == {"load_kg": 5.0, "rpm": 1400.0, "dryer": "condenser"}
    assert body["firewalk"] == {"block": "steel", "bed_c": 500.0, "step_s": 0.5, "wood_kg_m3": 450.0}
    assert body["backspinhoop"] == {"speed_m_s": 3.0, "spin_per_s": 2.0, "friction": 0.3, "inertia": 1.0}
    assert body["swingingmasses"] == {"heavy_g": 160.0, "angle_deg": 90.0, "string_m": 0.5}
    hung = {"x_cm": 12.0, "y_cm": 5.6, "damping": 0.2, "height_cm": 3.0}
    crane = {"current_a": 30.0, "turns": 500.0}
    assert body["electromagnet"] == {**crane, "gap_mm": 20.0, "car_kg": 1200.0}
    assert body["magnetswitch"] == {"angle_deg": 0.0, "gap_mm": 0.2, "remanence_t": 1.2, "load_kg": 10.0}
    assert body["magnetpendulum"] == {**hung, "nudge_mm": 1.0}
    assert body["tanker"] == {"fill": 0.5, "brake_m_s2": 3.0, "speed_km_h": 50.0, "chambers": 1}
    assert body["slipperyice"] == {"temperature_c": -20.0, "radius_mm": 2.4, "load_n": 1.0}
    assert body["lidar"] == {"x_m": 2.0, "y_m": 1.5, "pane": "white", "error_ns": 0.2, "reach_m": 9.0}
    buttress = {"thrust_kn": 340.0, "foot_m": 15.0, "depth_m": 5.0, "pinnacle_kn": 100.0, "wall_m": 1.0, "way": "arm"}
    assert body["buttress"] == buttress
    assert body["protonmass"] == {"thing": "body", "mass_kg": 70.0, "stage": "whole"}
    tower = {"blocks": 20, "block_t": 35.0, "lift_m": 100.0, "homes": 100, "hour": 0.0}
    assert body["blocktower"] == tower
    assert body["picketfence"] == {"spacing_m": 0.15, "pickets": 100, "distance_m": 3.0, "beside_m": 0.0}
    assert body["flettner"] == {"wind_m_s": 6.0, "wind_deg": 90.0, "turns_min": 120.0}
    assert body["discusthrow"] == {"wind_m_s": 5.0, "speed_m_s": 25.0, "release_deg": 35.0, "tilt_deg": 25.0}
    assert body["longjump"] == {"athlete": "first", "angle_deg": 45.0, "pace": 100.0}
    assert body["hydrogenline"] == {"longitude": 50.0, "speed": -32.0, "rotation": 236.0}
    assert body["kitefly"] == {"wind_m_s": 5.0, "tilt_deg": 15.0, "mass_kg": 0.15, "reel_m_s": 2.0}
    assert body["bankedcurve"] == {"speed_kmh": 60.0, "radius_m": 100.0, "bank_deg": 15.0, "grip": 0.1}
    assert body["hiddenplanet"] == {
        "planet": "jupiter",
        "distance_ly": 33.0,
        "telescope_m": 6.0,
        "wave_um": 0.5,
        "disc": "off",
        "rough_nm": 5.0,
    }
    duster = {"gas": "isobutane", "tap": "vapour", "fill_g": 100.0, "flow_g_s": 1.0, "room_c": 20.0}
    assert body["spraycan"] == duster
    assert body["magicmug"] == {"coating": "mixture", "before": "cold", "drink_c": 90.0, "room_c": 20.0}
    assert body["magicnuclei"] == {"element": "tin", "neutrons": 82, "coupling": 0.0, "well": "flat"}
    ride = {"valley_m": 1350.0, "rise_m": 1120.0, "minutes": 10.0}
    assert body["earpop"] == {**ride, "opening_hpa": 26.0, "swallow": "never"}
    ear = {"drum_mm2": 59.4, "plate_mm2": 3.2, "lever": 1.3}
    assert body["earbones"] == {**ear, "behind": "inner", "bones": "with"}
    assert body["splittune"] == {"song": "twinkle", "shift_st": 0.0, "gap_ms": 125.0}
    assert body["doorcloser"] == {"kind": "frame", "mass_kg": 60.0, "spring_nm": 12.0, "oil_nms": 6.0}
    assert body["eggwhite"] == {"whisk_s": 1065.0, "yolk_drops": 0.0}
    assert body["sugarcurve"] == {"sugar_g": 75.0, "half_min": 56.0, "fasting_mmol_l": 5.0, "answer": 1.0}
    assert body["dough"] == {"stiffening": 1.6, "thinner_pct": 1.0, "yeast_g": 15.0}
    assert body["sauerkraut"] == {"temp_c": 18.0, "salt_pct": 2.0, "start_log": 5.0, "lactic": True}
    visitor = {"aside_m": 1.2, "away_m": 0.6}
    assert body["doorviewer"] == {"build": "wide", "side": "inside", "eye_mm": 15.0, **visitor}
    assert body["flytrap"] == {"gap_s": 10.0, "bulge_per_m": 10.0}
    leaf = {"surface": "air", "wax_deg": 105.0, "share_pct": 2.0, "roughness": 2.0}
    assert body["lotus"] == {**leaf, "volume_ul": 10.0, "tilt_deg": 15.0, "dirty": True}
    assert body["butterflyeffect"] == {"air": "wild", "digit": 3, "weather": 5, "t": 0.0}
    assert body["threeflips"] == {"seed": 1969, "games": 1, "first": "HHT", "second": "THH"}
    assert body["turnedice"] == {"width_m": 0.05, "under": 0.917}
    stages = {"see_ms": 200.0, "decide_ms": 300.0, "switch_ms": 80.0, "press_ms": 200.0}
    assert body["twotasks"] == {"delay_ms": 0.0, **stages}
    assert body["riverstones"] == {"stone_mm": 200.0, "wear_per_km": 0.01, "depth_m": 2.0}
    pump = {"bore_mm": 25.0, "stroke_cm": 30.0, "manner": "quick"}
    assert body["bicyclepump"] == {**pump, "bar": 6.0, "tyre_l": 1.3}
    assert body["lookback"] == {"target": 8, "way_pct": 100.0}
    sand = {"depth_m": 0.15, "side_m": 0.0, "coil_m": 0.25, "reject_us": 0.0}
    assert body["metaldetector"] == {"find": "silver", **sand}
    assert body["kochisland"] == {"steps": 0, "bend_deg": 60.0, "zoom": 1}
    assert body["tyrepressure"] == {"kind": "car", "mass_kg": 1400.0, "bar": 2.3}
    station = {"heat_mw": 3000.0, "hot_c": 280.0, "cold_c": 22.0, "share": 0.72}
    assert body["coolingtower"] == {**station, "cooling": "tower", "river_m3_s": 565.0}
    ship = {"latitude_deg": 40.0, "longitude_deg": -30.0, "declination_deg": 10.0}
    assert body["sextant"] == {**ship, "eye_m": 3.0, "reading_deg": 40.0, "clock_s": 0.0}
    cooker = {"dish_m": 1.0, "sun_w_m2": 850.0, "share": 0.42, "water_kg": 1.0, "loss_w_k": 0.92, "air_c": 20.0}
    assert body["sunoven"] == cooker
    roof = {"reflects": 0.981, "emits": 0.95, "noon_w_m2": 1000.0, "air_c": 30.0, "humidity_pct": 40.0, "wind_m_s": 1.0}
    assert body["coolroof"] == {**roof, "film": False}
    assert body["invisibleink"] == {"temperature_c": 180.0, "head_start": 100.0, "seconds": 1.0}
    assert body["photochrom"] == {"temperature_c": 21.0, "uv": 1.0, "seconds": 0.0, "start": 0.0}
    assert body["smog"] == {"hour": 12.0, "nox_ppb": 80.0, "ox_ppb": 60.0, "sun": 1.0}
    climb = {"slope_pct": 5.0, "oxygen_l": 2.5, "mass_kg": 80.0}
    assert body["bicyclegears"] == {**climb, "ring": 50, "sprocket": 22}
    assert body["antenna"] == {"frequency_mhz": 100.0, "length_m": 0.15, "coil": False}
    assert body["antikythera"] == {"years": 0, "day": 10.0, "teeth": 127, "offset_mm": 1.1}
    assert body["marsday"] == {"sol": 26, "shift_h": 16.0, "length_h": 8.0, "zone_h": -7.0}
    assert body["chandler"] == {"yielding_pct": 30.0, "chandler_m": 5.2, "yearly_m": 2.3}
    shares = {"electrolyser": 0.725, "cell": 0.507, "electronics": 0.96}
    task = {"hours": 10.0, "fills": 365.0, "price_ct": 3.0}
    assert body["hydrogenstore"] == {**shares, "squeeze_kwh_kg": 5.0, **task}
    assert body["tidalpower"] == {"range_m": 8.0, "wait_h": 3.0, "area_km2": 13.6, "turbines": 24}
    beakers = {"hot_c": 90.0, "cold_c": 35.0, "air_c": -18.0, "wall_w_m2k": 0.0}
    assert body["mpemba"] == {**beakers, "lid": False, "below_k": 12.0, "seed": 1}
    assert body["submarine"] == {"squeeze_kg_m": 38.7, "layer_kg_m3": 0.0, "offset_m": 1.0, "ballast_kg": 0.0}
    assert body["smallworld"] == {"people": 100, "friends": 4, "moved": 0, "other": 50, "seed": 5}
    assert body["sunsetlate"] == {"latitude_deg": 47.0, "season": "equinox", "air_c": 10.0}
    seat = {"widths_away": 2.5, "scatter_pct": 1.0}
    assert body["overshootdot"] == {**seat, "speed_pct_s": 50.0, "run_on_ms": 30.0}
    assert body["cablestay"] == {"arm_m": 100.0, "height_m": 45.0, "cables": 8, "built": 8, "spread": 0.0}
    readings = {"diameter_off_nm": 10_000.0, "spacing_off_fm": 0.001}
    assert body["countatoms"] == {**readings, "diameter_mm": 93.71081121, "zoom": 0.0}
    assert body["faintsmell"] == {"substance": "mercaptan", "tenths": 4.0, "room_m3": 50.0}
    assert body["fastestslide"] == {"run_m": 3.0, "depths_m": [0.05, 0.2, 0.4, 0.6, 0.8]}
    assert body["flamefridge"] == {"hot_c": 175.0, "room_c": 25.0, "cold_c": -10.0, "heat_w": 120.0, "share": 0.08}
    computer = {"speed_kmh": 20.0, "wheel_mm": 2105.0, "set_mm": 2105.0}
    assert body["bikecomputer"] == {**computer, "method": "time", "gate_s": 1}
    assert body["migrationbird"] == {"journey": "greenland", "compass": "stars", "course_deg": 135.4, "wind_km": 0.0}
    assert body["oceancurrent"] == {"fresh_sv": 0.25, "contrast_k": 20.0, "mixing_sv": 3.0}
    ringing = {"battery_v": 6.0, "spring_n_m": 60.0}
    assert body["doorbell"] == {**ringing, "inductance_mh": 40.0, "gong_mm": 3.0}
    twanged = {"length_cm": 15.0, "thickness_mm": 1.0}
    assert body["rulerbuzz"] == {**twanged, "gap_cm": 0.0, "material": "steel"}
    ticking = {"amplitude_deg": 270.0, "imbalance_ug_cm": 5.4, "turn_deg": 0.0, "posture": "upright"}
    assert body["watchbalance"] == {**ticking, "beats_h": 28_800, "temperature_c": 20.0, "spring": "alloy"}
    assert body["firstnumber"] == {"seed": 1974, "people": 100, "low": 10, "high": 65, "pull_pct": 36.0}
    assert body["flag"] == {"wind_ms": 5.0, "length_cm": 16.0, "mass_g": 80.0, "sheet": "paper"}
    assert body["wavepower"] == {"height_m": 1.5, "period_s": 8.0, "draft_m": 5.0, "brake": 100.0}
    assert body["welding"] == {"plate_mm": 5.0, "current_a": 200.0, "speed_mm_s": 5.5}
    spot = {"band": "2.4", "walls": "all", "material": "concrete", "antennas": 1, "apart_cm": 12.0}
    assert body["wifihole"] == {**spot, "loss_db": 45.0, "x_cm": 29.0, "y_cm": 20.0}
    assert body["supercapacitor"] == {"task": "fill", "power_w": 1000.0}
    talking = {"level_db": 60.0, "tone_hz": 1000.0, "tension_n_m": 513.0}
    assert body["microphone"] == {**talking, "gap_um": 20.0, "volts": 200.0, "resistor_gohm": 10.0}
    circling = {"particle": "proton", "field_t": 0.525, "radius_m": 0.115, "gap_kv": 4.0}
    assert body["cyclotron"] == {**circling, "tuned_percent": 0.0, "field": "uniform"}
    soft = {"edge_deg": 0.8, "distance_deg": 4.0}
    assert body["troxler"] == {**soft, "strength": 3.0, "jumps_per_s": 0.9}
    upright = {"dots": "all", "upside_down": False, "scattered": False}
    assert body["pointwalker"] == {**upright, "seed": 7, "cycle_s": 1.0}
    assert body["forgetting"] == {"gap_d": 1.0, "delay_d": 70.0, "after_h": 1.0}
    assert body["fuse"] == {"wire_mm": 0.5, "cable_mm2": 1.5, "current_a": 60.0}
    assert body["peltier"] == {"current_a": 2.0, "load_w": 10.0, "sink_k_w": 0.3}
    assert body["kettlesong"] == {"power_w": 2000.0, "bubble_mm": 1.0, "water_c": 20.0}
    listening = {"hz": 50.0, "tension_n_m": 10.0}
    assert body["stethoscope"] == {**listening, "length_cm": 60.0, "bell_mm": 30.0}
    assert body["flashmemory"] == {"wall_nm": 8.0, "size_nm": 30.0, "volts": 16.0, "bits": 2}
    assert body["ventriloquist"] == {"eye_deg": 2.14, "ear_deg": 9.2, "apart_deg": 8.0}
    assert body["precedence"] == {"delay_ms": 10.0, "level_db": 0.0, "speed": 5.3}
    assert body["overtonesing"] == {"pitch_hz": 150.0, "target_hz": 1200.0, "tight": 100.0}
    assert body["hearingage"] == {"hz": 1000.0, "level_db": 60.0, "ears": "men"}
    assert body["harddisk"] == {"pieces": 1000, "used_percent": 100.0, "height_nm": 3.0}
    assert body["twostreams"] == {"gap_ms": 250.0, "interval_st": 7.0, "listen": "whole"}
    still = {"first_percent": 20.0, "second_percent": 60.0, "curve": "saturating"}
    assert body["driftillusion"] == {**still, "steepness": 3.0, "turn_deg_s": 1.0}
    ride = {"speed_deg_s": 90.0, "turn_s": 60.0}
    assert body["dizzy"] == {**ride, "brake_s": 0.5, "tau_s": 8.89}
    ring = {"radius_m": 10.0, "rpm": 9.5, "height_m": 1.5}
    assert body["spinhabitat"] == {**ring, "throw": "drop", "speed_m_s": 3.0}
    assert body["banana"] == {"mass_g": 118.0, "count": 1, "person_kg": 70.0, "half_h": 5.0}
    noon = {"escape_km_s": 2.38, "radius_km": 1737.4, "kelvin": 390.0}
    assert body["airless"] == {**noon, "mass_u": 28.014}
    assert body["carbondioxide"] == {"molecule": "co2", "wavelength_um": 14.99, "celsius": 15.0}
    assert body["seawater"] == {"salt_g_l": 35.0, "pressure_bar": 60.0, "exchanger": True}
    assert body["mayonnaise"] == {"oil_ml": 150.0, "yolk_g": 17.0, "water_ml": 20.0, "whisk_um": 5.0}
    assert body["activecarbon"] == {"pore_nm": 1.0, "carbon_g": 6.0, "dye_mg_l": 10.0}
    assert body["buswait"] == {"every_min": 10.0, "spread": 1.0, "seed": 2}
    assert body["picturenails"] == {"nails": 2, "word": "ab"}
    thrown = {"hammer": "men", "thrower_kg": 110.0, "radius_m": 1.7}
    assert body["hammerthrow"] == {**thrown, "release_ms": 28.0, "turns": 4, "angle_deg": 42.0}
    jumper = {"mass_kg": 60.0, "stretch_m": 0.07, "moment": 0.5}
    assert body["trampoline"] == {**jumper, "loss": 0.15, "first_m": 0.3}
    pull = {"thread": "sewing", "pull_s": 1.0, "mass_kg": 0.5, "length_m": 0.5}
    assert body["whichthread"] == pull
    assert body["staircaseswitch"] == {"wiring": "stairs", "count": 2, "down": 1}
    assert body["threephase"] == {"wires": "six", "a_kw": 4.0, "b_kw": 4.0, "c_kw": 4.0}
    played = {"key": 25, "cents": 0.0, "sound": "octave", "hiss_pct": 10.0, "seed": 1}
    assert body["pitchfinder"] == {**played, "enough_pct": 90.0, "shift_ms": 3.0}
    assert body["trumpet"] == {"build": "whole", "extra_m": 0.0, "lips_hz": 320.0}
    assert body["cupphone"] == {"level_db": 45.0, "length_m": 30.0, "pull_n": 1.0, "thread": "free"}
    flasks = {"gas": "nitrogen", "hydrogen_bar": 1.5, "nitrogen_bar": 1.0, "dioxide_bar": 0.6}
    assert body["gasthermometer"] == {**flasks, "hot_c": 100.0, "error_mbar": 5.0, "seed": 1}
    balls = {"gas": "nitrogen", "temperature_c": 20.0, "limit": 2.0, "start": "equal", "seed": 1}
    assert body["gasspeeds"] == balls
    assert body["krakatoa"] == {"volcano": "krakatau", "station": "kew", "speed_m_s": 313.0, "wind_m_s": 0.0}
    assert body["ecg"] == {"axis_deg": 60.0, "cables": "right"}
    sounder = {"ground": "trough", "depth_m": 3700.0, "beam_deg": 30.0, "surface_c": 15.0}
    assert body["echosounder"] == {**sounder, "salt": 35.0, "place": -1.0, "tilt_deg": 20.0}
    assert body["tubelight"] == {"coat": "neutral", "layers": 4.0, "power_w": 40.0}
    motor = {"drive": "full", "rate": 500.0, "ramp": False}
    assert body["steppermotor"] == {**motor, "mass_kg": 0.3, "pull_n": 0.0}
    pair = {"taper": 0.05, "radius_m": 0.46, "play_m": 0.008, "track": "bend"}
    assert body["railwheel"] == {**pair, "bend_m": 2000.0, "start_m": 0.0, "speed_kmh": 100.0}
    assert body["followinggaze"] == {"angle_deg": 30.0, "gaze_deg": 0.0, "distance_m": 2.0}
    assert body["moonillusion"] == {"altitude_deg": 0.25, "distance_km": 384_400.0}
    assert body["tictactoe"] == {"board": ".........", "you": "x", "mistakes": 0.0}
    egg = {"before_s": 3.0, "hold_s": 0.2}
    assert body["eggspin"] == {**egg, "viscosity_pa_s": 0.032, "radius_m": 0.025}
    whistle = {"power_w": 300.0, "hole_mm": 3.0, "width_mm": 40.0}
    assert body["kettlewhistle"] == {**whistle, "gap_mm": 12.0, "spout_mm": 60.0}
    singing = {"level_db": 105.0, "off_hz": 0.0, "quality": 3000.0}
    assert body["glassbreak"] == {**singing, "wall_mm": 1.0, "scratch_um": 15.0}
    swing = {"cock_deg": 90.0, "shoulder_nm": 110.0}
    assert body["golfswing"] == {**swing, "push_nm": 0.0, "push_from_deg": 120.0}
    car = {"frame": "driven", "spin_rpm": 2500.0, "push_nm_deg": 250.0, "centre_nm_deg": 100.0}
    assert body["gyrocar"] == {**car, "brake_nms": 500.0, "load_kg": 0.0}
    assert body["cardhouse"] == {"lean_deg": 25.0, "table": 0.35, "card": 0.4, "storeys": 1}
    car = {"circle_m": 11.1, "wheelbase_m": 2.62, "front_m": 0.85, "rear_m": 0.812, "width_m": 1.789}
    assert body["parking"] == {**car, "parked_m": 1.789, "gap_m": 6.5, "angle_deg": 38.0, "ahead_m": 0.0}
    curve = {"secret": 37, "a1": 71, "a2": 18, "prime": 101}
    assert body["secretshare"] == {**curve, "reckoning": "remainders", "present": [2, 4], "guess": 60}
    lake = {"length_km": 72.3, "depth_m": 152.7, "wind_m_s": 20.0}
    assert body["seiche"] == {**lake, "fade_h": 24.0, "swing": "wind"}
    raft = {"row": "gap", "stiffness": 4.0, "push_percent": 6.0, "foreign_percent": 50.0, "per_m2": 1e12}
    assert body["bubbleraft"] == raft
    assert body["jelly"] == {"gelatine_g": 2.0, "set_c": 5.0, "now_c": 5.0}
    chances = {"engines": 0.39, "fuselage": 0.05, "fuel": 0.15, "rest": 0.02}
    assert body["planeholes"] == {"planes": 400, "hits": 1.0, **chances, "armour": "none"}
    assert body["silver"] == {"way": "foil", "layer_nm": 200.0, "area_cm2": 100.0, "minutes": 5.0}
    assert body["franckhertz"] == {"gas": "mercury", "volts": 0.0, "hold_v": 1.5, "way_mm": 0.05}
    assert body["windowglass"] == {"temperature_c": 20.0, "span": "cathedral", "height_m": 1.0, "cut": "even"}
    vessel = {"pressure_bar": 1.01325, "celsius": -110.0, "turned": 0.0}
    assert body["dryice"] == {**vessel, "ice_kg": 1.0, "room_m3": 10.0}
    assert body["melting"] == {"heat_kj_mol_ns": 2.0, "hole": False, "seed": 1}
    assert body["maxwelldemon"] == {"threshold": 1.0, "temperature_k": 300.0, "seed": 2}
    stroke = {"pair": "strip", "force_n": 1.0, "speed_m_s": 1.0}
    assert body["matchstick"] == {**stroke, "spots": 10, "strip_c": 100.0}
    assert body["findred"] == {"things": 30, "red_share": 1.0, "look_ms": 60.0, "start_ms": 400.0}
    assert body["trackballs"] == {"balls": 10, "targets": 4, "speed": 4.0, "look_ms": 70}
    pit = {"kind": "pit", "size_m": 1.0, "near_m": 2.0, "eye_m": 1.6}
    assert body["streetpainting"] == {**pit, "aside_m": 0.0, "back_m": 0.0, "viewer_m": 1.6}
    stripes = {"slope_deg": 45.0, "period_cm": 3.0, "across_cm_s": 2.0, "pattern": "stripes"}
    assert body["barberpole"] == {**stripes, "width_cm": 6.0, "height_cm": 18.0, "window": "slit", "way": "side"}
    perch = {"wire": "middle", "current_a": 200.0, "feet_cm": 5.0, "touch": "wire"}
    assert body["birdwire"] == {**perch, "line_kv": 20.0, "bird_kohm": 44.4}
    storm = {"swing_nt": 100.0, "period_min": 5.0, "ground_ohm_m": 10_000.0}
    assert body["solarstorm"] == {**storm, "length_km": 300.0, "line_kv": 765}
    circuits = {"volts_kv": 20.0, "first_nf": 47.0, "coupling": 0.1}
    assert body["teslacoil"] == {**circuits, "tuning_pct": 0.0, "loss_pct": 2.0}
    assert body["dimmer"] == {"blocked_deg": 90.0, "edge": "leading", "lag_ms": 10.5}
    assert body["ionwind"] == {"voltage_kv": 20.0, "gap_mm": 30.0, "onset_kv": 7.0, "area_cm2": 100.0}
    assert body["goldorigin"] == {"power": 7.0, "caught": 141}
    sent = {"tilt_deg": 60.0, "turn_deg": 40.0, "purity": 1.0}
    assert body["teleportation"] == {**sent, "distance_km": 143.0, "phone": "call"}
    assert body["decaychain"] == {"first": 0, "seconds": 31_557_600.0}
    assert body["aeolian"] == {"diameter_mm": 2.0, "wind_ms": 5.0, "length_m": 10.0, "wave_ms": 200.0}
    stroke = {"way": "pushed", "angle_deg": 45.0, "press_n": 3.0, "speed_m_s": 0.15}
    assert body["chalksqueak"] == {**stroke, "free_mm": 45.0}
    assert body["dram"] == {"power": True, "interval_s": 0.064, "temperature_c": 45.0}
    assert body["aluminium"] == {"current_ka": 300.0, "gap_cm": 4.5, "yield_pct": 95.0}
    assert body["editdistance"] == {
        "a": "KITTEN",
        "b": "SITTING",
        "keys": "alike",
        "typed": "GOTEL",
    }
    assert body["cueball"] == {**draw, "friction": 0.2, "restitution": 0.95}
    assert body["standup"] == {
        "lean_deg": 0.0,
        "shin_deg": 20.0,
        "seat_cm": 40.0,
        "speed_m_s": 0.0,
        "load_kg": 0.0,
        "load_at": "back",
    }
    assert body["ladder"] == {
        "angle_deg": 65.0,
        "friction": 0.3,
        "wall_friction": 0.0,
        "climber_kg": 75.0,
        "ladder_kg": 15.0,
    }
    assert body["oceanacid"] == {"co2_ppm": 425.6, "temp_c": 18.35}
    assert body["pressurecooker"] == {"valve_bar": 1.0, "edge_cm": 2.0, "height_m": 0.0}
    assert body["lakefreeze"] == {"air_c": -10.0, "depth_m": 5.0, "stir_m": 1.0, "world": "real"}
    cold = {"thing": "glasses", "room_c": 21.0, "humidity_pct": 50.0, "surface_c": 0.0, "seconds": 60.0}
    assert body["fogmirror"] == {**cold, "outside_c": 0.0, "outside_pct": 80.0}
    assert body["xraytube"] == {"metal": "tungsten", "voltage_kv": 100.0, "filter_mm": 2.5, "limb_cm": 5.0}
    assert body["flutter"] == {"wind_m_s": 18.77568, "damping": 0.005, "stiffness": 1.0}
    assert body["betadecay"] == {"nucleus": "radium", "partner": "shared", "mass_ev": 0.0, "seed": 1930}
    assert body["oklo"] == {"age_myr": 2000.0, "water": 1.5, "poison_b": 2.0}
    assert body["claycooler"] == {"air_c": 38.0, "humidity_pct": 15.0, "wind_m_s": 0.5, "water_l": 2.0}
    dice = {"source": "computer", "seed_bits": 16, "seed": 1905, "photon_seed": 1900, "bits": 0, "through": 0.7}
    assert body["quantumdice"] == dice
    assert body["clingballoon"] == {
        "density_uc": 20.0,
        "spot_cm": 7.0,
        "mass_g": 2.0,
        "friction": 0.6,
        "half_life_min": 30.0,
        "time_min": 0.0,
        "wall": "concrete",
    }
    assert body["climbingrope"] == {
        "left_rope_m": 5.0,
        "left_fall_m": 4.0,
        "right_rope_m": 20.0,
        "right_fall_m": 16.0,
        "mass_kg": 80.0,
        "stiffness_kn": 24.0,
    }
    floor = {"shake": "wave", "ground_s": 0.5, "amplitude_mm": 5.0}
    assert body["seismometer"] == {**floor, "own_s": 5.0, "damping": 0.7}
    mug = {"across_cm": 8.2, "depth_cm": 8.0, "steps_hz": 1.7}
    assert body["fmradio"] == {"kind": "crackle", "strength": 0.2, "spread": 5}
    assert body["coffeespill"] == {**mug, "sway_mm": 5.0, "second_mm": 0.7, "dying": 0.67}
    climb = {"home_deg": 47.5, "home_m": 735.0, "there_deg": 47.42, "there_m": 2941.0}
    assert body["gravitypendulum"] == {**climb, "rock_pct": 67.0, "warmer_c": 0.0}
    assert body["domains"] == {
        "rows": 24,
        "cols": 72,
        "spread": 2.0,
        "coupling": 1.0,
        "grip": 0.0,
        "seed": 436,
    }
    assert body["silo"] == {"diameter_m": 4.0, "height_m": 25.0, "friction": 0.3, "side": 0.67}
    assert body["nightsound"] == {"warmer_k": 1.0, "wind_m_s": 0.0, "distance_m": 800.0, "ear_m": 1.6}
    buckets = {"speed_pct": 25.0, "turn_deg": 165.0, "kept_pct": 100.0}
    assert body["pelton"] == {**buckets, "head_m": 1869.0, "jet_mm": 184.7}
    assert body["firehose"] == {
        "pressure_bar": 5.0,
        "jet_mm": 22.0,
        "hose_mm": 75.0,
        "people": 1,
        "open": True,
    }
    kernel = {"moisture_pct": 13.5, "air_c": 200.0, "hull_bar": 8.8, "hull": "whole", "seconds": 0.0}
    assert body["popcorn"] == kernel
    assert body["vulcanise"] == {"bridges": 0.0, "mass_kg_mol": 193.0, "atoms": 4.0}
    jump = {"mass_kg": 70.0, "least": 0.25, "most": 2.8, "depth_cm": 26.0, "lower_cm": 0.0, "give_cm": 30.0}
    assert body["forceplate"] == jump
    flue = {"height_m": 8.0, "diameter_m": 0.2, "inside_c": 150.0, "outside_c": 5.0, "losses": 13.0, "wall": "soot"}
    assert body["chimneydraft"] == flue
    leg = {"arrangement": "apart", "contact_w_k": 3.0, "flow_ml_min": 5.0, "ground_c": 0.0}
    tested = {"kind": "illness", "sick": 3.0, "sensitivity_pct": 99.0, "specificity_pct": 99.0, "tests": 1}
    assert body["bayestest"] == tested
    assert body["countercurrent"] == leg
    assert body["ketchup"] == {
        "diameter_mm": 14.0,
        "tilt_deg": 90.0,
        "rest_pa": 45.0,
        "wait_min": 10.0,
        "jolt_g": 1.0,
    }
    assert body["condensate"] == {"atoms": 40_000.0, "trap_hz": 187.0, "temperature_nk": 400.0}
    assert body["curling"] == {
        "thing": "stone",
        "way": "cw",
        "rpm": 7.5,
        "grip": "ring",
        "back": 0.5,
        "height_mm": 40.0,
    }
    assert body["crane"] == {"load_t": 0.0, "reach_m": 30.0, "counter_t": 11.2, "ballast_t": 0.0, "base_m": 3.8}
    assert body["dunes"] == {"wind": "finkel", "rear_m": 3.0, "front_m": 15.0}
    assert body["singingsand"] == {"sand": "even", "grain_mm": 0.16, "flow_mm": 5.0, "dry_m": 1.7}
    assert body["treewind"] == {
        "species": "pine",
        "roots": "shallow",
        "height_m": 25.0,
        "diameter_cm": 30.0,
        "wind_ms": 15.0,
    }
    assert body["geostation"] == {
        "height_km": pytest.approx(35_786.0326, abs=1e-4),
        "tilt_deg": 0.0,
        "lat_deg": 47.4,
        "east_deg": 10.7,
    }
    assert body["boatwalk"] == {
        "walker_kg": 70.0,
        "boat_kg": 80.0,
        "way_m": 2.1,
        "pace_ms": 0.7,
        "water": "none",
        "drag_n": 2.0,
    }
    assert body["boatlift"] == {
        "rising_t": 20.0,
        "sinking_t": 0.0,
        "gates": "open",
        "extra_cm": 0.0,
        "area_m2": 200.0,
        "height_m": 24.0,
    }
    assert body["shipgyro"] == {"height_m": 0.2, "period_s": 3.85, "brake_nms": 1000.0, "spin_rpm": 7600.0}
    assert body["pagerank"] == {"web": "town", "d": 0.85, "farm": 8, "caught": False, "homes": []}
    assert body["rcd"] == {"load_a": 10.0, "path_kohm": 1.0, "rated_ma": 30.0, "path": "ground"}
    jolt = {"energy_j": 150.0, "capacitance_uf": 100.0, "resistance_ohm": 80.0}
    assert body["defib"] == {**jolt, "strength": 0.8, "pacemaker": True}
    assert body["vformation"] == {"geese": 7, "gap_m": 0.2, "behind_m": 2.0, "span_m": 1.5}
    assert body["shockabsorber"] == {
        "damper_nsm": 0.0,
        "spring_nm": 20_000.0,
        "height_m": 0.05,
        "speed_kmh": 30.0,
    }
    assert body["meander"] == {
        "start": "one",
        "size_m": 100.0,
        "bends": 5,
        "width_m": 200.0,
        "depth_m": 6.0,
    }
    assert body["reactionwheel"] == {
        "scene": "turn",
        "angle_deg": 90.0,
        "torque_nm": 0.8,
        "start_rpm": 0.0,
        "load_nm": 0.25,
        "rods": False,
        "wheel_kg_m2": 0.84,
        "craft_kg_m2": 86868.0,
    }
    assert body["maze"] == {
        "way": "out",
        "kind": "long",
        "side": 14,
        "islands": 6,
        "seed": 20,
        "method": "hand",
    }
    assert body["hourglass"] == {
        "radius_m": 0.0275,
        "height_m": 0.215,
        "fill": 0.3,
        "density": 5230.0,
        "run_s": 1.16,
    }
    assert body["decibel"] == {"players": 1, "distance_m": 10.0, "rule": "stevens"}
    assert body["masking"] == {
        "kind": "two",
        "a_hz": 1000.0,
        "a_db": 80.0,
        "b_hz": 1200.0,
        "b_db": 50.0,
        "root_hz": 65.4,
        "chord_db": 80.0,
        "fall_db": 12.0,
    }
    assert body["samegrey"] == {
        "scene": "grounds",
        "dark": 38,
        "light": 242,
        "left": 128,
        "right": 128,
        "weight": 0.092,
        "spread": 1.0,
        "height": 2.0,
    }
    assert body["hulahoop"] == {
        "beat_hz": 2.0,
        "swing_m": 0.03,
        "hoop_m": 0.8,
        "launch": 1.0,
        "body": "hourglass",
    }
    assert body["honeycomb"] == {"kind": "square", "width_mm": 5.0, "rise_mm": 0.0, "raise_mm": 0.0}
    assert body["airbag"] == {"kmh": 50.0, "crumple_m": 0.45, "slack_m": 0.0, "hold": "belt"}
    assert body["sewing"] == {
        "stitch": 2.5,
        "cloth": 1.0,
        "pull": 1.0,
        "rate": 1000.0,
        "bobbin": 50.0,
        "loose": True,
    }
    assert body["linkage"] == {
        "linkage": "watt",
        "beam_cm": 20.0,
        "coupler_cm": 10.0,
        "long_cm": 25.0,
        "short_cm": 10.0,
        "pin_cm": 10.0,
        "turn_deg": 0.0,
    }
    assert body["dominoes"] == {
        "factor": 1.5,
        "gap": 0.35,
        "thickness": 0.125,
        "first_m": 0.008,
        "stones": 13,
        "knock": 1.5,
    }
    assert body["fusion"] == {"temp_mk": 15.7, "density_g_cm3": 162.0, "hydrogen": 0.34}
    watch = {"length_m": 0.00328354, "thickness_m": 0.000402, "temperature_c": 25.0, "stages": 15}
    assert body["quartz"] == pytest.approx(watch, rel=1e-6)
    assert body["oximeter"] == {"saturation": 0.98, "layer_mm": 0.1, "red_through": 0.02, "veins": 0.0}
    assert body["lightsail"] == {"edge_m": 100.0, "mass_kg": 100.0, "share": 0.9, "tilt_deg": 35.0}
    assert body["pairmaking"] == {"photon_mev": 2.614, "share_pct": 60.0, "field_t": 0.1, "metal": "lead"}
    assert body["microscopelimit"] == {"apart_nm": 120.0, "half_angle_deg": 67.5, "light_nm": 550.0, "medium": "oil"}
    assert body["silentchain"] == {"light_g": 50.0, "heavy_g": 150.0, "beat_hz": 1.5}
    throw = {"apart_m": 9.0, "up_m": 4.0, "speed_m_s": 15.0, "above_m": 0.0}
    assert body["fallingapple"] == {**throw, "apple": "falls", "late_s": 0.0, "air": "without"}
    assert body["fallinglight"] == {"light": "falls", "height_m": 22.5, "speed_um_s": 0.0, "rays_m": 100.0}
    assert body["faradaywaves"] == {"liquid": "water", "hz": 60.0, "depth_mm": 3.0, "shake_g": 0.5}
    assert body["stallcurrent"] == {"volts": 12.0, "load_mnm": 10.0, "held": False, "seconds": 0.0}
    assert body["nuclearbattery"] == {"years": 0.0, "couples": "ageing", "panel_m2": 50.0}
    wheels = {"tyres_permille": 10.0, "steel_permille": 0.65, "car_wheels": "tyres", "train_wheels": "steel"}
    assert body["rollingtyre"] == {"speed_km_h": 50.0, **wheels}
    assert body["atomhop"] == {"way": "lead", "celsius": 18.0, "years": 4.0, "seed": 1896}
    block = {"width_cm": 4.0, "block_g": 300.0}
    assert body["deadball"] == {**block, "drop_cm": 10.0, "ball_g": 30.0, "live": 0.8, "dead": 0.17}
    assert body["freereturn"] == {
        "course": "landing",
        "distance_km": 404400.0,
        "aim_km": 770.0,
        "push_m_s": 0.0,
        "push_h": 58.8,
    }
    assert body["stackedballs"] == {"drop_m": 1.5, "lower_g": 600.0, "upper_g": 58.0, "floor_e": 0.77, "ball_e": 0.75}
    from_here = {"height_m": 2.0, "distance_m": 4.2, "angle_deg": 45.0, "speed_m_s": 7.45}
    assert body["freethrow"] == {**from_here, "angle_error_deg": 1.0, "speed_error_pct": 1.0}
    assert body["seasalt"] == {"start": "fresh", "loss": "share", "age_myr": 0.0, "rivers": 1.0}
    yard = {"wagon_t": 80.0, "standing_t": 80.0, "release_m_s": 4.0}
    assert body["shunting"] == {**yard, "distance_m": 300.0, "resistance_permille": 1.0}
    assert body["numbersound"] == {"number": 200, "bits": 8, "reference_v": 5.0, "off_pct": 0.0}
    assert body["nylonrope"] == {
        "kind": "six_ten",
        "acid_g": 0.15,
        "amine_g": 0.22,
        "taker": "amine",
        "fineness_mg_m": 10.0,
        "speed_m_s": 0.5,
        "stretch": 1.0,
    }
    assert body["dropjet"] == {"height_cm": 50.0, "liquid": "water"}
    assert body["superheavy"] == {"element": "oganesson", "beam": 4.0, "days": 100, "seed": 2006}
    assert body["lightstring"] == {"supply_v": 230.0, "lamps": 20, "failed": 1, "lamp_w": 1.0, "bridge": 0.0}
    rowed = {"crew_kg": 84.0, "hull_kg": 14.0, "travel_m": 0.5, "rate": 34.0}
    assert body["rowingboat"] == {**rowed, "speed_m_s": 4.3}
    assert body["slingshot"] == {"aim_mkm": 1.92, "speed_km_s": 7.6, "angle_deg": 131.0}
    assert body["mars"] == {"day": 0.0, "push_km_s": pytest.approx(2.94517, rel=1e-5)}
    assert body["meteor"] == {"kind": "comet", "diameter_mm": 5.0, "speed_km_s": 59.0, "angle_deg": 45.0}
    assert body["areas"] == {"a_au": 17.94, "e": 0.9673, "parts": 12}
    assert body["choice"] == {"lamps": 8, "lean": 0.0, "start_ms": 300.0, "bit_ms": 31.0}
    assert body["stroop"] == {
        "word": 0.3,
        "colour": 0.2,
        "first": 0.8,
        "shift_ms": 80.0,
        "barrier": 15,
        "rest_ms": 300.0,
    }
    assert body["afterimage"] == {"hue_deg": 135.0, "stare_s": 20.0, "wall_m": 2.0}
    assert body["muscle"] == {"weight_g": 50.0, "gear": 1.0, "ratio": pytest.approx(0.20297, abs=1e-5)}
    assert body["bow"] == {"bow": "recurve", "force_n": 170.0, "draw_m": 0.48, "arrow_kg": 0.02}
    assert body["boomerang"] == {
        "speed_ms": 20.0,
        "spin_rev_s": 20.0,
        "lean_deg": 10.0,
        "climb_deg": 5.0,
        "mass_g": 70.0,
        "lift": 0.2,
    }
    assert body["boom"] == {"mach": 2.0, "height_m": 18_000.0, "air": "standard"}
    assert body["reverb"] == {
        "length_m": 30.0,
        "width_m": 14.0,
        "height_m": 12.0,
        "walls": "brick",
        "ceiling": "plaster",
        "floor": "wood",
        "people": 0,
        "cushions_m2": 0.0,
    }
    assert body["timbre"] == {
        "recipe": "square",
        "phase": "start",
        "lowest": 1,
        "highest": 1,
        "pitch_hz": 220.0,
    }
    assert body["golfball"] == {
        "speed_m_s": 74.66,
        "launch_deg": 10.9,
        "spin_rpm": 2686.0,
        "smooth_lift": "none",
    }
    assert body["heatpump"] == {"place": "house", "cold_c": -7.0, "warm_c": 35.0, "share": 0.38}
    assert body["telescope"] == {
        "kind": "kepler",
        "objective_mm": 1000.0,
        "eyepiece_mm": 25.0,
        "aperture_mm": 60.0,
        "pupil_mm": 4.0,
    }
    assert body["staging"] == {
        "rocket": "model",
        "tanks": "drop",
        "stages": 3,
        "structure": 0.1,
        "payload": 0.02,
        "exhaust_km_s": 3.4,
    }
    assert body["brakes"] == {
        "slow_kmh": 50.0,
        "more_kmh": 10.0,
        "reaction_s": 2.0,
        "road": "dry",
        "brakes": "abs",
    }
    assert body["engine"] == {"ratio": 10.0, "cylinders": 1, "wheel_kg": 10.0, "angle_deg": 0.0}
    assert body["gomboc"] == {
        "figure": "body",
        "oval": 0.1,
        "egg": 0.03,
        "weight": 0.0,
        "turn": 1.0,
        "depth": 0.9,
    }
    assert body["sandpile"] == {
        "view": "heap",
        "repose_deg": 34.0,
        "height_m": 0.5,
        "cohesion_pa": 0.0,
        "side": 30,
        "seed": 1987,
    }
    assert body["pulleys"] == {"parts": 4, "load_kg": 100.0, "friction": 0.09, "sheave_kg": 0.5, "hand_n": 250.0}
    assert body["cruising"] == {
        "speed_km_h": 50.0,
        "wind_km_h": 0.0,
        "drag_m2": 0.65,
        "mass_kg": 1800.0,
        "aux_kw": 0.5,
    }
    assert body["windturbine"] == {"wind_m_s": 8.0, "diameter_m": 126.0, "rest": 0.7, "mean_m_s": 6.0}
    assert body["washboard"] == {"speed_ms": 1.2, "mass_kg": 0.3, "seed": 1}
    assert body["reservoir"] == {
        "homes": 100_000.0,
        "supply": 1.15,
        "source": "sun",
        "volume_mm3": 1.0,
        "head_m": 400.0,
        "pipe_m": 3.0,
        "fill": 0.5,
    }
    assert body["resistance"] == {"rate": 4.58e-9, "cells": 2.4e8, "seed": 1943, "story": "before"}
    assert body["microwave"] == {
        "width_cm": 26.7,
        "depth_cm": 27.0,
        "height_cm": 18.8,
        "food_cm": 5.0,
        "ghz": 2.45,
        "quality": 20.0,
    }
    assert body["sodium"] == {"lamp": "sodium", "centre_nm": 589.0, "width_nm": 1.0, "thing": "red"}
    assert body["orbitals"] == {"n": 1, "l": 0, "m": 0, "seed": 1926}
    assert body["molecules"] == {"bonds": 2, "lone": 2, "push": 1.25}
    assert body["breath"] == {"into": "atmosphere", "poured_l": 0.5, "taken_l": 0.5, "seed": 18}
    assert body["ozone"] == {"air": "real", "chlorine_ppb": 3.24, "sun_deg": 60.0}
    assert body["binding"] == {"nucleons": 4, "pieces": 4, "way": "join"}
    assert body["iontrap"] == {"ion": "calcium", "volts": 1600.0, "mhz": 23.5, "field": "flip"}
    assert body["polymer"] == {"progress": 0.9, "balance": 1.0, "branched": 0.0, "seed": 1}
    assert body["radon"] == {"inflow_bq_m3_h": 46.0, "air_per_h": 0.1, "days": 0.0}
    assert body["saltice"] == {"ice_c": 0.0, "salt_g": 0.0, "heat_kj": 0.0}
    assert body["oilfilm"] == {"place": "dish", "oil_nl": 10.0, "read_m": 0.08, "error": 0.05, "slender": 1.0}
    assert body["glow"] == {"temperature_k": 1100.0, "law": "planck"}
    assert body["soap"] == {"tail": 12, "total_mmol": 0.0}
    assert body["still"] == {"pair": "spirit", "start_pct": 10.0, "times": 0}
    assert body["titration"] == {
        "acid": "hydrochloric",
        "indicator": "phenolphthalein",
        "strength_mol_l": 0.1,
        "flask_ml": 25.0,
        "drops": 0,
    }
    assert body["rust"] == {"coat": "zinc", "water": "tap", "scratch_mm": 2.0, "days": 0.0}
    assert body["voltaic"] == {
        "left": "zinc",
        "right": "copper",
        "lemons": 1,
        "resistance_ohm": 1727.0,
        "lamp": "red",
        "hours": 0.0,
    }
    assert body["eye"] == {
        "extra_mm": 1.5,
        "age": 30.0,
        "glass_d": 0.0,
        "book_m": 0.25,
        "pupil_mm": 4.0,
        "looks_at": "book",
    }
    assert body["conway"] == {"pattern": "rpentomino", "torus": False, "seed": 1970, "density": 0.3}
    assert body["quake"] == {
        "east_km": 0.0,
        "north_km": 0.0,
        "depth_km": 8.0,
        "magnitude": 4.0,
        "vp_km_s": 5.8,
        "vs_km_s": 3.36,
        "reading_s": 0.0,
    }
    assert body["sorting"] == {"cards": 20, "order": "shuffled", "seed": 1945, "many": 1_000_000, "speed": 1e8}
    assert body["lights"] == {"shape": "ring", "size": 7, "goal": "on", "seed": 5}
    assert body["greenhouse"] == {
        "solar_w_m2": 1361.0,
        "albedo": 0.3,
        "absorbed": 0.78,
        "co2_ppm": 278.0,
        "vapour": False,
    }
    assert body["clutch"] == {
        "rod_m": 1.0,
        "rod_kg": 0.5,
        "disc_kg": 3.0,
        "radius_m": 0.35,
        "at_m": 0.5,
        "shape": "disc",
        "start_deg": 20.0,
        "left": "free",
        "right": "clamped",
        "wait": "now",
    }
    assert body["hologram"] == {
        "eye_mm": 0.0,
        "away_mm": 250.0,
        "piece_mm": 100.0,
        "middle_mm": 0.0,
        "beam_deg": 45.0,
        "light": "laser",
        "nm": 633.0,
    }
    assert body["homopolar"] == {
        "diameter_m": 0.015,
        "thickness_m": 0.006,
        "ring_m": 0.0,
        "press_n": 0.005,
        "cell_ohm": 0.15,
    }
    assert body["photometer"] == {
        "left": "bulb25",
        "right": "bulb25",
        "length_m": 1.2,
        "position_m": 0.4,
        "open_share": 1.0,
        "grease": 0.2,
        "threshold": 0.01,
    }
    assert body["parrondo"] == {"epsilon": 0.005, "pattern": "AABB", "rounds": 100, "players": 1000, "seed": 1999}
    assert body["cylinder"] == {
        "front": "square",
        "back": "circle",
        "front_m": 0.3,
        "back_m": 0.3,
        "eye_m": 1.0,
        "around_deg": 0.0,
        "up_deg": 0.0,
    }
    assert body["bucket"] == {
        "bottom_d_m": 0.24,
        "depth_m": 0.25,
        "lid": False,
        "speed_m_s": 0.002,
        "pin_d_m": 0.003,
        "hz": 440.0,
        "on": False,
        "vessel": "bucket",
    }
    assert body["bottles"] == {
        "body_d_m": 0.07,
        "volume_m3": 0.00075,
        "neck_d_m": 0.0185,
        "neck_l_m": 0.09,
        "air_c": 20.0,
        "bottle": "wine",
        "melody": "scale",
    }
    assert body["piston"] == {
        "bore_m": 0.0065,
        "length_m": 0.1,
        "ratio": 3.0,
        "stroke_s": 0.1,
        "room_k": 293.15,
        "wall": "cools",
        "tinder": "cotton",
    }
    assert body["dilemma"] == {
        "opponent": "tft",
        "mistake": 0.0,
        "w": 0.99654,
        "temptation": 5.0,
        "generations": 200,
        "seed": 1980,
    }
    assert body["solar"] == {"source": "lamp", "distance_m": 0.3, "covers": [0.0, 0.0, 0.0, 0.0], "bypass": False}
    assert body["drum"] == {
        "radius_m": 0.15,
        "tension_n_m": 400.0,
        "density_kg_m2": 0.25,
        "m": 2,
        "n": 1,
        "lamp_hz": 217.0,
    }
    assert body["echo"] == {
        "length_m": 50.0,
        "diameter_m": 0.4,
        "air_c": 20.0,
        "hz": 250.0,
        "call": "clap",
        "place": "rim",
    }
    assert body["launcher"] == {
        "wheel1_m_s": 30.0,
        "wheel2_m_s": 20.0,
        "layout": "side",
        "elevation_deg": 10.0,
        "height_m": 1.0,
        "distance_m": 15.0,
        "air_kg_m3": 1.23,
    }
    assert body["front"] == {"depth_m": 2000.0, "warm_c": 20.0, "contrast_k": 8.0, "dew_c": 15.0}
    assert body["chill"] == {"air_c": -5.0, "wind_kmh": 30.0}
    assert body["ramp"] == {
        "angle_deg": 2.0,
        "length_m": 2.0,
        "ball_m": 0.04,
        "groove_m": 0.0,
        "mass_kg": 0.26,
        "count": 6,
    }
    assert body["tiles"] == {"offset": 0.5, "grey": 0.5, "mortar": 0.04}
    assert body["compass"] == {"lattice": "square", "spacing_m": 0.025}
    assert body["forest"] == {"lattice": "square", "size": 50, "density": 0.55, "seed": 1957}
    assert body["wander"] == {"steps": 1000, "seed": 1921, "walkers": 1000}
    assert body["teacup"] == {"speed_rpm": 30.0, "depth_m": 0.1}
    assert body["rattleback"] == {
        "height_m": 0.01,
        "across": 0.6429,
        "along": 0.036,
        "skew_deg": -1.72,
        "alpha": 13.04,
        "beta": 1.522,
        "gamma": 12.28,
    }
    assert body["ink"] == {"particles": 2000, "sticking": 1.0, "seed": 1981, "gap_mm": 0.508, "speed_mm_s": 2.5}
    assert body["terrella"] == {"field_t": 0.034, "energy_ev": 1000.0, "tilt_deg": 0.0}
    assert body["superconductor"] == {"cooling_gap_m": 0.01, "mass_kg": 0.02, "side": "above", "temperature_k": 77.0}
    assert body["bird"] == {"air_c": 22.5, "humidity_pct": 50.0}
    assert body["coins"] == {"sweep_m_s": 10.0}
    assert body["sinking"] == {"drop_m": 0.6, "accel_m_s2": 0.3, "top_m_s": 0.1, "eyes_open": False}
    assert body["tornado"] == {"angle_deg": 55.0, "power_kw": 1.5}
    assert body["sundial"] == {
        "half_width_m": 2.0,
        "hand_m": 2.1,
        "latitude_deg": pytest.approx(47.49889, abs=1e-5),
        "longitude_deg": pytest.approx(8.72861, abs=1e-5),
        "year": 2026,
        "day": 172,
        "clock_h": 12.0,
    }
    assert body["room"] == {
        "width_m": 4.0,
        "depth_m": 3.0,
        "height_m": 3.0,
        "eye_m": 1.5,
        "ratio": 2.0,
        "adult": {"along_m": -2.0, "height_m": 1.8},
        "child": {"along_m": 2.0, "height_m": 1.2},
    }
    assert body["reaction"] == {"f": 1.0, "kc": 1.0}
    assert body["ring"]["coil"]["voltage_v"] == 230.0
    assert [(r["material"], r["slit"], r["cold"]) for r in body["ring"]["rings"]] == [
        ("aluminium", False, False),
        ("copper", False, False),
        ("aluminium", True, False),
        ("aluminium", False, True),
    ]
    assert body["beam"]["tube"] == {
        "voltage_v": 200.0,
        "current_a": 1.5,
        "tilt_deg": 0.0,
        "turns": 130,
        "coil_radius_m": 0.15,
        "bulb_radius_m": 0.08,
        "gun_drop_m": 0.05,
    }
    assert body["beam"]["magnet"] == {
        "x_m": 0.02,
        "y_m": -0.05,
        "gap_m": 0.01,
        "moment_a_m2": 6.0,
        "length_m": 0.06,
        "north_in": True,
    }


async def test_the_sphere_answers_its_orbits_and_its_swing(client: AsyncClient):
    response = await client.post(f"{API}/sphere", json={})
    assert response.status_code == 200
    body = response.json()
    assert body["lowest_orbit_hz"] == pytest.approx(x.lowest_orbit_hz(x.Sphere()))
    assert body["gravity_share"] == pytest.approx(5 / 7)
    assert len(body["backbone"]) == 89
    assert body["backbone"][0]["angle_deg"] == 0.0
    rates = [o["rate_hz"] for o in body["backbone"]]
    assert rates == sorted(rates), "every orbit higher up is a faster one"
    swing = [p["rate_hz"] for p in body["swing"]]
    assert swing == sorted(swing, reverse=True), "and every wider swing a slower one"


async def test_a_hollow_ball_is_answered_with_its_own_share(client: AsyncClient):
    body = (await client.post(f"{API}/sphere", json={"ball": "hollow"})).json()
    assert body["gravity_share"] == pytest.approx(3 / 5)


async def test_the_coil_answers_its_figures_and_its_curve(client: AsyncClient):
    response = await client.post(f"{API}/coil", json={})
    assert response.status_code == 200
    body = response.json()
    fig = x.figures(x.CoilExhibit())
    assert body["figures"]["full_current_a"] == pytest.approx(fig.full_current_a)
    assert body["figures"]["peak_coupling_v_s_per_m"] == pytest.approx(fig.peak_coupling_v_s_per_m)
    curve = body["curve"]
    assert len(curve["x_m"]) == len(curve["flux_wb"]) == len(curve["coupling_v_s_per_m"]) == 241
    middle = len(curve["x_m"]) // 2
    assert curve["x_m"][middle] == pytest.approx(0.0, abs=1e-12)
    assert max(curve["flux_wb"]) == curve["flux_wb"][middle]


async def test_a_changed_build_changes_the_answer(client: AsyncClient):
    half = await client.post(f"{API}/coil", json={"supply_v": 4.5})
    assert half.json()["figures"]["full_current_a"] == pytest.approx(4.5 / 94.0)


async def test_the_plate_s_modes_come_lowest_first_each_moving_the_middle(client: AsyncClient):
    response = await client.get(f"{API}/chladni")
    assert response.status_code == 200
    body = response.json()
    lams = [mode["lam"] for mode in body["modes"]]
    assert lams == sorted(lams)
    assert round(lams[0], 3) == 24.270
    first = body["modes"][0]
    assert len(first["m"]) == len(first["n"]) == len(first["c"])


async def test_the_chair_answers_three_boxes_with_one_picture(client: AsyncClient):
    response = await client.get(f"{API}/chair")
    assert response.status_code == 200
    body = response.json()
    assert [b["figure"]["kind"] for b in body["boxes"]] == ["chair", "skewed", "scattered"]
    assert all(len(b["figure"]["segments"]) == 12 for b in body["boxes"])
    assert all(len(b["sight_lines"]) == 12 for b in body["boxes"])
    assert body["joint_count"] == 20
    assert body["tolerance_m"] == pytest.approx(1.62e-4, rel=0.01)
    # Every line of sight starts at the hole.
    assert all(line["a"] == [0.0, 0.0, 0.0] for b in body["boxes"] for line in b["sight_lines"])


async def test_the_ball_cannon_answers_how_high_one_to_five_balls_send_the_top_one(client: AsyncClient):
    response = await client.post(f"{API}/cannon", json={})
    assert response.status_code == 200, response.text
    body = response.json()
    assert [launch["balls"] for launch in body["launches"]] == [1, 2, 3]
    # The engine's: each compression damped against its own strike (2026-11-18).
    assert body["launches"][2]["times_drop"] == pytest.approx(3.877, abs=1e-3)
    assert {c["contact"] for c in body["contacts"]} == {0, 1, 2}
    assert len(body["impact"]["force_n"]) == 3
    two = await client.post(f"{API}/cannon", json={"balls": [{"diameter_m": 0.10}, {"diameter_m": 0.05}]})
    assert [launch["balls"] for launch in two.json()["launches"]] == [1, 2]
    # Up to five since 2026-12-17: the exhibit's three and 3.5 and 2.5 cm on top.
    sizes = (0.10, 0.07, 0.05, 0.035, 0.025)
    five = await client.post(f"{API}/cannon", json={"balls": [{"diameter_m": d} for d in sizes]})
    assert [launch["balls"] for launch in five.json()["launches"]] == [1, 2, 3, 4, 5]
    assert five.json()["launches"][4]["apex_m"] == pytest.approx(9.49, abs=0.01)


async def test_what_the_engine_refuses_is_a_400(client: AsyncClient):
    """Each field in its bounds, the two together not an exhibit."""
    too_big = await client.post(f"{API}/sphere", json={"shell_radius_m": 0.1, "ball_radius_m": 0.15})
    assert too_big.status_code == 400
    long_coil = await client.post(f"{API}/coil", json={"coil": {"length_m": 0.25}})
    assert long_coil.status_code == 400
    narrow_ball = await client.post(f"{API}/elephant", json={"jet": {"opening_m": 0.2}})
    assert narrow_ball.status_code == 400
    hole_past_ring = await client.post(f"{API}/smoke", json={"drum": {"hole_m": 0.5}})
    assert hole_past_ring.status_code == 400


@pytest.mark.parametrize(
    ("path", "payload"),
    [
        ("/sphere", {"shell_radius_m": 5}),
        ("/sphere", {"ball": "glass"}),
        ("/coil", {"supply_v": 230}),
        ("/coil", {"idle": "sometimes"}),
        ("/coil", {"coil": {"turns": 0}}),
        ("/coil", {"colour": "red"}),
        ("/elephant", {"jet": {"speed_m_s": 0}}),
        ("/elephant", {"ball": {"mass_kg": 2}}),
        ("/elephant", {"coanda": -1}),
        ("/smoke", {"room": {"draught_m_s": -1}}),
        ("/smoke", {"drum": {"diameter_m": 10}}),
        ("/cannon", {"balls": []}),
        ("/cannon", {"balls": [{"diameter_m": 0.1}] * 6}),
        ("/cannon", {"ball_restitution": 1.5}),
        ("/cannon", {"youngs_mpa": 0}),
        ("/cannon", {"drop_m": 10}),
    ],
)
async def test_what_the_schema_refuses_is_a_422(client: AsyncClient, path: str, payload: dict):
    assert (await client.post(API + path, json=payload)).status_code == 422


async def test_the_budget_runs_out_and_says_when_to_come_back(client: AsyncClient):
    from staunlabor.security import EXPERIMENT_RUNS

    # A question each, never asked before: a kept answer would cost nothing.
    allowed = [
        (await client.post(f"{API}/sphere", json={"shell_radius_m": 0.05 + i / 1000})).status_code
        for i in range(EXPERIMENT_RUNS.max_hits)
    ]
    refused = await client.get(f"{API}/chair")
    assert allowed == [200] * EXPERIMENT_RUNS.max_hits
    assert refused.status_code == 429
    assert "Try again in" in refused.json()["detail"]
    # The defaults are free: they spend nothing of the budget.
    assert (await client.get(f"{API}/defaults")).status_code == 200


async def test_an_office_behind_one_address_never_runs_out_on_the_same_questions(client: AsyncClient):
    """Every front page asks its cards' default builds: once kept, they cost
    no budget, so a crowd behind one address (an office, a proxy) loads the
    page as often as it likes (answer_cache)."""
    from staunlabor.security import EXPERIMENT_RUNS

    asked = [(await client.post(f"{API}/sphere", json={})).status_code for _ in range(2 * EXPERIMENT_RUNS.max_hits)]
    assert asked == [200] * (2 * EXPERIMENT_RUNS.max_hits)


async def test_the_platform_answers_its_spins_and_curves(client: AsyncClient):
    response = await client.post(f"{API}/platform", json={})
    assert response.status_code == 200
    body = response.json()
    fig = x.platform_figures(x.Body(), x.Platform())
    assert body["speed_ratio"] == pytest.approx(fig.speed_ratio)
    assert body["leaning"]["rev_per_s"] == pytest.approx(0.5)
    assert body["upright"]["pull_n"] == 0.0
    assert len(body["lean_curve"]) == 21
    assert body["stops_after_s"] == pytest.approx(fig.stops_after_s)


async def test_a_platform_without_friction_never_stops(client: AsyncClient):
    body = (await client.post(f"{API}/platform", json={"platform": {"friction_n_m": 0}})).json()
    assert body["stops_after_s"] is None


async def test_the_platform_refuses_what_is_out_of_bounds(client: AsyncClient):
    """The wire's bounds keep the arms and the trunk lighter than the body
    (at most 2 × 0.1 + 0.7), so the engine's own refusal is never reached here."""
    for payload in ({"body": {"arm_share": 0.3}}, {"body": {"mass_kg": 500}}, {"platform": {"radius_m": 0}}):
        assert (await client.post(f"{API}/platform", json=payload)).status_code == 422


async def test_the_race_answers_six_tracks_and_the_valley(client: AsyncClient):
    response = await client.post(f"{API}/race", json={})
    assert response.status_code == 200
    body = response.json()
    kinds = [t["kind"] for t in body["race"]["tracks"]]
    assert kinds == ["line", "cycloid", "circle", "parabola", "hyperbola", "hump"]
    fastest = min(body["race"]["tracks"], key=lambda t: t["time_s"])
    assert fastest["kind"] == "cycloid"
    assert body["race"]["cycloid_dips"] is True
    assert len(body["valley"]["starts"]) == 4
    assert all(abs(s["cycloid_time_s"] / body["valley"]["tautochrone_s"] - 1) < 1e-6 for s in body["valley"]["starts"])


async def test_a_sliding_block_is_faster_than_a_rolling_ball(client: AsyncClient):
    rolling = (await client.post(f"{API}/race", json={})).json()["race"]["tracks"][1]["time_s"]
    sliding = (await client.post(f"{API}/race", json={"ball": "sliding"})).json()["race"]["tracks"][1]["time_s"]
    assert rolling / sliding == pytest.approx((7 / 5) ** 0.5, rel=1e-9)


async def test_the_race_refuses_a_finish_out_of_reach(client: AsyncClient):
    assert (await client.post(f"{API}/race", json={"drop_m": 0.1, "run_m": 2.0})).status_code == 400
    assert (await client.post(f"{API}/race", json={"drop_m": 5})).status_code == 422


async def test_the_elephant_answers_where_its_ball_floats_and_the_tilt_it_falls_at(client: AsyncClient):
    response = await client.post(f"{API}/elephant", json={})
    assert response.status_code == 200
    body = response.json()
    figures = x.elephant_figures(x.Elephant())
    assert body["float_height_m"] == pytest.approx(figures.float_height_m)
    assert body["tilt_limit_deg"] == pytest.approx(figures.tilt_limit_deg)
    assert len(body["lift_curve"]) == 41
    assert body["side_curve"][0]["side_n"] == pytest.approx(0.0, abs=1e-12)
    assert body["tilt_curve"][0] == {"tilt_deg": 0.0, "height_m": figures.float_height_m, "offset_m": 0.0}


async def test_a_ball_the_air_cannot_lift_is_answered_with_nothing_to_float_at(client: AsyncClient):
    body = (await client.post(f"{API}/elephant", json={"jet": {"speed_m_s": 8}})).json()
    assert body["float_height_m"] is None
    assert body["tilt_limit_deg"] is None
    assert body["lift_off_m_s"] > 8
    assert body["side_curve"] == [] and body["tilt_curve"] == []


async def test_the_smoke_ring_answers_the_window_a_press_makes_a_ring_in(client: AsyncClient):
    response = await client.post(f"{API}/smoke", json={})
    assert response.status_code == 200
    body = response.json()
    figures = x.smoke_figures(x.SmokeExhibit())
    assert body["fastest_s"] == pytest.approx(figures.fastest_s)
    assert body["slowest_s"] == pytest.approx(figures.slowest_s)
    assert body["best"]["verdict"] == "ring"
    assert {p["verdict"] for p in body["presses"]} == {"too_fast", "ring", "too_slow"}


async def test_a_turbulence_threshold_below_every_ring_leaves_no_window(client: AsyncClient):
    body = (await client.post(f"{API}/smoke", json={"room": {"turbulent_reynolds": 1000}})).json()
    assert body["best_s"] is None and body["best"] is None


async def test_the_pendulum_wave_answers_its_lengths_and_how_far_apart_it_comes_back(client: AsyncClient):
    response = await client.post(f"{API}/wave", json={})
    assert response.status_code == 200
    body = response.json()
    assert len(body["pendulums"]) == 15
    assert [p["swings"] for p in body["pendulums"]] == list(range(51, 66))
    lengths = [p["length_m"] for p in body["pendulums"]]
    assert lengths == sorted(lengths, reverse=True), "the longest first"
    assert body["spread_deg"] == pytest.approx(0, abs=1e-9)
    assert body["textbook_spread_deg"] == pytest.approx(x.wave_figures(x.PendulumWave()).textbook_spread_deg)
    assert [g["groups"] for g in body["groups"]] == [2, 3, 4, 5]


async def test_a_wave_let_go_wider_than_its_tuning_comes_back_apart(client: AsyncClient):
    body = (await client.post(f"{API}/wave", json={"amplitude_deg": 30})).json()
    assert round(body["spread_deg"]) == 65


async def test_the_pendulum_wave_refuses_what_is_out_of_bounds(client: AsyncClient):
    for payload in ({"count": 2}, {"count": 31}, {"amplitude_deg": 90}, {"cycle_s": 1}):
        assert (await client.post(f"{API}/wave", json=payload)).status_code == 422
    # Within every field's bounds, a row whose lengths are not a pendulum's: the engine's 400.
    response = await client.post(f"{API}/wave", json={"cycle_s": 600, "longest_swings": 1})
    assert response.status_code == 400
    assert "outside" in response.json()["detail"]


async def test_a_date_is_looked_up_among_the_first_million_decimals_of_pi(client: AsyncClient):
    response = await client.post(f"{API}/pi", json={"day": 15, "month": 7, "year": 1970})
    assert response.status_code == 200
    body = response.json()
    assert body["decimals"] == 1_000_000
    assert (body["short"]["string"], body["short"]["first"], body["short"]["count"]) == ("150770", 142_782, 1)
    assert (body["long"]["string"], body["long"]["first"], body["long"]["positions"]) == ("15071970", None, [])
    assert [(e["string"], e["first"]) for e in body["examples"]][-1] == ("999999", 762)


async def test_a_date_the_calendar_does_not_have_is_refused(client: AsyncClient):
    for payload in ({"day": 32}, {"month": 13}, {"year": 0}, {"year": 10_000}, {"day": 1, "hour": 3}):
        assert (await client.post(f"{API}/pi", json=payload)).status_code == 422
    response = await client.post(f"{API}/pi", json={"day": 31, "month": 4, "year": 2001})
    assert response.status_code == 400
