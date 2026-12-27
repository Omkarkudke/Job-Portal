# Runs one copy of the server inside the load test job: waits for the test database, stops when the test is over.
while [ ! -f "$SHARED/ready" ]; do sleep 1; done
java -XX:MaxRAMPercentage=40 -Djdk.nio.maxCachedBufferSize=262144 $JAVA_EXTRA -jar "${JAR:-application.jar}" > "$SHARED/log-$PORT" 2>&1 &
server=$!
while [ ! -f "$SHARED/done" ]; do sleep 1; done
grep VmHWM "/proc/$server/status" | tr -s '\t ' ' ' > "$SHARED/memory-$PORT"
kill $server
wait $server
exit 0
