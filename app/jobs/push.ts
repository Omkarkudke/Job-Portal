import type { JobsRoutes } from './routes';

type Target = { [R in keyof JobsRoutes]: { screen: R; params: JobsRoutes[R] } }[keyof JobsRoutes];

/** Which Jobs page a tapped notification opens. Null when it is not a Jobs notification. */
export const pushTarget = (data: Record<string, unknown>): Target | null => {
  const type = String(data.type ?? '');
  if (!type.startsWith('JOB_')) return null;
  const id = String(data.jobId ?? '');
  const bookingId = String(data.bookingId ?? '');
  switch (type) {
    case 'JOB_BOOKED':
    case 'JOB_BOOKING_CHANGED':
      return { screen: 'People', params: { id } };
    case 'JOB_REMINDER':
      return { screen: 'Booked', params: { id: bookingId } };
    // Either side can cancel, so the page first finds out whose booking it was
    case 'JOB_BOOKING_CANCELLED':
      return { screen: 'Cancelled', params: { jobId: id, bookingId } };
    case 'JOB_STILL_OPEN':
    case 'JOB_NEEDS_TIMES':
      return { screen: 'MyJobs', params: undefined };
    case 'JOB_CLOSED':
      return { screen: 'Bookings', params: undefined };
    default:
      return null;
  }
};
