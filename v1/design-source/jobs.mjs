// The four tabs, the sample jobs and people, and the templates that draw them.
// To add a job: add it to JOBS, list it in a tab below, and add its Marathi and Hindi text to lang.mjs.
// All jobs, names, pay and counts here are samples.

const RED = 'red', ORANGE = 'org', PLAIN = '';
const PAID = ['rupee', 'Salary paid', '1st–5th of the month'];
const EVENING = ['rupee', 'Money paid', 'Same day, after work'];

export const TABS = [
  { id: 'main', name: 'Main jobs', tone: 'g', info: 'Urgent openings', jobs: ['sales', 'rider'], people: ['rahul', 'kiran'] },
  { id: 'day', name: 'One day', tone: 'r', info: 'Paid the same evening', jobs: ['cleaning', 'shifting'], people: ['ganesh', 'lata'] },
  { id: 'office', name: 'Office', tone: 'b', info: 'Office and computer jobs', jobs: ['accountant', 'teacher'], people: ['pooja', 'amit'] },
  { id: 'skill', name: 'Skilled', tone: 'k', info: 'For experienced people', jobs: ['electrician', 'nurse'], people: ['imran', 'sunita'] },
];

export const JOBS = {
  sales: {
    img: 'saree', title: 'Shop salesperson', sub: 'Saree shop · 2 people needed', ago: '2h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹14,000–16,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Subhash Road', km: '2.4 km',
    booked: 6, time: '11 AM – 8 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Bonus', 'On every sale'], ['utensils', 'Food', 'Tea and snacks'], ['calendar', 'Weekly off', 'Monday'], PAID],
    tasks: [['Show sarees to customers', 1], ['Fold and arrange stock', 1], ['Help with billing', 1], ['Handle cash', 0], ['Clean the shop', 0], ['Home delivery', 0]],
    note: 'You stand for most of the day. The wedding season is very busy. We will train you.',
    needs: [['Experience', 'Not needed'], ['Languages', 'Marathi and Hindi'], ['Age', '18 to 40'], ['Men or women', 'Both']],
    must: [['Speaks Marathi', 1], ['Speaks Hindi', 1], ['Shop experience', 0], ['Computer billing', 0]],
    where: 'At the shop', bring: 'Aadhaar card', place: 'Shop name', mask: 'Sh•••• Sa•••• •••', shop: 'Shree Sagar Saree Shop', owner: 'Santosh Jadhav', street: 'Subhash Road, next to the cloth market, Beed',
  },
  rider: {
    img: 'rider', title: 'Delivery rider', sub: 'Grocery store · 3 people needed', ago: '5h ago', tone: RED, badge: 'Urgent · join today',
    pay: '₹15,000–18,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 9, time: '10 AM – 7 PM', join: 'Today', join2: 'Mon, 21 Dec',
    extras: [['plus', 'Petrol', 'Paid separately'], ['plus', 'Extra orders', '₹20 each after 25'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Deliver orders in Beed city', 1], ['Collect cash or UPI', 1], ['Carry bags up to 15 kg', 1], ['Pack orders', 0], ['Go outside the city', 0], ['Work after 8 PM', 0]],
    note: 'You ride in the heat and the rain. Expect about 25 orders a day.',
    needs: [['Vehicle', 'Your own bike'], ['Licence', 'Two-wheeler'], ['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Own bike', 1], ['Driving licence', 1], ['Smartphone', 1], ['Delivery experience', 0]],
    where: 'At the store', bring: 'Licence and Aadhaar', place: 'Shop name', mask: 'Da••• Ma••', shop: 'Daily Mart', owner: 'Nilesh Kale', street: 'Shivaji Nagar, main road, Beed',
  },
  cleaning: {
    day: 1, img: 'hotelclean', title: 'Hotel cleaning', sub: 'Dining hall · 2 people needed', ago: '1h ago', tone: RED, badge: 'Urgent · today',
    pay: '₹900', per: 'for the day', hrs: '6 hrs', hrs2: '12 PM – 6 PM', area: 'Nagar Road', km: '1.8 km',
    booked: 1, time: '12 PM – 6 PM', join: 'Today', join2: 'Mon, 21 Dec', at: 'Mon, 21 Dec · 12:00 PM',
    extras: [EVENING, ['utensils', 'Food', 'Lunch, free'], ['plus', 'Cleaning things', 'Given by us']],
    tasks: [['Mop the floor', 1], ['Clean tables and chairs', 1], ['Clean the windows', 1], ['Clean the toilets', 0]],
    note: 'It is wet work. Bring spare clothes.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Aadhaar card', 1], ['Cleaning experience', 0]],
    where: 'At the hotel', bring: 'Aadhaar card', place: 'Hotel name', mask: 'Ho••• Sa•••', shop: 'Hotel Sagar', owner: 'Vikas Munde', street: 'Nagar Road, near the bus stop, Beed',
  },
  shifting: {
    day: 1, img: 'shift', title: 'House shifting', sub: 'Family home · 3 people needed', ago: '3h ago', tone: ORANGE, badge: 'Tomorrow',
    pay: '₹800', per: 'for the day', hrs: '5 hrs', hrs2: '8 AM – 1 PM', area: 'Peth Beed', km: '2.0 km',
    booked: 1, time: '8 AM – 1 PM', join: 'Tomorrow', join2: 'Tue, 22 Dec', at: 'Tue, 22 Dec · 8:00 AM',
    extras: [EVENING, ['utensils', 'Food', 'Tea and snacks'], ['plus', 'Tempo', 'Given by us']],
    tasks: [['Carry boxes', 1], ['Lift heavy furniture', 1], ['Load the tempo', 1], ['Pack the kitchen', 0]],
    note: 'The house is on the second floor and there is no lift.',
    needs: [['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['Aadhaar card', 1], ['Can lift 30 kg', 1]],
    where: 'At the house', bring: 'Aadhaar card', place: 'Name', mask: 'Pr••••• De•••••••', shop: 'Prakash Deshmukh', owner: 'Prakash Deshmukh', street: 'Peth Beed, behind the school, Beed',
  },
  accountant: {
    img: 'office', title: 'Accountant, Tally', sub: 'Wholesale office · 1 person needed', ago: '1d ago', tone: PLAIN, badge: 'This week',
    pay: '₹16,000–20,000', per: 'per month', hrs: '8 hrs', hrs2: 'per day', area: 'Mondha market', km: '2.6 km',
    booked: 3, time: '10 AM – 6 PM', join: 'This week', join2: 'Sun, 27 Dec',
    extras: [['plus', 'Festival bonus', 'Diwali'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Daily bills in Tally', 1], ['Prepare GST data', 1], ['Bank work', 1], ['Field sales', 0]],
    note: 'At the end of the month you stay 1 or 2 hours longer.',
    needs: [['Must know', 'Tally'], ['Experience', '1 year or more'], ['Men or women', 'Both']],
    must: [['Knows Tally', 1], ['Marathi typing', 0], ['GST experience', 1]],
    where: 'At the office', bring: 'Certificate and Aadhaar', place: 'Office name', mask: 'De••••• Tr•••••', shop: 'Deshmukh Trading', owner: 'Ashok Deshmukh', street: 'Mondha market, gate 2, Beed',
  },
  teacher: {
    img: 'teacher', title: 'Maths teacher', sub: 'Coaching class · 1 person needed', ago: '6h ago', tone: ORANGE, badge: 'Join by tomorrow',
    pay: '₹12,000–15,000', per: 'per month', hrs: '4 hrs', hrs2: 'per day', area: 'Shivaji Nagar', km: '1.6 km',
    booked: 2, time: '4 PM – 8 PM', join: 'By tomorrow', join2: 'Tue, 22 Dec',
    extras: [['plus', 'Extra classes', 'Paid separately'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['Teach class 8 to 10', 1], ['Take weekly tests', 1], ['Speak to parents', 1], ['Office work', 0]],
    note: 'There are about 30 students in a class. Exam months are busier.',
    needs: [['Education', 'BSc or BEd'], ['Experience', 'Not needed'], ['Men or women', 'Both']],
    must: [['BSc or BEd', 1], ['Speaks Marathi', 1], ['Teaching experience', 0]],
    where: 'At the class', bring: 'Certificate and Aadhaar', place: 'Class name', mask: 'Vi••• Cl••••', shop: 'Vidya Classes', owner: 'Meera Joshi', street: 'Shivaji Nagar, first floor, Beed',
  },
  electrician: {
    img: 'electric', title: 'Electrician', sub: 'Repair service · 2 people needed', ago: '1h ago', tone: RED, badge: 'Urgent · join today',
    pay: '₹16,000–20,000', per: 'per month', hrs: '9 hrs', hrs2: 'per day', area: 'Nagar Road', km: '1.8 km',
    booked: 3, time: '9 AM – 6 PM', join: 'Today', join2: 'Mon, 21 Dec',
    extras: [['plus', 'Tools', 'Given by us'], ['plus', 'Petrol', 'Paid separately'], ['calendar', 'Weekly off', 'Sunday'], PAID],
    tasks: [['House wiring', 1], ['Fan, light and motor repair', 1], ['Visit customers’ homes', 1], ['Work on ladders', 1], ['Work on power lines', 0], ['AC repair', 0]],
    note: 'You go to 4 or 5 homes a day. Wear the safety gear we give you.',
    needs: [['Certificate', 'ITI, or 2 years’ work'], ['Licence', 'Two-wheeler'], ['Experience', '1 year or more'], ['Men or women', 'Both']],
    must: [['ITI certificate', 1], ['Driving licence', 1], ['Own tools', 0], ['Work on ladders', 1]],
    where: 'At the office', bring: 'Certificate and Aadhaar', place: 'Office name', mask: 'Om El••••••••', shop: 'Om Electricals', owner: 'Omprakash Shinde', street: 'Nagar Road, near the bus stop, Beed',
  },
  nurse: {
    img: 'nurse', title: 'Nurse, ANM or GNM', sub: 'Private hospital · 2 people needed', ago: '4h ago', tone: PLAIN, badge: 'This week',
    pay: '₹18,000–22,000', per: 'per month', hrs: '8 hrs', hrs2: 'per day', area: 'Jalna Road', km: '3.4 km',
    booked: 4, time: 'Shifts change weekly', join: 'This week', join2: 'Sun, 27 Dec',
    extras: [['plus', 'Night shift', '₹200 extra a night'], ['bed', 'Stay', 'Staff room, free'], ['calendar', 'Weekly off', 'Changes by shift'], PAID],
    tasks: [['Give injections and medicine', 1], ['Set up IV drips', 1], ['Write patient records', 1], ['Work night shifts', 1], ['Assist in operations', 0], ['Clean the wards', 0]],
    note: 'There are 6 night shifts a month. A senior nurse is with you for the first two weeks.',
    needs: [['Certificate', 'ANM or GNM'], ['Registration', 'Nursing council'], ['Experience', '6 months or more'], ['Men or women', 'Both']],
    must: [['ANM or GNM', 1], ['Nursing council', 1], ['Work night shifts', 1], ['ICU experience', 0]],
    where: 'At the hospital', bring: 'Certificate and Aadhaar', place: 'Hospital name', mask: 'Sa•••••• Ho••••••', shop: 'Sanjeevani Hospital', owner: 'Dr. Anita Rao', street: 'Jalna Road, near the petrol pump, Beed',
  },
};

const PEOPLE = {
  rahul: ['RS', 'Rahul Shinde', 'Shop staff · Delivery', 'Own bike', '₹14,000/mo', 'Peth Beed', '2 years', 'Worked 2 years in a cloth shop in Pune. I speak Marathi and Hindi.'],
  kiran: ['KG', 'Kiran Gaikwad', 'Driver', 'Driving licence', '₹16,000/mo', 'Nagar Road', '3 years', 'I drive pickups and cars. I know all the roads in the district.'],
  ganesh: ['GP', 'Ganesh Pawar', 'Shifting · Loading', 'Can lift 30 kg', '₹700/day', 'Mondha', '4 years', 'Free every day this week. I can bring two more people.'],
  lata: ['LK', 'Lata Kamble', 'Cleaning · Cooking', 'Aadhaar card', '₹600/day', 'Peth Beed', '5 years', 'I clean homes and hotels. I can come from 9 to 5.'],
  pooja: ['PK', 'Pooja Kulkarni', 'Accountant, Tally', 'Knows Tally', '₹17,000/mo', 'Shivaji Nagar', '2 years', 'BCom. I do Tally, GST data and bank work.'],
  amit: ['AS', 'Amit Sonawane', 'Computer operator', 'Marathi typing', '₹13,500/mo', 'Jalna Road', 'New', 'Fast typing in Marathi and English. I know Excel.'],
  imran: ['IS', 'Imran Shaikh', 'Electrician · Motor repair', 'ITI certificate', '₹18,000/mo', 'Bashir Ganj', '5 years', 'House wiring, fans and water motors. I have my own tools.'],
  sunita: ['SM', 'Sunita More', 'Nurse, ANM or GNM', 'ANM or GNM', '₹20,000/mo', 'Jalna Road', '4 years', 'Worked in a hospital in Latur. Day shift is better for me.'],
};

const get = (id) => { const j = JOBS[id]; if (!j) throw new Error('unknown job ' + id); return j; };
const rows = (list, one) => list.map((x, i) => one(x, i === list.length - 1 ? ' last' : '')).join('');
const mark = (j) => j.tone === PLAIN ? 'calendar' : j.tone === ORANGE ? 'clock' : j.day ? 'sun' : 'zap';
const badge = (j, cls) => `<span class="${cls} ${j.tone}">{{i:${mark(j)}:15:${j.tone === PLAIN ? 'ink' : 'white'}}} ${j.badge}</span>`;

export const brand = (cls = '') => `<div class="brand ${cls}"><b>Jobs</b><span>Powered by QuickVerse</span></div>`;
const tabs = (on, side) => `<div class="tabs4">${TABS.map((t) => `<span class="t4 ${t.tone}${t.id === on ? ' on' : ''}" data-go="${side}-${t.id}">${t.name}</span>`).join('')}</div>`;

export function card(id) {
  const j = get(id);
  const [place, people] = j.sub.split(' · ');
  return `<article class="jcard" data-go="d-${id}">
      <div class="jband ${j.tone}"><b>{{i:${mark(j)}:17:${j.tone === PLAIN ? 'ink' : 'white'}}} ${j.badge}</b><span>${people}</span></div>
      <div class="jmain">
        <div class="jtx"><h3>${j.title}</h3><p class="jsub">${place} · ${j.ago}</p><p class="jpay"><b>${j.pay}</b><span>${j.per}</span></p></div>
        <img src="img/${j.img}-tall.jpg" alt="">
      </div>
      <div class="jfoot"><span>{{i:clock:17:ink2}} ${j.time}</span><span>{{i:map-pin:17:ink2}} ${j.area} · ${j.km}</span></div>
    </article>`;
}

// Job seeker home, one per tab
export function home(id) {
  const t = TABS.find((x) => x.id === id);
  return `{{status}}
  <div class="top"><div class="appbar">${brand()}<div class="r"><div class="ib" data-go="k-sales">{{i:calendar-check:20:ink}}<i class="dot"></i></div><div class="av" data-go="post">RS</div></div></div>${tabs(id, 'h')}</div>
  <div class="scroll">
    <div class="line pad"><b>${t.info}</b><span>Nearest first</span></div>
    ${t.jobs.map(card).join('\n    ')}
  </div>
  <div class="dock slim"><div class="btn p full" data-go="post">{{i:plus:20:white}} Create your post</div>{{gesture}}</div>`;
}

export const tabbar = (on) => `<nav class="tabbar"><div class="tabs">
      <div class="tab${on === 'w' ? ' on' : ''}" data-go="w-main">{{i:users:22:${on === 'w' ? 'ink' : 'ink3'}}}<span>Workers</span></div>
      <div class="tab" data-go="p1"><span class="tplus">{{i:plus:20:white}}</span><span>Post a job</span></div>
      <div class="tab${on === 'm' ? ' on' : ''}" data-go="mine">{{i:briefcase:22:${on === 'm' ? 'ink' : 'ink3'}}}<span>My jobs</span></div>
    </div>{{gesture}}</nav>`;

// Employer home, one per tab
export function workers(id) {
  const t = TABS.find((x) => x.id === id);
  const one = ([ini, name, does, has, wants, lives, exp, about]) => `<article class="wcard">
      <div class="w-h"><span class="ava">${ini}</span><div class="w-id"><b>${name}</b><span>${does}</span></div></div>
      <div class="w-tags"><span class="tg grn">Can join today</span><span class="tg">{{i:check:14:ink}} ${has}</span></div>
      <div class="w-data"><div><span>Wants</span><b>${wants}</b></div><div><span>Lives in</span><b>${lives}</b></div><div><span>Experience</span><b>${exp}</b></div></div>
      <p class="w-about">${about}</p>
      <div class="btn s sm full">Invite to interview</div>
    </article>`;
  return `{{status}}
  <div class="top"><div class="appbar">${brand()}<div class="r"><div class="ib">{{i:bell:20:ink}}</div><div class="av" data-go="mine">SJ</div></div></div>${tabs(id, 'w')}</div>
  <div class="scroll">
    <div class="line pad"><b>People looking for work</b><span>Nearest first</span></div>
    ${t.people.map((p) => one(PEOPLE[p])).join('\n    ')}
  </div>
  ${tabbar('w')}`;
}

export function detail(id) {
  const j = get(id);
  const list = (r) => `<div class="list">${rows(r, ([k, v], l) => `<div class="li${l}"><span class="k">${k}</span><span class="v">${v}</span></div>`)}</div>`;
  return `<div class="hero">
    <img src="img/${j.img}-hero.jpg" alt="">
    <div class="hero-top">{{status:white}}<div class="hero-nav"><span class="circ" data-go="back">{{i:arrow-left:20:ink}}</span><span class="circ">{{i:share:18:ink}}</span></div></div>
  </div>
  <div class="sheet">
    <div class="tagrow">${badge(j, 'tag')}</div>
    <h1 class="t-display mt16">${j.title}</h1>
    <p class="t-body c2 mt4">${j.sub}</p>
    <p class="t-label c3 mt8">Posted ${j.ago} · ${j.booked} booked</p>
    <div class="facts">
      <div class="fact t l"><span class="fl">{{i:rupee:15:ink3}} ${j.day ? 'Pay' : 'Salary'}</span><b>${j.pay}</b><span class="fs">${j.per}</span></div>
      <div class="fact t"><span class="fl">{{i:clock:15:ink3}} Hours</span><b>${j.hrs}</b><span class="fs">${j.time}</span></div>
      <div class="fact l"><span class="fl">{{i:map-pin:15:ink3}} Area</span><b>${j.area}</b><span class="fs">${j.km}</span></div>
      <div class="fact"><span class="fl">{{i:calendar:15:ink3}} ${j.day ? 'When' : 'Join'}</span><b>${j.join}</b><span class="fs">${j.join2}</span></div>
    </div>
    <h3 class="t-h3 sh">Pay and extras</h3>
    <div class="list">${rows(j.extras, ([ic, k, v], l) => `<div class="li${l}"><span class="k">{{i:${ic}:18:ink2}} ${k}</span><span class="v">${v}</span></div>`)}</div>
    <h3 class="t-h3 sh">Your work</h3>
    <div class="list">${rows(j.tasks, ([k, y], l) => `<div class="li${l}"><span class="k">${k}</span>${y ? '<span class="v">{{i:check:16:ink}} Yes</span>' : '<span class="v no">{{i:x:16:ink3}} No</span>'}</div>`)}</div>
    <div class="note"><span class="t-label c3">Know before you go</span><p class="t-body">${j.note}</p></div>
    <h3 class="t-h3 sh">What you need</h3>
    ${list(j.needs)}
    <h3 class="t-h3 sh">${j.day ? 'Where to go' : 'Interview'}</h3>
    ${list([['Where', j.where], ...(j.day ? [] : [['Takes', 'About 15 minutes']]), ['Bring', j.bring]])}
    <div class="locked">
      <div class="lk-h">{{i:lock:18:white}}<span>Unlocks after you book</span></div>
      <div class="lk-r"><span>${j.place}</span><span class="mask">${j.mask}</span></div>
      <div class="lk-r"><span>Owner’s phone</span><span class="mask">12••• •••••</span></div>
      <div class="lk-r"><span>Exact address</span><span class="mask">•••••••• ••••</span></div>
    </div>
    <p class="refund">{{i:rotate-ccw:18:ink2}}<span>Booking costs ₹29. If the owner cancels or doesn’t meet you, you get the ₹29 back.</span></p>
  </div>
  <div class="dock"><div class="dock-row"><div class="price"><b>₹29</b><span>to book</span></div><div class="btn p grow" data-go="b-${id}"><span>${j.day ? 'Book this work' : 'Book interview'}</span>{{i:arrow-right:20:white}}</div></div>{{gesture}}</div>`;
}

const WHEN = 'Tue, 22 Dec · 1:00 PM';
export function book(id) {
  const j = get(id);
  const slots = [['10:00 AM'], ['11:00 AM'], ['12:00 PM', 'full'], ['1:00 PM', 'on'], ['3:00 PM'], ['4:00 PM'], ['5:00 PM'], ['6:00 PM', 'full'], ['7:00 PM']];
  const days = [['Mon', 21, 'Full', 'off'], ['Tue', 22, 'Tomorrow', 'on'], ['Wed', 23, '5 free', ''], ['Thu', 24, '6 free', '']];
  return `{{status}}
  <div class="appbar"><div class="l"><div class="ib" data-go="back">{{i:arrow-left:20:ink}}</div><span class="ttl">${j.day ? 'Book this work' : 'Book interview'}</span></div></div>
  <div class="scroll pad">
    <div class="mini"><img src="img/${j.img}-thumb.jpg" alt=""><div><b>${j.title}</b><span>${j.pay} · ${j.area}</span></div></div>
    ${j.day ? `<div class="facts"><div class="fact t l"><span class="fl">When</span><b>${j.join}</b><span class="fs">${j.join2}</span></div><div class="fact t"><span class="fl">Hours</span><b>${j.hrs}</b><span class="fs">${j.time}</span></div><div class="fact l"><span class="fl">You get</span><b>${j.pay}</b><span class="fs">for the day</span></div><div class="fact"><span class="fl">Money paid</span><b>Same day</b><span class="fs">After work</span></div></div>`
    : `<h3 class="t-h3 sh2">Pick a day</h3>
    <div class="days">${days.map(([d, n, s, c]) => `<div class="day ${c}" data-day="${d}, ${n} Dec"><span>${d}</span><b>${n}</b><em>${s}</em></div>`).join('')}</div>
    <h3 class="t-h3 sh2">Pick a time</h3>
    <div class="slots">${slots.map(([s, c = '']) => `<div class="slot ${c}" data-slot="${s}">${s}</div>`).join('')}</div>`}
    <div class="promise"><span class="cb">{{i:check:16:white}}</span><p>I will reach on time. If my plans change, I’ll cancel at least 2 hours before.</p></div>
  </div>
  <div class="dock"><div class="sum"><div><b data-when>${j.at || WHEN}</b><span>${j.area}</span></div><b class="sum-p">₹29</b></div><div class="btn p full" data-go="k-${id}">Pay ₹29 and book</div><p class="cap">Pay with any UPI app · ₹29 back if the owner cancels</p>{{gesture}}</div>`;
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
    <div class="bring">{{i:id-card:20:ink2}}<span>Bring</span><b>${j.bring}</b></div>
  </div>
  <div class="dock plain"><div class="center-link">Can’t go? <b>Change time or cancel</b></div>{{gesture}}</div>`;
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
    <div class="field"><div class="lbl">What should they know before coming?</div><div class="input area">${j.note}</div><p class="help">Tell them the hard part too. The wrong people won’t book.</p></div>
    <div class="field"><div class="lbl">Who can apply</div><div class="seg"><span class="on">Anyone</span><span>Men only</span><span>Women only</span></div></div>
    <div class="field"><div class="lbl">Age</div><div class="frow"><div class="input grow">18</div><span class="to">to</span><div class="input grow">40</div></div></div>
  </div>
  <div class="dock"><div class="btn p full" data-go="p4">Next</div>{{gesture}}</div>`;
}

export const jobChips = () => Object.entries(JOBS).map(([id, j], i) => `<span class="pk${i ? '' : ' on'}" data-job="${id}">${j.title}</span>`).join('');

// Screens that only the tappable version needs: every job and tab that the board does not already show
export function rest(html) {
  const make = { d: [detail, 1], b: [book, 0], k: [booked, 0], q: [step3, 1] };
  let out = '';
  for (const id of Object.keys(JOBS)) for (const [k, [fn, tall]] of Object.entries(make)) if (!html.includes(`id="${k}-${id}"`)) out += `<section class="screen${tall ? ' tall' : ''}" id="${k}-${id}">${fn(id)}</section>\n`;
  for (const t of TABS) if (!html.includes(`id="w-${t.id}"`)) out += `<section class="screen" id="w-${t.id}">${workers(t.id)}</section>\n`;
  return out;
}
