package com.snakeladder.admin.service;

import com.snakeladder.admin.entity.PlatformSettings;
import com.snakeladder.admin.repository.PlatformSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class PlatformSettingsService {

    private final PlatformSettingsRepository repository;

    @Value("${app.game.commission-rate:0.05}")
    private BigDecimal defaultCommissionRate;

    private volatile BigDecimal cachedCommissionRate;

    public BigDecimal getCommissionRate() {
        BigDecimal cached = this.cachedCommissionRate;
        if (cached != null) {
            return cached;
        }
        BigDecimal loaded = repository.findById(PlatformSettings.DEFAULT_ID)
                .map(PlatformSettings::getCommissionRate)
                .filter(r -> r != null && r.compareTo(BigDecimal.ZERO) >= 0 && r.compareTo(new BigDecimal("0.50")) <= 0)
                .orElseGet(() -> defaultCommissionRate != null
                        ? defaultCommissionRate
                        : new BigDecimal("0.05"));
        loaded = loaded.setScale(4, RoundingMode.HALF_UP);
        this.cachedCommissionRate = loaded;
        return loaded;
    }

    public BigDecimal updateCommissionRate(BigDecimal newRate) {
        if (newRate == null || newRate.compareTo(BigDecimal.ZERO) < 0 || newRate.compareTo(new BigDecimal("0.50")) > 0) {
            throw new IllegalArgumentException("Commission rate must be between 0% and 50% (0.00 to 0.50)");
        }
        BigDecimal normalized = newRate.setScale(4, RoundingMode.HALF_UP);
        PlatformSettings settings = repository.findById(PlatformSettings.DEFAULT_ID)
                .orElseGet(() -> PlatformSettings.builder().id(PlatformSettings.DEFAULT_ID).build());
        settings.setCommissionRate(normalized);
        settings.setUpdatedAt(Instant.now());
        repository.save(settings);
        this.cachedCommissionRate = normalized;
        return normalized;
    }
}
