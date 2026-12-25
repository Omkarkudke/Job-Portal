import type { Kind } from './api';

/** Ready answers for common jobs, from the v1 design. The owner can change all of them. */
export type Template = {
  title: string;
  kind: Kind;
  indoor: boolean;
  tasks: string[];
  must: string[];
  docs: string[];
  dress?: string;
};

export const TEMPLATES: Template[] = [
  {
    title: 'Shop salesperson',
    kind: 'REGULAR',
    indoor: true,
    tasks: [
      'Show sarees to customers',
      'Fold and arrange stock',
      'Help with billing',
      'Handle cash',
      'Clean the shop',
      'Home delivery',
    ],
    must: ['Speaks Marathi', 'Speaks Hindi', 'Shop experience', 'Computer billing'],
    docs: [],
    dress: 'White shirt or kurta',
  },
  {
    title: 'Waiter',
    kind: 'REGULAR',
    indoor: true,
    tasks: ['Take orders', 'Serve food', 'Clean the tables', 'Wash dishes', 'Cook food'],
    must: ['Speaks Marathi', 'Speaks Hindi', 'Waiter experience'],
    docs: [],
    dress: 'White shirt, black trousers',
  },
  {
    title: 'Delivery rider',
    kind: 'REGULAR',
    indoor: false,
    tasks: [
      'Deliver orders in Beed city',
      'Collect cash or UPI',
      'Carry bags up to 15 kg',
      'Pack orders',
      'Go outside the city',
      'Work after 8 PM',
    ],
    must: ['Own bike', 'Smartphone', 'Delivery experience'],
    docs: ['Driving licence'],
  },
  {
    title: 'Unload a truck',
    kind: 'ONE_TIME',
    indoor: false,
    tasks: ['Take sacks off the truck', 'Stack them in the shop', 'Drive the truck'],
    must: ['Can lift 30 kg', 'Loading experience'],
    docs: [],
  },
  {
    title: 'Waiter for one event',
    kind: 'ONE_TIME',
    indoor: false,
    tasks: [
      'Serve food to guests',
      'Fill water glasses',
      'Clean the tables',
      'Wash dishes',
      'Cook food',
    ],
    must: ['Speaks Marathi', 'Waiter experience'],
    docs: [],
    dress: 'White shirt, black trousers',
  },
  {
    title: 'Hotel cleaning',
    kind: 'ONE_TIME',
    indoor: true,
    tasks: ['Mop the floor', 'Clean tables and chairs', 'Clean the windows', 'Clean the toilets'],
    must: ['Speaks Marathi', 'Cleaning experience'],
    docs: [],
  },
  {
    title: 'House shifting',
    kind: 'ONE_TIME',
    indoor: true,
    tasks: ['Carry boxes', 'Lift heavy furniture', 'Load the tempo', 'Pack the kitchen'],
    must: ['Can lift 30 kg', 'Loading experience'],
    docs: [],
  },
  {
    title: 'Bike mechanic',
    kind: 'SKILLED',
    indoor: true,
    tasks: ['Bike servicing', 'Engine repair', 'Brake and clutch work', 'Sell spare parts'],
    must: ['Engine repair', 'Own tools'],
    docs: ['Driving licence'],
  },
  {
    title: 'Accountant, Tally',
    kind: 'SKILLED',
    indoor: true,
    tasks: ['Daily bills in Tally', 'Prepare GST data', 'Bank work', 'Field sales'],
    must: ['Knows Tally', 'Marathi typing', 'GST experience'],
    docs: ['Certificate'],
  },
  {
    title: 'Receptionist',
    kind: 'REGULAR',
    indoor: true,
    tasks: ['Answer phone calls', 'Give patients a time', 'Help with billing', 'Clean the clinic'],
    must: ['12th pass', 'Speaks Marathi', 'Computer billing'],
    docs: ['Marksheet'],
  },
  {
    title: 'Maths teacher',
    kind: 'SKILLED',
    indoor: true,
    tasks: ['Teach class 8 to 10', 'Take weekly tests', 'Speak to parents', 'Office work'],
    must: ['BSc or BEd', 'Speaks Marathi', 'Teaching experience'],
    docs: ['Certificate'],
  },
  {
    title: 'Electrician',
    kind: 'SKILLED',
    indoor: true,
    tasks: [
      'House wiring',
      'Fan, light and motor repair',
      'Visit customers’ homes',
      'Work on ladders',
      'Work on power lines',
      'AC repair',
    ],
    must: ['House wiring', 'Work on ladders', 'Own tools'],
    docs: ['Certificate', 'Driving licence'],
  },
  {
    title: 'Nurse, ANM or GNM',
    kind: 'SKILLED',
    indoor: true,
    tasks: [
      'Give injections and medicine',
      'Set up IV drips',
      'Write patient records',
      'Work night shifts',
      'Assist in operations',
      'Clean the wards',
    ],
    must: ['ANM or GNM', 'Nursing council', 'Work night shifts', 'ICU experience'],
    docs: ['Certificate'],
  },
];
