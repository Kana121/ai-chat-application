package com.krd.ai.controller;

import com.krd.ai.dto.ChatRequest;
import com.krd.ai.dto.ChatResponse;
import com.krd.ai.dto.StreamingResponse;
import com.krd.ai.service.AiChatService;
import com.krd.ai.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.MediaType;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
@Slf4j
public class ChatController {

    private final ChatService chatService;
    private final AiChatService aiChatService;

    @PostMapping("/send")
    public Mono<ResponseEntity<ChatResponse>> sendMessage(@RequestBody ChatRequest chatRequest) {
        return Mono.fromCallable(() -> {
                String response = aiChatService.generateResponse(chatRequest.getMessage());
                return new ChatResponse(
                    response,
                    chatRequest.getConversationId(),
                    "gpt-3.5-turbo" // Using the default model from AiChatService
                );
            })
            .map(ResponseEntity::ok)
            .onErrorResume(e -> {
                log.error("Error generating chat response", e);
                return Mono.just(ResponseEntity.internalServerError().build());
            });
    }
    
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<StreamingResponse> streamMessage(
            @RequestParam String message,
            @RequestParam(required = false) String conversationId,
            @RequestParam(required = false) String model) {
        
        // Sanitize and validate input
        String sanitizedMessage = message.trim();
        String sanitizedConversationId = conversationId != null ? conversationId.trim() : "";
        String sanitizedModel = (model != null && !model.trim().isEmpty()) ? model.trim() : null;
        
        if (sanitizedMessage.isEmpty()) {
            return Flux.error(new IllegalArgumentException("Message cannot be empty"));
        }
        
        // Log the incoming request
        log.info("Received stream request - Model: {}, Conversation ID: {}, Message length: {}",
                sanitizedModel != null ? sanitizedModel : "(default)",
                sanitizedConversationId.isEmpty() ? "none" : sanitizedConversationId,
                sanitizedMessage.length());
        
        // Create and validate the chat request
        ChatRequest chatRequest = new ChatRequest();
        chatRequest.setMessage(sanitizedMessage);
        chatRequest.setConversationId(sanitizedConversationId);
        chatRequest.setModel(sanitizedModel);
        
        try {
            // Use aiChatService for gpt-3.5-turbo, otherwise use chatService
            if (model != null && model.equals("gpt-3.5-turbo")) {
                return aiChatService.streamResponse(message)
                    .map(content -> new StreamingResponse(
                        content,
                        false,
                        conversationId != null ? conversationId : "default-conversation",
                        "gpt-3.5-turbo"
                    ))
                    .concatWithValues(new StreamingResponse(
                        "",
                        true,
                        conversationId != null ? conversationId : "default-conversation",
                        "gpt-3.5-turbo"
                    ));
            } else {
                ChatRequest chatRequest = new ChatRequest();
                chatRequest.setMessage(message);
                chatRequest.setConversationId(conversationId);
                chatRequest.setModel(model);
                
                return chatService.streamChatResponse(chatRequest)
                        .doOnError(e -> log.error("Error processing chat stream: {}", e.getMessage(), e))
                        .onErrorResume(e -> Flux.just(new StreamingResponse(
                            "Error: " + e.getMessage(),
                            true,
                            sanitizedConversationId != null ? sanitizedConversationId : "",
                            sanitizedModel != null ? sanitizedModel : "(default)"
                        )));
            }
        } catch (Exception e) {
            log.error("Unexpected error in streamMessage: {}", e.getMessage(), e);
            return Flux.just(new StreamingResponse(
                "Error: An unexpected error occurred",
                true,
                conversationId != null ? conversationId : "",
                model != null ? model : "(default)"
            ));
        }
    }

    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("Chat service is running");
    }
}
