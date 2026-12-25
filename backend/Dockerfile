FROM eclipse-temurin:25-jre

WORKDIR /app

COPY target/*.jar application.jar

EXPOSE 8080

USER 1000

CMD ["java","-jar","application.jar"]
