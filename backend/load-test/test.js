/**
 * Load test: 500 people use Jobs at the same time. Started by .github/workflows/jobs-load-test.yml as a temporary
 * Cloud Run job, next to two copies of the server.
 *
 * It never calls the QuickVerse server: the login check goes to the pretend server below. It works in its own
 * database, jobs_loadtest, which it makes at the start and deletes at the end.
 */
const http = require('http');
const fs = require('fs');
const { Client } = require('pg');
const lines = [];
const say = (...a) => {
  console.log(...a);
  lines.push(a.join(' '));
};
const SHARED = process.env.SHARED || '/shared';
const DATABASE = 'jobs_loadtest'; // never change this to a database with real data

// ---------- Pretend QuickVerse server: "who is this?" takes 150 ms ----------
let asked = 0;
http
  .createServer((q, r) => {
    asked++;
    setTimeout(() => {
      const m = /^dev-(91\d{10})$/.exec(q.headers.sessionkey || '');
      r.statusCode = m ? 200 : 401;
      r.setHeader('content-type', 'application/json');
      r.end(m ? JSON.stringify({ fullName: 'Test ' + m[1].slice(8), phone: m[1] }) : '{"code":"1042"}');
    }, 150);
  })
  .listen(8200);

// ---------- Works like Cloud Run in front: at most 40 requests in each copy, the rest wait in a line ----------
const C = +process.env.PER_COPY || 40;
const ports = (process.env.PORTS || '8101,8102').split(',').map(Number);
const busy = ports.map(() => 0),
  line = [];
const serverAgent = new http.Agent({ keepAlive: true, maxSockets: 200 });
let maxLine = 0;
const next = () => {
  while (line.length) {
    let i = busy.indexOf(Math.min(...busy));
    if (busy[i] >= C) return;
    send(line.shift(), i);
  }
};
const send = (j, i) => {
  busy[i]++;
  let done = false;
  const end = () => {
    if (!done) {
      done = true;
      busy[i]--;
      next();
    }
  };
  const p = http.request(
    { port: ports[i], path: j.q.url, method: j.q.method, headers: j.q.headers, agent: serverAgent },
    (a) => {
      j.r.writeHead(a.statusCode, a.headers);
      // Not pipe(): it stops reading when the phone gave up, and then this place in the copy is never free again
      a.on('data', (d) => j.r.destroyed || j.r.write(d));
      a.on('end', () => j.r.destroyed || j.r.end());
      a.on('end', end);
      a.on('close', end);
    },
  );
  p.on('error', (e) => {
    end();
    if (!j.r.headersSent) j.r.writeHead(502);
    j.r.end('{"code":"LB","message":"' + e.code + '"}');
  });
  p.end(j.b);
};
http
  .createServer((q, r) => {
    if (q.url === '/lb') {
      r.end(JSON.stringify({ maxLine, busy }));
      maxLine = 0;
      return;
    }
    const b = [];
    q.on('data', (d) => b.push(d));
    q.on('end', () => {
      line.push({ q, r, b: Buffer.concat(b) });
      maxLine = Math.max(maxLine, line.length);
      next();
    });
  })
  .listen(8100, () => 0);

// ---------- What the 500 people do ----------
const agent = new http.Agent({ keepAlive: true, maxSockets: 2000 });
const B = '/quickVerse/jobs/v1';
const N = +process.env.N || 500;
const stats = {};
let phase = '';
const call = (who, m, path, body, name, raw) =>
  new Promise((res) => {
    const t = performance.now();
    const data = raw ? raw.data : body ? JSON.stringify(body) : null;
    const q = http.request(
      {
        port: 8100,
        method: m,
        path: B + path,
        agent,
        headers: {
          SessionKey: 'dev-' + who,
          ...(data
            ? { 'content-type': raw ? raw.type : 'application/json', 'content-length': Buffer.byteLength(data) }
            : {}),
        },
      },
      (r) => {
        const c = [];
        r.on('data', (d) => c.push(d));
        r.on('end', () => {
          const ms = performance.now() - t;
          const text = Buffer.concat(c).toString();
          let j = {};
          try {
            j = JSON.parse(text);
          } catch {}
          const k = phase + ' | ' + (name || path);
          (stats[k] ??= { ms: [], codes: {} }).ms.push(ms);
          const code = r.statusCode + (j.code ? '/' + j.code : '');
          stats[k].codes[code] = (stats[k].codes[code] || 0) + 1;
          res({ s: r.statusCode, j, ms });
        });
      },
    );
    q.setTimeout(20000, () => q.destroy(new Error('T')));
    q.on('error', (e) => {
      const k = phase + ' | ' + (name || path);
      (stats[k] ??= { ms: [], codes: {} }).ms.push(performance.now() - t);
      stats[k].codes['PHONE GAVE UP 20s ' + (e.message == 'T' ? '' : e.code)] =
        (stats[k].codes['PHONE GAVE UP 20s ' + (e.message == 'T' ? '' : e.code)] || 0) + 1;
      res({ s: 0, j: {}, ms: 20000 });
    });
    if (data) q.write(data);
    q.end();
  });
const start = (w, mode) =>
  call(w, 'POST', '/me/start', { mode, language: 'en', adult: true, noticeAccepted: true }, 'first screen saved');
const phone = (g, i) => '91' + (9000000000 + g * 100000 + i);
const IST = 5.5 * 3600e3;
const day0 = Math.floor((Date.now() + IST) / 864e5);
const slotAt = (d, h) => new Date((day0 + d) * 864e5 + h * 3600e3 - IST).toISOString();
const job = (i, slots, extra = {}) => ({
  clientRef: Math.random() + '',
  kind: i % 4 == 3 ? 'SKILLED' : 'REGULAR',
  category: 'Shop staff',
  title: ['Shop salesperson', 'Waiter', 'Helper', 'Electrician'][i % 4],
  indoor: i % 2 == 0,
  urgency: 'THIS_WEEK',
  peopleNeeded: 2,
  payMin: 12000,
  payMax: 15000,
  payUnit: 'MONTH',
  payday: '5th of the month',
  shift: 'DAY',
  workFrom: '10:00:00',
  workTo: '19:00:00',
  weeklyOff: 'Mon',
  details: [{ type: 'DOCUMENT', text: 'Any one photo ID', must: true }],
  businessName: 'Shop ' + i,
  address: 'Lane ' + i,
  area: 'Subhash Road',
  lat: 18.98 + (i % 50) / 1000,
  lng: 75.75 + (i % 40) / 1000,
  slots,
  ...extra,
});
const normal = () => {
  const s = [];
  for (let d = 1; d <= 13; d++) for (let h = 11; h < 17; h++) s.push({ startsAt: slotAt(d, h), capacity: 2 });
  return s;
};
const all = (f) => Promise.all(Array.from({ length: N }, (_, i) => f(i)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let ids = [];
const P = {
  async post() {
    // 500 shop owners post a job at the same moment
    await all(async (i) => {
      const w = phone(1, i);
      await call(w, 'GET', '/me', null, 'open Jobs');
      await start(w, 'HIRING');
      const r = await call(w, 'POST', '/employer/jobs', job(i, normal()), 'post a job');
      if (r.j.id) ids.push({ id: r.j.id, slots: r.j.slots });
      await call(w, 'GET', '/employer/jobs?size=50', null, 'my jobs');
    });
  },
  async find() {
    // 500 people open the app and book at the same moment
    await all(async (i) => {
      const w = phone(2, i);
      await call(w, 'GET', '/me', null, 'open Jobs');
      await start(w, 'SEEKING');
      await Promise.all([
        call(w, 'GET', '/jobs/counts', null, 'counts'),
        call(w, 'GET', '/jobs?kind=REGULAR&page=0&lat=18.99&lng=75.76', null, 'list of jobs'),
      ]);
      const k = pick(ids);
      const p = await call(w, 'GET', '/jobs/' + k.id + '?lat=18.99&lng=75.76', null, 'job page');
      const s = pick((p.j.slots || []).filter((x) => x.bookable)) || {};
      await call(w, 'POST', '/jobs/' + k.id + '/bookings', { slotId: s.id }, 'book');
      await call(w, 'GET', '/bookings', null, 'my bookings');
    });
  },
  async one() {
    // 500 people press Book on the same last time (20 places)
    const o = phone(3, 9999);
    await start(o, 'HIRING');
    const r = await call(o, 'POST', '/employer/jobs', job(1, [{ startsAt: slotAt(1, 12), capacity: 20 }]), 'setup');
    await all((i) => start(phone(3, i), 'SEEKING'));
    phase = 'same time';
    const a = await all((i) =>
      call(phone(3, i), 'POST', '/jobs/' + r.j.id + '/bookings', { slotId: r.j.slots[0].id }, 'book the same time'),
    );
    say(
      '   got a place:',
      a.filter((x) => x.s == 201).length,
      'of 20 places; told "full":',
      a.filter((x) => x.j.code == '2202').length,
    );
  },
  async apply() {
    // 500 people apply for one job
    const o = phone(4, 9999);
    await start(o, 'HIRING');
    const slots = [];
    for (let d = 1; d <= 3; d++)
      for (let h = 10; h <= 17; h += 0.5) slots.push({ startsAt: slotAt(d, h), capacity: 20 });
    const r = await call(o, 'POST', '/employer/jobs', job(1, slots), 'setup');
    await all((i) => start(phone(4, i), 'SEEKING'));
    phase = '500 for one job';
    const a = await all(async (i) => {
      const w = phone(4, i);
      await call(w, 'GET', '/jobs/' + r.j.id, null, 'job page');
      return call(w, 'POST', '/jobs/' + r.j.id + '/bookings', { slotId: r.j.slots[i % 45].id }, 'book');
    });
    say('   booked:', a.filter((x) => x.s == 201).length, 'of', N);
    phase = '500 for one job, after';
    for (let i = 0; i < 5; i++) {
      const p = await call(o, 'GET', '/employer/jobs/' + r.j.id + '/bookings', null, 'owner opens the list');
      if (!i) say('   people in the list:', p.j.length);
    }
    await Promise.all(
      Array.from({ length: 100 }, (_, i) => call(phone(4, i), 'GET', '/jobs/' + r.j.id, null, 'job page')),
    );
  },
  async steady() {
    // 500 people using the app normally for a while
    const end = Date.now() + (+process.env.SECS || 45) * 1000;
    await all(async (i) => {
      const w = phone(2, i);
      await sleep(Math.random() * 5000);
      let n = 0;
      while (Date.now() < end) {
        const x = Math.random();
        if (x < 0.45)
          await Promise.all([
            call(w, 'GET', '/jobs/counts', null, 'counts'),
            call(
              w,
              'GET',
              '/jobs?kind=' + pick(['REGULAR', 'SKILLED']) + '&page=' + pick([0, 0, 1]) + '&lat=18.99&lng=75.76',
              null,
              'list of jobs',
            ),
          ]);
        else if (x < 0.8) await call(w, 'GET', '/jobs/' + pick(ids).id, null, 'job page');
        else if (x < 0.9) await call(w, 'GET', '/bookings', null, 'my bookings');
        else if (x < 0.95)
          await call(
            w,
            'GET',
            '/job-names?q=' + pick(['wai', 'elec', 'driv', 'nurse', 'xyzzq']),
            null,
            'search job name',
          );
        else {
          const b = await call(w, 'GET', '/bookings', null, 'my bookings');
          const g = Array.isArray(b.j) && b.j.find((z) => z.status == 'BOOKED');
          if (g) await call(w, 'POST', '/bookings/' + g.id + '/cancel', { reason: 'OTHER' }, 'cancel');
          else {
            const k = pick(ids);
            const p = await call(w, 'GET', '/jobs/' + k.id, null, 'job page');
            const s = pick((p.j.slots || []).filter((z) => z.bookable));
            if (s) await call(w, 'POST', '/jobs/' + k.id + '/bookings', { slotId: s.id }, 'book');
          }
        }
        n++;
        await sleep(3000 + Math.random() * 5000);
      }
    });
  },
};

// ---------- Database ----------
let google; // how to reach the database in Google Cloud. DB_HOST is only for a computer.
const address = async () => {
  if (process.env.DB_HOST) return { host: process.env.DB_HOST };
  if (!google) {
    const { Connector } = require('@google-cloud/cloud-sql-connector');
    google = await new Connector().getOptions({ instanceConnectionName: process.env.DB_INSTANCE, ipType: 'PUBLIC' });
  }
  return google;
};
const connect = async (database) => {
  for (let i = 1; ; i++) {
    try {
      const c = new Client({
        ...(await address()),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database,
      });
      await c.connect();
      return c;
    } catch (e) {
      if (i === 20) throw e; // the connection to the database can need a few seconds at the start
      await sleep(1500);
    }
  }
};
const db = async (database, f) => {
  const c = await connect(database);
  try {
    return await f(c);
  } finally {
    await c.end();
  }
};
const dropDatabase = () => db('postgres', (c) => c.query(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`));
const countDatabase = async () =>
  (await db('postgres', (c) => c.query('SELECT count(*) FROM pg_database WHERE datname = $1', [DATABASE]))).rows[0]
    .count;
const CHECKS = {
  'times with a wrong count (must be 0)':
    "SELECT count(*) FROM interview_slot s WHERE booked_count <> (SELECT count(*) FROM booking b WHERE b.slot_id = s.id AND b.status = 'BOOKED')",
  'times with too many people (must be 0)': 'SELECT count(*) FROM interview_slot WHERE booked_count > capacity',
  'people with more than 2 bookings (must be 0)':
    "SELECT count(*) FROM (SELECT 1 FROM booking WHERE status = 'BOOKED' GROUP BY worker_id HAVING count(*) > 2) x",
  'bookings in the database': "SELECT count(*) FROM booking WHERE status = 'BOOKED'",
  'jobs in the database': 'SELECT count(*) FROM job',
};

// GitHub may not read Google's logs, so it picks the result up from a file. The file is there for 90 seconds only.
const handOver = async () => {
  if (!process.env.RESULT_BUCKET) return;
  const token = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
  const file = `storage/v1/b/${process.env.RESULT_BUCKET}/o`;
  let headers;
  for (let i = 1; ; i++) {
    try {
      const { access_token } = await (await fetch(token, { headers: { 'Metadata-Flavor': 'Google' } })).json();
      headers = { Authorization: 'Bearer ' + access_token };
      const up = await fetch(
        `https://storage.googleapis.com/upload/${file}?uploadType=media&name=load-test-result.txt`,
        {
          method: 'POST',
          headers: { ...headers, 'content-type': 'text/plain' },
          body: lines.join('\n') + '\n',
        },
      );
      if (!up.ok) throw new Error('answer ' + up.status);
      break;
    } catch (e) {
      console.log('result file: ' + e.message);
      if (i === 10) process.exit(3); // 3 = the test ran, but the result could not be handed over
      await sleep(3000);
    }
  }
  await sleep(90000);
  await fetch(`https://storage.googleapis.com/${file}/load-test-result.txt`, { method: 'DELETE', headers });
};

const ready = async (port) => {
  for (let i = 0; i < 180; i++) {
    const ok = await new Promise((res) =>
      http
        .get({ port, path: B + '/config' }, (r) => {
          r.resume();
          res(r.statusCode === 200);
        })
        .on('error', () => res(false)),
    );
    if (ok) return;
    await sleep(1000);
  }
  throw new Error('the copy on ' + port + ' did not start');
};

(async () => {
  let failed = false;
  try {
    say('test database left from an earlier run: ' + (await countDatabase()));
    await dropDatabase();
    await db('postgres', (c) => c.query(`CREATE DATABASE ${DATABASE}`));
    fs.chmodSync(SHARED, 0o777); // the server is not root
    fs.writeFileSync(SHARED + '/ready', '');
    await Promise.all(ports.map(ready));
    say('both copies are running');
    for (const p of ['post', 'find', 'one', 'apply', 'steady']) {
      phase = p;
      const t = Date.now();
      await P[p]();
      say(`== ${p} took ${((Date.now() - t) / 1000).toFixed(1)} s, longest line ${maxLine}`);
      maxLine = 0;
    }
    for (const [k, v] of Object.entries(stats)) {
      v.ms.sort((a, b) => a - b);
      const q = (x) => Math.round(v.ms[Math.min(v.ms.length - 1, Math.floor(v.ms.length * x))]);
      say(
        `${k.padEnd(46)} count ${v.ms.length} | half ${q(0.5)} | 95% ${q(0.95)} | worst ${q(1)} ms | ${JSON.stringify(v.codes)}`,
      );
    }
    for (const [k, sql] of Object.entries(CHECKS)) {
      const n = +(await db(DATABASE, (c) => c.query(sql))).rows[0].count;
      say(k + ' = ' + n);
      if (k.includes('must be 0') && n) failed = true;
    }
    say('login questions answered by the pretend server = ' + asked);
  } catch (e) {
    say('FAILED: ' + e.message);
    failed = true;
  } finally {
    fs.writeFileSync(SHARED + '/done', '');
    await sleep(8000);
    for (const p of ports) {
      try {
        say(
          `copy ${p}: ${fs.readFileSync(`${SHARED}/memory-${p}`, 'utf8').trim()}, errors in log ${(fs.readFileSync(`${SHARED}/log-${p}`, 'utf8').match(/ ERROR /g) || []).length}`,
        );
      } catch {
        say('copy ' + p + ': no numbers');
      }
    }
    try {
      await dropDatabase();
      say('test databases left now: ' + (await countDatabase()));
    } catch (e) {
      say('TEST DATABASE NOT DELETED: ' + e.message);
      failed = true;
    }
    say(failed ? 'RESULT: PROBLEM' : 'RESULT: OK');
    await handOver();
    process.exit(failed ? 1 : 0);
  }
})();
