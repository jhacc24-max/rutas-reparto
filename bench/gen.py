import json, random, math, sys
def mat(c, kmh=20, f=1.35):
    R=6371; r=math.radians
    out=[]
    for a in c:
        row=[]
        for b in c:
            h=math.sin(r(b[0]-a[0])/2)**2+math.cos(r(a[0]))*math.cos(r(b[0]))*math.sin(r(b[1]-a[1])/2)**2
            row.append(round(2*R*math.asin(math.sqrt(h))*f/kmh*3600))
        out.append(row)
    return out
def caso(nombre, n, nv, tw, cap, opcionales, seed):
    random.seed(seed)
    dep=(-8.112,-79.028)  # centro Trujillo aprox
    pts=[dep]+[(dep[0]+random.uniform(-.04,.04), dep[1]+random.uniform(-.04,.04)) for _ in range(n)]
    M=mat(pts)
    ped=[]
    for i in range(n):
        j={"id":f"p{i}","nodo":i+1,"atencion":120,"carga":[random.randint(1,3)]}
        if tw and random.random()<.5:
            a=random.choice([0,1800,3600]); j["ventana"]=[a,a+2700]
        if i<opcionales: j["premio"]=600; j.pop("carga")
        ped.append(j)
    veh=[{"id":f"v{k}","inicio":0,"capacidad":[cap],"turno":[0,4*3600]} for k in range(nv)]
    return {"nombre":nombre,"matriz":M,"pedidos":ped,"vehiculos":veh}
casos=[caso("menu_40_3motos_ventanas",40,3,True,30,0,1),
       caso("menu_60_4motos",60,4,False,25,0,2),
       caso("jj_15_1auto_8talleres_opc",23,1,True,200,8,3),
       caso("flores_12_1",12,1,True,50,0,4)]
json.dump(casos,open("casos.json","w"))
