# language: es
Característica: Menú interactivo de La Pluma
  Como cliente en la mesa
  Quiero explorar el menú desde mi celular
  Para decidir qué pedir sin descargar imágenes

  Escenario: Ver bebidas destacadas en el hero
    Dado que abro el menú
    Entonces veo la palabra de la bebida destacada dividida en dos mitades
    Y veo su nombre, descripción y precio en pesos

  Escenario: Cambiar de bebida destacada
    Dado que estoy en la última bebida destacada
    Cuando presiono "siguiente" o deslizo a la izquierda
    Entonces regreso a la primera bebida destacada
    Y cambian los colores de fondo y acento

  Escenario: Precios con tamaños o temperaturas
    Dado un producto con precios "Caliente 10oz", "Fría 16oz" y "Frappé 16oz"
    Cuando veo el producto en el menú
    Entonces veo cada opción con su precio

  Escenario: Buscar sin acentos
    Dado que escribo "frappe" en la búsqueda
    Entonces veo "Frappé Taro" y "Frappe Matcha"
    Y las secciones sin coincidencias se ocultan

  Escenario: Búsqueda sin resultados
    Dado que escribo "sushi" en la búsqueda
    Entonces veo un mensaje de que no hay resultados

  Escenario: Explorar categorías sin scroll infinito
    Dado que bajo del hero
    Entonces veo tarjetas de categorías de "Bebidas", con foto cuando existe
    Y cada tarjeta muestra cuántos productos tiene y desde qué precio

  Escenario: Cambiar de grupo
    Cuando toco "Cocina"
    Entonces las tarjetas cambian a las categorías de cocina con animación

  Escenario: Abrir una categoría
    Cuando toco la tarjeta "Chilaquiles"
    Entonces se abre una hoja con sus productos y precios
    Y puedo cerrarla con el botón, con Escape o tocando el fondo

  Escenario: Ir del hero a su categoría
    Dado que veo "Iced Matcha Latte" en el hero
    Cuando toco "Ver en el menú"
    Entonces se abre la hoja de "Matcha"
