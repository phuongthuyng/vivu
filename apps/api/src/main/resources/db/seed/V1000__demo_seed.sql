-- Demo data for local development and the public demo (profile "dev" only).
-- All accounts use the demo-only password: Vivu@2026  (never reuse outside the demo).

INSERT INTO users (id, email, phone, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'admin@vivu.test',    '0900000001', 'Hoàng Thảo',       crypt('Vivu@2026', gen_salt('bf', 10))),
  ('00000000-0000-0000-0000-00000000a002', 'partner@vivu.test',  '0900000002', 'Lê Thị Hạnh',      crypt('Vivu@2026', gen_salt('bf', 10))),
  ('00000000-0000-0000-0000-00000000a003', 'customer@vivu.test', '0900000003', 'Nguyễn Minh Anh',  crypt('Vivu@2026', gen_salt('bf', 10)));

INSERT INTO user_roles (user_id, role) VALUES
  ('00000000-0000-0000-0000-00000000a001', 'ADMIN'),
  ('00000000-0000-0000-0000-00000000a002', 'PARTNER'),
  ('00000000-0000-0000-0000-00000000a002', 'CUSTOMER'),
  ('00000000-0000-0000-0000-00000000a003', 'CUSTOMER');

INSERT INTO cities (id, slug, name, region) VALUES
  (gen_random_uuid(), 'da-lat',      'Đà Lạt',      'Tây Nguyên'),
  (gen_random_uuid(), 'phu-quoc',    'Phú Quốc',    'Đồng bằng sông Cửu Long'),
  (gen_random_uuid(), 'hoi-an',      'Hội An',      'Duyên hải miền Trung'),
  (gen_random_uuid(), 'da-nang',     'Đà Nẵng',     'Duyên hải miền Trung'),
  (gen_random_uuid(), 'ha-noi',      'Hà Nội',      'Đồng bằng sông Hồng'),
  (gen_random_uuid(), 'sa-pa',       'Sa Pa',       'Tây Bắc'),
  (gen_random_uuid(), 'nha-trang',   'Nha Trang',   'Duyên hải miền Trung'),
  (gen_random_uuid(), 'ha-long',     'Hạ Long',     'Đông Bắc');

-- Properties. The partner account owns the first two (used by the Extranet demo).
INSERT INTO properties (id, slug, name, city_id, owner_id, property_type, star_rating, address, description,
                        latitude, longitude, cover_image, review_score, review_count, free_cancellation_hours)
SELECT p.id::uuid, p.slug, p.name, c.id, p.owner::uuid, p.ptype, p.stars, p.address, p.description,
       p.lat, p.lng, p.cover, p.score, p.reviews, p.free_cancel
FROM (VALUES
  ('10000000-0000-0000-0000-000000000001', 'terracotta-hotel-resort-da-lat', 'Terracotta Hotel & Resort Đà Lạt', 'da-lat',
   '00000000-0000-0000-0000-00000000a002', 'RESORT', 4, 'Phân khu 7.9, Hồ Tuyền Lâm, Đà Lạt',
   'Khu nghỉ dưỡng bên hồ Tuyền Lâm giữa rừng thông, có hồ bơi nước ấm và spa.', 11.8925, 108.4291, 'da-lat', 4.8, 1248, 48),
  ('10000000-0000-0000-0000-000000000002', 'dalat-pine-hill-resort', 'Dalat Pine Hill Resort', 'da-lat',
   '00000000-0000-0000-0000-00000000a002', 'RESORT', 4, '12 Đường Đồi Thông, Phường 4, Đà Lạt',
   'Bungalow trên đồi thông, cách chợ Đà Lạt 10 phút lái xe.', 11.9241, 108.4419, 'da-lat', 4.7, 856, 24),
  ('10000000-0000-0000-0000-000000000003', 'sunset-bay-phu-quoc', 'Sunset Bay Phú Quốc', 'phu-quoc',
   '00000000-0000-0000-0000-00000000a001', 'RESORT', 5, 'Bãi Trường, Dương Tơ, Phú Quốc',
   'Resort sát biển, hồ bơi vô cực nhìn hoàng hôn.', 10.1667, 103.9667, 'phu-quoc', 4.8, 2104, 72),
  ('10000000-0000-0000-0000-000000000004', 'lantern-riverside-hoi-an', 'Lantern Riverside Hội An', 'hoi-an',
   '00000000-0000-0000-0000-00000000a001', 'HOTEL', 4, '45 Nguyễn Phúc Chu, Minh An, Hội An',
   'Khách sạn ven sông Hoài, đi bộ 3 phút tới phố cổ.', 15.8770, 108.3270, 'hoi-an', 4.6, 932, 24),
  ('10000000-0000-0000-0000-000000000005', 'my-khe-ocean-suites', 'Mỹ Khê Ocean Suites', 'da-nang',
   '00000000-0000-0000-0000-00000000a001', 'HOTEL', 4, '168 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
   'Căn hộ khách sạn nhìn biển Mỹ Khê.', 16.0600, 108.2470, 'da-nang', 4.5, 640, 24),
  ('10000000-0000-0000-0000-000000000006', 'hanoi-old-quarter-inn', 'The Hanoi Old Quarter Inn', 'ha-noi',
   '00000000-0000-0000-0000-00000000a001', 'HOTEL', 3, '22 Hàng Bè, Hoàn Kiếm, Hà Nội',
   'Khách sạn nhỏ giữa phố cổ, gần Hồ Gươm.', 21.0335, 105.8530, 'hotel-room', 4.6, 1502, 24),
  ('10000000-0000-0000-0000-000000000007', 'may-sa-pa-eco-lodge', 'Mây Sa Pa Eco Lodge', 'sa-pa',
   '00000000-0000-0000-0000-00000000a001', 'HOMESTAY', 3, 'Bản Tả Van, Sa Pa, Lào Cai',
   'Nhà gỗ trên ruộng bậc thang, có lò sưởi.', 22.3080, 103.8890, 'sa-pa', 4.9, 412, 72),
  ('10000000-0000-0000-0000-000000000008', 'an-lam-retreat-nha-trang', 'An Lâm Retreat Ninh Vân', 'nha-trang',
   '00000000-0000-0000-0000-00000000a001', 'RESORT', 5, 'Vịnh Ninh Vân, Ninh Hoà, Khánh Hoà',
   'Biệt thự riêng trên vịnh, chỉ đi được bằng tàu.', 12.3600, 109.2700, 'resort-pool', 4.8, 288, 72)
) AS p(id, slug, name, city, owner, ptype, stars, address, description, lat, lng, cover, score, reviews, free_cancel)
JOIN cities c ON c.slug = p.city;

INSERT INTO property_amenities (property_id, amenity)
SELECT p.id, a.amenity
FROM properties p
CROSS JOIN (VALUES ('WIFI'), ('BREAKFAST'), ('AIR_CONDITIONING')) AS a(amenity)
UNION ALL
SELECT p.id, a.amenity FROM properties p
CROSS JOIN (VALUES ('POOL'), ('SPA'), ('AIRPORT_SHUTTLE')) AS a(amenity)
WHERE p.property_type = 'RESORT';

-- Room types (base price in VND) and the number of physical rooms used for the inventory seed.
CREATE TEMP TABLE seed_room_types (property_slug TEXT, name TEXT, size_m2 INT, bed TEXT, occupancy INT, price BIGINT, breakfast BOOLEAN, rooms INT);
INSERT INTO seed_room_types VALUES
  ('terracotta-hotel-resort-da-lat', 'Deluxe Hồ view',      32, '1 giường đôi lớn',  2, 1300000, TRUE,  40),
  ('terracotta-hotel-resort-da-lat', 'Family Suite',        58, '2 giường đôi',      4, 2400000, TRUE,  16),
  ('terracotta-hotel-resort-da-lat', 'Bungalow đồi thông',  45, '1 giường đôi lớn',  2, 2900000, TRUE,  3),
  ('dalat-pine-hill-resort',         'Superior Garden',     28, '1 giường đôi',      2,  950000, TRUE,  20),
  ('dalat-pine-hill-resort',         'Pine Bungalow',       40, '1 giường đôi lớn',  3, 1500000, TRUE,  8),
  ('sunset-bay-phu-quoc',            'Ocean Deluxe',        38, '1 giường đôi lớn',  2, 2800000, TRUE,  30),
  ('sunset-bay-phu-quoc',            'Pool Villa',          90, '2 giường đôi lớn',  4, 6500000, TRUE,  6),
  ('lantern-riverside-hoi-an',       'Deluxe River',        30, '1 giường đôi',      2, 1200000, TRUE,  18),
  ('my-khe-ocean-suites',            'Ocean Studio',        35, '1 giường đôi lớn',  2,  960000, FALSE, 25),
  ('hanoi-old-quarter-inn',          'Standard Double',     22, '1 giường đôi',      2,  720000, TRUE,  12),
  ('may-sa-pa-eco-lodge',            'Wooden Bungalow',     30, '1 giường đôi + lò sưởi', 2, 1150000, TRUE, 6),
  ('an-lam-retreat-nha-trang',       'Hillside Villa',      80, '1 giường đôi lớn',  2, 3400000, TRUE,  10);

INSERT INTO room_types (id, property_id, name, size_m2, bed_type, max_occupancy, base_price, breakfast_included)
SELECT gen_random_uuid(), p.id, s.name, s.size_m2, s.bed, s.occupancy, s.price, s.breakfast
FROM seed_room_types s JOIN properties p ON p.slug = s.property_slug;

-- 365 nights of inventory. Fri/Sat +20%, Christmas/New Year/Tết peaks +35%; prices rounded to 1.000đ.
INSERT INTO room_inventory (room_type_id, stay_date, total_rooms, price)
SELECT rt.id, d::date, s.rooms,
       (round(rt.base_price *
              CASE
                WHEN to_char(d, 'MM-DD') IN ('12-24', '12-25', '12-31', '01-01') THEN 1.35
                WHEN extract(isodow FROM d) IN (5, 6) THEN 1.20
                ELSE 1.0
              END / 1000) * 1000)::bigint
FROM room_types rt
JOIN properties p ON p.id = rt.property_id
JOIN seed_room_types s ON s.property_slug = p.slug AND s.name = rt.name
CROSS JOIN generate_series(current_date, current_date + 364, interval '1 day') AS d;

DROP TABLE seed_room_types;
