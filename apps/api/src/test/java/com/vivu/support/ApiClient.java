package com.vivu.support;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import tools.jackson.databind.json.JsonMapper;

/** Minimal black-box HTTP client for integration tests: talks to the running app like a real front-end. */
public final class ApiClient {

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private final HttpClient http = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();
    private final String baseUrl;

    public ApiClient(int port) {
        this.baseUrl = "http://localhost:" + port;
    }

    public record Response(int status, Map<String, Object> body, HttpResponse<String> raw) {
        @SuppressWarnings("unchecked")
        public <T> T at(String path) {
            Object current = body;
            for (String key : path.split("\\.")) {
                if (current instanceof Map<?, ?> m) {
                    current = m.get(key);
                } else if (current instanceof java.util.List<?> l) {
                    current = l.get(Integer.parseInt(key));
                } else {
                    return null;
                }
            }
            return (T) current;
        }
    }

    /** Navigates a response whose top-level JSON is an array, e.g. {@code "0.roomTypes.0.id"}. */
    public <T> T get2(Response response, String path) {
        return response.at("root." + path);
    }

    public Response get(String path, String token) {
        return send(request(path, token).GET().build());
    }

    public Response post(String path, String token, Object body, String... headers) {
        HttpRequest.Builder b = request(path, token).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body == null ? "" : JSON.writeValueAsString(body)));
        for (int i = 0; i + 1 < headers.length; i += 2) {
            b.header(headers[i], headers[i + 1]);
        }
        return send(b.build());
    }

    public Response put(String path, String token, Object body) {
        return send(request(path, token).header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(JSON.writeValueAsString(body))).build());
    }

    public Response delete(String path, String token) {
        return send(request(path, token).DELETE().build());
    }

    public Response postForm(String path) {
        return send(request(path, null).POST(HttpRequest.BodyPublishers.noBody()).build());
    }

    public String login(String email, String password) {
        Response r = post("/api/v1/auth/login", null, Map.of("email", email, "password", password));
        if (r.status() != 200) {
            throw new IllegalStateException("Login failed: " + r.raw().body());
        }
        return r.at("accessToken");
    }

    private HttpRequest.Builder request(String path, String token) {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(baseUrl + path));
        if (token != null) {
            b.header("Authorization", "Bearer " + token);
        }
        return b;
    }

    @SuppressWarnings("unchecked")
    private Response send(HttpRequest req) {
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            String text = res.body();
            Map<String, Object> body;
            if (text == null || text.isBlank()) {
                body = Map.of();
            } else if (text.trim().startsWith("[")) {
                body = Map.of("root", JSON.readValue(text, java.util.List.class));
            } else if (text.trim().startsWith("{")) {
                body = JSON.readValue(text, Map.class);
            } else {
                body = Map.of();
            }
            return new Response(res.statusCode(), body, res);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
