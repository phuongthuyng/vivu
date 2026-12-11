package com.vivu;

import org.springframework.boot.SpringApplication;

/** Run the API locally against throw-away containers: {@code ./mvnw spring-boot:test-run}. */
public class TestVivuApiApplication {

    public static void main(String[] args) {
        SpringApplication.from(VivuApiApplication::main)
                .with(TestcontainersConfiguration.class)
                .run("--spring.profiles.active=dev");
    }
}
