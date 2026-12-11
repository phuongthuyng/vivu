package com.vivu.identity.internal;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

final class AuthDtos {

    private AuthDtos() {
    }

    record RegisterRequest(
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 8, max = 72, message = "Mật khẩu cần từ 8 đến 72 ký tự")
            @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Mật khẩu cần có cả chữ và số") String password,
            @NotBlank @Size(max = 120) String fullName,
            @Pattern(regexp = "^0\\d{9}$", message = "Số điện thoại không hợp lệ") String phone) {
    }

    record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
    }

    record RefreshRequest(@NotBlank String refreshToken) {
    }

    record TokenResponse(String accessToken, String refreshToken, String tokenType, long expiresIn, UserResponse user) {
    }

    record UserResponse(UUID id, String email, String fullName, String phone, List<String> roles) {
        static UserResponse from(UserAccount u) {
            return new UserResponse(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), TokenService.roleNames(u));
        }
    }
}
