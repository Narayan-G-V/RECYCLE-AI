import type {
  RecoveryActionRecord,
  ScanRecord,
  WasteAnalysisResult,
} from '../../shared/types.ts';

/**
 * Generates a crisp inline SVG data URL for demo waste items so sample items
 * render reliably offline without external network dependencies.
 */
function makeSampleSvg(label: string, bgHex: string, fgHex: string, iconPath: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgHex}" />
        <stop offset="100%" stop-color="#ffffff" />
      </linearGradient>
    </defs>
    <rect width="400" height="300" rx="20" fill="url(#g)" />
    <circle cx="200" cy="130" r="68" fill="${fgHex}" fill-opacity="0.12" />
    <g transform="translate(152, 82) scale(4)" fill="none" stroke="${fgHex}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      ${iconPath}
    </g>
    <rect x="65" y="226" width="270" height="38" rx="19" fill="${fgHex}" fill-opacity="0.1" />
    <text x="200" y="250" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="600" fill="${fgHex}">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface DemoSamplePreset {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
  analysis: WasteAnalysisResult;
}

export const DEMO_SAMPLE_PRESETS: DemoSamplePreset[] = [
  {
    id: 'sample-pet-bottle',
    label: 'Clear PET Water Bottle',
    subtitle: 'Plastic · Dry recyclable',
    imageUrl: makeSampleSvg(
      'Sample: PET Water Bottle',
      '#e0f2fe',
      '#0369a1',
      '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2z"/><path d="M8 12h8"/><path d="M8 16h8"/>',
    ),
    analysis: {
      objectName: 'Plastic water bottle',
      category: 'Plastic',
      material: 'PET plastic',
      materialSubtype: 'Likely PET type 1 (visual bottle form; check embossed resin triangle)',
      condition: 'Used, intact',
      confidence: 0.94,
      recyclability: 'Generally recyclable',
      contamination: 'No obvious contamination detected',
      isContaminated: false,
      isHazardous: false,
      isUncertain: false,
      uncertaintyReason: null,
      segregationCategory: 'Dry recyclable waste',
      disposalInstructions: [
        'Empty any remaining water completely.',
        'Rinse lightly only if it held sugary beverages; air dry.',
        'Crush the bottle and screw the cap back on (check local DWCC preference).',
        'Place in the dry recyclable waste bin.',
      ],
      cautionaryGuidance: [],
      reuseIdeas: [
        {
          title: 'Self-Watering Herb Planter',
          description: 'Cut the bottle in half and invert the top neck with a cotton wick to grow mint or basil.',
          difficulty: 'Easy',
          materialsRequired: ['Scissors/craft knife', 'Cotton string', 'Potting soil'],
          instructions: [
            'Wash and dry the bottle thoroughly.',
            'Carefully cut around the middle to create two halves.',
            'Thread a cotton wick through the cap hole and invert the top half into the bottom reservoir.',
          ],
          safetyNote: 'Smooth cut edges with tape or light heat carefully.',
        },
        {
          title: 'Drip-Irrigation Bottle for Balcony Pots',
          description: 'Pin-pierce the cap and bury the bottle neck-down to slowly hydrate potted plants.',
          difficulty: 'Easy',
          materialsRequired: ['Push pin', 'Water'],
          instructions: [
            'Poke 2-3 tiny pinholes in the cap.',
            'Fill the bottle with water, cap it, and push neck-down into moist soil.',
          ],
        },
      ],
      repairPossibilities: [],
      environmentalTip: 'Switching to a stainless-steel reusable bottle eliminates hundreds of single-use PET bottles per year.',
      source: 'demo-sample',
      modelUsed: 'demo-preset',
    },
  },
  {
    id: 'sample-cardboard-box',
    label: 'Corrugated Delivery Box',
    subtitle: 'Paper & cardboard · Dry recyclable',
    imageUrl: makeSampleSvg(
      'Sample: Cardboard Carton',
      '#fef3c7',
      '#b45309',
      '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    ),
    analysis: {
      objectName: 'Corrugated cardboard parcel box',
      category: 'Paper and cardboard',
      material: 'Corrugated kraft paperboard',
      materialSubtype: 'Single-wall corrugated fibreboard',
      condition: 'Dry, lightly creased',
      confidence: 0.91,
      recyclability: 'Generally recyclable',
      contamination: 'Shipping tape present; no food or oil stains detected',
      isContaminated: false,
      isHazardous: false,
      isUncertain: false,
      uncertaintyReason: null,
      segregationCategory: 'Dry recyclable waste',
      disposalInstructions: [
        'Remove loose plastic packing tape and shipping labels containing personal data.',
        'Flatten the box completely so it stays compact and dry.',
        'Place in dry recyclable waste or hand over to a local kabadiwala/DWCC.',
      ],
      cautionaryGuidance: [],
      reuseIdeas: [
        {
          title: 'Modular Desk Cable & Stationery Organizer',
          description: 'Cut and nest inner cardboard dividers to organize chargers, pens, and notebooks.',
          difficulty: 'Easy',
          materialsRequired: ['Box cutter', 'Ruler', 'Paper tape'],
          instructions: [
            'Cut box height to 10 cm.',
            'Use leftover flaps as interlocking vertical dividers inside the box.',
          ],
        },
        {
          title: 'Compost Carbon ("Brown") Layer',
          description: 'Shred unprinted, tape-free cardboard strips to balance nitrogen-rich kitchen wet waste in composters.',
          difficulty: 'Easy',
          materialsRequired: ['Scissors', 'Home composter'],
          instructions: [
            'Peel off all plastic tape and glossy stickers.',
            'Tear into 2-inch strips and mix with wet kitchen scraps.',
          ],
        },
      ],
      repairPossibilities: ['Reinforce corners with kraft paper tape to reuse for moving or storage.'],
      environmentalTip: 'Recycling 1 tonne of clean cardboard saves significant virgin wood pulp and water—keep cardboard strictly dry.',
      source: 'demo-sample',
      modelUsed: 'demo-preset',
    },
  },
  {
    id: 'sample-ewaste-charger',
    label: 'Damaged USB Power Adapter',
    subtitle: 'Electronic waste · E-waste (Caution)',
    imageUrl: makeSampleSvg(
      'Sample: Damaged Charger / E-Waste',
      '#fef2f2',
      '#b91c1c',
      '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    ),
    analysis: {
      objectName: 'Damaged USB charger & frayed cable',
      category: 'Electronic waste',
      material: 'ABS casing, copper wiring & PCB electronics',
      materialSubtype: 'Small consumer power electronics (WEEE)',
      condition: 'Damaged / frayed insulation',
      confidence: 0.89,
      recyclability: 'Conditionally recyclable via authorized e-waste recyclers',
      contamination: 'No biological contamination; contains heavy metals/solder',
      isContaminated: false,
      isHazardous: true,
      isUncertain: false,
      uncertaintyReason: null,
      segregationCategory: 'E-waste',
      disposalInstructions: [
        'Do NOT place in regular wet or dry household bins.',
        'Bundle the adapter and frayed cord securely.',
        'Drop off at an authorized E-Waste collection bin, electronics retailer EPR kiosk, or municipal e-waste drive.',
      ],
      cautionaryGuidance: [
        'Do not plug in frayed or cracked chargers — electric shock and fire hazard.',
        'Do not burn or open the casing manually; circuit solder and flame retardants require controlled recovery.',
      ],
      reuseIdeas: [],
      repairPossibilities: [
        'If only the detachable USB cable is frayed, replace the cable alone and keep the functional wall adapter.',
      ],
      environmentalTip: 'Recovering copper, gold, and palladium from e-waste reduces destructive mining and keeps lead out of landfills.',
      source: 'demo-sample',
      modelUsed: 'demo-preset',
    },
  },
  {
    id: 'sample-aluminum-can',
    label: 'Crushed Aluminium Soda Can',
    subtitle: 'Metal · Dry recyclable',
    imageUrl: makeSampleSvg(
      'Sample: Aluminium Can',
      '#ecfdf5',
      '#047857',
      '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M7 7h10"/><path d="M7 17h10"/>',
    ),
    analysis: {
      objectName: 'Aluminium beverage can',
      category: 'Metal',
      material: 'Aluminium alloy',
      materialSubtype: 'Beverage-grade aluminium body & lid',
      condition: 'Used, partially crushed',
      confidence: 0.93,
      recyclability: 'Generally recyclable',
      contamination: 'Minor beverage residue possible; rinse quickly',
      isContaminated: false,
      isHazardous: false,
      isUncertain: false,
      uncertaintyReason: null,
      segregationCategory: 'Dry recyclable waste',
      disposalInstructions: [
        'Drain and rinse quickly with a splash of water to avoid attracting ants.',
        'Allow to dry and place in the dry recyclable waste bin.',
      ],
      cautionaryGuidance: [
        'Watch for sharp edges if the can is torn or heavily bent.',
      ],
      reuseIdeas: [
        {
          title: 'Ventilated Pencil / Brush Holder (Only if rim is smoothed)',
          description: 'Remove top cleanly with a smooth-edge can opener and sand the rim for desk storage.',
          difficulty: 'Medium',
          materialsRequired: ['Smooth-edge can opener', 'Sandpaper', 'Acrylic paint (optional)'],
          instructions: [
            'Wash thoroughly with soap and water.',
            'Use a side-cut can opener to remove the lid without leaving jagged burrs, then sand the rim.',
          ],
          safetyNote: 'Skip DIY cutting if you do not have a smooth-edge opener; recycling aluminium directly is super efficient.',
        },
      ],
      repairPossibilities: [],
      environmentalTip: 'Aluminium can be recycled repeatedly with roughly 95% less energy than producing primary aluminium from bauxite ore.',
      source: 'demo-sample',
      modelUsed: 'demo-preset',
    },
  },
];

function daysAgoIso(daysAgo: number, hourOffset = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

export function createInitialSampleScans(userId: string): ScanRecord[] {
  const presets = DEMO_SAMPLE_PRESETS;
  return [
    {
      scanId: 'sample-scan-1',
      userId,
      imageReference: presets[0].imageUrl,
      itemName: presets[0].analysis.objectName,
      material: presets[0].analysis.material,
      materialSubtype: presets[0].analysis.materialSubtype,
      category: presets[0].analysis.category,
      condition: presets[0].analysis.condition,
      recyclability: presets[0].analysis.recyclability,
      contamination: presets[0].analysis.contamination,
      isContaminated: presets[0].analysis.isContaminated,
      isHazardous: presets[0].analysis.isHazardous,
      isUncertain: presets[0].analysis.isUncertain,
      uncertaintyReason: presets[0].analysis.uncertaintyReason,
      segregationCategory: presets[0].analysis.segregationCategory,
      confidence: presets[0].analysis.confidence,
      recommendations: {
        disposalInstructions: presets[0].analysis.disposalInstructions,
        cautionaryGuidance: presets[0].analysis.cautionaryGuidance,
        reuseIdeas: presets[0].analysis.reuseIdeas,
        repairPossibilities: presets[0].analysis.repairPossibilities,
        environmentalTip: presets[0].analysis.environmentalTip,
      },
      source: 'demo-sample',
      isSampleData: true,
      createdAt: daysAgoIso(5, 11),
    },
    {
      scanId: 'sample-scan-2',
      userId,
      imageReference: presets[1].imageUrl,
      itemName: presets[1].analysis.objectName,
      material: presets[1].analysis.material,
      materialSubtype: presets[1].analysis.materialSubtype,
      category: presets[1].analysis.category,
      condition: presets[1].analysis.condition,
      recyclability: presets[1].analysis.recyclability,
      contamination: presets[1].analysis.contamination,
      isContaminated: presets[1].analysis.isContaminated,
      isHazardous: presets[1].analysis.isHazardous,
      isUncertain: presets[1].analysis.isUncertain,
      uncertaintyReason: presets[1].analysis.uncertaintyReason,
      segregationCategory: presets[1].analysis.segregationCategory,
      confidence: presets[1].analysis.confidence,
      recommendations: {
        disposalInstructions: presets[1].analysis.disposalInstructions,
        cautionaryGuidance: presets[1].analysis.cautionaryGuidance,
        reuseIdeas: presets[1].analysis.reuseIdeas,
        repairPossibilities: presets[1].analysis.repairPossibilities,
        environmentalTip: presets[1].analysis.environmentalTip,
      },
      source: 'demo-sample',
      isSampleData: true,
      createdAt: daysAgoIso(3, 15),
    },
    {
      scanId: 'sample-scan-3',
      userId,
      imageReference: presets[2].imageUrl,
      itemName: presets[2].analysis.objectName,
      material: presets[2].analysis.material,
      materialSubtype: presets[2].analysis.materialSubtype,
      category: presets[2].analysis.category,
      condition: presets[2].analysis.condition,
      recyclability: presets[2].analysis.recyclability,
      contamination: presets[2].analysis.contamination,
      isContaminated: presets[2].analysis.isContaminated,
      isHazardous: presets[2].analysis.isHazardous,
      isUncertain: presets[2].analysis.isUncertain,
      uncertaintyReason: presets[2].analysis.uncertaintyReason,
      segregationCategory: presets[2].analysis.segregationCategory,
      confidence: presets[2].analysis.confidence,
      recommendations: {
        disposalInstructions: presets[2].analysis.disposalInstructions,
        cautionaryGuidance: presets[2].analysis.cautionaryGuidance,
        reuseIdeas: presets[2].analysis.reuseIdeas,
        repairPossibilities: presets[2].analysis.repairPossibilities,
        environmentalTip: presets[2].analysis.environmentalTip,
      },
      source: 'demo-sample',
      isSampleData: true,
      createdAt: daysAgoIso(2, 9),
    },
    {
      scanId: 'sample-scan-4',
      userId,
      imageReference: presets[3].imageUrl,
      itemName: presets[3].analysis.objectName,
      material: presets[3].analysis.material,
      materialSubtype: presets[3].analysis.materialSubtype,
      category: presets[3].analysis.category,
      condition: presets[3].analysis.condition,
      recyclability: presets[3].analysis.recyclability,
      contamination: presets[3].analysis.contamination,
      isContaminated: presets[3].analysis.isContaminated,
      isHazardous: presets[3].analysis.isHazardous,
      isUncertain: presets[3].analysis.isUncertain,
      uncertaintyReason: presets[3].analysis.uncertaintyReason,
      segregationCategory: presets[3].analysis.segregationCategory,
      confidence: presets[3].analysis.confidence,
      recommendations: {
        disposalInstructions: presets[3].analysis.disposalInstructions,
        cautionaryGuidance: presets[3].analysis.cautionaryGuidance,
        reuseIdeas: presets[3].analysis.reuseIdeas,
        repairPossibilities: presets[3].analysis.repairPossibilities,
        environmentalTip: presets[3].analysis.environmentalTip,
      },
      source: 'demo-sample',
      isSampleData: true,
      createdAt: daysAgoIso(1, 14),
    },
  ];
}

export function createInitialSampleActions(userId: string): RecoveryActionRecord[] {
  return [
    {
      actionId: 'sample-scan-1_segregated',
      userId,
      scanId: 'sample-scan-1',
      itemName: 'Plastic water bottle',
      category: 'Plastic',
      actionType: 'segregated',
      estimatedWeightKg: 0.025,
      completionStatus: 'completed',
      pointsAwarded: 10,
      isSampleData: true,
      createdAt: daysAgoIso(5, 12),
    },
    {
      actionId: 'sample-scan-2_reused',
      userId,
      scanId: 'sample-scan-2',
      itemName: 'Corrugated cardboard parcel box',
      category: 'Paper and cardboard',
      actionType: 'reused',
      estimatedWeightKg: 0.35,
      completionStatus: 'completed',
      pointsAwarded: 15,
      isSampleData: true,
      createdAt: daysAgoIso(3, 16),
    },
    {
      actionId: 'sample-scan-4_recycled',
      userId,
      scanId: 'sample-scan-4',
      itemName: 'Aluminium beverage can',
      category: 'Metal',
      actionType: 'recycled',
      estimatedWeightKg: 0.015,
      completionStatus: 'completed',
      pointsAwarded: 20,
      isSampleData: true,
      createdAt: daysAgoIso(1, 16),
    },
  ];
}
