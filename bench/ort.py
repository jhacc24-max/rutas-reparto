import json, sys
from ortools.constraint_solver import pywrapcp, routing_enums_pb2
casos=json.load(open("casos.json"))
for c in casos:
    M=c["matriz"]; P=c["pedidos"]; V=c["vehiculos"]
    nodes=[0]+[j["nodo"] for j in P]
    n=len(nodes); nv=len(V)
    mgr=pywrapcp.RoutingIndexManager(n,nv,0); R=pywrapcp.RoutingModel(mgr)
    serv=[0]+[j.get("atencion",0) for j in P]
    tr=R.RegisterTransitCallback(lambda a,b: M[nodes[mgr.IndexToNode(a)]][nodes[mgr.IndexToNode(b)]])
    tt=R.RegisterTransitCallback(lambda a,b: M[nodes[mgr.IndexToNode(a)]][nodes[mgr.IndexToNode(b)]]+serv[mgr.IndexToNode(a)])
    R.SetArcCostEvaluatorOfAllVehicles(tr)
    R.AddDimension(tt, 4*3600, 4*3600, False, "T"); T=R.GetDimensionOrDie("T")
    for v in range(nv):
        T.CumulVar(R.Start(v)).SetRange(0,0)
    dem=[0]+[(j.get("carga") or [0])[0] for j in P]
    dc=R.RegisterUnaryTransitCallback(lambda a: dem[mgr.IndexToNode(a)])
    R.AddDimensionWithVehicleCapacity(dc,0,[v["capacidad"][0] for v in V],True,"C")
    for i,j in enumerate(P):
        idx=mgr.NodeToIndex(i+1)
        if "ventana" in j: T.CumulVar(idx).SetRange(*j["ventana"])
        R.AddDisjunction([idx], int(j.get("premio",10**9)))
    prm=pywrapcp.DefaultRoutingSearchParameters()
    prm.first_solution_strategy=routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    prm.local_search_metaheuristic=routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    prm.time_limit.seconds=10
    s=R.SolveWithParameters(prm)
    viaje=0; fuera=[]
    for v in range(nv):
        i=R.Start(v)
        while not R.IsEnd(i):
            nx=s.Value(R.NextVar(i)); viaje+=M[nodes[mgr.IndexToNode(i)]][nodes[mgr.IndexToNode(nx)]]; i=nx
    for k in range(1,n):
        idx=mgr.NodeToIndex(k)
        if s.Value(R.NextVar(idx))==idx: fuera.append(k)
    ob=[k for k in fuera if "premio" not in P[k-1]]
    print(c["nombre"], "viaje",viaje,"fuera",len(fuera),"oblig",len(ob))
