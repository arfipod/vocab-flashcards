# Vocab

Tarjetas de vocabulario para repasar las palabras de tus lecturas. Incluye las 29 entradas de *The Fellowship of the Ring*.

Toca una tarjeta para ver su traducción y contexto. Desliza o usa las flechas para avanzar y retroceder. Marca palabras con el icono del marcapáginas y repásalas desde **Mis libros → Guardadas**.

## Importar un libro

En **Mis libros → Importar .vocab**, selecciona un archivo JSON con este formato mínimo.

```json
{
  "format": "vocab",
  "schema_version": 1,
  "book": { "title": "Mi libro", "author": "Autor" },
  "entries": [
    { "word": "oak", "translation": "roble", "type": "Sustantivo", "context": "Un árbol de hoja caduca." }
  ]
}
```

Cada entrada requiere `word` y `translation`. La aplicación solo conserva los campos del ejemplo. Los libros importados, la última posición y las palabras guardadas se almacenan en el navegador mediante localStorage. Si borras los datos del sitio, se perderán. Conserva los archivos originales.

## Desarrollo

App estática sin dependencias de compilación. Ejecuta `python3 -m http.server 8080 --directory public` y abre http://localhost:8080. En Vercel, el directorio de salida es `public`.

Tipografía [EB Garamond](public/OFL.txt) bajo SIL Open Font License 1.1.
