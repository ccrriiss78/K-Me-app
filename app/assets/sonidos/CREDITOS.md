# Sonidos de K-ME (D158, E0169)

Los originales están aquí, tal cual (fuera de `public/`: no se sirven). La app sirve sus copias ligeras desde
`app/public/sonidos/`, con 7 días de caché, sin enlaces externos ni dependencia de Freesound.

| Uso en K-ME | Original | Título y autor | Ficha | Licencia |
|---|---|---|---|---|
| A · Meta colectiva conseguida («Luces que nos unen» y «Primer Encore») | `878249__qvantor__ui-modal-open-chime.wav` (WAV 24 bits, 48 kHz, estéreo, 0,992 s; SHA-256 `47e17d52…cbcb5b`) | «UI Modal Open Chime» — Qvantor | https://freesound.org/people/Qvantor/sounds/878249/ | CC0 1.0 |
| B · Reacciones nuevas recibidas (Connect y los mensajes de «Luces que nos unen») | `750609__deadrobotmusic__notification-sound-3.wav` (WAV 32 bits flotante, 44,1 kHz, estéreo, 0,714 s; SHA-256 `3d74c775…8796d0`) | «Notification Sound 3» — deadrobotmusic | https://freesound.org/people/deadrobotmusic/sounds/750609/ | CC0 1.0 |

**Licencia:** CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/), según sus fichas de Freesound
(verificadas por la autora). Permite uso comercial, modificación y distribución, sin atribución obligatoria;
se cita igualmente.

## Copias para la web

Hechas con ffmpeg 9.0.1 (ya instalado en el equipo de la autora; sin dependencias nuevas en la app):
MP3 mono, 44,1 kHz, 96 kbps, sin metadatos.

| Copia | Duración | Tamaño | Pico | Volumen medio | Ajustes |
|---|---|---|---|---|---|
| `public/sonidos/logro-meta.mp3` | 0,97 s | 12 582 bytes | −6,3 dB | −25,9 dB | Mezcla a mono; +0,2 dB; quitados 0,02 s finales ya por debajo de −70 dB; desvanecido de 30 ms al final (sin corte brusco). |
| `public/sonidos/reaccion-recibida.mp3` | 0,41 s | 5 686 bytes | −13,0 dB | −27,5 dB | Mezcla a mono; −12,3 dB (más discreto que el logro); quitados 0,30 s finales por debajo de −70 dB (silencio inaudible); desvanecido de 30 ms al final. |

Ninguno tenía silencio al principio. El carácter y la duración audible no cambian. Las órdenes exactas:

```
ffmpeg -i 878249__qvantor__ui-modal-open-chime.wav -map_metadata -1 -af "atrim=0:0.97,volume=0.2dB,afade=t=out:st=0.94:d=0.03" -ac 1 -ar 44100 -c:a libmp3lame -b:a 96k logro-meta.mp3
ffmpeg -i 750609__deadrobotmusic__notification-sound-3.wav -map_metadata -1 -af "atrim=0:0.41,volume=-12.3dB,afade=t=out:st=0.38:d=0.03" -ac 1 -ar 44100 -c:a libmp3lame -b:a 96k reaccion-recibida.mp3
```

Si se cambia una copia, cambia también su huella en `app/tests/avisos-sonido.test.js`.
