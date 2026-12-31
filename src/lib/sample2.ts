// 7 m street frontage x 15 m deep. The street is at y = 15000 (north), so it faces the default 3D view.
// The core (stairs, lobby, lift) sits mid-building and stacks on every floor.
const shell = `  units mm
  grid 50
  north up
  site { street north }
  wall id=w_back  exterior thickness 200 { (0,0) (7000,0) }
  wall id=w_front exterior thickness 200 { (0,15000) (7000,15000) }
  wall id=w_west  exterior thickness 200 { (0,0) (0,15000) }
  wall id=w_east  exterior thickness 200 { (7000,0) (7000,15000) }
  wall id=w_core   partition thickness 100 { (0,5500) (7000,5500) }
  wall id=w_stair  partition thickness 100 { (2500,5500) (2500,10000) }
  wall id=w_lift   partition thickness 100 { (5000,5500) (5000,7500) }
  wall id=w_lift_n partition thickness 100 { (5000,7500) (7000,7500) }
  room id=r_stair at (0,5500)    size 2500x4500 label "Stairs"
  room id=r_hall  at (2500,5500) size 2500x4500 label "Lift Lobby"
  room id=r_lift  at (5000,5500) size 2000x2000 label "Elevator"
  door id=d_stair on w_stair at 600 width 900
  door id=d_lift  on w_lift at 1000 width 900
  furniture stairs in r_stair centered size 1200x3400 label "Stairs"
  furniture elevator in r_lift centered size 1400x1400 label "Lift"`

// Ground: two cars side by side, a separate 2 m pedestrian entrance, storage and bikes at the back.
const ground = `plan "0:Parking" {
${shell}
  wall id=w_park  partition thickness 100 { (0,10000) (5000,10000) }
  wall id=w_entry partition thickness 100 { (5000,7500) (5000,15000) }
  wall id=w_store partition thickness 100 { (3500,0) (3500,5500) }
  room id=p1      at (0,10000)    size 2500x5000 label "Parking 1"
  room id=p2      at (2500,10000) size 2500x5000 label "Parking 2"
  room id=r_entry at (5000,7500)  size 2000x7500 label "Entrance Hall"
  room id=r_store at (0,0)        size 3500x5500 label "Storage"
  room id=r_bike  at (3500,0)     size 3500x5500 label "Bike Room"
  door id=g1 sliding on w_front at 1250 width 2300
  door id=g2 sliding on w_front at 3750 width 2300
  door id=d_entry on w_front at 6000 width 1100
  door id=d_lobby on w_entry at 1200 width 1000
  door id=d_park  on w_park at 3750 width 900
  door id=d_store on w_core at 3000 width 800
  door id=d_bike  on w_core at 4250 width 900
  window on w_back at 1750 width 1200
  window on w_back at 5250 width 1200
}`

// Upper floors: a street apartment and a garden apartment, each with its own door from the lobby.
const apartments = `plan "1:Apartments" {
${shell}
  wall id=w_unit_f partition thickness 100 { (0,10000) (5000,10000) }
  wall id=w_bed_f  partition thickness 100 { (4000,10000) (4000,15000) }
  wall id=w_bath_w partition thickness 100 { (5000,7500) (5000,10000) }
  wall id=w_bath_s partition thickness 100 { (5000,10000) (7000,10000) }
  wall id=w_split  partition thickness 100 { (3800,0) (3800,5500) }
  wall id=w_bath_b partition thickness 100 { (3800,3500) (7000,3500) }

  room id=f_live at (0,10000)    size 4000x5000 label "Living / Kitchen" uses living kitchen
  room id=f_bed  at (4000,10000) size 3000x5000 label "Bedroom" uses bedroom
  room id=f_bath at (5000,7500)  size 2000x2500 label "Bath" uses bath
  room id=b_live at (0,0)        size 3800x5500 label "Living / Kitchen" uses living kitchen
  room id=b_bed  at (3800,0)     size 3200x3500 label "Bedroom" uses bedroom
  room id=b_bath at (3800,3500)  size 3200x2000 label "Bath" uses bath

  door id=d_front on w_unit_f at 3200 width 900
  door id=d_fbed  on w_bed_f at 1000 width 900
  door id=d_fbath on w_bath_s at 1000 width 800
  door id=d_back  on w_core at 3000 width 900
  door id=d_bbed  on w_split at 1800 width 800
  door id=d_bbath on w_split at 4500 width 800

  window on w_front at 1100 width 1900 sill 300 height 2200
  window on w_front at 3000 width 1700 sill 300 height 2200
  window on w_front at 5500 width 2400 sill 300 height 2200
  window on w_back at 1900 width 2000
  window on w_back at 5400 width 1600
  window on w_east at 4500 width 600 sill 1400 height 600
  window on w_east at 8750 width 800 sill 1400 height 600

  furniture counter      against wall w_west offset 10200 in f_live
  furniture stove        against wall w_west offset 10800 in f_live
  furniture kitchen_sink against wall w_west offset 11400 in f_live
  furniture fridge       against wall w_west offset 12300 in f_live
  furniture table in f_live centered size 1300x900 label "Table"
  furniture sofa  in f_live anchor bottom-right inset 300 size 900x2000 label "Sofa"
  furniture bed   in f_bed anchor bottom-right inset 200 size 1500x2000 label "Bed"
  furniture robe  in f_bed anchor bottom-left inset 100 size 600x1800 label "Wardrobe"
  furniture shower in f_bath anchor top-right size 900x900
  furniture basin  in f_bath anchor top-left size 600x450
  furniture wc     against f_bath.left offset 1200 size 700x400

  furniture counter      against wall w_west offset 2400 in b_live
  furniture stove        against wall w_west offset 3000 in b_live
  furniture kitchen_sink against wall w_west offset 3600 in b_live
  furniture fridge       against wall w_west offset 4600 in b_live
  furniture sofa  in b_live anchor top-left inset 300 size 900x2000 label "Sofa"
  furniture table in b_live centered size 1300x900 label "Table"
  furniture bed   in b_bed anchor top-right inset 100 size 1500x2000 label "Bed"
  furniture robe  in b_bed anchor bottom-right inset 100 size 1800x600 label "Wardrobe"
  furniture shower in b_bath anchor top-right size 900x900
  furniture basin  in b_bath anchor bottom-right size 600x450
  furniture wc     against b_bath.bottom offset 900 size 400x700
}`

export default [ground, apartments, apartments.replace('1:Apartments', '2:Apartments')].join('\n\n')
