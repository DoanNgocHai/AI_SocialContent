from pathlib import Path
import json,graphlib,copy
from jsonschema import Draft202012Validator as V,FormatChecker
from openapi_spec_validator import validate
base=Path(__file__).resolve().parents[1]/'specs'
def load(f):return json.loads((base/(f+'.json')).read_text(encoding='utf8'))
def check(condition,why):
 if not condition: raise ValueError(why)
a=load('openapi');validate(a)
reg=load('nodes')
for n in ['skill','workflow']:
 spec=load('schemas/'+n+'.schema');V.check_schema(spec);V(spec).validate(load('fixtures/'+n))
 spec.pop('$schema');check(a['components']['schemas'][n.title()]==spec,n+' schema drift')
campaign=load('fixtures/campaign')
V(a['components']['schemas']['CampaignInput'],format_checker=FormatChecker()).validate(campaign)
check(campaign['days']*len(campaign['localTimes'])==30 and len(campaign['channelIds'])==3,'campaign')
def graph(g):
 V(load('schemas/workflow.schema')).validate(g)
 m={n['key']:n for n in g['nodes']};check(len(m)==len(g['nodes']),'duplicate')
 dag={k:set() for k in m};ports=set()
 for k,node in m.items():
  t=reg[node['type']];check(node.get('retryMax',0)<=t['retryMax'],'retry')
  if node['type']=='publish.send':check(node['config'].get('liveEnabled') is False,'live')
  check(node['config'].get('mode')=='simulation','external')
 for edge in g['edges']:
  x,y=edge['from'],edge['to'];check(x in m and y in m,'node')
  o,i=edge['outputPort'],edge['inputPort'];src=reg[m[x]['type']]['outputs'];dst=reg[m[y]['type']]['inputs']
  check(o in src and i in dst and src[o]==dst[i],'type')
  check((y,i) not in ports,'duplicate input');ports.add((y,i));dag[y].add(x)
 for k,n in m.items():
  for i in reg[n['type']]['inputs']:check((k,i) in ports,'missing')
 list(graphlib.TopologicalSorter(dag).static_order())
g=load('fixtures/workflow');graph(g)
for kind in ['duplicate','port','send','missing','cycle']:
 h=copy.deepcopy(g)
 if kind=='duplicate':h['nodes'].append(h['nodes'][0])
 elif kind=='port':h['edges'][0]['inputPort']='bad'
 elif kind=='send':next(n for n in h['nodes'] if n['type']=='publish.send')['config']['liveEnabled']=True
 elif kind=='cycle':
  h['nodes'].append(dict(key='delay',type='logic.delay',version=1,config=dict(mode='simulation')))
  h['edges'].append({'from':'delay','to':'delay','outputPort':'request','inputPort':'request'})
 else:h['edges'].pop()
 try:graph(h)
 except ValueError:continue
 raise RuntimeError('accepted '+kind)
print('PASS · OpenAPI 3.1, fixtures, graph, 5 invalid graphs rejected')

# Validate the public P1 examples against the actual response definitions.
from referencing import Registry,Resource
from referencing.jsonschema import DRAFT202012
resources=Registry().with_resource('urn:ns:api', Resource.from_contents(a,default_specification=DRAFT202012))
for name,route in [('Session','session'),('WorkspacePage','workspaces'),('Health','ready'),('ApiError','session')]:
 status='401' if name=='ApiError' else '200'
 ref='urn:ns:api#/paths/~1api~1v1~1'+route+'/get/responses/'+status+'/content/application~1json/schema'
 V({'$ref':ref},registry=resources).validate(load('fixtures/p1')[name])
print('PASS P1 fixture responses')
