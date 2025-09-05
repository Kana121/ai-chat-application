package com.krd.ai.service;

import org.springframework.ai.chat.ChatClient;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.SystemPromptTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.util.Map;

@Service
public class AiChatService {

    private final ChatClient chatClient;
    private final String systemPrompt;

    @Autowired
    public AiChatService(ChatClient chatClient, 
                        @Value("${spring.ai.openai.model:gpt-3.5-turbo}") String model) {
        this.chatClient = chatClient;
        this.systemPrompt = """
            You are a helpful AI assistant. Answer questions concisely and accurately.
            If you don't know the answer, say you don't know.
            """.stripIndent();
    }

    public String generateResponse(String message) {
        // Create a system message with the prompt
        var systemMessage = new SystemPromptTemplate(systemPrompt)
            .createMessage();
        
        // Create a user message with the input
        var userMessage = new UserMessage(message);
        
        // Create a prompt with both messages
        var prompt = new Prompt(userMessage, systemMessage);
        
        // Get the AI response
        return chatClient.call(prompt).getResult().getOutput().getContent();
    }

    public Flux<String> streamResponse(String message) {
        // Create a system message with the prompt
        var systemMessage = new SystemPromptTemplate(systemPrompt)
            .createMessage();
        
        // Create a user message with the input
        var userMessage = new UserMessage(message);
        
        // Create a prompt with both messages
        var prompt = new Prompt(userMessage, systemMessage);
        
        // Stream the AI response
        return chatClient.stream(prompt)
            .map(response -> {
                if (response != null && response.getResult() != null && response.getResult().getOutput() != null) {
                    return response.getResult().getOutput().getContent();
                }
                return "";
            });
    }
}
