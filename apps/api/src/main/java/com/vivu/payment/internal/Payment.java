package com.vivu.payment.internal;

import com.vivu.payment.PaymentMethod;
import com.vivu.payment.ProductType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "payments")
class Payment {

    enum Status { PENDING, SUCCEEDED, FAILED, REFUND_PENDING, PARTIALLY_REFUNDED, REFUNDED }

    @Id
    private UUID id;
    @Enumerated(EnumType.STRING)
    private ProductType product;
    private UUID referenceId;
    private String referenceCode;
    private long amount;
    private String currency;
    @Enumerated(EnumType.STRING)
    private PaymentMethod method;
    @Enumerated(EnumType.STRING)
    private Status status;
    private String returnUrl;
    private String providerTxnId;
    private String failureReason;
    private long refundedAmount;
    private Instant createdAt;
    private Instant paidAt;
    @Version
    private long version;

    protected Payment() {
    }

    Payment(ProductType product, UUID referenceId, String referenceCode, long amount, PaymentMethod method,
            String returnUrl, Instant now) {
        this.id = UUID.randomUUID();
        this.product = product;
        this.referenceId = referenceId;
        this.referenceCode = referenceCode;
        this.amount = amount;
        this.currency = "VND";
        this.method = method;
        this.status = Status.PENDING;
        this.returnUrl = returnUrl;
        this.createdAt = now;
    }

    boolean isPending() { return status == Status.PENDING; }

    void markSucceeded(String providerTxnId, Instant now) {
        this.status = Status.SUCCEEDED;
        this.providerTxnId = providerTxnId;
        this.paidAt = now;
    }

    void markFailed(String reason) {
        this.status = Status.FAILED;
        this.failureReason = reason;
    }

    void recordRefund(long refundAmount, boolean settled) {
        this.refundedAmount += refundAmount;
        if (!settled) {
            this.status = Status.REFUND_PENDING;
        } else {
            this.status = refundedAmount >= amount ? Status.REFUNDED : Status.PARTIALLY_REFUNDED;
        }
    }

    UUID getId() { return id; }
    ProductType getProduct() { return product; }
    UUID getReferenceId() { return referenceId; }
    String getReferenceCode() { return referenceCode; }
    long getAmount() { return amount; }
    PaymentMethod getMethod() { return method; }
    Status getStatus() { return status; }
    String getReturnUrl() { return returnUrl; }
    long getRefundedAmount() { return refundedAmount; }
}
