from pathlib import Path
import json,hashlib
rows=json.loads(Path('results/first/records.json').read_text());index=[]
for row in rows:
 name=f'cases/{row["input"]["id"]:03}.json';p=Path('website',name);p.write_text(json.dumps(row,separators=(',',':'))+'\n');r=row['input'];index.append({'id':r['id'],'family':r['family'],'cv':r['cv'],'seed':r['seed'],'file':name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'gap':row['scores'][row['arms']['full']]-row['scores'][row['arms']['strongest_two']]})
Path('website/index.json').write_text(json.dumps(index,separators=(',',':'))+'\n')
