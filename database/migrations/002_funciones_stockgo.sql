-- StockGo: funciones exportadas de la base de datos existente.
-- Requiere crear previamente las tablas y políticas.
-- No ejecutar en el proyecto de producción existente sin revisar primero.
-- Funcion: registrar_movimiento
CREATE OR REPLACE FUNCTION public.registrar_movimiento(p_producto_id uuid, p_tipo text, p_cantidad integer, p_motivo text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_usuario UUID;
  v_stock_anterior INTEGER;
  v_stock_nuevo BIGINT;
  v_movimiento_id UUID;
BEGIN
  -- Identificar al usuario conectado
  v_usuario := (SELECT auth.uid());

  IF v_usuario IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  -- Validar tipo de movimiento
    IF p_tipo IS NULL
       OR p_tipo NOT IN ('entrada', 'salida') THEN
        RAISE EXCEPTION 'Tipo de movimiento inválido.';
    END IF;

    IF p_cantidad IS NULL OR p_cantidad <= 0 THEN
        RAISE EXCEPTION 'La cantidad debe ser mayor a cero.';
    END IF;

    -- Consultar existencias y bloquear el producto
    SELECT cantidad
    INTO v_stock_anterior
    FROM public.productos
    WHERE id = p_producto_id
      AND encargado_id = v_usuario
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Producto no encontrado o sin permiso.';
    END IF;

    -- Calcular las nuevas existencias
    IF p_tipo = 'entrada' THEN
        v_stock_nuevo := v_stock_anterior::BIGINT + p_cantidad;
    ELSE
        v_stock_nuevo := v_stock_anterior::BIGINT - p_cantidad;
    END IF;

    IF v_stock_nuevo < 0 THEN
        RAISE EXCEPTION 'No hay suficientes existencias.';
    END IF;

    IF v_stock_nuevo > 2147483647 THEN
        RAISE EXCEPTION 'Cantidad máxima excedida.';
    END IF;

    -- Actualizar existencias
    UPDATE public.productos
    SET cantidad = v_stock_nuevo::INTEGER,
        fecha_actualizacion = NOW()
    WHERE id = p_producto_id
      AND encargado_id = v_usuario;

    -- Guardar movimiento en el historial
    INSERT INTO public.movimientos (
        producto_id,
        encargado_id,
        tipo,
        cantidad,
        stock_anterior,
        stock_nuevo,
        motivo
    )
    VALUES (
        p_producto_id,
        v_usuario,
        p_tipo,
        p_cantidad,
        v_stock_anterior,
        v_stock_nuevo::INTEGER,
        p_motivo
    )
    RETURNING id INTO v_movimiento_id;

    RETURN jsonb_build_object(
        'movimiento_id', v_movimiento_id,
        'stock_anterior', v_stock_anterior,
        'stock_nuevo', v_stock_nuevo,
        'tipo', p_tipo,
        'cantidad', p_cantidad
    );
END;
$function$;
-- Funcion: crear_producto
CREATE OR REPLACE FUNCTION public.crear_producto(p_nombre text, p_descripcion text DEFAULT NULL::text, p_codigo_barras text DEFAULT NULL::text, p_precio_compra numeric DEFAULT 0, p_precio_venta numeric DEFAULT 0, p_cantidad integer DEFAULT 0, p_stock_minimo integer DEFAULT 5)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_producto_id UUID;
BEGIN

  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión.';
  END IF;

  IF p_nombre IS NULL
     OR LENGTH(TRIM(p_nombre)) = 0 THEN
    RAISE EXCEPTION 'El nombre es obligatorio.';
  END IF;

  IF p_precio_compra IS NULL
     OR p_precio_compra < 0
     OR p_precio_venta IS NULL
     OR p_precio_venta < 0 THEN
    RAISE EXCEPTION 'Los precios no son válidos.';
  END IF;

  IF p_cantidad IS NULL
     OR p_cantidad < 0
     OR p_stock_minimo IS NULL
     OR p_stock_minimo < 0 THEN
    RAISE EXCEPTION 'Las cantidades no son válidas.';
  END IF;

  INSERT INTO public.productos (
    nombre,
    descripcion,
    codigo_barras,
    precio_compra,
    precio_venta,
    cantidad,
    stock_minimo,
    encargado_id
  )
  VALUES (
    TRIM(p_nombre),
    NULLIF(TRIM(p_descripcion), ''),
    NULLIF(TRIM(p_codigo_barras), ''),
    p_precio_compra,
    p_precio_venta,
    0,
    p_stock_minimo,
    (SELECT auth.uid())
  )
  RETURNING id INTO v_producto_id;

  IF p_cantidad > 0 THEN
    PERFORM public.registrar_movimiento(
      v_producto_id,
      'entrada',
      p_cantidad,
      'Inventario inicial'
    );
  END IF;

  RETURN v_producto_id;

END;
$function$;



-- =====================================
-- PERMISOS DE LAS FUNCIONES
-- =====================================

REVOKE ALL ON FUNCTION public.crear_producto(
    TEXT, TEXT, TEXT, NUMERIC, NUMERIC, INTEGER, INTEGER
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.crear_producto(
    TEXT, TEXT, TEXT, NUMERIC, NUMERIC, INTEGER, INTEGER
) TO authenticated;

REVOKE ALL ON FUNCTION public.registrar_movimiento(
    UUID, TEXT, INTEGER, TEXT
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.registrar_movimiento(
    UUID, TEXT, INTEGER, TEXT
) TO authenticated;


-- =====================================
-- PROTECCION DE EXISTENCIAS
-- =====================================

REVOKE UPDATE ON public.productos
FROM authenticated;


-- =====================================
-- SEGURIDAD FINAL DE PRODUCTOS
-- =====================================

-- Retirar permisos generales innecesarios
REVOKE INSERT, UPDATE, REFERENCES, TRIGGER, TRUNCATE
ON TABLE public.productos
FROM authenticated;

-- Permitir editar solamente datos del producto
GRANT UPDATE (
    nombre,
    descripcion,
    codigo_barras,
    categoria_id,
    marca_id,
    precio_compra,
    precio_venta,
    stock_minimo,
    imagen_url
)
ON public.productos
TO authenticated;
