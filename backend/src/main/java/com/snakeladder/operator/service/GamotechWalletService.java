package com.snakeladder.operator.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.snakeladder.operator.dto.OperatorTransferRequest;
import com.snakeladder.operator.dto.OperatorWalletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Server-to-Server integration client for Gamotech Operations Seamless Wallet API.
 * Security rule: Browser clients NEVER call /api/v1/wallet/* directly; only this backend service
 * invokes operations using X-Internal-Key.
 */
@Slf4j
@Service
public class GamotechWalletService {

    private static final Pattern ERR_CODE_PATTERN = Pattern.compile("(ERR-\\d{4})");
    private static final int MAX_TRANSIENT_ATTEMPTS = 3;

    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;
    private final String operationsBaseUrl;
    private final String internalKey;

    public GamotechWalletService(
            ObjectMapper objectMapper,
            @Value("${app.gamotech.operations-base-url:https://operations.dpbossking.com}") String operationsBaseUrl,
            @Value("${app.gamotech.internal-key:}") String internalKey,
            @Value("${app.gamotech.connect-timeout-ms:4000}") int connectTimeoutMs,
            @Value("${app.gamotech.read-timeout-ms:6000}") int readTimeoutMs
    ) {
        this.objectMapper = objectMapper;
        this.operationsBaseUrl = normalizeBaseUrl(operationsBaseUrl);
        this.internalKey = internalKey != null ? internalKey.trim() : "";

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean isConfigured() {
        return internalKey != null && !internalKey.isBlank();
    }

    public OperatorWalletResponse fetchBalance(String token, String partnerCode) {
        if (!isConfigured()) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(false)
                    .message("Gamotech internal service key is not configured on backend")
                    .build();
        }
        if (isBlank(token) || isBlank(partnerCode)) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(true)
                    .errorCode("ERR-0011")
                    .message("ERR-0011: Missing session token or partner_code")
                    .sessionExpired(true)
                    .build();
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("partner_code", partnerCode.toUpperCase());

        return postWalletCall("/api/v1/wallet/balance", body, false);
    }

    public OperatorWalletResponse creditTransfer(OperatorTransferRequest req) {
        if (!isConfigured()) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(false)
                    .message("Gamotech internal service key is not configured on backend")
                    .build();
        }
        if (req == null || (isBlank(req.getToken()) && (isBlank(req.getPartnerCode()) || isBlank(req.getUserId())))) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(true)
                    .errorCode("ERR-0011")
                    .message("ERR-0011: Missing session identity for credit transfer")
                    .sessionExpired(true)
                    .build();
        }

        Map<String, Object> body = new LinkedHashMap<>();
        if (!isBlank(req.getToken())) {
            body.put("token", req.getToken());
        }
        if (!isBlank(req.getPartnerCode())) {
            body.put("partner_code", req.getPartnerCode().toUpperCase());
        }
        if (!isBlank(req.getUserId())) {
            body.put("user_id", req.getUserId());
        }
        body.put("gid", parseGidValue(req.getGid()));
        body.put("bet", req.getBet() != null ? req.getBet().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        body.put("win", req.getWin() != null ? req.getWin().setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
        body.put("game_type", !isBlank(req.getGameType()) ? req.getGameType() : (req.getTtype() == 2 ? "refund" : "spin"));
        body.put("tranid", req.getTranid());
        body.put("ttype", req.getTtype() == 2 ? 2 : 1);
        if (!isBlank(req.getRoundid())) {
            body.put("roundid", req.getRoundid());
        }
        if (!isBlank(req.getExtsess())) {
            body.put("extsess", req.getExtsess());
        }

        return postWalletCall("/api/v1/wallet/credit-transfer", body, true);
    }

    public OperatorWalletResponse refundBet(
            String token,
            String partnerCode,
            String gid,
            String userId,
            String extsess,
            BigDecimal betAmount,
            String roundId,
            String refundTranId
    ) {
        return creditTransfer(OperatorTransferRequest.builder()
                .token(token)
                .partnerCode(partnerCode)
                .gid(gid)
                .userId(userId)
                .extsess(extsess)
                .bet(betAmount)
                .win(BigDecimal.ZERO)
                .gameType("refund")
                .ttype(2)
                .roundid(roundId)
                .tranid(refundTranId)
                .build());
    }

    protected OperatorWalletResponse postWalletCall(
            String path,
            Map<String, Object> payload,
            boolean retryOnTransientFailure
    ) {
        String url = operationsBaseUrl + path;
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("X-Internal-Key", internalKey);

        int attempts = retryOnTransientFailure ? MAX_TRANSIENT_ATTEMPTS : 1;
        OperatorWalletResponse lastFailure = null;

        for (int attempt = 1; attempt <= attempts; attempt++) {
            try {
                HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, headers);
                ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.POST, entity, String.class);
                return parseOperatorEnvelope(response.getBody());
            } catch (HttpStatusCodeException ex) {
                int statusCode = ex.getStatusCode().value();
                OperatorWalletResponse parsed = parseOperatorEnvelope(ex.getResponseBodyAsString());
                if (parsed.getMessage() == null || parsed.getMessage().isBlank()) {
                    parsed.setMessage("Operator error (" + statusCode + ")");
                }
                boolean transientError = statusCode == 502 || statusCode == 503 || statusCode == 504
                        || "ERR-0020".equals(parsed.getErrorCode())
                        || "ERR-0021".equals(parsed.getErrorCode());
                if (transientError && attempt < attempts) {
                    log.warn("Transient Gamotech error ({}) on {} attempt {}/{}, retrying with same tranid",
                            statusCode, path, attempt, attempts);
                    sleepBackoff(attempt);
                    lastFailure = parsed;
                    continue;
                }
                return parsed;
            } catch (ResourceAccessException ex) {
                log.warn("Network timeout calling Gamotech {} attempt {}/{}: {}", path, attempt, attempts, ex.getMessage());
                lastFailure = OperatorWalletResponse.builder()
                        .status(false)
                        .configured(true)
                        .errorCode("ERR-0020")
                        .message("ERR-0020: Network timeout reaching operations service")
                        .build();
                if (attempt < attempts) {
                    sleepBackoff(attempt);
                }
            } catch (Exception ex) {
                log.error("Unexpected error calling Gamotech {}: {}", path, ex.getMessage());
                return OperatorWalletResponse.builder()
                        .status(false)
                        .configured(true)
                        .errorCode("ERR-0000")
                        .message(ex.getMessage() != null ? ex.getMessage() : "Operator wallet request failed")
                        .build();
            }
        }

        return lastFailure != null ? lastFailure : OperatorWalletResponse.builder()
                .status(false)
                .configured(true)
                .errorCode("ERR-0020")
                .message("Operator wallet request failed after retries")
                .build();
    }

    private OperatorWalletResponse parseOperatorEnvelope(String rawBody) {
        if (rawBody == null || rawBody.isBlank()) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(true)
                    .message("Empty response from operations service")
                    .build();
        }
        try {
            JsonNode root = objectMapper.readTree(rawBody);
            boolean ok = root.path("status").asBoolean(false);
            JsonNode messageNode = root.path("message");

            if (ok) {
                BigDecimal balance = parseBalanceNode(messageNode);
                return OperatorWalletResponse.builder()
                        .status(true)
                        .configured(true)
                        .balance(balance)
                        .message(balance != null ? balance.toPlainString() : messageNode.asText("OK"))
                        .sessionExpired(false)
                        .build();
            }

            String errMsg = messageNode.isMissingNode() || messageNode.isNull()
                    ? rawBody
                    : messageNode.asText("Operator rejected wallet call");
            String code = extractErrorCode(errMsg);
            boolean expired = "ERR-0011".equals(code) || "ERR-0012".equals(code) || "ERR-0013".equals(code);

            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(true)
                    .errorCode(code)
                    .message(errMsg)
                    .sessionExpired(expired)
                    .build();
        } catch (Exception e) {
            return OperatorWalletResponse.builder()
                    .status(false)
                    .configured(true)
                    .errorCode(extractErrorCode(rawBody))
                    .message(rawBody)
                    .build();
        }
    }

    private BigDecimal parseBalanceNode(JsonNode messageNode) {
        if (messageNode == null || messageNode.isMissingNode() || messageNode.isNull()) {
            return null;
        }
        if (messageNode.isNumber()) {
            return messageNode.decimalValue().setScale(2, RoundingMode.HALF_UP);
        }
        String text = messageNode.asText("").trim();
        try {
            return new BigDecimal(text).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private String extractErrorCode(String msg) {
        if (msg == null) return null;
        Matcher m = ERR_CODE_PATTERN.matcher(msg);
        return m.find() ? m.group(1) : null;
    }

    private Object parseGidValue(String gid) {
        if (gid == null || gid.isBlank()) {
            return 0;
        }
        String trimmed = gid.trim();
        try {
            return Integer.parseInt(trimmed);
        } catch (NumberFormatException ignored) {
            return trimmed;
        }
    }

    private String normalizeBaseUrl(String raw) {
        if (raw == null || raw.isBlank()) {
            return "https://operations.dpbossking.com";
        }
        return raw.replaceAll("/api/v1/?$", "").replaceAll("/+$", "");
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }

    private void sleepBackoff(int attempt) {
        try {
            Thread.sleep(250L * attempt);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
