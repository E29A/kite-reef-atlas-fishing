// Kite Reef Atlas — all counted content. Every number in the title, HUD and
// README is read from these arrays, so the counts can never drift apart:
// 90 species, 9 waters, 20 baits, 15 rods, 14 days, 15 quests.

export const WATERS = [
  { name: "Sunspill Bay",   tag: "warm shallows", sky: "#bfe8ff", sea: "#1fb6c9", deep: "#0b7f9e", sand: "#ffe3a3", unlock: 0 },
  { name: "Papaya Channel", tag: "fruit-fall current", sky: "#ffe9c9", sea: "#25bfae", deep: "#0d8a80", sand: "#ffd9a0", unlock: 0 },
  { name: "Coral Postcard", tag: "bright reef", sky: "#c9f2ff", sea: "#2a9df4", deep: "#1473c4", sand: "#fff0c2", unlock: 120 },
  { name: "Mangrove Maze",  tag: "green tunnels", sky: "#dff5d2", sea: "#3dbb7a", deep: "#1d7a52", sand: "#e8e0ae", unlock: 300 },
  { name: "Kitewind Strait",tag: "fast wind lane", sky: "#d6ecff", sea: "#3a7bd5", deep: "#21579e", sand: "#f2e3b3", unlock: 550 },
  { name: "Amber Lagoon",   tag: "golden stillness", sky: "#ffeecf", sea: "#35b5a8", deep: "#177e79", sand: "#ffe6ad", unlock: 850 },
  { name: "Moonmilk Deep",  tag: "pale drop-off", sky: "#e3e6ff", sea: "#4a6fd4", deep: "#2b4396", sand: "#e6ddc0", unlock: 1250 },
  { name: "Volcano Shelf",  tag: "black-sand heat", sky: "#ffd9c2", sea: "#2e8fa3", deep: "#175d75", sand: "#d9c8a9", unlock: 1750 },
  { name: "Aurora Trench",  tag: "sky-fire water", sky: "#d9f7e8", sea: "#2f7fd0", deep: "#1b4f96", sand: "#eee3ba", unlock: 2400 },
];

// 10 species per water, 90 in total. Rarity 0 common .. 4 legend (one per water).
const NAMES = [
  ["Sunsmelt","Palm Perch","Biscuit Bream","Lemon Sardine","Dune Mullet","Copper Rasbora","Picnic Goby","Honey Anchovy","Marigold Koi","Queen Sunspill"],
  ["Papaya Tetra","Melon Catfish","Guava Gar","Plantain Pike","Mango Moonfish","Fig Barb","Tamarind Trout","Coconut Cod","Banana Bannerfish","Grandmother Papaya"],
  ["Postcard Tang","Stamp Angelfish","Souvenir Surgeon","Parcel Puffer","Airmail Anthias","Inkwell Idol","Envelope Eel","Postmark Parrotfish","Sealed Seahorse","The Coral Postmaster"],
  ["Maze Minnow","Root Runner","Shade Shad","Tunnel Tilapia","Leaf Lurker","Mudskipper Major","Canopy Carp","Vine Viperfish","Pond Lantern","Old Mangrove King"],
  ["Kitefin","Gale Glider","Tailwind Tuna","Squall Skate","Ribbon Ray","Draft Darter","Monsoon Mackerel","Zephyr Zander","Storm Sailfish","Admiral Kitewind"],
  ["Amber Tetra","Honeycomb Haddock","Resin Roach","Goldleaf Guppy","Syrup Snapper","Candlefish","Toffee Tarpon","Pollen Perch","Amberjack Minor","The Amber Empress"],
  ["Moonmilk Minnow","Pale Pilchard","Starfall Sprat","Comet Codling","Eclipse Eel","Nebula Nibbler","Orbit Opah","Crater Carp","Lunar Lanternfish","Mother Moonmilk"],
  ["Ashfin","Ember Eel","Basalt Barb","Pumice Perch","Sulphur Snapper","Obsidian Opah","Lava Lamprey","Cinder Cichlid","Magma Mahi","The Volcano Warden"],
  ["Aurora Anchovy","Prism Pike","Spectrum Skate","Veilfish","Halo Haddock","Ion Idol","Polar Pollock","Shimmer Sharklet","Crownfin","The Aurora Leviathan"],
];
const HUES = [42, 18, 200, 130, 215, 36, 258, 12, 165];
export const SPECIES = NAMES.flatMap((row, w) => row.map((name, i) => ({
  name, water: w,
  rarity: i === 9 ? 4 : i >= 8 ? 3 : i >= 6 ? 2 : i >= 3 ? 1 : 0,
  hue: (HUES[w] + i * 17) % 360,
  baseKg: [0.3, 0.8, 1.8, 4.5, 14][i === 9 ? 4 : i >= 8 ? 3 : i >= 6 ? 2 : i >= 3 ? 1 : 0] * (1 + w * 0.22),
  price: [6, 16, 42, 120, 650][i === 9 ? 4 : i >= 8 ? 3 : i >= 6 ? 2 : i >= 3 ? 1 : 0] * (1 + w * 0.3),
  fight: 0.55 + i * 0.16 + w * 0.05,
})));

export const BAITS = [
  "Bread Crumb","Sweetcorn","Prawn Tail","Glow Worm","Papaya Cube","Silver Spoon","Feather Fly","Crab Paste",
  "Moon Moth","Kite Ribbon","Amber Bead","Chilli Squid","Pearl Jig","Mangrove Seed","Storm Spinner","Aurora Fly",
  "Volcano Shrimp","Golden Grub","Prism Lure","Legend Bait",
].map((name, i) => ({ name, price: 4 + i * 7, power: 1 + i * 0.14, hue: (i * 37) % 360 }));

export const RODS = [
  "Bamboo Whisper","Harbour Starter","Papaya Flex","Coral Caster","Mangrove Reach","Kitewind Pro","Amber Arc",
  "Moonmilk Long","Volcano Stiff","Aurora Carbon","Reef Runner","Gale Master","Trench Tamer","Sunspill Royal","Atlas Rod",
].map((name, i) => ({ name, price: 60 + i * 140, power: 1 + i * 0.18, hue: (i * 29 + 20) % 360 }));

export const QUESTS = [
  "Catch 5 fish", "Catch a rare fish", "Land a Perfect Ring x3", "Earn 200 coins in a day",
  "Find 10 species", "Catch a 5 kg fish", "Visit 3 waters", "Land a Perfect Ring x5",
  "Catch an epic fish", "Earn 800 coins in a day", "Find 40 species", "Catch a 12 kg fish",
  "Buy a new rod", "Catch a legend", "Win the Day-14 Atlas Weigh-In",
];
export const WEATHER = ["Sunny", "Breeze", "Golden Calm", "Warm Rain", "Kite Wind", "Glass Sea"];
export const DAYS = 14;
export const RARITY = ["Common", "Uncommon", "Rare", "Epic", "LEGEND"];
