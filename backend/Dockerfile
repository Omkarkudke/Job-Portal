FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /build

COPY pom.xml .
COPY src/main src/main

RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:25-jre

WORKDIR /app

COPY --from=build /build/target/*.jar application.jar

EXPOSE 8080

USER 1000

CMD ["java","-XX:MaxRAMPercentage=40","-Djdk.nio.maxCachedBufferSize=262144","-jar","application.jar"]
