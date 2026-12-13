package com.vivu.promotion.internal;

import com.vivu.promotion.PromotionApi;
import com.vivu.shared.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/vouchers")
@Tag(name = "Vouchers")
class VoucherController {

    private final VoucherService vouchers;

    VoucherController(VoucherService vouchers) {
        this.vouchers = vouchers;
    }

    record VoucherView(String code, String title, String description, String product, String discountType,
                       long discountValue, Long maxDiscount, long minOrder, Instant validTo) {
    }

    @GetMapping
    @Operation(summary = "Currently valid public vouchers (Figma 48 · Ví voucher, W14 · Ưu đãi)")
    List<VoucherView> active() {
        return vouchers.active().stream().map(v -> new VoucherView(v.code(), v.title(), v.description(), v.product(),
                v.discountType(), v.discountValue(), v.maxDiscount(), v.minOrder(), v.validTo())).toList();
    }

    @GetMapping("/quote")
    @Operation(summary = "Check a code for an amount and get the discount (does not use the code)")
    PromotionApi.VoucherQuote quote(@RequestParam String code, @RequestParam(defaultValue = "HOTEL") String product,
                             @RequestParam long amount) {
        return vouchers.quote(code, CurrentUser.id(), product, amount);
    }
}
