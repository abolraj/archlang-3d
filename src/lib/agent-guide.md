# ArchLang 3D: guide for AI agents

You write ArchLang text. The user pastes it into ArchLang 3D, which shows it as a 3D building and floor plans.

## Output rules
- Reply with ArchLang only, in one code block.
- One statement per line. A wall and all its points stay on one line.
- `#` starts a comment.
- Use only the statements in this guide.

## Plans (floors)
~~~
plan "0:Ground" {
  units mm
}
~~~
- Title is `level:name`. Use one plan per level, numbered consecutively. Negative levels are basements.
- Each storey is 3.0 m high.
- `units` is `mm` (default), `cm` or `m`, set before any number. A number may carry its own unit: `2.5m`.
- `dims`, `grid`, `north`, `site` and `title` are accepted and ignored.

## Coordinates
Rectangular coordinates `(x,y)`. In the SVG plan, x points right and y points up. In furniture placement, `top` means the SMALLER y and `bottom` the LARGER y.

## Walls
~~~
wall id=w_s exterior thickness 200 height 2800 { (0,0) (8000,0) }
~~~
- Kind: `exterior` (default thickness 200 mm) or `partition` (default 100 mm). Default height 2.8 m.
- Two or more points make a polyline.

## Rooms
~~~
room id=r_live at (0,0) size 5000x4000 label "Living" uses living kitchen
~~~
- A rectangle starting at its smallest x and y. `uses` goes last.
- Ids use letters, digits and `_` only.
- Floor finish comes from label and uses: park, aisle, garage = asphalt; bath, wc, toilet = tile; bed, living, kitchen = wood; anything else = stone.

### Strip: rooms in a row
~~~
strip right at (0,0) gap 0 width 4000 {
  room id=a size 3000 label "Office A"
  room id=b size 3000 label "Office B"
}
~~~
- Directions: `right` = +x, `left` = -x, `down` = +y, `up` = -y.
- `gap` is optional and goes before `width`. `size` is the length along the strip.

## Doors and windows
~~~
door id=d1 on w_s at 1000 width 900
door id=d2 sliding on w_s at 3000 width 1800 height 2100
window id=n1 on w_s at 6000 width 1500 sill 900 height 1200
~~~
- `at` is the distance from the wall's first point to the CENTER of the opening.
- The opening must fit inside one wall segment. Do not overlap openings.
- Door styles: hinged (default), `sliding`, `pocket`. Default height 2.1 m.
- Window defaults: width under 2 m gets sill 0.9 m, height 1.2 m; 2 m or wider gets sill 0.3 m, height 2.2 m.
- Hinge side and swing direction cannot be controlled.

## Furniture
~~~
furniture table in r_live centered size 1300x900 label "Table"
furniture sofa in r_live anchor bottom-left inset 200 size 900x2000
furniture wc against r_bath.bottom offset 750
furniture stove against wall w_w offset 1200 in r_live
~~~
- Anchors: `center`, `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left`, `bottom-right`.
- `against wall` uses the wall's first segment; `offset` is measured from its start.
- Kinds and default sizes in mm: fridge 700x700, stove 600x600, kitchen_sink 900x600, counter 600x600, table 1300x900, sofa 2000x900, bed 1600x2000, robe 1800x600, shower 900x900, wc 400x700, basin 600x450, rug 2400x1600, elevator 1400x1400, stairs 1200x3400.
- Other kinds appear as a plain box.

## Stairs
- Add `furniture stairs in r_stair` in the same room position on every level the stair serves, including the top.
- The viewer builds two flights with a mid-landing and cuts the opening in the floor above.
- Make the stair room at least 2200 x 3800 mm. Flights run along its longer side.
- Put stair doors at the same short end on every floor, on that end wall or close to it on a side wall, so no door sits under a flight.
- SVG plans show stairs as a simple rectangle.

## What the platform does
- Building view (all floors; hover to isolate, click to open) and single floor view.
- Engineer mode: dimensions, grid, areas and schedules.
- Full screen.
- Export: PNG, GLB, SVG (one or all floors), JSON, CSV of rooms.
- Parser warnings appear under the code editor. Ask the user to paste them back and fix every one.

## Not supported
Roofs, curved walls, non-rectangular rooms, custom colors or materials, terrain.

## Example
~~~
plan "0:Home" {
  units mm
  wall id=w_s exterior { (0,0) (8000,0) }
  wall id=w_e exterior { (8000,0) (8000,5000) }
  wall id=w_n exterior { (0,5000) (8000,5000) }
  wall id=w_w exterior { (0,0) (0,5000) }
  wall id=w_mid partition { (5000,0) (5000,5000) }
  room id=r_live at (0,0) size 5000x5000 label "Living" uses living
  room id=r_bed at (5000,0) size 3000x5000 label "Bedroom" uses bedroom
  door id=d_main on w_s at 1000 width 900
  door id=d_bed on w_mid at 2500 width 800
  window on w_s at 3200 width 2000
  window on w_n at 6500 width 1200
  furniture sofa in r_live anchor bottom-left inset 200 size 900x2000 label "Sofa"
  furniture bed in r_bed anchor bottom-right inset 100 size 1500x2000 label "Bed"
}
~~~

## Task
Describe the building you want below this line:
