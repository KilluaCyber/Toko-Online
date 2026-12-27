-- ============================================================
-- UrbanMart Store — MySQL Seed Data (urbanmart_db)
-- Includes: 2 roles, 1 admin placeholder hash, 3 customers,
-- 8 categories, 32 products, coupons, promotions, orders,
-- reviews, banners, and store settings.
--
-- IMPORTANT SECURITY NOTE:
-- Replace the placeholder password_hash for admin@urbanmart.store
-- before production deployment by running:
--   node -e "console.log(require('bcryptjs').hashSync('YOUR_STRONG_PASSWORD', 12))"
-- ============================================================

USE urbanmart_db;

-- 1. Roles
INSERT INTO roles (id, name, description) VALUES
  (1, 'admin', 'Store administrator with full dashboard access'),
  (2, 'customer', 'Registered storefront customer')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- 2. Users (1 admin + 3 sample customers)
-- Customer password hash corresponds to a bcrypt hash; reset before production use.
INSERT INTO users (id, role_id, full_name, email, phone, password_hash, is_active) VALUES
  (1, 1, 'UrbanMart Administrator', 'admin@urbanmart.store', '+6281200001111', '$2a$12$PLACEHOLDER_REPLACE_WITH_BCRYPT_HASH_BEFORE_PROD_000000', 1),
  (2, 2, 'Budi Santoso', 'budi.santoso@example.com', '+6281234567801', '$2a$12$PLACEHOLDER_CUSTOMER_HASH_CHANGE_ON_IMPORT_00000000001', 1),
  (3, 2, 'Sarah Wijaya', 'sarah.wijaya@example.com', '+6281234567802', '$2a$12$PLACEHOLDER_CUSTOMER_HASH_CHANGE_ON_IMPORT_00000000002', 1),
  (4, 2, 'Rizky Pratama', 'rizky.pratama@example.com', '+6281234567803', '$2a$12$PLACEHOLDER_CUSTOMER_HASH_CHANGE_ON_IMPORT_00000000003', 1)
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- 3. Categories (8 categories)
INSERT INTO categories (id, name, slug, description, image_url, status, sort_order) VALUES
  (1, 'Electronics', 'electronics', 'Wireless audio, wearables, and smart everyday hardware.', '/src/assets/images/cat_electronics_audio_1798342447347.jpg', 'active', 1),
  (2, 'Fashion', 'fashion', 'Architectural basics, outerwear, and clean footwear.', '/src/assets/images/cat_fashion_apparel_1798342449406.jpg', 'active', 2),
  (3, 'Accessories', 'accessories', 'Structured bags, leather goods, and carry essentials.', '/src/assets/images/hero_lifestyle_apparel_1798342448599.jpg', 'active', 3),
  (4, 'Home & Living', 'home-living', 'Modern lamps, stoneware, and refined desk objects.', '/src/assets/images/cat_home_living_1798342449698.jpg', 'active', 4),
  (5, 'Computer & IT', 'computer-it', 'Minimalist laptops, mechanical keyboards, and hubs.', '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg', 'active', 5),
  (6, 'Sports', 'sports', 'Running footwear, hydration gear, and training packs.', '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 'active', 6),
  (7, 'Beauty', 'beauty', 'Clean botanical skincare and daily grooming essentials.', NULL, 'active', 7),
  (8, 'Lifestyle', 'lifestyle', 'Travel companions, journals, and smart daily kits.', NULL, 'active', 8)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 4. Products (32 curated products across 8 categories)
INSERT INTO products (id, category_id, name, slug, sku, short_description, description, regular_price, discount_price, stock, low_stock_threshold, sold_count, rating_avg, review_count, primary_image, status, is_featured, is_flash_sale, flash_sale_limit) VALUES
  (1, 1, 'Northstar ANC Over-Ear Headphones', 'northstar-anc-headphones', 'UM-EL-101', 'Active noise cancellation with 42-hour battery life.', 'Precision-tuned 40mm drivers in a matte navy aluminum chassis. Adaptive ANC blocks transit hum while memory-foam cushions support full-day studio and travel sessions.', 2499000.00, 1899000.00, 24, 8, 186, 4.90, 42, '/src/assets/images/cat_electronics_audio_1798342447347.jpg', 'active', 1, 1, 50),
  (2, 1, 'Apex Series 5 Aluminum Smartwatch', 'apex-series-5-smartwatch', 'UM-EL-102', 'Health sensors, GPS, and crisp OLED display.', 'Anodized aluminum casing paired with a breathable fluoroelastomer band. Tracks heart rate, sleep stages, outdoor routes, and delivers smart notifications with 36-hour endurance.', 3299000.00, 2799000.00, 15, 6, 142, 4.80, 31, '/src/assets/images/cat_electronics_audio_1798342447347.jpg', 'active', 1, 0, NULL),
  (3, 1, 'Pulse True Wireless Earbuds Pro', 'pulse-tws-earbuds-pro', 'UM-EL-103', 'Low-latency wireless audio with IPX5 sweat resistance.', 'Compact acoustic chambers deliver balanced bass and crystal-clear calls through beamforming microphones. Pocket charging case extends total listening to 30 hours.', 1299000.00, 999000.00, 41, 10, 215, 4.70, 58, '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg', 'active', 0, 1, 80),
  (4, 1, 'Sonora Portable Bluetooth Speaker', 'sonora-bluetooth-speaker', 'UM-EL-104', '360-degree warm acoustic sound for desk or patio.', 'Woven acoustic fabric wraps dual passive radiators for rich room-filling sound. Built-in USB-C fast charging and 18-hour playback.', 1599000.00, NULL, 19, 8, 94, 4.60, 19, NULL, 'active', 0, 0, NULL),

  (5, 2, 'Harbor Heavyweight Cotton Overshirt', 'harbor-cotton-overshirt', 'UM-FA-201', 'Structured brushed twill overshirt in deep navy.', 'Cut from 340gsm organic cotton twill with matte corozo buttons and reinforced chest pockets. Layers effortlessly over tees or knitwear year-round.', 699000.00, 549000.00, 34, 8, 168, 4.80, 37, '/src/assets/images/cat_fashion_apparel_1798342449406.jpg', 'active', 1, 1, 60),
  (6, 2, 'Essential Supima Crewneck Tee', 'essential-supima-crewneck-tee', 'UM-FA-202', 'Breathable long-staple cotton with tailored drape.', 'Pre-shrunk 220gsm Supima jersey engineered to keep its collar shape after repeated washes. Clean side-seam construction.', 249000.00, NULL, 78, 15, 312, 4.90, 64, '/src/assets/images/cat_fashion_apparel_1798342449406.jpg', 'active', 1, 0, NULL),
  (7, 2, 'Mercer Court Leather Sneakers', 'mercer-court-leather-sneakers', 'UM-FA-203', 'Full-grain white leather upper on stitched rubber cupsole.', 'Minimalist low-top silhouette crafted with supple calfskin lining and cushioned Ortholite footbeds for zero-break-in comfort.', 1199000.00, 999000.00, 22, 8, 129, 4.80, 28, '/src/assets/images/cat_fashion_apparel_1798342449406.jpg', 'active', 1, 0, NULL),
  (8, 2, 'All-Weather Technical Shell Jacket', 'all-weather-technical-shell', 'UM-FA-204', 'Waterproof 3-layer windbreaker with sealed seams.', 'Lightweight packable shell with matte weatherproof zippers, articulated elbows, and breathable back vents designed for urban commutes.', 1499000.00, 1249000.00, 5, 8, 87, 4.70, 21, '/src/assets/images/hero_lifestyle_apparel_1798342448599.jpg', 'active', 1, 0, NULL),

  (9, 3, 'Metro Commuter Backpack 22L', 'metro-commuter-backpack-22l', 'UM-AC-301', 'Ballistic nylon pack with padded 16-inch laptop sleeve.', 'Weather-resistant matte charcoal shell with quick-access top pocket, luggage pass-through, and contoured breathable back panel.', 1149000.00, 899000.00, 29, 8, 154, 4.90, 46, '/src/assets/images/hero_lifestyle_apparel_1798342448599.jpg', 'active', 1, 1, 45),
  (10, 3, 'Cognac Full-Grain Leather Folio', 'cognac-leather-folio', 'UM-AC-302', 'Slim organizer sleeve for notebooks, cables, and cards.', 'Vegetable-tanned leather develops a rich patina over time. Interior suede lining protects tablets and everyday carry essentials.', 799000.00, NULL, 18, 6, 73, 4.80, 18, '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg', 'active', 0, 0, NULL),
  (11, 3, 'Compact Crossbody Sling Pack', 'compact-crossbody-sling-pack', 'UM-AC-303', 'Everyday water-resistant sling with orange zipper pull.', 'Smart internal mesh pockets hold phone, wallet, keys, and compact camera. Adjustable quick-release seatbelt webbing strap.', 459000.00, 379000.00, 36, 10, 198, 4.70, 39, '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 'active', 0, 0, NULL),
  (12, 3, 'Minimalist RFID Bifold Wallet', 'minimalist-rfid-bifold-wallet', 'UM-AC-304', 'Slim leather silhouette holding up to 10 cards.', 'Precision-skived seams eliminate pocket bulk while RFID shielding protects contactless cards.', 329000.00, NULL, 6, 10, 112, 4.60, 25, NULL, 'active', 0, 0, NULL),

  (13, 4, 'Solstice Ceramic Table Lamp', 'solstice-ceramic-table-lamp', 'UM-HL-401', 'Matte stoneware base with woven linen drum shade.', 'Warm ambient lighting for bedside tables or desks. Includes braided fabric cord, rotary dimmer switch, and warm 2700K LED bulb.', 899000.00, 749000.00, 21, 6, 118, 4.90, 29, '/src/assets/images/cat_home_living_1798342449698.jpg', 'active', 1, 0, NULL),
  (14, 4, 'Solid Walnut Desk Organizer Tray', 'walnut-desk-organizer-tray', 'UM-HL-402', 'CNC-milled American walnut catchall for tidy workspaces.', 'Finished with natural satin oil to highlight wood grain. Felt pads underneath guard delicate tabletops.', 429000.00, NULL, 32, 8, 145, 4.80, 34, '/src/assets/images/cat_home_living_1798342449698.jpg', 'active', 0, 0, NULL),
  (15, 4, 'Kiln Navy Stoneware Mug 350ml', 'kiln-navy-stoneware-mug', 'UM-HL-403', 'Speckled reactive glaze mug safe for dishwasher & microwave.', 'Thick thermal walls keep morning pour-overs warm longer with a balanced oversized handle.', 169000.00, 139000.00, 64, 12, 267, 4.90, 52, '/src/assets/images/cat_home_living_1798342449698.jpg', 'active', 0, 1, 100),
  (16, 4, 'Linen Waffle Throw Blanket', 'linen-waffle-throw-blanket', 'UM-HL-404', 'Breathable stonewashed cotton-linen weave for sofas.', 'Generously sized 140x190cm throw adds calm architectural texture to living rooms and bedrooms.', 579000.00, NULL, 4, 8, 63, 4.70, 14, NULL, 'active', 0, 0, NULL),

  (17, 5, 'Zenith Ultrabook Pro 14"', 'zenith-ultrabook-pro-14', 'UM-IT-501', 'Anodized aluminum chassis, 16GB RAM, 512GB NVMe SSD.', 'Featherweight productivity machine with 2.8K anti-glare display, backlit scissor keyboard, and dual Thunderbolt 4 ports.', 14999000.00, 13499000.00, 9, 5, 58, 4.90, 17, '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg', 'active', 1, 0, NULL),
  (18, 5, 'KeyFrame 75% Mechanical Keyboard', 'keyframe-75-mechanical-keyboard', 'UM-IT-502', 'Hot-swappable tactile switches with aluminum frame.', 'Tri-mode Bluetooth/2.4GHz/USB-C connectivity, PBT double-shot keycaps, and gasket-mounted acoustics for quiet precision typing.', 1399000.00, 1149000.00, 27, 8, 134, 4.80, 41, NULL, 'active', 1, 1, 40),
  (19, 5, 'DockOne 8-in-1 USB-C Hub', 'dockone-8in1-usb-c-hub', 'UM-IT-503', '4K 60Hz HDMI, Gigabit Ethernet, SD reader, and 100W PD.', 'Precision-milled space-gray enclosure expands any modern laptop into a single-cable desktop workstation.', 649000.00, NULL, 45, 10, 192, 4.70, 33, NULL, 'active', 0, 0, NULL),
  (20, 5, 'ErgoLift Aluminum Laptop Stand', 'ergolift-aluminum-laptop-stand', 'UM-IT-504', 'Ventilated riser elevates screen to ergonomic eye level.', 'Silicone contact pads keep 11 to 17-inch laptops stable while clearing desk space below for your keyboard.', 389000.00, 319000.00, 38, 10, 161, 4.80, 27, NULL, 'active', 0, 0, NULL),

  (21, 6, 'Velocity Road Running Shoes', 'velocity-road-running-shoes', 'UM-SP-601', 'Responsive foam midsole with slate & burnt orange trim.', 'Engineered knit upper maximizes airflow across tempo runs and marathon training. High-abrasion rubber outsole grips wet asphalt.', 1549000.00, 1299000.00, 17, 8, 203, 4.90, 48, '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 'active', 1, 1, 35),
  (22, 6, 'HydroCore Insulated Bottle 750ml', 'hydrocore-insulated-bottle-750', 'UM-SP-602', 'Double-wall stainless steel keeps drinks cold 24 hours.', 'Powder-coated matte navy grip prevents slipping mid-workout. Leak-proof carry cap fits standard cup holders.', 349000.00, 289000.00, 52, 12, 284, 4.80, 61, '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 'active', 0, 0, NULL),
  (23, 6, 'Endure High-Density Yoga Mat 6mm', 'endure-yoga-mat-6mm', 'UM-SP-603', 'Non-slip natural TPE surface with alignment guides.', 'Balanced cushioning protects joints during floor sessions without losing ground stability.', 449000.00, NULL, 26, 8, 91, 4.70, 16, NULL, 'active', 0, 0, NULL),
  (24, 6, 'AeroFit Training Gym Duffel 30L', 'aerofit-gym-duffel-30l', 'UM-SP-604', 'Ventilated shoe compartment and wet-gear dry pocket.', 'Compact carry-on dimensions with reinforced base and removable padded shoulder strap.', 749000.00, 629000.00, 14, 6, 77, 4.60, 15, NULL, 'active', 0, 0, NULL),

  (25, 7, 'ClearSkin Niacinamide Serum 30ml', 'clearskin-niacinamide-serum', 'UM-BE-701', '10% niacinamide and zinc formula refines skin texture.', 'Fragrance-free lightweight serum balances oil production and supports a calm moisture barrier daily.', 219000.00, 179000.00, 49, 10, 241, 4.80, 55, NULL, 'active', 0, 0, NULL),
  (26, 7, 'Botanical Barrier Moisturizer 50ml', 'botanical-barrier-moisturizer', 'UM-BE-702', 'Ceramide-rich gel cream hydrates without heaviness.', 'Fast-absorbing daily hydration suitable for humid climates and sensitive skin types.', 269000.00, NULL, 37, 10, 138, 4.70, 29, NULL, 'active', 0, 0, NULL),
  (27, 7, 'Cedar & Vetiver Daily Cleanser', 'cedar-vetiver-daily-cleanser', 'UM-BE-703', 'Low-pH gentle gel cleanser removes sunscreen & grime.', 'Sulfate-free botanical surfactant blend leaves skin clean, balanced, and never tight.', 189000.00, NULL, 31, 8, 104, 4.80, 22, NULL, 'active', 0, 0, NULL),
  (28, 7, 'Mineral SPF 50 Matte Fluid', 'mineral-spf-50-matte-fluid', 'UM-BE-704', 'Zero white-cast broad spectrum UV protection.', 'Lightweight invisible finish wears seamlessly under makeup or active outdoor training.', 239000.00, 199000.00, 7, 10, 179, 4.90, 40, NULL, 'active', 0, 0, NULL),

  (29, 8, 'Nomad Carry-On Hardcase 42L', 'nomad-carry-on-hardcase-42l', 'UM-LS-801', 'Polycarbonate shell with silent Hinomoto spinner wheels.', 'TSA-approved recessed lock, compression interior dividers, and telescoping aerospace-grade aluminum handle.', 2299000.00, 1949000.00, 11, 5, 66, 4.90, 24, NULL, 'active', 1, 0, NULL),
  (30, 8, 'GridLine Hardcover Dot Journal', 'gridline-hardcover-dot-journal', 'UM-LS-802', '120gsm fountain-pen friendly ivory paper, 200 pages.', 'Lay-flat thread-bound spine with linen cover, dual bookmark ribbons, and expandable rear pocket.', 149000.00, NULL, 82, 15, 228, 4.80, 49, NULL, 'active', 0, 0, NULL),
  (31, 8, 'Pocket Tech Organizer Pouch', 'pocket-tech-organizer-pouch', 'UM-LS-803', 'Elastic loops keep chargers, SSDs, and pens tangle-free.', 'Clamshell opening reveals every cable at a glance. Water-resistant coated zipper.', 299000.00, 249000.00, 44, 10, 173, 4.70, 31, NULL, 'active', 0, 0, NULL),
  (32, 8, 'BrewMaster Travel Pour-Over Kit', 'brewmaster-travel-pour-over', 'UM-LS-804', 'Collapsible silicone dripper and insulated steel tumbler.', 'Enjoy specialty filter coffee anywhere in under three minutes. Packs neatly inside a compact canvas wrap.', 549000.00, NULL, 16, 6, 84, 4.80, 19, NULL, 'active', 0, 0, NULL)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 5. Banners
INSERT INTO banners (id, title, subtitle, image_url, cta_primary_label, cta_primary_url, cta_secondary_label, cta_secondary_url, placement, sort_order, is_active) VALUES
  (1, 'Discover Your Next Favorite', 'Shop the latest curated tech, apparel, and home essentials at unbeatable everyday prices.', '/src/assets/images/hero_urban_tech_banner_1798342447168.jpg', 'Shop Now', '/products', 'Explore Collection', '/category/electronics', 'hero', 1, 1),
  (2, 'Built for Everyday Motion', 'Technical outerwear, full-grain court sneakers, and weatherproof packs crafted for city life.', '/src/assets/images/hero_lifestyle_apparel_1798342448599.jpg', 'Shop Fashion', '/category/fashion', 'View All Deals', '/products?sort=best_selling', 'hero', 2, 1),
  (3, 'Free Shipping Above Rp300.000', 'Use code SMART10 for 10% off orders over Rp500.000 across all categories.', '/src/assets/images/cat_home_living_1798342449698.jpg', 'Claim Offer', '/products', NULL, NULL, 'promo_strip', 1, 1)
ON DUPLICATE KEY UPDATE title = VALUES(title);

-- 6. Promotions & Coupons
INSERT INTO promotions (id, name, description, discount_type, discount_value, min_purchase, start_date, end_date, is_active) VALUES
  (1, 'Welcome Smart Savings', '10% off orders above Rp500.000 for new and returning shoppers.', 'percentage', 10.00, 500000.00, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1),
  (2, 'UrbanMart Flat Rp75.000', 'Instant Rp75.000 reduction on orders over Rp1.000.000.', 'fixed', 75000.00, 1000000.00, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO coupons (id, promotion_id, name, code, discount_type, discount_value, min_purchase, max_discount, usage_limit, used_count, start_date, end_date, is_active) VALUES
  (1, 1, 'Smart 10% Off', 'SMART10', 'percentage', 10.00, 500000.00, 250000.00, 500, 24, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1),
  (2, 2, 'Flat Rp75.000 Off', 'URBAN75', 'fixed', 75000.00, 1000000.00, 75000.00, 250, 11, '2026-01-01 00:00:00', '2027-12-31 23:59:59', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 7. Sample Orders & Items
INSERT INTO orders (id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address, shipping_province, shipping_city, shipping_district, shipping_postal_code, subtotal, shipping_cost, discount_amount, grand_total, payment_method, payment_status, order_status, shipping_courier, tracking_number, created_at) VALUES
  (1, 'UM-20261201-1001', 2, 'Budi Santoso', 'budi.santoso@example.com', '+6281234567801', 'Jl. Sudirman No. 45, Apt Sky Tower Lt. 12', 'DKI Jakarta', 'Jakarta Selatan', 'Setiabudi', '12920', 2448000.00, 0.00, 0.00, 2448000.00, 'bank_transfer', 'paid', 'completed', 'JNE Express', 'JNE9988112201', DATE_SUB(NOW(), INTERVAL 18 DAY)),
  (2, 'UM-20261208-1002', 3, 'Sarah Wijaya', 'sarah.wijaya@example.com', '+6281234567802', 'Jl. Dago No. 112, Coblong', 'Jawa Barat', 'Bandung', 'Coblong', '40132', 2198000.00, 0.00, 219800.00, 1978200.00, 'ewallet', 'paid', 'shipped', 'SiCepat', 'SCP7722990042', DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (3, 'UM-20261215-1003', 4, 'Rizky Pratama', 'rizky.pratama@example.com', '+6281234567803', 'Jl. Raya Darmo No. 88', 'Jawa Timur', 'Surabaya', 'Wonokromo', '60241', 1299000.00, 0.00, 0.00, 1299000.00, 'cod', 'unpaid', 'processing', 'J&T Express', NULL, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (4, 'UM-20261224-1004', 2, 'Budi Santoso', 'budi.santoso@example.com', '+6281234567801', 'Jl. Sudirman No. 45, Apt Sky Tower Lt. 12', 'DKI Jakarta', 'Jakarta Selatan', 'Setiabudi', '12920', 888000.00, 0.00, 0.00, 888000.00, 'bank_transfer', 'unpaid', 'pending', NULL, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY))
ON DUPLICATE KEY UPDATE order_status = VALUES(order_status);

INSERT INTO order_items (id, order_id, product_id, product_name, product_sku, product_image, unit_price, quantity, line_total) VALUES
  (1, 1, 1, 'Northstar ANC Over-Ear Headphones', 'UM-EL-101', '/src/assets/images/cat_electronics_audio_1798342447347.jpg', 1899000.00, 1, 1899000.00),
  (2, 1, 5, 'Harbor Heavyweight Cotton Overshirt', 'UM-FA-201', '/src/assets/images/cat_fashion_apparel_1798342449406.jpg', 549000.00, 1, 549000.00),
  (3, 2, 9, 'Metro Commuter Backpack 22L', 'UM-AC-301', '/src/assets/images/hero_lifestyle_apparel_1798342448599.jpg', 899000.00, 1, 899000.00),
  (4, 2, 21, 'Velocity Road Running Shoes', 'UM-SP-601', '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 1299000.00, 1, 1299000.00),
  (5, 3, 21, 'Velocity Road Running Shoes', 'UM-SP-601', '/src/assets/images/cat_sports_accessories_1798342450169.jpg', 1299000.00, 1, 1299000.00),
  (6, 4, 13, 'Solstice Ceramic Table Lamp', 'UM-HL-401', '/src/assets/images/cat_home_living_1798342449698.jpg', 749000.00, 1, 749000.00),
  (7, 4, 15, 'Kiln Navy Stoneware Mug 350ml', 'UM-HL-403', '/src/assets/images/cat_home_living_1798342449698.jpg', 139000.00, 1, 139000.00)
ON DUPLICATE KEY UPDATE line_total = VALUES(line_total);

INSERT INTO payments (id, order_id, method, amount, status, reference_code, paid_at) VALUES
  (1, 1, 'bank_transfer', 2448000.00, 'paid', 'BCA-8820194401', DATE_SUB(NOW(), INTERVAL 18 DAY)),
  (2, 2, 'ewallet', 1978200.00, 'paid', 'QRIS-9044112202', DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (3, 3, 'cod', 1299000.00, 'unpaid', NULL, NULL),
  (4, 4, 'bank_transfer', 888000.00, 'unpaid', NULL, NULL)
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 8. Sample Reviews
INSERT INTO reviews (id, product_id, user_id, author_name, rating, comment) VALUES
  (1, 1, 2, 'Budi Santoso', 5, 'Crisp soundstage and remarkably comfortable during long flights. Noise cancellation competes with much pricier models.'),
  (2, 5, 3, 'Sarah Wijaya', 5, 'Thick structured cotton that holds its collar shape. Deep navy matches every pair of chinos I own.'),
  (3, 9, 4, 'Rizky Pratama', 5, 'Fits my 16-inch laptop, charger, and gym kit neatly without sagging. Rain beads right off the shell.'),
  (4, 21, 3, 'Sarah Wijaya', 5, 'Responsive bounce on 10K road runs and great traction on damp pavement.')
ON DUPLICATE KEY UPDATE comment = VALUES(comment);

-- 9. Store Settings
INSERT INTO store_settings (setting_key, setting_value) VALUES
  ('store_name', 'UrbanMart Store'),
  ('store_slogan', 'Shop Smart, Live Better.'),
  ('store_description', 'Modern American-inspired retail destination curating electronics, everyday fashion, home objects, and athletic essentials.'),
  ('store_address', 'Jl. Jend. Sudirman Kav. 52-53, SCBD, Jakarta Selatan 12190'),
  ('store_email', 'support@urbanmart.store'),
  ('store_whatsapp', '+6281234567890'),
  ('shipping_cost', '25000'),
  ('free_shipping_min', '300000'),
  ('bank_account_info', 'BCA 8820-194-401 a.n. PT UrbanMart Retail Indonesia | Mandiri 124-000-9912-881 a.n. PT UrbanMart Retail Indonesia'),
  ('ewallet_info', 'GoPay / OVO / DANA / ShopeePay: 0812-3456-7890 a.n. UrbanMart Store'),
  ('instagram_url', 'https://instagram.com/urbanmartstore'),
  ('twitter_url', 'https://x.com/urbanmartstore'),
  ('facebook_url', 'https://facebook.com/urbanmartstore'),
  ('footer_note', 'Curated essentials shipped nationwide across Indonesia.')
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);
