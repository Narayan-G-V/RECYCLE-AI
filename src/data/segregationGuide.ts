import type { SegregationCategory } from '../../shared/types.ts';

export interface SegregationGuideCategory {
  id: string;
  name: SegregationCategory;
  binColorLabel: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  badgeBg: string;
  summary: string;
  examples: string[];
  whatBelongs: string[];
  doNotMix: string[];
  preparation: string[];
  disposalGuidance: string;
  indiaContextNote: string;
}

export const SEGREGATION_GUIDE: SegregationGuideCategory[] = [
  {
    id: 'wet-waste',
    name: 'Wet waste',
    binColorLabel: 'Green Bin',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-200',
    badgeBg: 'bg-emerald-600',
    summary: 'Biodegradable kitchen and garden waste suitable for composting or biomethanation.',
    examples: [
      'Fruit & vegetable peels',
      'Cooked food leftovers & tea leaves',
      'Coffee grounds & eggshells',
      'Garden trimmings & fallen leaves',
      'Flower offerings (without plastic wrap)',
    ],
    whatBelongs: [
      'Raw and cooked food scraps',
      'Spoiled dairy or bread',
      'Coconut shells (check local rule — some cities route hard shells separately)',
      'Unbleached paper napkins soiled only with food',
    ],
    doNotMix: [
      'Plastic carry bags or food wrappers',
      'Foil, cling film, or tea bags with plastic staples',
      'Diapers, sanitary pads, or pet litter',
      'Glass, metal caps, or batteries',
    ],
    preparation: [
      'Drain excess liquid or gravy before binning.',
      'Line bin with newspaper or keep unlined — avoid single-use plastic liners.',
      'Transfer daily to avoid odour and pests.',
    ],
    disposalGuidance:
      'Hand over daily to municipal wet-waste collection or process in a home/campus aerobic composter or biogas unit.',
    indiaContextNote:
      'Under India SWM Rules 2016, bulk generators and households are encouraged to hand over segregated biodegradable waste in green bins (exact bin rules vary by ULB/municipality).',
  },
  {
    id: 'dry-recyclable',
    name: 'Dry recyclable waste',
    binColorLabel: 'Blue / White Dry Bin',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-900',
    accentBorder: 'border-sky-200',
    badgeBg: 'bg-sky-600',
    summary: 'Clean, dry paper, plastics, metals, and glass that can be sorted at Dry Waste Collection Centres (DWCCs) or kabadiwalas.',
    examples: [
      'PET water & beverage bottles',
      'Cardboard boxes, newspapers & office paper',
      'Aluminium cans & clean tin containers',
      'Glass bottles & jars',
      'Clean milk pouches & HDPE detergent bottles',
    ],
    whatBelongs: [
      'Dry paper, cartons, and magazines',
      'Rigid plastics (PET #1, HDPE #2, PP #5) and clean dry multi-layer packaging',
      'Clean metal tins, foil trays (wiped clean), and caps',
      'Intact glass bottles and jars',
    ],
    doNotMix: [
      'Wet food scraps or oily pizza box bottoms',
      'Used tissues, diapers, or sanitary waste',
      'Broken mercury bulbs or leaking batteries',
      'Paint cans or pesticide containers',
    ],
    preparation: [
      'Empty contents completely and give a quick rinse if soiled with food/milk.',
      'Dry thoroughly — moisture ruins paper and cardboard batches.',
      'Flatten cartons and crush plastic bottles to save space.',
    ],
    disposalGuidance:
      'Deposit in dry-waste bags/bins for municipal DWCCs, Swachh centres, or sell high-value fractions (paper, metal, rigid plastic) to local kabadiwalas.',
    indiaContextNote:
      'Cities like Bengaluru (BBMP) operate ward-level Dry Waste Collection Centres (DWCCs); check whether your municipality accepts multi-layer plastics (MLP) in dry waste or separate MLP drives.',
  },
  {
    id: 'domestic-hazardous',
    name: 'Domestic hazardous waste',
    binColorLabel: 'Red / Black Reject-Hazardous Bin',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-900',
    accentBorder: 'border-rose-200',
    badgeBg: 'bg-rose-600',
    summary: 'Household items that are toxic, flammable, corrosive, reactive, or sharp and pose injury or contamination risks.',
    examples: [
      'CFL bulbs & fluorescent tube lights (mercury)',
      'Leftover paints, thinners & aerosol spray cans',
      'Expired or unused medicines & blister packs',
      'Insecticide/pesticide bottles & toilet cleaner cans',
      'Household dry-cell batteries (AA/AAA/button cells)',
    ],
    whatBelongs: [
      'Chemical containers with residual toxic contents',
      'Mercury thermometers and CFL/tube lights',
      'Used syringes/needles (in puncture-proof container)',
      'Nail polish, adhesives, and automotive oils',
    ],
    doNotMix: [
      'Regular wet kitchen waste',
      'Clean dry recyclables (risk of poisoning workers or ruining batches)',
      'General e-waste if separate e-waste collection exists',
    ],
    preparation: [
      'Keep in original sealed containers with labels intact when possible.',
      'Never crush CFLs or puncture aerosol cans.',
      'Place sharp needles/broken glass in a rigid, taped, clearly labelled box.',
    ],
    disposalGuidance:
      'Store separately out of children’s reach and hand over to designated municipal domestic-hazardous collection points, pharmacy take-back bins (medicines), or authorized hazardous waste drives.',
    indiaContextNote:
      'India SWM Rules mandate separate domestic hazardous waste storage; many municipalities collect it weekly/monthly or at ward drop-off kiosks — confirm locally.',
  },
  {
    id: 'e-waste',
    name: 'E-waste',
    binColorLabel: 'Authorized E-Waste Drop-Off',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-900',
    accentBorder: 'border-amber-200',
    badgeBg: 'bg-amber-600',
    summary: 'Discarded electrical and electronic devices, cables, circuit boards, and lithium-ion batteries containing recoverable metals and toxic elements.',
    examples: [
      'Old smartphones, laptops & chargers',
      'Power banks & lithium-ion batteries',
      'Broken headphones, keyboards & mice',
      'LED bulbs, routers & small kitchen appliances',
      'Damaged cables, adapters & PCBs',
    ],
    whatBelongs: [
      'Any battery-powered or plug-in electronic item',
      'Cables, chargers, and adapters',
      'Computer peripherals and storage media',
    ],
    doNotMix: [
      'Regular dry plastic/metal bins (lithium batteries can catch fire in compactor trucks)',
      'Wet waste',
      'Informal open burning or acid-bath dismantling',
    ],
    preparation: [
      'Back up and factory-reset phones/laptops before handover.',
      'Tape terminals of loose lithium/button batteries to prevent short circuits.',
      'Keep swollen or damaged batteries in a cool, fire-safe container away from heat.',
    ],
    disposalGuidance:
      'Drop at an authorized E-Waste collection centre, brand/retailer EPR take-back kiosk (Croma, Reliance Digital, manufacturer portals), or campus e-waste bin.',
    indiaContextNote:
      'Under India E-Waste (Management) Rules 2022, producers operate Extended Producer Responsibility (EPR) collection centres; avoid informal burning.',
  },
  {
    id: 'sanitary-waste',
    name: 'Sanitary waste',
    binColorLabel: 'Red Wrapped / Sanitary Stream',
    accentBg: 'bg-fuchsia-50',
    accentText: 'text-fuchsia-900',
    accentBorder: 'border-fuchsia-200',
    badgeBg: 'bg-fuchsia-600',
    summary: 'Personal hygiene and absorbent medical-care waste requiring hygienic containment to protect waste workers.',
    examples: [
      'Used sanitary pads & tampons',
      'Baby & adult diapers',
      'Used bandages, cotton swabs & soiled masks',
      'Condoms & incontinence pads',
    ],
    whatBelongs: [
      'Single-use hygiene products',
      'Non-infectious household first-aid dressings',
    ],
    doNotMix: [
      'Recyclable dry waste (never put in blue/dry bins)',
      'Wet composting waste',
      'Toilets/drains (never flush pads or diapers)',
    ],
    preparation: [
      'Wrap securely in newspaper or biodegradable disposal pouch.',
      'Mark the outside packet clearly (e.g., red dot/cross per municipal norm) so collectors never open it bare-handed.',
    ],
    disposalGuidance:
      'Hand over wrapped sanitary waste in the designated red/reject stream for safe municipal incineration or authorized sanitary processing.',
    indiaContextNote:
      'Many Indian municipalities (including BBMP and PMC) require wrapping sanitary waste in paper marked with a red spot before handover.',
  },
  {
    id: 'special-mixed',
    name: 'Special or mixed waste',
    binColorLabel: 'Special / Reject / Dedicated Stream',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
    accentBorder: 'border-slate-300',
    badgeBg: 'bg-slate-700',
    summary: 'Multi-material composites, textiles, ceramics, construction debris, or unclear items that require special channels or manual verification.',
    examples: [
      'Torn textiles, worn shoes & synthetic fabrics',
      'Broken ceramic mugs & porcelain',
      'Laminated/foam packaging & thermocol',
      'Small construction/renovation rubble',
      'Composite items (metal+plastic+fabric)',
    ],
    whatBelongs: [
      'Items combining inseparable materials (e.g., padded mailers, footwear)',
      'Unusable clothing/linens (if not donatable)',
      'Crockery, mirrors, and inert rejects',
    ],
    doNotMix: [
      'Clean recyclable paper/plastic batches',
      'Compostable wet food waste',
      'Hazardous chemicals or lithium batteries',
    ],
    preparation: [
      'Check if textiles/shoes are clean enough for donation or brand textile take-back.',
      'Wrap sharp broken ceramic/mirror pieces in thick cardboard and label clearly.',
      'Check if thermocol/MLP has a dedicated recycler in your area.',
    ],
    disposalGuidance:
      'Route usable textiles to donation/reuse drives; hand inert rejects to municipal special/reject collection and C&D debris to designated construction waste centres.',
    indiaContextNote:
      'Collection rules for textiles, MLP, and thermocol vary widely by municipality — confirm with your local Resident Welfare Association (RWA) or municipal helpline.',
  },
];

export interface SearchableWasteItem {
  item: string;
  aliases: string[];
  category: SegregationCategory;
  prepTip: string;
  municipalityNote: string;
}

export const SEARCHABLE_WASTE_ITEMS: SearchableWasteItem[] = [
  {
    item: 'PET Plastic Water Bottle',
    aliases: ['water bottle', 'soda bottle', 'plastic bottle', 'pet'],
    category: 'Dry recyclable waste',
    prepTip: 'Empty, rinse lightly if sugary, dry, and crush with cap on or per local DWCC rule.',
    municipalityNote: 'Accepted in almost all Indian dry-waste streams and by kabadiwalas.',
  },
  {
    item: 'Oily / Greasy Pizza Box',
    aliases: ['pizza box', 'greasy cardboard', 'food stained box'],
    category: 'Special or mixed waste',
    prepTip: 'Tear off the clean lid for Dry recyclable waste; compost small grease-free scraps or place heavily oil-soaked bottom in reject/special stream.',
    municipalityNote: 'Heavy grease ruins paper pulping batches.',
  },
  {
    item: 'Clean Corrugated Cardboard Box',
    aliases: ['amazon box', 'delivery box', 'carton', 'cardboard'],
    category: 'Dry recyclable waste',
    prepTip: 'Remove excess plastic tape if easy, flatten completely, and keep dry.',
    municipalityNote: 'High recovery value in dry waste / kabadiwala channels.',
  },
  {
    item: 'Tetra Pak / Beverage Carton',
    aliases: ['tetra pak', 'juice carton', 'milk carton', 'aseptic pack'],
    category: 'Dry recyclable waste',
    prepTip: 'Rinse inside with water, drain dry, flatten flaps, and keep in dry waste.',
    municipalityNote: 'Recycled at specialized hydrapulping units via DWCCs in major cities; verify locally.',
  },
  {
    item: 'Milk Pouch (LDPE)',
    aliases: ['milk packet', 'plastic pouch', 'curd pouch'],
    category: 'Dry recyclable waste',
    prepTip: 'Cut corner, rinse out milk residue, and dry completely so it does not smell.',
    municipalityNote: 'Clean dry milk pouches are widely recycled in Indian cities when clean.',
  },
  {
    item: 'Vegetable Peels & Kitchen Scraps',
    aliases: ['fruit peels', 'food waste', 'onion skin', 'tea leaves', 'coffee grounds'],
    category: 'Wet waste',
    prepTip: 'Drain water/gravy and bin without plastic bags for composting or biogas.',
    municipalityNote: 'Standard green-bin wet waste across Indian ULBs.',
  },
  {
    item: 'Coconut Shell',
    aliases: ['tender coconut', 'nariyal', 'coconut husk'],
    category: 'Wet waste',
    prepTip: 'Drain water; keep hard shells separate if your municipality routes fibrous shells to specialized shredders.',
    municipalityNote: 'Some cities (e.g., Bengaluru) run separate tender coconut collection.',
  },
  {
    item: 'Used Cooking Oil',
    aliases: ['cooking oil', 'frying oil', 'kitchen oil'],
    category: 'Special or mixed waste',
    prepTip: 'Never pour down the sink. Cool and store in a sealed bottle for RUCO/biodiesel collection.',
    municipalityNote: 'Check FSSAI RUCO aggregators or municipal drop-offs for bulk oil.',
  },
  {
    item: 'Aluminium Beverage Can',
    aliases: ['soda can', 'beer can', 'cold drink can', 'tin can'],
    category: 'Dry recyclable waste',
    prepTip: 'Empty, rinse quickly, dry, and place in dry waste.',
    municipalityNote: 'Aluminium has very high recycling efficiency and value.',
  },
  {
    item: 'Glass Jar / Bottle',
    aliases: ['jam jar', 'pickle jar', 'wine bottle', 'sauce bottle'],
    category: 'Dry recyclable waste',
    prepTip: 'Rinse clean, dry, and keep intact (metal lid can stay separate or loose).',
    municipalityNote: 'Intact glass is safe and valuable; broken glass must be wrapped & labelled.',
  },
  {
    item: 'Broken Glass / Mirror / Ceramic Mug',
    aliases: ['broken glass', 'ceramic cup', 'crockery', 'mirror'],
    category: 'Special or mixed waste',
    prepTip: 'Wrap tightly in thick newspaper/cardboard, tape shut, and mark "SHARP" clearly.',
    municipalityNote: 'Ceramics and mirrors cannot go into regular glass bottle recycling furnaces.',
  },
  {
    item: 'Smartphone / Laptop / Charger',
    aliases: ['phone', 'cable', 'usb charger', 'adapter', 'earphones', 'power bank'],
    category: 'E-waste',
    prepTip: 'Wipe personal data before handover. Never put lithium power banks in regular trash.',
    municipalityNote: 'Drop at authorized e-waste bins, brand take-back centres, or campus drives.',
  },
  {
    item: 'AA / AAA / Button Batteries',
    aliases: ['battery', 'cell', 'lithium cell', 'remote battery'],
    category: 'Domestic hazardous waste',
    prepTip: 'Tape terminals on lithium/button cells and store in a dry container until hazardous drop-off.',
    municipalityNote: 'Some cities classify household dry batteries under domestic hazardous or e-waste.',
  },
  {
    item: 'CFL Bulb / Tube Light',
    aliases: ['cfl', 'tube light', 'fluorescent lamp'],
    category: 'Domestic hazardous waste',
    prepTip: 'Do NOT break (contains mercury vapour). Keep in sleeve/box and hand to hazardous collection.',
    municipalityNote: 'LED bulbs go to E-waste; CFLs/tubes go to Domestic hazardous waste.',
  },
  {
    item: 'Expired Medicines & Blister Strips',
    aliases: ['tablets', 'syrup bottle', 'pills', 'expired medicine'],
    category: 'Domestic hazardous waste',
    prepTip: 'Keep in original strips/bottles; do not flush antibiotics or syrups down drains.',
    municipalityNote: 'Use pharmacy take-back programs or municipal domestic hazardous bins.',
  },
  {
    item: 'Sanitary Pad / Diaper / Bandage',
    aliases: ['pad', 'diaper', 'tampon', 'mask', 'bandaid'],
    category: 'Sanitary waste',
    prepTip: 'Wrap securely in paper/pouch and mark with a visible red dot before disposal.',
    municipalityNote: 'Mandatory red/sanitary stream in Indian municipal guidelines.',
  },
  {
    item: 'Old Clothes / Torn Cotton T-Shirt',
    aliases: ['clothes', 'jeans', 'fabric', 'bedsheet', 'textile'],
    category: 'Special or mixed waste',
    prepTip: 'Wash and donate wearable clothes; repurpose torn cotton as cleaning rags or send to textile recyclers.',
    municipalityNote: 'Dry Waste Collection Centres or NGOs/brands often host textile collection.',
  },
  {
    item: 'Multi-Layer Chip Packet (MLP)',
    aliases: ['chips packet', 'biscuit wrapper', 'kurkure', 'snack wrapper'],
    category: 'Dry recyclable waste',
    prepTip: 'Shake out crumbs, keep dry, and check if your local DWCC/kabadiwala collects MLP separately.',
    municipalityNote: 'MLP recyclability depends on local EPR/co-processing facilities.',
  },
  {
    item: 'Thermocol / Styrofoam Packaging',
    aliases: ['thermocol', 'eps foam', 'styrofoam', 'packaging foam'],
    category: 'Special or mixed waste',
    prepTip: 'Keep clean and dry; check for specialized EPS densification drop-offs before binning.',
    municipalityNote: 'Rarely accepted in curbside dry bins due to bulk; check city DWCC rules.',
  },
  {
    item: 'Paint Can / Aerosol Spray / Thinner',
    aliases: ['paint tin', 'spray can', 'deodorant can', 'varnish', 'pesticide'],
    category: 'Domestic hazardous waste',
    prepTip: 'Keep sealed, never puncture pressurized cans, and hand over to domestic hazardous collection.',
    municipalityNote: 'Residual solvents are flammable and contaminate recyclables.',
  },
];
