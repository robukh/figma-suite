# Images

Read this when a screen would be better with a photo, an illustration or a background picture. Most `operate` screens need none.

## When an image earns its place

Name its job in the direction step: show the product or its result, show who it is for, set the mood of one section, or stand for real content (a dish, a place, a cover). No job, no image.

- **Marketing site:** consider it every time. One strong image, or a small set in one style, is usually worth more than another card. Good places: the hero, one full-width section, the closing call to action.
- **Consumer app:** where people recognise things by how they look: dishes, plants, places, clothes, covers, rooms. If the real app would show the user's own photo, show a photo, not a drawn symbol. Make the set in one style, and count each image in the checkpoint; when that is too many, do the few that lead the screen and use finished placeholders for the rest.
- **Tools and settings:** only empty states and onboarding.
- **Never:** an image behind small text, a picture for each feature "for balance", abstract blobs and glowing shapes, a generated screenshot of the product, generated logos, or invented people shown as real customers or staff.

## Where it comes from, in this order

1. A project asset, or an image already in the file (reuse its `imageHash`).
2. Something you can draw well: a pattern, simple shapes, the product's own data.
3. `generate_vector_illustration` for flat artwork that must stay editable, or needs no background.
4. `generate_image` for photos, textures and painted scenes.

**Generation spends the user's Figma AI credits.** Put it in the checkpoint: how many images, what each is for, and that it uses credits. That one yes covers those images, not more. The user's request for generated images, or a DESIGN.md decision that allows them, is also a yes. With no yes, or nobody to ask, use a finished placeholder and list the images worth generating, with their prompts, in the report. Say in the report that credits were used.

## Making it fit

- Decide the crop first: which side stays calm for text, and the shape of the frame. Pass `width` and `height` in that proportion (each at most 2048).
- Write the prompt from the direction: subject, setting, light, camera or medium, the palette in words, where the empty space is, and "no text, no logos, no interface". Repeat the same style sentence for every image of a set.
- Create the frame first and pass its `nodeId`, so the image fills it. `nodeId` replaces an **existing image fill**; otherwise leave it out, then move the new frame into place. It lands on the file's first page, not yours.
- **Several small images from one call:** ask for a 2x2 grid of separate subjects with the same light and background, then use that image's `imageHash` in each frame with `scaleMode: "CROP"` and an `imageTransform` that shows one cell, a little inside its edges. Good for thumbnails; a large image deserves its own call.
- Text over an image needs a calm area or a scrim, and must be checked by eye: the scan cannot measure contrast on a picture.
- Photos can come back looking painted. Say "real photograph" in the prompt, and avoid hands and people unless the image needs them.
- Look at every image at full size: hands, faces, letters, repeated objects. Try again once at most, then choose another source.

## Without a background

The Figma tools here have no background removal, and `generate_image` does not promise transparency. In this order:

1. Use `generate_vector_illustration`: ask for the subject alone, with no background shape.
2. Ask for the subject alone on a plain background in the section's exact color, and place it on that color. Check the edges.
3. On a white or very light section, ask for a pure white background and set the image layer's `blendMode` to `"MULTIPLY"`.
4. If a real cutout is needed, leave the image in place and tell the user to run Figma's own background removal on it.
