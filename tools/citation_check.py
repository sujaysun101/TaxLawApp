#!/usr/bin/env python3
"""Flag tax content entries that lack verifiable primary authority."""
import json,re,sys
from datetime import date
CITATION=re.compile(r"\b(IRC|I\.R\.C\.|§|Section\s+\d|Reg\.\s*§|Rev\.\s*Rul\.)",re.I)
def check(entries):
    errors=[]
    for i,e in enumerate(entries):
        tag=e.get("id",f"entry {i}")
        text=str(e.get("text",""))+" "+str(e.get("citation",""))
        if CITATION.search(text):
            if not str(e.get("primary_source_url","")).startswith("https://"):
                errors.append(f"{tag}: citation without primary_source_url")
            if not e.get("jurisdiction"): errors.append(f"{tag}: missing jurisdiction")
            if not e.get("effective_date"): errors.append(f"{tag}: missing effective_date")
            else:
                try: date.fromisoformat(str(e["effective_date"])[:10])
                except ValueError: errors.append(f"{tag}: effective_date not ISO date")
        if e.get("confidence")=="high" and not e.get("primary_source_url"):
            errors.append(f"{tag}: high confidence without primary source")
    return errors
def main(argv):
    if len(argv)!=2: print("usage: citation_check.py ENTRIES.json",file=sys.stderr); return 2
    data=json.load(open(argv[1],encoding="utf-8"))
    entries=data if isinstance(data,list) else data.get("entries",[])
    errors=check(entries)
    for e in errors: print("ERROR",e)
    print(f"{len(entries)} entries checked, {len(errors)} errors")
    return 1 if errors else 0
if __name__=="__main__": raise SystemExit(main(sys.argv))
