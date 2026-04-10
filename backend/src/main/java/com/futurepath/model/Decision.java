package com.futurepath.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * MongoDB Document representing a user decision and its AI-generated future paths.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "decisions")
public class Decision {

    @Id
    private String id;

    /** The original decision or question entered by the user. */
    private String userInput;

    /** The structured JSON response returned by the AI API. */
    private String aiResponse;

    /** Timestamp of when this decision was created. */
    private LocalDateTime createdAt;
}
