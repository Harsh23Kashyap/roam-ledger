import hashlib,itertools,json,math
from pathlib import Path
import numpy as np
from scipy.special import ndtr
ASSIGN=list(itertools.product(range(3),repeat=6))
ALPHAS=[x/100 for x in range(30,100,5)]
def random_value(key):return int.from_bytes(hashlib.sha256(key.encode()).digest()[:8],'big')/2**64
def inputs():
 rows=[]
 for family,cv,seed in itertools.product(range(3),[.15,.6],range(16)):
  links=[]
  for u in range(6):
   row=[]
   for a in range(3):
    base=180+540*random_value(f'roam-rates-v1/{family}/{seed}/{u}/{a}')
    if family==1:base=(400+320*random_value(f'cluster/{seed}/{u}/{a}')) if a==0 else 180+140*random_value(f'weak/{seed}/{u}/{a}')
    if family==2:base=500+100*random_value(f'bridge/{seed}/{u}/{a}') if a==u%2 else 250+100*random_value(f'spare/{seed}/{u}/{a}')
    row.append(round(base,6))
   links.append(row)
  rows.append(dict(id=len(rows),family=family,cv=cv,seed=seed,links=links))
 return rows
def subset(row,ap,mask):
 us=[u for u in range(6) if mask>>u&1];n=len(us)
 if not n:return dict(score=0,alpha=0,cap=0,tails=[0,0,0])
 w=n/sum(1/row['links'][u][ap] for u in us);opts=[]
 for alpha in ALPHAS:
  b=alpha*w/n;mean=b/(90*8);sd=row['cv']*mean;tails=[float(ndtr((n*mean-w*t/8)/(math.sqrt(n)*sd))) for t in [.02,.05,.1]];score=n*b*(1-sum(v*x for v,x in zip(tails,[1,2,4])));opts.append(dict(score=score,alpha=alpha,cap=b,tails=tails))
 return max(opts,key=lambda d:d['score'])
def choose(ids,scores):return max(ids,key=lambda i:(scores[i],-i))
def main():
 rows=[]
 for row in inputs():
  table=[[subset(row,a,m) for m in range(64)] for a in range(3)];scores=[sum(table[a][sum(1<<u for u,x in enumerate(assignment) if x==a)]['score'] for a in range(3)) for assignment in ASSIGN]
  order=[sorted(range(3),key=lambda a:(-row['links'][u][a],a)) for u in range(6)];allowed=[set(x[:2]) for x in order]
  def candidates(sets):return [i for i,x in enumerate(ASSIGN) if all(a in sets[u] for u,a in enumerate(x))]
  top1=ASSIGN.index(tuple(x[0] for x in order));initial=candidates(allowed);visited=set(initial);steps=[]
  for _ in range(2):
   opts=[]
   for u in range(6):
    for a in range(3):
     if a in allowed[u]:continue
     expanded=[set(x) for x in allowed];expanded[u].add(a);ids=candidates(expanded);visited.update(ids);best=choose(ids,scores);opts.append((scores[best],u,a,best,expanded))
   win=max(opts,key=lambda x:(x[0],-x[1],-x[2]));allowed=win[4];steps.append(dict(user=win[1],ap=win[2],best=win[3]))
  control_order=sorted(range(729),key=lambda i:hashlib.sha256(f'roam-budget-v1/{row["id"]}/{i}'.encode()).digest());arms={'strongest_one':top1,'strongest_two':choose(initial,scores),'expanded':choose(candidates(allowed),scores),'budget_control':choose(control_order[:len(visited)],scores),'full':choose(range(729),scores)}
  rows.append(dict(input=row,ap_subset_scores=table,scores=scores,arms=arms,steps=steps,expanded_unique_evaluations=len(visited)))
 summary={'scenarios':len(rows),'strongest_two_losses':sum(r['scores'][r['arms']['full']]-r['scores'][r['arms']['strongest_two']]>1e-9 for r in rows),'expanded_losses':sum(r['scores'][r['arms']['full']]-r['scores'][r['arms']['expanded']]>1e-9 for r in rows),'expanded_vs_budget':[sum((r['scores'][r['arms']['expanded']]-r['scores'][r['arms']['budget_control']])*s>1e-9 for r in rows) for s in [1,-1]],'largest_top2_gap':max(r['scores'][r['arms']['full']]-r['scores'][r['arms']['strongest_two']] for r in rows)}
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--directory',default='results/first');args=p.parse_args();out=Path(args.directory);out.mkdir(parents=True,exist_ok=False);(out/'records.json').write_text(json.dumps(rows,indent=2)+'\n');(out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary))
if __name__=='__main__':main()
