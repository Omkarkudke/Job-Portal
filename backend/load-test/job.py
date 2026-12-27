"""Prints the temporary Cloud Run job: two copies of the server with the same limits as jobs-api, and the 500 people."""
import json
import os
import pathlib

here = pathlib.Path(__file__).parent
project, region, image = (os.environ[k] for k in ('PROJECT', 'REGION', 'IMAGE'))
database = f'{project}:{region}:jobs-db'
password = {'name': 'DB_PASSWORD', 'valueFrom': {'secretKeyRef': {'name': 'jobs-db-password', 'key': '1'}}}
shared = [{'name': 'shared', 'mountPath': '/shared'}]


def env(**values):
    return [{'name': k, 'value': v} for k, v in values.items()] + [password]


def server(port):
    return {
        'name': f'copy-{port}', 'image': image, 'command': ['sh', '-c'], 'args': [(here / 'server.sh').read_text()],
        'resources': {'limits': {'cpu': '1', 'memory': '1Gi'}}, 'volumeMounts': shared,
        'env': env(
            SHARED='/shared', PORT=str(port), SPRING_PROFILES_ACTIVE='trial', GOOGLE_CLOUD_PROJECT=project,
            DB_URL=f'jdbc:postgresql:///jobs_loadtest?cloudSqlInstance={database}'
                   '&socketFactory=com.google.cloud.sql.postgres.SocketFactory&cloudSqlRefreshStrategy=lazy',
            LIVE_BASE_URL='http://localhost:8200', LIVE_ALLOW_HTTP='true',  # the pretend server in test.js
            JOBS_PHOTO_BUCKET='not-used', JOBS_INTERNAL_AUDIENCE='not-used', JOBS_INTERNAL_SERVICE_ACCOUNT='not-used'),
    }


people = {
    'name': 'people', 'image': 'docker.io/library/node:24-slim', 'command': ['sh', '-c'],
    'args': ['cd /tmp && npm install --silent --no-audit --no-fund --ignore-scripts pg@8.23.1 '
             '&& printenv TEST_JS > test.js && node test.js'],
    'resources': {'limits': {'cpu': '2', 'memory': '1Gi'}}, 'volumeMounts': shared,
    'env': env(SHARED='/shared', SECS='30', DB_USER='jobs_app', DB_HOST=f'/cloudsql/{database}',
               RESULT_BUCKET=f'{project}-job-photos',
               TEST_JS=(here / 'test.js').read_text()),
}
task = {
    'maxRetries': 0, 'timeoutSeconds': '900', 'serviceAccountName': f'jobs-run@{project}.iam.gserviceaccount.com',
    'containers': [people, server(8101), server(8102)],
    'volumes': [{'name': 'shared', 'emptyDir': {'medium': 'Memory', 'sizeLimit': '128Mi'}}],
}
print(json.dumps({
    'apiVersion': 'run.googleapis.com/v1', 'kind': 'Job', 'metadata': {'name': 'jobs-load-test'},
    'spec': {'template': {
        'metadata': {'annotations': {'run.googleapis.com/cloudsql-instances': database,
                                     'run.googleapis.com/execution-environment': 'gen2'}},
        'spec': {'taskCount': 1, 'template': {'spec': task}}}},
}, indent=1))
