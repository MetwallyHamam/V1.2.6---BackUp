import ast, collections, json, pathlib, re, subprocess
P=pathlib.Path
out=P("docs/engineering-audit")
def write(name, obj):
    (out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
paths=set(subprocess.check_output(["rg","--files","--hidden","backend","frontend","deploy","docs","scripts","operations",".github","Start","-g","!**/node_modules/**","-g","!**/.venv/**","-g","!**/dist/**","-g","!**/engineering-audit/**","-g","!**/coverage/**"],text=True).splitlines())
paths={p.replace("\\","/") for p in paths}
paths.update(p.name for p in P(".").iterdir() if p.is_file() and (p.suffix.lower() in {".md",".py",".ps1",".yml"} or p.name in {".env.example",".gitignore"}))
allowed={".py",".pyi",".ts",".tsx",".js",".jsx",".css",".html",".json",".md",".txt",".yaml",".yml",".toml",".ps1",".bat",".cmd",".sql",".config",".ini",".xml",".webmanifest",".mjs",".cjs",".sh",".example"}
files, edges, routes, models, revisions, configs, docs, frontend_routes, todos, omissions, duplicates = [], collections.defaultdict(set), [], [], [], [], [], [], [], [], []
fingerprints=collections.defaultdict(list)
for path in sorted(paths):
    p=P(path)
    if p.suffix.lower() not in allowed or re.search(r"permissionUsage\.generated|\.min\.|package-lock|tsbuildinfo|(^|/)(fixtures|uploads|secrets|keys|evidence|storage|backups)/|(^|/)\.env(?!\.example)",path,re.I):
        omissions.append(path)
        continue
    try: text=p.read_text(encoding="utf-8-sig")
    except (UnicodeError,OSError):
        omissions.append(path)
        continue
    lines=text.splitlines()
    parts=p.parts
    group="/".join(parts[:4]) if path.startswith("backend/app/modules/") else "/".join(parts[:3]) if path.startswith(("frontend/src/","backend/app/","backend/alembic/")) else parts[0] if len(parts)>1 else "root"
    record={"path":path,"group":group,"lines":len(lines),"review":"structural scan"}
    files.append(record)
    if path.endswith(".md"):
        docs.append({"path":path,"headings":[x.lstrip("# ").strip() for x in lines if x.startswith("# ")][:3] if not path.startswith("docs/Release Notices/") else []})
    if path.endswith(".config"):
        configs.append({"path":path,"directives":sorted(set(re.findall(r"<(rewrite|httpPlatform|requestFiltering|httpErrors|httpCompression|staticContent|customHeaders|environmentVariables)\b",text)))})
    if path.endswith((".py",".tsx",".ts",".js")) and "/tests/" not in path and "/test/" not in path:
        for i,line in enumerate(lines,1):
            if re.match(r"\s*(#|//)\s*(TODO|FIXME|HACK|XXX)\b",line):
                todos.append({"path":path,"line":i})
    if path.endswith(".py"):
        try: tree=ast.parse(text)
        except SyntaxError:
            record["review"]="text only; AST parse failed"
            continue
        for n in ast.walk(tree):
            if isinstance(n,(ast.Import,ast.ImportFrom)):
                names=[n.module or ""] if isinstance(n,ast.ImportFrom) else [a.name for a in n.names]
                for name in names:
                    if name.startswith("app.modules.") and group.startswith("backend/app/modules/"):
                        other=name.split(".")[2]
                        if parts[3]!=other: edges[parts[3]].add(other)
            if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)):
                if path.startswith("backend/app/modules/") and len(n.body)>1 and (n.end_lineno or n.lineno)-n.lineno>8:
                    signature=ast.dump(ast.Module(body=n.body,type_ignores=[]),include_attributes=False)
                    fingerprints[signature].append([path,n.lineno,n.name])
                for d in n.decorator_list:
                    if isinstance(d,ast.Call) and isinstance(d.func,ast.Attribute) and d.func.attr in {"get","post","patch","put","delete","websocket","api_route","head","options"} and d.args and isinstance(d.args[0],ast.Constant) and isinstance(d.args[0].value,str):
                        routes.append({"file":path,"line":d.lineno,"method":d.func.attr.upper(),"router":ast.unparse(d.func.value),"local_path":d.args[0].value,"handler":n.name})
            if isinstance(n,ast.ClassDef):
                row={"name":n.name,"file":path,"line":n.lineno,"foreign_keys":[],"schema_calls":[]}
                for stmt in n.body:
                    if isinstance(stmt,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="__tablename__" for t in stmt.targets) and isinstance(stmt.value,ast.Constant):
                        row["table"]=stmt.value.value
                    for call in ast.walk(stmt):
                        if isinstance(call,ast.Call) and isinstance(call.func,ast.Name) and call.func.id in {"ForeignKey","ForeignKeyConstraint","Index","UniqueConstraint","CheckConstraint"}:
                            values=[x.value for x in call.args if isinstance(x,ast.Constant) and isinstance(x.value,str)]
                            if call.func.id=="ForeignKey": row["foreign_keys"]+=values
                            else: row["schema_calls"].append({"type":call.func.id,"literal_args":values})
                if "table" in row: models.append(row)
        if path.startswith("backend/alembic/versions/"):
            result={"file":path}
            for n in tree.body:
                t=n.target if isinstance(n,ast.AnnAssign) else n.targets[0] if isinstance(n,ast.Assign) and n.targets else None
                if isinstance(t,ast.Name) and t.id in {"revision","down_revision"}:
                    try: result[t.id]=ast.literal_eval(n.value)
                    except (ValueError,TypeError): pass
            if "revision" in result: revisions.append(result)
    if path in ("frontend/src/App.tsx","frontend/src/assistant.tsx") or path.endswith("Routes.tsx"):
        for i,line in enumerate(lines,1):
            for route in re.findall(r'\bpath=["\']([^"\']+)["\']',line):
                frontend_routes.append({"file":path,"line":i,"path":route})
duplicates=[v for v in fingerprints.values() if len(v)>1]
parents={p for r in revisions for p in (r.get("down_revision") if isinstance(r.get("down_revision"),tuple) else [r.get("down_revision")]) if p}
heads=sorted({r["revision"] for r in revisions}-parents)
counts=collections.Counter(f["group"] for f in files)
modules=sorted(p.name for p in P("backend/app/modules").iterdir() if p.is_dir() and not p.name.startswith("_"))
write("source-inventory.json",dict(files=files,excluded_paths=omissions,module_imports={k:sorted(edges[k]) for k in modules},routes=routes,models=models,revisions=revisions,heads=heads,config_directives=configs,document_inventory=docs,frontend_routes=frontend_routes,todo_candidates=todos,exact_python_body_matches=duplicates))
print(dict(files=len(files),excluded=len(omissions),modules=len(modules),pages=counts["frontend/src/pages"],routes=len(routes),models=len(models),migrations=len(revisions),edges=sum(map(len,edges.values())),heads=heads,docs=len(docs),duplicates=duplicates[:10]))
