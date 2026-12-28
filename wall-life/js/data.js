// All the content of the game: places, people, modules, events.
// Numbers here are the only source: the interface reads its labels from them.

export const MISSION_SOLS = 30;

export const SITES = [
  {
    id: 'jezero', name: 'Jezero Crater', coords: '18.38° N, 77.58° E',
    solar: 0.88, ice: 0.72, dust: 'Low', dustChance: 0.02, grant: 0, temps: [-83, -22],
    desc: 'An ancient lakebed with clay minerals and delta sediments. Balanced sunlight and buried ice.',
    photo: 'images/jezero.jpg', alt: 'Rock-strewn slope at the edge of the delta in Jezero Crater',
    credit: 'NASA/JPL-Caltech/ASU/MSSS',
  },
  {
    id: 'arcadia', name: 'Arcadia Planitia', coords: '46.7° N, 192.0° E',
    solar: 0.70, ice: 0.95, dust: 'Moderate', dustChance: 0.04, grant: 0, temps: [-90, -30],
    desc: 'Shallow sheets of buried water ice, ideal for making supplies on site. Weaker sunlight.',
    photo: 'images/arcadia.jpg', alt: 'A crater rim in western Arcadia Planitia seen from orbit',
    credit: 'NASA/JPL/ASU/Cornell',
  },
  {
    id: 'gale', name: 'Gale Crater', coords: '5.4° S, 137.8° E',
    solar: 0.94, ice: 0.55, dust: 'High', dustChance: 0.07, grant: 10, temps: [-70, 0],
    desc: 'Strong equatorial sun and years of Curiosity rover data, worth a $10M grant. Dust storms are common.',
    photo: 'images/gale.jpg', alt: 'The layered foothills of Mount Sharp in Gale Crater',
    credit: 'NASA/JPL-Caltech/MSSS',
  },
];

export const GENDERS = [
  { id: 'Male', hair: 'short' },
  { id: 'Female', hair: 'long' },
  { id: 'Non-binary', hair: 'curly' },
];

export const SKINS = ['#f1c9a5', '#dca67a', '#b97a50', '#8a5433', '#5a3521'];
export const STRIPES = [
  { id: 'red', name: 'Red', hex: '#d8342a' },
  { id: 'blue', name: 'Blue', hex: '#2b6cb8' },
  { id: 'green', name: 'Green', hex: '#2f9a5a' },
  { id: 'yellow', name: 'Yellow', hex: '#e8a90c' },
  { id: 'white', name: 'White', hex: '#f4f4f0' },
];

export const TRAITS = [
  { id: 'analytical', name: 'Analytical', perk: '+10% power from every source' },
  { id: 'curious', name: 'Curious', perk: '+15% water and air from ice extractors' },
  { id: 'resilient', name: 'Resilient', perk: 'The crew loses 15% less health' },
];

export const CAREERS = [
  { id: 'engineer', name: 'Systems engineer', perk: '+15% power, and the rocket carries 8 t more' },
  { id: 'botanist', name: 'Astro-botanist', perk: '+20% food and air from greenhouses' },
  { id: 'medic', name: 'Flight surgeon', perk: 'The crew recovers health and sleep 20% faster' },
  { id: 'planner', name: 'Mission planner', perk: '+$25M to start, and cutting cargo hurts half as much' },
];

export const PARTNERS = [
  { id: 'maya', name: 'Dr. Maya Lin', role: 'Astro-botanist', perk: '+10% food and air from greenhouses', skin: 1, stripe: 'green', hair: 'long', hairColor: '#1b1512' },
  { id: 'mateo', name: 'Eng. Mateo Silva', role: 'Systems engineer', perk: '+12 kW on the base grid', skin: 2, stripe: 'yellow', hair: 'short', hairColor: '#2a1a10' },
  { id: 'priya', name: 'Dr. Priya Nair', role: 'Flight surgeon', perk: 'The crew recovers 10% faster', skin: 2, stripe: 'white', hair: 'long', hairColor: '#120d0b' },
  { id: 'sam', name: 'Lt. Sam Vance', role: 'Ice geologist', perk: 'Ice extractors earn $4M a sol, not $3M', skin: 3, stripe: 'red', hair: 'curly', hairColor: '#1a120e' },
];

export const FAMILY = [
  { id: 'couple', name: 'Founding couple', count: 2, desc: 'Two colonists. They need less air, water and food, and start closer (45% bond).' },
  { id: 'family', name: 'Founding family and crew', count: 4, desc: 'Four colonists, with a young cadet and an architect. More to feed, more hands to help.' },
];

// zone: 'surface' pads stand outside (slots 0-3), 'habitat' bays join the tunnel (slots 4-11).
// air, water and food count the people one module keeps going for a sol.
export const MODULES = [
  { id: 'solar', name: 'Solar array', zone: 'surface', cost: 8, mass: 3, gen: 23, use: 0, air: 0, water: 0, food: 0,
    desc: 'Clean power from the sun. Drops 65% in a dust storm.' },
  { id: 'nuclear', name: 'Kilopower reactor', zone: 'surface', cost: 22, mass: 8, gen: 42, use: 0, air: 0, water: 0, food: 0,
    desc: 'Steady fission power, day, night or dust.' },
  { id: 'isru', name: 'Ice extractor', zone: 'surface', cost: 14, mass: 6, gen: 0, use: 10, air: 1.5, water: 3, food: 0,
    desc: 'Drills buried ice for water and air. Sells spare propellant and makes bricks, so later builds need less rocket.' },
  { id: 'hydro', name: 'Greenhouse', zone: 'habitat', cost: 12, mass: 5, gen: 0, use: 8, air: 1.5, water: -0.5, food: 3,
    desc: 'Grows fresh food and air. Fresh food lifts morale.' },
  { id: 'eclss', name: 'Air and water recycler', zone: 'habitat', cost: 10, mass: 4, gen: 0, use: 7, air: 3, water: 3, food: 0,
    desc: 'Cleans and reuses the air and water the crew already has.' },
  { id: 'quarters', name: 'Family habitat', zone: 'habitat', cost: 11, mass: 6, gen: 0, use: 6, air: 0, water: 0, food: 0, beds: 2,
    desc: 'Private suites with two beds. Room for the colony to grow.' },
  { id: 'commons', name: 'Commons and medbay', zone: 'habitat', cost: 14, mass: 5, gen: 0, use: 8, air: 0, water: -0.25, food: 0,
    desc: 'A shared table and a clinic. Lifts morale, health and bond every sol.' },
];

export const JOBS = [
  { id: 'auto', name: 'Daily routine', effect: 'Rests a little' },
  { id: 'farming', name: 'Crops', effect: 'Food +0.75', needs: 'hydro' },
  { id: 'power', name: 'Power grid', effect: 'Power +5 kW' },
  { id: 'isru', name: 'Ice drill', effect: 'Water +0.75', needs: 'isru' },
  { id: 'rest', name: 'Rest', effect: 'Sleep +14%' },
];

export const CONCEPTS = [
  { id: 'mission_design', name: 'Mission design', desc: 'Set colony goals, crew roles and survival criteria before launch.', how: 'Land on Mars' },
  { id: 'systems_eng', name: 'Systems engineering', desc: 'Balance power, oxygen, food and launch mass in real time.', how: 'Run five kinds of module with no power shortfall' },
  { id: 'risk_mgmt', name: 'Risk management', desc: 'Prepare your crew for solar storms, dust and equipment failures.', how: 'Get through a hazard' },
  { id: 'descoping', name: 'Mission descoping', desc: 'Make trade-offs while protecting the goals that matter.', how: 'Settle the cargo review' },
  { id: 'isru', name: 'In-situ resource utilization', desc: 'Use Martian ice, soil and sunlight to build a base that supplies itself.', how: 'Run an ice extractor' },
  { id: 'collab', name: 'Collaboration', desc: 'Bring engineers, botanists and medics together to keep the community thriving.', how: 'Reach 55% community bond' },
];

// fx is applied exactly as written, and the buttons print it, so a choice never hides its cost.
export const EVENTS = [
  { id: 'flare', sol: 4, kind: 'Space weather alert', concept: 'risk_mgmt',
    title: 'Solar flare and radiation storm',
    desc: 'NASA satellites track a fast coronal mass ejection heading for Mars. Radiation will surge for a full sol.',
    choices: [
      { label: 'Bring everyone inside and power the shielding', fx: { budget: -4, flare: 1, morale: 3 }, log: 'The crew sheltered in the habitat while the storm passed.' },
      { label: 'Keep the surface work running', fx: { budget: 7, health: -12 }, log: 'Surface work went on through the flare. The crew took a dose of radiation.' },
    ] },
  { id: 'storm', sol: 10, kind: 'Weather advisory', concept: 'risk_mgmt',
    title: 'Global dust storm',
    desc: 'Dust has covered the region. Solar arrays will make 65% less power for three sols.',
    choices: [
      { label: 'Ration power and ride it out', fx: { dust: 3, morale: -6 }, log: 'The crew rationed power to wait out the dust.' },
      { label: 'Burn the emergency fuel cells', fx: { dust: 3, budget: -8, backup: 3, morale: 5 }, log: 'Fuel cells covered the grid through the storm.' },
    ] },
  { id: 'cargo', sol: 17, kind: 'Cargo review', concept: 'descoping',
    title: 'The resupply lander is too heavy',
    desc: 'The next lander is over its mass limit. Mission control asks you to drop something.',
    choices: [
      { label: 'Drop the recreation gear and treats', fx: { budget: 12, morale: -8 }, log: 'Comforts stayed on Earth to protect life support.' },
      { label: 'Keep the care packages and pay for a bigger booster', fx: { budget: -7, bond: 10, morale: 8 }, log: 'The care packages made it. The crew noticed.' },
    ] },
  { id: 'harvest', sol: 24, kind: 'Community milestone', concept: 'collab', needs: 'hydro',
    title: 'The first Martian harvest',
    desc: 'The greenhouse is full. How should the crew mark the sol?',
    choices: [
      { label: 'Cook a feast for the whole colony', fx: { bond: 15, morale: 10 }, log: 'The colony ate its first Martian harvest together.' },
      { label: 'Teach a live lesson to students on Earth', fx: { budget: 10, bond: 8 }, log: 'Classrooms on Earth toured the greenhouse live.' },
    ] },
  // These four slots draw from a shuffled pool, so no two missions run the same.
  { id: 'panels', kind: 'Maintenance', concept: 'systems_eng', needs: 'solar',
    title: 'Dust is caking the solar panels',
    desc: 'Fine dust has settled on the arrays and power is slipping.',
    choices: [
      { label: 'Send the crew out to sweep them', fx: { sleep: -10 }, log: 'The crew swept the panels clean by hand.' },
      { label: 'Wait for the wind to clear them', fx: { dust: 2 }, log: 'The panels stayed dusty until the wind picked up.' },
    ] },
  { id: 'leak', kind: 'Equipment failure', concept: 'risk_mgmt',
    title: 'A water line has split',
    desc: 'A joint froze overnight and water is venting outside.',
    choices: [
      { label: 'Fly in a new valve', fx: { budget: -6 }, log: 'A new valve sealed the water line.' },
      { label: 'Patch it with what you have', fx: { water: -8 }, log: 'The patch held, but not before water was lost.' },
    ] },
  { id: 'homesick', kind: 'Crew welfare', concept: 'collab',
    title: 'Dinner has gone quiet',
    desc: 'The crew misses home. A message to Earth takes between 3 and 22 minutes to arrive, so there are no live calls.',
    choices: [
      { label: 'Book antenna time for family videos', fx: { budget: -4, morale: 10, bond: 4 }, log: 'Family videos from Earth played all evening.' },
      { label: 'Keep the antenna on science', fx: { budget: 5, morale: -7 }, log: 'The antenna stayed on science data.' },
    ] },
  { id: 'icefind', kind: 'Discovery', concept: 'isru',
    title: 'The rover found clean ice',
    desc: 'A shallow deposit sits a short drive from the habitat.',
    choices: [
      { label: 'Dig it up for the colony', fx: { water: 12, sleep: -8 }, log: 'The crew hauled back clean ice.' },
      { label: 'Send the samples to science', fx: { budget: 8 }, log: 'Scientists paid well for the ice samples.' },
    ] },
  { id: 'mould', kind: 'Greenhouse alert', concept: 'risk_mgmt', needs: 'hydro',
    title: 'Mould in the greenhouse',
    desc: 'A grey film is spreading across two rows of crops.',
    choices: [
      { label: 'Cut out the bad rows', fx: { food: -8 }, log: 'Two rows were cut out and burned.' },
      { label: 'Bring in filters and lamps', fx: { budget: -7 }, log: 'New filters and lamps cleared the mould.' },
    ] },
  { id: 'offtarget', kind: 'Supply drop', concept: 'descoping',
    title: 'A supply lander came down off target',
    desc: 'It is intact, but a long drive away across rough ground.',
    choices: [
      { label: 'Drive out and bring it back', fx: { food: 10, mass: 2, sleep: -12 }, log: 'The rover came home loaded with supplies.' },
      { label: 'Leave it and rest', fx: { sleep: 6 }, log: 'The lander was left where it fell.' },
    ] },
];
export const POOL_SOLS = [7, 14, 20, 27];

export const RECRUITS = [
  { first: 'Nova', role: 'First child born on Mars', kid: true, skin: 1, stripe: 'yellow', hair: 'short', hairColor: '#2a1a10' },
  { name: 'Dr. Tariq Al-Mansoor', role: 'New pioneer', skin: 2, stripe: 'green', hair: 'short', hairColor: '#14100d' },
  { name: 'Ines Duarte', role: 'Rover mechanic', skin: 1, stripe: 'red', hair: 'long', hairColor: '#5b3a20' },
  { name: 'Kofi Mensah', role: 'Water chemist', skin: 4, stripe: 'blue', hair: 'short', hairColor: '#0d0a08' },
];

export const PRESET = {
  gender: 'Male', skin: 1, stripe: 'red', name: 'David Juni',
  trait: 'analytical', career: 'engineer', partner: 'maya', family: 'family', site: 'jezero',
};
