package com.krd.ai.dto;

import lombok.Data;

@Data
public class ChatRequest {
    private String message;
    private String conversationId; // Optional: for maintaining conversation context
    private String model; // The AI model to use for the response
}
