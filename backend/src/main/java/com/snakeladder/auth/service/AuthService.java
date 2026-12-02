package com.snakeladder.auth.service;

import com.snakeladder.auth.dto.*;
import com.snakeladder.auth.exception.*;
import com.snakeladder.auth.security.UserPrincipal;
import com.snakeladder.user.entity.Player;
import com.snakeladder.user.entity.RefreshToken;
import com.snakeladder.user.repository.PlayerRepository;
import com.snakeladder.user.repository.RefreshTokenRepository;
import com.snakeladder.wallet.entity.Wallet;
import com.snakeladder.wallet.repository.WalletRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final PlayerRepository playerRepository;
    private final WalletRepository walletRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.jwt.cookie-secure:false}")
    private boolean cookieSecure;

    @Value("${app.jwt.cookie-same-site:Lax}")
    private String cookieSameSite;

    public static final String REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

    @Transactional
    public AuthResult register(RegisterRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new PasswordMismatchException();
        }

        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (playerRepository.existsByUsername(username)) {
            throw new UsernameAlreadyExistsException(username);
        }

        if (playerRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException(email);
        }

        Player player = Player.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .displayName(username)
                .avatarUrl("https://api.dicebear.com/7.x/bottts/svg?seed=" + username)
                .isGuest(false)
                .build();
        player = playerRepository.save(player);

        // Provision initial demo wallet
        Wallet wallet = Wallet.builder()
                .player(player)
                .playerId(player.getId())
                .availableBalance(new BigDecimal("500.00"))
                .reservedBalance(BigDecimal.ZERO)
                .build();
        wallet = walletRepository.save(wallet);

        return createAuthResult(player, wallet);
    }

    @Transactional
    public AuthResult login(LoginRequest request) {
        String identifier = request.getEmail().trim();

        Player player = playerRepository.findByEmail(identifier.toLowerCase())
                .or(() -> playerRepository.findByUsername(identifier))
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), player.getPasswordHash())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        Wallet wallet = walletRepository.findByPlayerId(player.getId())
                .orElseGet(() -> walletRepository.save(Wallet.builder()
                        .player(player)
                        .playerId(player.getId())
                        .availableBalance(new BigDecimal("500.00"))
                        .reservedBalance(BigDecimal.ZERO)
                        .build()));

        return createAuthResult(player, wallet);
    }

    @Transactional
    public AuthResult refreshToken(String refreshTokenValue) {
        if (refreshTokenValue == null || refreshTokenValue.isBlank()) {
            throw new InvalidTokenException("Refresh token is missing");
        }

        RefreshToken token = refreshTokenRepository.findByToken(refreshTokenValue)
                .orElseThrow(() -> new InvalidTokenException("Invalid refresh token"));

        // Reuse detection: If token is already revoked, an attacker or compromised client might be replaying it
        if (token.isRevoked()) {
            UUID pid = token.getPlayerId() != null ? token.getPlayerId() : (token.getPlayer() != null ? token.getPlayer().getId() : null);
            log.warn("Detected refresh token reuse for player ID: {}", pid);
            if (pid != null) {
                refreshTokenRepository.revokeAllByPlayerId(pid);
            }
            throw new InvalidTokenException("Refresh token has been revoked. Please log in again.");
        }

        if (token.isExpired()) {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
            throw new InvalidTokenException("Refresh token has expired. Please log in again.");
        }

        Player player = token.getPlayer() != null ? token.getPlayer() : (token.getPlayerId() != null ? playerRepository.findById(token.getPlayerId()).orElse(null) : null);
        if (player == null) {
            throw new InvalidTokenException("User associated with refresh token was not found");
        }

        // Rotate token: revoke current token and link to replacement
        String newRefreshTokenValue = jwtService.generateRefreshTokenValue();
        token.setRevoked(true);
        token.setReplacedBy(newRefreshTokenValue);
        refreshTokenRepository.save(token);

        RefreshToken newRefreshToken = RefreshToken.builder()
                .player(player)
                .playerId(player.getId())
                .token(newRefreshTokenValue)
                .revoked(false)
                .expiresAt(Instant.now().plusMillis(jwtService.getRefreshTokenExpirationMs()))
                .build();
        refreshTokenRepository.save(newRefreshToken);

        UserPrincipal principal = UserPrincipal.create(player);
        String accessToken = jwtService.generateAccessToken(principal);

        Wallet wallet = walletRepository.findByPlayerId(player.getId()).orElse(null);
        UserDto userDto = mapToUserDto(player, wallet);

        AuthResponse authResponse = AuthResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(jwtService.getAccessTokenExpirationSeconds())
                .user(userDto)
                .build();

        ResponseCookie cookie = createRefreshTokenCookie(newRefreshTokenValue, jwtService.getRefreshTokenExpirationMs() / 1000);
        return new AuthResult(authResponse, cookie);
    }

    @Transactional
    public ResponseCookie logout(String refreshTokenValue) {
        if (refreshTokenValue != null && !refreshTokenValue.isBlank()) {
            refreshTokenRepository.findByToken(refreshTokenValue).ifPresent(token -> {
                token.setRevoked(true);
                refreshTokenRepository.save(token);
            });
        }
        return createRefreshTokenCookie("", 0);
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(UUID playerId) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new InvalidCredentialsException("User not found"));
        Wallet wallet = walletRepository.findByPlayerId(playerId).orElse(null);
        return mapToUserDto(player, wallet);
    }

    private AuthResult createAuthResult(Player player, Wallet wallet) {
        UserPrincipal principal = UserPrincipal.create(player);
        String accessToken = jwtService.generateAccessToken(principal);
        String refreshTokenValue = jwtService.generateRefreshTokenValue();

        RefreshToken refreshToken = RefreshToken.builder()
                .player(player)
                .playerId(player.getId())
                .token(refreshTokenValue)
                .revoked(false)
                .expiresAt(Instant.now().plusMillis(jwtService.getRefreshTokenExpirationMs()))
                .build();
        refreshTokenRepository.save(refreshToken);

        UserDto userDto = mapToUserDto(player, wallet);

        AuthResponse authResponse = AuthResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(jwtService.getAccessTokenExpirationSeconds())
                .user(userDto)
                .build();

        ResponseCookie cookie = createRefreshTokenCookie(refreshTokenValue, jwtService.getRefreshTokenExpirationMs() / 1000);
        return new AuthResult(authResponse, cookie);
    }

    public ResponseCookie createRefreshTokenCookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(REFRESH_TOKEN_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite(cookieSameSite)
                .build();
    }

    private UserDto mapToUserDto(Player player, Wallet wallet) {
        return UserDto.builder()
                .id(player.getId())
                .username(player.getUsername())
                .email(player.getEmail())
                .displayName(player.getDisplayName())
                .avatarUrl(player.getAvatarUrl())
                .isGuest(player.isGuest())
                .isBot(player.isBot())
                .availableBalance(wallet != null ? wallet.getAvailableBalance() : BigDecimal.ZERO)
                .reservedBalance(wallet != null ? wallet.getReservedBalance() : BigDecimal.ZERO)
                .createdAt(player.getCreatedAt())
                .build();
    }
}

