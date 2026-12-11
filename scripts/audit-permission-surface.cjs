// Read-only source inventory for reviewing UI actions against API and record scope.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("../frontend/node_modules/typescript");

const root = path.resolve(__dirname, "..");
const files = (directory, extension) => fs.readdirSync(path.join(root, directory), { withFileTypes: true })
  .flatMap((item) => {
    const name = path.posix.join(directory, item.name);
    return item.isDirectory() && item.name !== "__pycache__" ? files(name, extension)
      : item.isFile() && name.endsWith(extension) ? [name] : [];
  });
const compact = (text) => text.replace(/\s+/g, " ").trim();
const tags = new Set([
  "Route", "Button", "IconButton", "LoadingButton", "Fab", "Dialog", "Drawer",
  "MenuItem", "ListItemButton", "CardActionArea", "ToggleButton", "Tab", "Chip", "a", "Link",
]);
const result = {
  status: "Static candidate inventory. Follow handler and backend scope before marking an action verified.",
  ui: [],
  api: [],
};
for (const file of files("frontend/src", ".tsx").filter((name) => !name.includes("/test/"))) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const locate = (node) => ({ file, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const props = Object.fromEntries(node.attributes.properties.filter(ts.isJsxAttribute)
        .map((attribute) => [attribute.name.getText(source), compact(attribute.initializer?.getText(source) ?? "")]));
      if (tags.has(tag) || ["onClick", "onSubmit", "onDoubleClick", "onDrop", "onContextMenu"].some((name) => name in props)) {
        const conditions = [];
        for (let parent = node.parent; parent && !ts.isFunctionLike(parent); parent = parent.parent) {
          if (ts.isConditionalExpression(parent)) conditions.push(compact(parent.condition.getText(source)));
          if (ts.isBinaryExpression(parent) && parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) {
            conditions.push(compact(parent.left.getText(source)));
          }
        }
        const children = ts.isJsxElement(node.parent) ? node.parent.children : [];
        const label = props["aria-label"] || props.title || props.label || compact(children
          .filter((child) => ts.isJsxText(child) || ts.isJsxExpression(child))
          .map((child) => child.getText(source)).join(" ")).slice(0, 300);
        const routePaths = [];
        if (tag === "Route" && props.element?.includes("<PermissionRoute") && ts.isJsxElement(node.parent)) {
          const collectRoutes = (child) => {
            if ((ts.isJsxOpeningElement(child) || ts.isJsxSelfClosingElement(child)) &&
                child.tagName.getText(source) === "Route") {
              const attribute = child.attributes.properties.find((item) => ts.isJsxAttribute(item) && item.name.getText(source) === "path");
              if (attribute && ts.isStringLiteral(attribute.initializer)) routePaths.push(attribute.initializer.text);
            }
            ts.forEachChild(child, collectRoutes);
          };
          node.parent.children.forEach(collectRoutes);
        }
        result.ui.push({ ...locate(node), tag, label, conditions, props, routePaths });
      }
    } else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      if (["get", "post", "patch", "put", "delete", "request"].includes(method) &&
          /^(api|portalApi|publicApi)$/.test(node.expression.expression.getText(source))) {
        result.ui.push({ ...locate(node), tag: "request", method, endpoint: compact(node.arguments[0]?.getText(source) ?? "") });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
for (const file of files("backend/app", ".py").filter((name) => !name.includes("/tests/"))) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const routes = [...source.matchAll(/^@(\w+)\.(get|post|put|patch|delete|api_route|websocket)\(\s*(["'])([^"'\n]*)\3/gm)];
  const prefixes = Object.fromEntries(
    [...source.matchAll(/^(\w+)\s*=\s*APIRouter\(\s*prefix\s*=\s*(["'])([^"'\n]*)\2/gm)]
      .map(match => [match[1], match[3]]),
  );
  routes.forEach((route, index) => {
    const content = source.slice(route.index, routes[index + 1]?.index ?? source.length);
    const declaration = /^(?:async )?def\s+(\w+)\(/m.exec(content);
    result.api.push({
      file,
      line: source.slice(0, route.index).split("\n").length,
      router: route[1],
      method: route[2],
      path: route[4],
      routerPrefix: prefixes[route[1]] ?? "",
      handler: declaration?.[1],
      signature: declaration ? content.slice(declaration.index).split(/\n(?=\S)/, 1)[0] : "",
      guardCandidates: [...new Set(content.split("\n")
        .filter((line) => /require_(?:any_)?permission|effective_permissions|current_user|ensure_.*(?:access|scope)|AuthorizationError/.test(line))
        .map(compact))],
    });
  });
}
if (process.argv.includes("--catalog")) {
  const catalog = {};
  const add = (code, kind, label, file, line) => {
    const matches = catalog[code] ??= [];
    if (!matches.some(match => match.kind === kind && match.label === label && match.file === file)) {
      matches.push({ kind, label, file, line });
    }
  };
  const permissionCodes = (text) => [...text.matchAll(/["']([a-z][a-z_0-9]*(?:\.[a-z_0-9]+)+)["']/g)]
    .map(match => match[1]);
  for (const api of result.api) {
    const guards = api.signature.matchAll(/require_(?:any_)?permission\(\s*((?:["'][a-z_0-9.]+["']\s*,?\s*)+)\)/g);
    for (const guard of guards) {
      for (const code of permissionCodes(guard[1])) {
        if (api.handler) add(code, "api", `${api.method.toUpperCase()} ${api.routerPrefix + api.path || "/"} · ${api.handler}`, api.file, api.line);
      }
    }
  }
  for (const ui of result.ui) {
    const guards = [...(ui.conditions ?? []), ui.props?.disabled ?? ""];
    for (const guard of guards) {
      for (const match of guard.matchAll(/hasPermission\(\s*(["'])([a-z_0-9.]+)\1\s*\)/g)) {
        add(match[2], "control", ui.tag, ui.file, ui.line);
      }
    }
    if (ui.tag === "Route" && ui.props.element?.includes("<PermissionRoute")) {
      for (const match of ui.props.element.matchAll(/(?:anyOf|allOf)=\{(\[[^\]]+\])\}/g)) {
        for (const code of permissionCodes(match[1])) {
          for (const routePath of ui.routePaths ?? []) add(code, "route", routePath, ui.file, ui.line);
        }
      }
    }
  }
  // Catch literal bindings passed through workflow maps, scope helpers, and
  // shared frontend gates. A mention is weaker evidence than a direct guard.
  const definitions = fs.readFileSync(path.join(root, "backend/app/modules/iam/seed.py"), "utf8");
  const known = new Set(permissionCodes(/^PERMISSIONS\s*=\s*\[([\s\S]*?)^\]/m.exec(definitions)?.[1] ?? ""));
  const assignmentMigration = fs.readFileSync(path.join(root, "backend/alembic/versions/0277_work_assignments.py"), "utf8");
  for (const [, code] of assignmentMigration.matchAll(/^\s*"((?:work_assignment)\.[a-z_.]+)"\s*:/gm)) known.add(code);
  const adminWorkspace = fs.readFileSync(path.join(root, "frontend/src/auth/adminWorkspaceAccess.ts"), "utf8");
  const workspaceCode = /adminWorkspacePermission\s*=\s*"([^"]+)"/.exec(adminWorkspace)?.[1];
  if (workspaceCode) known.add(workspaceCode);
  const sources = [
    ...files("backend/app", ".py").filter(file => !file.includes("/tests/") &&
      !["backend/app/modules/iam/seed.py", "backend/app/modules/iam/permission_lifecycle.py"].includes(file)),
    ...[...files("frontend/src", ".tsx"), ...files("frontend/src", ".ts")].filter(file =>
      !file.includes("/test/") && !file.includes("/locales/") &&
      !/permissionRegistry|permissionActionSearch|permissionUsageCatalog|reviewedPermissionUsage/.test(file)),
  ];
  for (const file of sources) {
    const lines = fs.readFileSync(path.join(root, file), "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      if (/^\s*(?:#|\/\/|\/\*)/.test(line)) return;
      for (const code of permissionCodes(line)) {
        if (!known.has(code) || catalog[code]?.some(match => match.kind !== "mention" && match.file === file)) continue;
        const label = file.startsWith("backend/") ? "Backend reference" : "Frontend reference";
        add(code, "mention", label, file, index + 1);
      }
    });
  }
  const target = path.join(root, "frontend", "src", "auth", "permissionUsage.generated.json");
  fs.writeFileSync(target, JSON.stringify(Object.fromEntries(Object.entries(catalog).sort(([a], [b]) => a.localeCompare(b)))) + "\n");
  console.log(JSON.stringify({ permissionsWithReferences: Object.keys(catalog).length, target }));
} else {
  const target = path.join(root, "outputs", "permission-surface-inventory.json");
  fs.writeFileSync(target, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify({ uiCandidates: result.ui.length, apiCandidates: result.api.length, target }));
}
