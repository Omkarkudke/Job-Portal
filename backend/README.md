# QuickVerse Jobs service

The backend for the Jobs feature. It is separate from the live QuickVerse server and has its own database.
It makes **one** call to the live server, `GET /quickVerse/v1/customer`, to find out who is logged in. It never writes there.

Java 25, Spring Boot 3.5.16, PostgreSQL 17, Flyway, Lombok, Firebase Admin 9.1.1.

## Rules built in

| Rule | Detail |
|---|---|
| Login | The normal QuickVerse login. The Jobs profile is created automatically |
| Two sides | "I need a job" (`SEEKING`) or "I'm hiring" (`HIRING`). Switch any time with `PUT /me` |
| Posting | Live at once, no approval. 5 posts a day and 10 open jobs per person. Beed only (25 km) |
| Photos | JPG or PNG, 5 MB and 16 megapixels at most, 30 a day per person. A photo no job uses is deleted after 2 days |
| Contact | Shop name, phones and address are sent only after booking, and stop after a cancel. Before that, the distance is measured from a rounded place, about 500 m |
| Booking | 2 at a time, not at the same time. 10 a day, cancelled ones count too. Interviews open 3 days ahead. Closes 3 hours before |
| Interviews | Start times from 10 AM to 5 PM, India time |
| Misses | 2 in 30 days stops booking for 7 days. The worker can object (`/dispute`), and that miss stops counting |
| Job names | The owner can post any job name and it is live at once. Bad words, links and phone numbers are refused (`TextRules`) |
| Pay | Per month, week, day, piece or whole job |
| Still open? | Asked after 3 days. No answer in 24 hours hides the job |
| Fake jobs | 3 different people reporting a job puts it on hold until an admin decides. Until then the owner can't post, edit or show another job |
| Not allowed in text | Phone numbers (public text), 12-digit ID numbers, "men only" / "women only" |
| Deleted profile | The phone and name are removed. Someone who comes back within 7 days keeps the same limits, reports and block. Only a code made from the phone is kept for that |
| Old data | Closed jobs and their bookings are deleted after 180 days |

## Run on your computer

Needs Java 25, Maven and an empty PostgreSQL 17 database called `jobs`. It uses a pretend login and does not contact the live server.

```bash
DB_USER=postgres DB_PASSWORD=postgres mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Send the header `SessionKey: dev-919800000001` to be the person with that number. `dev-919800000009` is the admin.
API page: http://localhost:8080/swagger-ui.html

Pushes go out only when this is called (Cloud Scheduler does it in the trial):

```bash
curl -X POST http://localhost:8080/quickVerse/jobs/v1/internal/dispatch
```

## Tests

```bash
mvn test
```

They start their own PostgreSQL 17 and a stand-in for the live server.

## Size

Set for 2 copies with 1 processor and 1 GB each, and a small database (`setup-google-cloud.sh`). Tested on Google Cloud with these limits and 500 people: in normal use, answers take under 0.2 s. When all 500 press a button in the same second, they wait 1 to 11 s and nobody is refused. More copies need a bigger database, because each copy uses 5 connections.

To repeat the test, change a file in `load-test/` and push to `jobs-trial`. A temporary Cloud Run job starts two copies of the version that is online and 500 pretend people, in a separate database. It never calls the QuickVerse server, and the job and the database are deleted at the end. The trial shares the same database machine, so it can be slow for a few minutes. Not covered: Google's own entrance, starting more copies, photos and notifications.

## Put it online for the trial

`setup-google-cloud.sh` makes the database, photo storage, permissions, server and timers in one Google Cloud project (Mumbai). Run it in Google Cloud Shell. If it stops halfway, run it again.

```bash
bash backend/setup-google-cloud.sh PROJECT_ID LIVE_SERVER_ADDRESS ADMIN_PHONE
```

After that, run this once. GitHub then tests and updates the server after every change on the `jobs-trial` branch (`.github/workflows/jobs-server.yml`). If a test fails, the old version stays online.

```bash
bash backend/setup-auto-deploy.sh PROJECT_ID
```

To stop all costs, delete the Google Cloud project. This also deletes the data.

Phone notifications need Firebase in the same project, and the role `roles/firebasecloudmessaging.admin` for the `jobs-run` account. Without them everything else works.

## Settings for the trial (`SPRING_PROFILES_ACTIVE=trial`)

The service refuses to start if one of the first six is missing or unsafe.

| Name | Meaning |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Database. Keep the password in Secret Manager |
| `LIVE_BASE_URL` | Address of the live server, without a path |
| `LIVE_ALLOW_HTTP` | `true` allows plain http. Works only with the `trial` profile. **Login keys then travel unencrypted. Do not use for a public launch** |
| `GOOGLE_CLOUD_PROJECT` | Project ID |
| `JOBS_PHOTO_BUCKET` | Private Cloud Storage bucket |
| `JOBS_INTERNAL_AUDIENCE`, `JOBS_INTERNAL_SERVICE_ACCOUNT` | Cloud Scheduler identity |
| `JOBS_ADMIN_PHONES` | Admins, comma separated, format `91XXXXXXXXXX` |
| `JOBS_ENABLED` | `false` stops new posts and bookings |
| `JOBS_NOTICE_VERSION` | Change it when the privacy notice changes |

## API (`/quickVerse/jobs/v1`)

| Area | Calls |
|---|---|
| Start | `GET /config`, `GET /me`, `POST /me/start`, `PUT /me`, `DELETE /me`, `GET /me/export` |
| Devices | `POST /devices`, `DELETE /devices/{deviceId}` |
| Find work | `GET /jobs?kind=REGULAR&indoor&lat&lng&page&size`, `GET /jobs/counts`, `GET /jobs/{id}` |
| Book | `POST /jobs/{id}/bookings`, `GET /bookings`, `GET /bookings/{id}`, `PUT /bookings/{id}/slot`, `POST /bookings/{id}/cancel`, `/outcome`, `/dispute` |
| Hire | `GET /job-names?q=`, `POST` `GET /employer/jobs`, `GET` `PUT /employer/jobs/{id}`, `POST /employer/jobs/{id}/slots`, `/still-open`, `/show`, `/hide`, `/close`, `GET /employer/jobs/{id}/bookings`, `POST /employer/bookings/{id}/attendance`, `/cancel`, `POST /photos` |
| Report | `POST /reports` |
| Admin | `GET /admin/job-names` (names owners typed that we don't have), `GET /admin/jobs`, `GET /admin/reports`, `POST /admin/reports/{id}/resolve`, `/admin/jobs/{id}/remove`, `/restore`, `/admin/users/{id}/block`, `/unblock` |
| Cloud Scheduler | `POST /internal/dispatch` (every minute), `POST /internal/housekeeping` (every hour) |

Errors have the same shape as the live server. Codes are in `JobsErrorEnum`. Only 1042 and 1047 mean "log the person out".

Pushes hold one `data` key with a JSON string: `type`, `jobId`, `bookingId`, `dedupeKey`. The app should ignore a `dedupeKey` it has already seen.

## Minimum wage warning

Off until a rate is loaded. Add a row to `minimum_wage_rate` only after the labour office confirms Beed's zone and the dates.

## Job names

`GET /job-names?q=` finds jobs while the owner types, also in local words ("gadi" finds Driver) and with small spelling mistakes.

- `src/main/resources/job-names.tsv`: our own list, one job per line with its local words. These always come first.
- `src/main/resources/job-names-government.txt`: names from the National Classification of Occupations 2015, one per line.
- A new name typed by two or more owners is suggested to others too.

To add a job, add a line to `job-names.tsv` and deploy again.
