// Temario PAES por sesiones (ejes y sub ejes de Filadd). Cada sesión cabe en un bloque de 1 h 30.
// Formato:  # materia | código | eje | tema | dificultad 1-3 | aviso opcional
//           Un título que parte con «*» se deja para el final (no estaba en el temario oficial de Invierno 2026).
//           - título | tipo | qué aprender (separado por ;) | pregunta >> respuesta | pregunta >> respuesta
// Tipos: calc (se calcula) · proc (pasa por etapas) · names (muchos nombres) · comp (cosas que se confunden) · mapa (muchas partes) · text (textos)
const RAW = String.raw`
# M1 | 1.1 | Números | Enteros y racionales | 2
- Enteros: orden, suma y resta | calc | Ubicar negativos en la recta; Sumar y restar con distinto signo; Qué pasa al restar un negativo; Valor absoluto | ¿Cuánto es –7 – (–3)? >> –4, porque restar un negativo es sumar: –7 + 3. | ¿Cuál es mayor: –8 o –5? >> –5, porque está más a la derecha en la recta.
- Enteros: multiplicación, división y prioridad | calc | Regla de los signos; Orden: paréntesis, potencias, × y ÷, + y –; Múltiplos, divisores y primos; Problemas con enteros | ¿Cuánto es 6 – 2 · (–4)? >> 14, porque primero se multiplica: 6 + 8. | ¿Qué signo tiene (–)·(–)·(–)? >> Negativo, porque hay una cantidad impar de signos menos.
- Racionales: fracciones y decimales | calc | Fracciones equivalentes y simplificar; Fracciones negativas; Pasar de fracción a decimal; Pasar de decimal finito y periódico a fracción | ¿Qué fracción es 0,75? >> 3/4, porque 75/100 simplificado por 25 es 3/4. | ¿Qué fracción es 0,333…? >> 1/3 (periódico puro: 3/9).
- Racionales: orden, suma y resta | calc | Comparar fracciones; Mínimo común denominador; Sumar y restar; Número mixto | ¿Cuánto es 1/2 + 1/3? >> 5/6, porque 3/6 + 2/6. | ¿Cuál es mayor: 3/5 o 2/3? >> 2/3, porque 10/15 es mayor que 9/15.
- Racionales: multiplicación, división y problemas | calc | Multiplicar en línea y simplificar antes; Dividir por el inverso; Fracción de una cantidad; Problemas tipo DEMRE | ¿Cuánto es 3/4 ÷ 1/2? >> 3/2, porque se multiplica por el inverso: 3/4 · 2/1. | ¿Cuánto son los 2/5 de 60? >> 24, porque 60 ÷ 5 · 2.

# M1 | 1.2 | Números | Porcentajes | 1
- Calcular porcentajes | calc | Porcentaje como fracción y decimal; Porcentaje de una cantidad; Qué porcentaje es A de B; Encontrar el total | ¿Cuánto es el 15% de 80? >> 12, porque 0,15 · 80. | Si 30 es el 20% de un número, ¿cuál es? >> 150, porque 30 ÷ 0,2.
- Variaciones porcentuales | calc | Aumentos y descuentos con un solo factor; Descuentos sucesivos; Volver al precio original; Preguntas tipo DEMRE | ¿Por cuánto multiplicas para descontar un 25%? >> Por 0,75, porque te queda el 75%. | ¿Subir 10% y después bajar 10% deja igual? >> No: 1,1 · 0,9 = 0,99. Queda un 1% menos.

# M1 | 1.3 | Números | Potencias y raíces | 3
- Potencias y sus propiedades | calc | Base y exponente; Multiplicar y dividir con igual base; Potencia de una potencia; Exponente cero y negativo | ¿Cuánto es 2³ · 2⁴? >> 2⁷, porque con igual base se suman los exponentes. | ¿Cuánto es 5⁻²? >> 1/25, porque el exponente negativo invierte la base.
- Notación científica y crecimiento | calc | Escribir números muy grandes y muy chicos; Multiplicar y dividir en notación científica; Crecimiento y decrecimiento exponencial; Problemas DEMRE | ¿Cómo se escribe 0,00045 en notación científica? >> 4,5 · 10⁻⁴. | Una colonia de 100 se duplica cada hora. ¿Cuántas hay en 3 horas? >> 800, porque 100 · 2³.
- Raíces: qué son y cómo operan | calc | Cuándo existe una raíz; Raíz como potencia con fracción; Multiplicar y dividir raíces; Raíz de una raíz | ¿Cómo se escribe √5 como potencia? >> 5 elevado a 1/2. | ¿Existe √(–9) en los números reales? >> No: ningún número real al cuadrado da negativo.
- Raíces: descomponer, sumar y racionalizar | calc | Sacar factores de la raíz; Sumar solo raíces iguales; Racionalizar; Problemas DEMRE | ¿Cuánto es √50? >> 5√2, porque 50 = 25 · 2. | ¿Cómo se racionaliza 6/√3? >> 2√3, porque se multiplica arriba y abajo por √3: 6√3/3.

# M1 | 2.1 | Álgebra y funciones | Expresiones algebraicas | 2
- Términos semejantes y evaluar | calc | Coeficiente y parte literal; Reducir términos semejantes; Quitar paréntesis; Evaluar una expresión | ¿Cuánto es 3x + 2y – x? >> 2x + 2y. | ¿Qué pasa con los signos en –(a – b)? >> Cambian todos: –a + b.
- Multiplicar y productos notables | calc | Multiplicar monomio por polinomio; Binomio por binomio; Cuadrado de binomio; Suma por diferencia | ¿Cuánto es (x + 3)²? >> x² + 6x + 9. No olvides el doble producto. | ¿Cuánto es (x + 5)(x – 5)? >> x² – 25.
- Factorizar: factor común y diferencia de cuadrados | calc | Factor común; Diferencia de cuadrados; Reconocer cuál usar; Comprobar multiplicando | ¿Cómo factorizas 6x² + 9x? >> 3x(2x + 3). | ¿Cómo factorizas x² – 49? >> (x + 7)(x – 7).
- Factorizar trinomios y problemas | calc | Trinomio cuadrado perfecto; Trinomio x² + bx + c; Suma y diferencia de cubos; Expresar áreas y problemas | ¿Cómo factorizas x² + 5x + 6? >> (x + 2)(x + 3), porque suman 5 y multiplican 6. | ¿Cómo factorizas x² – 10x + 25? >> (x – 5)².

# M1 | 2.2 | Álgebra y funciones | Proporcionalidad | 1
- Razones, proporciones y directa | calc | Razón entre dos cantidades; Proporción y producto cruzado; Proporcionalidad directa y su constante; Escalas | ¿Cómo reconoces que dos variables son directas? >> Su división siempre da lo mismo: y/x = k. | Si 3 kg cuestan $4.500, ¿cuánto cuestan 5 kg? >> $7.500, porque cada kilo vale $1.500.
- Proporcionalidad inversa y problemas | calc | Proporcionalidad inversa y su constante; Distinguir directa de inversa; Gráficos de cada una; Problemas tipo DEMRE | ¿Qué se mantiene constante en la proporcionalidad inversa? >> El producto: x · y = k. | Si 4 personas tardan 6 días, ¿cuánto tardan 8 al mismo ritmo? >> 3 días, porque 4 · 6 = 24 y 24 ÷ 8 = 3.

# M1 | 2.3 | Álgebra y funciones | Ecuaciones e inecuaciones | 2
- Ecuaciones lineales | calc | Qué es una ecuación; Despejar con operaciones inversas; Con paréntesis; Comprobar la solución | Resuelve 3x – 5 = 10 >> x = 5. | ¿Qué haces con un número que suma al pasarlo al otro lado? >> Pasa restando: se resta en ambos lados.
- Ecuaciones con fracciones y literales | calc | Eliminar denominadores; Ecuaciones literales; Despejar una fórmula; Sin solución o infinitas soluciones | Resuelve x/2 + 1 = 4 >> x = 6. | Despeja m en F = m · a >> m = F/a.
- Inecuaciones lineales | calc | Resolver como ecuación; Cuándo se da vuelta el signo; Intervalos; Representar en la recta | ¿Cuándo se invierte el signo de una inecuación? >> Al multiplicar o dividir por un número negativo. | Resuelve –2x < 6 >> x > –3.
- Problemas con ecuaciones e inecuaciones | calc | Pasar del enunciado al álgebra; Frases típicas: el doble, a lo más, al menos; Plantear, resolver y responder lo que piden; Problemas DEMRE | ¿Cómo se escribe «al menos 5»? >> x ≥ 5. | ¿Cómo se escribe «el doble de un número, menos 3»? >> 2x – 3.

# M1 | 2.4 | Álgebra y funciones | Sistemas de ecuaciones | 2
- La recta y los sistemas 2×2 | calc | Ecuación de la recta y pendiente; Qué significa resolver un sistema; Solución gráfica; Una, ninguna o infinitas soluciones | ¿Qué es la solución de un sistema en el gráfico? >> El punto donde se cortan las rectas. | ¿Cuándo un sistema no tiene solución? >> Cuando las rectas son paralelas y distintas.
- Sustitución, igualación y reducción | calc | Los tres métodos; Cuál conviene en cada caso; Comprobar en ambas ecuaciones | Resuelve x + y = 7, x – y = 3 >> x = 5, y = 2 (sumando ambas: 2x = 10). | ¿Cuándo conviene sustitución? >> Cuando una incógnita ya está despejada o es fácil de despejar.
- Problemas con sistemas | calc | Definir las incógnitas; Escribir las dos ecuaciones; Problemas de edades, precios y mezclas; Preguntas DEMRE | ¿Qué es lo primero que escribes en un problema de sistemas? >> Qué representa cada letra. | 2 cafés y 1 pan cuestan $5.000; 1 café y 1 pan, $3.000. ¿Cuánto vale el café? >> $2.000: se restan las ecuaciones.

# M1 | 2.5 | Álgebra y funciones | Función lineal o afín | 2
- Qué es una función | calc | Variable dependiente e independiente; Evaluar f(x); Dominio y recorrido; Leer un gráfico | Si f(x) = 2x + 1, ¿cuánto es f(3)? >> 7. | ¿Qué prueba usas para saber si un gráfico es función? >> Ninguna recta vertical puede cortarlo en más de un punto.
- Función lineal y afín | calc | f(x) = mx y f(x) = mx + n; Pendiente y coeficiente de posición; Pendiente con dos puntos; Crece o decrece | ¿Qué indica n en y = mx + n? >> Dónde la recta corta al eje Y. | ¿Cuál es la pendiente entre (1, 2) y (3, 8)? >> 3, porque (8 – 2)/(3 – 1).
- Modelar con función afín | calc | Costo fijo y costo variable; Escribir la función de un problema; Interpretar la pendiente; Preguntas DEMRE | Un taxi cobra $500 fijos y $800 por km. ¿Cuál es la función? >> f(x) = 800x + 500. | ¿Qué significa la pendiente en un problema de costos? >> Cuánto aumenta el costo por cada unidad más.

# M1 | 2.6 | Álgebra y funciones | Función cuadrática | 3
- Gráfico de la cuadrática | calc | Forma f(x) = ax² + bx + c; Hacia dónde abre; Corte con el eje Y; Cómo cambia al variar a y c | ¿Hacia dónde abre la parábola si a es negativo? >> Hacia abajo. | ¿Dónde corta al eje Y f(x) = x² – 4x + 3? >> En (0, 3), que es c.
- Vértice, máximo y mínimo | calc | Eje de simetría x = –b/2a; Vértice; Máximo o mínimo según a; Problemas de valor máximo | ¿Cuál es el vértice de f(x) = x² – 4x + 3? >> (2, –1): x = 4/2 = 2 y f(2) = –1. | ¿Cuándo el vértice es un máximo? >> Cuando a es negativo.
- Ecuación de segundo grado | calc | Resolver factorizando; Resolver con raíz; Fórmula general; Discriminante y cantidad de soluciones | Resuelve x² – 5x + 6 = 0 >> x = 2 y x = 3. | ¿Qué pasa si b² – 4ac es negativo? >> No hay soluciones reales: la parábola no corta al eje X.
- Ceros y problemas de modelación | calc | Cortes con el eje X; Relación entre ceros y factores; Problemas de áreas y altura; Preguntas DEMRE | ¿Cuáles son los ceros de f(x) = (x – 1)(x + 4)? >> x = 1 y x = –4. | La altura es h(t) = 20t – 5t². ¿Cuándo toca el suelo? >> A los 4 s, porque 5t(4 – t) = 0.

# M1 | 3.1 | Geometría | Figuras geométricas | 3
- Ángulos y polígonos | calc | Tipos de ángulos; Ángulos entre paralelas; Suma de ángulos interiores; Ángulos de un triángulo | ¿Cuánto suman los ángulos interiores de un polígono de n lados? >> 180° · (n – 2). | ¿Cómo son los ángulos alternos internos entre paralelas? >> Iguales.
- Triángulos y Pitágoras | calc | Clasificar triángulos; Área y perímetro; Teorema de Pitágoras; Tríos pitagóricos | Catetos 6 y 8: ¿cuánto mide la hipotenusa? >> 10, porque 36 + 64 = 100. | ¿En qué triángulos sirve Pitágoras? >> Solo en los rectángulos.
- Cuadriláteros | calc | Cuadrado, rectángulo, rombo y romboide; Trapecio; Áreas y perímetros; Diagonales | ¿Cuál es el área de un trapecio? >> (base mayor + base menor) · altura ÷ 2. | ¿Cuál es el área de un rombo con sus diagonales? >> D · d ÷ 2.
- Circunferencia, círculo y figuras compuestas | calc | Radio, diámetro y cuerda; Perímetro y área; Sectores; Áreas sombreadas | ¿Cuál es el área de un círculo de radio 3? >> 9π. | ¿Cómo sacas un área sombreada? >> Área grande menos lo que no está sombreado.

# M1 | 3.2 | Geometría | Cuerpos geométricos | 2 | El cilindro no estaba en el temario de Invierno 2026, por eso va al final. Confírmalo cuando salga el nuevo.
- Cubo y paralelepípedo | calc | Caras, aristas y vértices; Área total; Volumen; Redes | ¿Cuál es el volumen de un cubo de arista 4? >> 64, porque 4³. | ¿Cuál es el área total de un cubo de arista a? >> 6a², porque tiene 6 caras.
- *Cilindro | calc | Base, altura y manto; Área total; Volumen; Qué pasa si cambia el radio | ¿Cuál es el volumen de un cilindro? >> π · r² · h. | Si el radio se duplica, ¿qué pasa con el volumen? >> Se multiplica por 4.
- Problemas con cuerpos | calc | Capacidad y litros; Cuerpos compuestos; Cambiar una medida; Preguntas DEMRE | ¿Cuántos litros caben en 1 m³? >> 1.000 litros. | Si duplicas todas las aristas de un cubo, ¿qué pasa con el volumen? >> Se multiplica por 8.

# M1 | 3.3 | Geometría | Transformaciones isométricas | 3
- Plano cartesiano y vectores | calc | Puntos en el plano; Qué es un vector; Sumar vectores; Multiplicar por un número | ¿Cuánto es (2, –1) + (3, 4)? >> (5, 3). | ¿Qué tienen iguales dos vectores iguales? >> Largo, dirección y sentido.
- Traslación y reflexión | calc | Trasladar con un vector; Reflejar en el eje X y en el eje Y; Simetría respecto de un punto; Qué se conserva | ¿A dónde va (3, 2) al reflejarlo en el eje X? >> A (3, –2). | ¿Qué cambia en una isometría? >> Solo la posición: el tamaño y la forma quedan iguales.
- Rotación y problemas | calc | Rotar 90°, 180° y 270° desde el origen; Sentido antihorario es positivo; Combinar movimientos; Preguntas DEMRE | ¿A dónde va (x, y) al rotar 90° antihorario en el origen? >> A (–y, x). | ¿A dónde va (4, –1) al rotar 180° en el origen? >> A (–4, 1).

# M1 | 3.4 | Geometría | *Semejanza | 3 | No estaba en el temario de Invierno 2026, por eso va al final. Confírmalo cuando salga el nuevo.
- Figuras semejantes | calc | Qué es ser semejante; Razón de semejanza; Lados y ángulos; Criterios en triángulos | ¿Qué tienen igual dos figuras semejantes? >> Los ángulos. Los lados son proporcionales. | Lados 3 y 6 en figuras semejantes: ¿cuál es la razón? >> 1 : 2.
- Perímetros, áreas y escalas | calc | Razón entre perímetros; Razón entre áreas; Mapas y planos; Problemas de sombras | Si la razón de lados es 1 : 3, ¿cuál es la de áreas? >> 1 : 9, porque se eleva al cuadrado. | En escala 1 : 100, ¿cuánto son 5 cm? >> 500 cm, o sea 5 m.
- Teorema de Thales | calc | Rectas paralelas y secantes; Armar la proporción; Thales en triángulos; Preguntas DEMRE | ¿Qué condición necesita Thales? >> Rectas paralelas cortadas por secantes. | 2/4 = 3/x. ¿Cuánto vale x? >> 6.

# M1 | 4.1 | Probabilidad y estadística | Tablas y gráficos | 1
- Tablas de frecuencia y gráficos | calc | Población, muestra y variable; Frecuencia absoluta, relativa y acumulada; Barras, circular y de línea; Qué gráfico conviene | ¿Qué es la frecuencia relativa? >> Los casos divididos por el total. | En un gráfico circular, ¿cuántos grados son un 25%? >> 90°.
- Datos agrupados y promedio | calc | Intervalos y marca de clase; Promedio; Promedio desde una tabla; Promedio con un dato que falta | ¿Cuál es la marca de clase de [10, 20[? >> 15. | El promedio de 3 notas es 5 y dos son 4 y 6. ¿Cuál falta? >> 5, porque 15 – 10.

# M1 | 4.2 | Probabilidad y estadística | Medidas de posición | 2
- Cuartiles | calc | Mediana; Ordenar los datos; Q1, Q2 y Q3; Rango y rango intercuartil | ¿Qué hay que hacer antes de buscar un cuartil? >> Ordenar los datos de menor a mayor. | ¿Qué parte de los datos queda bajo Q3? >> Aproximadamente el 75%.
- Diagrama de cajón | calc | Los cinco números; Leer el diagrama; Comparar dos grupos; Qué no se puede saber | ¿Qué porcentaje de los datos está dentro de la caja? >> Un 50%, entre Q1 y Q3. | ¿Se puede saber el promedio con un cajón? >> No: muestra mediana y cuartiles.
- Percentiles y problemas | calc | Qué es un percentil; Percentil en una tabla; Interpretar; Preguntas DEMRE | Estás en el percentil 80. ¿Qué significa? >> Que cerca del 80% tiene un valor igual o menor que el tuyo. | ¿Qué percentil es la mediana? >> El 50.

# M1 | 4.3 | Probabilidad y estadística | Probabilidades | 3
- Regla de Laplace | calc | Espacio muestral; Casos favorables sobre posibles; Entre 0 y 1; Suceso contrario | ¿Cuál es la probabilidad de sacar un par en un dado? >> 3/6 = 1/2. | Si P(A) = 0,3, ¿cuánto es la de que no ocurra A? >> 0,7.
- Regla aditiva | calc | Unión e intersección; Sucesos excluyentes; P(A o B); No contar dos veces | ¿Cuánto es P(A o B)? >> P(A) + P(B) – P(A y B). | ¿Cuándo no se resta la intersección? >> Cuando son excluyentes: no pueden pasar a la vez.
- Diagrama de árbol y triángulo de Pascal | calc | Experimentos en etapas; Leer las ramas; Lanzar varias monedas; Usar Pascal | ¿Cuántos resultados hay al lanzar 3 monedas? >> 8, porque 2³. | ¿Cuál es la probabilidad de 2 caras al lanzar 3 monedas? >> 3/8.
- Regla multiplicativa y problemas | calc | Sucesos independientes; Con y sin reposición; Multiplicar por las ramas; Preguntas DEMRE | ¿Qué cambia cuando no hay reposición? >> El total baja en la segunda extracción. | En una bolsa con 3 rojas y 2 azules, ¿probabilidad de 2 rojas sin reposición? >> 3/5 · 2/4 = 3/10.

# QUI | 1.1 | Estructura atómica | Teoría atómica | 2
- De Demócrito a Thomson | comp | Demócrito y Aristóteles; Postulados de Dalton; Thomson y el electrón; Qué experimento apoyó cada modelo | ¿Qué descubrió Thomson? >> El electrón, con tubos de rayos catódicos. | ¿Qué decía Dalton del átomo? >> Que era indivisible y que los átomos de un elemento son iguales.
- Rutherford y Bohr | comp | Lámina de oro; Núcleo y vacío; Niveles de energía; Electrones que saltan de nivel | ¿Qué demostró el experimento de la lámina de oro? >> Que el átomo es casi todo vacío y tiene un núcleo pequeño y positivo. | ¿Qué pasa cuando un electrón vuelve a un nivel más bajo? >> Libera energía en forma de luz.

# QUI | 1.2 | Estructura atómica | Partículas subatómicas | 2
- Protones, neutrones y electrones | names | Carga y ubicación; Número atómico Z; Número másico A; Neutrones = A – Z | ¿Cuántos neutrones tiene el sodio con Z = 11 y A = 23? >> 12, porque 23 – 11. | ¿Qué número identifica al elemento? >> Z, la cantidad de protones.
- Iones, isótopos y modelo de Bohr | calc | Catión y anión; Isótopos; Dibujar átomos e iones; Electrones de valencia | ¿Cuántos electrones tiene Ca²⁺ si Z = 20? >> 18, porque perdió 2. | ¿Qué son los isótopos? >> Átomos con igual Z y distinto A: cambian los neutrones.

# QUI | 2.1 | Química orgánica | Compuestos orgánicos | 2
- El carbono y sus enlaces | mapa | Por qué el carbono forma 4 enlaces; Simple, doble y triple; Hibridación sp³, sp² y sp; Largo y energía de enlace | ¿Qué hibridación tiene un carbono con doble enlace? >> sp². | ¿Qué enlace es más corto: simple o triple? >> El triple, y también es el más fuerte.
- Hidrocarburos y fórmulas | names | Alcanos, alquenos y alquinos; Fórmulas desarrollada, condensada y lineal; Cíclicos y aromáticos; Fórmula molecular y empírica | ¿Cuál es la fórmula general de los alcanos? >> CₙH₂ₙ₊₂. | ¿Cuál es la fórmula empírica de C₆H₁₂O₆? >> CH₂O.

# QUI | 2.2 | Química orgánica | Nomenclatura orgánica | 3
- Prefijos, sufijos y cadena principal | names | Prefijos met, et, prop, but, pent…; Sufijos -ano, -eno, -ino; Elegir la cadena principal; Numerar | ¿Qué prefijo se usa para 4 carbonos? >> But-. | ¿Qué terminación tiene un hidrocarburo con doble enlace? >> -eno.
- Ramas y dobles enlaces | calc | Radicales metil y etil; Numerar desde el extremo correcto; Ubicar dobles y triples; Dibujar desde el nombre | ¿Desde qué extremo se numera un alqueno? >> Desde el más cercano al doble enlace. | ¿Cuántos carbonos tiene el 2-metilbutano en total? >> 5: 4 de la cadena y 1 de la rama.
- Cíclicos, aromáticos y mixtos | calc | Prefijo ciclo-; Benceno; Ejercicios completos; Detectar nombres mal puestos | ¿Qué significa «ciclohexano»? >> Un anillo de 6 carbonos con enlaces simples. | ¿Cuál es la fórmula del benceno? >> C₆H₆.

# QUI | 2.3 | Química orgánica | Grupos funcionales | 3
- Alcoholes, éteres, aldehídos y cetonas | names | Qué es un grupo funcional; Alcohol y fenol (–OH), éter R–O–R y sulfuro R–S–R; –CHO al final de la cadena; C=O en medio de la cadena | ¿En qué se diferencian aldehído y cetona? >> El aldehído tiene el C=O en un extremo; la cetona, entre dos carbonos. | ¿Qué terminación tiene un alcohol? >> -ol.
- Ácidos, ésteres, aminas y amidas | names | Ácido –COOH y anhídrido; Éster –COO–; Amina –NH₂; Amida –CONH₂ | ¿Cuál es la terminación de un ácido carboxílico? >> -oico. | ¿Qué diferencia a una amida de una amina? >> La amida tiene un C=O unido al nitrógeno.
- Reconocer grupos en moléculas grandes | calc | Halogenuros y nitrilos; Encontrar varios grupos; Moléculas de fármacos; Preguntas tipo PAES | ¿Qué grupos tiene el paracetamol? >> Un fenol y una amida. | ¿Qué grupo tiene un nitrilo? >> –C≡N.

# QUI | 3.1 | Estequiometría | Clasificación de la materia | 1
- Elementos, compuestos y mezclas | comp | Sustancia pura y mezcla; Elemento y compuesto; Homogénea y heterogénea; Ejemplos cotidianos | ¿El agua es elemento o compuesto? >> Compuesto: tiene hidrógeno y oxígeno unidos. | ¿Qué es una mezcla homogénea? >> La que se ve igual en todas partes, como agua con sal disuelta.
- Propiedades y separación de mezclas | comp | Densidad, punto de fusión y de ebullición; Filtración, decantación y tamizado; Destilación; Qué método conviene | ¿Qué propiedad usa la destilación? >> La diferencia en el punto de ebullición. | ¿Cómo separas arena de agua? >> Por filtración o decantación.

# QUI | 3.2 | Estequiometría | El mol | 3
- Qué es un mol | calc | Número de Avogadro; Mol como cantidad de partículas; Pasar de mol a partículas; Comparar cantidades | ¿Cuántas partículas hay en 1 mol? >> 6,02 · 10²³. | ¿Cuántas moléculas hay en 2 mol de agua? >> 1,204 · 10²⁴.
- Masa molar | calc | Masa atómica; Calcular la masa molar; n = m / MM; Composición porcentual | ¿Cuál es la masa molar del CO₂ (C 12, O 16)? >> 44 g/mol. | ¿Cuántos mol hay en 36 g de agua (18 g/mol)? >> 2 mol.
- Fórmula empírica y molecular | calc | De porcentaje a mol; Dividir por el menor; Fórmula empírica; Llegar a la molecular | ¿Qué supones si te dan porcentajes? >> Que hay 100 g, así cada % son gramos. | Empírica CH₂ (14 g/mol) y masa molar 28 g/mol. ¿Molecular? >> C₂H₄.

# QUI | 3.3 | Estequiometría | Cálculos estequiométricos | 3
- Leyes ponderales y balance | calc | Reactantes y productos; Conservación de la masa; Balance por tanteo; Proporciones definidas y múltiples | ¿Qué dice la ley de conservación de la masa? >> La masa de reactantes es igual a la de productos. | Balancea H₂ + O₂ → H₂O >> 2H₂ + O₂ → 2H₂O.
- Cálculos con la ecuación | calc | Relación de moles; De mol a mol; De gramos a gramos; Siempre balancear antes | En 2H₂ + O₂ → 2H₂O, ¿cuántos mol de agua dan 4 mol de H₂? >> 4 mol. | ¿Cuál es el camino de gramos a gramos? >> Gramos → mol → relación de moles → gramos.
- Reactivo limitante | calc | Qué es el limitante; Cómo encontrarlo; Reactivo en exceso; Problemas tipo PAES | ¿Qué reactivo decide cuánto producto se forma? >> El limitante, el que se acaba primero. | Con 2H₂ + O₂ → 2H₂O, 2 mol de H₂ y 2 mol de O₂: ¿cuál limita? >> El H₂: necesita solo 1 mol de O₂, y sobra 1.

# QUI | 3.4 | Estequiometría | Soluciones químicas | 3
- Soluto, solvente y solubilidad | mapa | Partes de una solución; Insaturada, saturada y sobresaturada; Temperatura y presión; Curvas de solubilidad | ¿Qué es una solución saturada? >> La que tiene el máximo soluto disuelto a esa temperatura. | ¿Qué pasa con un gas disuelto si sube la temperatura? >> Se disuelve menos.
- Concentraciones | calc | % m/m, % m/v y % v/v; ppm; Molaridad; Molalidad y fracción molar | ¿Cómo se calcula la molaridad? >> Mol de soluto ÷ litros de solución. | ¿Qué molaridad tienen 2 mol en 4 L? >> 0,5 M.
- Diluciones y mezclas | calc | C₁·V₁ = C₂·V₂; Agregar agua; Evaporar solvente; Mezclar soluciones | Tienes 100 mL a 2 M y agregas agua hasta 400 mL. ¿Qué concentración queda? >> 0,5 M. | Al diluir, ¿cambian los moles de soluto? >> No: solo cambia el volumen.

# BIO | 0 | Ciencias integradas | Método científico | 1
- Preguntas, hipótesis y variables | mapa | Etapas del método; Hipótesis que se puede comprobar; Variable independiente, dependiente y controladas; Grupo control | ¿Qué es la variable independiente? >> La que cambia quien investiga. | ¿Para qué sirve el grupo control? >> Para comparar: no recibe el tratamiento.
- Resultados y conclusiones | proc | Tablas y gráficos; Interpretar antes de concluir; Conclusión apoyada en los datos; Diseño mal hecho | ¿Qué va en el eje X de un gráfico de experimento? >> Casi siempre, la variable independiente. | ¿Una hipótesis rechazada es un fracaso? >> No: también entrega información.

# BIO | 1.1 | Célula | Componentes celulares | 2
- Niveles de organización y tipos de célula | comp | De átomo a organismo; Procarionte y eucarionte; Animal y vegetal; Diversidad celular | ¿Qué no tiene una célula procarionte? >> Núcleo ni organelos con membrana. | ¿Qué tiene la célula vegetal que no tiene la animal? >> Pared celular, cloroplastos y vacuola central grande.
- Organelos | names | Núcleo, mitocondria y cloroplasto; Retículos, ribosomas y Golgi; Lisosomas, peroxisomas y vacuolas; Pared, citoesqueleto, centriolos, cilios y flagelos | ¿Qué hace el aparato de Golgi? >> Modifica, empaca y distribuye proteínas y lípidos. | ¿Qué organelo produce la mayor parte del ATP? >> La mitocondria.

# BIO | 1.2 | Célula | Estructura y función celular | 2
- Cómo trabajan juntos los organelos | proc | Ruta de una proteína; Membrana y transporte; Vesículas; Energía | ¿Qué ruta sigue una proteína que sale de la célula? >> Ribosoma → RER → Golgi → vesícula → membrana. | ¿Hacia dónde va el agua por osmosis? >> Hacia donde hay más soluto.
- Células especializadas | comp | Enterocito y sus microvellosidades; Célula muscular esquelética; Neurona; Célula secretora del páncreas | ¿Por qué una célula muscular tiene muchas mitocondrias? >> Porque gasta mucha energía. | ¿Qué organelo abunda en células que secretan proteínas? >> El retículo endoplasmático rugoso.

# BIO | 2.1 | Procesos y funciones | *Sistema nervioso | 2 | No estaba en el temario de Invierno 2026, por eso va al final. Confírmalo cuando salga el nuevo.
- Organización y neurona | mapa | Central y periférico; Partes de la neurona; Tipos de neurona; Células gliales | ¿Qué forma el sistema nervioso central? >> El encéfalo y la médula espinal. | ¿Por dónde sale el impulso en la neurona? >> Por el axón.
- Impulso, sinapsis y reflejos | proc | Impulso nervioso; Sinapsis química; Arco reflejo; Aprendizaje y memoria | ¿Qué pasa en la sinapsis química? >> La neurona libera neurotransmisores que activan a la siguiente célula. | ¿Por qué un reflejo es tan rápido? >> Porque la respuesta se decide en la médula, sin esperar al cerebro.

# BIO | 2.2 | Procesos y funciones | *Drogas y autocuidado | 1 | No estaba en el temario de Invierno 2026, por eso va al final. Confírmalo cuando salga el nuevo.
- Drogas y sistema nervioso | comp | Estimulantes, depresoras y alucinógenas; Efecto en la sinapsis; Tolerancia y dependencia; Autocuidado | ¿Qué es la tolerancia a una droga? >> Que se necesita más cantidad para lograr el mismo efecto. | ¿El alcohol es estimulante o depresor? >> Depresor del sistema nervioso central.

# BIO | 2.3 | Procesos y funciones | Sexualidad y reproducción | 2
- Sistemas reproductores | names | Órganos y su función; Caracteres sexuales primarios y secundarios; Gametos; Hormonas principales | ¿Dónde se producen los espermatozoides? >> En los testículos, en los túbulos seminíferos. | ¿Dónde ocurre normalmente la fecundación? >> En la trompa de Falopio.
- Ciclo menstrual y fecundación | proc | FSH, LH, estrógeno y progesterona; Ovulación; Endometrio; Fecundación e implantación | ¿Qué hormona provoca la ovulación? >> El alza de LH. | ¿Qué hormona mantiene el endometrio después de ovular? >> La progesterona.

# BIO | 2.4 | Procesos y funciones | Salud sexual | 1
- Anticonceptivos e ITS | comp | Naturales: Billings, calendario y temperatura basal; De barrera, hormonales y quirúrgicos; VIH, herpes, gonorrea y clamidia; Transmisión, síntomas y prevención | ¿Qué método previene embarazo y también reduce el riesgo de ITS? >> El preservativo. | ¿Cómo actúan principalmente las pastillas combinadas? >> Impiden la ovulación.

# BIO | 3.1 | Herencia y evolución | Mitosis y meiosis | 3
- Ciclo celular e interfase | proc | Cromatina y cromosoma; G1, S y G2; Puntos de control; Cáncer | ¿En qué fase se duplica el ADN? >> En la fase S. | ¿Qué falla en el cáncer? >> El control del ciclo: las células se dividen sin freno.
- Mitosis | proc | Profase, metafase, anafase y telofase; Qué hacen los cromosomas; Citocinesis; Para qué sirve | ¿Qué pasa en la anafase? >> Las cromátidas hermanas se separan hacia polos opuestos. | ¿Cómo son las células hijas de la mitosis? >> Dos, genéticamente iguales a la original.
- Meiosis y comparación | comp | Meiosis I y II; Entrecruzamiento; Formación de gametos; Comparar con mitosis | ¿Cuántas células resultan de la meiosis y cómo son? >> Cuatro, haploides y distintas entre sí. | ¿Qué se separa en la anafase I? >> Los cromosomas homólogos.

# BIO | 3.2 | Herencia y evolución | Manipulación genética | 2
- Cómo se modifica el ADN | proc | Qué es un gen; ADN recombinante; Enzimas de restricción y plásmidos; Clonación | ¿Qué hace una enzima de restricción? >> Corta el ADN en secuencias específicas. | ¿Para qué se usa un plásmido? >> Para llevar un gen a otra célula.
- Aplicaciones y debate | mapa | Insulina y medicina; Transgénicos; Terapia génica; Ventajas, riesgos y ética | ¿Cómo se produce insulina humana en bacterias? >> Se les inserta el gen humano de la insulina. | ¿Qué es un organismo transgénico? >> El que tiene un gen de otra especie.

# BIO | 3.3 | Herencia y evolución | Evidencias de la evolución | 1
- Fósiles, anatomía y moléculas | comp | Formación de fósiles y estratos; Órganos homólogos y análogos; Biogeografía; Embriología y ADN | ¿Qué indican los órganos homólogos? >> Un ancestro común, aunque hoy tengan otra función. | ¿Qué estrato suele ser más antiguo? >> El más profundo.

# BIO | 3.4 | Herencia y evolución | Teorías de la evolución | 2
- De fijismo a Lamarck | comp | Creacionismo y fijismo; Catastrofismo y uniformismo; Lamarck; Por qué se descartó | ¿Qué decía Lamarck? >> Que los caracteres adquiridos en vida se heredan. | ¿Qué dice el fijismo? >> Que las especies no cambian.
- Darwin y la síntesis moderna | proc | Darwin y Wallace; Variabilidad y selección natural; Adaptación; Teoría sintética | ¿Qué necesita la selección natural para actuar? >> Variabilidad heredable en la población. | ¿Evoluciona un individuo o una población? >> La población, a lo largo de generaciones.

# BIO | 4.1 | Organismo y ambiente | Fotosíntesis | 3
- Fases de la fotosíntesis | proc | Ecuación general; Fase dependiente de la luz; Ciclo de Calvin; Qué entra y qué sale | ¿De dónde sale el oxígeno de la fotosíntesis? >> Del agua. | ¿Dónde ocurre el ciclo de Calvin? >> En el estroma del cloroplasto.
- Factores y respiración celular | comp | Luz, CO₂ y temperatura; Respiración celular; Comparar ambos procesos; Autótrofos y heterótrofos | ¿Qué pasa si aumenta la luz sin límite? >> La fotosíntesis sube hasta un punto y luego se estabiliza. | ¿Qué obtiene la célula de la respiración celular? >> ATP, usando glucosa y oxígeno.

# BIO | 4.2 | Organismo y ambiente | Flujos de materia y energía | 2
- Cadenas tróficas y energía | proc | Productores, consumidores y descomponedores; Cadenas y redes tróficas; Ley del 10%; Pirámides ecológicas | ¿Cuánta energía pasa al nivel trófico siguiente? >> Cerca de un 10%. | ¿Qué circula en un ecosistema y qué fluye en un solo sentido? >> La materia circula; la energía fluye.

# FIS | 2.1 | Ondas | Ondas y sus características | 2
- Partes de una onda | calc | Amplitud, longitud y período; Frecuencia; v = λ · f; Unidades | ¿Qué relación hay entre período y frecuencia? >> Son inversos: f = 1/T. | λ = 2 m y f = 5 Hz. ¿Rapidez? >> 10 m/s.
- Tipos de ondas y sonido | comp | Mecánicas y electromagnéticas; Transversales y longitudinales; Tono, intensidad y timbre; De qué depende la rapidez | ¿El sonido viaja en el vacío? >> No: es una onda mecánica y necesita un medio. | ¿Qué característica define el tono? >> La frecuencia.

# FIS | 2.2 | Ondas | La luz | 2
- Qué es la luz | mapa | Onda electromagnética; Espectro electromagnético; Rapidez y propagación en línea recta; Colores y frecuencia | ¿Qué color visible tiene mayor frecuencia? >> El violeta. | ¿Cuál es la rapidez de la luz en el vacío? >> Aproximadamente 3 · 10⁸ m/s.
- Transmisión, dispersión y láser | comp | Transparente, traslúcido y opaco; Prisma y arcoíris; Láser; Contaminación lumínica y acústica | ¿Por qué un prisma separa los colores? >> Porque cada color se refracta con un ángulo distinto. | ¿Qué tiene de especial la luz láser? >> Un solo color y ondas ordenadas en una dirección.

# FIS | 2.3 | Ondas | Fenómenos ondulatorios | 3
- Reflexión, refracción y difracción | comp | Ley de la reflexión; Qué cambia en la refracción; Difracción por una abertura; Ejemplos | ¿Qué no cambia cuando una onda se refracta? >> La frecuencia. Cambian la rapidez y la longitud de onda. | ¿Cuándo se nota más la difracción? >> Cuando la abertura es parecida o menor que la longitud de onda.
- Absorción, interferencia y Doppler | comp | Absorción; Interferencia constructiva y destructiva; Efecto Doppler; Radar, fibra óptica, láser y comunicación inalámbrica | ¿Qué oyes cuando una ambulancia se acerca? >> Un sonido más agudo, porque llega con mayor frecuencia. | ¿Qué es interferencia destructiva? >> Cuando dos ondas se restan y la amplitud baja.

# FIS | 2.4 | Ondas | Espejos y lentes | 3
- Espejos planos y curvos | proc | Trazar rayos; Espejo plano; Cóncavo y convexo; Imagen real y virtual | ¿Cómo es la imagen de un espejo plano? >> Virtual, derecha y del mismo tamaño. | ¿Qué espejo siempre da una imagen más chica y derecha? >> El convexo.
- Lentes | proc | Convergente y divergente; Trazar rayos; Tamaño y posición de la imagen; Telescopios y prismáticos | ¿Qué hace una lente convergente con rayos paralelos? >> Los junta en el foco. | ¿Cómo es siempre la imagen de una lente divergente? >> Virtual, derecha y más pequeña.
- Defectos de la visión y ejercicios | comp | Miopía; Hipermetropía; Qué lente corrige cada una; Preguntas PAES | ¿Qué lente corrige la miopía? >> Una divergente. | ¿Dónde se forma la imagen en la hipermetropía? >> Detrás de la retina.

# FIS | 3.1 | Mecánica | Cinemática | 2 | No estaba como tema propio en Invierno 2026, pero es la base de Dinámica. Basta con lo esencial.
- Movimiento con rapidez constante | calc | Distancia y desplazamiento; Rapidez y velocidad; MRU; Gráficos posición-tiempo | ¿Qué es la pendiente de un gráfico posición-tiempo? >> La velocidad. | ¿Cuánto es 72 km/h en m/s? >> 20 m/s, porque se divide por 3,6.
- Aceleración y caída libre | calc | Aceleración; MRUA; Gráficos velocidad-tiempo; Caída libre y lanzamientos | ¿Qué es el área bajo un gráfico velocidad-tiempo? >> El desplazamiento. | Un auto pasa de 0 a 20 m/s en 5 s. ¿Aceleración? >> 4 m/s².

# FIS | 3.2 | Mecánica | Dinámica | 3
- Fuerzas y diagrama de cuerpo libre | proc | Peso, normal y tensión; Roce estático, cinético y con el aire; Dibujar las fuerzas; Fuerza neta | ¿Cuál es el peso de 5 kg si g = 10 m/s²? >> 50 N. | ¿Hacia dónde va la fuerza de roce? >> En contra del deslizamiento.
- Leyes de Newton | comp | Inercia; F = m · a; Acción y reacción; Reconocer cada ley | Una caja de 10 kg con fuerza neta de 30 N. ¿Aceleración? >> 3 m/s². | ¿Por qué acción y reacción no se anulan? >> Porque actúan sobre cuerpos distintos.
- Problemas de fuerzas | calc | Problemas con roce; Cuerpos en equilibrio; Fuerza elástica: ley de Hooke; Preguntas PAES | Si la velocidad es constante, ¿cuánto vale la fuerza neta? >> Cero. | Empujas con 50 N y el roce es 20 N. ¿Fuerza neta? >> 30 N.

# FIS | 3.3 | Mecánica | *Mecánica del cosmos | 2 | No estaba en el temario de Invierno 2026, por eso va al final. Confírmalo cuando salga el nuevo.
- Modelos del universo | comp | Geocéntrico: Aristóteles y Ptolomeo; Heliocéntrico: Copérnico; Aportes de Galileo; Evidencias | ¿Quién propuso el modelo heliocéntrico moderno? >> Copérnico. | ¿Qué observó Galileo que apoyó ese modelo? >> Las fases de Venus y las lunas de Júpiter.
- Kepler y el origen del universo | mapa | Tres leyes de Kepler; Big Bang; Sistema solar; Tierra y Luna | ¿Qué forma tienen las órbitas según Kepler? >> Elípticas, con el Sol en un foco. | ¿Dónde va más rápido un planeta en su órbita? >> Cuando está más cerca del Sol.

# FIS | 4.1 | Energía | Tierra | 2
- Deriva continental y placas | proc | Evidencias de Wegener; Placas tectónicas; Límites convergente, divergente y transformante; Sismos, volcanes y relieve | ¿Qué tipo de límite hay entre Nazca y la Sudamericana? >> Convergente, con subducción. | ¿Qué evidencia usó Wegener? >> El calce de los continentes, los fósiles y las rocas parecidas.
- Interior de la Tierra y sismos | comp | Capas; Ondas P y S; Magnitud e intensidad; Hipocentro y epicentro | ¿Qué diferencia hay entre magnitud e intensidad? >> La magnitud mide la energía liberada; la intensidad, los efectos en un lugar. | ¿Qué ondas sísmicas llegan primero? >> Las P.

# FIS | 5.1 | Electricidad | Electricidad | 3
- Corriente, voltaje y resistencia | calc | Qué es cada una; Unidades; Ley de Ohm; Factores de la resistencia | ¿Qué dice la ley de Ohm? >> V = I · R. | ¿Qué corriente pasa con 12 V y 4 Ω? >> 3 A.
- Circuitos en serie y en paralelo | comp | Corriente y voltaje en cada uno; Resistencia equivalente; Qué pasa si se quema una ampolleta; Circuitos mixtos | ¿Qué es igual en todas las resistencias en serie? >> La corriente. | Dos resistencias de 6 Ω en paralelo: ¿equivalente? >> 3 Ω.
- Potencia, consumo y casa | calc | P = V · I; Energía en kWh; Instalación domiciliaria; Ejercicio PAES | ¿Qué potencia tiene un aparato de 220 V y 2 A? >> 440 W. | ¿Cuánto consume uno de 1.000 W en 3 horas? >> 3 kWh.

# LEC | 1.1 | Habilidades | Localizar | 1
- Encontrar lo que está escrito | text | Qué pide una pregunta de localizar; Buscar palabras clave y sinónimos; Cómo subrayar poco; Distractores típicos | ¿Cómo sabes que una pregunta es de localizar? >> La respuesta está escrita en el texto, igual o con otras palabras. | ¿Qué trampa es común al localizar? >> Una alternativa con palabras del texto, pero que dice otra cosa.

# LEC | 1.2 | Habilidades | Interpretar | 3
- Inferir y sintetizar | text | Información implícita; Idea principal de un párrafo; Síntesis; Títulos adecuados | ¿Qué es inferir? >> Deducir algo que no está escrito, con pistas del texto. | ¿Cómo encuentras la idea principal? >> Pregunta qué se dice del tema en todo el párrafo.
- Propósito y relación entre párrafos | text | Para qué se escribió; Función de cada párrafo; Conectores; Relación entre ideas | ¿Qué función cumple «sin embargo»? >> Opone una idea a la anterior. | ¿Qué diferencia hay entre tema y propósito? >> El tema es de qué habla; el propósito, para qué se escribió.

# LEC | 1.3 | Habilidades | Evaluar | 3
- Juzgar el texto | text | Qué pide evaluar; Calidad de los argumentos; Relación entre forma y contenido; Caracterizar | ¿Evaluar es dar tu opinión? >> No: es juzgar el texto con razones que salen del mismo texto. | ¿Qué hace fuerte a un argumento? >> Que tenga respaldo y se relacione con la tesis.
- Perspectiva del emisor | text | Tono y actitud; Punto de vista; Hecho y opinión; Reflexionar sobre recursos | ¿Cómo reconoces una opinión? >> Tiene un juicio que no se puede comprobar como dato. | ¿Dónde se nota la actitud del emisor? >> En los adjetivos, verbos y ejemplos que elige.

# LEC | 2.1 | Tipos de texto | Textos literarios | 2
- Narrador y personajes | text | Tipos de narrador; Personajes y sus motivos; Lo que se dice y lo que se muestra; Preguntas típicas | ¿Qué narrador sabe lo que piensan todos? >> El omnisciente. | ¿Qué narrador cuenta su propia historia? >> El protagonista, en primera persona.
- Conflicto, tiempo y creencias | text | Conflicto y desenlace; Orden del tiempo; Ambiente; Prejuicios y estereotipos | ¿Qué es un flashback o analepsis? >> Un salto hacia el pasado en la historia. | ¿Qué es el conflicto de un relato? >> El problema que mueve la historia.

# LEC | 2.2 | Tipos de texto | Textos no literarios | 2
- Textos expositivos | text | Informar con claridad; Estructuras: causa, comparación, problema y solución; Gráficos e infografías; Ideas principales | ¿Qué busca un texto expositivo? >> Informar o explicar, no convencer. | ¿Qué haces con un gráfico dentro de un texto? >> Lees título, ejes y qué relación muestra antes de las alternativas.
- Textos argumentativos y falacias | text | Tesis, argumentos y respaldo; Contraargumento; Falacias comunes; Creencias e ideologías | ¿Qué es la tesis? >> La postura que el texto defiende. | ¿Qué es una falacia ad hominem? >> Atacar a la persona en vez de su argumento.

# LEC | 3.1 | Aplicación | Aplicando lo aprendido | 2
- Narración y expositivo con reloj | text | Calcular el tiempo; Leer marcando; Justificar con una línea; Corregir por habilidad | ¿Cuánto tiempo tienes por pregunta, con lectura incluida? >> Unos 2 minutos. | ¿Qué haces si dudas entre dos alternativas? >> Vuelves al texto y buscas la línea que prueba una.
- Argumentativo y mixto con reloj | text | Reconocer la tesis rápido; Descartar dos alternativas; Saltar y volver; Clasificar tus errores | ¿Qué haces con una pregunta que te toma más de 3 minutos? >> La marcas, sigues y vuelves al final. | ¿Cómo aprovechas un error? >> Anotas la habilidad y por qué la correcta era mejor.
`;

export const KIND_LABEL = {
  calc: 'Se calcula', proc: 'Pasa por etapas', names: 'Muchos nombres', comp: 'Se confunden entre sí', mapa: 'Muchas partes', text: 'Texto con reloj',
};

export const TOPICS = [];
{
  let cur = null;
  const qa = (s) => { const [q, a] = s.split('>>').map((x) => x.trim()); return { q, a }; };
  for (const line of RAW.split('\n')) {
    const l = line.trim();
    if (!l) continue;
    const parts = l.slice(1).split(' | ').map((x) => x.trim());
    if (l[0] === '#') {
      const [s, code, eje, name, dif, aviso] = parts;
      const late = name[0] === '*';
      cur = { id: `${s}-${code}`, s, code, eje, name: late ? name.slice(1) : name, late, dif: +dif, aviso: aviso || '', sessions: [] };
      TOPICS.push(cur);
    } else {
      const [title, kind, points, ...qs] = parts;
      const late = cur.late || title[0] === '*';
      cur.sessions.push({ n: cur.sessions.length + 1, title: title[0] === '*' ? title.slice(1) : title, late, kind, points: points.split(';').map((x) => x.trim()).filter(Boolean), qs: qs.map(qa) });
    }
  }
}
export const topicById = (id) => TOPICS.find((t) => t.id === id) || null;
export const topicsOf = (s) => TOPICS.filter((t) => t.s === s);
export const GUIDE_SUBJECTS = ['M1', 'QUI', 'BIO', 'FIS', 'LEC'];
