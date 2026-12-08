import { object, strings, text } from '../src/io';
import { before } from './fixtures';

interface Call {
  method: string;
  path: string;
  body: Record<string, unknown>;
}

export class FakeGitHub {
  checkpoint: unknown;
  issues: Record<string, unknown>[] = [];
  comments: Record<string, unknown>[] = [];
  pulls: Record<string, unknown>[] = [];
  events: Call[] = [];
  failIssue = 0;
  failCheckpoint = false;
  extra: Record<string, unknown>[] = [];
  head = '2'.repeat(40);

  constructor(checkpoint: unknown) {
    this.checkpoint = checkpoint;
  }

  private issueRoute(call: Call, target: URL): Response | undefined {
    const { body, method, path } = call;
    if (path === 'issues' && method === 'GET') {
      const data = target.searchParams.has('labels')
        ? this.issues.filter((item) =>
            (item.labels as { name: string }[]).some(
              (label) => label.name === 'ready-for-agent'
            )
          )
        : [...this.extra, ...this.issues];
      const page = Number(target.searchParams.get('page') || 1);
      return Response.json(data.slice((page - 1) * 100, page * 100));
    }
    if (path === 'issues' && method === 'POST') {
      if (this.failIssue && this.issues.length + 1 === this.failIssue) {
        return Response.json({}, { status: 500 });
      }
      const created = {
        ...body,
        labels: strings(body.labels).map((name) => ({ name })),
        number: 101 + this.issues.length,
        state: 'open',
        user: { login: 'github-actions[bot]' },
      };
      this.issues.push(created);
      return Response.json(created);
    }
    if (/^issues\/\d+$/u.test(path)) {
      const current = this.issues.find(
        (item) => item.number === Number(path.split('/')[1])
      );
      if (method === 'PATCH' && current) {
        current.labels = strings(body.labels).map((name) => ({ name }));
      }
      return Response.json(current || {}, { status: current ? 200 : 404 });
    }
    return undefined;
  }

  private publicationRoute({ body, method, path }: Call): Response | undefined {
    if (path === 'pulls' && method === 'GET') {
      return Response.json(this.pulls);
    }
    if (path === 'pulls' && method === 'POST') {
      const pr = {
        ...body,
        html_url: 'https://github.com/owner/repo/pull/202',
      };
      this.pulls.push(pr);
      return Response.json(pr);
    }
    if (/^issues\/\d+\/comments$/u.test(path)) {
      if (method === 'GET') {
        return Response.json(this.comments);
      }
      const comment = {
        ...body,
        id: 1,
        user: { login: 'github-actions[bot]' },
      };
      this.comments.push(comment);
      return Response.json(comment);
    }
    if (path.startsWith('issues/comments/') && method === 'PATCH') {
      this.comments[0] = { ...this.comments[0], ...body };
      return Response.json(this.comments[0]);
    }
    return undefined;
  }

  private stateRoute({ body, method, path }: Call): Response | undefined {
    if (path.startsWith('contents/') && method === 'GET') {
      return Response.json({
        content: Buffer.from(JSON.stringify(this.checkpoint)).toString(
          'base64'
        ),
        sha: before,
      });
    }
    if (path.startsWith('contents/') && method === 'PUT') {
      if (this.failCheckpoint) {
        return Response.json({}, { status: 409 });
      }
      this.checkpoint = JSON.parse(
        Buffer.from(text(body.content), 'base64').toString()
      );
      return Response.json({});
    }
    if (path === 'labels' && method === 'GET') {
      return Response.json(
        [
          'api-change:support',
          'api-change:breaking',
          'api-surface:gateway',
          'ready-for-agent',
          'needs-triage',
          'ready-for-human',
        ].map((name) => ({ name }))
      );
    }
    if (path.startsWith('git/ref/heads/')) {
      return Response.json({ object: { sha: this.head } });
    }
    return undefined;
  }

  fetch = async (
    url: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1]
  ) => {
    const address = url instanceof Request ? url.url : String(url);
    const target = new URL(address);
    if (target.origin !== 'https://api.github.com') {
      throw new Error('Unexpected network target');
    }
    const call: Call = {
      body: typeof init?.body === 'string' ? object(JSON.parse(init.body)) : {},
      method: init?.method || 'GET',
      path: target.pathname.replace('/repos/owner/repo/', ''),
    };
    this.events.push(call);
    const response =
      this.issueRoute(call, target) ??
      this.publicationRoute(call) ??
      this.stateRoute(call);
    if (!response) {
      throw new Error(`Unexpected API call ${call.method} ${call.path}`);
    }
    return response;
  };
}
