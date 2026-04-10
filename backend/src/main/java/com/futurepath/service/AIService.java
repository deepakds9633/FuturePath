package com.futurepath.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

/**
 * Service class responsible for communicating with the OpenAI API.
 * Sends user's decision as a prompt and returns structured JSON with 3 future paths.
 */
@Service
public class AIService {

    @Value("${ai.api.key}")
    private String apiKey;

    @Value("${ai.api.url}")
    private String apiUrl;

    @Value("${ai.model}")
    private String model;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Calls the AI API with the user's decision and returns a structured JSON string
     * containing exactly 3 future paths and a final recommendation.
     *
     * @param userInput the decision the user wants to analyze
     * @return JSON string with paths and recommendation
     */
    public String getAIPrediction(String userInput) {

        // Build the system prompt asking for structured JSON output
        String systemPrompt = """
                You are FuturePath AI, a decision intelligence assistant.
                When given a user's decision or life situation, you analyze it and return
                EXACTLY 3 possible future paths they could take.
                
                You MUST respond with ONLY valid JSON in the following format (no extra text, no markdown):
                {
                  "paths": [
                    {
                      "title": "Path name (short, 4-6 words)",
                      "description": "2-3 sentence summary of this path",
                      "pros": ["pro 1", "pro 2", "pro 3"],
                      "cons": ["con 1", "con 2", "con 3"],
                      "riskLevel": "Low" | "Medium" | "High",
                      "timeframe": "e.g. 6 months, 2 years"
                    }
                  ],
                  "recommendation": {
                    "bestPath": "Title of the recommended path",
                    "reason": "2-3 sentence explanation of why this is the best choice"
                  }
                }
                """;

        String userPrompt = "Decision: " + userInput
                + "\n\nAnalyze this decision and return exactly 3 future paths in the required JSON format.";

        // Build the request body
        Map<String, Object> requestBody = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                ),
                "temperature", 0.7,
                "max_tokens", 1500
        );

        // Set headers
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + apiKey);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        try {
            // Send request to AI API
            ResponseEntity<Map> response = restTemplate.postForEntity(apiUrl, entity, Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                // Extract the text content from the response
                List<Map<String, Object>> choices =
                        (List<Map<String, Object>>) response.getBody().get("choices");

                if (choices != null && !choices.isEmpty()) {
                    Map<String, Object> message =
                            (Map<String, Object>) choices.get(0).get("message");
                    return (String) message.get("content");
                }
            }

            return buildErrorResponse("AI API returned an empty response.");

        } catch (Exception e) {
            System.err.println("AI API Error: " + e.getMessage());
            return buildErrorResponse("Failed to connect to AI API: " + e.getMessage());
        }
    }

    /**
     * Builds a fallback error JSON response when the AI API call fails.
     */
    private String buildErrorResponse(String message) {
        return """
                {
                  "error": true,
                  "message": "%s",
                  "paths": [],
                  "recommendation": {
                    "bestPath": "N/A",
                    "reason": "Unable to generate prediction at this time. Please check your API key and try again."
                  }
                }
                """.formatted(message);
    }
}
