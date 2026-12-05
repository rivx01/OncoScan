# OncoScan website (prototype)

`index.html` is the whole site in one file: 3D model, fonts, images and code. It works offline. All experiment data in it is synthetic.

## View it
Double-click `index.html`. Use a current Chrome, Edge, Firefox or Safari.

## Put it online with GitHub Pages
1. On github.com, create a new public repository, for example `oncoscan`.
2. Select **uploading an existing file**, drop in `index.html`, and select **Commit changes**.
3. Open **Settings > Pages**. Under **Branch** choose `main` and `/ (root)`, then **Save**.
4. After a minute or two the site is at `https://<your-username>.github.io/oncoscan/`.

## Change it
Edit the files in `source/`, then run `python build.py` there. It rebuilds `index.html`.

| File | Content |
|---|---|
| `index.src.html` | Home, About and Login text |
| `app.js` | Pages behind the login, routing, downloads |
| `sim.js` | Synthetic data and the analysis (segmentation, curve fit, statistics) |
| `viewer.js` | 3D viewer |
| `style.css` | Design |
| `export_glb.py` | Re-exports `oncoscan.glb` after the Blender model changes |
| `make_images.py` | Re-crops the illustrations |
| `vendor/` | three.js 0.170 (MIT) and the Inter font (OFL), with their licences |

To add real installers later, replace the `#dlrow` click handler at the end of `app.js` with links to the files.
