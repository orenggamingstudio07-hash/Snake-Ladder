package com.snakeladder.admin.entity;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "platform_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlatformSettings {

    public static final String DEFAULT_ID = "default";

    @Id
    @Builder.Default
    private String id = DEFAULT_ID;

    @Field("commission_rate")
    private BigDecimal commissionRate;

    @Field("updated_at")
    private Instant updatedAt;
}
