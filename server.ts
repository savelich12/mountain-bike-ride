// ============================================================
//  Маленький сервер на Bun. Раздаёт файлы из папки public/
//  и сам перезагружает страницу в браузере после сохранения.
//  Менять его не нужно.
// ============================================================
import { statSync } from "node:fs";

const WATCHED = ["public/index.html", "public/style.css", "public/game.js"];

function version(): string {
  let v = "";
  for (const file of WATCHED) {
    try {
      v += `${file}:${statSync(file).mtimeMs};`;
    } catch {
      // файла пока нет — пропускаем
    }
  }
  return v;
}

const server = Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);

    // Служебный адрес: по нему страница понимает, что файлы изменились
    if (url.pathname === "/__version") {
      return new Response(version());
    }

    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = Bun.file(`./public${path}`);

    const headers: Record<string, string> = {};

    // Правильный тип для манифеста приложения
    if (path.endsWith(".webmanifest")) {
      headers["Content-Type"] = "application/manifest+json";
    }

    // Service worker не должен застревать в кэше браузера
    if (path.endsWith("sw.js")) {
      headers["Cache-Control"] = "no-cache";
    }

    if (await file.exists()) {
      return new Response(file, { headers });
    }
    return new Response("Не найдено", { status: 404 });
  },
});

console.log(`Игра запущена: http://localhost:${server.port}`);
