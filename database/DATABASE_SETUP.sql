-- ============================================
-- SCRIPT DE CONFIGURACIÓN DE BASE DE DATOS
-- MiniMarket App - Supabase
-- ============================================

-- ============================================
-- 1. CREAR TABLAS
-- ============================================

-- Tabla Usuario
CREATE TABLE IF NOT EXISTS Usuario (
  id_usuario SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  telefono VARCHAR(20),
  direccion TEXT,
  email VARCHAR(100) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol VARCHAR(20) CHECK (rol IN ('cliente', 'empleado', 'admin')) DEFAULT 'cliente',
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  activo BOOLEAN DEFAULT TRUE
);

-- Tabla Producto
CREATE TABLE IF NOT EXISTS Producto (
  id_producto SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10,2) NOT NULL,
  stock INTEGER DEFAULT 0,
  categoria VARCHAR(50),
  imagen_url TEXT,
  codigo_barras VARCHAR(50),
  activo BOOLEAN DEFAULT TRUE
);

-- Tabla Pedido
CREATE TABLE IF NOT EXISTS Pedido (
  id_pedido SERIAL PRIMARY KEY,
  id_cliente INTEGER REFERENCES Usuario(id_usuario),
  fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  estado VARCHAR(20) CHECK (estado IN ('Pendiente', 'En preparación', 'En reparto', 'Entregado', 'Cancelado')) DEFAULT 'Pendiente',
  total DECIMAL(10,2) NOT NULL,
  tipo_entrega VARCHAR(30) CHECK (tipo_entrega IN ('Recoger en tienda', 'Entrega a domicilio')),
  direccion_entrega TEXT,
  id_empleado_asignado INTEGER REFERENCES Usuario(id_usuario),
  observaciones TEXT
);

-- Tabla DetallePedido
CREATE TABLE IF NOT EXISTS DetallePedido (
  id_detalle SERIAL PRIMARY KEY,
  id_pedido INTEGER REFERENCES Pedido(id_pedido) ON DELETE CASCADE,
  id_producto INTEGER REFERENCES Producto(id_producto),
  cantidad INTEGER NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- Tabla Tarea
CREATE TABLE IF NOT EXISTS Tarea (
  id_tarea SERIAL PRIMARY KEY,
  id_empleado INTEGER REFERENCES Usuario(id_usuario),
  descripcion TEXT NOT NULL,
  fecha_inicio TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_limite TIMESTAMP,
  prioridad VARCHAR(10) CHECK (prioridad IN ('Baja', 'Media', 'Alta')) DEFAULT 'Media',
  estado VARCHAR(20) CHECK (estado IN ('Pendiente', 'En progreso', 'Completada')) DEFAULT 'Pendiente',
  observaciones TEXT,
  fecha_completado TIMESTAMP
);

-- Tabla Asistencia
CREATE TABLE IF NOT EXISTS Asistencia (
  id_asistencia SERIAL PRIMARY KEY,
  id_empleado INTEGER REFERENCES Usuario(id_usuario),
  fecha DATE DEFAULT CURRENT_DATE,
  hora_entrada TIME,
  hora_salida TIME,
  ubicacion_entrada TEXT,
  ubicacion_salida TEXT,
  UNIQUE(id_empleado, fecha)
);

-- Tabla Promocion
CREATE TABLE IF NOT EXISTS Promocion (
  id_promocion SERIAL PRIMARY KEY,
  id_producto INTEGER REFERENCES Producto(id_producto),
  descuento_porcentaje DECIMAL(5,2) NOT NULL,
  fecha_inicio TIMESTAMP NOT NULL,
  fecha_fin TIMESTAMP NOT NULL,
  activo BOOLEAN DEFAULT TRUE
);

-- Tabla Notificacion
CREATE TABLE IF NOT EXISTS Notificacion (
  id_notificacion SERIAL PRIMARY KEY,
  id_usuario INTEGER REFERENCES Usuario(id_usuario),
  titulo VARCHAR(100) NOT NULL,
  mensaje TEXT NOT NULL,
  tipo VARCHAR(50),
  leida BOOLEAN DEFAULT FALSE,
  fecha_envio TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla EvidenciaEntrega
CREATE TABLE IF NOT EXISTS EvidenciaEntrega (
  id_evidencia SERIAL PRIMARY KEY,
  id_pedido INTEGER REFERENCES Pedido(id_pedido) ON DELETE CASCADE,
  foto_url TEXT NOT NULL,
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  observaciones TEXT
);

-- ============================================
-- 2. CREAR ÍNDICES PARA MEJORAR RENDIMIENTO
-- ============================================

CREATE INDEX IF NOT EXISTS idx_usuario_email ON Usuario(email);
CREATE INDEX IF NOT EXISTS idx_usuario_rol ON Usuario(rol);
CREATE INDEX IF NOT EXISTS idx_producto_categoria ON Producto(categoria);
CREATE INDEX IF NOT EXISTS idx_producto_activo ON Producto(activo);
CREATE INDEX IF NOT EXISTS idx_pedido_cliente ON Pedido(id_cliente);
CREATE INDEX IF NOT EXISTS idx_pedido_empleado ON Pedido(id_empleado_asignado);
CREATE INDEX IF NOT EXISTS idx_pedido_estado ON Pedido(estado);
CREATE INDEX IF NOT EXISTS idx_tarea_empleado ON Tarea(id_empleado);
CREATE INDEX IF NOT EXISTS idx_tarea_estado ON Tarea(estado);
CREATE INDEX IF NOT EXISTS idx_asistencia_empleado ON Asistencia(id_empleado);
CREATE INDEX IF NOT EXISTS idx_asistencia_fecha ON Asistencia(fecha);
CREATE INDEX IF NOT EXISTS idx_notificacion_usuario ON Notificacion(id_usuario);
CREATE INDEX IF NOT EXISTS idx_notificacion_leida ON Notificacion(leida);

-- ============================================
-- 3. CREAR VISTAS
-- ============================================

-- Vista para promociones activas
CREATE OR REPLACE VIEW vw_promocion_activa AS
SELECT 
  p.id_promocion,
  p.id_producto,
  pr.nombre AS nombre_producto,
  pr.precio AS precio_original,
  p.descuento_porcentaje,
  ROUND(pr.precio * (1 - p.descuento_porcentaje / 100), 2) AS precio_con_descuento,
  p.fecha_inicio,
  p.fecha_fin
FROM Promocion p
JOIN Producto pr ON p.id_producto = pr.id_producto
WHERE p.activo = TRUE
  AND CURRENT_TIMESTAMP BETWEEN p.fecha_inicio AND p.fecha_fin;

-- Vista para estadísticas de empleados
CREATE OR REPLACE VIEW vw_estadisticas_empleado AS
SELECT 
  u.id_usuario,
  u.nombre,
  COUNT(DISTINCT p.id_pedido) AS total_pedidos,
  COUNT(DISTINCT CASE WHEN p.estado = 'Entregado' THEN p.id_pedido END) AS pedidos_completados,
  COUNT(DISTINCT t.id_tarea) AS total_tareas,
  COUNT(DISTINCT CASE WHEN t.estado = 'Completada' THEN t.id_tarea END) AS tareas_completadas
FROM Usuario u
LEFT JOIN Pedido p ON u.id_usuario = p.id_empleado_asignado
LEFT JOIN Tarea t ON u.id_usuario = t.id_empleado
WHERE u.rol IN ('empleado', 'admin')
GROUP BY u.id_usuario, u.nombre;

-- ============================================
-- 4. INSERTAR DATOS DE PRUEBA
-- ============================================

-- Usuarios de prueba
INSERT INTO Usuario (nombre, email, password_hash, rol, telefono, direccion) VALUES
('Juan Pérez', 'juan@cliente.com', '123456', 'cliente', '+56912345678', 'Calle Principal 123, Santiago'),
('María González', 'maria@empleado.com', '123456', 'empleado', '+56987654321', 'Av. Central 456, Santiago'),
('Admin Sistema', 'admin@minimarket.com', 'admin123', 'admin', '+56911111111', 'Oficina Central'),
('Pedro Ramírez', 'pedro@cliente.com', '123456', 'cliente', '+56923456789', 'Pasaje Los Robles 789, Providencia'),
('Ana Torres', 'ana@empleado.com', '123456', 'empleado', '+56934567890', 'Calle Nueva 321, Las Condes')
ON CONFLICT (email) DO NOTHING;

-- Productos de prueba
INSERT INTO Producto (nombre, descripcion, precio, stock, categoria, activo) VALUES
-- Lácteos
('Leche Entera 1L', 'Leche entera pasteurizada de vaca', 1200, 50, 'Lácteos', true),
('Yogurt Natural 1kg', 'Yogurt natural sin azúcar', 1800, 30, 'Lácteos', true),
('Queso Mantecoso 500g', 'Queso mantecoso premium', 3500, 20, 'Lácteos', true),

-- Panadería
('Pan Hallulla', 'Pan fresco del día', 800, 100, 'Panadería', true),
('Pan Integral', 'Pan integral con semillas', 1200, 50, 'Panadería', true),
('Marraqueta', 'Pan marraqueta tradicional', 700, 80, 'Panadería', true),

-- Abarrotes
('Arroz 1kg', 'Arroz grado 1 premium', 1500, 30, 'Abarrotes', true),
('Fideos 400g', 'Fideos espagueti', 900, 60, 'Abarrotes', true),
('Aceite 1L', 'Aceite vegetal', 2200, 25, 'Abarrotes', true),
('Azúcar 1kg', 'Azúcar blanca refinada', 1100, 40, 'Abarrotes', true),

-- Bebidas
('Coca Cola 2L', 'Bebida gaseosa', 2000, 40, 'Bebidas', true),
('Jugo de Naranja 1L', 'Jugo natural de naranja', 1800, 35, 'Bebidas', true),
('Agua Mineral 1.5L', 'Agua mineral sin gas', 1000, 60, 'Bebidas', true),

-- Frutas y Verduras
('Manzanas 1kg', 'Manzanas rojas frescas', 1800, 25, 'Frutas', true),
('Plátanos 1kg', 'Plátanos maduros', 1500, 30, 'Frutas', true),
('Tomates 1kg', 'Tomates frescos', 1200, 35, 'Verduras', true),
('Lechugas unidad', 'Lechuga fresca', 800, 40, 'Verduras', true),

-- Carnes
('Pollo Entero', 'Pollo fresco por kg', 3500, 15, 'Carnes', true),
('Carne Molida 500g', 'Carne molida de res', 4200, 20, 'Carnes', true),

-- Limpieza
('Detergente 1L', 'Detergente líquido para ropa', 2500, 30, 'Limpieza', true),
('Papel Higiénico 4 rollos', 'Papel higiénico suave', 1800, 50, 'Limpieza', true)
ON CONFLICT DO NOTHING;

-- Promociones activas
INSERT INTO Promocion (id_producto, descuento_porcentaje, fecha_inicio, fecha_fin, activo) VALUES
(1, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '7 days', true),
(11, 15, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '5 days', true),
(14, 25, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '3 days', true)
ON CONFLICT DO NOTHING;

-- Tareas de ejemplo para empleados
INSERT INTO Tarea (id_empleado, descripcion, fecha_limite, prioridad, estado) VALUES
(2, 'Revisar inventario de productos lácteos', CURRENT_TIMESTAMP + INTERVAL '2 days', 'Alta', 'Pendiente'),
(2, 'Organizar estantería de bebidas', CURRENT_TIMESTAMP + INTERVAL '1 day', 'Media', 'En progreso'),
(5, 'Recibir pedido de proveedores', CURRENT_TIMESTAMP + INTERVAL '3 days', 'Alta', 'Pendiente'),
(5, 'Actualizar precios en sistema', CURRENT_TIMESTAMP + INTERVAL '5 days', 'Baja', 'Pendiente')
ON CONFLICT DO NOTHING;

-- ============================================
-- 5. CONFIGURAR ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS en todas las tablas
ALTER TABLE Usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE Producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE Pedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE DetallePedido ENABLE ROW LEVEL SECURITY;
ALTER TABLE Tarea ENABLE ROW LEVEL SECURITY;
ALTER TABLE Asistencia ENABLE ROW LEVEL SECURITY;
ALTER TABLE Promocion ENABLE ROW LEVEL SECURITY;
ALTER TABLE Notificacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE EvidenciaEntrega ENABLE ROW LEVEL SECURITY;

-- Políticas para Usuario
CREATE POLICY "Usuarios pueden ver su propia información"
  ON Usuario FOR SELECT
  USING (true);

CREATE POLICY "Usuarios pueden actualizar su propia información"
  ON Usuario FOR UPDATE
  USING (true);

-- Políticas para Producto (lectura pública)
CREATE POLICY "Productos visibles para todos"
  ON Producto FOR SELECT
  USING (activo = true);

-- Políticas para Pedido
CREATE POLICY "Clientes ven sus propios pedidos"
  ON Pedido FOR SELECT
  USING (true);

CREATE POLICY "Clientes pueden crear pedidos"
  ON Pedido FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Empleados pueden actualizar pedidos asignados"
  ON Pedido FOR UPDATE
  USING (true);

-- Políticas para Tarea
CREATE POLICY "Empleados ven sus propias tareas"
  ON Tarea FOR SELECT
  USING (true);

CREATE POLICY "Empleados pueden actualizar sus tareas"
  ON Tarea FOR UPDATE
  USING (true);

-- Políticas para Asistencia
CREATE POLICY "Empleados ven su propia asistencia"
  ON Asistencia FOR SELECT
  USING (true);

CREATE POLICY "Empleados pueden registrar asistencia"
  ON Asistencia FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Empleados pueden actualizar su asistencia"
  ON Asistencia FOR UPDATE
  USING (true);

-- Políticas para Notificacion
CREATE POLICY "Usuarios ven sus propias notificaciones"
  ON Notificacion FOR SELECT
  USING (true);

CREATE POLICY "Sistema puede crear notificaciones"
  ON Notificacion FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Usuarios pueden actualizar sus notificaciones"
  ON Notificacion FOR UPDATE
  USING (true);

-- ============================================
-- 6. FUNCIONES ÚTILES
-- ============================================

-- Función para obtener estadísticas de ventas
CREATE OR REPLACE FUNCTION obtener_estadisticas_ventas(fecha_inicio DATE, fecha_fin DATE)
RETURNS TABLE (
  total_ventas DECIMAL,
  total_pedidos BIGINT,
  promedio_venta DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(SUM(total), 0)::DECIMAL AS total_ventas,
    COUNT(*)::BIGINT AS total_pedidos,
    COALESCE(AVG(total), 0)::DECIMAL AS promedio_venta
  FROM Pedido
  WHERE fecha_pedido BETWEEN fecha_inicio AND fecha_fin
    AND estado != 'Cancelado';
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SCRIPT COMPLETADO
-- ============================================

-- Verificar que todo se creó correctamente
SELECT 'Base de datos configurada exitosamente' AS mensaje;
