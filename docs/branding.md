# Sprach-Hero-Maskottchen

Eigenes Heldenmotiv mit Doktorhut, passend zum dunklen Grün der Anwendung. Mit dem integrierten Imagegen-Werkzeug erstellt, ohne separat abgerechneten API-Zugang. Stilreferenz: https://quiz-hero.de/images/website/avatar/logo.png (nur als Referenz verwendet, nicht eingebunden oder versioniert).

Master: `assets/branding/sprach-hero-master.png` (transparenter Hintergrund). Die Webdateien liegen unter `public/`: `logo-hero.png`, Favicons in 32/48 Pixeln, App-Icons in 192/512 Pixeln, ein separates maskierbares 512-Pixel-Icon mit Sicherheitsabstand und ein deckendes Apple-Touch-Icon. Das alte Buchsymbol bleibt als unveränderte Quelldatei erhalten, wird aber nicht mehr als Logo oder Favicon verwendet.

Ableitungen ohne Neugenerierung erstellen:

```powershell
./scripts/prepare-branding.ps1 -Source assets/branding/sprach-hero-master.png
npm run assets:version
```

Das Skript ändert nur Größe und Hintergrundabstand. Der Service-Worker berücksichtigt jetzt auch Bild- und Manifestinhalte in seiner Cache-Version, damit geänderte Icons einen neuen Offline-Cache erhalten.

## Verwendeter Generierungsprompt

Use case: logo-brand. Create a new original mascot logo for the vocabulary learning web app Sprach Hero. The supplied image is a STYLE REFERENCE only: friendly youthful superhero bust, geometric low-poly faceted illustration, clean polished silhouette, expressive eyes. Design a distinct friendly young superhero wearing a clearly recognizable university graduation mortarboard cap with a gold tassel, a dark evergreen eye mask, dark hair, warm peach face, subtle evergreen superhero shoulders and a small muted gold cape collar. Keep the face large and the cap fully inside frame. Use the web app palette deep forest green #214f45, soft ivory #e6eed4, warm restrained gold #eabd79. Centered compact head-and-shoulders composition, square 1024x1024, generous enough padding to keep entire graduation hat and tassel visible, silhouette fills about 88 percent of square. Simplify geometric facets and details so it remains legible at 32px favicon size. Smart, warm, confident and approachable expression. Professionally crafted tasteful mascot, no text, no letters, no question mark, no chest emblem, no book, no extra objects, no circle or tile backdrop. Real transparent alpha background, no shadow outside subject, no watermark.
