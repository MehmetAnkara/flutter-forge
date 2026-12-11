# Remote Tech Jobs — design tokens

| Group | Token | Dark | Light | Note |
|---|---|---|---|---|
| Color | background | `#0C0C0E` | `#F2F0EB` | screen ground |
| Color | surface | `#151517` | `#FFFFFF` | cards, rows |
| Color | surface-2 | `#1C1C1F` | `#E6E3DC` | chips, logo fallback |
| Color | line | `#252528` | `#D9D6CE` | 1 px borders |
| Color | text | `#F2F0EB` | `#0C0C0E` | primary |
| Color | text-2 | `#B5B3AE` | `#4A4842` | secondary |
| Color | text-3 | `#9A9A9F` | `#6B6963` | meta, placeholder |
| Color | accent | `#C6F24E` | `#C6F24E` | primary button, selected |
| Color | on-accent | `#0C0C0E` | `#0C0C0E` | text on lime |
| Color | accent-ink | `#C6F24E` | `#4F6600` | lime as text / link |
| Color | accent-soft | `#C6F24E24` | `#C6F24E33` | selected chip, price badge |
| Color | glass | `#151517B8` (72%) | `#FFFFFFB8` (72%) | bars, sheets |
| Color | glass-strong | `#151517E0` (88%) | `#FFFFFFE6` (90%) | detail card |
| Color | hairline | `#FFFFFF14` (8%) | `#00000014` (8%) | glass border |
| Color | scrim | `#0000008C` (55%) | `#0C0C0E66` (40%) | behind detail; sheet scrim 40% |
| Color | danger | `#FF6B5E` | `#C8372A` | destructive |
| Color | skeleton | `#232326` | `#E1DED6` | loading |
| Type | display | Instrument Serif 40/44 | | large titles |
| Type | title | Instrument Serif 28/32 | | detail title, sheets |
| Type | headline | Instrument Sans 600 20/26 | | |
| Type | callout | Instrument Sans 600 17/22 | | card title |
| Type | body | Instrument Sans 400 16/24 | | |
| Type | caption | Instrument Sans 400 13/18 | | |
| Type | mono | IBM Plex Mono 13/18 | | meta |
| Type | micro | IBM Plex Mono 11/16 | | badges |
| Type | salary-badge | IBM Plex Mono 500 15/20 | | on accent-soft |
| Type | salary-large | IBM Plex Mono 500 24/32 | | detail |
| Type | price | IBM Plex Mono 500 32/40 | | paywall |
| Type | scale | × system text size, max 2.0 | | card title clamp 2 → 4 lines at 200% |
| Spacing | scale | 4, 8, 12, 16, 20, 24, 32, 48 | | screen side padding 20 |
| Radius | sm / card / sheet / pill | 12 / 20 / 28 / 999 | | badge 8, tiny 4 |
| Blur | glass / scrim | 24 / 8 | | |
| Size | min tap target | 44 × 44 | | primary button height 52 |
| Layout | safe area top / bottom | SE 20/0 · 15 59/34 · Pro Max 62/34 | | iPad 24/20 |
| Layout | tablet column / detail card | max 640 / max 560 | | detail inset 12 |
| Motion | spring | `cubic-bezier(.2,.8,.2,1)` | | Flutter `Cubic(0.2, 0.8, 0.2, 1)` |
| Motion | ease-out | `cubic-bezier(.23,1,.32,1)` | | Flutter `Cubic(0.23, 1, 0.32, 1)` |
| Motion | detail open / close | 450 / 320 ms | | content fades out in first 120 ms |
| Motion | scrim fade | 250 ms ease-out | | |
| Motion | content in / apply bar | 180–450 ms rise 8 / 250–450 ms rise 16 | | |
| Motion | sheet / chip | 350 ms spring / 150 ms | | |
| Motion | skeleton / float | 1200 ms loop / 3000 ms loop | | float ±6 px |
| Motion | reduce motion | 200 ms crossfade | | replaces all transforms |
