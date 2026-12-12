package com.vivu.notification.internal;

import com.vivu.booking.BookingCancelled;
import com.vivu.booking.BookingConfirmed;
import com.vivu.flight.FlightTicketed;
import com.vivu.transport.TicketConfirmed;
import com.vivu.transport.TransportKind;
import java.time.ZoneId;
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

    @ApplicationModuleListener
    void on(TicketConfirmed e) {
        sender.email(e.passengerEmail(), "[Vivu] Vé " + (e.kind() == TransportKind.BUS ? "xe khách " : "tàu ") + e.code(), """
                Xin chào %s,

                Vé %s đã được xác nhận.
                %s · %s
                %s
                Khởi hành: %s · Ghế: %s
                Tổng tiền: %s

                Vui lòng có mặt trước giờ khởi hành 30 phút. Vivu
                """.formatted(e.passengerName(), e.code(), e.operatorName(), e.tripCode(), e.route(),
                TIME.format(e.departsAt().atZone(VN)), String.join(", ", e.seats()), vnd(e.total())));
    }

    @ApplicationModuleListener
    void on(FlightTicketed e) {
        sender.email(e.contactEmail(), "[Vivu] Vé điện tử " + e.code() + " · PNR " + e.pnr(), """
                Vé máy bay đã được xuất.
                %s %s · %s → %s · %s
                Mã đặt chỗ (PNR): %s
                Hành khách / số vé: %s
                Tổng tiền: %s

                Vivu
                """.formatted(e.airline(), e.flightNumber(), e.origin(), e.destination(), TIME.format(e.departsAt().atZone(VN)),
                e.pnr(), zip(e.passengers(), e.ticketNumbers()), vnd(e.total())));
    }

    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    private static String zip(java.util.List<String> names, java.util.List<String> tickets) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < names.size(); i++) {
            sb.append(names.get(i)).append(" (").append(i < tickets.size() ? tickets.get(i) : "?").append(") ");
        }
        return sb.toString().trim();
    }

    private static String vnd(long amount) {
        return NumberFormat.getInstance(Locale.of("vi", "VN")).format(amount) + "đ";
    }
}
