package com.krd.ai.service;

import com.krd.ai.exception.ResourceNotFoundException;
import com.krd.ai.model.PasswordResetToken;
import com.krd.ai.entity.UserDtl;
import com.krd.ai.repository.PasswordResetTokenRepository;
import com.krd.ai.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/**
 * Service for handling password reset functionality
 */
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;

    /**
     * Creates a password reset token for the user with the given email
     * @param email The email of the user requesting a password reset
     * @throws ResourceNotFoundException if no user is found with the given email
     */
    @Transactional
    public void createPasswordResetTokenForUser(String email) {
        UserDtl user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        // Delete existing tokens for this user
        tokenRepository.deleteByUser(user);

        // Create new token
        String token = UUID.randomUUID().toString();
        PasswordResetToken resetToken = new PasswordResetToken(token, user);
        tokenRepository.save(resetToken);

        // Send email with reset link
        String resetLink = "http://your-frontend-url/reset-password/" + token;
        emailService.sendPasswordResetEmail(user.getEmail(), resetLink);
    }

    /**
     * Validates a password reset token
     * @param token The token to validate
     * @return true if the token is valid, false otherwise
     */
    @Transactional
    public boolean validatePasswordResetToken(String token) {
        Optional<PasswordResetToken> resetToken = tokenRepository.findByToken(token);
        if (resetToken.isEmpty()) {
            return false;
        }
        
        PasswordResetToken tokenObj = resetToken.get();
        if (tokenObj.isExpired()) {
            tokenRepository.delete(tokenObj);
            return false;
        }
        
        return true;
    }
    
    /**
     * Resets a user's password using a valid reset token
     * @param token The reset token
     * @param newPassword The new password to set
     * @throws ResourceNotFoundException if the token is invalid
     * @throws IllegalStateException if the token has expired
     */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken resetToken = tokenRepository.findByToken(token)
            .orElseThrow(() -> new ResourceNotFoundException("Invalid or expired token"));
            
        if (resetToken.isExpired()) {
            tokenRepository.delete(resetToken);
            throw new IllegalStateException("Token has expired");
        }
        
        UserDtl user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        
        // Delete the token after use
        tokenRepository.delete(resetToken);
    }
    public boolean isTokenValid(String token) {
        try {
            validatePasswordResetToken(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
