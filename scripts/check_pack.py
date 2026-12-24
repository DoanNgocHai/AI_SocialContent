from pathlib import Path
import re,json,os
from team_status import load
root=Path(__file__).resolve().parents[1]
def check(ok,msg):
 if not ok: raise SystemExit(msg)
def sources(pattern):
 for folder,dirs,files in os.walk(root):
  dirs[:]=[d for d in dirs if d not in {'.git','.local','.ns-verify-p1','.vscode','.runtime','.venv','node_modules','dist','.next','.turbo','var','coverage'}]
  for f in files:
   if f.endswith(pattern): yield Path(folder)/f
docs=list(sources('.md'))
for path in docs:
 for url in re.findall(r'\]\(([^)]+)\)',path.read_text(encoding='utf8')):
  if '://' not in url and not url.startswith('#'):
   check((path.parent/url.split('#')[0]).exists(),f'{path}: {url}')
skills=list(root.glob('.agents/skills/*/SKILL.md'))
check(len(skills)==11,'Missing skills')
for f in skills:
 check(f.read_text(encoding='utf8').startswith('---\nname: '+f.parent.name+'\ndescription: '),str(f))
tasks,status=load()
parents={f'P{i}-{j:02}' for i in range(1,9) for j in range(1,5)}
check(set(re.findall(r'^- \*\*(P\d+-\d+)\*\*',(root/'docs/project/TASKS.md').read_text(encoding='utf8'),re.M))==parents,'Missing parents')
check(len(tasks)==80,'Task count')
for parent in parents:
 check({t['id'] for t in tasks if t['parent']==parent}=={parent+'-FE',parent+'-BE'},parent)
for f in sources('.json'):
 json.loads(f.read_text(encoding='utf8'))
api=json.loads((root/'specs/openapi.json').read_text(encoding='utf8'))
def refs(o):
 if isinstance(o,dict):
  for k,v in o.items():
   if k=='$ref' and v.startswith('#/'):
    x=api
    for part in v[2:].split('/'):x=x[part]
   else: refs(v)
 elif isinstance(o,list):
  for x in o:refs(x)
refs(api)
print(f'OK: {len(docs)} Markdown, {len(tasks)} tasks, {len(skills)} skills, {len(api["paths"])} API paths; links, JSON, local OpenAPI refs and dependency DAG valid.')
