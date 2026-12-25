# Gift Wrapper

Wrap a picture of a present that isn't there yet. Choose an image, name it,
hand over your phone, and let them scratch off the paper.

Plain static files, no build step. The picture stays on the phone.

## Run locally

    python3 -m http.server

## Deploy (GitHub Pages)

1. Settings → Pages → Deploy from a branch → pick the branch, `/ (root)`.
2. At your DNS provider, add a `CNAME` record: `giftwrapper` → `easton873.github.io`.
3. Once the certificate is issued, tick **Enforce HTTPS**.
