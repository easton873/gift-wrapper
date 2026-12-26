# Gift Wrapper

Wrap a picture of a present that isn't there yet. Choose an image, name it,
hand over your phone, and let them scratch off the paper.

To send a present instead, paste a link to the picture (Google Drive, Dropbox
or an image address, shared with anyone who has the link) and tap **Send as a
link**. Anyone with that link can see the picture.

Plain static files, no build step. A picture chosen from
the phone stays on the phone.

## Run locally

    python3 -m http.server

## Deploy (GitHub Pages)

1. Settings → Pages → Deploy from a branch → pick the branch, `/ (root)`.
2. At your DNS provider, add a `CNAME` record: `giftwrapper` → `easton873.github.io`.
3. Once the certificate is issued, tick **Enforce HTTPS**.
