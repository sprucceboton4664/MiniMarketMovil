export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      usuario: {
        Row: {
          id_usuario: number
          usuario: string
          contrasena: string
          rol: string
        }
        Insert: {
          id_usuario?: number
          usuario: string
          contrasena: string
          rol: string
        }
        Update: {
          id_usuario?: number
          usuario?: string
          contrasena?: string
          rol?: string
        }
      }
      cliente: {
        Row: {
          id_cliente: number
          nombre: string
          tipo: string
          ci_ruc: string
          direccion: string | null
          telefono: string | null
          credito: number
          id_usuario: number | null
        }
        Insert: {
          id_cliente?: number
          nombre: string
          tipo: string
          ci_ruc: string
          direccion?: string | null
          telefono?: string | null
          credito?: number
          id_usuario?: number | null
        }
        Update: {
          id_cliente?: number
          nombre?: string
          tipo?: string
          ci_ruc?: string
          direccion?: string | null
          telefono?: string | null
          credito?: number
          id_usuario?: number | null
        }
      }
      empleado: {
        Row: {
          id_empleado: number
          nombre: string
          direccion: string | null
          telefono: string | null
          rol: string | null
          fecha_ingreso: string | null
          id_usuario: number | null
          tipo_cargo: string | null
        }
        Insert: {
          id_empleado?: number
          nombre: string
          direccion?: string | null
          telefono?: string | null
          rol?: string | null
          fecha_ingreso?: string | null
          id_usuario?: number | null
          tipo_cargo?: string | null
        }
        Update: {
          id_empleado?: number
          nombre?: string
          direccion?: string | null
          telefono?: string | null
          rol?: string | null
          fecha_ingreso?: string | null
          id_usuario?: number | null
          tipo_cargo?: string | null
        }
      }
      producto: {
        Row: {
          id_producto: number
          codigo: string
          nombre: string
          categoria: string | null
          precio: number
          stock: number
          fecha_vencimiento: string | null
          imagen_url: string | null
        }
        Insert: {
          id_producto?: number
          codigo: string
          nombre: string
          categoria?: string | null
          precio: number
          stock?: number
          fecha_vencimiento?: string | null
          imagen_url?: string | null
        }
        Update: {
          id_producto?: number
          codigo?: string
          nombre?: string
          categoria?: string | null
          precio?: number
          stock?: number
          fecha_vencimiento?: string | null
          imagen_url?: string | null
        }
      }
      venta: {
        Row: {
          id_venta: number
          id_cliente: number
          id_empleado: number
          fecha: string
          total: number | null
        }
        Insert: {
          id_venta?: number
          id_cliente: number
          id_empleado: number
          fecha?: string
          total?: number | null
        }
        Update: {
          id_venta?: number
          id_cliente?: number
          id_empleado?: number
          fecha?: string
          total?: number | null
        }
      }
      detalle_venta: {
        Row: {
          id_detalle_venta: number
          id_venta: number
          id_producto: number
          cantidad: number
          precio_unitario: number
        }
        Insert: {
          id_detalle_venta?: number
          id_venta: number
          id_producto: number
          cantidad: number
          precio_unitario: number
        }
        Update: {
          id_detalle_venta?: number
          id_venta?: number
          id_producto?: number
          cantidad?: number
          precio_unitario?: number
        }
      }
      reparto: {
        Row: {
          id_reparto: number
          id_empleado: number
          id_venta: number
          fecha: string
          estado: string | null
        }
        Insert: {
          id_reparto?: number
          id_empleado: number
          id_venta: number
          fecha?: string
          estado?: string | null
        }
        Update: {
          id_reparto?: number
          id_empleado?: number
          id_venta?: number
          fecha?: string
          estado?: string | null
        }
      }
      asistencia: {
        Row: {
          id_asistencia: number
          id_empleado: number
          fecha: string
          hora_entrada: string | null
          hora_salida: string | null
        }
        Insert: {
          id_asistencia?: number
          id_empleado: number
          fecha: string
          hora_entrada?: string | null
          hora_salida?: string | null
        }
        Update: {
          id_asistencia?: number
          id_empleado?: number
          fecha?: string
          hora_entrada?: string | null
          hora_salida?: string | null
        }
      }
      promocion: {
        Row: {
          id_promocion: number
          id_producto: number
          descuento: number
          fecha_inicio: string | null
          fecha_fin: string | null
        }
        Insert: {
          id_promocion?: number
          id_producto: number
          descuento?: number
          fecha_inicio?: string | null
          fecha_fin?: string | null
        }
        Update: {
          id_promocion?: number
          id_producto?: number
          descuento?: number
          fecha_inicio?: string | null
          fecha_fin?: string | null
        }
      }
      proveedor: {
        Row: {
          id_proveedor: number
          nombre: string
          contacto: string | null
          telefono: string | null
          direccion: string | null
        }
        Insert: {
          id_proveedor?: number
          nombre: string
          contacto?: string | null
          telefono?: string | null
          direccion?: string | null
        }
        Update: {
          id_proveedor?: number
          nombre?: string
          contacto?: string | null
          telefono?: string | null
          direccion?: string | null
        }
      }
      orden_compra: {
        Row: {
          id_orden: number
          id_proveedor: number
          fecha: string
          estado: string | null
        }
        Insert: {
          id_orden?: number
          id_proveedor: number
          fecha?: string
          estado?: string | null
        }
        Update: {
          id_orden?: number
          id_proveedor?: number
          fecha?: string
          estado?: string | null
        }
      }
      detalle_orden: {
        Row: {
          id_detalle_orden: number
          id_orden: number
          id_producto: number
          cantidad: number
        }
        Insert: {
          id_detalle_orden?: number
          id_orden: number
          id_producto: number
          cantidad: number
        }
        Update: {
          id_detalle_orden?: number
          id_orden?: number
          id_producto?: number
          cantidad?: number
        }
      }
      inventario: {
        Row: {
          id_inventario: number
          id_producto: number
          cantidad: number
          fecha_ingreso: string
        }
        Insert: {
          id_inventario?: number
          id_producto: number
          cantidad: number
          fecha_ingreso: string
        }
        Update: {
          id_inventario?: number
          id_producto?: number
          cantidad?: number
          fecha_ingreso?: string
        }
      }
      devolucion: {
        Row: {
          id_devolucion: number
          id_detalle_venta: number
          fecha: string
          cantidad: number
        }
        Insert: {
          id_devolucion?: number
          id_detalle_venta: number
          fecha?: string
          cantidad: number
        }
        Update: {
          id_devolucion?: number
          id_detalle_venta?: number
          fecha?: string
          cantidad?: number
        }
      }
      horario_empleado: {
        Row: {
          id_horario: number
          id_empleado: number
          turno: string | null
          dia: string
          es_festivo: boolean
        }
        Insert: {
          id_horario?: number
          id_empleado: number
          turno?: string | null
          dia: string
          es_festivo?: boolean
        }
        Update: {
          id_horario?: number
          id_empleado?: number
          turno?: string | null
          dia?: string
          es_festivo?: boolean
        }
      }
    }
    Views: {
      [_: string]: never
    }
    Functions: {
      [_: string]: never
    }
    Enums: {
      [_: string]: never
    }
  }
}
