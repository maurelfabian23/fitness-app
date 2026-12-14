-- Seed global fitness foods (values per 100g or standard serving)
insert into public.foods (user_id, source, external_id, name, brand, serving_size_g, serving_label, kcal, protein_g, carbs_g, fat_g)
values
  (null, 'seed', 'seed-chicken-breast', 'Pechuga de pollo a la plancha', null, 100, '100g', 165, 31.0, 0.0, 3.6),
  (null, 'seed', 'seed-white-rice', 'Arroz blanco cocido', null, 100, '100g', 130, 2.7, 28.2, 0.3),
  (null, 'seed', 'seed-whole-egg', 'Huevo entero', null, 100, '100g (~2 unid)', 143, 12.6, 0.7, 9.5),
  (null, 'seed', 'seed-rolled-oats', 'Avena en hojuelas', null, 100, '100g', 389, 16.9, 66.3, 6.9),
  (null, 'seed', 'seed-banana', 'Banano / Plátano maduro', null, 100, '100g', 89, 1.1, 22.8, 0.3),
  (null, 'seed', 'seed-avocado', 'Aguacate', null, 100, '100g', 160, 2.0, 8.5, 14.7),
  (null, 'seed', 'seed-tuna-water', 'Atún al agua escurrido', null, 100, '100g', 116, 25.5, 0.0, 0.8),
  (null, 'seed', 'seed-greek-yogurt', 'Yogur griego natural sin azúcar', null, 100, '100g', 59, 10.2, 3.6, 0.4),
  (null, 'seed', 'seed-whole-bread', 'Pan integral', null, 100, '100g', 247, 13.0, 41.3, 3.4),
  (null, 'seed', 'seed-olive-oil', 'Aceite de oliva extra virgen', null, 100, '100g', 884, 0.0, 0.0, 100.0),
  (null, 'seed', 'seed-skim-milk', 'Leche descremada', null, 100, '100ml', 34, 3.4, 5.0, 0.1),
  (null, 'seed', 'seed-salmon', 'Salmón fresco', null, 100, '100g', 208, 20.4, 0.0, 13.4),
  (null, 'seed', 'seed-boiled-potato', 'Papa cocida sin cáscara', null, 100, '100g', 87, 1.9, 20.1, 0.1),
  (null, 'seed', 'seed-cooked-lentils', 'Lentejas cocidas', null, 100, '100g', 116, 9.0, 20.1, 0.4),
  (null, 'seed', 'seed-whey-protein', 'Proteína Whey en polvo', null, 30, '1 scoop (30g)', 120, 24.0, 2.0, 1.5)
on conflict (external_id) where user_id is null and external_id is not null do nothing;
