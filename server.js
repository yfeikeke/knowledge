const http = require("http");
const fs = require("fs");
const path = require("path");

const rootDir = __dirname;
const webDir = path.join(rootDir, "web");
const host = "127.0.0.1";
const port = Number(process.env.PORT || 8080);

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8"
};

function sendFile(filePath, response) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[extension] || "application/octet-stream";

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500, {
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end(error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }

    response.writeHead(200, { "Content-Type": contentType });
    response.end(content);
  });
}

function resolvePath(urlPath) {
  if (urlPath === "/" || urlPath === "") {
    return path.join(webDir, "index.html");
  }

  const sanitizedPath = path
    .normalize(urlPath)
    .replace(/^[/\\]+/, "")
    .replace(/^(\.\.[/\\])+/, "");
  const candidatePaths = [
    path.join(webDir, sanitizedPath),
    path.join(rootDir, sanitizedPath)
  ];

  for (const candidatePath of candidatePaths) {
    if (candidatePath.startsWith(webDir) || candidatePath.startsWith(rootDir)) {
      if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
        return candidatePath;
      }
    }
  }

  return path.join(webDir, "index.html");
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${host}:${port}`);
  const filePath = resolvePath(decodeURIComponent(requestUrl.pathname));
  sendFile(filePath, response);
});

server.listen(port, host, () => {
  console.log(`Knowledge base is running at http://${host}:${port}`);
});
