package com.krd.ai.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.krd.ai.entity.UserDtl;

public interface UserRepository extends JpaRepository<UserDtl, Long> {
    Optional<UserDtl> findByEmail(String email);
    
    @Query("SELECT DISTINCT u FROM UserDtl u LEFT JOIN FETCH u.roles WHERE u.email = :email")
    Optional<UserDtl> findByEmailWithRoles(@Param("email") String email);
    
    @Query("SELECT DISTINCT u FROM UserDtl u LEFT JOIN FETCH u.roles WHERE u.email = :email OR u.mobileNumber = :mobileNumber")
    Optional<UserDtl> findByEmailOrMobileNumberWithRoles(@Param("email") String email, @Param("mobileNumber") String mobileNumber);
    
    Optional<UserDtl> findByEmailOrMobileNumber(String email, String mobileNumber);
}
