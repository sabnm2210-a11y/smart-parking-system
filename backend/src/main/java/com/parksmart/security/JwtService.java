package com.parksmart.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();

    private final ObjectMapper objectMapper;
    private final byte[] secretKeyBytes;
    private final long expirationMs;
    private final Map<String, Long> revokedTokens = new ConcurrentHashMap<>();

    public JwtService(
            ObjectMapper objectMapper,
            @Value("${app.jwt.secret:}") String configuredSecret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        this.objectMapper = objectMapper;
        this.expirationMs = expirationMs;
        this.secretKeyBytes = resolveSecretKeyBytes(configuredSecret);
    }

    public String generateToken(String subjectEmail, String role, Long principalId) {
        long nowSec = Instant.now().getEpochSecond();
        long expSec = nowSec + Math.max(60L, expirationMs / 1000L);

        Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", subjectEmail);
        payload.put("role", role);
        payload.put("uid", principalId);
        payload.put("jti", UUID.randomUUID().toString());
        payload.put("iat", nowSec);
        payload.put("exp", expSec);

        try {
            String encodedHeader = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(header));
            String encodedPayload = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = URL_ENCODER.encodeToString(sign(signingInput));
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate JWT token.", ex);
        }
    }

    public JwtClaims parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 3) {
            return null;
        }

        try {
            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSig = sign(signingInput);
            byte[] actualSig = URL_DECODER.decode(parts[2]);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) {
                return null;
            }

            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});

            String subject = asString(claims.get("sub"));
            String role = asString(claims.get("role"));
            String jti = asString(claims.get("jti"));
            Long exp = asLong(claims.get("exp"));
            Long uid = asLong(claims.get("uid"));

            long nowSec = Instant.now().getEpochSecond();
            if (subject == null || role == null || jti == null || exp == null || exp <= nowSec) {
                return null;
            }

            pruneExpiredRevocations(nowSec);
            if (revokedTokens.containsKey(jti)) {
                return null;
            }

            return new JwtClaims(subject, role, uid, jti, exp);
        } catch (Exception ex) {
            return null;
        }
    }

    public void revokeToken(String token) {
        JwtClaims claims = parseAndValidate(token);
        if (claims != null && claims.jti() != null) {
            revokedTokens.put(claims.jti(), claims.exp());
        }
    }

    private byte[] sign(String signingInput) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALGORITHM);
        mac.init(new SecretKeySpec(secretKeyBytes, HMAC_ALGORITHM));
        return mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] resolveSecretKeyBytes(String configuredSecret) {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            try {
                return MessageDigest.getInstance("SHA-256")
                        .digest(configuredSecret.trim().getBytes(StandardCharsets.UTF_8));
            } catch (Exception ex) {
                throw new IllegalStateException("Failed to initialize JWT signing key.", ex);
            }
        }
        byte[] generated = new byte[32];
        new SecureRandom().nextBytes(generated);
        return generated;
    }

    private void pruneExpiredRevocations(long nowSec) {
        revokedTokens.entrySet().removeIf(entry -> entry.getValue() <= nowSec);
    }

    private String asString(Object value) {
        return value != null ? String.valueOf(value) : null;
    }

    private Long asLong(Object value) {
        if (value instanceof Number num) {
            return num.longValue();
        }
        return null;
    }

    public record JwtClaims(String subject, String role, Long userId, String jti, long exp) {
    }
}
