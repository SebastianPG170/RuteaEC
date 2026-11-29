-- DATOS DE EJEMPLO (no son reales). Sirven para probar el comparador del core
-- hasta que haya un cliente con reservas de verdad.
-- Solo inserta si la tabla reservations esta vacia, asi que se puede correr varias veces.
INSERT INTO reservations (experience_id, people, visit_date)
SELECT e.id,
       1 + ((e.id * 7 + n * 3) % 6),
       CURRENT_DATE - ((e.id * 5 + n * 11) % 60)
  FROM experiences e
 CROSS JOIN generate_series(1, 6) AS n
 WHERE n <= 2 + (e.id % 5)
   AND NOT EXISTS (SELECT 1 FROM reservations);
