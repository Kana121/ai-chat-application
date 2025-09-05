package com.krd.ai.service;

public interface EmailService {
    void sendPasswordResetEmail(String to, String resetLink);
}
