package com.futurepath;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class FuturePathApplication {

    public static void main(String[] args) {
        SpringApplication.run(FuturePathApplication.class, args);
        System.out.println("===========================================");
        System.out.println("  FuturePath AI Backend is Running!");
        System.out.println("  API: http://localhost:8080/api/predict");
        System.out.println("  History: http://localhost:8080/api/history");
        System.out.println("===========================================");
    }
}
