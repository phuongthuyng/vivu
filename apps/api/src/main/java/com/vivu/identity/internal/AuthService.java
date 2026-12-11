package com.vivu.identity.internal;

import com.vivu.identity.Role;
import com.vivu.shared.error.ApiException;
import java.time.Clock;
import java.time.Instant;
import java.util.EnumSet;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserAccountRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final LoginRateLimiter rateLimiter;
    private final SecurityProperties props;
    private final Clock clock;

    AuthService(UserAccountRepository users, RefreshTokenRepository refreshTokens, PasswordEncoder passwordEncoder,
                TokenService tokens, LoginRateLimiter rateLimiter, SecurityProperties props, Clock clock) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.rateLimiter = rateLimiter;
        this.props = props;
        this.clock = clock;
    }

    @Transactional
    AuthDtos.TokenResponse register(AuthDtos.RegisterRequest req) {
        if (users.existsByEmail(req.email())) {
            throw ApiException.conflict("EMAIL_ALREADY_REGISTERED", "Email này đã được đăng ký");
        }
        UserAccount user = users.save(new UserAccount(req.email(), req.phone(), req.fullName(),
                passwordEncoder.encode(req.password()), EnumSet.of(Role.CUSTOMER), clock.instant()));
        log.info("Registered user {}", user.getId());
        return issue(user, UUID.randomUUID());
    }

    @Transactional
    AuthDtos.TokenResponse login(AuthDtos.LoginRequest req) {
        rateLimiter.checkAllowed(req.email());
        UserAccount user = users.findByEmail(req.email())
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElse(null);
        if (user == null) {
            rateLimiter.recordFailure(req.email());
            // Same message for unknown email and wrong password: no account enumeration.
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng");
        }
        if (!user.isActive()) {
            throw ApiException.forbidden("ACCOUNT_LOCKED", "Tài khoản đã bị khoá, vui lòng liên hệ hỗ trợ");
        }
        rateLimiter.reset(req.email());
        return issue(user, UUID.randomUUID());
    }

    /**
     * Rotates the refresh token. Presenting an already-rotated token means it was stolen or replayed,
     * so the whole token family is revoked and the user must sign in again.
     */
    @Transactional(noRollbackFor = ApiException.class)
    AuthDtos.TokenResponse refresh(String rawToken) {
        Instant now = clock.instant();
        RefreshToken current = refreshTokens.findByTokenHash(TokenService.sha256(rawToken))
                .orElseThrow(AuthService::invalidRefreshToken);
        if (current.isRevoked()) {
            log.warn("Refresh token reuse detected for user {}; revoking family {}", current.getUserId(), current.getFamilyId());
            refreshTokens.revokeFamily(current.getFamilyId(), now);
            throw invalidRefreshToken();
        }
        if (current.isExpired(now)) {
            throw invalidRefreshToken();
        }
        UserAccount user = users.findById(current.getUserId()).filter(UserAccount::isActive)
                .orElseThrow(AuthService::invalidRefreshToken);
        current.revoke(now);
        return issue(user, current.getFamilyId());
    }

    @Transactional
    void logout(String rawToken) {
        refreshTokens.findByTokenHash(TokenService.sha256(rawToken))
                .ifPresent(t -> refreshTokens.revokeFamily(t.getFamilyId(), clock.instant()));
    }

    @Transactional(readOnly = true)
    AuthDtos.UserResponse me(UUID userId) {
        return users.findById(userId).map(AuthDtos.UserResponse::from)
                .orElseThrow(() -> ApiException.notFound("USER_NOT_FOUND", "Không tìm thấy người dùng"));
    }

    private AuthDtos.TokenResponse issue(UserAccount user, UUID familyId) {
        Instant now = clock.instant();
        String refresh = TokenService.newOpaqueToken();
        refreshTokens.save(new RefreshToken(user.getId(), familyId, TokenService.sha256(refresh),
                now.plus(props.jwt().refreshTokenTtl()), now));
        return new AuthDtos.TokenResponse(tokens.accessToken(user), refresh, "Bearer",
                tokens.accessTokenTtlSeconds(), AuthDtos.UserResponse.from(user));
    }

    private static ApiException invalidRefreshToken() {
        return ApiException.unauthorized("INVALID_REFRESH_TOKEN", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
    }
}
