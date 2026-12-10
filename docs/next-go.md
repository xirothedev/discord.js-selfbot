# Experimental native Go support

This repository uses Next.js 16.5. Native Go route handlers were evaluated on `apps/docs` and removed.

- Go handlers always run dynamically and cannot be exported: Next.js rejects `route.go` with `output: 'export'` (`route.go` and `proxy.go` do not support `output: "export"`).
- `apps/docs` deploys as a static export to GitHub Pages (`.github/workflows/docs-deploy.yml` uploads `apps/docs/out`), so `experimental.goRoutes` must stay disabled and no `route.go`/`proxy.go` may be added there.
- Using Go routes would require a server deployment (for example `next start` on xiroserver). Until one exists, keep TypeScript route handlers under `app/api`.

## References

- [Native Languages in Next.js](https://nextjs.org/blog/native-languages-in-nextjs)
- [Go handler API and deployment limits](https://nextjs.org/docs/app/api-reference/file-conventions/route-go)
