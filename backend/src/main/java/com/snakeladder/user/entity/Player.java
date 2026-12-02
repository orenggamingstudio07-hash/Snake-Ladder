package com.snakeladder.user.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;
import java.util.UUID;

@Document(collection = "players")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@ToString(exclude = {"passwordHash"})
public class Player {

    @Id
    @EqualsAndHashCode.Include
    @Builder.Default
    private UUID id = UUID.randomUUID();

    @NotBlank
    @Size(min = 3, max = 50)
    @Indexed(unique = true)
    @Field("username")
    private String username;

    @Email
    @Size(max = 100)
    @Indexed(unique = true)
    @Field("email")
    private String email;

    @JsonIgnore
    @Field("password_hash")
    private String passwordHash;

    @Size(max = 50)
    @Field("display_name")
    private String displayName;

    @Field("avatar_url")
    private String avatarUrl;

    @Builder.Default
    @Field("is_guest")
    private boolean isGuest = false;

    @Builder.Default
    @Field("is_bot")
    private boolean isBot = false;

    @CreatedDate
    @Builder.Default
    @Field("created_at")
    private Instant createdAt = Instant.now();

    @LastModifiedDate
    @Builder.Default
    @Field("updated_at")
    private Instant updatedAt = Instant.now();
}
