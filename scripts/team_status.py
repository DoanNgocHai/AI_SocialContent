"""Read-only DAG and role status checker, standard library."""
import argparse, json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
ROLES = ('dev-01','dev-02','tech-lead')
STATES = {'TODO','IN_PROGRESS','REVIEW','DONE','BLOCKED'}
def load():
    tasks = json.loads((ROOT/'team/tasks.json').read_text(encoding='utf8'))
    by_id = {t['id']:t for t in tasks}
    assert len(tasks) == len(by_id), 'Duplicate task ID'
    status = {}
    for role in ROLES:
        role_status=json.loads((ROOT/'team'/role/'status.json').read_text(encoding='utf8'))
        assert set(role_status)=={t['id'] for t in tasks if t['owner']==role}, f'Owner/status mismatch {role}'
        status.update(role_status)
    seen=set(); active=set()
    def visit(key):
        assert key in by_id, f'Unknown dependency: {key}'
        assert key not in active, f'Cycle: {key}'
        if key in seen: return
        active.add(key)
        for dep in by_id[key]['dependsOn']: visit(dep)
        active.remove(key); seen.add(key)
    for key,t in by_id.items():
        visit(key)
        s=status[key]
        assert s['state'] in STATES, f'Invalid state {key}'
        if s['state'] in {'IN_PROGRESS','REVIEW','DONE'}:
            assert all(status[d]['state']=='DONE' for d in t['dependsOn']), f'Unsatisfied dependency {key}'
        if s['state']=='DONE': assert s['evidence'], f'Missing evidence {key}'
        if s['state']=='BLOCKED': assert s['note'].strip(), f'Missing blocker {key}'
    for role in ROLES:
        assert sum(status[t['id']]['state']=='IN_PROGRESS' for t in tasks if t['owner']==role)<=1, f'Two active tasks for {role}'
    return tasks,status
def main():
    p=argparse.ArgumentParser();p.add_argument('--role',choices=ROLES);p.add_argument('--all',action='store_true');args=p.parse_args()
    tasks,status=load()
    print(f'Validated {len(tasks)} tasks, {len(ROLES)} independent state files. DONE = {sum(x["state"]=="DONE" for x in status.values())}.')
    for t in tasks:
        k=t['id']; s=status[k]; unmet=[d for d in t['dependsOn'] if status[d]['state']!='DONE']
        if args.role and t['owner']!=args.role: continue
        effective='READY' if s['state']=='TODO' and not unmet else ('WAITING_DEPENDENCY' if s['state']=='TODO' else s['state'])
        if args.all or effective!='WAITING_DEPENDENCY':
            print(f'{k:12} {t["owner"]:10} {effective:20} '+(s['note'] or (', '.join(unmet) if unmet else t['deliverable'])))
if __name__=='__main__':main()
