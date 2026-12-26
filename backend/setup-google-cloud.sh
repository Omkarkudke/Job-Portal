#!/bin/bash
# Puts the Jobs backend online in your own Google Cloud project, for the trial.
# Run it in Google Cloud Shell. If it stops halfway, run it again: it skips what is already done.
# It never touches the live QuickVerse server. The Jobs service only asks that server who is logged in.
#
#   bash setup-google-cloud.sh PROJECT_ID LIVE_SERVER_ADDRESS ADMIN_PHONE
#
# ADMIN_PHONE is 10 digits. That person can see reports and remove jobs.
set -euo pipefail

P=${1:-} LIVE=${2:-} PHONE=${3:-}
R=asia-south1 # Mumbai
[[ $P && $LIVE =~ ^https?://[^/]+$ && $PHONE =~ ^[6-9][0-9]{9}$ ]] || {
  echo "Use: bash setup-google-cloud.sh PROJECT_ID LIVE_SERVER_ADDRESS ADMIN_PHONE"
  echo "The address has no / at the end. The phone has 10 digits, without 91."
  exit 1
}
cd "$(dirname "$0")"
say() { printf '\n== %s\n' "$*"; }
have() { "$@" >/dev/null 2>&1; }
# A new account or permission can take a minute to be known everywhere
retry() {
  for _ in 1 2 3 4 5 6; do
    "$@" >/dev/null && return
    sleep 15
  done
  "$@" >/dev/null
}

export CLOUDSDK_CORE_PROJECT=$P CLOUDSDK_CORE_DISABLE_PROMPTS=1
NUMBER=$(gcloud projects describe "$P" --format='value(projectNumber)')
[[ $(gcloud billing projects describe "$P" --format='value(billingEnabled)') == True ]] || {
  echo "Billing is not on for $P. Open Billing in the Google Cloud menu, link a billing account, then run this again."
  exit 1
}

say "1 of 6: Turning on the Google services"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  sqladmin.googleapis.com secretmanager.googleapis.com storage.googleapis.com \
  cloudscheduler.googleapis.com iamcredentials.googleapis.com

say "2 of 6: Database (takes about 10 minutes the first time)"
database_state() { gcloud sql instances describe jobs-db --format='value(state)' 2>/dev/null || true; }
make_database() {
  gcloud sql instances create jobs-db --database-version=POSTGRES_17 --edition=enterprise \
    --tier=db-g1-small --region=$R --storage-type=SSD --storage-size=10 --backup-start-time=20:30 \
    --retained-backups-count=7 --enable-point-in-time-recovery --deletion-protection --async
}
[[ -n $(database_state) ]] || retry make_database
for _ in {1..120}; do
  [[ $(database_state) == RUNNABLE ]] && break
  printf .
  sleep 15
done
[[ $(database_state) == RUNNABLE ]] || {
  echo "The database is not ready after 30 minutes. Run this again later."
  exit 1
}
have gcloud sql databases describe jobs --instance=jobs-db || gcloud sql databases create jobs --instance=jobs-db
have gcloud secrets describe jobs-db-password ||
  gcloud secrets create jobs-db-password --replication-policy=user-managed --locations=$R
have gcloud secrets versions describe 1 --secret=jobs-db-password ||
  openssl rand -hex 24 | tr -d '\n' | gcloud secrets versions add jobs-db-password --data-file=-
PASSWORD=$(gcloud secrets versions access 1 --secret=jobs-db-password)
if gcloud sql users list --instance=jobs-db --format='value(name)' | grep -qx jobs_app; then
  gcloud sql users set-password jobs_app --instance=jobs-db --password="$PASSWORD" >/dev/null
else
  gcloud sql users create jobs_app --instance=jobs-db --password="$PASSWORD" >/dev/null
fi

say "3 of 6: Private place for job photos"
have gcloud storage buckets describe "gs://$P-job-photos" ||
  gcloud storage buckets create "gs://$P-job-photos" --location=$R \
    --uniform-bucket-level-access --public-access-prevention

say "4 of 6: Permissions"
for name in jobs-run jobs-build jobs-cron; do
  have gcloud iam service-accounts describe "$name@$P.iam.gserviceaccount.com" ||
    gcloud iam service-accounts create "$name"
done
RUN=jobs-run@$P.iam.gserviceaccount.com
BUILD=jobs-build@$P.iam.gserviceaccount.com
CRON=jobs-cron@$P.iam.gserviceaccount.com
retry gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$RUN" --role=roles/cloudsql.client --condition=None
retry gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$BUILD" --role=roles/run.builder --condition=None
retry gcloud secrets add-iam-policy-binding jobs-db-password --member="serviceAccount:$RUN" --role=roles/secretmanager.secretAccessor
retry gcloud storage buckets add-iam-policy-binding "gs://$P-job-photos" --member="serviceAccount:$RUN" --role=roles/storage.objectUser
# Lets the service sign the short-lived photo links
retry gcloud iam service-accounts add-iam-policy-binding "$RUN" --member="serviceAccount:$RUN" --role=roles/iam.serviceAccountTokenCreator

say "5 of 6: Building and starting the Jobs backend (about 5 minutes)"
URL=https://jobs-api-$NUMBER.$R.run.app
HTTP=false
[[ $LIVE == http://* ]] && HTTP=true
DB="jdbc:postgresql:///jobs?cloudSqlInstance=$P:$R:jobs-db&socketFactory=com.google.cloud.sql.postgres.SocketFactory&cloudSqlRefreshStrategy=lazy"
deploy() {
  # Open to the internet because phones call it. The service checks every login itself.
  gcloud run deploy jobs-api --source=. --region=$R --service-account="$RUN" \
    --build-service-account="projects/$P/serviceAccounts/$BUILD" --no-invoker-iam-check \
    --cpu=1 --memory=1Gi --concurrency=40 --timeout=60 --min=1 --max=2 --cpu-throttling --cpu-boost \
    --set-secrets=DB_PASSWORD=jobs-db-password:1 \
    --set-env-vars="^|^SPRING_PROFILES_ACTIVE=trial|GOOGLE_CLOUD_PROJECT=$P|DB_URL=$DB|LIVE_BASE_URL=$LIVE|LIVE_ALLOW_HTTP=$HTTP|JOBS_PHOTO_BUCKET=$P-job-photos|JOBS_INTERNAL_AUDIENCE=$URL|JOBS_INTERNAL_SERVICE_ACCOUNT=$CRON|JOBS_ADMIN_PHONES=91$PHONE"
}
deploy || {
  echo "Trying once more in a minute. New permissions can be slow."
  sleep 60
  deploy
}

say "6 of 6: Timer for reminders and clean-up"
timer() {
  local verb=create
  have gcloud scheduler jobs describe "$1" --location=$R && verb=update
  gcloud scheduler jobs $verb http "$1" --location=$R --schedule="$2" --time-zone=Asia/Kolkata \
    --uri="$URL/quickVerse/jobs/v1/internal/$3" --http-method=POST \
    --oidc-service-account-email="$CRON" --oidc-token-audience="$URL" >/dev/null
}
timer jobs-dispatch '* * * * *' dispatch
timer jobs-housekeeping '7 * * * *' housekeeping

if curl -fsS -m 60 --retry 3 "$URL/quickVerse/jobs/v1/config"; then
  printf '\n\nDONE. The Jobs backend is online. Send this address to Claude:\n%s\n' "$URL"
else
  printf '\nThe backend was made but does not answer yet. Copy the last 30 lines here and send them to Claude.\n'
  exit 1
fi
