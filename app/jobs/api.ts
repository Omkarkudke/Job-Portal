/** Everything the Jobs screens ask the Jobs backend. Nothing here talks to the live QuickVerse server. */

export type Mode = 'SEEKING' | 'HIRING';
export type Lang = 'en' | 'mr' | 'hi';
export type Kind = 'REGULAR' | 'ONE_TIME' | 'SKILLED';
export type Urgency = 'URGENT' | 'THIS_WEEK' | 'NO_HURRY';
export type PayUnit = 'MONTH' | 'WEEK' | 'DAY' | 'PIECE' | 'JOB';
export type Shift = 'DAY' | 'NIGHT' | 'CHANGES';
export type JobStatus = 'LIVE' | 'HIDDEN' | 'HELD' | 'CLOSED' | 'REMOVED';
export type BookingStatus =
  | 'BOOKED'
  | 'CANCELLED'
  | 'CANCELLED_BY_EMPLOYER'
  | 'ATTENDED'
  | 'NO_SHOW'
  | 'HIRED'
  | 'NOT_HIRED';
export type CancelReason = 'GOT_ANOTHER_JOB' | 'TOO_FAR' | 'NOT_WELL' | 'OTHER';
export type ReportReason =
  | 'ASKED_FOR_MONEY'
  | 'NOT_REAL'
  | 'DIFFERENT_PAY_OR_WORK'
  | 'BAD_BEHAVIOUR'
  | 'OTHER';

export type Me = {
  name: string | null;
  phone: string;
  mode: Mode | null;
  language: Lang;
  started: boolean;
  admin: boolean;
  bookingPausedUntil: string | null;
};

export type Detail = {
  type: 'EXTRA' | 'TASK' | 'REQUIREMENT' | 'DOCUMENT' | 'DRESS';
  text: string;
  value?: string | null;
  yes?: boolean | null;
  must: boolean;
};

export type Slot = { id: string; startsAt: string; free: number; bookable: boolean };

export type JobCard = {
  id: string;
  kind: Kind;
  category: string;
  title: string;
  photoUrl: string | null;
  indoor: boolean;
  urgency: Urgency;
  urgentUntil: string | null;
  joinBy: string | null;
  peopleNeeded: number;
  payMin: number;
  payMax: number;
  payUnit: PayUnit;
  workFrom: string | null;
  workTo: string | null;
  startsAt: string | null;
  area: string;
  distanceKm: number | null;
  postedAt: string;
};

type More = {
  payday: string | null;
  shift: Shift | null;
  weeklyOff: string | null;
  details: Detail[];
  note: string | null;
  booked: number;
  slots: Slot[];
};

export type JobPage = JobCard & More & { myBookingId: string | null };

export type MyJob = JobCard &
  More & {
    status: JobStatus;
    photoKey: string | null;
    businessName: string;
    secondPhone: string | null;
    address: string;
    lat: number;
    lng: number;
    askStillOpen: boolean;
    wageWarning: string | null;
  };

export type SaveJob = {
  clientRef?: string;
  kind: Kind;
  category: string;
  title: string;
  photoKey: string | null;
  indoor: boolean;
  urgency: Urgency;
  peopleNeeded: number;
  payMin: number;
  payMax: number;
  payUnit: PayUnit;
  payday: string | null;
  shift: Shift | null;
  workFrom: string | null;
  workTo: string | null;
  weeklyOff: string | null;
  startsAt: string | null;
  details: Detail[];
  note: string | null;
  businessName: string;
  secondPhone: string | null;
  address: string;
  area: string;
  lat: number;
  lng: number;
  slots?: NewSlot[];
};

export type NewSlot = { startsAt: string; capacity: number };

export type Contact = {
  businessName: string;
  phone: string | null;
  secondPhone: string | null;
  address: string;
  lat: number;
  lng: number;
};

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  startsAt: string;
  lateCancel: boolean;
  disputed: boolean;
  job: JobCard;
  contact: Contact | null;
};

export type Person = {
  id: string;
  reference: string;
  status: BookingStatus;
  startsAt: string;
  name: string | null;
  phone: string | null;
  lateCancel: boolean;
  disputed: boolean;
};

export type Page<T> = { content: T[]; last: boolean; number: number; totalElements: number };
export type Counts = { regular: number; oneTime: number; skilled: number };
export type Place = { label: string; lat: number; lng: number };
export type PhotoFile = { uri: string; type: string; name: string };

export class JobsError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message);
  }
}

const TIMEOUT = 20000;

export type JobsApi = ReturnType<typeof createApi>;

export const createApi = (
  baseUrl: string,
  getKey: () => string | undefined,
  onBadLogin: () => void
) => {
  const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    const form = typeof FormData !== 'undefined' && body instanceof FormData;
    let response: Response;
    let text: string;
    try {
      response = await fetch(baseUrl + path, {
        method,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          SessionKey: getKey() ?? '',
          ...(body !== undefined && !form ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body),
      });
      text = await response.text();
    } catch {
      throw new JobsError(0, 'NETWORK', 'No internet. Please try again');
    } finally {
      clearTimeout(timer);
    }
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // Not from our server, for example a proxy page
    }
    if (response.ok) return data as T;
    const error = (data ?? {}) as { code?: string; message?: string };
    // The only two codes that mean the QuickVerse login itself has ended
    if (error.code === '1042' || error.code === '1047') onBadLogin();
    throw new JobsError(
      response.status,
      error.code ?? '',
      error.message ?? 'Something went wrong. Please try again'
    );
  };

  const photo = (url: string | null) =>
    url?.startsWith('/') ? baseUrl.replace(/^(\w+:\/\/[^/]+).*/, '$1') + url : url;
  const card = <T extends JobCard>(job: T): T => ({ ...job, photoUrl: photo(job.photoUrl) });
  const booking = (b: Booking): Booking => ({ ...b, job: card(b.job) });
  const mine = (method: string, path: string, body?: unknown) =>
    call<MyJob>(method, path, body).then(card);

  return {
    me: () => call<Me>('GET', '/me'),
    start: (mode: Mode, language: Lang) =>
      call<Me>('POST', '/me/start', { mode, language, adult: true, noticeAccepted: true }),
    update: (change: { mode?: Mode; language?: Lang }) => call<Me>('PUT', '/me', change),
    deleteMe: () => call<void>('DELETE', '/me'),
    device: (d: { appId: string; deviceId: string; token: string }) =>
      call<void>('POST', '/devices', d),

    jobs: (kind: Kind, indoor: boolean | null, place: Place | null, page: number) =>
      call<Page<JobCard>>(
        'GET',
        `/jobs?kind=${kind}&page=${page}${indoor === null ? '' : `&indoor=${indoor}`}${at(place, '&')}`
      ).then(p => ({ ...p, content: p.content.map(card) })),
    counts: () => call<Counts>('GET', '/jobs/counts'),
    job: (id: string, place: Place | null) =>
      call<JobPage>('GET', `/jobs/${id}${at(place, '?')}`).then(card),

    book: (jobId: string, slotId: string) =>
      call<Booking>('POST', `/jobs/${jobId}/bookings`, { slotId }).then(booking),
    bookings: () => call<Booking[]>('GET', '/bookings').then(list => list.map(booking)),
    booking: (id: string) => call<Booking>('GET', `/bookings/${id}`).then(booking),
    changeSlot: (id: string, slotId: string) =>
      call<Booking>('PUT', `/bookings/${id}/slot`, { slotId }).then(booking),
    cancel: (id: string, reason: CancelReason) =>
      call<Booking>('POST', `/bookings/${id}/cancel`, { reason }).then(booking),
    outcome: (id: string, gotJob: boolean) =>
      call<Booking>('POST', `/bookings/${id}/outcome`, { gotJob }).then(booking),
    dispute: (id: string) => call<Booking>('POST', `/bookings/${id}/dispute`).then(booking),

    /** Job names that fit what the owner typed, also in local words. */
    jobNames: (query: string) => call<string[]>('GET', `/job-names?q=${encodeURIComponent(query)}`),
    myJobs: () => call<Page<MyJob>>('GET', '/employer/jobs?size=50').then(p => p.content.map(card)),
    myJob: (id: string) => mine('GET', `/employer/jobs/${id}`),
    post: (job: SaveJob) => mine('POST', '/employer/jobs', job),
    edit: (id: string, job: SaveJob) => mine('PUT', `/employer/jobs/${id}`, job),
    addSlots: (id: string, slots: NewSlot[]) =>
      mine('POST', `/employer/jobs/${id}/slots`, { slots }),
    stillOpen: (id: string) => mine('POST', `/employer/jobs/${id}/still-open`),
    show: (id: string) => mine('POST', `/employer/jobs/${id}/show`),
    hide: (id: string) => mine('POST', `/employer/jobs/${id}/hide`),
    close: (id: string, hired: string[]) => mine('POST', `/employer/jobs/${id}/close`, { hired }),
    people: (jobId: string) => call<Person[]>('GET', `/employer/jobs/${jobId}/bookings`),
    attendance: (id: string, came: boolean) =>
      call<Person>('POST', `/employer/bookings/${id}/attendance`, { came }),
    cancelPerson: (id: string) => call<Person>('POST', `/employer/bookings/${id}/cancel`),
    photo: (file: PhotoFile) => {
      const form = new FormData();
      form.append('file', file as unknown as Blob);
      return call<{ photoKey: string; photoUrl: string }>('POST', '/photos', form).then(p => ({
        photoKey: p.photoKey,
        photoUrl: photo(p.photoUrl),
      }));
    },

    report: (target: { jobId?: string; bookingId?: string }, reason: ReportReason) =>
      call<void>('POST', '/reports', { ...target, reason }),
  };
};

const at = (place: Place | null, first: string) =>
  place ? `${first}lat=${place.lat}&lng=${place.lng}` : '';
