package com.vivu.booking.internal;

import com.vivu.booking.BookingQueries;
import com.vivu.booking.BookingStatus;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaBookingQueries implements BookingQueries {

    private final BookingRepository bookings;

    JpaBookingQueries(BookingRepository bookings) {
        this.bookings = bookings;
    }

    @Override
    public Page search(Collection<UUID> propertyIds, BookingStatus status, String text, int page, int size) {
        if (propertyIds != null && propertyIds.isEmpty()) {
            return new Page(List.of(), page, size, 0);
        }
        Specification<Booking> spec = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (propertyIds != null) {
                where.add(root.get("propertyId").in(propertyIds));
            }
            if (status != null) {
                where.add(cb.equal(root.get("status"), status));
            }
            if (text != null && !text.isBlank()) {
                String like = "%" + text.trim().toLowerCase() + "%";
                where.add(cb.or(cb.like(cb.lower(root.get("code")), like), cb.like(cb.lower(root.get("guestName")), like)));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
        var result = bookings.findAll(spec, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return new Page(result.map(b -> new BookingSummary(b.getId(), b.getCode(), b.getStatus(), b.getPropertyId(),
                b.getPropertyName(), b.getRoomTypeName(), b.getCheckIn(), b.getCheckOut(), b.getRooms(), b.getGuests(),
                b.getGuestName(), b.getGuestPhone(), b.getTotal(), b.getRefundAmount(), b.getCreatedAt())).getContent(),
                page, size, result.getTotalElements());
    }
}
