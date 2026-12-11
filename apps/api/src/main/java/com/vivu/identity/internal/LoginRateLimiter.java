package com.vivu.identity.internal;

import com.vivu.shared.error.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Brute-force protection: at most N failed logins per account per window, counted in Redis.
 * Fails open if Redis is unavailable so an infrastructure hiccup never locks everyone out.
 */
@Component
class LoginRateLimiter {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimiter.class);

    private final StringRedisTemplate redis;
    private final SecurityProperties.LoginRateLimit limit;

    LoginRateLimiter(StringRedisTemplate redis, SecurityProperties props) {
        this.redis = redis;
        this.limit = props.loginRateLimit();
    }

    void checkAllowed(String email) {
        try {
            String value = redis.opsForValue().get(key(email));
            if (value != null && Integer.parseInt(value) >= limit.maxAttempts()) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_LOGIN_ATTEMPTS",
                        "Bạn đã nhập sai quá nhiều lần, vui lòng thử lại sau " + limit.window().toMinutes() + " phút");
            }
        } catch (DataAccessException e) {
            log.warn("Rate limiter unavailable, allowing login attempt: {}", e.getMessage());
        }
    }

    void recordFailure(String email) {
        try {
            Long count = redis.opsForValue().increment(key(email));
            if (count != null && count == 1L) {
                redis.expire(key(email), limit.window());
            }
        } catch (DataAccessException e) {
            log.warn("Rate limiter unavailable, failure not recorded: {}", e.getMessage());
        }
    }

    void reset(String email) {
        try {
            redis.delete(key(email));
        } catch (DataAccessException e) {
            log.warn("Rate limiter unavailable, reset skipped: {}", e.getMessage());
        }
    }

    private static String key(String email) {
        return "login-failures:" + email.trim().toLowerCase();
    }
}
