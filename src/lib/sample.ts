const l0 = `plan "0:Parking" {
  units mm
  grid 50
  north up
  site { street north }
  wall id=w_street exterior  thickness 200 { (0,0) (15000,0) }
  wall id=w_east   exterior  thickness 200 { (15000,0) (15000,7000) }
  wall id=w_back   exterior  thickness 200 { (0,7000) (15000,7000) }
  wall id=w_west   exterior  thickness 200 { (0,0) (0,7000) }
  wall id=w_park   partition thickness 100 { (7500,0) (7500,7000) }
  wall id=w_lobby  partition thickness 100 { (7500,3000) (15000,3000) }
  wall id=w_hall_s partition thickness 100 { (7500,5000) (12000,5000) }
  wall id=w_tech   partition thickness 100 { (9500,5000) (9500,7000) }
  wall id=w_stair  partition thickness 100 { (12000,3000) (12000,7000) }
  room id=p1 at (0,0)    size 2500x5000 label "Parking 1"
  room id=p2 at (2500,0) size 2500x5000 label "Parking 2"
  room id=p3 at (5000,0) size 2500x5000 label "Parking 3"
  room id=r_aisle at (0,5000) size 7500x2000 label "Aisle"
  room id=r_lobby at (7500,0)    size 7500x3000 label "Entrance Lobby"
  room id=r_hall  at (7500,3000) size 4500x2000 label "Lift Lobby"
  room id=r_lift  at (7500,5000) size 2000x2000 label "Elevator"
  room id=r_tech  at (9500,5000) size 2500x2000 label "Storage"
  room id=r_stair at (12000,3000) size 3000x4000 label "Stairs"
  door id=g1 sliding on w_street at 1250 width 2300 slide right
  door id=g2 sliding on w_street at 3750 width 2300 slide right
  door id=g3 sliding on w_street at 6250 width 2300 slide right
  door id=d_entry on w_street at 9000 width 1000 hinge near start swing into r_lobby
  door id=d_park_lobby on w_park at 1500 width 900 hinge near start swing into r_lobby
  door id=d_hall on w_lobby at 1500 width 900 hinge near start swing into r_hall
  door id=d_lift_g on w_park at 6000 width 900 hinge near start swing into r_lift
  door id=d_lift on w_hall_s at 1000 width 900 hinge near start swing into r_lift
  door id=d_tech on w_hall_s at 3000 width 900 hinge near start swing into r_tech
  door id=d_stair on w_stair at 1000 width 900 hinge near start swing into r_stair
  window on w_street at 11000 width 2200
  window on w_street at 13700 width 2000
  window on w_back at 3750 width 2000
  furniture elevator in r_lift centered size 1400x1400 label "Lift"
  furniture stairs in r_stair centered size 1200x3400 label "Stairs"
}`
const l1 = `plan "1:Apartment" {
  units mm
  grid 50
  north up
  site { street north }
  wall id=w_street exterior  thickness 200 { (0,0) (15000,0) }
  wall id=w_east   exterior  thickness 200 { (15000,0) (15000,7000) }
  wall id=w_back   exterior  thickness 200 { (0,7000) (15000,7000) }
  wall id=w_west   exterior  thickness 200 { (0,0) (0,7000) }
  wall id=w_hall   partition thickness 100 { (7500,0) (7500,7000) }
  wall id=w_bed    partition thickness 100 { (7500,3000) (12500,3000) }
  wall id=w_bath   partition thickness 100 { (12500,0) (12500,3000) }
  wall id=w_hall_s partition thickness 100 { (7500,5000) (12000,5000) }
  wall id=w_tech   partition thickness 100 { (9500,5000) (9500,7000) }
  wall id=w_stair  partition thickness 100 { (12000,3000) (12000,7000) }
  wall id=w_lobby  partition thickness 100 { (12500,3000) (15000,3000) }
  room id=r_live at (0,0) size 7500x7000 label "Living / Kitchen" uses living kitchen
  room id=r_bed  at (7500,0) size 5000x3000 label "Bedroom" uses bedroom
  room id=r_bath at (12500,0) size 2500x3000 label "Bath" uses bath
  room id=r_hall at (7500,3000) size 4500x2000 label "Lift Lobby"
  room id=r_lift at (7500,5000) size 2000x2000 label "Elevator"
  room id=r_tech at (9500,5000) size 2500x2000 label "Storage"
  room id=r_stair at (12000,3000) size 3000x4000 label "Stairs"
  door id=d_apt  on w_hall at 4000 width 900 hinge near start swing into r_live
  door id=d_bed  on w_bed at 3000 width 800 hinge near start swing into r_bed
  door id=d_bath on w_bath at 2000 width 800 hinge near start swing into r_bath
  door id=d_lift on w_hall_s at 1000 width 900 hinge near start swing into r_lift
  door id=d_tech on w_hall_s at 3000 width 900 hinge near start swing into r_tech
  door id=d_stair on w_stair at 1000 width 900 hinge near start swing into r_stair
  # whole street side is glass
  window on w_street at 1250  width 2300
  window on w_street at 3750  width 2300
  window on w_street at 6250  width 2300
  window on w_street at 8750  width 2300
  window on w_street at 11250 width 2300
  window on w_street at 13750 width 2300
  window on w_back at 3750 width 2000
  window on w_back at 13500 width 1000
  furniture counter      against wall w_west offset 400  in r_live
  furniture stove        against wall w_west offset 1200 in r_live
  furniture kitchen_sink against wall w_west offset 2000 in r_live
  furniture fridge       against wall w_west offset 3600 in r_live
  furniture rug   in r_live anchor bottom-left inset 600 size 2800x3400
  furniture table in r_live centered size 1300x900 label "Table"
  furniture sofa  in r_live anchor bottom-left flush inset 250 size 900x2000 label "Sofa"
  furniture bed   in r_bed anchor bottom-right flush inset 200 size 1500x2000 label "Bed"
  furniture robe  in r_bed anchor top-left flush inset 200 size 1800x600 label "Wardrobe"
  furniture shower in r_bath anchor top-right flush size 900x900
  furniture wc     against r_bath.bottom offset 750 size 400x700
  furniture basin  in r_bath anchor bottom-right flush size 600x450
  furniture elevator in r_lift centered size 1400x1400 label "Lift"
  furniture stairs in r_stair centered size 1200x3400 label "Stairs"
}`
export default [l0, l1, l1.replace('1:Apartment', '2:Apartment')].join('\n\n')