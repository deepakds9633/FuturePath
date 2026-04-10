package com.futurepath.controller;

import com.futurepath.model.Decision;
import com.futurepath.repository.DecisionRepository;
import com.futurepath.service.AIService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for FuturePath AI endpoints.
 * Exposes POST /api/predict and GET /api/history.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class DecisionController {

    @Autowired
    private AIService aiService;

    @Autowired
    private DecisionRepository decisionRepository;

    /**
     * POST /api/predict
     * Receives user input, calls AIService, saves to MongoDB, and returns structured response.
     *
     * Request Body: { "userInput": "Should I switch careers to software engineering?" }
     * Response: Structured JSON with 3 future paths and a recommendation
     */
    @PostMapping("/predict")
    public ResponseEntity<?> predict(@RequestBody Map<String, String> requestBody) {

        String userInput = requestBody.get("userInput");

        // Validate input
        if (userInput == null || userInput.trim().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "userInput is required and cannot be empty."));
        }

        userInput = userInput.trim();

        // Call AI service to get structured prediction
        String aiResponse = aiService.getAIPrediction(userInput);

        // Save decision to MongoDB
        Decision decision = new Decision();
        decision.setUserInput(userInput);
        decision.setAiResponse(aiResponse);
        decision.setCreatedAt(LocalDateTime.now());
        decisionRepository.save(decision);

        // Return the AI response directly (it is already JSON)
        return ResponseEntity.ok()
                .header("Content-Type", "application/json")
                .body(aiResponse);
    }

    /**
     * GET /api/history
     * Returns all past decisions stored in MongoDB, ordered by most recent first.
     */
    @GetMapping("/history")
    public ResponseEntity<List<Decision>> getHistory() {
        List<Decision> history = decisionRepository.findAllByOrderByCreatedAtDesc();
        return ResponseEntity.ok(history);
    }

    /**
     * GET /api/health
     * Simple health check endpoint.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "message", "FuturePath AI Backend is running!",
                "timestamp", LocalDateTime.now().toString()
        ));
    }
}
