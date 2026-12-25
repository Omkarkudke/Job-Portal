// The three tabs, the sample jobs and people, and the templates that draw them.
// To add a job: add it to JOBS, list it in a tab below, and add its Marathi and Hindi text to lang.mjs.
// All jobs, names, pay and counts here are samples.

const RED = 'red', ORANGE = 'org', PLAIN = '';
const PAID = ['rupee', 'Salary paid', '1st–5th of the month'];
const EVENING = ['rupee', 'Money paid', 'Same day, after work'];

// Three tabs, and a job is in only one of them.
// Regular: anyone can start, little or no training. One time: a small job for a few hours or one event, for anyone.
// Skilled: needs training or experience. n and pn: how many jobs and people the tab says it has
export const TABS = [
  { id: 'main', name: 'Regular job', tone: 'g', info: 'Easy to start. No special skill needed.', n: 47, pn: 62, jobs: ['waiter', 'rider', 'sales', 'reception'], people: ['rahul', 'amit'] },
  { id: 'day', name: 'One time job', tone: 'b', info: 'A few hours or one event. Paid the same day.', n: 23, pn: 38, jobs: ['truck', 'event', 'cleaning', 'shifting'], people: ['ganesh', 'lata'] },
  { id: 'skill', name: 'Skilled job', tone: 'k', info: 'You need training or experience.', n: 35, pn: 40, jobs: ['mechanic', 'electrician', 'accountant', 'nurse', 'teacher'], people: ['imran', 'kiran', 'pooja', 'sunita'] },
];
// Every person shows an Aadhaar card. The owner can ask for more from this list
const ID = 'Aadhaar card', DOCS = ['PAN card', 'Driving licence', 'Marksheet', 'Certificate', 'Police check', 'Bank passbook', 'Passport photo'];
const HOME = 'Barshi Road'; // the sample person's saved QuickVerse address

// left: minutes until the red Urgent label turns itself off. That is 24 hours after posting, or when a one time job starts
// io: in or out, for the Indoor and Outdoor filter. docs: papers asked for besides Aadhaar. dress: what they must wear, if it is compulsory
export const JOBS = {
  sales: {
    img: 'saree', io: 'in', title: 'Shop salesperson', sub: 'Saree shop · 2 people needed', ago: '2h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹14,000–16,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Subhash Road', km: '2.4 km',
    booked: 6, time: '11 AM – 8 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Bonus', 'On every sale'], ['utensils', 'Food', 'Tea and snacks'], ['calendar', 'Weekly off', 'Monday'], PAID],
    tasks: [['Show sarees to customers', 1], ['Fold and arrange stock', 1], ['Help with billing', 1], ['Handle cash', 0], ['Clean the shop', 0], ['Home delivery', 0]],
    note: 'You stand for most of the day. The wedding season is very busy. We will train you.',
    needs: [['Experience', 'Not needed'], ['Languages', 'Marathi and Hindi'], ['Age', '18 to 40'], ['Men or women', 'Both']],
    must: [['Speaks Marathi', 1], ['Speaks Hindi', 1], ['Shop experience', 0], ['Computer billing', 0]], dress: 'White shirt or kurta',
    where: 'At the shop', place: 'Shop name', mask: 'Sh•••• Sa•••• •••', shop: 'Shree Sagar Saree Shop', owner: 'Santosh Jadhav', street: 'Subhash Road, next to the cloth market, Beed',
  },
  waiter: {
    img: 'waiter', io: 'in', title: 'Waiter', sub: 'Family restaurant · 2 people needed', ago: '5h ago', tone: PLAIN, badge: 'This week',
    pay: '₹11,000–13,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Nagar Road', km: '1.8 km',
    booked: 5, time: '11 AM – 8 PM', join: 'This week', join2: 'Sun, 27 Dec',
    extras: [['plus', 'Tips', 'You keep them'], ['utensils', 'Food', 'Lunch and dinner'], ['calendar', 'Weekly off', 'Monday'], PAID],
    tasks: [['Take orders', 1], ['Serve food', 1], ['Clean the tables', 1], ['Wash dishes', 0], ['Cook food', 0]],
    note: 'Evenings and Sundays are the busiest. We will train you.',
    needs: [['Experience', 'Not needed'], ['Languages', 'Marathi and Hindi'], ['Men or women', 'Both']],
    must: [['Speaks Marathi', 1], ['Speaks Hindi', 1], ['Waiter experience', 0]], dress: 'White shirt, black trousers',
    where: 'At the restaurant', place: 'Restaurant name', mask: 'Ho••• Pa••••', shop: 'Hotel Pangat', owner: 'Sachin Tupe', street: 'Nagar Road, near the petrol pump, Beed',
  },
  rider: {
    img: 'rider', io: 'out', title: 'Delivery rider', sub: 'Grocery store · 3 people needed', ago: '5h ago', tone: RED, left: 1122,
    pay: '₹15,000–18,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 9, time: '10 AM – 7 PM', join: 'Today', join2: 'Mon, 21 Dec',
    extras: [['plus', 'Petrol', 'Paid separately'], ['plus', 'Extra orders', '₹20 each after 25'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Deliver orders in Beed city', 1], ['Collect cash or UPI', 1], ['Carry bags up to 15 kg', 1], ['Pack orders', 0], ['Go outside the city', 0], ['Work after 8 PM', 0]],
    note: 'You ride in the heat and the rain. Expect about 25 orders a day.',
    needs: [['Vehicle', 'Your own bike'], ['Licence', 'Two-wheeler'], ['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Own bike', 1], ['Smartphone', 1], ['Delivery experience', 0]], docs: ['Driving licence'],
    where: 'At the store', place: 'Shop name', mask: 'Da••• Ma••', shop: 'Daily Mart', owner: 'Nilesh Kale', street: 'Shivaji Nagar, main road, Beed',
  },
  truck: {
    day: 1, img: 'truck', io: 'out', title: 'Unload a truck', sub: 'Grain shop · 4 people needed', ago: '2h ago', tone: RED, left: 336,
    pay: '₹500', per: 'for 3 hours', hrs: '3 hrs', hrs2: '4 PM – 7 PM', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 2, time: '4 PM – 7 PM', join: 'Today', join2: 'Mon, 21 Dec', at: 'Mon, 21 Dec · 4:00 PM',
    extras: [EVENING, ['utensils', 'Food', 'Tea and snacks'], ['plus', 'Gloves', 'Given by us']],
    tasks: [['Take sacks off the truck', 1], ['Stack them in the shop', 1], ['Drive the truck', 0]],
    note: 'There are about 200 sacks. Each one is 50 kg, and two people lift it.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Can lift 30 kg', 1], ['Loading experience', 0]],
    where: 'At the shop', place: 'Shop name', mask: 'Ba•••• Gr••• ••••', shop: 'Balaji Grain Shop', owner: 'Ramesh Bhosale', street: 'Shivaji Nagar, behind the market, Beed',
  },
  event: {
    day: 1, img: 'event', io: 'out', title: 'Waiter for one event', sub: 'Wedding lawn · 2 people needed', ago: '4h ago', tone: ORANGE, badge: 'Tomorrow',
    pay: '₹700', per: 'for 5 hours', hrs: '5 hrs', hrs2: '6 PM – 11 PM', area: 'Nagar Road', km: '1.8 km',
    booked: 3, time: '6 PM – 11 PM', join: 'Tomorrow', join2: 'Tue, 22 Dec', at: 'Tue, 22 Dec · 6:00 PM',
    extras: [EVENING, ['utensils', 'Food', 'Dinner, free']],
    tasks: [['Serve food to guests', 1], ['Fill water glasses', 1], ['Clean the tables', 1], ['Wash dishes', 0], ['Cook food', 0]],
    note: 'About 300 guests are coming. You stand for 5 hours.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Speaks Marathi', 1], ['Waiter experience', 0]], dress: 'White shirt, black trousers',
    where: 'At the lawn', place: 'Lawn name', mask: 'Ma•••• La•••', shop: 'Mangal Lawns', owner: 'Deepak Raut', street: 'Nagar Road, near the bus stop, Beed',
  },
  cleaning: {
    day: 1, img: 'hotelclean', io: 'in', title: 'Hotel cleaning', sub: 'Dining hall · 2 people needed', ago: '1h ago', tone: RED, left: 156,
    pay: '₹900', per: 'for 6 hours', hrs: '6 hrs', hrs2: '1 PM – 7 PM', area: 'Nagar Road', km: '1.8 km',
    booked: 1, time: '1 PM – 7 PM', join: 'Today', join2: 'Mon, 21 Dec', at: 'Mon, 21 Dec · 1:00 PM',
    extras: [EVENING, ['utensils', 'Food', 'Lunch, free'], ['plus', 'Cleaning things', 'Given by us']],
    tasks: [['Mop the floor', 1], ['Clean tables and chairs', 1], ['Clean the windows', 1], ['Clean the toilets', 0]],
    note: 'It is wet work. Bring spare clothes.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Speaks Marathi', 1], ['Cleaning experience', 0]],
    where: 'At the hotel', place: 'Hotel name', mask: 'Ho••• Sa•••', shop: 'Hotel Sagar', owner: 'Vikas Munde', street: 'Nagar Road, near the bus stop, Beed',
  },
  shifting: {
    day: 1, img: 'shift', io: 'in', title: 'House shifting', sub: 'Family home · 3 people needed', ago: '3h ago', tone: ORANGE, badge: 'Tomorrow',
    pay: '₹800', per: 'for 5 hours', hrs: '5 hrs', hrs2: '8 AM – 1 PM', area: 'Peth Beed', km: '2.0 km',
    booked: 1, time: '8 AM – 1 PM', join: 'Tomorrow', join2: 'Tue, 22 Dec', at: 'Tue, 22 Dec · 8:00 AM',
    extras: [EVENING, ['utensils', 'Food', 'Tea and snacks'], ['plus', 'Tempo', 'Given by us']],
    tasks: [['Carry boxes', 1], ['Lift heavy furniture', 1], ['Load the tempo', 1], ['Pack the kitchen', 0]],
    note: 'The house is on the second floor and there is no lift.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Can lift 30 kg', 1], ['Loading experience', 0]],
    where: 'At the house', place: 'Name', mask: 'Pr••••• De•••••••', shop: 'Prakash Deshmukh', owner: 'Prakash Deshmukh', street: 'Peth Beed, behind the school, Beed',
  },
  mechanic: {
    img: 'mechanic', io: 'in', title: 'Bike mechanic', sub: 'Bike garage · 1 person needed', ago: '3h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹15,000–20,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 2, time: '10 AM – 7 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Tools', 'Given by us'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Bike servicing', 1], ['Engine repair', 1], ['Brake and clutch work', 1], ['Sell spare parts', 0]],
    note: 'You work on 5 or 6 bikes a day. Your clothes get oily.',
    needs: [['Must know', 'Engine repair'], ['Experience', '1 year or more'], ['Men or women', 'Both']],
    must: [['Engine repair', 1], ['Own tools', 0]], docs: ['Driving licence'],
    where: 'At the garage', place: 'Garage name', mask: 'Sh•••• Ga••••', shop: 'Shivam Garage', owner: 'Salim Shaikh', street: 'Shivaji Nagar, main road, Beed',
  },
  accountant: {
    img: 'office', io: 'in', title: 'Accountant, Tally', sub: 'Wholesale office · 1 person needed', ago: '3d ago', tone: PLAIN, badge: 'This week',
    pay: '₹16,000–20,000', per: 'per month', hrs: '8 hrs', hrs2: 'per day', area: 'Mondha market', km: '2.6 km',
    booked: 3, time: '10 AM – 6 PM', join: 'This week', join2: 'Sun, 27 Dec',
    extras: [['plus', 'Festival bonus', 'Diwali'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Daily bills in Tally', 1], ['Prepare GST data', 1], ['Bank work', 1], ['Field sales', 0]],
    note: 'At the end of the month you stay 1 or 2 hours longer.',
    needs: [['Must know', 'Tally'], ['Experience', '1 year or more'], ['Men or women', 'Both']],
    must: [['Knows Tally', 1], ['Marathi typing', 0], ['GST experience', 1]], docs: ['Certificate'],
    where: 'At the office', place: 'Office name', mask: 'De••••• Tr•••••', shop: 'Deshmukh Trading', owner: 'Ashok Deshmukh', street: 'Mondha market, gate 2, Beed',
  },
  reception: {
    img: 'desk', io: 'in', title: 'Receptionist', sub: 'Dental clinic · 1 person needed', ago: '8h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹13,000–15,000', per: 'per month', hrs: '8 hrs', hrs2: 'per day', area: 'Jalna Road', km: '3.4 km',
    booked: 4, time: '10 AM – 6 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Festival bonus', 'Diwali'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Answer phone calls', 1], ['Give patients a time', 1], ['Help with billing', 1], ['Clean the clinic', 0]],
    note: 'Mornings are busy. You speak to patients all day.',
    needs: [['Education', '12th pass'], ['Languages', 'Marathi and Hindi'], ['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['12th pass', 1], ['Speaks Marathi', 1], ['Computer billing', 0]], docs: ['Marksheet'],
    where: 'At the clinic', place: 'Clinic name', mask: 'Sh••••• De••••', shop: 'Shubham Dental Clinic', owner: 'Dr. Neha Kulkarni', street: 'Jalna Road, above the bank, Beed',
  },
  teacher: {
    img: 'teacher', io: 'in', title: 'Maths teacher', sub: 'Coaching class · 1 person needed', ago: '6h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹12,000–15,000', per: 'per month', hrs: '4 hrs', hrs2: 'per day', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 2, time: '4 PM – 8 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Extra classes', 'Paid separately'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Teach class 8 to 10', 1], ['Take weekly tests', 1], ['Speak to parents', 1], ['Office work', 0]],
    note: 'There are about 30 students in a class. Exam months are busier.',
    needs: [['Education', 'BSc or BEd'], ['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['BSc or BEd', 1], ['Speaks Marathi', 1], ['Teaching experience', 0]], docs: ['Certificate'],
    where: 'At the class', place: 'Class name', mask: 'Vi••• Cl••••', shop: 'Vidya Classes', owner: 'Meera Joshi', street: 'Shivaji Nagar, first floor, Beed',
  },
  electrician: {
    img: 'electric', io: 'in', title: 'Electrician', sub: 'Repair service · 2 people needed', ago: '1h ago', tone: RED, left: 1370,
    pay: '₹16,000–20,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Nagar Road', km: '1.8 km',
    booked: 3, time: '9 AM – 6 PM', join: 'Today', join2: 'Mon, 21 Dec',
    extras: [['plus', 'Tools', 'Given by us'], ['plus', 'Petrol', 'Paid separately'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['House wiring', 1], ['Fan, light and motor repair', 1], ['Visit customers’ homes', 1], ['Work on ladders', 1], ['Work on power lines', 0], ['AC repair', 0]],
    note: 'You go to 4 or 5 homes a day. Wear the safety gear we give you.',
    needs: [['Certificate', 'ITI, or 2 years’ work'], ['Licence', 'Two-wheeler'], ['Experience', '1 year or more'], ['Men or women', 'Both']],
    must: [['House wiring', 1], ['Work on ladders', 1], ['Own tools', 0]], docs: ['Certificate', 'Driving licence'],
    where: 'At the office', place: 'Office name', mask: 'Om El••••••••', shop: 'Om Electricals', owner: 'Omprakash Shinde', street: 'Nagar Road, near the bus stop, Beed',
  },
  nurse: {
    img: 'nurse', io: 'in', title: 'Nurse, ANM or GNM', sub: 'Private hospital · 2 people needed', ago: '4h ago', tone: PLAIN, badge: 'This week',
    pay: '₹18,000–22,000', per: 'per month', hrs: '8 hrs', hrs2: 'per day', area: 'Jalna Road', km: '3.4 km',
    booked: 4, time: 'Shifts change weekly', join: 'This week', join2: 'Sun, 27 Dec',
    extras: [['plus', 'Night shift', '₹200 extra a night'], ['bed', 'Stay', 'Staff room, free'], ['calendar', 'Weekly off', 'Changes by shift'], PAID],
    tasks: [['Give injections and medicine', 1], ['Set up IV drips', 1], ['Write patient records', 1], ['Work night shifts', 1], ['Assist in operations', 0], ['Clean the wards', 0]],
    note: 'There are 6 night shifts a month. A senior nurse is with you for the first two weeks.',
    needs: [['Certificate', 'ANM or GNM'], ['Registration', 'Nursing council'], ['Experience', '6 months or more'], ['Men or women', 'Both']],
    must: [['ANM or GNM', 1], ['Nursing council', 1], ['Work night shifts', 1], ['ICU experience', 0]], docs: ['Certificate'],
    where: 'At the hospital', place: 'Hospital name', mask: 'Sa•••••• Ho••••••', shop: 'Sanjeevani Hospital', owner: 'Dr. Anita Rao', street: 'Jalna Road, near the petrol pump, Beed',
  },
};

// People: tone and note say when they can start, wants and per are the pay they ask for
const TODAY = ['grn', 'check', 'Can join today'], TOMORROW = [ORANGE, 'clock', 'Can join tomorrow'], WEEK = [PLAIN, 'calendar', 'Can join this week'];
export const PEOPLE = {
  rahul: { ini: 'RS', name: 'Rahul Shinde', does: 'Shop staff · Delivery', has: ['Own bike', 'Driving licence'], wants: '₹14,000', per: 'per month', lives: 'Peth Beed', km: '2.0 km', exp: '2 years', from: TODAY, about: 'Worked 2 years in a cloth shop in Pune. I speak Marathi and Hindi.' },
  kiran: { ini: 'KG', name: 'Kiran Gaikwad', does: 'Driver', has: ['Driving licence'], wants: '₹16,000', per: 'per month', lives: 'Nagar Road', km: '1.8 km', exp: '3 years', from: TOMORROW, about: 'I drive pickups and cars. I know all the roads in the district.' },
  ganesh: { ini: 'GP', name: 'Ganesh Pawar', does: 'Shifting · Loading', has: ['Can lift 30 kg'], wants: '₹700', per: 'for the day', lives: 'Mondha', km: '2.6 km', exp: '4 years', from: TODAY, about: 'Free every day this week. I can bring two more people.' },
  lata: { ini: 'LK', name: 'Lata Kamble', does: 'Cleaning · Cooking', has: ['Cleaning experience'], wants: '₹600', per: 'for the day', lives: 'Peth Beed', km: '2.0 km', exp: '5 years', from: TOMORROW, about: 'I clean homes and hotels. I can come from 9 to 5.' },
  pooja: { ini: 'PK', name: 'Pooja Kulkarni', does: 'Accountant, Tally', has: ['Knows Tally', 'GST experience'], wants: '₹17,000', per: 'per month', lives: 'Shivaji Nagar', km: '1.6 km', exp: '2 years', from: WEEK, about: 'BCom. I do Tally, GST data and bank work.' },
  amit: { ini: 'AS', name: 'Amit Sonawane', does: 'Computer operator', has: ['Marathi typing'], wants: '₹13,500', per: 'per month', lives: 'Jalna Road', km: '3.4 km', exp: 'New', from: TODAY, about: 'Fast typing in Marathi and English. I know Excel.' },
  imran: { ini: 'IS', name: 'Imran Shaikh', does: 'Electrician · Motor repair', has: ['ITI certificate', 'Own tools'], wants: '₹18,000', per: 'per month', lives: 'Bashir Ganj', km: '2.2 km', exp: '5 years', from: TODAY, about: 'House wiring, fans and water motors. I have my own tools.' },
  sunita: { ini: 'SM', name: 'Sunita More', does: 'Nurse, ANM or GNM', has: ['ANM or GNM', 'Nursing council'], wants: '₹20,000', per: 'per month', lives: 'Jalna Road', km: '3.4 km', exp: '4 years', from: WEEK, about: 'Worked in a hospital in Latur. Day shift is better for me.' },
};

// Nearest first, in every tab
const nearest = (list, all) => [...list].sort((a, b) => parseFloat(all[a].km) - parseFloat(all[b].km));
for (const t of TABS) { t.jobs = nearest(t.jobs, JOBS); t.people = nearest(t.people, PEOPLE); }

const get = (id) => { const j = JOBS[id]; if (!j) throw new Error('unknown job ' + id); return j; };
const who = (id) => { const p = PEOPLE[id]; if (!p) throw new Error('unknown person ' + id); return p; };
const isDay = (p) => p.per === 'for the day';
const docs = (j) => [ID, ...(j.docs || [])];
const ask = (p) => isDay(p) ? 'Invite to work' : 'Invite to interview';
const rows = (list, one) => list.map((x, i) => one(x, i === list.length - 1 ? ' last' : '')).join('');
const mark = (j) => j.tone === PLAIN ? 'calendar' : j.tone === ORANGE ? 'clock' : 'zap';
const says = (j) => j.left ? `Urgent · ${Math.floor(j.left / 60)}h ${j.left % 60}m left` : j.badge;
const timer = (j) => j.left ? ` data-left="${j.left}"` : '';
const badge = (j, cls) => `<span class="${cls} ${j.tone}"${timer(j)}>{{i:${mark(j)}:15:${j.tone === PLAIN ? 'ink' : 'white'}}} ${says(j)}</span>`;

export const brand = (cls = '') => `<div class="brand ${cls}"><b>Jobs</b><span>Powered by QuickVerse</span></div>`;
const tabs = (on) => `<div class="tabs4">${TABS.map((t) => `<span class="t4 ${t.tone}${t.id === on ? ' on' : ''}" data-go="w-${t.id}"><b>${t.name}</b><i>${t.pn}</i></span>`).join('')}</div>`;

const band = (tone, ic, text, right, attr = '') => `<div class="jband ${tone}"><b${attr}>{{i:${ic}:17:${tone === PLAIN ? 'ink' : 'white'}}} ${text}</b><span>${right}</span></div>`;
const foot = (...items) => `<div class="jfoot">${items.map(([ic, t]) => `<span>{{i:${ic}:17:ink2}} ${t}</span>`).join('')}</div>`;
const bar = (title, right = '') => `<div class="appbar"><div class="l"><div class="ib" data-go="back">{{i:arrow-left:20:ink}}</div><span class="ttl">${title}</span></div>${right}</div>`;
const yesno = (a, b) => `<div class="acts came"><div class="btn s sm grow">${a}</div><div class="btn s sm grow">${b}</div></div>`;

// The home card. The time sits on the photo: red counts down, orange is tomorrow, plain is this week.
// The line under a countdown is the part of 24 hours that is left
const soon = (j) => j.left ? [j.day ? 'Urgent, starts in' : 'Urgent, time left', `${Math.floor(j.left / 60)}h ${j.left % 60}m`]
  : j.tone === ORANGE ? [j.day ? 'Work starts' : 'Join by', 'Tomorrow'] : ['Join', 'This week'];
const INOUT = { in: ['home', 'Indoor'], out: ['sun', 'Outdoor'] };
export function card(id, go = 1) {
  const j = get(id), [label, time] = soon(j), [ic, io] = INOUT[j.io];
  return `<article class="hcard" data-io="${j.io}"${go ? ` data-go="d-${id}"` : ''}>
      <div class="htx"><h3>${j.title}</h3><p class="hsub">${j.sub.replace(/ (people|person) needed/, ' needed')}</p><p class="hpay"><b>${j.pay}</b><span>${j.per}</span></p>
        <span class="hm">{{i:clock:16:ink2}} ${j.time}</span><span class="hm">{{i:${ic}:16:ink2}} ${io}</span><span class="hm">{{i:map-pin:16:ink2}} ${j.area} · ${j.km}</span></div>
      <div class="hpic"><img src="img/${j.img}-tall.jpg" alt=""><div class="hwhen ${j.tone}"><span>${label}</span><b${j.left ? ` data-left="${j.left}" data-bare` : ''}>${time}</b>${j.left ? `<i class="run"><u style="width:${Math.round(j.left / 14.4)}%"></u></i>` : ''}</div></div>
    </article>`;
}

// The open tab colours the top of the page and joins the list below it
const homeTop = (on, count = {}) => `<div class="hometop ${TABS.find((t) => t.id === on).tone}">{{status:white}}
    <div class="hh"><div>${brand()}<span class="near" data-go="near">{{i:map-pin:16:white}}<u data-near>${HOME}</u>{{i:chevron-down:16:white}}</span></div><div class="r"><div class="ib" data-go="visits">{{i:calendar-check:20:white}}<i class="dot"></i></div><div class="av" data-go="post">RS</div></div></div>
    <div class="fos">${TABS.map((t) => { const [, a, b] = t.name.match(/(.*) (\w+)$/); return `<div class="fo${t.id === on ? ' on' : ''}" data-go="h-${t.id}"><b>${a}</b><span><b>${b}</b><i>${count[t.id] ?? t.n}</i></span></div>`; }).join('')}</div></div>`;
const homeDock = `<div class="dock slim"><div class="btn p full" data-go="post">{{i:plus:20:white}} Create your post</div>{{gesture}}</div>`;
const filter = (on) => `<div class="flt">${[['', 'All'], ['in', 'Indoor'], ['out', 'Outdoor']].map(([k, name]) => `<span data-show="${k}"${k === on ? ' class="on"' : ''}>${k ? `{{i:${INOUT[k][0]}:18:currentColor}} ` : ''}${name}</span>`).join('')}</div>`;

// Job seeker home, one per tab. show: '' for all, in or out
export function home(id, show = '') {
  const t = TABS.find((x) => x.id === id);
  return `${homeTop(id)}
  <div class="scroll">
    <p class="inf">${t.info}</p>
    ${filter(show)}
    ${t.jobs.filter((x) => !show || JOBS[x].io === show).map((x) => card(x)).join('\n    ')}
    <p class="nomatch" hidden>No jobs like this right now. Tap All to see the rest.</p>
  </div>
  ${homeDock}`;
}
export const homein = (id) => home(id, 'in');

// A tab with nothing in it still gives the person something to do
export const empty = () => `${homeTop('day', { main: 38, day: 0, skill: 29 })}
  <div class="scroll">
    <div class="none pad"><h2 class="t-title">No one time jobs right now</h2><p class="t-body c2 mt6">We’ll message you when new work comes in Beed.</p><div class="btn s full mt16">{{i:bell:20:ink}} Tell me about new work</div></div>
    <p class="inf"><b>Regular jobs near you</b></p>
    ${card('rider')}
  </div>
  ${homeDock}`;

export const tabbar = (on) => `<nav class="tabbar"><div class="tabs">
      <div class="tab${on === 'w' ? ' on' : ''}" data-go="w-main">{{i:users:22:${on === 'w' ? 'ink' : 'ink3'}}}<span>Workers</span></div>
      <div class="tab" data-go="p1"><span class="tplus">{{i:plus:20:white}}</span><span>Post a job</span></div>
      <div class="tab${on === 'm' ? ' on' : ''}" data-go="mine">{{i:briefcase:22:${on === 'm' ? 'ink' : 'ink3'}}}<span>My jobs</span></div>
    </div>{{gesture}}</nav>`;

// A person looks like a job card: when they can start, who, the pay they want
export function worker(id, go = 1) {
  const p = who(id);
  return `<article class="jcard"${go ? ` data-go="u-${id}"` : ''}>
      ${band(...p.from, p.km)}
      <div class="jmain">
        <div class="jtx"><h3>${p.name}</h3><p class="jsub">${p.does}</p><p class="jpay"><b>${p.wants}</b><span>${p.per}</span></p></div>
        <span class="face">${p.ini}</span>
      </div>
      ${foot(['check', p.has[0]], ['briefcase', p.exp], ['map-pin', p.lives])}
      ${go ? `<div class="acts"><div class="btn s sm full" data-go="i-${id}">${ask(p)}</div></div>` : ''}
    </article>`;
}

// Employer home, one per tab
export function workers(id) {
  const t = TABS.find((x) => x.id === id);
  return `{{status}}
  <div class="top"><div class="appbar">${brand()}<div class="r"><div class="ib">{{i:bell:20:ink}}</div><div class="av" data-go="mine">SJ</div></div></div>${tabs(id)}</div>
  <div class="scroll">
    <div class="line pad"><b>People looking for work</b><span>Nearest first</span></div>
    ${t.people.map((p) => worker(p)).join('\n    ')}
  </div>
  ${tabbar('w')}`;
}

const wrong = (id, text) => `<p class="center-link end">Something wrong? <b data-go="r-${id}">${text}</b></p>`;

export function person(id) {
  const p = who(id);
  const [tone, ic, text] = p.from;
  return `{{status}}
  ${bar('Worker')}
  <div class="body pad">
    <div class="pr"><span class="face">${p.ini}</span><div><h1 class="t-title">${p.name}</h1><p class="t-body c2">${p.does}</p></div></div>
    <div class="tagrow mt16"><span class="tag ${tone}">{{i:${ic}:15:${tone === PLAIN ? 'ink' : 'white'}}} ${text}</span></div>
    <div class="facts">
      <div class="fact t l"><span class="fl">{{i:rupee:15:ink3}} Wants</span><b>${p.wants}</b><span class="fs">${p.per}</span></div>
      <div class="fact t"><span class="fl">{{i:briefcase:15:ink3}} Experience</span><b>${p.exp}</b><span class="fs">${p.does.split(' · ')[0]}</span></div>
      <div class="fact l"><span class="fl">{{i:map-pin:15:ink3}} Lives in</span><b>${p.lives}</b><span class="fs">${p.km}</span></div>
      <div class="fact"><span class="fl">{{i:phone:15:ink3}} Phone</span><b>Verified</b><span class="fs">Number checked</span></div>
    </div>
    <h3 class="t-h3 sh">In their words</h3>
    <div class="note first"><p class="t-body">${p.about}</p></div>
    <h3 class="t-h3 sh">They have</h3>
    <div class="list">${rows(p.has, (k, l) => `<div class="li${l}"><span class="k">${k}</span><span class="v">{{i:check:16:ink}} Yes</span></div>`)}</div>
    <div class="locked">
      <div class="lk-h">{{i:lock:18:white}}<span>Unlocks when they say yes</span></div>
      <div class="lk-r"><span>Phone</span><span class="mask">12••• •••••</span></div>
    </div>
    ${wrong(id, 'Report this person')}
  </div>
  <div class="dock"><div class="btn p full" data-go="i-${id}">${ask(p)}</div><p class="cap">Free. They choose yes or no.</p>{{gesture}}</div>`;
}

export function detail(id) {
  const j = get(id);
  const list = (r) => `<div class="list">${rows(r, ([k, v], l) => `<div class="li${l}"><span class="k">${k}</span><span class="v">${v}</span></div>`)}</div>`;
  return `<div class="hero">
    <img src="img/${j.img}-hero.jpg" alt="">
    <div class="hero-top">{{status:white}}<div class="hero-nav"><span class="circ" data-go="back">{{i:arrow-left:20:ink}}</span><span class="circ">{{i:share:18:ink}}</span></div></div>
  </div>
  <div class="sheet">
    <div class="tagrow">${badge(j, 'tag')}<span class="tag">{{i:${INOUT[j.io][0]}:15:ink}} ${INOUT[j.io][1]}</span></div>
    <h1 class="t-display mt16">${j.title}</h1>
    <p class="t-body c2 mt4">${j.sub}</p>
    <p class="t-label c3 mt8">Posted ${j.ago} · ${j.booked} booked</p>
    <div class="facts">
      <div class="fact t l"><span class="fl">{{i:rupee:15:ink3}} ${j.day ? 'Pay' : 'Salary'}</span><b>${j.pay}</b><span class="fs">${j.per}</span></div>
      <div class="fact t"><span class="fl">{{i:clock:15:ink3}} Hours</span><b>${j.hrs}</b><span class="fs">${j.time}</span></div>
      <div class="fact l"><span class="fl">{{i:map-pin:15:ink3}} Area</span><b>${j.area}</b><span class="fs">${j.km} from home</span></div>
      <div class="fact"><span class="fl">{{i:calendar:15:ink3}} ${j.day ? 'When' : 'Join'}</span><b>${j.join}</b><span class="fs">${j.join2}</span></div>
    </div>
    <h3 class="t-h3 sh">Pay and extras</h3>
    <div class="list">${rows(j.extras, ([ic, k, v], l) => `<div class="li${l}"><span class="k">{{i:${ic}:18:ink2}} ${k}</span><span class="v">${v}</span></div>`)}</div>
    <h3 class="t-h3 sh">Your work</h3>
    <div class="list">${rows(j.tasks, ([k, y], l) => `<div class="li${l}"><span class="k">${k}</span>${y ? '<span class="v">{{i:check:16:ink}} Yes</span>' : '<span class="v no">{{i:x:16:ink3}} No</span>'}</div>`)}</div>
    <div class="note"><span class="t-label c3">Know before you go</span><p class="t-body">${j.note}</p></div>
    <h3 class="t-h3 sh">What you need</h3>
    ${list([...j.needs, ['Dress code', j.dress ? 'Compulsory' : 'Not needed'], ...(j.dress ? [['You must have', j.dress]] : [])])}
    <h3 class="t-h3 sh">Documents to bring</h3>
    <div class="list">${rows(docs(j), (k, l) => `<div class="li${l}"><span class="k">{{i:id-card:18:ink2}} ${k}</span><span class="v">Compulsory</span></div>`)}</div>
    <h3 class="t-h3 sh">${j.day ? 'Where to go' : 'Interview'}</h3>
    ${list([['Where', j.where], ...(j.day ? [] : [['Takes', 'About 15 minutes']])])}
    <div class="locked">
      <div class="lk-h">{{i:lock:18:white}}<span>Unlocks after you book</span></div>
      <div class="lk-r"><span>${j.place}</span><span class="mask">${j.mask}</span></div>
      <div class="lk-r"><span>Owner’s phone</span><span class="mask">12••• •••••</span></div>
      <div class="lk-r"><span>Exact address</span><span class="mask">•••••••• ••••</span></div>
    </div>
    <p class="refund">{{i:check:18:ink2}}<span>Booking is free. If you can’t go, cancel at least 2 hours before.</span></p>
    ${wrong(id, 'Report this job')}
  </div>
  <div class="dock"><div class="btn p full" data-go="b-${id}">${j.day ? 'Book this work' : 'Book interview'}</div>{{gesture}}</div>`;
}

const WHEN = 'Tue, 22 Dec · 1:00 PM';
const SLOTS = [['10:00 AM'], ['11:00 AM'], ['12:00 PM', 'full'], ['1:00 PM', 'on'], ['3:00 PM'], ['4:00 PM'], ['5:00 PM'], ['6:00 PM', 'full'], ['7:00 PM']];
const DAYS = [['Mon', 21, 'Full', 'off'], ['Tue', 22, 'Tomorrow', 'on'], ['Wed', 23, '5 free', ''], ['Thu', 24, '6 free', '']];
const pick = (own) => `<h3 class="t-h3 sh2">Pick a day</h3>
    <div class="days">${DAYS.map(([d, n, s, c]) => `<div class="day ${own ? c.replace('off', '') : c}" data-day="${d}, ${n} Dec"><span>${d}</span><b>${n}</b>${own ? '' : `<em>${s}</em>`}</div>`).join('')}</div>
    <h3 class="t-h3 sh2">Pick a time</h3>
    <div class="slots">${SLOTS.map(([s, c = '']) => `<div class="slot ${own ? c.replace('full', '') : c}" data-slot="${s}">${s}</div>`).join('')}</div>`;
const mini = (j) => `<div class="mini"><img src="img/${j.img}-thumb.jpg" alt=""><div><b>${j.title}</b><span>${j.pay} · ${j.area}</span></div></div>`;

export function book(id) {
  const j = get(id);
  return `{{status}}
  ${bar(j.day ? 'Book this work' : 'Book interview')}
  <div class="scroll pad">
    ${mini(j)}
    ${j.day ? `<div class="facts"><div class="fact t l"><span class="fl">When</span><b>${j.join}</b><span class="fs">${j.join2}</span></div><div class="fact t"><span class="fl">Hours</span><b>${j.hrs}</b><span class="fs">${j.time}</span></div><div class="fact l"><span class="fl">You get</span><b>${j.pay}</b><span class="fs">${j.per}</span></div><div class="fact"><span class="fl">Money paid</span><b>Same day</b><span class="fs">After work</span></div></div>` : pick()}
    <div class="promise"><span class="cb">{{i:check:16:white}}</span><p>I will reach on time. If my plans change, I’ll cancel at least 2 hours before.</p></div>
    <div class="promise next"><span class="cb">{{i:check:16:white}}</span><p>I have what they ask for<b>${[...docs(j), j.dress].filter(Boolean).join(' · ')}</b></p></div>
  </div>
  <div class="dock"><div class="sum"><div><b data-when>${j.at || WHEN}</b><span>${j.area}</span></div><b class="sum-p">Free</b></div><div class="btn p full" data-go="k-${id}">${j.day ? 'Book this work' : 'Book interview'}</div><p class="cap">Miss 2 without cancelling and you can’t book for 7 days.</p>{{gesture}}</div>`;
}

export function booked(id) {
  const j = get(id);
  return `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="h-main">{{i:x:20:ink}}</div></div><span class="t-label c3">QV-2481</span></div>
  <div class="scroll pad">
    <div class="done"><span class="ok">{{i:check:26:accent}}</span><div><h1 class="t-title">${j.day ? 'Work booked' : 'Interview booked'}</h1><p class="when" data-when>${j.at || WHEN}</p></div></div>
    <p class="t-small c2 remind">We’ll remind you 2 hours before.</p>
    <div class="owner">
      <div class="o-h"><b>${j.shop}</b><span>Owner · ${j.owner}</span></div>
      <div class="o-r"><div><span class="kk">Phone</span><b>12345 67890</b></div><div class="btn p sm">{{i:phone:18:white}} Call</div></div>
      <div class="o-r"><div><span class="kk">Second number</span><b>12345 67891</b></div><div class="btn s sm">{{i:phone:18:ink}} Call</div></div>
      <div class="o-addr"><div class="map">{{map:304:92}}</div><span class="kk">Address</span><b>${j.street}</b></div>
      <div class="btn s full">{{i:navigation:18:ink}} Get directions</div>
    </div>
    <div class="bring">{{i:id-card:20:ink2}}<span>Bring</span><b>${docs(j).join(' · ')}</b></div>${j.dress ? `<div class="bring">{{i:shirt:20:ink2}}<span>Wear</span><b>${j.dress}</b></div>` : ''}
  </div>
  <div class="dock plain"><div class="center-link">Can’t go? <b data-go="c-${id}">${j.day ? 'Cancel this work' : 'Change time or cancel'}</b></div>{{gesture}}</div>`;
}

// Change the time, or say no early so the owner can call someone else
export function change(id) {
  const j = get(id);
  const why = `<div class="picks" data-one><span class="pk on">Got another job</span><span class="pk">Too far</span><span class="pk">Not well</span><span class="pk">Other reason</span></div>`;
  const cancel = `<div class="btn s full mt16 danger" data-go="visits" data-say="Sample booking cancelled.">Cancel booking</div>`;
  return `{{status}}
  ${bar(j.day ? 'Cancel this work' : 'Change time or cancel')}
  <div class="${j.day ? 'scroll' : 'body'} pad">
    ${mini(j)}
    ${j.day ? '' : pick()}
    <h3 class="t-h3 ${j.day ? 'sh2' : 'sh'}">Can’t go at all?</h3>
    ${why}
    ${cancel}
    <p class="help">The owner is told straight away. This is not counted against you.</p>
  </div>
  ${j.day ? `<div class="dock"><div class="btn p full" data-go="back">Keep my booking</div>{{gesture}}</div>` : `<div class="dock"><div class="sum"><div><b data-when>${WHEN}</b><span>${j.area}</span></div></div><div class="btn p full" data-go="k-${id}" data-say="New time saved.">Save new time</div>{{gesture}}</div>`}`;
}

// Everything a job seeker has to turn up for, answer or finish
export const visits = () => `{{status}}
  ${bar('My bookings')}
  <div class="body">
    <div class="line pad"><b>Next</b></div>
    <article class="jcard">
      ${band(ORANGE, 'clock', 'Tomorrow · 1:00 PM', 'Interview')}
      <div class="jmain" data-go="k-sales"><div class="jtx"><h3>Shop salesperson</h3><p class="jsub">Shree Sagar Saree Shop</p><p class="jpay"><b>₹14,000–16,000</b><span>per month</span></p></div><img src="img/saree-tall.jpg" alt=""></div>
      ${foot(['id-card', 'Aadhaar card'], ['map-pin', 'Subhash Road · 2.4 km'])}
      <div class="acts"><div class="btn p sm grow">{{i:phone:18:white}} Call</div><div class="btn s sm grow">{{i:navigation:18:ink}} Get directions</div></div>
      <div class="under" data-go="c-sales">Change time or cancel</div>
    </article>
    <div class="line pad"><b>Invites</b><span>Owners who want to meet you</span></div>
    <article class="jcard">
      ${band('grn', 'message', 'New invite', 'Wed, 23 Dec · 11:00 AM')}
      <div class="jmain" data-go="d-rider"><div class="jtx"><h3>Delivery rider</h3><p class="jsub">Grocery store · 1h ago</p><p class="jpay"><b>₹15,000–18,000</b><span>per month</span></p></div><img src="img/rider-tall.jpg" alt=""></div>
      ${foot(['clock', '10 AM – 7 PM'], ['map-pin', 'Shivaji Nagar · 1.6 km'])}
      <div class="acts"><div class="btn p sm grow" data-go="k-rider" data-set="Wed, 23 Dec · 11:00 AM">Yes, I’ll come</div><div class="btn s sm grow">No, thanks</div></div>
    </article>
    <div class="line pad"><b>Done</b></div>
    <article class="jcard">
      <div class="small"><img src="img/office-thumb.jpg" alt=""><div><b>Accountant, Tally</b><span>Sat, 19 Dec</span></div></div>
      <p class="ask">Did you get the job?</p>
      ${yesno('Yes', 'No')}
    </article>
  </div>
  <div class="dock slim"><div class="btn s full" data-go="h-main">See more jobs</div>{{gesture}}</div>`;

export const live = () => `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="h-main">{{i:x:20:ink}}</div></div></div>
  <div class="scroll">
    <div class="pad"><div class="done"><span class="ok">{{i:check:26:accent}}</span><div><h1 class="t-title">Your post is live</h1><p class="when">Owners in Beed can see it</p></div></div>
    <p class="t-body c2 remind">When an owner invites you, we’ll message you. You say yes or no.</p></div>
    <div class="line pad"><b>What owners see</b></div>
    ${worker('rahul', 0)}
    <div class="wide"><div class="stepper"><div class="tx"><b>Show my post</b><span>Turn off when you find work</span></div><span class="sw on"><i></i></span></div></div>
  </div>
  <div class="dock"><div class="btn p full" data-go="h-main">See jobs</div>{{gesture}}</div>`;

export function invite(id) {
  const p = who(id);
  return `{{status}}
  ${bar(ask(p))}
  <div class="body pad">
    <div class="mini"><span class="face sm">${p.ini}</span><div><b>${p.name}</b><span>${p.does}</span></div></div>
    <h3 class="t-h3 sh2">For which job?</h3>
    <div class="radios">
      ${(isDay(p) ? ['cleaning', 'shifting'] : ['sales', 'accountant']).map((x, i) => `<div class="rd${i ? '' : ' on'}"><div class="tx"><b>${get(x).title}</b><span>${get(x).pay} · ${get(x).per}</span></div><i class="rc${i ? '' : ' on'}"></i></div>`).join('\n      ')}
    </div>
    ${pick(1)}
  </div>
  <div class="dock"><div class="sum"><div><b data-when>${WHEN}</b><span>${isDay(p) ? 'At the hotel' : 'At the shop'}</span></div><b class="sum-p">Free</b></div><div class="btn p full" data-go="s-${id}">Send invite</div>{{gesture}}</div>`;
}

export function sent(id) {
  const p = who(id);
  return `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="w-main">{{i:x:20:ink}}</div></div></div>
  <div class="scroll">
    <div class="pad"><div class="done"><span class="ok">{{i:check:26:accent}}</span><div><h1 class="t-title">Invite sent</h1><p class="when" data-when>${WHEN}</p></div></div>
    <p class="t-body c2 remind">We’ll tell you when they answer. If they say yes, you get their phone number.</p></div>
    ${worker(id, 0)}
  </div>
  <div class="dock"><div class="btn p full" data-go="w-main">See more people</div>{{gesture}}</div>`;
}

export const posted = () => `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="mine">{{i:x:20:ink}}</div></div></div>
  <div class="scroll">
    <div class="pad"><div class="done"><span class="ok">{{i:check:26:accent}}</span><div><h1 class="t-title">Your job is live</h1><p class="when">People in Beed can book now</p></div></div>
    <p class="t-body c2 remind">We’ll message you each time someone books an interview.</p></div>
    <div class="line pad"><b>What people see</b></div>
    ${card('sales', 0)}
  </div>
  <div class="dock"><div class="btn p full" data-go="mine">See my jobs</div><div class="btn s full mt8">{{i:share:18:ink}} Send on WhatsApp</div>{{gesture}}</div>`;

// My jobs: same card, but the big number is how many people booked
const myJob = (id, n, views, when, go, days) => {
  const j = get(id);
  return `<article class="jcard">
      ${band(j.tone, mark(j), says(j), j.sub.split(' · ')[1], timer(j))}
      <div class="jmain" data-go="${go}"><div class="jtx"><h3>${j.title}</h3><p class="jsub">Posted ${days} days ago</p><p class="jpay"><b>${n}</b><span>people booked an interview</span></p></div><img src="img/${j.img}-tall.jpg" alt=""></div>
      ${foot(['clock', when], ['eye', `${views} views`])}
      <div class="acts"><div class="btn p sm grow" data-go="${go}">See who is coming</div>${days > 2 ? '<div class="btn s sm" data-go="still">Still open?</div>' : ''}</div>
    </article>`;
};
export const mine = () => `{{status:ink:1220}}
  <div class="appbar"><h1 class="t-title">My jobs</h1><div class="r"><div class="av">SJ</div></div></div>
  <div class="body mt8">
    ${myJob('sales', 6, 342, 'Next · Today, 1:00 PM', 'people', 2)}
    ${myJob('accountant', 3, 118, 'Next · Wed, 23 Dec', 'people', 3)}
    <div class="line pad"><b>Hidden</b></div>
    <article class="jcard"><div class="small"><img src="img/saree-thumb.jpg" alt=""><div><b>Shop helper</b><span>You didn’t answer</span></div><div class="btn s sm end" data-say="Sample job is live again.">Show again</div></div></article>
    <div class="line pad"><b>Closed</b></div>
    <article class="jcard"><div class="small"><img src="img/tailor-thumb.jpg" alt=""><div><b>Tailor for blouses</b><span>1 person hired</span></div></div></article>
  </div>
  ${tabbar('m')}`;

// Opens over My jobs three days after posting, then every three days. No answer in 24 hours hides the job
export const still = () => {
  const j = get('accountant');
  return `${mine()}
  <div class="shade"></div>
  <div class="over"><h1 class="t-title">Is this job still open?</h1>
    <div class="mini mt16"><img src="img/${j.img}-thumb.jpg" alt=""><div><b>${j.title}</b><span>Posted 3 days ago · 3 booked</span></div></div>
    <div class="btn p full mt16" data-go="mine" data-say="Thank you. We’ll ask again in 3 days.">Yes, still open</div>
    <div class="btn s full mt8" data-go="close">No, close this job</div>
    <p class="cap">If you don’t answer in 24 hours, we hide the job. You can show it again anytime.</p>{{gesture}}</div>`;
};

// Where distance is measured from: the saved QuickVerse address, or the phone's location if there is none
export const near = () => `{{status}}
  ${bar('Where are you?')}
  <div class="scroll pad">
    <h1 class="t-title mt8">Show distance from</h1>
    <p class="t-body c2 mt6">Nearest jobs show first.</p>
    <div class="radios mt16">
      <div class="rd on" data-place="${HOME}">{{i:home:20:ink}}<div class="tx"><b>Home</b><span>${HOME} · Saved in QuickVerse</span></div><i class="rc on"></i></div>
      <div class="rd" data-place="Near me">{{i:navigation:20:ink}}<div class="tx"><b>Where I am now</b><span>Uses your phone’s location</span></div><i class="rc"></i></div>
    </div>
    <div class="field"><div class="lbl">Or choose an area</div><div class="picks" data-one>${['Shivaji Nagar', 'Subhash Road', 'Nagar Road', 'Jalna Road', 'Peth Beed', 'Mondha'].map((a) => `<span class="pk" data-place="${a}">${a}</span>`).join('')}</div></div>
    <p class="help">No saved address? We use your phone’s location.</p>
  </div>
  <div class="dock"><div class="btn p full" data-go="h-main">Show jobs</div>{{gesture}}</div>`;

export const close = () => {
  const one = ([ini, name, does, on]) => `<div class="rd${on ? ' on' : ''}"><span class="ava sm">${ini}</span><div class="tx"><b>${name}</b><span>${does}</span></div><span class="cb">{{i:check:16:white}}</span></div>`;
  return `{{status:ink:1730}}
  ${bar('Close this job')}
  <div class="scroll pad">
    <h1 class="t-title mt8">Who did you hire?</h1>
    <p class="t-body c2 mt6">Pick everyone who starts work with you.</p>
    <div class="radios many mt16">
      ${[['AP', 'Akash Pawar', 'Cloth shop · 3 years', 1], ['RS', 'Rahul Shinde', 'Cloth shop · 2 years', 1], ['SK', 'Sneha Kale', 'New · Shivaji Nagar', 0]].map(one).join('')}
      <div class="rd"><div class="tx"><b>Someone else</b><span>Not from this app</span></div><span class="cb">{{i:check:16:white}}</span></div>
      <div class="rd"><div class="tx"><b>No one yet</b><span>Close it anyway</span></div><span class="cb">{{i:check:16:white}}</span></div>
    </div>
    <p class="help mt16">People still waiting for an interview get a message that the job is filled.</p>
  </div>
  <div class="dock"><div class="btn p full" data-go="mine" data-say="Sample job closed.">Close job</div>{{gesture}}</div>`;
};

// The same page reports a job or a person
export function report(id) {
  const job = id in JOBS;
  const money = ['Asked me for money', 'No one should pay to get a job'], rude = ['Bad behaviour', 'Rude, unsafe or harassing'], other = ['Something else', 'None of these'];
  const why = job
    ? [money, ['The job isn’t real', 'Wrong address, or no such work'], ['Pay or work is different', 'Not what the page said'], rude, other]
    : [['Not who they say they are', 'Wrong name or wrong details'], ['Asked me for money', 'Before starting work'], rude, other];
  return `{{status}}
  ${bar(job ? 'Report this job' : 'Report this person')}
  <div class="scroll pad">
    <h1 class="t-title mt8">What’s wrong?</h1>
    <p class="t-body c2 mt6">They won’t know it was you. ${job ? 'We’ll also hide this job from you.' : 'We’ll also hide this person from you.'}</p>
    <div class="radios mt16">${why.map(([a, b], i) => `<div class="rd${i ? '' : ' on'}"><div class="tx"><b>${a}</b><span>${b}</span></div><i class="rc${i ? '' : ' on'}"></i></div>`).join('')}</div>
    <p class="help mt16">We check every report and remove what isn’t real.</p>
  </div>
  <div class="dock"><div class="btn p full" data-go="${job ? 'h' : 'w'}-main" data-say="Sample report sent.">Send report</div>{{gesture}}</div>`;
}

export function step3(id) {
  const j = get(id);
  const yn = (y) => `<div class="yn"><span${y ? ' class="on"' : ''}>Yes</span><span${y ? '' : ' class="on"'}>No</span></div>`;
  return `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="back">{{i:arrow-left:20:ink}}</div><span class="ttl">${j.title}</span></div><span class="t-label c2">Step 3 of 4</span></div>
  <div class="prog pad"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div>
  <div class="body pad">
    <h1 class="t-title">What will they do?</h1>
    <p class="t-body c2 mt6">People see your answers before they book.</p>
    <div class="duties">${j.tasks.map(([k, y]) => `<div class="du"><span>${k}</span>${yn(y)}</div>`).join('')}<div class="addtask">{{i:plus:18:ink}} Add another task</div></div>
    <div class="field"><div class="lbl">What must they have?</div><div class="picks">${j.must.map(([k, y]) => `<span class="pk${y ? ' on' : ''}">${k}</span>`).join('')}</div></div>
    <div class="field"><div class="lbl">Documents</div>
      <div class="fixed">{{i:id-card:20:ink}}<div class="tx"><b>${ID}</b><span>Every person must show it</span></div><span class="lk">{{i:lock:16:ink2}} Compulsory</span></div>
      <p class="help more">Need more? Choose from these.</p>
      <div class="picks">${DOCS.map((k) => `<span class="pk${(j.docs || []).includes(k) ? ' on' : ''}">${k}</span>`).join('')}</div>
      <p class="help">They bring these when they come. No one uploads them here.</p></div>
    <div class="field"><div class="lbl">Dress code</div><div class="seg" data-dress><span${j.dress ? '' : ' class="on"'}>Not needed</span><span${j.dress ? ' class="on"' : ''}>Compulsory</span></div>
      <div class="wear"${j.dress ? '' : ' hidden'}><div class="input">{{i:shirt:20:ink2}}<span class="grow">${j.dress || 'White shirt, black trousers'}</span></div><p class="help">They must already have this. Only people who have it can book.</p></div></div>
    <div class="field"><div class="lbl">What should they know before coming?</div><div class="input area">${j.note}</div><p class="help">Tell them the hard part too. The wrong people won’t book.</p></div>
    <div class="field"><div class="lbl">Who can apply</div><div class="seg"><span class="on">Anyone</span><span>Men only</span><span>Women only</span></div></div>
    <div class="field"><div class="lbl">Age</div><div class="frow"><div class="input grow">18</div><span class="to">to</span><div class="input grow">40</div></div></div>
  </div>
  <div class="dock"><div class="btn p full" data-go="p4">Next</div>{{gesture}}</div>`;
}

export const kinds = () => ['A steady job. Easy to start, little or no training.', 'A few hours, one day or one event. Paid the same day.', 'They need training or experience.'].map((text, i) => `<div class="rd${i ? '' : ' on'}" data-kind="${TABS[i].id}"><div class="tx"><b>${TABS[i].name}</b><span>${text}</span></div><i class="rc${i ? '' : ' on'}"></i></div>`).join('');
export const jobChips = () => Object.entries(JOBS).map(([id, j], i) => `<span class="pk${i ? '' : ' on'}" data-job="${id}" data-kind="${TABS.find((t) => t.jobs.includes(id)).id}" data-io="${j.io}">${j.title}</span>`).join('');

// Screens that only the tappable version needs: every job, person and tab that the board does not already show
export function rest(html) {
  const job = { d: [detail, 1], b: [book, 0], k: [booked, 0], c: [change, 1], q: [step3, 1], r: [report, 0] };
  const man = { u: [person, 1], i: [invite, 1], s: [sent, 0], r: [report, 0] };
  let out = '';
  const add = (id, fn, tall, arg) => { if (!html.includes(`id="${id}"`)) out += `<section class="screen${tall ? ' tall' : ''}" id="${id}">${fn(arg)}</section>\n`; };
  for (const id of Object.keys(JOBS)) for (const [k, [fn, tall]] of Object.entries(job)) add(`${k}-${id}`, fn, tall, id);
  for (const id of Object.keys(PEOPLE)) for (const [k, [fn, tall]] of Object.entries(man)) add(`${k}-${id}`, fn, tall, id);
  for (const t of TABS) { add(`h-${t.id}`, home, 0, t.id); add(`w-${t.id}`, workers, 0, t.id); }
  return out;
}
