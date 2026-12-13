-- Demo vouchers (the codes shown on the home banners in Figma).
INSERT INTO vouchers (code, title, description, product, discount_type, discount_value, max_discount, min_order, valid_from, valid_to, usage_limit) VALUES
  ('VIVU50',  'Giảm 50% khách sạn biển', 'Tối đa 500.000đ · đơn từ 1.000.000đ', 'HOTEL', 'PERCENT', 50, 500000, 1000000, now() - interval '1 day', now() + interval '365 days', 1000),
  ('VIVUTET', 'Giảm 15% khách sạn nội địa', 'Tối đa 300.000đ · đơn từ 1.000.000đ', 'HOTEL', 'PERCENT', 15, 300000, 1000000, now() - interval '1 day', now() + interval '365 days', 5000),
  ('CHAOBAN', 'Bạn mới giảm 50.000đ', 'Áp dụng cho đơn khách sạn đầu tiên', 'HOTEL', 'FIXED', 50000, NULL, 300000, now() - interval '1 day', now() + interval '365 days', 100000),
  ('HETHAN',  'Mã đã hết hạn (demo)', 'Dùng để thử thông báo lỗi', 'HOTEL', 'FIXED', 100000, NULL, 0, now() - interval '30 days', now() - interval '1 day', 100);
