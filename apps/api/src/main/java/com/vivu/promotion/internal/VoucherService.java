package com.vivu.promotion.internal;

import com.vivu.promotion.PromotionApi;
import com.vivu.shared.error.ApiException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
class VoucherService implements PromotionApi {

    record Voucher(String code, String title, String description, String product, String discountType, long discountValue,
                   Long maxDiscount, long minOrder, Instant validFrom, Instant validTo, int usageLimit, int usedCount,
                   boolean active) {
        long discountFor(long amount) {
            long d = "PERCENT".equals(discountType) ? amount * discountValue / 100 : discountValue;
            if (maxDiscount != null) {
                d = Math.min(d, maxDiscount);
            }
            return Math.min(d, amount);
        }
    }

    private final JdbcClient jdbc;
    private final Clock clock;

    VoucherService(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    List<Voucher> active() {
        return jdbc.sql("""
                        SELECT * FROM vouchers WHERE active AND valid_from <= :now AND valid_to > :now
                          AND used_count < usage_limit ORDER BY discount_value DESC
                        """)
                .param("now", Timestamp.from(clock.instant())).query(VoucherService::map).list();
    }

    @Override
    @Transactional(readOnly = true)
    public VoucherQuote quote(String code, UUID userId, String product, long amount) {
        Voucher v = find(code, false);
        validate(v, userId, product, amount);
        return new VoucherQuote(v.code(), v.title(), v.discountFor(amount));
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public VoucherQuote redeem(String code, UUID userId, String product, long amount, UUID referenceId) {
        Voucher v = find(code, true);   // row lock: concurrent redemptions of the same code queue up
        validate(v, userId, product, amount);
        long discount = v.discountFor(amount);
        jdbc.sql("UPDATE vouchers SET used_count = used_count + 1 WHERE code = :c").param("c", v.code()).update();
        jdbc.sql("""
                        INSERT INTO voucher_redemptions (id, code, user_id, reference_id, discount, created_at)
                        VALUES (:id, :c, :u, :ref, :d, :now)
                        """)
                .param("id", UUID.randomUUID()).param("c", v.code()).param("u", userId).param("ref", referenceId)
                .param("d", discount).param("now", Timestamp.from(clock.instant())).update();
        return new VoucherQuote(v.code(), v.title(), discount);
    }

    @Override
    @Transactional
    public void release(UUID referenceId) {
        jdbc.sql("DELETE FROM voucher_redemptions WHERE reference_id = :ref RETURNING code")
                .param("ref", referenceId).query(String.class).optional()
                .ifPresent(code -> jdbc.sql("UPDATE vouchers SET used_count = used_count - 1 WHERE code = :c AND used_count > 0")
                        .param("c", code).update());
    }

    private Voucher find(String code, boolean lock) {
        String normalized = code == null ? "" : code.trim().toUpperCase();
        return jdbc.sql("SELECT * FROM vouchers WHERE code = :c" + (lock ? " FOR UPDATE" : ""))
                .param("c", normalized).query(VoucherService::map).optional()
                .orElseThrow(() -> ApiException.notFound("VOUCHER_NOT_FOUND", "Mã giảm giá không tồn tại"));
    }

    private void validate(Voucher v, UUID userId, String product, long amount) {
        Instant now = clock.instant();
        if (!v.active() || now.isBefore(v.validFrom()) || !now.isBefore(v.validTo())) {
            throw error("VOUCHER_EXPIRED", "Mã giảm giá đã hết hạn", v);
        }
        if (!"ALL".equals(v.product()) && !v.product().equals(product)) {
            throw error("VOUCHER_NOT_APPLICABLE", "Mã không áp dụng cho dịch vụ này", v);
        }
        if (amount < v.minOrder()) {
            throw error("VOUCHER_MIN_ORDER", "Đơn tối thiểu " + String.format("%,d", v.minOrder()).replace(',', '.') + "đ để dùng mã", v);
        }
        if (v.usedCount() >= v.usageLimit()) {
            throw error("VOUCHER_EXHAUSTED", "Mã giảm giá đã hết lượt sử dụng", v);
        }
        Integer used = jdbc.sql("SELECT count(*) FROM voucher_redemptions WHERE code = :c AND user_id = :u")
                .param("c", v.code()).param("u", userId).query(Integer.class).single();
        if (used > 0) {
            throw error("VOUCHER_ALREADY_USED", "Bạn đã dùng mã này rồi", v);
        }
    }

    private static ApiException error(String code, String message, Voucher v) {
        return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, code, message, Map.of("voucher", v.code()));
    }

    private static Voucher map(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        long max = rs.getLong("max_discount");
        return new Voucher(rs.getString("code"), rs.getString("title"), rs.getString("description"), rs.getString("product"),
                rs.getString("discount_type"), rs.getLong("discount_value"), rs.wasNull() ? null : max, rs.getLong("min_order"),
                rs.getTimestamp("valid_from").toInstant(), rs.getTimestamp("valid_to").toInstant(), rs.getInt("usage_limit"),
                rs.getInt("used_count"), rs.getBoolean("active"));
    }
}
