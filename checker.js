// SiteCheck core. `files` is a Map from path (relative to the site root) to the
// file's text for HTML pages, or null for everything else.
(function (root) {
  "use strict";

  const ORIGIN = "https://site.invalid/";
  const isPage = (path) => /\.html?$/i.test(path);

  function findFile(files, lowerPaths, path) {
    const tries = path === "" || path.endsWith("/")
      ? [path + "index.html"]
      : [path, path + ".html", path + "/index.html"];
    for (const candidate of tries) {
      if (files.has(candidate)) return { found: candidate };
    }
    for (const candidate of tries) {
      const real = lowerPaths.get(candidate.toLowerCase());
      if (real !== undefined) return { wrongCase: real };
    }
    return {};
  }

  function hasAnchor(doc, name) {
    return name === "" || name === "top" ||
      doc.getElementById(name) !== null ||
      Array.from(doc.getElementsByName(name)).length > 0;
  }

  function decode(text) {
    try {
      return decodeURIComponent(text);
    } catch {
      return text;
    }
  }

  function checkSite(files) {
    const parser = new DOMParser();
    const docs = new Map();
    const lowerPaths = new Map();
    for (const [path, text] of files) {
      lowerPaths.set(path.toLowerCase(), path);
      if (isPage(path) && text !== null) {
        docs.set(path, parser.parseFromString(text, "text/html"));
      }
    }

    const problems = [];
    for (const [page, doc] of docs) {
      const report = (level, message) => problems.push({ page, level, message });

      if (!doc.title.trim()) report("error", "Missing page title");
      if (!doc.querySelector('meta[name="description" i][content]:not([content=""])')) {
        report("warning", "Missing meta description (search results use it)");
      }
      if (!doc.querySelector('meta[name="viewport" i]')) {
        report("warning", "Missing viewport tag (page will look tiny on phones)");
      }
      if (!doc.documentElement.getAttribute("lang")) {
        report("warning", "Missing language on <html>");
      }
      for (const img of doc.querySelectorAll("img:not([alt])")) {
        report("warning", "Image without alt text: " + (img.getAttribute("src") || "(no src)"));
      }
      if (/lorem ipsum/i.test(doc.body.textContent)) {
        report("warning", "Placeholder text (lorem ipsum) left on the page");
      }

      const pageUrl = ORIGIN + page.split("/").map(encodeURIComponent).join("/");
      const base = doc.querySelector("base[href]");
      const baseUrl = base ? new URL(base.getAttribute("href"), pageUrl).href : pageUrl;

      const references = doc.querySelectorAll("a[href], link[href], img[src], script[src], source[src], video[src], audio[src], iframe[src]");
      for (const element of references) {
        if (element.matches('link[rel~="preconnect" i], link[rel~="dns-prefetch" i]')) continue;
        const attribute = element.hasAttribute("href") ? "href" : "src";
        const value = element.getAttribute(attribute).trim();

        if (value === "" || value === "#") {
          report("warning", `Empty ${attribute} on <${element.localName}>`);
          continue;
        }
        if (/^tel:/i.test(value)) {
          if (value.replace(/\D/g, "").length < 7) report("error", "Phone link looks incomplete: " + value);
          continue;
        }

        let url;
        try {
          url = new URL(value, value.startsWith("#") ? pageUrl : baseUrl);
        } catch {
          report("error", "Link is not a valid address: " + value);
          continue;
        }
        if (!url.href.startsWith(ORIGIN)) continue;

        const target = findFile(files, lowerPaths, decode(url.pathname.slice(1)));
        if (target.wrongCase !== undefined) {
          report("error", `Wrong capital letters: ${value} (the file is ${target.wrongCase})`);
        } else if (target.found === undefined) {
          report("error", "Missing file: " + value);
        } else if (element.localName === "a" && url.hash && docs.has(target.found)) {
          if (!hasAnchor(docs.get(target.found), decode(url.hash.slice(1)))) {
            report("warning", "Link jumps to a section that does not exist: " + value);
          }
        }
      }
    }

    return { pages: docs.size, problems };
  }

  root.checkSite = checkSite;
})(window);
