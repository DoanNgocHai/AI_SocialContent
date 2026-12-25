from pathlib import Path
import json,graphlib,copy
from jsonschema import Draft202012Validator as V,FormatChecker,ValidationError
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012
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


# Validate each fixture against the schema for the actual operation and status.
p1 = load('fixtures/p1')
http = load('fixtures/p1-http')
resources = Registry().with_resource(
    'urn:ns:api', Resource.from_contents(a, default_specification=DRAFT202012)
)

def response_validator(route, method, status):
    path = ('/api/v1/' + route).replace('/', '~1')
    ref = f'urn:ns:api#/paths/{path}/{method}/responses/{status}/content/application~1json/schema'
    return V({'$ref': ref}, registry=resources, format_checker=FormatChecker())

login_schema = 'urn:ns:api#/paths/~1api~1v1~1session/post/requestBody/content/application~1json/schema'
login = V({'$ref': login_schema}, registry=resources, format_checker=FormatChecker())
login.validate(http['login'])
check(not login.is_valid({**http['login'], 'role': 'OWNER'}), 'P1 login accepts caller role')

cases = [
    ('health', 'get', 200, http['liveness']),
    ('ready', 'get', 200, p1['Health']),
    ('ready', 'get', 503, http['degraded']),
    ('session', 'get', 200, p1['Session']),
    ('session', 'post', 200, p1['Session']),
    ('workspaces', 'get', 200, p1['WorkspacePage']),
    ('workspaces', 'get', 200, http['emptyPage']),
    ('workspaces', 'get', 200, http['firstPage']),
    ('workspaces', 'get', 200, http['lastPage']),
    ('workspaces/{workspaceId}', 'get', 200, http['workspace']),
]
operations = [
    ('session', 'get', {401: 'UNAUTHORIZED', 429: 'RATE_LIMIT'}),
    ('session', 'post', {401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 422: 'INVALID_INPUT', 429: 'RATE_LIMIT'}),
    ('session', 'delete', {401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 429: 'RATE_LIMIT'}),
    ('workspaces', 'get', {401: 'UNAUTHORIZED', 422: 'INVALID_INPUT', 429: 'RATE_LIMIT'}),
    ('workspaces/{workspaceId}', 'get', {401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 429: 'RATE_LIMIT'}),
]
for route, method, statuses in operations:
    for status, code in statuses.items():
        cases.append((route, method, status, http['errors'][code]))
for route, method, status, body in cases:
    response_validator(route, method, status).validate(body)

invalid_responses = [
    ('session', 'get', 401, p1['ApiError']),
    ('session', 'post', 429, {**http['errors']['RATE_LIMIT'], 'retryable': False}),
    ('ready', 'get', 503, {'status': 'degraded', 'services': {'postgres': True, 'redis': 'false'}}),
    ('ready', 'get', 503, {'status': 'degraded', 'services': {'postgres': True, 'redis': True}}),
    ('ready', 'get', 503, http['readinessTransport']['proxyError']['body']),
    ('ready', 'get', 200, {'status': 'offline', 'services': {}}),
    ('workspaces', 'get', 200, {'items': http['firstPage']['items'] + http['lastPage']['items'], 'nextCursor': None}),
    ('workspaces', 'get', 200, {'items': [], 'nextCursor': ''}),
]
for route, method, status, body in invalid_responses:
    try:
        response_validator(route, method, status).validate(body)
    except ValidationError:
        continue
    raise ValueError(f'Accepted invalid P1 response for {method} {route} ({status})')

workspaces = p1['WorkspacePage']['items']
check(p1['Session']['workspaceIds'] == [item['id'] for item in workspaces], 'P1 session / page membership drift')
check(http['workspace'] == workspaces[0], 'P1 workspace detail / page drift')
check(http['firstPage']['nextCursor'] == http['firstPage']['items'][-1]['id'], 'P1 first page cursor drift')
check(http['lastPage']['items'][0]['id'] > http['firstPage']['nextCursor'], 'P1 pagination ordering drift')
print(f'PASS P1 responses: {len(cases)} valid, {len(invalid_responses)} invalid rejected')
