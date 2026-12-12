import { BookingTable } from '../../components/BookingTable'
import { api, unwrap } from '../../lib/session'

/** Figma A06 · Đơn đặt chỗ: every booking on the platform. */
export function AdminBookingsPage() {
  return (
    <BookingTable
      scope="admin"
      showProperty
      fetcher={(query) =>
        api
          .GET('/api/v1/admin/bookings', { params: { query: { ...query, status: query.status as 'CONFIRMED' | undefined } } })
          .then(unwrap)
      }
    />
  )
}
