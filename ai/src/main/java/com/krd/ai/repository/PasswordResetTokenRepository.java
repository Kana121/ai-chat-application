package com.krd.ai.repository;

import com.krd.ai.entity.UserDtl;
import com.krd.ai.model.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    Optional<PasswordResetToken> findByToken(String token);
    Optional<PasswordResetToken> findByUser(UserDtl user);
    void deleteByUser(UserDtl user);
}
