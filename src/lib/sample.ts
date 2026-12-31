// 7 m street front x 15 m deep, street at y = 15000.
// East service line from the street: stairs -> elevator -> WC/bath.
// The lift opens straight into each floor (one home per floor).
const shell = `  units mm
  grid 50
  north up
  site { street north }
  wall id=w_back  exterior thickness 200 { (0,0) (7000,0) }
  wall id=w_front exterior thickness 200 { (0,15000) (7000,15000) }
  wall id=w_west  exterior thickness 200 { (0,0) (0,15000) }
  wall id=w_east  exterior thickness 200 { (7000,0) (7000,15000) }
  wall id=w_rooms partition thickness 100 { (0,6100) (7000,6100) }
  wall id=w_split partition thickness 100 { (3500,0) (3500,6100) }
  wall id=w_core  partition thickness 100 { (4800,6100) (4800,15000) }
  wall id=w_bath  partition thickness 100 { (4800,8600) (7000,8600) }
  wall id=w_lift  partition thickness 100 { (4800,10600) (7000,10600) }
  room id=r_bath  at (4800,6100)  size 2200x2500 label "WC / Bath" uses bath
  room id=r_lift  at (4800,8600)  size 2200x2000 label "Elevator"
  room id=r_stair at (4800,10600) size 2200x4400 label "Stairs"
  door id=d_lift  on w_core at 3500 width 900
  door id=d_stair on w_core at 8300 width 900
  furniture stairs in r_stair centered size 1200x3400 label "Stairs"
  furniture elevator in r_lift centered size 1400x1400 label "Lift"
  furniture shower in r_bath anchor bottom-right size 900x900
  furniture basin  in r_bath anchor bottom-left size 600x450
  furniture wc     against r_bath.right offset 200 size 700x400`

// Ground: two cars in front, lobby in the middle, keeper's tiny home at the back with its own bath.
const ground = `plan "0:Parking" {
${shell}
  room id=p1      at (0,10000)    size 2400x5000 label "Parking 1"
  room id=p2      at (2400,10000) size 2400x5000 label "Parking 2"
  room id=r_lobby at (0,6100)     size 4800x3900 label "Lobby"
  room id=k_live  at (0,0)        size 3500x6100 label "Keeper Living" uses living kitchen
  room id=k_bed   at (3500,0)     size 3500x6100 label "Keeper Bedroom" uses bedroom
  door id=g1 sliding on w_front at 1200 width 2200
  door id=g2 sliding on w_front at 3600 width 2200
  door id=d_entry    on w_front at 5900 width 1000
  door id=d_keeper   on w_rooms at 1750 width 900
  door id=d_kbath    on w_rooms at 5500 width 800
  door id=d_kbed     on w_split at 5000 width 800
  window on w_back at 1750 width 1600
  window on w_back at 5250 width 1600
  furniture counter      against wall w_west offset 400 in k_live
  furniture stove        against wall w_west offset 1000 in k_live
  furniture kitchen_sink against wall w_west offset 1600 in k_live
  furniture fridge       against wall w_west offset 2600 in k_live
  furniture sofa  in k_live anchor top-right inset 100 size 900x2000 label "Sofa"
  furniture table in k_live centered size 1100x800
  furniture bed   in k_bed anchor top-right inset 100 size 1500x2000 label "Bed"
  furniture robe  in k_bed anchor top-left inset 100 size 600x1800
}`

// Upper floors: big sunny hall on the street, two bedrooms at the back.
const home = `plan "1:Apartment" {
${shell}
  room id=f_hall at (0,6100)  size 4800x8900 label "Living / Kitchen" uses living kitchen
  room id=b_bed1 at (0,0)     size 3500x6100 label "Bedroom 1" uses bedroom
  room id=b_bed2 at (3500,0)  size 3500x6100 label "Bedroom 2" uses bedroom
  door id=d_bath on w_core  at 1250 width 800
  door id=d_bed1 on w_rooms at 1750 width 900
  door id=d_bed2 on w_rooms at 4150 width 900
  window on w_front at 1200 width 2200 sill 300 height 2400
  window on w_front at 3600 width 2200 sill 300 height 2400
  window on w_front at 5900 width 1000
  window on w_back at 1750 width 2000
  window on w_back at 5250 width 2000
  window on w_east at 7350 width 600 sill 1400 height 600
  furniture counter      against wall w_west offset 6400 in f_hall
  furniture stove        against wall w_west offset 7000 in f_hall
  furniture kitchen_sink against wall w_west offset 7600 in f_hall
  furniture fridge       against wall w_west offset 8600 in f_hall
  furniture table in f_hall centered size 1600x900 label "Table"
  furniture rug   in f_hall anchor bottom-left inset 400 size 2800x2600
  furniture sofa  in f_hall anchor bottom-left inset 500 size 900x2200 label "Sofa"
  furniture bed   in b_bed1 anchor top-left inset 100 size 1500x2000 label "Bed"
  furniture robe  in b_bed1 anchor bottom-left inset 100 size 600x1800
  furniture bed   in b_bed2 anchor top-right inset 100 size 1500x2000 label "Bed"
  furniture robe  in b_bed2 anchor bottom-right inset 100 size 600x1800
}`

export default [ground, home, home.replace('1:Apartment', '2:Apartment')].join('\n\n')
