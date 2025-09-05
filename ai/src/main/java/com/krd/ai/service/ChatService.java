package com.krd.ai.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krd.ai.dto.ChatRequest;
import com.krd.ai.dto.ChatResponse;
import com.krd.ai.dto.StreamingResponse;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.Objects;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class ChatService {
    private static final Logger logger = LoggerFactory.getLogger(ChatService.class);

    private static final String HUGGINGFACE_API_BASE_URL = "https://api-inference.huggingface.co/models/";
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(60);
    private static final int MAX_RETRY_ATTEMPTS = 3;
    private static final Duration RETRY_DELAY = Duration.ofSeconds(2);

    private final WebClient webClient;
    // Using a model that's known to work with the free tier of Hugging Face Inference API
    private static final String DEFAULT_MODEL = "gpt2";
    private static final Pattern MODEL_NAME_PATTERN = Pattern.compile("^[a-zA-Z0-9\\-\\/]+$");

    private final ObjectMapper objectMapper;

    @Value("${huggingface.api.key}")
    private String huggingfaceApiKey;

    @Value("${huggingface.model:gpt2}")
    private String model;

    /**
     * Validates and sanitizes a model name.
     * @param modelName The model name to validate
     * @return Sanitized model name or default if invalid
     */
    private String validateAndSanitizeModel(String modelName) {
        if (modelName == null || modelName.trim().isEmpty()) {
            return DEFAULT_MODEL;
        }

        // Remove any potential malicious characters
        String sanitized = modelName.split("#")[0].trim();

        // Check if the model name matches the allowed pattern
        if (!MODEL_NAME_PATTERN.matcher(sanitized).matches()) {
            logger.warn("Invalid model name format: {}. Using default model.", modelName);
            return DEFAULT_MODEL;
        }

        return sanitized;
    }

    @PostConstruct
    public void init() {
        // Initialize and validate model name
        model = validateAndSanitizeModel(model);
        logger.info("Initialized ChatService with model: {}", model);

        // Validate API key format
        if (huggingfaceApiKey == null || huggingfaceApiKey.trim().isEmpty()) {
            throw new IllegalStateException("Hugging Face API key is not configured");
        }

        // Sanitize API key
        huggingfaceApiKey = huggingfaceApiKey.trim();
        if (!huggingfaceApiKey.startsWith("hf_")) {
            logger.warn("API key format appears to be invalid. Expected 'hf_' prefix");
        }
    }

    public Flux<StreamingResponse> streamChatResponse(ChatRequest chatRequest) {
        if (chatRequest == null || chatRequest.getMessage() == null || chatRequest.getMessage().trim().isEmpty()) {
            return Flux.error(new IllegalArgumentException("Message cannot be empty"));
        }

        // Use the model from the request if provided, otherwise use the configured default
        String modelToUse = (chatRequest.getModel() != null && !chatRequest.getModel().trim().isEmpty())
            ? chatRequest.getModel()
            : model;

        // Log the request for debugging
        logger.info("Processing chat request - Model: {}, Conversation ID: {}, Message length: {}",
                modelToUse,
                chatRequest.getConversationId() != null ? chatRequest.getConversationId() : "none",
                chatRequest.getMessage().length());

        String apiUrl = HUGGINGFACE_API_BASE_URL + modelToUse;
        logger.debug("Sending request to Hugging Face API: {}", apiUrl);

            // Prepare the request body for Hugging Face API
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("inputs", chatRequest.getMessage());
            requestBody.put("parameters", Map.of(
                    "max_new_tokens", 1000,
                    "temperature", 0.7,
                    "return_full_text", false,
                    "wait_for_model", true  // Wait for model to be ready
            ));

            logger.debug("Request payload: {}", requestBody);

            // Enable streaming in the request
            requestBody.put("stream", true);
            requestBody.put("details", false);

            // Make the streaming API call to Hugging Face
            return webClient.post()
                    .uri(apiUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + huggingfaceApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.TEXT_EVENT_STREAM)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToFlux(String.class)
                    .timeout(REQUEST_TIMEOUT)
                    .retryWhen(Retry.backoff(MAX_RETRY_ATTEMPTS, RETRY_DELAY)
                            .filter(throwable -> !(throwable instanceof WebClientResponseException))
                            .onRetryExhaustedThrow((retryBackoffSpec, retrySignal) -> {
                                logger.error("Max retries ({}) reached for Hugging Face API call", MAX_RETRY_ATTEMPTS);
                                return new RuntimeException("Failed to get response from Hugging Face API after " + MAX_RETRY_ATTEMPTS + " attempts", retrySignal.failure());
                            }))
                    .doOnError(WebClientRequestException.class, e -> {
                        logger.error("Network error while calling Hugging Face API: {}", e.getMessage());
                        logger.debug("Request details: URL={}, Headers={}", apiUrl, buildRequestHeaders());
                    })
                    .doOnError(WebClientResponseException.class, e -> {
                        logger.error("Hugging Face API error [{}]: {}", e.getStatusCode(), e.getResponseBodyAsString());
                        logger.debug("Request details: URL={}, Headers={}, Body={}",
                                apiUrl, buildRequestHeaders(), requestBody);

                        if (e.getStatusCode().value() == 403) {
                            logger.error("Authentication failed. Please check your Hugging Face API key and model access permissions");
                            logger.error("Make sure your API key has access to the model: {}", model);
                            logger.error("You can check your API key and model access at https://huggingface.co/settings/tokens");
                        } else if (e.getStatusCode().value() == 404) {
                            logger.error("Model not found: {}", model);
                            logger.error("Please verify the model name and ensure it's available on Hugging Face");
                        }
                    })
                    .filter(line -> line.startsWith("data: ") && !line.contains("[DONE]"))
                    .map(line -> {
                        try {
                            // Remove "data: " prefix and parse JSON
                            String json = line.substring(6).trim();
                            if (json.isEmpty()) {
                                return null;
                            }
                            Map<String, Object> data = objectMapper.readValue(json, Map.class);

                            // Extract token from the response
                            String token = "";
                            if (data.containsKey("token") && data.get("token") != null) {
                                token = data.get("token").toString();
                            } else if (data.containsKey("generated_text") && data.get("generated_text") != null) {
                                token = data.get("generated_text").toString();
                            }

                            // Create a streaming response
                            return new StreamingResponse(
                                    token,
                                    false, // Not complete yet
                                    chatRequest.getConversationId() != null ? chatRequest.getConversationId() : "",
                                    model
                            );
                        } catch (Exception e) {
                            logger.error("Error processing streaming response: {}", e.getMessage());
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .concatWith(Mono.just(new StreamingResponse(
                            "",
                            true, // Mark as complete
                            chatRequest.getConversationId() != null ? chatRequest.getConversationId() : "",
                            model
                    )));
    }

    private Map<String, String> buildRequestHeaders() {
        Map<String, String> headers = new HashMap<>();
        headers.put("Authorization", "Bearer [REDACTED]");
        headers.put("Content-Type", MediaType.APPLICATION_JSON_VALUE);
        return headers;
    }

    private String processResponse(Object response) {
        if (response == null) {
            logger.warn("Received null response from Hugging Face API");
            return "I'm sorry, I didn't receive a valid response. Please try again.";
        }

        try {
            // Handle array response format [{"generated_text": "..."}]
            if (response instanceof java.util.List) {
                java.util.List<?> responseList = (java.util.List<?>) response;
                if (!responseList.isEmpty() && responseList.get(0) instanceof Map) {
                    Map<?, ?> responseMap = (Map<?, ?>) responseList.get(0);
                    Object generatedText = responseMap.get("generated_text");
                    return generatedText != null ? generatedText.toString() : "No generated text in response";
                }
                return response.toString();
            }
            // Handle object response format {"generated_text": "..."}

            else if (response instanceof Map) {
                Map<?, ?> responseMap = (Map<?, ?>) response;
                Object generatedText = responseMap.get("generated_text");
                if (generatedText != null) {
                    return generatedText.toString();
                }
                // Check for error in response
                Object error = responseMap.get("error");
                if (error != null) {
                    logger.error("Error in Hugging Face API response: {}", error);
                    return "I encountered an error: " + error;
                }
            }

            logger.warn("Unexpected response format: {}", response.getClass().getName());
            return response.toString();

        } catch (Exception e) {
            logger.error("Error processing API response: {}", e.getMessage(), e);
            return "I had trouble understanding the response. Please try again.";
        }
    }
}
