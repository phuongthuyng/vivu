-- Demo bus and train timetable for the next 21 days. Operators are fictional; times are Vietnam local.
INSERT INTO transport_operators (id, name, kind, rating, review_count) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Phương Nam Limousine', 'BUS', 4.8, 2140),
  ('20000000-0000-0000-0000-000000000002', 'Cao Nguyên Xanh',      'BUS', 4.7, 986),
  ('20000000-0000-0000-0000-000000000003', 'Hoàng Gia Express',    'BUS', 4.6, 1502),
  ('20000000-0000-0000-0000-000000000004', 'Tây Bắc Sleeper',      'BUS', 4.5, 640),
  ('20000000-0000-0000-0000-000000000005', 'Liên vận Bắc Nam (mô phỏng)', 'TRAIN', 4.4, 3120);

-- Timetable template: one row per daily departure.
CREATE TEMP TABLE tt (operator UUID, kind TEXT, code TEXT, o_slug TEXT, o_city TEXT, o_station TEXT,
                      d_slug TEXT, d_city TEXT, d_station TEXT, dep TIME, minutes INT, vehicle TEXT, layout TEXT);
INSERT INTO tt VALUES
  ('20000000-0000-0000-0000-000000000001','BUS','PN-22','ho-chi-minh','TP.HCM','Bến xe Miền Đông mới','da-lat','Đà Lạt','VP 01 Bùi Thị Xuân','22:00',450,'Limousine giường nằm 22 phòng','LIMO22'),
  ('20000000-0000-0000-0000-000000000001','BUS','PN-08','ho-chi-minh','TP.HCM','Bến xe Miền Đông mới','da-lat','Đà Lạt','VP 01 Bùi Thị Xuân','08:00',450,'Limousine giường nằm 22 phòng','LIMO22'),
  ('20000000-0000-0000-0000-000000000002','BUS','CN-21','ho-chi-minh','TP.HCM','VP Quận 1 · 272 Đề Thám','da-lat','Đà Lạt','Bến xe liên tỉnh Đà Lạt','21:15',465,'Giường nằm 34 chỗ','SLEEPER34'),
  ('20000000-0000-0000-0000-000000000003','BUS','HG-23','ho-chi-minh','TP.HCM','Bến xe Miền Đông mới','da-lat','Đà Lạt','VP 12 Phan Bội Châu','23:30',450,'Limousine giường nằm 22 phòng','LIMO22'),
  ('20000000-0000-0000-0000-000000000004','BUS','TB-22','ha-noi','Hà Nội','Bến xe Mỹ Đình','sa-pa','Sa Pa','Bến xe Sa Pa','22:00',330,'Giường nằm 34 chỗ','SLEEPER34'),
  ('20000000-0000-0000-0000-000000000004','BUS','TB-07','ha-noi','Hà Nội','VP 12 Hàng Bè','sa-pa','Sa Pa','Bến xe Sa Pa','07:00',330,'Limousine giường nằm 22 phòng','LIMO22'),
  ('20000000-0000-0000-0000-000000000005','TRAIN','SE3','ho-chi-minh','TP.HCM','Ga Sài Gòn','nha-trang','Nha Trang','Ga Nha Trang','19:25',795,'Tàu Thống Nhất','TRAIN'),
  ('20000000-0000-0000-0000-000000000005','TRAIN','SNT2','ho-chi-minh','TP.HCM','Ga Sài Gòn','nha-trang','Nha Trang','Ga Nha Trang','20:30',565,'Tàu chất lượng cao','TRAIN'),
  ('20000000-0000-0000-0000-000000000005','TRAIN','SE1','ha-noi','Hà Nội','Ga Hà Nội','da-nang','Đà Nẵng','Ga Đà Nẵng','21:55',960,'Tàu Thống Nhất','TRAIN');

INSERT INTO transport_trips (id, operator_id, kind, code, origin_slug, origin_city, origin_station, destination_slug,
                             destination_city, destination_station, departs_at, arrives_at, vehicle)
SELECT gen_random_uuid(), t.operator, t.kind, t.code, t.o_slug, t.o_city, t.o_station, t.d_slug, t.d_city, t.d_station,
       ((d::date + t.dep) AT TIME ZONE 'Asia/Ho_Chi_Minh'),
       ((d::date + t.dep) AT TIME ZONE 'Asia/Ho_Chi_Minh') + make_interval(mins => t.minutes),
       t.vehicle
FROM tt t CROSS JOIN generate_series(current_date, current_date + 20, interval '1 day') d;

-- Seat layouts. Prices are per seat in VND.
CREATE TEMP TABLE layout (layout TEXT, seat_no TEXT, section TEXT, seat_class TEXT, position INT, price BIGINT);
INSERT INTO layout
SELECT 'LIMO22', (CASE WHEN n <= 11 THEN 'A' ELSE 'B' END) || lpad(((n - 1) % 11 + 1)::text, 2, '0'),
       CASE WHEN n <= 11 THEN 'Tầng dưới' ELSE 'Tầng trên' END, 'Phòng nằm', n, CASE WHEN n <= 11 THEN 380000 ELSE 350000 END
FROM generate_series(1, 22) n
UNION ALL
SELECT 'SLEEPER34', (CASE WHEN n <= 17 THEN 'A' ELSE 'B' END) || lpad(((n - 1) % 17 + 1)::text, 2, '0'),
       CASE WHEN n <= 17 THEN 'Tầng dưới' ELSE 'Tầng trên' END, 'Giường nằm', n, CASE WHEN n <= 17 THEN 300000 ELSE 280000 END
FROM generate_series(1, 34) n
UNION ALL
SELECT 'TRAIN', 'T1-' || lpad(n::text, 2, '0'), 'Toa 1', 'Ngồi mềm điều hoà', n, 495000 FROM generate_series(1, 32) n
UNION ALL
SELECT 'TRAIN', 'T2-' || lpad(n::text, 2, '0'), 'Toa 2', 'Nằm khoang 6', 100 + n, 720000 FROM generate_series(1, 24) n
UNION ALL
SELECT 'TRAIN', 'T3-' || lpad(n::text, 2, '0'), 'Toa 3', 'Nằm khoang 4', 200 + n, 890000 FROM generate_series(1, 16) n;

INSERT INTO transport_seats (trip_id, seat_no, section, seat_class, position, price)
SELECT tr.id, l.seat_no, l.section, l.seat_class, l.position,
       -- Friday/Saturday departures and the holiday peak cost a bit more.
       (l.price * CASE WHEN extract(isodow FROM tr.departs_at AT TIME ZONE 'Asia/Ho_Chi_Minh') IN (5, 6) THEN 1.15 ELSE 1 END / 1000)::bigint * 1000
FROM transport_trips tr
JOIN tt t ON t.code = tr.code AND t.o_slug = tr.origin_slug
JOIN layout l ON l.layout = t.layout;

DROP TABLE tt;
DROP TABLE layout;
