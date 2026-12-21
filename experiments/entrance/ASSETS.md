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
