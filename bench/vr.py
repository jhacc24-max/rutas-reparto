import json, vroom, time
casos=json.load(open("casos.json"))
for c in casos:
    M=c["matriz"]; P=c["pedidos"]; V=c["vehiculos"]
    pr=vroom.Input(); pr.set_durations_matrix(profile="car", matrix_input=M)
    for k,v in enumerate(V):
        pr.add_vehicle(vroom.Vehicle(id=k, start=0, end=0, capacity=v["capacidad"], time_window=vroom.TimeWindow(*v["turno"])))
    for i,j in enumerate(P):
        kw=dict(id=i, location=j["nodo"], default_service=j.get("atencion",0), delivery=(j.get("carga") or [0]))
        if "ventana" in j: kw["time_windows"]=[vroom.TimeWindow(*j["ventana"])]
        if "premio" in j: kw["priority"]=10
        pr.add_job(vroom.Job(**kw))
    t=time.time(); s=pr.solve(exploration_level=5, nb_threads=4)
    print(c["nombre"], "viaje", int(s.summary.cost), "fuera", len(s.unassigned), round(time.time()-t,2),"s")
