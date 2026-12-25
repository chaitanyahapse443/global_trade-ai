import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "content-type",
  "authorization",
  "cookie",
  "origin",
  "referer",
  "sec-fetch-site",
  "x-organization-id",
  "x-request-id",
] as const;

function resolveBackendOrigin(): URL | null {
  const raw = process.env.BACKEND_API_ORIGIN?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function handleProxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const origin = resolveBackendOrigin();
  if (!origin) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BACKEND_NOT_CONFIGURED",
          message:
            "Server-side BACKEND_API_ORIGIN is not configured or invalid.",
        },
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, private",
          Pragma: "no-cache",
        },
      },
    );
  }

  const { path } = await context.params;
  const normalizedSegments = path.map((s) => encodeURIComponent(s)).join("/");
  const baseOrigin = origin.origin;
  const targetUrl = `${baseOrigin}/api/v1/${normalizedSegments}${req.nextUrl.search}`;

  const upstreamHeaders = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value !== null) {
      upstreamHeaders.set(name, value);
    }
  }

  const method = req.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer();

  try {
    const upstreamRes = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body,
      redirect: "manual",
      cache: "no-store",
    });

    if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UPSTREAM_REDIRECT_BLOCKED",
            message: "Unexpected redirect from upstream API gateway.",
          },
        },
        {
          status: 502,
          headers: {
            "Cache-Control": "no-store, private",
            Pragma: "no-cache",
          },
        },
      );
    }

    const responseHeaders = new Headers();
    const contentType = upstreamRes.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    const requestId = upstreamRes.headers.get("x-request-id");
    if (requestId) responseHeaders.set("x-request-id", requestId);

    for (const cookie of upstreamRes.headers.getSetCookie()) {
      responseHeaders.append("set-cookie", cookie);
    }

    responseHeaders.set("Cache-Control", "no-store, private");
    responseHeaders.set("Pragma", "no-cache");

    const payload =
      upstreamRes.status === 204 || upstreamRes.status === 304
        ? null
        : await upstreamRes.arrayBuffer();

    return new NextResponse(payload, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BACKEND_UNREACHABLE",
          message: "Unable to reach upstream API gateway.",
        },
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store, private",
          Pragma: "no-cache",
        },
      },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
export const OPTIONS = handleProxy;
