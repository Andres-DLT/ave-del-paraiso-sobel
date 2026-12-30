# Bird of Paradise in ASCII

[Open the live site](https://andres-dlt.github.io/ave-del-paraiso-sobel/?lang=en) · [Documentación en español](README.md) · [Portfolio](https://andres-dlt.github.io/?lang=en)

Convert a flower photograph into colored text while preserving the direction of its edges.

## Try it

Drag the divider between the photo and its character rendering. Pick a diagonal petal edge, lower the resolution and observe which strokes keep its contour legible.

## How it works

Sobel filters estimate changes in brightness along two axes. Combining their responses gives a direction for choosing characters. Fewer columns reduce detail, which makes the choice of stroke especially visible.

## Verify locally

Run `npm ci` and, in a Python virtual environment, `pip install -r requirements.txt -r requirements-dev.txt`. Run `npm test` to compare JavaScript with OpenCV. Keep width and threshold equal when comparing static images.

## Read the source

- [`src/sobelEngine.js`](src/sobelEngine.js)
- [`ave_del_paraiso_sobel.py`](ave_del_paraiso_sobel.py)
- [`src/exporter.js`](src/exporter.js)
