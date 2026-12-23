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
    Y dos alas de plumas se cierran sobre la pantalla con los colores de la nueva bebida
    Y al abrirse sueltan plumas y un abanico se despliega detrás del vaso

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

  Escenario: Explorar categorías en filas tipo carrusel
    Dado que bajo del hero
    Entonces veo una fila por grupo: "Bebidas", "Cocina" y "Postres"
    Y cada fila se desliza de lado con las tarjetas de sus categorías, con foto cuando existe
    Y cada tarjeta muestra su nombre en grande detrás de la foto
    Y en computadora cada fila tiene flechas para avanzar y regresar

  Escenario: Saltar a un grupo
    Cuando toco "Cocina" en la barra
    Entonces la página baja hasta la fila de Cocina
    Y al hacer scroll la barra marca el grupo de la fila que estoy viendo

  Escenario: Abrir una categoría
    Cuando toco la tarjeta "Chilaquiles"
    Entonces se abre una hoja con sus productos y precios
    Y puedo cerrarla con el botón, con Escape o tocando el fondo

  Escenario: Ir del hero a su categoría
    Dado que veo "Iced Matcha Latte" en el hero
    Cuando toco "Ver en el menú"
    Entonces se abre la hoja de "Matcha"

  Escenario: Resaltar la búsqueda
    Dado que escribo "frappe" en la búsqueda
    Entonces "Frappé" aparece resaltado en cada resultado

  Escenario: Arrastrar la bebida destacada
    Cuando arrastro el vaso con el dedo y lo suelto lejos del centro
    Entonces pasa a la siguiente bebida
    Pero si lo suelto cerca del centro regresa a su lugar

  Escenario: Bebidas destacadas en automático
    Dado que no estoy tocando ni señalando el hero
    Entonces cada 8 segundos pasa a la siguiente bebida destacada

  Escenario: Animación de entrada
    Dado que abro el menú
    Entonces veo la marca "La Pluma" aparecer letra por letra
    Y una pluma flota sobre la marca
    Y si toco la pantalla la animación se salta
    Y con movimiento reducido no hay animación de entrada

  Escenario: Elegir entre reseña y menú al entrar
    Dado que la intro dibuja la pluma y escribe "La Pluma"
    Entonces aparecen dos opciones: "Ver el menú" y "Déjanos tu reseña"
    Cuando toco "Ver el menú"
    Entonces la pluma cae, las alas se cierran y al abrirse aparece la primera bebida
    Cuando en cambio toco "Déjanos tu reseña"
    Entonces se abre el formulario de reseña de Google del café en otra pestaña
    Y si el enlace trae "?place=<Place ID>" se usa ese lugar

  Escenario: Tour guiado en la primera visita
    Dado que es mi primera visita
    Cuando termina la animación de entrada
    Entonces aparece un tour de 5 pasos que resalta cada parte del menú
    Y puedo avanzar con "Siguiente", regresar con "Atrás" o salir con "Saltar"
    Y al terminar o saltar el tour no vuelve a aparecer solo

  Escenario: Repetir el tour
    Dado que ya vi el tour
    Cuando toco el botón "?" del encabezado
    Entonces el tour empieza de nuevo desde el paso 1

  Escenario: Celular sin gráficos 3D
    Dado que el dispositivo no puede dibujar las plumas o no cargan a tiempo
    Entonces el hero funciona con las fotos y la palabra sin plumas
    Y la entrada pasa las bebidas destacadas y abre un círculo hacia el menú

  Escenario: Plumas con movimiento reducido
    Dado que el dispositivo pide movimiento reducido
    Cuando cambio de bebida
    Entonces el abanico aparece ya abierto, sin alas ni plumas en el aire

  Escenario: Celular modesto
    Dado que el celular dibuja las plumas a menos de 26 cuadros por segundo
    Entonces baja su resolución por pasos hasta que se mueva fluido
