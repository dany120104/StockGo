
-- STOCKGO
-- RESPALDO DE LA BASE DE DATOS
-- 001: CREACION DE TABLAS

-- =====================================
-- TABLA 1: CATEGORIAS
-- =====================================

CREATE TABLE public.categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    descripcion TEXT,
    encargado_id UUID NOT NULL
        DEFAULT auth.uid()
        REFERENCES auth.users(id),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activar seguridad RLS
ALTER TABLE public.categorias
ENABLE ROW LEVEL SECURITY;

-- Configurar permisos
REVOKE ALL ON public.categorias FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.categorias TO authenticated;

-- Consultar categorías propias
CREATE POLICY "Consultar categorias propias"
ON public.categorias
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = encargado_id);

-- Crear categorías propias
CREATE POLICY "Crear categorias propias"
ON public.categorias
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Modificar categorías propias
CREATE POLICY "Modificar categorias propias"
ON public.categorias
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = encargado_id)
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Eliminar categorías propias
CREATE POLICY "Eliminar categorias propias"
ON public.categorias
FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = encargado_id);



-- =====================================
-- TABLA 2: MARCAS
-- =====================================

-- Permitir relaciones con categorías
-- que pertenecen al mismo encargado
ALTER TABLE public.categorias
ADD CONSTRAINT categorias_id_encargado_unique
UNIQUE (id, encargado_id);

-- Crear tabla de marcas
CREATE TABLE public.marcas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre TEXT NOT NULL,
    categoria_id UUID,
    encargado_id UUID NOT NULL
        DEFAULT auth.uid()
        REFERENCES auth.users(id),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT marca_categoria_fk
    FOREIGN KEY (categoria_id, encargado_id)
    REFERENCES public.categorias(id, encargado_id)
);

-- Activar seguridad RLS
ALTER TABLE public.marcas
ENABLE ROW LEVEL SECURITY;

-- Configurar permisos
REVOKE ALL ON public.marcas FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.marcas TO authenticated;

-- Consultar marcas propias
CREATE POLICY "Consultar marcas propias"
ON public.marcas
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = encargado_id);

-- Crear marcas propias
CREATE POLICY "Crear marcas propias"
ON public.marcas
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Modificar marcas propias
CREATE POLICY "Modificar marcas propias"
ON public.marcas
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = encargado_id)
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Eliminar marcas propias
CREATE POLICY "Eliminar marcas propias"
ON public.marcas
FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = encargado_id);



-- =====================================
-- TABLA 3: PRODUCTOS
-- =====================================

-- Permitir relacionar productos con
-- marcas del mismo encargado
ALTER TABLE public.marcas
ADD CONSTRAINT marcas_id_encargado_unique
UNIQUE (id, encargado_id);

-- Crear tabla de productos
CREATE TABLE public.productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    nombre TEXT NOT NULL
        CHECK (length(trim(nombre)) > 0),

    descripcion TEXT,
    codigo_barras TEXT,

    categoria_id UUID,
    marca_id UUID,

    precio_compra NUMERIC(12,2) NOT NULL
        DEFAULT 0 CHECK (precio_compra >= 0),

    precio_venta NUMERIC(12,2) NOT NULL
        DEFAULT 0 CHECK (precio_venta >= 0),

    cantidad INTEGER NOT NULL
        DEFAULT 0 CHECK (cantidad >= 0),

    stock_minimo INTEGER NOT NULL
        DEFAULT 5 CHECK (stock_minimo >= 0),

    imagen_url TEXT,

    encargado_id UUID NOT NULL
        DEFAULT auth.uid()
        REFERENCES auth.users(id),

    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT producto_categoria_fk
    FOREIGN KEY (categoria_id, encargado_id)
    REFERENCES public.categorias(id, encargado_id),

    CONSTRAINT producto_marca_fk
    FOREIGN KEY (marca_id, encargado_id)
    REFERENCES public.marcas(id, encargado_id),

    CONSTRAINT codigo_producto_unico
    UNIQUE (encargado_id, codigo_barras)
);

-- Activar seguridad RLS
ALTER TABLE public.productos
ENABLE ROW LEVEL SECURITY;

-- Configurar permisos
REVOKE ALL ON public.productos FROM anon;



-- Los productos se crean mediante crear_producto.
-- Sus datos editables reciben permisos específicos
-- en 002_funciones_stockgo.sql.

GRANT SELECT, DELETE
ON public.productos TO authenticated;


-- Consultar productos propios
CREATE POLICY "Consultar productos propios"
ON public.productos
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = encargado_id);

-- Crear productos propios
CREATE POLICY "Crear productos propios"
ON public.productos
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Modificar productos propios
CREATE POLICY "Modificar productos propios"
ON public.productos
FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = encargado_id)
WITH CHECK ((SELECT auth.uid()) = encargado_id);

-- Eliminar productos propios
CREATE POLICY "Eliminar productos propios"
ON public.productos
FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = encargado_id);

-- Índice para consultar productos
-- por encargado
CREATE INDEX productos_encargado_idx
ON public.productos(encargado_id);




-- =====================================
-- TABLA 4: MOVIMIENTOS
-- =====================================

-- Permitir relaciones entre movimientos
-- y productos del mismo encargado
ALTER TABLE public.productos
ADD CONSTRAINT productos_id_encargado_unique
UNIQUE (id, encargado_id);

-- Crear tabla de movimientos
CREATE TABLE public.movimientos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    producto_id UUID NOT NULL,

    encargado_id UUID NOT NULL
        DEFAULT auth.uid()
        REFERENCES auth.users(id),

    tipo TEXT NOT NULL
        CHECK (tipo IN ('entrada', 'salida')),

    cantidad INTEGER NOT NULL
        CHECK (cantidad > 0),

    stock_anterior INTEGER NOT NULL
        CHECK (stock_anterior >= 0),

    stock_nuevo INTEGER NOT NULL
        CHECK (stock_nuevo >= 0),

    motivo TEXT,

    fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT movimiento_producto_fk
    FOREIGN KEY (producto_id, encargado_id)
    REFERENCES public.productos(id, encargado_id)
);

-- Activar seguridad RLS
ALTER TABLE public.movimientos
ENABLE ROW LEVEL SECURITY;

-- Configurar permisos
REVOKE ALL ON public.movimientos FROM anon;

-- Los usuarios autenticados solo pueden
-- consultar directamente los movimientos
GRANT SELECT
ON public.movimientos TO authenticated;

-- Consultar movimientos propios
CREATE POLICY "Consultar movimientos propios"
ON public.movimientos
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = encargado_id);

-- Índice para consultar el historial
-- de movimientos de cada producto
CREATE INDEX movimientos_producto_fecha_idx
ON public.movimientos(producto_id, fecha DESC);
