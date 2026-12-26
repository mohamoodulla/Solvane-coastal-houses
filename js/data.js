/* Solvane: all sample content lives here. Prices and availability are invented for the concept. */
window.SOLVANE = {
  types: {
    long:  { name: 'Long house',  img: 'dawn',        beds: 3, baths: 2, sqft: 2480, light: 'all',     best: '16:20', line: 'One straight line from the front door to the ocean, with rooms on both sides of it.' },
    court: { name: 'Court house', img: 'house-court', beds: 2, baths: 2, sqft: 1760, light: 'morning', best: '07:40', line: 'Two wings around a sheltered garden that catches the sun before anywhere else on the headland.' },
    cliff: { name: 'Cliff house', img: 'house-cliff', beds: 4, baths: 3, sqft: 3120, light: 'evening', best: '19:50', line: 'Two levels stepping down the slope, with every main room facing the sunset.' }
  },
  // x and y are the position on the aerial photograph, in percent
  houses: [
    { n: 1,  type: 'court', x: 36.9, y: 20.3, price: 3150000, status: 'Available' },
    { n: 2,  type: 'court', x: 48.9, y: 21.4, price: 3080000, status: 'Reserved' },
    { n: 3,  type: 'court', x: 65.6, y: 23.9, price: 3220000, status: 'Available' },
    { n: 4,  type: 'court', x: 80.4, y: 24.6, price: 3290000, status: 'Sold' },
    { n: 5,  type: 'long',  x: 31.1, y: 27.7, price: 4350000, status: 'Available' },
    { n: 6,  type: 'long',  x: 44.8, y: 30.1, price: 4280000, status: 'Sold' },
    { n: 7,  type: 'long',  x: 66.9, y: 33.8, price: 4420000, status: 'Available' },
    { n: 8,  type: 'long',  x: 85.0, y: 33.1, price: 4510000, status: 'Reserved' },
    { n: 9,  type: 'cliff', x: 24.3, y: 44.4, price: 6200000, status: 'Sold' },
    { n: 10, type: 'cliff', x: 40.0, y: 49.1, price: 6480000, status: 'Available' },
    { n: 11, type: 'cliff', x: 63.1, y: 51.4, price: 6750000, status: 'Available' },
    { n: 12, type: 'cliff', x: 86.1, y: 52.3, price: 6390000, status: 'Reserved' }
  ],
  lightNames: { morning: 'Morning light', all: 'Light all day', evening: 'Evening light' },
  rooms: [
    { id: 'kitchen', name: 'Kitchen', a: 'kitchen-b', b: 'kitchen-a', t0: 6.0,  t1: 7.2,   dir: [1, -.35],  text: 'A low window faces due east. In June the sun reaches the far wall by ten past seven, about when the kettle does.' },
    { id: 'study',   name: 'Study',   a: 'study-b',   b: 'study-a',   t0: 13.3, t1: 16.35, dir: [-1, -.25], text: 'Fog keeps the desk quiet until early afternoon. Then the tall windows lay the sun across the floor in stripes.' },
    { id: 'bath',    name: 'Bathing room', a: 'bath-b', b: 'bath-a',  t0: 17,   t1: 20.6,  dir: [0, 1],     text: 'The bath sits square to the horizon, so the last light of the day lands on the water.' }
  ],
  materials: [
    { img: 'earth',     name: 'Rammed earth', text: 'Dug from the site and pressed in layers half a hand deep. The walls take in heat all afternoon and give it back after dark.' },
    { img: 'cedar',     name: 'Weathered cedar', text: 'Left untreated on purpose. Salt air turns it silver within two winters and it needs no paint after that.' },
    { img: 'soapstone', name: 'Soapstone', text: 'Worktops and hearths. It marks, it can be sanded by hand, and it stays warm long after the fire is out.' },
    { img: 'bronze',    name: 'Patinated bronze', text: 'Window frames, handles and roof edges. The parts you touch most will slowly turn bright.' }
  ],
  // Floor plans in metres. x runs south to north, y runs from the ocean (0) to the meadow.
  plans: {
    long: { w: 24, h: 12,
      rooms: [['Study',0,0,7,5.5],['Bedroom',0,5.5,7,6.5],['Living room',7,0,10,8.5],['Entrance',10.5,8.5,3,3.5],['Guest room',7,8.5,3.5,3.5],['Bath two',13.5,8.5,3.5,3.5],['Bathing room',17,0,7,5],['Kitchen',17,5,7,7]],
      windows: [['Study',.6,0,1.4,0],['Study',2.1,0,2.9,0],['Study',3.6,0,4.4,0],['Study',5.1,0,5.9,0],['Bedroom',0,7,0,11],['Bedroom',1,12,5,12],['Living room',7.5,0,16.5,0],['Entrance',11,12,13,12],['Guest room',7.6,12,9.9,12],['Bath two',14.2,12,16.2,12],['Bathing room',18,0,23,0],['Kitchen',17.8,12,23,12],['Kitchen',24,6,24,9]],
      sky: [['Living room',11,3.2,2.6,1.2]] },
    court: { w: 22, h: 14,
      rooms: [['Living room',0,0,8,8],['Kitchen',0,8,8,6],['Courtyard',8,4,7,10,'open'],['Hall',8,0,7,4],['Bedroom',15,0,7,7],['Bathing room',15,7,7,3],['Guest room',15,10,7,4]],
      windows: [['Living room',1,0,7,0],['Living room',8,5,8,7.6],['Living room',0,2,0,6],['Kitchen',8,8.6,8,13.4],['Kitchen',1,14,7,14],['Hall',8.4,4,14.6,4],['Hall',9,0,14,0],['Bedroom',15,4.4,15,6.6],['Bedroom',16,0,21,0],['Bathing room',15,7.5,15,9.5],['Guest room',15,10.4,15,13.6],['Guest room',16,14,21,14]],
      sky: [] },
    cliff: { w: 26, h: 9,
      rooms: [['Living room',0,0,11,9],['Kitchen',11,0,6,9],['Stair',17,0,2.5,9],['Bedroom',19.5,0,6.5,5.5],['Study',19.5,5.5,6.5,3.5]],
      windows: [['Living room',.6,0,10.4,0],['Living room',0,1,0,6],['Kitchen',11.6,0,16.4,0],['Kitchen',12,9,15,9],['Stair',17.4,0,19,0],['Bedroom',20,0,25.4,0],['Bedroom',26,1,26,4],['Study',20.5,9,25,9]],
      sky: [['Stair',17.6,4,1.2,2.2]] }
  }
};
