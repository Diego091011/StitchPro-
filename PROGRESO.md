# StitchPro · Estado del proyecto

Web app (HTML/CSS/JS vanilla, módulos ES) + Supabase. Se prueba con Live Server (sin npm ni Electron por ahora).
Supabase: proyecto `hiyxzsirjrlchsoiwfot` (https://hiyxzsirjrlchsoiwfot.supabase.co). Auth por correo, RLS por `user_id` en todas las tablas.

## Forma de trabajar
- Paso a paso, un módulo a la vez, cada página con su propio HTML + JS + CSS.
- Entregar archivos sueltos (no .zip) y decir en qué carpeta va cada uno.
- Respuestas cortas, sin explicar de más.
- Cada archivo entregado debe reemplazar al anterior: si una página se ve mal, primero revisar que tenga la versión nueva.

## Estructura
```
index.html (router)  login.html  dashboard.html  catalogo.html  clientes.html
pedidos.html  inventario.html  config.html
assets/css/  base · layout · components · dashboard · login · pedidos · config
js/calculator.js            fórmulas puras (C_min, E_min, C_neto, P_final)
js/core/    supabaseClient · auth · shell · utils · icons · charts · theme · decor
            modal · receta · orden · recibo · consumo · estimador · notificaciones · perfil
js/services/index.js        acceso a Supabase
js/pages/   login · dashboard · catalogo · clientes · pedidos · inventario · config
```
Guardia de sesión: `requireAuth()` en páginas protegidas, `redirectIfAuth()` en login (sin onAuthStateChange → sin bucles).

## Base de datos (cambios sobre el esquema original)
- `inventario`: + `unidad_compra`, `precio_compra`, `cantidad_por_compra`, `notas`; `costo_unidad` = costo por unidad de uso (numeric 14,6); categoría libre (texto).
- `categorias_inventario`: categorías propias por usuario.
- `servicios` (= catálogo/recetas): + `prenda`, `notas`.
- `pedidos`: + `items` (jsonb, foto de cada ítem: precio, minutos, costo_neto, insumos), `notas`, `stock_descontado`; `servicio_id` ahora opcional.
- `pagos`: abonos por pedido (monto, método, nota, fecha).
- `configuracion_global`: + `nombre_taller`, `telefono_taller`, `direccion_taller`, `pie_recibo`, `margen_defecto`, `ancho_tela_cm`, `merma_pct`, `dias_entrega`.
- Triggers: `pedidos_before` (descuenta/devuelve stock al pasar a/desde "en proceso" o al borrar; recalcula `pagado`) y `pagos_after`.

## Módulos hechos
- **Login / router**, **Dashboard** (KPIs con sparklines, calculadora rápida con catálogo, órdenes recientes, crear orden).
- **Inventario** preciso (compra vs uso, costo por yarda/metro, stock en ambas unidades, +Stock, categorías propias).
- **Catálogo** de recetas (arreglos y prendas con materiales, precio en vivo, duplicar).
- **Clientes** con 22 medidas agrupadas, ficha de medidas, WhatsApp y **Calcular prenda** (tela y materiales por medidas → orden).
- **Órdenes**: varios ítems, descuento, estados con cambio directo, abonos, recibo imprimible, WhatsApp, descuento automático de stock.
- **Configuración**: costos con vista previa por minuto, valores por defecto, datos del taller, respaldo JSON.
- **Diseño**: neón, modo claro/oscuro, iconos SVG, campana de notificaciones, perfil (taller, tema, contraseña), cierre de sesión con confirmación. Cotizador viejo retirado.

## Pendiente / ideas
- Revisión general del flujo completo (insumo → receta → cliente → orden → abono → recibo).
- Reportes (ventas, utilidad, consumo de materiales).
- Opcional: IVA y costos indirectos, múltiples máquinas, empaquetar en Electron, IA para sugerir consumos (vía función de Supabase, sin exponer claves).
- Nota: "Contorno de ciza" se dejó con ese nombre; confirmar si es otra medida.
