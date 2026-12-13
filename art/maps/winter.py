from marks import *


def town():
    m = Board('winter',45,27,'5b729a 637ea5 6c89af 88a8c5 b9d8e5','344868 435878 506586 6983a2 91adbf',9)
    m.base('snow')
    m.border('wolf',22)
    m.spawn(9,24)
    m.roadline([(9,26),(9,19),(18,19),(18,15),(22,11),(22,0)],1.5)
    m.roadline([(3,19),(30,19)],.9)
    m.roadline([(22,11),(32,11),(32,6),(28,6)],.8)
    m.roadline([(22,6),(28,6),(32,9),(38,9),(40,6)],.7)
    m.roadline([(6,12),(19,12)],.9)
    m.finish_road()
    for x,y,kind,lit in ((8.5,18,'bakery',True),(15.5,17,'snow',False),(27.5,17,'snow',True),
                         (7,8,'snow',False),(14,8,'snow',True)):
        add_house(m,x,y,kind,int(x),lit)
    for x,y in ((3,15),(5,25),(3,27),(12,27),(15,26),(25,26),(31,25),(34,26),
                (2,6),(4,8),(11,10),(18,8),(19,6),(33,5),(33,7),(34,17),(31,17)):
        m.stamp(fir(COLD,x,True),x,y)
        m.block(x-.42,y-.65,.84,.52)
    for x,y,w in ((1,10,7),(12,10,5),(1,21,6),(12,22,6),(25,21,8),(27,8,3)):
        rail(m,x,y,w,True)
    for x,y in ((11.3,18.5),(16.4,20.4),(23.8,12.2),(20,6.6),(26,9.4),(30,19.9),(7,24),(23.8,5)):
        lantern(m,x,y)
    sled = paper(38,23)
    d = ImageDraw.Draw(sled)
    for j in (5,12):
        d.line((4,j+3,29,j+3,34,j,34,j-3),fill=WOOD[0],width=2)
        d.rectangle((2,j,27,j+2),fill='#9c3a45',outline=WOOD[1])
    d.line((6,4,6,12),fill=GOLD)
    d.line((24,4,24,12),fill=GOLD)
    m.stamp(sled,29.5,23.5)
    bench(m,13.4,21.1)
    arch(m,22.5,4.4)
    pine_edge(m,COLD,22,True)
    m.event('bakery',8,18)
    m.event('guardian',18,19)
    m.event('lamp',23,12)
    m.event('winter',22,8)
    s=house('snow',24,False)
    d=ImageDraw.Draw(s)
    d.line((11,76,31,57),fill=WOOD[1],width=5)
    d.line((65,29,56,34,63,41,46,47),fill=DARK,width=2)
    d.rectangle((79,62,85,70),fill=DARK)
    m.stamp(s,40.5,6)
    m.block(38,1,5,4.6)
    m.event('door',40,6)
    m.event('desk',15,17)
    m.event('mittens',27,17)
    m.event('frost-pane',7,8)
    for j in range(11):
        m.stamp(fir(COLD,j,True),34+j%3,14+j)
        m.block(34+j%3-.35,13.45+j,.7,.48)
    m.event('sled',29,23)
    m.event('rest',13,20)
    m.event('foe',10,12)
    m.export()


if __name__ == '__main__':
    town()
