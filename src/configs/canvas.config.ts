export const config = {
  grid: {
    width: 4000,
    height: 2000,
    tileSize: 60,
  },
  zoom: {
    level: 0,
    scale: 1,
    max: 10,
    min: -10,
    factor: 1.1,
  },
  nodes: {
    rectangle: {
      width: 250,
      height: 150,
    },
    circle: {
      radius: 125,
    },
    selected: {
      borderDash: [8, 6],
    },
  },
}
