"""Ingestão agregada, sem genótipos individuais. Python 3, stdlib."""
import argparse,csv,datetime,hashlib,json,math,re,shutil,sqlite3,time,urllib.request,urllib.error
from pathlib import Path
BASE=Path(__file__).resolve().parent
PREFIX="1000GENOMES:phase_3:"
HOST="https://rest.ensembl.org"
POPS={
"ACB":("African Caribbean in Barbados","África / diáspora",-59.5,13.1),
"ASW":("African ancestry in Southwest USA","África / diáspora",-108,34),
"ESN":("Esan in Nigeria","África / diáspora",6.3,6.5),
"GWD":("Gambian in Western Divisions","África / diáspora",-15.5,13.4),
"LWK":("Luhya in Webuye, Kenya","África / diáspora",34.8,.6),
"MSL":("Mende in Sierra Leone","África / diáspora",-12,8.5),
"YRI":("Yoruba in Ibadan, Nigeria","África / diáspora",3.9,7.4),
"CLM":("Colombian in Medellín","América",-75.6,6.2),
"MXL":("Mexican ancestry in Los Angeles","América",-118.2,34),
"PEL":("Peruvian in Lima","América",-77,-12),
"PUR":("Puerto Rican in Puerto Rico","América",-66.5,18.2),
"CDX":("Chinese Dai in Xishuangbanna","Leste Asiático",100.8,22),
"CHB":("Han Chinese in Beijing","Leste Asiático",116.4,39.9),
"CHS":("Southern Han Chinese","Leste Asiático",113,23),
"JPT":("Japanese in Tokyo","Leste Asiático",139.7,35.7),
"KHV":("Kinh in Ho Chi Minh City","Leste Asiático",106.7,10.8),
"CEU":("Utah residents with Northern and Western European ancestry","Europa",-112,40),
"FIN":("Finnish in Finland","Europa",25,64),
"GBR":("British in England and Scotland","Europa",-2,55),
"IBS":("Iberian populations in Spain","Europa",-4,40),
"TSI":("Toscani in Italy","Europa",11,43),
"BEB":("Bengali in Bangladesh","Sul da Ásia",90,24),
"GIH":("Gujarati Indian in Houston","Sul da Ásia",-95.4,29.8),
"ITU":("Indian Telugu in the UK","Sul da Ásia",-.1,51.5),
"PJL":("Punjabi in Lahore","Sul da Ásia",74.3,31.5),
"STU":("Sri Lankan Tamil in the UK","Sul da Ásia",-.1,51.5)}
# Phase 3 panel sizes, 2504 individuals (autosomal diploid loci only).
# https://www.ensembl.org/info/genome/variation/species/populations.html
PANEL_N={"ACB":96,"ASW":61,"ESN":99,"GWD":113,"LWK":99,"MSL":85,"YRI":108,
"CLM":94,"MXL":64,"PEL":85,"PUR":104,"CDX":93,"CHB":103,"CHS":105,"JPT":104,"KHV":99,
"CEU":99,"FIN":99,"GBR":91,"IBS":107,"TSI":107,"BEB":86,"GIH":103,"ITU":102,"PJL":96,"STU":102}
assert sum(PANEL_N.values())==2504 and set(PANEL_N)==set(POPS)
def dump(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
def fetch(path):
    url=HOST+path
    for attempt in range(4):
        try:
            req=urllib.request.Request(url,headers={"Accept":"application/json","Content-Type":"application/json","User-Agent":"Observatorio-Evolutivo/2.0"})
            with urllib.request.urlopen(req,timeout=25) as resp:
                raw=resp.read(8_000_001)
                if len(raw)>8_000_000: raise ValueError("response too large")
                return json.loads(raw)
        except (OSError,ValueError) as e:
            if attempt==3: raise
            time.sleep(2**attempt)
def normalize(payload,target):
    """Exact population namespace; preserve explicit zeros; never guess missing counts."""
    grouped={p:{} for p in POPS}
    for x in payload["populations"]:
        name=x["population"]
        if not name.startswith(PREFIX): continue
        p=name[len(PREFIX):]
        if p not in grouped: continue
        a=x["allele"].upper()
        f=float(x["frequency"])
        if not math.isfinite(f) or not 0<=f<=1: raise ValueError("invalid frequency")
        n=x.get("allele_count",x.get("count"))
        if "allele_count" in x and "count" in x and x["allele_count"]!=x["count"]: raise ValueError("conflicting count fields")
        if n is not None and (type(n) is not int or n<0): raise ValueError("invalid count")
        pair=(f,n)
        if a in grouped[p] and grouped[p][a]!=pair: raise ValueError("conflicting duplicate")
        grouped[p][a]=pair
    if not any(target in a for a in grouped.values()): raise ValueError("target absent from all Phase 3 populations; check allele orientation")
    result={}
    for p,alleles in grouped.items():
        if not alleles or abs(sum(f for f,n in alleles.values())-1)>.002: raise ValueError("incomplete allele set: "+p)
        den=sum(n for f,n in alleles.values()) if all(n is not None for f,n in alleles.values()) else None
        if den is not None:
            if den<=0 or den>2*PANEL_N[p]: raise ValueError("invalid denominator: "+p)
            if any(abs(f-n/den)>.002 for f,n in alleles.values()): raise ValueError("count/frequency mismatch: "+p)
        derived=target not in alleles
        if derived:
            if den!=2*PANEL_N[p] or abs(sum(f for f,n in alleles.values())-1)>1e-6:
                raise ValueError("target absent without complete diploid allele counts: "+p)
            f,n=0.0,0
        else:
            f,n=alleles[target]
        result[p]=(f,den,n)
    return result
def parse_base(html):
    return json.loads(html.split("const snapshot=",1)[1].split(";const world=",1)[0])
def database(path,records,sources):
    con=sqlite3.connect(path)
    con.executescript("""PRAGMA foreign_keys=ON;
    CREATE TABLE region(name TEXT PRIMARY KEY);
    CREATE TABLE population(code TEXT PRIMARY KEY,name TEXT NOT NULL,region TEXT REFERENCES region(name),longitude REAL,latitude REAL,precision TEXT);
    CREATE TABLE marker(gene TEXT,variant TEXT,allele TEXT,molecular_type TEXT,PRIMARY KEY(gene,variant,allele));
    CREATE TABLE source(url TEXT PRIMARY KEY,metadata TEXT NOT NULL);
    CREATE TABLE observation(id INTEGER PRIMARY KEY,code TEXT REFERENCES population(code),gene TEXT,variant TEXT,allele TEXT,measure TEXT,frequency REAL CHECK(frequency BETWEEN 0 AND 1),n_individuals INTEGER,n_alleles INTEGER,allele_count INTEGER,source_url TEXT REFERENCES source(url),sample_period TEXT,metadata TEXT,FOREIGN KEY(gene,variant,allele) REFERENCES marker(gene,variant,allele),UNIQUE(code,gene,variant,allele,measure,sample_period,source_url));
    CREATE TABLE chronology(id INTEGER PRIMARY KEY REFERENCES observation(id),bp_old INTEGER,bp_young INTEGER,time_order INTEGER);
    CREATE INDEX obs_marker ON observation(variant,allele,code);""")
    for s in sources: con.execute("INSERT INTO source VALUES(?,?)",(s["URL"],json.dumps(s,ensure_ascii=False)))
    for r in records:
        con.execute("INSERT OR IGNORE INTO region VALUES(?)",(r["region"],))
        con.execute("INSERT OR IGNORE INTO population VALUES(?,?,?,?,?,?)",tuple(r[k] for k in ["population_code","population","region","longitude","latitude","geo_precision"]))
        con.execute("INSERT OR IGNORE INTO marker VALUES(?,?,?,?)",tuple(r[k] for k in ["gene","variant","allele","molecular_type"]))
        con.execute("INSERT INTO observation VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",tuple(r[k] for k in ["id","population_code","gene","variant","allele","measure","frequency","n_individuals","n_alleles"])+(r.get("allele_count"),r["source_url"],r["sample_period"],json.dumps(r,ensure_ascii=False)))
        if r["time_order"] is not None: con.execute("INSERT INTO chronology VALUES(?,?,?,?)",tuple(r[k] for k in ["id","bp_old","bp_young","time_order"]))
    con.commit()
    assert con.execute("PRAGMA integrity_check").fetchone()[0]=="ok"
    assert not con.execute("PRAGMA foreign_key_check").fetchall()
    assert con.execute("SELECT COUNT(*) FROM observation").fetchone()[0]==len(records)
    con.close()
def build(cached=False):
    original=(BASE/"curated.html").read_text(encoding="utf-8")
    snap=parse_base(original)
    assert len(snap["records"])==83
    seed={r["variant"]:r for r in snap["records"][:72]}
    assert len(seed)==9 and all(re.fullmatch(r"rs\d+",k) for k in seed)
    last=BASE/"snapshots"/"last-good.json"
    if cached:
        batch=json.loads(last.read_text()) if last.exists() else None
    else:
        payloads={}
        for rs in sorted(seed):
            payloads[rs]=fetch("/variation/human/"+rs+"?pops=1;content-type=application/json")
            time.sleep(.25)
        batch={"dataset":"1000 Genomes Phase 3 via Ensembl","retrieved_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"ensembl_release":fetch("/info/data?content-type=application/json"),"payloads":payloads}
    records=list(snap["records"])
    for r in records: r["allele_count"]=None
    sources=list(snap["sources"])
    if batch:
        assert set(batch["payloads"])==set(seed)
        for i,rs in enumerate(sorted(seed)):
            ref=seed[rs]
            target=ref["allele"]
            payload=batch["payloads"][rs]
            if payload.get("name")!=rs: raise ValueError("rsID mismatch")
            mappings=payload.get("mappings",[])
            if not any(m.get("assembly_name")=="GRCh38" and str(m.get("seq_region_name","")) in {str(c) for c in range(1,23)} and m.get("strand")==1 and target in m.get("allele_string","").split("/") for m in mappings):
                raise ValueError("target not confirmed in forward autosomal mapping: "+rs)
            freq=normalize(payload,target)
            reported={x["population"][len(PREFIX):] for x in payload["populations"] if x["population"].startswith(PREFIX) and x["allele"].upper()==target}
            url=HOST+"/variation/human/"+rs+"?pops=1;content-type=application/json"
            sources.append({"URL":url,"Referência":"Ensembl REST / 1000 Genomas fase 3: "+rs,"Ano":batch["retrieved_at"][:4],"Uso / localizador":"Frequências agregadas; coleta "+batch["retrieved_at"],"Status":"Validada automaticamente"})
            for j,p in enumerate(sorted(POPS)):
                f,den,count=freq[p]
                name,region,lon,lat=POPS[p]
                records.append(dict(ref,id=1000+i*100+j,population_code="1KG-"+p,population=name,region=region,longitude=lon,latitude=lat,geo_precision="Âncora ilustrativa da população amostral, não local individual",frequency=f,measure="Frequência alélica Ensembl 1KG fase 3",n_individuals=None,n_alleles=den,allele_count=count,ci_low=None,ci_high=None,selection_s=None,source_url=url,locator=PREFIX+p,phenotype="Consultar estudo curado do marcador; não inferido pela API",selection="Não avaliada nesta ingestão",evolution_period="Não avaliado nesta ingestão",note=("Zero derivado de contagens completas (2N); alelo omitido pela API." if p not in reported else "Alelo reportado pela Ensembl. N por locus somente se contagens completas."),verification="Validada automaticamente (estrutura e consistência)",n_basis="Contagem alélica reportada; N de indivíduos não inferido",sample_period="Contemporâneo",bp_old=None,bp_young=None,time_order=None))
        assert len(records)==83+9*26
    review=json.loads((BASE/"scientific-review.json").read_text(encoding="utf-8"))
    reviews={r["id"]:r for r in review["records"]}
    assert set(reviews)==set(range(77,84))
    groups={"AFR":"ACB ASW ESN GWD LWK MSL YRI","AMR":"CLM MXL PEL PUR","EAS":"CDX CHB CHS JPT KHV","EUR":"CEU FIN GBR IBS TSI","SAS":"BEB GIH ITU PJL STU"}
    membership={p:g for g,ps in groups.items() for p in ps.split()}
    for r in records:
        code=r["population_code"]
        rev=reviews.get(r["id"])
        if rev:
            assert all(r[k]==rev[k] for k in ("frequency","n_individuals","selection_s"))
            if rev["age_years"] is not None: assert format(rev["age_years"],",").replace(",",".") in r["evolution_period"]
            assert r["n_alleles"] is None and r["allele_count"] is None
        r["review_status"]="Conferido na publicação" if r["id"]<1000 else "Reconciliado com dados brutos Ensembl"
        r["review_source"]=rev["source"] if rev else r["source_url"]
        r["selection_s_ci_low"]=rev["s_ci_low"] if rev else None
        r["selection_s_ci_high"]=rev["s_ci_high"] if rev else None
        r["sample_scope"]="1KG superpopulação (sobreposta)" if code in groups else ("1KG população constituinte" if code.startswith("1KG-") else "Estudo curado externo")
        r["panel_group"]=code if code in groups else membership.get(code.removeprefix("1KG-"))
    assert len({r["id"] for r in records})==len(records)
    snap.update(version="3.0.0",scientific_review=review,records=records,sources=sources,ingestion={"status":"validated" if batch else "not yet collected","retrieved_at":batch["retrieved_at"] if batch else None,"ensembl_release":batch["ensembl_release"] if batch else None,"raw_sha256":hashlib.sha256((json.dumps(batch,ensure_ascii=False,indent=2,sort_keys=True)+"\n").encode("utf-8")).hexdigest() if batch else None})
    site=BASE/"site"
    if site.exists(): shutil.rmtree(site)
    site.mkdir()
    database(site/"observatorio.sqlite",records,sources)
    dump(site/"snapshot.json",snap)
    dump(site/"scientific-review.json",review)
    with (site/"observacoes.csv").open("w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(records[0]));w.writeheader();w.writerows(records)
    if batch: dump(site/"raw-1000genomas.json",batch)
    new_json=json.dumps(snap,ensure_ascii=False).replace("</","<\\/")
    html=original.replace("const snapshot="+original.split("const snapshot=",1)[1].split(";const world=",1)[0]+";const world=","const snapshot="+new_json+";const world=",1)
    html=html.replace("V1.0","V3.0.0").replace("v1.0","v3.0.0")
    html=html.replace("new Set(current.map(marker)).size,'Marcadores'","new Set(current.map(r=>[r.gene,r.variant,r.allele].join('|'))).size,'Marcadores'")
    html=html.replace("current.map(r=>[marker(r),markerLabel(r)])","current.map(r=>[marker(r),markerLabel(r)+' — '+r.measure])")
    html=html.replace("markerLabel(current.find(r=>marker(r)===m))","markerLabel(current.find(r=>marker(r)===m))+' — '+current.find(r=>marker(r)===m).measure")
    html=html.replace("N: ${a.n_individuals??'—'}","N indivíduos: ${a.n_individuals??'—'} · AN: ${a.n_alleles??'—'} · AC: ${a.allele_count??'—'}")
    html=html.replace("N: ${b.n_individuals??'—'}","N indivíduos: ${b.n_individuals??'—'} · AN: ${b.n_alleles??'—'} · AC: ${b.allele_count??'—'}")
    html=html.replace("<th>N</th><th>Período</th>","<th>N indivíduos / AN / AC</th><th>Período</th>")
    html=html.replace("<td>${r.n_individuals??'—'}</td><td>${esc(r.sample_period)}</td>","<td>${r.n_individuals??'—'} / ${r.n_alleles??'—'} / ${r.allele_count??'—'}</td><td>${esc(r.sample_period)}</td>")
    html=html.replace("input_sha256:snapshot.input_sha256,a,b","input_sha256:snapshot.input_sha256,ingestion:snapshot.ingestion,a,b")
    html=html.replace("SHA-256 da matriz de origem: '+snapshot.input_sha256","SHA-256 da matriz de origem: '+snapshot.input_sha256+' · SHA-256 das respostas 1KG: '+(snapshot.ingestion.raw_sha256||'—')")
    html=html.replace("current.filter(r=>r.id<=76).length","current.filter(r=>r.id<=76||r.id>=1000).length").replace("Frequências conferidas","Registros verificados (curadoria / automação)")
    html=html.replace("current.filter(r=>r.id<=76||r.id>=1000).length","current.filter(r=>r.review_status).length")
    html=html.replace("['verification','Verificação']","['review_status','Verificação atual'],['sample_scope','Escopo amostral'],['panel_group','Superpopulação 1KG']")
    html=html.replace("uniq(all,k).map(v=>","uniq(all,k).filter(v=>v!=null).map(v=>")
    html=html.replace("['source_url','Fonte científica']","['source_url','Fonte científica']")
    html=html.replace("Sete registros foram preservados da matriz, com revisão independente pendente.","Os sete registros restantes foram conferidos em Kenny et al. (2012) e Tishkoff et al. (2007). As 83 frequências curadas estão conferidas; os 234 registros automáticos foram reconciliados. O campo verification preserva o histórico original; review_status é o estado atual.")
    html=html.replace("N individuais não são somados entre loci.","Observações não são indivíduos. As cinco superpopulações 1KG sobrepõem-se às 26 populações constituintes. Não somar AC, AN ou N entre esses níveis nem entre loci.")
    html=html.replace("Comparação reproduzível</h2>","Comparação reproduzível</h2><p class='notice'>Comparações descritivas somente entre mesmo marcador, alelo, medida e fonte. Populações amostrais não são raças nem estimativas nacionais. Não agregar superpopulações com constituintes.</p>")
    html=html.replace("marker(r)===marker(a)&&r.id!==a.id","marker(r)===marker(a)&&r.source_url===a.source_url&&r.sample_scope===a.sample_scope&&r.id!==a.id")
    html=html.replace("Observação B (mesmo marcador e medida)","Observação B (mesmo marcador, medida, fonte e escopo)")
    html=html.replace("Sem testes inferenciais quando denominadores e desenho amostral não são confirmados.","Sem testes inferenciais; sobreposição ou independência amostral não presumida.")
    html=html.replace("<main>","<main id='conteudo' tabindex='-1'>").replace("</style><header>","</style><a class='skip' href='#conteudo'>Ir ao conteúdo</a><header>")
    html=html.replace("<nav>","<nav aria-label='Navegação principal'>")
    html=html.replace('class="scroll" id="heat"','class="scroll" id="heat" tabindex="0" role="region" aria-label="Matriz de frequências"').replace('class="scroll" id="records"','class="scroll" id="records" tabindex="0" role="region" aria-label="Tabela de observações"')
    html=html.replace('<section class="metrics" id="metrics" aria-live="polite">','<section class="metrics" id="metrics" aria-label="Indicadores" aria-live="polite">')
    html=html.replace("</style>",".skip{position:absolute;left:12px;top:-100px;background:white;color:#17373c;padding:12px;z-index:99}.skip:focus{top:12px}header a{color:#d2ffff;text-decoration:underline}.grid>*{min-width:0}.scroll{max-width:100%}.filters>*{min-width:0}select{max-width:100%}summary:focus-visible,[tabindex]:focus-visible{outline:3px solid #126d72;outline-offset:3px}@media(max-width:750px){.grid{grid-template-columns:minmax(0,1fr)}.filters{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:380px){.filters{grid-template-columns:minmax(0,1fr)}} </style>",1)
    html=html.replace("a[0].frequency>.65?'white':'#17373c'","a[0].frequency>.8?'white':'#000000'")
    html=html.replace("r.frequency>.65?'white':'#193e43'","r.frequency>.8?'white':'#000000'")
    # Choose black or white from WCAG relative luminance of the exact heatmap background.
    html=html.replace("const filterDefs=",'''const heatInk=f=>{const rgb=[227-209*f,241-132*f,239-125*f].map(v=>Math.round(v)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#000000':'#ffffff';};const filterDefs=''')
    html=html.replace("a[0].frequency>.8?'white':'#000000'","heatInk(a[0].frequency)")
    html=html.replace("r.frequency>.8?'white':'#000000'","g.length>1?'#193e43':heatInk(r.frequency)")
    layout=json.loads((BASE/"research-layout.json").read_text(encoding="utf-8"))
    html=html.replace("</style>",layout["css"]+"</style>",1)
    html=html.replace('<a href="#explorar">Explorar</a>','<a href="#pesquisa">Pesquisa rápida</a><a href="#explorar">Explorar</a>')
    html=html.replace('<a href="#fontes">Fontes e método</a>','<a href="#relatorio">Relatório</a><a href="#fontes">Fontes e método</a>')
    html=html.replace('<section class="card" id="explorar">',layout["section"]+'<section class="card" id="explorar">')
    html=html.replace('<section class="card" id="fontes">',layout["reportSection"]+'<section class="card" id="fontes">')
    html=html.replace('<button id="json">Exportar seleção JSON</button>','<button id="json">Exportar seleção JSON</button><button data-report-mode="selection">Relatório da seleção</button>')
    html=html.replace('<div id="maplist"></div>','<div id="maplist"></div><div class="actions"><button data-report-mode="map">Relatório do mapa</button></div>')
    html=html.replace('<div id="timeline"></div>','<div id="timeline"></div><div class="actions"><button data-report-mode="time">Relatório temporal</button></div>')
    html=html.replace('<button id="cmpdownload">Exportar cálculo JSON</button>','<button id="cmpdownload">Exportar cálculo JSON</button><button data-report-mode="comparison">Relatório da comparação</button>')
    html=html.replace('</script></html>',(BASE/"research.js").read_text(encoding="utf-8")+'\n</script></html>',1)
    for anchor,name in [('id="scope" aria-live="polite"></p>','selection'),('id="maplist"></div>','map'),('id="timeline"></div>','time'),('id="comparison" aria-live="polite"></div>','comparison')]:
        assert anchor in html
        html=html.replace(anchor,anchor+'<details class="plain-guide"><summary>O que esses resultados significam?</summary><div class="plain-explanation" id="plain-'+name+'"></div></details>',1)
    html=html.replace('<a href="#pesquisa">Pesquisa rápida</a>','<a href="#aprender">Aprender</a><a href="#pesquisa">Pesquisa rápida</a>')
    html=html.replace('<section class="card" id="explorar">',layout["education"]+'<section class="card" id="explorar">',1)
    html=html.replace('</script></html>',(BASE/"education.js").read_text(encoding="utf-8")+'\n</script></html>',1)
    assert 'id="reportmode"' in html and 'function makeReport' in html and 'function plainNarrative' in html and 'function eduQuestions' in html
    course=json.loads((BASE/"academy-course.json").read_text(encoding="utf-8"))
    assert len(course)==16 and sum(len(u["questions"]) for u in course)==48
    html=html.replace('<a href="#aprender">Aprender</a>','<a href="#academia">Academia</a><a href="#aprender">Aprender</a>')
    html=html.replace('<section class="card" id="explorar">',layout["academy"]+'<section class="card" id="explorar">',1)
    html=html.replace('<script>const snapshot=','<script id="academy-data" type="application/json">'+json.dumps(course,ensure_ascii=False).replace("<","\\u003c")+'</script><script>const snapshot=',1)
    if 'id="academy-data"' not in html:
        html=html.replace('<script>\nconst snapshot=','<script id="academy-data" type="application/json">'+json.dumps(course,ensure_ascii=False).replace("<","\\u003c")+'</script><script>\nconst snapshot=',1)
    assert 'id="academy-data"' in html
    html=html.replace('</script></html>',(BASE/"academy.js").read_text(encoding="utf-8")+'\n</script></html>',1)
    status=("Ingestão automática validada: "+batch["retrieved_at"] if batch else "Ingestão automática ainda sem snapshot validado.")
    links='<p><a href="snapshot.json">JSON</a> · <a href="observacoes.csv">CSV</a> · <a href="observatorio.sqlite">SQLite</a> · <a href="manifest.json">Manifesto de auditoria</a> · <a href="scientific-review.json">Revisão bibliográfica</a>'+(' · <a href="raw-1000genomas.json">Respostas originais</a>' if batch else '')+'</p>'
    html=html.replace("</header>",'<p>'+status+' · 83 registros curados preservados. '+str(len(records)-83)+' novos registros.</p>'+links+'</header>',1)
    (site/"index.html").write_text(html,encoding="utf-8")
    assert len(parse_base(html)["records"])==len(records)
    if batch and not cached:
        last.parent.mkdir(exist_ok=True)
        dump(last,batch)
    print("VALIDATED",len(records),"records; curated 83; automated",len(records)-83)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--cached",action="store_true")
    build(parser.parse_args().cached)
