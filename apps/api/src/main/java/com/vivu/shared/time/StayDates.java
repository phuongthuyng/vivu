package com.vivu.shared.time;

import com.vivu.shared.error.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/** A validated check-in / check-out pair. Dates are local to Vietnam (Asia/Ho_Chi_Minh). */
public record StayDates(LocalDate checkIn, LocalDate checkOut) {

    public static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final int MAX_NIGHTS = 30;

    public static StayDates of(LocalDate checkIn, LocalDate checkOut, Clock clock) {
        if (checkIn == null || checkOut == null) {
            throw ApiException.badRequest("INVALID_DATES", "Vui lòng chọn ngày nhận và trả phòng");
        }
        LocalDate today = LocalDate.now(clock.withZone(VIETNAM));
        if (checkIn.isBefore(today)) {
            throw ApiException.badRequest("INVALID_DATES", "Ngày nhận phòng không được ở quá khứ");
        }
        if (!checkOut.isAfter(checkIn)) {
            throw ApiException.badRequest("INVALID_DATES", "Ngày trả phòng phải sau ngày nhận phòng");
        }
        if (ChronoUnit.DAYS.between(checkIn, checkOut) > MAX_NIGHTS) {
            throw ApiException.badRequest("INVALID_DATES", "Chỉ đặt tối đa " + MAX_NIGHTS + " đêm mỗi lần");
        }
        return new StayDates(checkIn, checkOut);
    }

    public int nights() {
        return (int) ChronoUnit.DAYS.between(checkIn, checkOut);
    }
}
