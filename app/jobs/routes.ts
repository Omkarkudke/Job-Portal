import type { StackScreenProps } from '@react-navigation/stack';

export type JobsRoutes = {
  Start: undefined;
  FindWork: undefined;
  Near: undefined;
  Job: { id: string };
  Book: { id: string };
  Booked: { id: string; fresh?: boolean };
  Change: { id: string };
  Bookings: undefined;
  Report: { jobId?: string; bookingId?: string };
  Profile: undefined;
  MyJobs: undefined;
  /** With an id it changes that job, without one it posts a new job. */
  PostJob: { id?: string } | undefined;
  Posted: { id: string };
  /** Part 2: photo, daily work, extras, skills and papers. */
  Details: { id: string };
  AddTimes: { id: string };
  People: { id: string };
  Close: { id: string };
  /** Only opened from a notification. */
  Cancelled: { jobId: string; bookingId: string };
};

export type Props<R extends keyof JobsRoutes> = StackScreenProps<JobsRoutes, R>;
