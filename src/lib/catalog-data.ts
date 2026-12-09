export interface SeedProductInput {
  name: string;
  slug: string;
  description: string;
  category: "Jackets" | "Shirts" | "Trousers" | "Ties" | "Belts" | "Loafers";
  subCategory: string;
  styleTag: "formal" | "smart-casual" | "business-casual" | "evening";
  color: string;
  fabric: string;
  imageUrl: string;
  costPrice: number;
  basePrice: number;
  currentPrice: number;
  maxPriceCap: number;
  minMarginPercent: number;
  stock: number;
  autoPricingEnabled: boolean;
  competitors: {
    competitorName: string;
    price: number;
    url: string;
  }[];
}

export const SEED_PRODUCTS: SeedProductInput[] = [
  // JACKETS (4)
  {
    name: "Milanese Unstructured Navy Blazer",
    slug: "milanese-unstructured-navy-blazer",
    description:
      "Tailored in northern Italy from breathable Super 120s hopsack wool. Half-canvas construction with natural shoulders, horn buttons, and pick-stitched lapels for effortless boardroom-to-evening versatility.",
    category: "Jackets",
    subCategory: "Tailored Blazers",
    styleTag: "formal",
    color: "Navy",
    fabric: "100% Super 120s Hopsack Wool",
    imageUrl:
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80",
    costPrice: 245,
    basePrice: 540,
    currentPrice: 520,
    maxPriceCap: 640,
    minMarginPercent: 25,
    stock: 14,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 525, url: "https://example.com/savile/navy-blazer" },
      { competitorName: "Mr. Porter", price: 585, url: "https://example.com/mrporter/navy-blazer" },
      { competitorName: "SuitSupply", price: 549, url: "https://example.com/suitsupply/navy-blazer" },
    ],
  },
  {
    name: "Mayfair Charcoal Double-Breasted Overcoat",
    slug: "mayfair-charcoal-double-breasted-overcoat",
    description:
      "An architectural six-button overcoat cut from dense Melton wool-cashmere blend. Designed to layer cleanly over structured tailoring with peak lapels and a deep center vent.",
    category: "Jackets",
    subCategory: "Overcoats",
    styleTag: "formal",
    color: "Charcoal",
    fabric: "90% Virgin Wool, 10% Cashmere",
    imageUrl:
      "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80",
    costPrice: 340,
    basePrice: 780,
    currentPrice: 780,
    maxPriceCap: 920,
    minMarginPercent: 25,
    stock: 3, // Low stock to demonstrate scarcity pricing protection
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 795, url: "https://example.com/savile/overcoat" },
      { competitorName: "Mr. Porter", price: 860, url: "https://example.com/mrporter/overcoat" },
      { competitorName: "Nordstrom Men", price: 760, url: "https://example.com/nordstrom/overcoat" },
    ],
  },
  {
    name: "Tuscany Camel Cashmere Sport Coat",
    slug: "tuscany-camel-cashmere-sport-coat",
    description:
      "Featherweight brushed wool-cashmere jacket in warm camel. Features patch pockets, soft Neapolitan spalla camicia shoulders, and smoked mother-of-pearl buttons.",
    category: "Jackets",
    subCategory: "Sport Coats",
    styleTag: "smart-casual",
    color: "Camel",
    fabric: "70% Merino Wool, 30% Cashmere",
    imageUrl:
      "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=900&q=80",
    costPrice: 290,
    basePrice: 650,
    currentPrice: 615,
    maxPriceCap: 760,
    minMarginPercent: 22,
    stock: 9,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 620, url: "https://example.com/mrporter/camel-coat" },
      { competitorName: "SuitSupply", price: 645, url: "https://example.com/suitsupply/camel-coat" },
      { competitorName: "Nordstrom Men", price: 660, url: "https://example.com/nordstrom/camel-coat" },
    ],
  },
  {
    name: "Brera Espresso Suede Bomber Jacket",
    slug: "brera-espresso-suede-bomber-jacket",
    description:
      "Supple Italian goat suede blouson finished with tonal ribbed knit trim, two-way brushed nickel zipper, and breathable cupro lining.",
    category: "Jackets",
    subCategory: "Leather & Suede",
    styleTag: "smart-casual",
    color: "Espresso",
    fabric: "100% Full-Grain Goat Suede",
    imageUrl:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
    costPrice: 310,
    basePrice: 690,
    currentPrice: 690,
    maxPriceCap: 820,
    minMarginPercent: 22,
    stock: 7,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 740, url: "https://example.com/mrporter/suede-bomber" },
      { competitorName: "Nordstrom Men", price: 710, url: "https://example.com/nordstrom/suede-bomber" },
      { competitorName: "Savile & Co.", price: 695, url: "https://example.com/savile/suede-bomber" },
    ],
  },

  // SHIRTS (6: 3 Dress Shirts + 3 Casual Shirts)
  {
    name: "Como Crisp White Egyptian Poplin Shirt",
    slug: "como-crisp-white-egyptian-poplin-shirt",
    description:
      "Woven from 120/2 double-twisted Egyptian cotton for a luminous, crisp handfeel. Tailored with a classic spread collar, removable brass collar stays, and Trocas shell buttons.",
    category: "Shirts",
    subCategory: "Dress Shirts",
    styleTag: "formal",
    color: "White",
    fabric: "100% 120/2 Egyptian Cotton Poplin",
    imageUrl:
      "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=900&q=80",
    costPrice: 58,
    basePrice: 165,
    currentPrice: 154,
    maxPriceCap: 195,
    minMarginPercent: 25,
    stock: 28,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 158, url: "https://example.com/savile/white-poplin" },
      { competitorName: "SuitSupply", price: 169, url: "https://example.com/suitsupply/white-poplin" },
      { competitorName: "Nordstrom Men", price: 175, url: "https://example.com/nordstrom/white-poplin" },
    ],
  },
  {
    name: "Jermyn Sky Blue Herringbone Dress Shirt",
    slug: "jermyn-sky-blue-herringbone-dress-shirt",
    description:
      "Subtle tonal herringbone weave in pale sky blue, crafted for year-round tailoring. Features single-needle side seams, mitered cuffs, and a structured cutaway collar.",
    category: "Shirts",
    subCategory: "Dress Shirts",
    styleTag: "formal",
    color: "Light Blue",
    fabric: "100% Fine Twill Herringbone Cotton",
    imageUrl:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    costPrice: 62,
    basePrice: 175,
    currentPrice: 175,
    maxPriceCap: 210,
    minMarginPercent: 25,
    stock: 19,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 185, url: "https://example.com/savile/sky-herringbone" },
      { competitorName: "SuitSupply", price: 179, url: "https://example.com/suitsupply/sky-herringbone" },
      { competitorName: "Mr. Porter", price: 195, url: "https://example.com/mrporter/sky-herringbone" },
    ],
  },
  {
    name: "Savile Charcoal Stripe Formal Shirt",
    slug: "savile-charcoal-stripe-formal-shirt",
    description:
      "Refined Bengal stripe dress shirt in crisp white and slate charcoal. Cut in a tailored silhouette with French placket and rounded barrel cuffs.",
    category: "Shirts",
    subCategory: "Dress Shirts",
    styleTag: "business-casual",
    color: "Slate",
    fabric: "100% Two-Ply Giza Cotton",
    imageUrl:
      "https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=80",
    costPrice: 60,
    basePrice: 170,
    currentPrice: 162,
    maxPriceCap: 205,
    minMarginPercent: 22,
    stock: 16,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "SuitSupply", price: 165, url: "https://example.com/suitsupply/stripe-shirt" },
      { competitorName: "Nordstrom Men", price: 178, url: "https://example.com/nordstrom/stripe-shirt" },
      { competitorName: "Savile & Co.", price: 172, url: "https://example.com/savile/stripe-shirt" },
    ],
  },
  {
    name: "Amalfi Olive Linen Camp-Collar Shirt",
    slug: "amalfi-olive-linen-camp-collar-shirt",
    description:
      "Garment-washed Normandy flax linen in muted olive. Relaxed open camp collar and straight hem designed to wear untucked or layered beneath an unstructured sport coat.",
    category: "Shirts",
    subCategory: "Casual Shirts",
    styleTag: "smart-casual",
    color: "Olive",
    fabric: "100% Normandy Flax Linen",
    imageUrl:
      "https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=900&q=80",
    costPrice: 52,
    basePrice: 145,
    currentPrice: 145,
    maxPriceCap: 180,
    minMarginPercent: 22,
    stock: 22,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 165, url: "https://example.com/mrporter/olive-linen" },
      { competitorName: "Nordstrom Men", price: 155, url: "https://example.com/nordstrom/olive-linen" },
      { competitorName: "SuitSupply", price: 149, url: "https://example.com/suitsupply/olive-linen" },
    ],
  },
  {
    name: "Oxford Sand Heavyweight OCBD Shirt",
    slug: "oxford-sand-heavyweight-ocbd-shirt",
    description:
      "Classic basketweave Oxford cloth button-down in warm sand. Enzyme-washed for broken-in softness with an archival S-roll collar and box-pleat back.",
    category: "Shirts",
    subCategory: "Casual Shirts",
    styleTag: "business-casual",
    color: "Sand",
    fabric: "100% Organic Basketweave Oxford Cotton",
    imageUrl:
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
    costPrice: 48,
    basePrice: 135,
    currentPrice: 128,
    maxPriceCap: 165,
    minMarginPercent: 20,
    stock: 24,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Nordstrom Men", price: 132, url: "https://example.com/nordstrom/sand-ocbd" },
      { competitorName: "SuitSupply", price: 139, url: "https://example.com/suitsupply/sand-ocbd" },
      { competitorName: "Mr. Porter", price: 150, url: "https://example.com/mrporter/sand-ocbd" },
    ],
  },
  {
    name: "Verona Navy Brushed Merino Overshirt",
    slug: "verona-navy-brushed-merino-overshirt",
    description:
      "Midweight brushed wool-cotton overshirt bridging knitwear and outerwear. Features twin chest utility pockets and dark horn buttons.",
    category: "Shirts",
    subCategory: "Casual Shirts",
    styleTag: "smart-casual",
    color: "Navy",
    fabric: "65% Merino Wool, 35% Brushed Cotton",
    imageUrl:
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80",
    costPrice: 74,
    basePrice: 210,
    currentPrice: 210,
    maxPriceCap: 255,
    minMarginPercent: 22,
    stock: 2, // Critically low stock for scarcity rule
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 225, url: "https://example.com/mrporter/merino-overshirt" },
      { competitorName: "SuitSupply", price: 215, url: "https://example.com/suitsupply/merino-overshirt" },
      { competitorName: "Nordstrom Men", price: 205, url: "https://example.com/nordstrom/merino-overshirt" },
    ],
  },

  // TROUSERS (4)
  {
    name: "Bespoke Charcoal Flannel Pleated Trousers",
    slug: "bespoke-charcoal-flannel-pleated-trousers",
    description:
      "High-rise single-pleat trousers tailored from Vitale Barberis Canonico wool flannel. Equipped with side tab adjusters, extended waistband, and a clean tapered drape.",
    category: "Trousers",
    subCategory: "Tailored Wool Trousers",
    styleTag: "formal",
    color: "Charcoal",
    fabric: "100% Italian Worsted Flannel Wool",
    imageUrl:
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    costPrice: 112,
    basePrice: 275,
    currentPrice: 260,
    maxPriceCap: 330,
    minMarginPercent: 22,
    stock: 18,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "SuitSupply", price: 265, url: "https://example.com/suitsupply/charcoal-trousers" },
      { competitorName: "Savile & Co.", price: 279, url: "https://example.com/savile/charcoal-trousers" },
      { competitorName: "Mr. Porter", price: 295, url: "https://example.com/mrporter/charcoal-trousers" },
    ],
  },
  {
    name: "Sienna Navy Tailored Stretch-Wool Chinos",
    slug: "sienna-navy-tailored-stretch-wool-chinos",
    description:
      "Crisp flat-front dress chinos in deep navy wool-blend gabardine. Engineered with subtle natural stretch for travel comfort without sacrificing a sharp crease.",
    category: "Trousers",
    subCategory: "Dress Chinos",
    styleTag: "business-casual",
    color: "Navy",
    fabric: "96% Tropical Wool, 4% Elastane",
    imageUrl:
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80",
    costPrice: 88,
    basePrice: 220,
    currentPrice: 220,
    maxPriceCap: 265,
    minMarginPercent: 20,
    stock: 21,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Nordstrom Men", price: 235, url: "https://example.com/nordstrom/navy-chinos" },
      { competitorName: "SuitSupply", price: 228, url: "https://example.com/suitsupply/navy-chinos" },
      { competitorName: "Savile & Co.", price: 245, url: "https://example.com/savile/navy-chinos" },
    ],
  },
  {
    name: "Capri Sand Gurkha Cotton-Linen Trousers",
    slug: "capri-sand-gurkha-cotton-linen-trousers",
    description:
      "Sartorial double-buckle Gurkha waistband trousers in warm sand twill. Designed with double forward pleats and a generous leg taper for smart-casual pairing.",
    category: "Trousers",
    subCategory: "Gurkha Trousers",
    styleTag: "smart-casual",
    color: "Sand",
    fabric: "60% Organic Cotton, 40% Linen",
    imageUrl:
      "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    costPrice: 92,
    basePrice: 235,
    currentPrice: 224,
    maxPriceCap: 280,
    minMarginPercent: 20,
    stock: 12,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 240, url: "https://example.com/mrporter/sand-gurkha" },
      { competitorName: "SuitSupply", price: 229, url: "https://example.com/suitsupply/sand-gurkha" },
      { competitorName: "Nordstrom Men", price: 248, url: "https://example.com/nordstrom/sand-gurkha" },
    ],
  },
  {
    name: "Noir Midnight Barathea Evening Trousers",
    slug: "noir-midnight-barathea-evening-trousers",
    description:
      "Impeccably tailored evening trousers cut from pure barathea wool with subtle satin-trimmed waist and clean flat front for black-tie and formal occasions.",
    category: "Trousers",
    subCategory: "Evening Trousers",
    styleTag: "evening",
    color: "Black",
    fabric: "100% Barathea Virgin Wool",
    imageUrl:
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=80",
    costPrice: 125,
    basePrice: 310,
    currentPrice: 310,
    maxPriceCap: 375,
    minMarginPercent: 25,
    stock: 10,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 325, url: "https://example.com/savile/evening-trousers" },
      { competitorName: "Mr. Porter", price: 350, url: "https://example.com/mrporter/evening-trousers" },
      { competitorName: "SuitSupply", price: 318, url: "https://example.com/suitsupply/evening-trousers" },
    ],
  },

  // TIES (3)
  {
    name: "Como Burgundy Grenadine Silk Tie",
    slug: "como-burgundy-grenadine-silk-tie",
    description:
      "Hand-rolled in Como on vintage wooden looms using Garza Fina silk weave. Rich deep burgundy texture that knots effortlessly with a crisp dimple.",
    category: "Ties",
    subCategory: "Silk Ties",
    styleTag: "formal",
    color: "Burgundy",
    fabric: "100% Como Garza Fina Mulberry Silk",
    imageUrl:
      "https://images.unsplash.com/photo-1589756823695-278bc923f962?auto=format&fit=crop&w=900&q=80",
    costPrice: 38,
    basePrice: 115,
    currentPrice: 108,
    maxPriceCap: 140,
    minMarginPercent: 25,
    stock: 25,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 112, url: "https://example.com/savile/burgundy-tie" },
      { competitorName: "Mr. Porter", price: 125, url: "https://example.com/mrporter/burgundy-tie" },
      { competitorName: "SuitSupply", price: 115, url: "https://example.com/suitsupply/burgundy-tie" },
    ],
  },
  {
    name: "Regent Navy & Brass Repp Silk Tie",
    slug: "regent-navy-brass-repp-silk-tie",
    description:
      "Classic diagonal repp stripe silk tie in midnight navy accented with muted antique brass stripes. Untipped seven-fold hand construction.",
    category: "Ties",
    subCategory: "Silk Ties",
    styleTag: "formal",
    color: "Navy",
    fabric: "100% English Repp Silk",
    imageUrl:
      "https://images.unsplash.com/photo-1598808503746-f34c53b9323e?auto=format&fit=crop&w=900&q=80",
    costPrice: 40,
    basePrice: 120,
    currentPrice: 120,
    maxPriceCap: 145,
    minMarginPercent: 25,
    stock: 17,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 125, url: "https://example.com/savile/repp-tie" },
      { competitorName: "Nordstrom Men", price: 129, url: "https://example.com/nordstrom/repp-tie" },
      { competitorName: "SuitSupply", price: 122, url: "https://example.com/suitsupply/repp-tie" },
    ],
  },
  {
    name: "Forest Jacquard Woven Silk Tie",
    slug: "forest-jacquard-woven-silk-tie",
    description:
      "Micro-jacquard woven silk in deep forest green with subtle matte depth. Pairs cleanly with camel sport coats, charcoal tailoring, and crisp white poplin.",
    category: "Ties",
    subCategory: "Silk Ties",
    styleTag: "business-casual",
    color: "Olive",
    fabric: "100% Jacquard Mulberry Silk",
    imageUrl:
      "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=900&q=80",
    costPrice: 36,
    basePrice: 110,
    currentPrice: 105,
    maxPriceCap: 135,
    minMarginPercent: 22,
    stock: 15,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "SuitSupply", price: 108, url: "https://example.com/suitsupply/forest-tie" },
      { competitorName: "Mr. Porter", price: 120, url: "https://example.com/mrporter/forest-tie" },
      { competitorName: "Nordstrom Men", price: 115, url: "https://example.com/nordstrom/forest-tie" },
    ],
  },

  // BELTS (3)
  {
    name: "Florence Espresso Full-Grain Calfskin Belt",
    slug: "florence-espresso-calfskin-belt",
    description:
      "Vegetable-tanned Tuscan box calfskin belt in rich espresso brown, finished with hand-painted edges and a solid brushed-brass rectangular buckle.",
    category: "Belts",
    subCategory: "Dress Belts",
    styleTag: "formal",
    color: "Espresso",
    fabric: "100% Tuscan Full-Grain Calfskin",
    imageUrl:
      "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
    costPrice: 44,
    basePrice: 140,
    currentPrice: 132,
    maxPriceCap: 170,
    minMarginPercent: 22,
    stock: 20,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Nordstrom Men", price: 135, url: "https://example.com/nordstrom/espresso-belt" },
      { competitorName: "Mr. Porter", price: 155, url: "https://example.com/mrporter/espresso-belt" },
      { competitorName: "SuitSupply", price: 139, url: "https://example.com/suitsupply/espresso-belt" },
    ],
  },
  {
    name: "Atelier Black Reversible Dress Belt",
    slug: "atelier-black-reversible-dress-belt",
    description:
      "Sleek reversible formal belt crafted from French calfskin—smooth noir on one side, grained slate on the reverse—with a palladium twist-lock buckle.",
    category: "Belts",
    subCategory: "Dress Belts",
    styleTag: "formal",
    color: "Black",
    fabric: "100% French Box Calfskin",
    imageUrl:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80",
    costPrice: 48,
    basePrice: 155,
    currentPrice: 155,
    maxPriceCap: 185,
    minMarginPercent: 25,
    stock: 14,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 165, url: "https://example.com/savile/black-belt" },
      { competitorName: "Mr. Porter", price: 175, url: "https://example.com/mrporter/black-belt" },
      { competitorName: "Nordstrom Men", price: 159, url: "https://example.com/nordstrom/black-belt" },
    ],
  },
  {
    name: "Riviera Cognac Braided Suede Belt",
    slug: "riviera-cognac-braided-suede-belt",
    description:
      "Hand-plaited Italian suede belt in warm cognac. Eliminates fixed holes for micro-adjusted fit with chinos, linen trousers, and casual tailoring.",
    category: "Belts",
    subCategory: "Casual Belts",
    styleTag: "smart-casual",
    color: "Camel",
    fabric: "100% Woven Italian Suede",
    imageUrl:
      "https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&w=900&q=80",
    costPrice: 42,
    basePrice: 130,
    currentPrice: 130,
    maxPriceCap: 160,
    minMarginPercent: 20,
    stock: 19,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "SuitSupply", price: 138, url: "https://example.com/suitsupply/braided-belt" },
      { competitorName: "Nordstrom Men", price: 142, url: "https://example.com/nordstrom/braided-belt" },
      { competitorName: "Mr. Porter", price: 150, url: "https://example.com/mrporter/braided-belt" },
    ],
  },

  // LOAFERS (3 - making 23 total products!)
  {
    name: "Bologna Espresso Suede Penny Loafers",
    slug: "bologna-espresso-suede-penny-loafers",
    description:
      "Goodyear-welted unlined penny loafers in water-repellent Repello calf suede. Supple flex leather sole built for both tailored flannel and weekend linen.",
    category: "Loafers",
    subCategory: "Penny Loafers",
    styleTag: "smart-casual",
    color: "Espresso",
    fabric: "100% Repello Calf Suede, Leather Sole",
    imageUrl:
      "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=900&q=80",
    costPrice: 165,
    basePrice: 385,
    currentPrice: 368,
    maxPriceCap: 450,
    minMarginPercent: 22,
    stock: 11,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 395, url: "https://example.com/mrporter/suede-loafers" },
      { competitorName: "SuitSupply", price: 375, url: "https://example.com/suitsupply/suede-loafers" },
      { competitorName: "Nordstrom Men", price: 389, url: "https://example.com/nordstrom/suede-loafers" },
    ],
  },
  {
    name: "Mayfair Black Calfskin Tassel Loafers",
    slug: "mayfair-black-calfskin-tassel-loafers",
    description:
      "Benchmade in Northampton from full-grain French box calfskin with hand-braided tassels and oak-bark tanned leather soles.",
    category: "Loafers",
    subCategory: "Tassel Loafers",
    styleTag: "formal",
    color: "Black",
    fabric: "100% French Box Calfskin",
    imageUrl:
      "https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=900&q=80",
    costPrice: 185,
    basePrice: 420,
    currentPrice: 420,
    maxPriceCap: 495,
    minMarginPercent: 25,
    stock: 3, // Low stock
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Savile & Co.", price: 435, url: "https://example.com/savile/tassel-loafers" },
      { competitorName: "Mr. Porter", price: 460, url: "https://example.com/mrporter/tassel-loafers" },
      { competitorName: "Nordstrom Men", price: 410, url: "https://example.com/nordstrom/tassel-loafers" },
    ],
  },
  {
    name: "Venice Sand Velvet Evening Slippers",
    slug: "venice-sand-velvet-evening-slippers",
    description:
      "Sleek low-cut evening loafers crafted from Italian cotton velvet with grosgrain piping and cushioned kidskin lining.",
    category: "Loafers",
    subCategory: "Evening Loafers",
    styleTag: "evening",
    color: "Sand",
    fabric: "100% Italian Cotton Velvet",
    imageUrl:
      "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80",
    costPrice: 150,
    basePrice: 360,
    currentPrice: 360,
    maxPriceCap: 430,
    minMarginPercent: 22,
    stock: 8,
    autoPricingEnabled: true,
    competitors: [
      { competitorName: "Mr. Porter", price: 390, url: "https://example.com/mrporter/velvet-slippers" },
      { competitorName: "Savile & Co.", price: 375, url: "https://example.com/savile/velvet-slippers" },
      { competitorName: "SuitSupply", price: 368, url: "https://example.com/suitsupply/velvet-slippers" },
    ],
  },
];
