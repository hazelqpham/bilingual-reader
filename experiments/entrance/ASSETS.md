# Heavenly Jerusalem entrance

The reference states are [Breathing Light](https://www.figma.com/design/M8jfN7FOo8i009orA8CURp/Heavenly-Jerusalem?node-id=29-2), [Passage](https://www.figma.com/design/M8jfN7FOo8i009orA8CURp/Heavenly-Jerusalem?node-id=38-2) and [Revelation](https://www.figma.com/design/M8jfN7FOo8i009orA8CURp/Heavenly-Jerusalem?node-id=38-24).

## Active artwork

- `images/ignatius.jpg` is [Wilfredo Rodríguez’s photograph of Andrea Pozzo’s fresco](https://commons.wikimedia.org/wiki/File:Triumph_of_St._Ignatius_of_Loyola,_ceiling_fresco_by_Andrea_Pozzo.jpg), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Its framing differs from the Figma reference.
- `images/gilded-ring.png` is the generated reconstruction used in the design.
- `images/child-figma.png` is the original 1086 × 1448 image from Figma node 29:9.
- `images/amber.svg`, `images/floor.svg` and `images/swash.svg` are the exported Figma lighting and ornament layers. The dark background is #0b0a0b.
- `images/halo.svg` restores a finite blur region and lets CSS animate the opacity of the original gold stroke.

## Fonts and runtime

- The verse uses Cormorant Garamond Italic 400 and the citation uses upright SemiBold 600. Both are hosted locally under the [Cormorant OFL](fonts/OFL.txt).
- GSAP and ScrollTrigger 3.13.0 are local browser distributions from jsDelivr (gsap@3.13.0/dist). Their [standard license](https://gsap.com/standard-license/) is referenced in each file header.

## Earlier versions

The local `archive/` directory contains previous design experiments and unused assets. Git ignores it through `.gitignore`. The entrance runs without these files, so a fresh clone does not need the archive.

- `archive/images/halo-source.svg` preserves the original Figma export with the halo invisible at the first keyframe.

The previous local Git reference can be inspected with `git ls-tree -r refs/entrance/pre-victorian -- .` from this directory.

## Collection visual milestone

Source: [11 — Collection / Renaissance editorial, frame 104:2](https://www.figma.com/design/M8jfN7FOo8i009orA8CURp/Heavenly-Jerusalem?node-id=104-2), 1648 × 992.

The following files in `images/` are local Figma exports. Their redistribution rights are **unconfirmed**. The `/images/collection-*` rule in this directory's .gitignore excludes them from normal staging. Do not force-add or publish them without clearance. A fresh checkout will need these files locally to display the Collection. Retrieve the original fills through Figma MCP download_assets for 104:2 and match the image hash prefixes below. Use the SVG assets for the four controls and mask. No screenshots are used as artwork.

| File | Layer or node | Original size | Figma hash prefix |
| --- | --- | --- | --- |
| collection-lake.png | 107:32, 107:31, 108:3, 108:5 | 2172 × 724 | 1569c5 |
| collection-angels.png | 104:5 | 1774 × 887 | 8818e0 |
| collection-lilies.png | 104:4, 104:54 | 1536 × 1024 | 85c90e |
| collection-madonna.png | 104:53 | 1536 × 1024 | 517fb9 |
| collection-first-message.jpg | 104:38 | 736 × 1104 | 642e71 |
| collection-eternal-life.jpg | 104:42 | 800 × 958 | 9e21c2 |
| collection-prayer.jpg | 104:46 | 736 × 981 | f78af9 |
| collection-divine-mercy.jpg | 104:50 | 736 × 1104 | d5baec |
| collection-magnifier.svg | Magnifier | 36.4 × 36.4 | vector |
| collection-book.svg | Book | 44 × 36 | vector |
| collection-arrow.svg | Open reading | 16 × 22 | vector |
| collection-mask.svg | Alpha mask / blurred sides | 927 × 75 | vector |

The header and search share the lake artwork. The reading capsule uses the same image with a soft-edge mask. The column and overhang use two views of the lilies artwork. The inline fleur-de-lis and CSS section stars approximate Figma's decorative glyphs.

The page reuses Cormorant Garamond Italic 400. Google Fonts supplied [Cormorant Garamond Medium 500 upright](https://fonts.google.com/specimen/Cormorant+Garamond) under the existing [OFL](fonts/OFL.txt), and [Bodoni Moda Regular 400](https://fonts.google.com/specimen/Bodoni+Moda) under its [OFL](fonts/Bodoni-OFL.txt).

## Celestial Reading Room

The [Immaculate Heart frame](https://www.figma.com/design/M8jfN7FOo8i009orA8CURp/Heavenly-Jerusalem?node-id=131-2) is 1648 × 928. The reader loads these independent Figma assets from this directory's images folder. Their redistribution rights remain unresolved. The local .gitignore excludes images/room-*. Keep them out of public commits and deployment packages. A fresh checkout needs the cleared artwork supplied separately.

| Local file | Figma node | Original fill hash prefix |
| --- | --- | --- |
| room-city.png | 131:3 | 437577 |
| room-arch.jpg | 131:4 | 9aed06 |
| room-mary.png | 134:6 | 42f3fc |
| room-lilies.png | 134:7 | 0961e2 |

The four fills match the original binary hashes returned by Figma MCP. The other four raw references were lower resolution variants. The clouds belong to the city image. The ripple samples this layer alone.

The exported SVGs use the same room- prefix. Halo and arc come from 131:5 and 131:7. Expand comes from 143:3. Back, active, both, practice, edit, print and star come from 133:2, 133:5, 133:6, 133:11, 133:14, 133:16 and 133:20 respectively. The surrounding small light stars use CSS. No screenshot is used as artwork.

### Reader fonts

These local Google Fonts distributions include their SIL Open Font License files.

- [Castoro Titling](https://github.com/google/fonts/tree/main/ofl/castorotitling) — castorotitling.ttf, [license](fonts/castorotitling-OFL.txt)
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) — dmsans.ttf, [license](fonts/dmsans-OFL.txt)
- [Inter](https://github.com/google/fonts/tree/main/ofl/inter) — inter.ttf, [license](fonts/inter-OFL.txt)

Castoro Titling and DM Sans lack some precomposed Vietnamese letters. The title falls back to the existing Cormorant Garamond Medium font and the body uses Inter for missing characters. Both fallback files cover the checked Vietnamese alphabet and tone-marked vowels.
