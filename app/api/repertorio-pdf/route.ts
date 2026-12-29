import chromium from "@sparticuz/chromium";
import { chromium as playwrightCore } from "playwright-core";
import { chromium as playwright } from "playwright";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InputItem = {
  slug: string;
  titulo?: string | null;
  categoria?: string | null;
  tiempo_liturgico?: string | null;
  categoria_asignada?: string | null;
  tipo?: string | null;
  parent_slug?: string | null;
  song_slug?: string | null;
};

const STORAGE_KEY = "repertorio_misa_v1";

async function launchBrowser() {
  if (process.env.VERCEL) {
    return playwrightCore.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }

  return playwright.launch({ headless: true });
}

export async function POST(request: Request) {
  let browser: Awaited<ReturnType<typeof launchBrowser>> | null = null;

  try {
    const body = await request.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    const cols = body?.cols === 1 ? 1 : 2;
    const acordes = body?.acordes === false ? false : true;
    const items: InputItem[] = rawItems
      .filter((item: unknown) => item && typeof item === "object")
      .map((item: Record<string, unknown>) => ({
        slug: typeof item.slug === "string" ? item.slug.trim() : "",
        titulo: typeof item.titulo === "string" ? item.titulo : null,
        categoria: typeof item.categoria === "string" ? item.categoria : null,
        tiempo_liturgico: typeof item.tiempo_liturgico === "string" ? item.tiempo_liturgico : null,
        categoria_asignada: typeof item.categoria_asignada === "string" ? item.categoria_asignada : null,
        tipo: typeof item.tipo === "string" ? item.tipo : null,
        parent_slug: typeof item.parent_slug === "string" ? item.parent_slug : null,
        song_slug: typeof item.song_slug === "string" ? item.song_slug : null,
      }))
      .filter((item: InputItem) => Boolean(item.slug));

    if (items.length === 0) {
      return new Response("No hay canciones para exportar.", { status: 400 });
    }

    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!host) {
      return new Response("No se pudo resolver el host para generar el PDF.", { status: 500 });
    }

    const protocol = request.headers.get("x-forwarded-proto") ?? "http";
    const targetUrl = `${protocol}://${host}/repertorio/imprimir?clean=1&pdf=1&cols=${cols}&acordes=${acordes ? 1 : 0}`;

    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    await context.addInitScript(
      ({ key, data }) => {
        window.localStorage.setItem(key, data);
      },
      { key: STORAGE_KEY, data: JSON.stringify(items) }
    );

    const page = await context.newPage();
    await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("main", { timeout: 15000 });
    await page.waitForFunction(
      () => !document.body.innerText.includes("Cargando canciones del repertorio..."),
      { timeout: 30000 }
    );
    await page.addStyleTag({
      content: `
        @page {
          size: A4;
          margin: 18px;
        }
        nextjs-portal,
        #__next-build-watcher,
        [data-nextjs-toast],
        [data-nextjs-dev-overlay-root],
        [data-nextjs-dialog-overlay],
        [data-nextjs-dialog],
        [aria-label="Open issues overlay"] {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
        body > div > header,
        body > div > footer {
          display: none !important;
        }
        html,
        body,
        body > div {
          height: auto !important;
          min-height: 0 !important;
        }
        body > div {
          display: block !important;
        }
        body > div > main {
          flex: none !important;
          min-height: 0 !important;
        }
        main {
          margin: 0 !important;
          padding-bottom: 0 !important;
        }
        section:last-child,
        article:last-child {
          margin-bottom: 0 !important;
          padding-bottom: 0 !important;
        }
        body {
          background: #ffffff !important;
        }
      `,
    });
    await page.emulateMedia({ media: "screen" });

    const pdfBuffer = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
    });

    const filename = `repertorio-${new Date().toISOString().slice(0, 10)}.pdf`;
    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "No se pudo generar el PDF exacto del repertorio.";
    return new Response(message, { status: 500 });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
