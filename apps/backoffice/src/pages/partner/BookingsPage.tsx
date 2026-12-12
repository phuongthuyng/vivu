import { BookingTable } from '../../components/BookingTable'
import { api, unwrap } from '../../lib/session'

/** Figma E04 · Quản lý đặt phòng. */
export function PartnerBookingsPage() {
  return (
    <BookingTable
      scope="partner"
      fetcher={(query) =>
        api
          .GET('/api/v1/partner/bookings', {
            params: { query: { ...query, status: query.status as 'CONFIRMED' | undefined } },
          })
          .then(unwrap)
      }
    />
  )
}
