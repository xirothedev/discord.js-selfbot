# Experimental native Go support

This repository uses Next.js 16.5.0. Its native language support is experimental.

- `apps/docs`: Go handlers enabled (`experimental.goRoutes`). The app now runs as a server; the GitHub Pages static export is gone until a server deployment replaces it.

## Go route handlers

The documentation app used to publish `out/` with `output: 'export'`. Go handlers always run dynamically and cannot be exported, so `output: 'export'` was removed and `experimental.goRoutes` is enabled. `app/api/experiment/route.go` implements every dispatched method (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS). A server deployment (for example `next start` on xiroserver) must still be designed and wired into `.github/workflows/docs-deploy.yml` before the docs are served again. The build requires Turbopack.

Go routes cannot use ISR, `generateStaticParams`, `output: 'export'`, or JavaScript route configuration. A Go handler cannot share a URL with a page or another handler. Keep authorization and request contracts intact when porting an endpoint.

## References

- [Native Languages in Next.js](https://nextjs.org/blog/native-languages-in-nextjs)
- [Go handler API and deployment limits](https://nextjs.org/docs/app/api-reference/file-conventions/route-go)
- [Production server CLI](https://nextjs.org/docs/app/api-reference/cli/next#next-start-options)
