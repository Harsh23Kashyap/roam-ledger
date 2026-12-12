import json,math,itertools,hashlib
from pathlib import Path

def main():
 rows=json.loads(Path('results/first/records.json').read_text());assert len(rows)==96;assignments=list(itertools.product([0,1,2],repeat=6));nchecks=0
 for row in rows:
  data=row['input'];tables=[]
  for ap in range(3):
   table=[]
   for mask in range(64):
    members=[u for u in range(6) if mask&(2**u)]
    if not members:table.append(0.);continue
    n=len(members);sum_inverse=sum(1/data['links'][u][ap] for u in members);capacity=n/sum_inverse;choices=[]
    for step in range(14):
     alpha=(30+5*step)/100;b=alpha/sum_inverse;mean_total=n*b/720;variance=n*(data['cv']*b/720)**2
     tails=[.5*math.erfc((capacity*deadline/8-mean_total)/math.sqrt(2*variance)) for deadline in [.02,.05,.1]];utility=n*b*(1-tails[0]-2*tails[1]-4*tails[2]);choices.append((utility,alpha,b,tails));nchecks+=1
    best=max(choices,key=lambda x:x[0]);saved=row['ap_subset_scores'][ap][mask];assert abs(best[0]-saved['score'])<1e-9;assert best[1]==saved['alpha'];table.append(best[0])
   tables.append(table)
  computed=[]
  for assignment in assignments:
   masks=[0,0,0]
   for user,ap in enumerate(assignment):masks[ap]+=2**user
   computed.append(sum(tables[a][masks[a]] for a in range(3)))
  assert max(abs(a-b) for a,b in zip(computed,row['scores']))<1e-9
  best=lambda ids:max(ids,key=lambda i:(computed[i],-i))
  ranked=[sorted(range(3),key=lambda a:(-data['links'][u][a],a)) for u in range(6)];sets=[set(r[:2]) for r in ranked]
  ids=lambda groups:[i for i,assignment in enumerate(assignments) if all(assignment[u] in groups[u] for u in range(6))]
  initial=ids(sets);assert row['arms']['strongest_two']==best(initial);assert row['arms']['strongest_one']==assignments.index(tuple(r[0] for r in ranked));assert row['arms']['full']==best(range(729));visited=set(initial)
  for saved_step in row['steps']:
   options=[]
   for user in range(6):
    for ap in range(3):
     if ap in sets[user]:continue
     trial=[set(s) for s in sets];trial[user].add(ap);c=ids(trial);visited.update(c);winner=best(c);options.append((computed[winner],user,ap,winner,trial))
   win=max(options,key=lambda o:(o[0],-o[1],-o[2]));assert saved_step==dict(user=win[1],ap=win[2],best=win[3]);sets=win[4]
  assert row['arms']['expanded']==best(ids(sets));assert row['expanded_unique_evaluations']==len(visited)
  order=sorted(range(729),key=lambda i:hashlib.sha256(f'roam-budget-v1/{data["id"]}/{i}'.encode()).digest());assert row['arms']['budget_control']==best(order[:len(visited)])
 print(json.dumps({'state':'pass','scenarios':96,'alpha_subset_checks':nchecks,'all_assignments':96*729}))
if __name__=='__main__':main()
