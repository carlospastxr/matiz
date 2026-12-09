# Matiz · Sentir, pensar, actuar

Herramienta de apoyo basada en la **terapia cognitivo-conductual (TCC)**. Ayuda a identificar lo que sientes, entender qué pensamiento hay detrás y encontrar otra forma de verlo, para que el sentimiento se suavice y cambie la forma de actuar.

> Matiz es una herramienta de apoyo. **No sustituye** la evaluación ni el tratamiento de un profesional de la salud mental.

## Cómo abrirla

- **La forma más fácil:** doble clic en `index.html`. Se abre en el navegador y funciona.
- **Con el modo sin conexión e instalación como app:** en una terminal, dentro de esta carpeta, ejecuta `node servidor.js` y abre <http://localhost:8080>.

## Qué hace

| Pantalla | Para qué sirve |
|---|---|
| **Contarlo hablando** | En el primer paso se puede contar con la voz (o escribiendo) qué pasa. La app sugiere las emociones que reconoce en lo que cuentas y usa el relato como punto de partida de la situación. Todos los campos tienen botón de dictado. |
| **Registro guiado** | 7 pasos y un resumen: emoción → de dónde viene → pensamiento → acción → mirar el pensamiento con lupa → otra forma de verlo → cómo te sientes ahora. |
| **Resumen** | Los dos triángulos, antes y después, y cuánto ha cambiado la intensidad. |
| **Historial** | Todos los registros, emociones y trampas que más se repiten, y la evolución. Se pueden imprimir o guardar en PDF para llevarlos a consulta. |
| **Aprender** | Explicación del triángulo, de las emociones y de las trampas del pensamiento. |
| **Ayuda ahora** | Teléfonos de crisis (024, 112, Teléfono de la Esperanza), respiración guiada y ejercicio 5-4-3-2-1. |
| **Privacidad** | Copia de seguridad, restaurar y borrar todo. |

## Decisiones importantes

- **Primero el sentimiento.** El registro empieza por identificar la emoción, como se trabaja en consulta. La acción se registra como reflejo de cómo te sientes. El objetivo es cambiar el sentimiento a través del pensamiento.
- **El nuevo pensamiento no tiene que ser positivo**, sino más justo y equilibrado (enfoque de C. Padesky). Basta con que la emoción pase a ser más neutra.
- **Privacidad.** Todo se guarda solo en el navegador del dispositivo (`localStorage`). No hay servidores, cuentas ni analítica. Única excepción: el dictado por voz usa el reconocimiento de voz del navegador (Google en Chrome, Apple en Safari), que puede procesar el audio en sus servidores. La app lo explica en el paso 1 y en «Privacidad».
- **Las sugerencias de emociones nunca se marcan solas.** La persona elige siempre qué siente.
- **Identidad visual: tres colores que se mezclan.** Sentir (coral), Pensar (azul lavanda) y Actuar (verde menta) son tres círculos translúcidos que se solapan. Un matiz es un tono de color y también un pequeño cambio de mirada. Base azul noche: los azules y verdes se asocian a menos activación; el coral, único color cálido, se reserva para la emoción.
- **Tipografía propia:** Bricolage Grotesque (títulos) y Figtree (texto), con licencia libre SIL OFL 1.1. Están en `fonts/` junto con sus licencias, así que funcionan sin internet.
- **En el resumen, el círculo de Sentir encoge o crece** según la intensidad de la emoción antes y después.
- **Cada emoción tiene su definición** (como en la app How We Feel). Ponerle el nombre exacto a lo que sentimos ya reduce su intensidad (Lieberman y cols., 2007).
- **El momento del cambio se ve:** al terminar, la tríada grande pasa del antes al después y la cifra de intensidad baja con ella.
- **Tu evolución:** el historial muestra, registro a registro, de dónde partía la emoción y dónde acabó. Anillo = antes, punto = después (forma y color, apto para daltonismo).
- **Cada familia de emociones tiene su personaje** (estallido, gota, contorno que tiembla, piedra que se encoge, cuadrado que se arruga, círculo en calma). Su cara cambia con la intensidad, sin caer en emoticonos infantiles.
- **Frases para empezar en primera persona** («Ahora mismo me siento…») para escribir o dictar sin quedarse en blanco.
- **Historial en lenguaje sencillo**, sin rachas ni culpa.
- **El procedimiento se explica** en la bienvenida (tres pantallas) y en la portada, como un recorrido de siete paradas.
- **Seguridad.** Si lo que escribe la persona incluye expresiones de riesgo, se muestran con calma los recursos de ayuda. El botón «Ayuda ahora» está siempre visible.
- **Accesible.** Contraste AA, navegación con teclado, lectores de pantalla, modo oscuro automático y menos animaciones para quien lo prefiera.

## Diseño (versión 3): de dónde sale cada idea

Para la versión 3 rediseñamos casi todo. Antes visitamos y estudiamos webs premiadas (Awwwards, Apple Design Awards) y apps de referencia en bienestar emocional. Las capturas y el análisis completo están en `docs/investigacion/index.html`.

| Idea en Matiz | De dónde sale |
|---|---|
| **Un personaje para cada emoción** (enfado, tristeza, miedo, vergüenza, rechazo y calma). Tienen forma, color y cara propios, y la cara cambia según la intensidad, de 0 a 10. | How We Feel (Yale), Headspace (rediseño 2024), Finch y Gentler Streak (Apple Design Award) |
| **Burbujas de emociones** alrededor del personaje de cada familia | How We Feel |
| **Mapa del cuerpo** con puntos que laten donde notas la emoción | Vibrant Wellness (Awwwards, Sitio del Día) y los mapas corporales de las emociones de Nummenmaa y cols. (PNAS, 2014) |
| **Escenarios de noche con auras de color y grano** para los momentos importantes. Papel crema para leer y escribir. | Mira Life, Highful Minds, Headspace |
| **Titulares enormes** mezclando Bricolage Grotesque con Georgia cursiva en la palabra clave | Gentler Streak, Lando Norris (Awwwards, Sitio del Año) |
| **La historia del triángulo contada con el scroll**: el enfado baja de 8 a 3 al cambiar el pensamiento | Stoic, Highful Minds |
| **Palabras que se iluminan al bajar** y **cinta de emociones** en movimiento | Mira Life, Lando Norris |
| **Anillo de texto que gira** («un pensamiento no es un hecho») | Stoic |
| **Barras flotantes de cristal** | Gentler Streak, Mira Life |
| **Historial como un tapiz**: cada registro es una franja del color de la emoción al verde de la calma | Every day is a gift (Awwwards) |
| **El personaje se calma en directo** en el resumen, con una pequeña celebración | Gentler Streak |
| Historial en frases sencillas, **sin rachas ni culpa** | Gentler Streak |
| Ponerle nombre a una emoción reduce su intensidad | Lieberman y cols. (2007) |

Todo está hecho sin librerías externas. Las animaciones se apagan si el dispositivo pide «reducir movimiento». `docs/personajes.html` muestra todos los personajes en cuatro intensidades.
## Estructura del código

```
index.html            Estructura de la página (cabecera, navegación, zona principal)
css/styles.css        Todo el diseño, organizado por secciones
fonts/                Las dos tipografías (.woff2) y sus licencias
js/data.js            Contenido clínico: emociones, trampas, preguntas, teléfonos
js/store.js           Guardar y leer los registros en el dispositivo
js/triangle.js        Dibujo del triángulo en SVG
js/matices.js         Los personajes de las emociones (forma, color y cara según la intensidad)
js/app.js             Pantallas, registro guiado, navegación y eventos
manifest.webmanifest  Datos para instalarla como app en el móvil
sw.js                 Funcionamiento sin conexión
icons/                Iconos de la app
servidor.js           Servidor local para probarla (opcional)
docs/                 Investigación de diseño y hoja de personajes
```

Para cambiar textos clínicos (emociones, preguntas, teléfonos), solo hay que tocar `js/data.js`.

## Base

- Beck, A. T. Terapia cognitiva de la depresión.
- Greenberger, D. y Padesky, C. *El control de tu estado de ánimo*.
- Burns, D. *Sentirse bien*.
- Línea 024 de atención a la conducta suicida, Ministerio de Sanidad.
