package com.vivu.identity.internal;

import com.vivu.identity.Role;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "users")
class UserAccount {

    enum Status { ACTIVE, LOCKED }

    @Id
    private UUID id;
    private String email;
    private String phone;
    private String fullName;
    private String passwordHash;
    @Enumerated(EnumType.STRING)
    private Status status;
    private Instant createdAt;
    @Version
    private long version;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role")
    @Enumerated(EnumType.STRING)
    private Set<Role> roles = EnumSet.noneOf(Role.class);

    protected UserAccount() {
    }

    UserAccount(String email, String phone, String fullName, String passwordHash, Set<Role> roles, Instant now) {
        this.id = UUID.randomUUID();
        this.email = email.trim().toLowerCase();
        this.phone = phone;
        this.fullName = fullName.trim();
        this.passwordHash = passwordHash;
        this.status = Status.ACTIVE;
        this.roles = EnumSet.copyOf(roles);
        this.createdAt = now;
    }

    boolean isActive() {
        return status == Status.ACTIVE;
    }

    UUID getId() { return id; }
    String getEmail() { return email; }
    String getPhone() { return phone; }
    String getFullName() { return fullName; }
    String getPasswordHash() { return passwordHash; }
    Set<Role> getRoles() { return roles; }
}
