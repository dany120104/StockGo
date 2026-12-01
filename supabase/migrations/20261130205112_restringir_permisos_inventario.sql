-- StockGo
-- Restriccion de permisos de inventario

REVOKE TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.categorias, public.marcas
FROM authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE,
REFERENCES, TRIGGER
ON TABLE public.movimientos
FROM authenticated;

GRANT SELECT
ON TABLE public.movimientos
TO authenticated;