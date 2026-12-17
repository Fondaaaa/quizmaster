package com.fonda.quizmaster;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class QuizmasterLocalApplication {

    public static void main(String[] args) throws java.io.IOException {
        // SQLite does not create parent directories.
        java.nio.file.Files.createDirectories(java.nio.file.Path.of("data", "media"));
        SpringApplication.run(QuizmasterLocalApplication.class, args);
    }

}
