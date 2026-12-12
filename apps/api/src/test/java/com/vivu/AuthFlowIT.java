package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import com.vivu.support.ApiClient;
import com.vivu.support.IntegrationTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;

@IntegrationTest
class AuthFlowIT {

    @LocalServerPort
    int port;

    @Test
    void registerThenReadProfile() {
        ApiClient api = new ApiClient(port);
        String email = "it-" + UUID.randomUUID() + "@vivu.test";
        var reg = api.post("/api/v1/auth/register", null,
                Map.of("email", email, "password", "Matkhau123", "fullName", "Trần Đức Huy", "phone", "0987654321"));
        assertThat(reg.status()).as(reg.raw().body()).isEqualTo(201);
        var me = api.get("/api/v1/me", (String) reg.at("accessToken"));
        assertThat((String) me.at("email")).isEqualTo(email);
        assertThat(me.<java.util.List<String>>at("roles")).containsExactly("CUSTOMER");
    }

    @Test
    void reusingARotatedRefreshTokenRevokesTheWholeSession() {
        ApiClient api = new ApiClient(port);
        var login = api.post("/api/v1/auth/login", null, Map.of("email", "customer@vivu.test", "password", "Vivu@2026"));
        String first = login.at("refreshToken");

        var rotated = api.post("/api/v1/auth/refresh", null, Map.of("refreshToken", first));
        assertThat(rotated.status()).isEqualTo(200);
        String second = rotated.at("refreshToken");

        // An attacker replays the old token -> rejected, and the legitimate new token dies with it.
        assertThat(api.post("/api/v1/auth/refresh", null, Map.of("refreshToken", first)).status()).isEqualTo(401);
        assertThat(api.post("/api/v1/auth/refresh", null, Map.of("refreshToken", second)).status()).isEqualTo(401);
    }

    @Test
    void wrongPasswordIsRateLimited() {
        ApiClient api = new ApiClient(port);
        // Own throw-away account: the limiter state lives in Redis shared by all tests of this context.
        String email = "ratelimit-" + UUID.randomUUID() + "@vivu.test";
        api.post("/api/v1/auth/register", null, Map.of("email", email, "password", "Matkhau123", "fullName", "Rate Limit"));
        for (int i = 0; i < 5; i++) {
            assertThat(api.post("/api/v1/auth/login", null, Map.of("email", email, "password", "wrong-" + i)).status())
                    .isEqualTo(401);
        }
        var blocked = api.post("/api/v1/auth/login", null, Map.of("email", email, "password", "Matkhau123"));
        assertThat(blocked.status()).isEqualTo(429);
        assertThat((String) blocked.at("code")).isEqualTo("TOO_MANY_LOGIN_ATTEMPTS");
    }
}
