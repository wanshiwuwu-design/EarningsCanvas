/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Only public financial datasets may be fetched. No visitor headers, cookies
    // or supplied query strings are forwarded to the data host.
    const paths:Record<string,string>={
      "/earnings/manifest.json":"feed/manifest.json",
      "/earnings/annual-financials.json":"app/annual-financials.json",
      "/earnings/quarterly-financials.json":"app/quarterly-financials.json",
    };
    if (Object.hasOwn(paths,url.pathname)) {
      if(request.method!=="GET")return new Response(null,{status:405});
      try {
        const upstream=await fetch("https://raw.githubusercontent.com/wanshiwuwu-design/EarningsCanvas/main/"+paths[url.pathname],{redirect:"error",signal:AbortSignal.timeout(9000)});
        if(!upstream.ok)throw Error("Upstream failed");
        return new Response(upstream.body,{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}});
      } catch {
        return new Response(null,{status:502});
      }
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
