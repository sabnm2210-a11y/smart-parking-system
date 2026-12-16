# Stage 1: Build Spring Boot JAR using Java 24 JDK
FROM eclipse-temurin:24-jdk AS builder
WORKDIR /app

COPY mvnw pom.xml ./
COPY .mvn .mvn

# Convert Windows CRLF to LF in mvnw and make executable on Linux
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src src
RUN ./mvnw clean package -DskipTests -B

# Stage 2: Lightweight Java 24 JRE runtime
FROM eclipse-temurin:24-jre
WORKDIR /app

COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
