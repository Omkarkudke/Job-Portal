#!/bin/bash
# Run once in Google Cloud Shell, after setup-google-cloud.sh. It updates the Jobs backend now, and lets GitHub
# update it after every change on the jobs-trial branch. No key or password is made.
# If it stops halfway, run it again. It never touches the live QuickVerse server.
#
#   bash setup-auto-deploy.sh PROJECT_ID
set -euo pipefail

P=${1:-}
[[ $P ]] || { echo "Use: bash setup-auto-deploy.sh PROJECT_ID"; exit 1; }
R=asia-south1
REPO_ID=1508227945 # The number of Omkarkudke/Job-Portal. A number can't be taken over by a renamed repository.
cd "$(dirname "$0")"
say() { printf '\n== %s\n' "$*"; }
have() { "$@" >/dev/null 2>&1; }
retry() {
  for _ in 1 2 3 4 5 6; do
    "$@" >/dev/null && return
    sleep 15
  done
  "$@" >/dev/null
}

export CLOUDSDK_CORE_PROJECT=$P CLOUDSDK_CORE_DISABLE_PROMPTS=1
NUMBER=$(gcloud projects describe "$P" --format='value(projectNumber)')
RUN=jobs-run@$P.iam.gserviceaccount.com
BUILD=jobs-build@$P.iam.gserviceaccount.com
DEPLOY=jobs-deploy@$P.iam.gserviceaccount.com

say "1 of 3: Updating the Jobs backend (about 5 minutes)"
gcloud run deploy jobs-api --source=. --region=$R --build-service-account="projects/$P/serviceAccounts/$BUILD"

say "2 of 3: Letting GitHub in, for this one repository and branch"
gcloud services enable iam.googleapis.com sts.googleapis.com iamcredentials.googleapis.com cloudresourcemanager.googleapis.com
have gcloud iam workload-identity-pools describe github --location=global ||
  gcloud iam workload-identity-pools create github --location=global --display-name=GitHub
MAP='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id'
RULE="assertion.repository_id == '$REPO_ID' && assertion.ref == 'refs/heads/jobs-trial' && assertion.event_name == 'push'"
provider() {
  gcloud iam workload-identity-pools providers "$1-oidc" job-portal --location=global --workload-identity-pool=github \
    --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="$MAP" --attribute-condition="$RULE"
}
if have gcloud iam workload-identity-pools providers describe job-portal --location=global --workload-identity-pool=github; then
  retry provider update
else
  retry provider create
fi

say "3 of 3: What GitHub may do: update the Jobs backend, nothing else"
have gcloud iam service-accounts describe "$DEPLOY" || gcloud iam service-accounts create jobs-deploy
for role in run.sourceDeveloper serviceusage.serviceUsageConsumer; do
  retry gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$DEPLOY" --role="roles/$role" --condition=None
done
for account in "$RUN" "$BUILD"; do
  retry gcloud iam service-accounts add-iam-policy-binding "$account" --member="serviceAccount:$DEPLOY" --role=roles/iam.serviceAccountUser
done
retry gcloud iam service-accounts add-iam-policy-binding "$DEPLOY" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID"

curl -fsS -m 60 --retry 3 "https://jobs-api-$NUMBER.$R.run.app/quickVerse/jobs/v1/config"
printf '\n\nDONE. The Jobs backend is updated, and from now on it updates by itself.\n'
