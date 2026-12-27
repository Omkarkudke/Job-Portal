import type { Kind } from './api';
import type { IconName } from './icons';

/**
 * The jobs shown on the first screen, most common in a small city first, with answers filled in for the owner.
 * `pay` is a monthly starting guess from job ads seen for Beed (Oct–Dec 2026), not a rule. The owner changes it.
 * The search box looks in a much bigger list on the Jobs backend.
 */
export type ReadyJob = {
  title: string;
  icon: IconName;
  pay: [number, number];
  tasks: string[];
  kind?: Kind;
  outdoor?: boolean;
  must?: string[];
  licence?: boolean;
};

const HOTEL = ['Take orders', 'Serve food', 'Clean the tables', 'Wash dishes'];
const DRIVE = ['Drive in Beed city', 'Go outside the city', 'Clean the vehicle', 'Load and unload'];

export const JOBS: ReadyJob[] = [
  {
    title: 'Shop salesperson',
    icon: 'bag',
    pay: [13000, 16000],
    tasks: [
      'Show things to customers',
      'Fold and arrange stock',
      'Make bills',
      'Open and close the shop',
    ],
  },
  { title: 'Driver', icon: 'car', pay: [16000, 20000], outdoor: true, licence: true, tasks: DRIVE },
  {
    title: 'Delivery rider',
    icon: 'bike',
    pay: [14000, 18000],
    outdoor: true,
    licence: true,
    must: ['Own bike', 'Smartphone'],
    tasks: ['Deliver orders in Beed city', 'Collect cash or UPI', 'Pack orders', 'Work after 8 PM'],
  },
  {
    title: 'Helper',
    icon: 'box',
    pay: [13000, 15000],
    tasks: [
      'Load and unload',
      'Help other staff',
      'Clean the place',
      'Bring things from the market',
    ],
  },
  {
    title: 'Cook',
    icon: 'chef',
    pay: [15000, 20000],
    tasks: ['Cook food', 'Make roti', 'Cut vegetables', 'Clean the kitchen'],
  },
  {
    title: 'Cleaner',
    icon: 'broom',
    pay: [13000, 14000],
    tasks: ['Sweep and mop the floor', 'Clean the toilets', 'Clean the windows', 'Wash dishes'],
  },
  {
    title: 'Building helper',
    icon: 'hat',
    pay: [14000, 18000],
    outdoor: true,
    tasks: ['Carry bricks and sand', 'Mix cement', 'Help the mason', 'Clean the site'],
  },
  {
    title: 'Office staff',
    icon: 'screen',
    pay: [13000, 16000],
    tasks: ['Computer work', 'Answer phone calls', 'Keep files and papers', 'Go to the bank'],
  },
  {
    title: 'Waiter',
    icon: 'utensils',
    pay: [13000, 15000],
    tasks: HOTEL,
  },
  {
    title: 'Accountant',
    icon: 'calculator',
    pay: [15000, 22000],
    kind: 'SKILLED',
    must: ['Knows Tally'],
    tasks: ['Daily bills in Tally', 'Prepare GST data', 'Bank work', 'Pay salaries'],
  },
  {
    title: 'Teacher',
    icon: 'teach',
    pay: [13000, 20000],
    kind: 'SKILLED',
    must: ['BA, BSc or BEd'],
    tasks: ['Teach children', 'Take weekly tests', 'Speak to parents', 'Office work'],
  },
  {
    title: 'Field sales',
    icon: 'handshake',
    pay: [18000, 25000],
    outdoor: true,
    must: ['Own bike'],
    tasks: ['Meet new customers', 'Visit shops', 'Take orders', 'Collect money'],
  },
  {
    title: 'Mason',
    icon: 'wall',
    pay: [18000, 24000],
    kind: 'SKILLED',
    outdoor: true,
    must: ['Own tools'],
    tasks: ['Brick work', 'Plaster work', 'Tile work', 'Work on ladders'],
  },
  {
    title: 'Painter',
    icon: 'roller',
    pay: [16000, 22000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: ['Paint walls', 'Fill cracks', 'Paint doors and grills', 'Work on ladders'],
  },
  {
    title: 'Plumber',
    icon: 'drops',
    pay: [15000, 20000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: ['Fit taps and pipes', 'Repair leaks', 'Fit water tanks', 'Visit customers’ homes'],
  },
  {
    title: 'Electrician',
    icon: 'zap',
    pay: [13000, 18000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: [
      'House wiring',
      'Fan, light and motor repair',
      'Visit customers’ homes',
      'Work on ladders',
    ],
  },
  {
    title: 'Mechanic',
    icon: 'wrench',
    pay: [13000, 18000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: ['Bike servicing', 'Engine repair', 'Brake and clutch work', 'Sell spare parts'],
  },
  {
    title: 'Tailor',
    icon: 'scissors',
    pay: [13000, 18000],
    kind: 'SKILLED',
    tasks: ['Take measurements', 'Cut cloth', 'Stitch clothes', 'Repair clothes'],
  },
  {
    title: 'Welder',
    icon: 'flame',
    pay: [15000, 20000],
    kind: 'SKILLED',
    tasks: [
      'Make gates and grills',
      'Cut metal',
      'Fit at the customer’s place',
      'Paint doors and grills',
    ],
  },
  {
    title: 'Nurse',
    icon: 'nurse',
    pay: [14000, 20000],
    kind: 'SKILLED',
    must: ['ANM or GNM'],
    tasks: [
      'Give injections and medicine',
      'Set up IV drips',
      'Write patient records',
      'Work night shifts',
    ],
  },
  {
    title: 'Security guard',
    icon: 'shield',
    pay: [13000, 15000],
    tasks: [
      'Watch the gate',
      'Write names of visitors',
      'Walk around at night',
      'Work night shifts',
    ],
  },
  {
    title: 'Cashier',
    icon: 'rupee',
    pay: [13000, 16000],
    tasks: ['Handle cash', 'Make bills', 'Count money at closing', 'Bank work'],
  },
  {
    title: 'Receptionist',
    icon: 'headset',
    pay: [13000, 15000],
    tasks: ['Answer phone calls', 'Welcome visitors', 'Give people a time', 'Make bills'],
  },
  {
    title: 'Computer operator',
    icon: 'screen',
    pay: [13000, 16000],
    must: ['Marathi typing'],
    tasks: ['Marathi and English typing', 'Data entry', 'Print and scan', 'Fill online forms'],
  },
  {
    title: 'Carpenter',
    icon: 'hammer',
    pay: [16000, 22000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: [
      'Make furniture',
      'Fit doors and windows',
      'Repair furniture',
      'Visit customers’ homes',
    ],
  },
  {
    title: 'Loader',
    icon: 'truck',
    pay: [14000, 17000],
    outdoor: true,
    tasks: ['Load and unload', 'Stack goods in the godown', 'Count the goods', 'Clean the place'],
  },
  {
    title: 'Barber',
    icon: 'scissors',
    pay: [13000, 15000],
    kind: 'SKILLED',
    tasks: ['Cut hair', 'Shave and beard', 'Hair colour', 'Clean the place'],
  },
  {
    title: 'Beautician',
    icon: 'sparkles',
    pay: [13000, 16000],
    kind: 'SKILLED',
    tasks: ['Facial and threading', 'Hair cutting', 'Bridal make-up', 'Mehndi'],
  },
  {
    title: 'Dishwasher',
    icon: 'soup',
    pay: [13000, 14000],
    tasks: ['Wash dishes', 'Clean the kitchen', 'Sweep and mop the floor', 'Throw out the rubbish'],
  },
  {
    title: 'Baby care',
    icon: 'baby',
    pay: [13000, 15000],
    tasks: [
      'Look after the child',
      'Feed the child',
      'Bathe the child',
      'Wash the child’s clothes',
    ],
  },
  {
    title: 'AC repair',
    icon: 'snow',
    pay: [14000, 20000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: ['Fit new ACs', 'AC servicing', 'Fill gas', 'Visit customers’ homes'],
  },
  {
    title: 'Lab technician',
    icon: 'microscope',
    pay: [13000, 18000],
    kind: 'SKILLED',
    must: ['DMLT'],
    tasks: ['Take blood samples', 'Do lab tests', 'Write reports', 'Visit patients’ homes'],
  },
  {
    title: 'Store keeper',
    icon: 'store',
    pay: [14000, 18000],
    tasks: [
      'Count the goods',
      'Write what comes and goes',
      'Give goods to staff',
      'Load and unload',
    ],
  },
  {
    title: 'Kitchen helper',
    icon: 'utensils',
    pay: [13000, 14000],
    tasks: ['Cut vegetables', 'Make roti', 'Wash dishes', 'Clean the kitchen'],
  },
  {
    title: 'Sweet maker',
    icon: 'cake',
    pay: [16000, 22000],
    kind: 'SKILLED',
    tasks: ['Make sweets', 'Make farsan', 'Pack orders', 'Clean the kitchen'],
  },
  {
    title: 'Tea maker',
    icon: 'tea',
    pay: [13000, 15000],
    tasks: ['Make tea', 'Take tea to offices and shops', 'Wash dishes', 'Handle cash'],
  },
  {
    title: 'Truck driver',
    icon: 'truck',
    pay: [18000, 25000],
    outdoor: true,
    licence: true,
    tasks: DRIVE,
  },
  {
    title: 'JCB operator',
    icon: 'tractor',
    pay: [18000, 25000],
    kind: 'SKILLED',
    outdoor: true,
    licence: true,
    tasks: ['Dig and level land', 'Load trucks', 'Clean the machine', 'Go outside the city'],
  },
  {
    title: 'Packer',
    icon: 'boxes',
    pay: [13000, 14000],
    tasks: ['Pack orders', 'Put labels', 'Count the goods', 'Load and unload'],
  },
  {
    title: 'Home cook',
    icon: 'soup',
    pay: [13000, 15000],
    tasks: ['Cook food', 'Make roti', 'Cut vegetables', 'Wash dishes'],
  },
  {
    title: 'Elder care',
    icon: 'care',
    pay: [13000, 16000],
    tasks: ['Give medicine on time', 'Help with bathing', 'Help with eating', 'Stay at night'],
  },
  {
    title: 'Gardener',
    icon: 'flower',
    pay: [13000, 14000],
    outdoor: true,
    tasks: ['Water the plants', 'Cut the grass', 'Plant new trees', 'Clean the garden'],
  },
  {
    title: 'Tile worker',
    icon: 'tiles',
    pay: [18000, 24000],
    kind: 'SKILLED',
    must: ['Own tools'],
    tasks: ['Fit floor tiles', 'Fit wall tiles', 'Cut and polish stone', 'Remove old tiles'],
  },
  {
    title: 'Mobile repair',
    icon: 'mobile',
    pay: [13000, 18000],
    kind: 'SKILLED',
    tasks: ['Change screens', 'Change batteries', 'Software work', 'Sell covers and chargers'],
  },
];

/** 8 jobs first, then 12 more with each tap. */
export const FIRST = 8;
export const MORE = 12;

export const readyJob = (title: string) => JOBS.find(x => x.title === title);

const plain = (text: string) => text.trim().toLowerCase();

/** A quick look in our own list while the big list answers, or when there is no internet. */
export const findHere = (query: string, t: (text: string) => string) => {
  const q = plain(query);
  if (!q) return [];
  return JOBS.map(x => x.title).filter(title =>
    [title, t(title)].some(name => ` ${plain(name)}`.includes(` ${q}`))
  );
};
