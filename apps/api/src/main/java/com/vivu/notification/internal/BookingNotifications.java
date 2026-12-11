package com.vivu.notification.internal;

import com.vivu.booking.BookingCancelled;
import com.vivu.booking.BookingConfirmed;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component
class BookingNotifications {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final NotificationSender sender;

    BookingNotifications(NotificationSender sender) {
        this.sender = sender;
    }

    @ApplicationModuleListener
    void on(BookingConfirmed e) {
        sender.email(e.guestEmail(), "[Vivu] Xác nhận đặt phòng " + e.code(), """
                Xin chào %s,

                Đơn %s đã được xác nhận.
                %s – %s, %d phòng
                Nhận phòng: %s · Trả phòng: %s
                Tổng tiền: %s

                Chúc bạn có chuyến đi vui vẻ!
                Vivu – Đi muôn nơi, vui muôn kiểu
                """.formatted(e.guestName(), e.code(), e.propertyName(), e.roomTypeName(), e.rooms(),
                DATE.format(e.checkIn()), DATE.format(e.checkOut()), vnd(e.total())));
    }

    @ApplicationModuleListener
    void on(BookingCancelled e) {
        String refund = e.refundAmount() > 0
                ? "Số tiền hoàn: " + vnd(e.refundAmount()) + " (về phương thức thanh toán ban đầu trong 3–5 ngày làm việc)."
                : "Đơn chưa thanh toán nên không phát sinh hoàn tiền.";
        sender.email(e.guestEmail(), "[Vivu] Đơn " + e.code() + " đã được huỷ", """
                Xin chào %s,

                Đơn %s tại %s đã được huỷ.
                %s

                Vivu
                """.formatted(e.guestName(), e.code(), e.propertyName(), refund));
    }

    private static String vnd(long amount) {
        return NumberFormat.getInstance(Locale.of("vi", "VN")).format(amount) + "đ";
    }
}
