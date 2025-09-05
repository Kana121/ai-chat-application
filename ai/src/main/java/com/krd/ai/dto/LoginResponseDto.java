package com.krd.ai.dto;

public record LoginResponseDto(String message, UserDto user, String jwtToken) {
}